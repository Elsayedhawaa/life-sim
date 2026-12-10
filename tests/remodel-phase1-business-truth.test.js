import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { evaluateBusinessLaunch, findVentureRow, createBusiness } from '../src/systems/businessEngine.js';
import { launchDistrictQuote } from '../src/systems/businessPremises.js';
import { launchPreviewMonth, startRowFacts, waysFor } from '../src/ui/businessScreens.js';
import { launchSmallBusiness } from '../src/systems/careerEducationEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { worldEventEffects } from '../src/systems/worldEvents.js';
import { hashSeed } from '../src/core/rng.js';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/* Phase 1 business truth: one month, every surface, and no shop takes more
   than its street trades. Fixture: seed 5, Cairo, March 2026, Heliopolis,
   comm_shop 45 m2, owner-run full time. */
const FIELDS = ['revenue', 'wages', 'costs', 'net'];
const round = m => Object.fromEntries(FIELDS.map(f => [f, Math.round(Number(m && m[f]) || 0)]));

function fixture() {
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e12; S.city = 'Cairo';
  return S;
}

for (const id of ['cafe', 'restaurant', 'bakery', 'salon', 'gym', 'retail', 'retail_shop', 'bookstore', 'fruit_stall']) {
  const S = fixture();
  const bp = findVentureRow(S, id);
  const uiState = { [`bizLaunchDistrict_${id}`]: 'Heliopolis', [`bizLaunchUnit_${id}`]: 'comm_shop' };
  const start = startRowFacts(S, bp, evaluateBusinessLaunch(S, bp), uiState).first;
  const quote = launchDistrictQuote(S, id, 'Heliopolis', 'Cairo', null, 'comm_shop');
  assert.ok(quote && quote.unit, `${id}: Heliopolis comm_shop quote exists`);
  const card = launchPreviewMonth(S, id, 'Heliopolis', {
    mode: 'full_time', runBy: 'self', unitId: 'comm_shop',
    unitRent: quote.rent, unitLabel: quote.unit && quote.unit.label, unitCondition: 90
  });
  assert.ok(card && card.pl, `${id}: launch card prices a month`);
  /* the district row on the card is this same preview for that street */
  const districtRow = launchPreviewMonth(S, id, 'Heliopolis', {
    mode: 'full_time', runBy: 'self', steady: false, unitId: 'comm_shop'
  });
  const way = waysFor(S, bp, {
    district: 'Heliopolis', unitId: 'comm_shop', unitLabel: quote.unit && quote.unit.label,
    unitRent: quote.rent, unitCondition: 90
  }).find(w => w.mode === 'full_time' && w.runBy === 'self');

  /* the press, as the button does it: same options, same opening shelf size */
  const P = fixture();
  P.quoteMode = true;
  const opts = {
    mode: 'full_time', runBy: 'self', district: 'Heliopolis', unitId: 'comm_shop',
    unitLabel: quote.unit && quote.unit.label, unitRent: quote.rent,
    rentUpfrontLocal: quote.rent, unitCondition: 90, stockMonthUnits: card.monthUnits
  };
  const made = launchSmallBusiness(P, id, 'Preview', opts) || createBusiness(P, id, 'Preview', opts);
  assert.ok(made && made.ok !== false, `${id}: press launches`);
  const biz = (P.career.businesses || []).slice(-1)[0];
  P.month = 4;
  P.rngState = hashSeed(`${P.seed}|launch-preview|${id}|Heliopolis|comm_shop|full_time|self`);
  biz.rngLock = 1;
  const press = computeBusinessMonthFull(P, biz, {
    worldRevenueMult: worldEventEffects(P, P.country).businessRevenue, varianceOff: true
  });

  const surfaces = { start, card: card.pl, districtRow: districtRow && districtRow.pl, way: way && way.m, press };
  for (const [name, m] of Object.entries(surfaces)) {
    assert.ok(m, `${id}: ${name} prices a month`);
    assert.deepEqual(round(m), round(card.pl),
      `${id}: ${name} ${JSON.stringify(round(m))} != card ${JSON.stringify(round(card.pl))}`);
  }
  assert.equal(Math.round(card.pl.net),
    Math.round(card.pl.revenue) - Math.round(card.pl.costs) - Math.round(card.pl.tax),
    `${id}: net = revenue - costs - tax`);

  /* THE BOUND IS THE SHOP'S OWN DOOR'S SHARE, NOT THE PLAIN STREET FIGURE. Old assertion: takings had to stay under
     quote.door, the street's own figure before the shop's marketing and its season are counted. That made a shop's
     quality and its campaigns stop mattering once it reached the plain figure, which is the fault the parent ruled on
     on 10 Dec 2026: the door is built from the things that should move it, and the ceiling is that door times the
     ceiling ratio. The invariant is the same one - nothing sells past what its street trades - measured against the
     door the shop actually has, which the month states. */
  if (quote.door > 0) {
    const ceiling = Math.round(Number(card.pl.chain && card.pl.chain.doorCeilingUnits) || 0);
    assert.ok(ceiling > 0, `${id}: the month states the ceiling it was priced against`);
    assert.ok(Math.round(card.pl.chain.unitsMonth) <= ceiling + 1,
      `${id}: first-month units ${Math.round(card.pl.chain.unitsMonth)} exceed the shop's own ceiling ${ceiling}`);
    assert.ok(card.steady && Math.round(card.steady.chain.unitsMonth) <= ceiling + 1,
      `${id}: steady units ${card.steady && Math.round(card.steady.chain.unitsMonth)} exceed the shop's own ceiling ${ceiling}`);
  }
  console.log(id, 'rev/wages/costs/net', FIELDS.map(f => Math.round(card.pl[f])).join('/'),
    'steadyRev', card.steady ? Math.round(card.steady.revenue) : null, 'street', quote.door, 'rent', quote.rent);
}
console.log('PASS remodel-phase1-business-truth');
