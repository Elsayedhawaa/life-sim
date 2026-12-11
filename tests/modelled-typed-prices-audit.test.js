import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ANCHOR_REGISTER, ANCHOR_LABELS, anchorEntry } from '../src/data/anchorRegister.js';
import { MODELLED_MARK } from '../src/data/provenance.js';
import { consularVisaFor, CONSULAR_TOURIST_VISAS, premiumResidencyQuote, applyPremiumOrGoldenResidency } from '../src/systems/visaMigrationEngine.js';
import { renderWorldTabHtml, renderGarageHtml, renderGettingAroundHtml, renderPetCornerHtml } from '../src/ui/views.js';
import { EVENTS_MONEY_HEALTH_CAREER as events } from '../src/data/eventsMoneyHealthCareer.js';

/* Item 7 audit: every typed price/fee (convertCurrency or eraUsdCost on a
   literal in systems/ui, plus the scenes that print those figures) is in the
   anchor register with its honest label, and every print site carries the
   one marker. Sourced is claimed only where the code cites a published fee.
   No figure moves for a label. */

const typed = ANCHOR_REGISTER.filter(e => e.id.startsWith('typed:'));
assert.ok(typed.length >= 36, `typed-price register entries: ${typed.length}`);
for (const e of typed) {
  assert.ok(ANCHOR_LABELS.includes(e.label), `${e.id} label ${e.label}`);
  assert.ok(e.basis && e.basis.length > 20, `${e.id} basis says why`);
  if (e.label === 'sourced') assert.ok(e.source, `${e.id} sourced needs a named source`);
}
assert.deepEqual(typed.filter(e => e.label === 'sourced').map(e => e.id).sort(),
  ['typed:consular-fee-era-uk', 'typed:consular-fee-era-us'],
  'only the two era fees the code cites are called sourced');
assert.equal(anchorEntry('typed:saudi-premium-residency').label, 'unsure', 'Saudi tiers are not dressed as sourced');
assert.equal(anchorEntry('typed:uae-golden-capital').label, 'unsure', 'UAE capital threshold is not dressed as sourced');
assert.equal(anchorEntry('typed:car-monthly-upkeep').label, 'modelled', 'car upkeep is a stated formula');
assert.equal(anchorEntry('typed:helped-family-milestone').label, 'assumed', 'the 500k milestone is a definition, not a price');
assert.equal(anchorEntry('typed:school-year-fees').label, 'invented', 'school fees have no published schedule on the record');

/* The consular desk: sourced era fees carry no marker, everything else does. */
const spec = id => CONSULAR_TOURIST_VISAS.find(v => v.id === id);
assert.equal(consularVisaFor(spec('us_b1b2'), 1997).feeSourced, true, '1997 US fee is the cited published fee');
assert.equal(consularVisaFor(spec('uk_visitor'), 1997).feeSourced, true, '1997 UK fee is the cited published fee');
assert.equal(consularVisaFor(spec('schengen_c'), 1997).feeSourced, false, '1997 Schengen fee is a game figure');
assert.equal(consularVisaFor(spec('schengen_c'), 1997).feeIsGameFigure, true);
assert.equal(consularVisaFor(spec('us_b1b2'), 2026).feeSourced, false, 'modern sheet has no source string, so it is not called sourced');

function life(country = 'egy') {
  const S = createNewLifeState({ country, seed: 4 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 35; S.money.cash = 100000;
  return S;
}
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* World desk card: embassy fee and trip funds carry the marker. */
const world = plain(renderWorldTabHtml(life(), {}));
assert.match(world, /TRIP FUNDS [^A]*\(modelled\)/, 'trip funds carry the marker on the desk card');
assert.match(world, /EMBASSY FEE [^A]*\(modelled\)/, 'modern embassy fee carries the marker');

/* Car upkeep and pet prices carry it where they are quoted. */
const S = life();
S.cars = [{ id: 'c1', name: 'Test Car', monthlyUpkeep: 1234, valueLocal: 50000, condition: 90, boughtYear: 2024 }];
assert.match(plain(renderGarageHtml(S)), /Upkeep 1,234 EGP\/mo \(modelled\)/, 'garage upkeep is labelled, figure unchanged');
assert.ok(plain(renderGettingAroundHtml(S)).includes('Upkeep (modelled)'), 'getting-around upkeep row is labelled');
S.pets = [{ id: 'p1', name: 'Mishmish', species: 'Cat', specId: 'cat_mau', adoptedYear: 2024, upkeepUsd: 22, health: 80 }];
const pets = plain(renderPetCornerHtml(S));
assert.match(pets, /Feed \([\d,]+ EGP \(modelled\)\)/, 'pet feed price is labelled');
assert.match(pets, /Take to the Vet \([\d,]+ EGP \(modelled\)\)/, 'vet price is labelled');

/* Premium residency: scene and refusal label the fee, and a refusal charges nothing. */
for (const country of ['sau', 'uae']) {
  const g = life(country);
  g.legal.citizenships = ['egy']; g.money.cash = 0; g.money.savings = 0;
  const q = premiumResidencyQuote(g);
  assert.ok(q.ok && !q.eligible && q.fee > 0, `${country} quote stands`);
  const refusal = applyPremiumOrGoldenResidency(g, country);
  assert.equal(refusal.ok, false);
  assert.ok(refusal.msg.includes(MODELLED_MARK), `${country} refusal labels the fee: ${refusal.msg}`);
  assert.equal(g.money.cash, 0, 'refusal charges nothing');
  g.career.employed = true;
  const scene = events.find(x => x.id === 'ev_gulf_golden_visa').build(g, {});
  assert.ok(scene && scene.text.includes(MODELLED_MARK), `${country} scene labels the fee: ${scene && scene.text}`);
}

console.log(`Modelled typed prices: ${typed.length} register entries, sourced only where cited, marker on desk/garage/pet/premium print sites, no figure moved`);
