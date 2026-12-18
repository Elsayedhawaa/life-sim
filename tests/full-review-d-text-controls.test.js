/* Slice D text sweep + controls + property + CSS. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');
const { renderPortraitSvg } = await import('../src/ui/portraits.js');
const { propertyFloorPlans } = await import('../src/ui/visualEngine3d.js');
const landlord = await import('../src/systems/propertyLandlord.js');
const { EVENTS_MEMORY } = await import('../src/data/eventsMemory.js');

function life(country = 'egy', age = 30) {
  const S = createNewLifeState({ seed: 777, country, birthYear: 2026 - age, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = age; S.money.cash = 100000;
  return S;
}

/* Exact bad strings are gone from source. */
{
  const src = ['src/ui/views.js', 'src/data/eventsMoneyHealthCareer.js', 'src/systems/healthDirectorEngine.js',
    'src/systems/careerEducationEngine.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
  for (const bad of ['university university', 'an training job', 'taps their shoe', 'of peacefully',
    'Full passport renewal and international travel rights unlocked', 'Renew it in Education if needed']) {
    assert.ok(!src.includes(bad), `source has no "${bad}"`);
  }
}
/* near-Egypt / year-x3 display fixes. */
{
  const S = life();
  assert.equal(views.countryLevelNarrative('Born in a village near Cairo, Egypt.', S),
    'Born in a village near Cairo, Egypt.');
  assert.equal(views.ownYearOff({ text: 'Born in a village near Cairo, Egypt in 1996.', year: 1996 }),
    'Born in a village near Cairo, Egypt.');
}
/* Singular journal count. */
{
  const S = life();
  S.journal = [{ text: 'One moment.', year: 2026, month: 1, age: 30, category: 'life' }];
  const html = views.renderLifeTabHtml ? views.renderLifeTabHtml(S, {}) : '';
  if (html) {
    assert.ok(!html.includes('1 moments'), 'no "1 moments"');
  }
  assert.equal(views.countWord(1, 'moment'), '1 moment');
  assert.equal(views.countWord(2, 'moment'), '2 moments');
}
/* Passport renew button at 12: fee shown, parents pay (repin
   Elsayed, 2026-12-17). */
{
  const S = life('egy', 12);
  S.legal.passports = [{ country: 'egy', issuedYear: 2018, expiresYear: 2023 }];
  const html = views.renderWorldTabHtml(S, { worldSub: 'passport' });
  assert.match(html, /data-action="renew-passport" data-country="egy" >Renew Egyptian new passport · 8,095 EGP · valid to 2033 \(your parents pay it\)<\/button>/); /* two-lives repin: booklet named, validity stated, per-booklet renew */
}
/* Certificate lock disabled after lock, state shown. */
{
  const S = life();
  S.money.cash = 10000000;
  S.money.certificates = [{ principal: 50000, maturityYear: 2027, maturityMonth: 6 }];
  const html = views.renderFinanceTabHtml(S, { finSub: 'banks' });
  assert.match(html, /data-action="buy-cd" disabled>Locked until/);
  assert.match(html, /LOCKED/);
}
/* Wedding venues locked pre-emptively with engagement reason. */
{
  const S = life();
  const partnerId = S.relations.partnerId || Object.keys(S.people).find(id => S.people[id]?.alive && id !== 'player');
  S.marriage.engagement = { partnerId };
  S.marriage.couples = [{ id: 'c1', stage: 'engaged', engagementStartedAt: { year: 2026, month: 1 }, partners: ['player', partnerId], money: {} }];
  S.housing.mode = 'rent';
  const html = views.renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  assert.match(html, /Wedding venues unlock after two months of engagement\. You have been engaged 0 months/);
  assert.match(html, /class="wed-venue"[^>]*disabled/);
}
/* Money-tight gated by liquid cash. */
{
  const ev = EVENTS_MEMORY.find(e => e.id === 'ev_memory_ask_for_help');
  const rich = life(); rich.money.cash = 70000000; rich.money.savings = 0;
  const friend = Object.values(rich.people).find(p => p?.alive && p.id !== 'player');
  rich.relations.friendIds = [friend.id];
  assert.equal(ev.build(rich, { friend }), null, 'no money-tight card at 70M cash');
  const poor = life(); poor.money.cash = 10; poor.money.savings = 0;
  const friend2 = Object.values(poor.people).find(p => p?.alive && p.id !== 'player');
  poor.relations.friendIds = [friend2.id];
  assert.ok(ev.build(poor, { friend: friend2 }), 'money-tight card when cash cannot cover the need');
}
/* Aria: portrait decorative, name once. */
{
  const S = life();
  const person = Object.values(S.people).find(p => p?.fullName);
  const svg = renderPortraitSvg(person, 56);
  assert.match(svg, /aria-hidden="true"/);
  assert.ok(!svg.includes(`aria-label="${person.fullName}"`), 'portrait does not repeat the name');
}
/* Floor plan from the unit record: 1 bed / 1 bath, no extra rooms. */
{
  const home = { id: 'h1', shape: 'apartment', bedrooms: 1, bathrooms: 1, areaM2: 60, rooms: 2, furnishedRooms: {} };
  const plans = propertyFloorPlans('apartment', 'egy', 60, 2, {}, home);
  const rooms = plans[0].rooms;
  assert.equal(rooms.filter(r => r.key === 'bedroom' || r.key === 'kids').length, 1, 'one bedroom');
  assert.equal(rooms.filter(r => r.key === 'bathroom').length, 1, 'one bathroom');
}
/* Condition below 25: unlettable with reason; disaster cap + insurance offer. */
{
  assert.equal(landlord.CONDITION_FLOOR_PCT, 5);
  assert.equal(landlord.CONDITION_UNLETTABLE_PCT, 25);
  const S = life();
  const prop = { id: 'p1', name: 'Test Flat', shape: 'apartment', country: 'egy', city: 'Cairo',
    valueInPlayerMoney: 1000000, nativeValue: 1000000, conditionPct: 20, rentedOut: false, furnishedRooms: {}, upgrades: [] };
  S.housing.properties.push(prop);
  const refusal = landlord.openTenantSearch(S, prop);
  assert.equal(refusal.ok, false);
  assert.match(refusal.msg, /below 25%\. Repair it back to at least 25% before anyone will rent it\./);
  prop.conditionPct = 30;
  const dmg = landlord.recordHomeAccident(S, prop, 'burst_pipe');
  assert.ok(dmg, 'accident recorded');
  assert.ok(prop.conditionPct < 30, 'condition fell');
  assert.equal(landlord.homeAccidentMonthlyChance(S, prop), 0, 'quiet spell after an accident');
  const scene = (S.sceneQueue || []).find(sc => String(sc.key || '').startsWith('accident_')) || S.activeScene;
  if (scene) {
    assert.ok(scene.choices.some(c => /basic home insurance for next time/.test(c.label)),
      'insurance offer when uninsured');
  }
}
/* CSS font floor + 320px guards. */
{
  const css = fs.readFileSync('styles/main.css', 'utf8');
  for (const m of css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
    assert.ok(Number(m[1]) >= 12, `font-size ${m[1]}px is at least 12px`);
  }
  for (const m of css.matchAll(/font-size:\s*(\d*\.\d+)rem/g)) {
    assert.ok(Number(m[1]) >= 0.75, `font-size ${m[1]}rem is at least 0.75rem`);
  }
  assert.match(css, /@media \(max-width: 360px\)/);
  assert.match(css, /overflow-wrap: anywhere/);
}
console.log('ok full-review-d text controls');
