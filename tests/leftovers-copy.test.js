import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLifeTabHtml, renderRealEstateTabHtml } from '../src/ui/views.js';
import { studyAbroadQuote } from '../src/systems/studyAbroadPlanning.js';
import { SPEC_TYPES, specQuote } from '../src/systems/landSpec.js';
import { eraBuildCostPerM2 } from '../src/data/economy.js';

/* 1. Study abroad: the quote the screen locks its button with quotes
   the departure gates applyStudyAbroad refuses on, in plain words. */
function studyBase() {
  const s = createNewLifeState({ country: 'egy', seed: 55, birthYear: 2008 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 2; s.player.age = 18;
  s.education.stage = 'graduated_high'; s.education.highSchoolScore = 99;
  s.education.languages = ['English (IELTS 8.0)'];
  s.money.cash = 1e9; s.money.savings = 0;
  s.legal.military.travelPermitted = true;
  s.legal.passports[0].expiresYear = 2036;
  return s;
}
assert.equal(studyAbroadQuote(studyBase(), 'gbr').ok, true, 'open route stays open');
{
  const s = studyBase(); s.legal.passports[0].expiresYear = 2025;
  const q = studyAbroadQuote(s, 'gbr');
  assert.equal(q.ok, false);
  assert.equal(q.reason, 'Your passport is expired. Renew it on the Passport & World screen first.');
}
{
  const s = studyBase(); s.legal.military.travelPermitted = false;
  const q = studyAbroadQuote(s, 'gbr');
  assert.equal(q.ok, false);
  assert.equal(q.reason, 'Military travel clearance is blocked while on active duty.');
}
{
  const s = studyBase(); s.legal.travelBanInCountry = 'egy';
  const q = studyAbroadQuote(s, 'gbr');
  assert.equal(q.ok, false);
  assert.equal(q.reason, 'Court debt travel ban in Egypt blocks airport departure until late payments are cleared.');
}

/* 2. Life page: Looking back is a fold, head says what is inside,
   content unchanged inside, panel name exactly once. */
{
  const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1974, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 52;
  const father = S.people[S.relations.fatherId];
  father.alive = true;
  father.rel.affection = 80;
  father.rel.memories = [{ kind: 'helped_money' }, { kind: 'helped_money' }, { kind: 'visited' }, { kind: 'visited' }];
  const html = renderLifeTabHtml(S, {});
  const panels = [...html.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
  assert.equal(panels.filter(p => p === 'life-looking-back').length, 1, 'life-looking-back exactly once');
  assert.equal(new Set(panels).size, panels.length, 'every Life panel name unique: ' + panels.join(','));
  const fold = html.match(/<details class="card tap-section life-reflection" data-panel="life-looking-back">([\s\S]*?)<\/details>/);
  assert.ok(fold, 'looking back renders as a fold');
  assert.match(fold[1], /<summary>[\s\S]*Looking back[\s\S]*Age 52 · \d+ threads? · tap to open[\s\S]*<\/summary>/, 'head says age and thread count');
  assert.ok(fold[1].includes('Read from your recorded history only. What happened, not a judgement of your life.'), 'content unchanged inside');
  assert.ok(!/<div class="card life-reflection">/.test(html), 'old open card gone');
}

/* 3. Reaction string. */
{
  const src = fs.readFileSync(new URL('../src/systems/npcReaction.js', import.meta.url), 'utf8');
  assert.ok(src.includes("'Every bit of it would go where I said.'"), 'reaction string present');
  assert.ok(!src.includes('Every pound of it would go where I said.'), 'pound wording gone');
}

/* 4. Spec summary money: unit and period on every type, wording
   right per type, shop rent formatted too, no bare number. */
const rates = { perM2: eraBuildCostPerM2('egy', 2026), convert: n => n, year: 2026, district: 'Cairo', country: 'egy', moneyCountry: 'egy' };
const serviceTail = {
  detached_villa: /monthly building cost [\d,]+ EGP a month for the home/,
  twin_house: /monthly building cost [\d,]+ EGP a month for each home/,
  townhouse_row: /monthly building cost [\d,]+ EGP a month for each home/,
  apartment_building: /monthly building cost [\d,]+ EGP a month for each flat/,
  residential_tower: /monthly building cost [\d,]+ EGP a month for each flat/,
  office_building: /monthly building cost [\d,]+ EGP a month for the whole building/,
  mixed_use_building: /monthly building cost [\d,]+ EGP a month for each flat/,
  chalet: /monthly building cost [\d,]+ EGP a month for the home/,
};
for (const t of SPEC_TYPES) {
  const q = specQuote({
    typeId: t.id, fresh: true, catalogueYear: 2026,
    floors: t.floors[Math.min(2, t.floors.length - 1)], coverage: t.coverages[0],
    shops: t.id === 'mixed_use_building' ? 2 : 0,
  }, 400, rates);
  assert.equal(q.refusal, null, t.id + ' quote: ' + q.refusal);
  assert.match(q.totalLine, serviceTail[t.id], t.id + ' service money: ' + q.totalLine);
  assert.ok(!/monthly building cost \d+ for/.test(q.totalLine), t.id + ' no bare service number');
  assert.ok(!/about [\d,]+ a month rent/.test(q.totalLine), t.id + ' no bare shop rent');
  if (t.id === 'office_building') {
    assert.match(q.totalLine, /\d+ offices, one on each floor/, 'office units named as offices');
    assert.ok(!q.totalLine.includes('one home'), 'office is not one home');
  }
  if (t.id === 'mixed_use_building') {
    assert.match(q.totalLine, /about [\d,]+ EGP a month rent in total, estimate/, 'shop rent is money with unit and period');
  }
  /* The screen itself: same line, service-charge neighbour worded
     per type, panels unique. */
  const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 36; S.money.cash = 1e12;
  S.housing.lands = [{ id: 'l1', name: 'Test plot', areaM2: 400, zoning: 'mixed_use', city: 'Cairo', district: 'Nasr City', catalogId: null }];
  S.housing.properties = [];
  const html = renderRealEstateTabHtml(S, { reSub: 'lands', landSpec: { lid: 'l1', spec: { typeId: t.id, fresh: true, floors: t.floors[Math.min(2, t.floors.length - 1)], coverage: t.coverages[0], shops: t.id === 'mixed_use_building' ? 2 : 0 } } });
  const start = html.indexOf('data-panel="land-spec"');
  assert.ok(start >= 0, t.id + ' spec screen renders');
  const screen = html.slice(start);
  const panels = [...screen.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(panels).size, panels.length, t.id + ' spec panels unique');
  assert.ok(!/monthly building cost \d+ for/.test(screen), t.id + ' screen no bare service number');
  assert.ok(!/service charge [\d,]+ EGP a month for each home/.test(screen) || ['twin_house', 'townhouse_row'].includes(t.id),
    t.id + ' service-charge neighbour not "for each home"');
}

console.log('leftovers copy ok');
