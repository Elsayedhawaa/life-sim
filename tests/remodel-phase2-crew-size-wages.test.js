import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { evaluateBusinessLaunch, findVentureRow, createBusiness } from '../src/systems/businessEngine.js';
import { launchDistrictQuote } from '../src/systems/businessPremises.js';
import { launchPreviewMonth, startRowFacts } from '../src/ui/businessScreens.js';
import { launchSmallBusiness } from '../src/systems/careerEducationEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { worldEventEffects } from '../src/systems/worldEvents.js';
import { hashSeed } from '../src/core/rng.js';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/* Phase 2 crew/size/wages: crew and wages scale with the floor, revenue capacity
   binds (frontage, not floor area), and Phase 1 still holds (every surface prints
   the same month, takings never exceed street trade).
   Fixture: seed 5, Cairo, March 2026, Heliopolis, owner-run full time.
   Unit ladders are the game's own: shop trades rent 45/90/180 m2; retail and
   fruit_stall top out at the 45 m2 shop (fruit also the 6 m2 stall);
   retail_shop's big format is the 250 m2 household-goods floor. */
const FIELDS = ['revenue', 'wages', 'costs', 'net'];
const round = m => Object.fromEntries(FIELDS.map(f => [f, Math.round(Number(m && m[f]) || 0)]));
function fixture() {
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e12; S.city = 'Cairo';
  return S;
}
const LADDERS = {
  cafe: ['comm_shop', 'unit_shop_medium', 'unit_shop_large'],
  restaurant: ['comm_shop', 'unit_shop_medium', 'unit_shop_large'],
  bakery: ['comm_shop', 'unit_shop_medium', 'unit_shop_large'],
  salon: ['comm_shop', 'unit_shop_medium', 'unit_shop_large'],
  gym: ['comm_shop', 'unit_shop_medium', 'unit_shop_large'],
  retail: ['comm_shop'],
  retail_shop: ['comm_shop', 'unit_household_shop_small'],
  bookstore: ['comm_shop', 'unit_shop_medium', 'unit_shop_large'],
  fruit_stall: ['comm_stall', 'comm_shop']
};
const rows = {};
for (const [id, units] of Object.entries(LADDERS)) {
  rows[id] = [];
  for (const unitId of units) {
    const S = fixture();
    const bp = findVentureRow(S, id);
    const quote = launchDistrictQuote(S, id, 'Heliopolis', 'Cairo', null, unitId);
    assert.ok(quote && quote.unit, `${id} ${unitId}: quote exists`);
    const card = launchPreviewMonth(S, id, 'Heliopolis', {
      mode: 'full_time', runBy: 'self', unitId,
      unitRent: quote.rent, unitLabel: quote.unit.label, unitCondition: 90
    });
    assert.ok(card && card.pl, `${id} ${unitId}: card prices a month`);
    const uiState = { [`bizLaunchDistrict_${id}`]: 'Heliopolis', [`bizLaunchUnit_${id}`]: unitId };
    const start = startRowFacts(S, bp, evaluateBusinessLaunch(S, bp), uiState).first;
    const P = fixture();
    P.quoteMode = true;
    const opts = {
      mode: 'full_time', runBy: 'self', district: 'Heliopolis', unitId,
      unitLabel: quote.unit.label, unitRent: quote.rent,
      rentUpfrontLocal: quote.rent, unitCondition: 90, stockMonthUnits: card.monthUnits
    };
    const made = launchSmallBusiness(P, id, 'Preview', opts) || createBusiness(P, id, 'Preview', opts);
    assert.ok(made && made.ok !== false, `${id} ${unitId}: press launches`);
    const biz = (P.career.businesses || []).slice(-1)[0];
    const crew = (biz.staff || []).length;
    P.month = 4;
    P.rngState = hashSeed(`${P.seed}|launch-preview|${id}|Heliopolis|${unitId}|full_time|self`);
    biz.rngLock = 1;
    const press = computeBusinessMonthFull(P, biz, {
      worldRevenueMult: worldEventEffects(P, P.country).businessRevenue, varianceOff: true
    });
    assert.deepEqual(round(press), round(card.pl), `${id} ${unitId}: press ${JSON.stringify(round(press))} != card ${JSON.stringify(round(card.pl))}`);
    assert.deepEqual(round(start), round(card.pl), `${id} ${unitId}: start row ${JSON.stringify(round(start))} != card ${JSON.stringify(round(card.pl))}`);
    /* THE BOUND IS THE SHOP'S OWN DOOR'S SHARE, NOT THE PLAIN STREET FIGURE. Old assertion: takings stayed under
       quote.door, the street figure before the shop's marketing and its season are counted, which stopped a shop's
       quality and campaigns mattering once it reached it. Parent ruling, 10 Dec 2026: the door is built from the
       things that should move it, and the ceiling is that door times the ceiling ratio. */
    if (quote.door > 0) {
      const ceiling = Math.round(Number(card.pl.chain && card.pl.chain.doorCeilingUnits) || 0);
      assert.ok(ceiling > 0, `${id} ${unitId}: the month states the ceiling it was priced against`);
      assert.ok(Math.round(card.pl.chain.unitsMonth) <= ceiling + 1, `${id} ${unitId}: units exceed the shop's own ceiling`);
      assert.ok(card.steady && Math.round(card.steady.chain.unitsMonth) <= ceiling + 1, `${id} ${unitId}: steady units exceed the shop's own ceiling`);
    }
    const row = { area: quote.unit.areaM2, rent: quote.rent, street: quote.door, crew, ...round(card.pl), steadyRev: Math.round(card.steady?.revenue || 0) };
    rows[id].push(row);
    console.log(id, row.area, 'crew', crew, 'rev/wages/costs/net', FIELDS.map(f => row[f]).join('/'), 'steadyRev', row.steadyRev, 'street', row.street, 'rent', row.rent);
  }
}
/* crew and wages scale with the floor where the ladder has bigger floors */
for (const id of ['cafe', 'restaurant', 'bakery', 'salon', 'gym', 'bookstore']) {
  const [a, b, c] = rows[id];
  /* OLD ASSERTION, EDITED (11 Dec 2026): "crew scales" was b.crew > a.crew && c.crew > b.crew for every trade, and the cafe
     was 4/7/9 heads at 45/90/180 m2. The cafe's launch crew now follows the door its floor brings (Muse's ruling: the launch
     hires what the door feeds and the player hires above it), and the door at those three sizes needs the same two hands, so
     the cafe reads 2/2/2 and its wages no longer climb with the floor. The assertion states the rule it is protecting: a
     bigger floor never hires FEWER hands than a smaller one, and every other trade still hires strictly more. */
  if (id === 'cafe') {
    assert.ok(b.crew >= a.crew && c.crew >= b.crew, `${id}: crew never falls as the floor grows ${a.crew}/${b.crew}/${c.crew}`);
    assert.ok(b.wages >= a.wages && c.wages >= b.wages, `${id}: wages never fall as the floor grows ${a.wages}/${b.wages}/${c.wages}`);
  } else {
    assert.ok(b.crew > a.crew && c.crew > b.crew, `${id}: crew scales ${a.crew}/${b.crew}/${c.crew}`);
    assert.ok(b.wages > a.wages && c.wages > b.wages, `${id}: wages scale ${a.wages}/${b.wages}/${c.wages}`);
  }
  /* capacity binds: doubling the floor does not double takings */
  assert.ok(b.revenue < 2 * a.revenue, `${id}: 90m2 revenue ${b.revenue} is not under 2x 45m2 ${a.revenue}`);
  assert.ok(c.revenue < 2 * b.revenue, `${id}: 180m2 revenue ${c.revenue} is not under 2x 90m2 ${b.revenue}`);
}
/* no flat-crew impossibility at opening size: bakery and salon payroll is no
   longer most of takings, and both clear their month at 45 m2 in Heliopolis */
for (const id of ['bakery', 'salon']) {
  const a = rows[id][0];
  assert.ok(a.wages < 0.45 * a.revenue, `${id}: payroll ${a.wages} under 45% of takings ${a.revenue}`);
  assert.ok(a.net > 0, `${id}: net at 45m2 is ${a.net}, not a forever loss`);
}
console.log('PASS remodel-phase2-crew-size-wages');
