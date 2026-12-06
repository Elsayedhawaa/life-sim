// v803 - THE ALIAS IS PART OF THE TRADE, AND THE SHARED LOOKUP DID NOT READ IT.
// A roastery is a cafe that roasts (v557): its item list, its prices and its roles all come from the cafe through
// CATALOG_ALIAS in businessCatalog.js, and every other catalogue consumer goes through catalogVentureId. launchRotaCapacity
// read the DATA module's getVentureCatalog directly, which carries no alias, so for a roastery it returned null - and the
// caller read that as "no capacity": rotaUnits 0, stockUnits 0, the opening stock plan fell back to the catalogue's baseline
// mix, and the shop opened with a sixth of what its own door wanted and read "stock" as its limiter for ever.
//
// RED PROVED ON 6d1b4819 BEFORE THE FIX (USA 2026):
//   launchRotaCapacity('cafe', ['barista','waiter','cleaner'])      -> { unitsMonth: 5916, price: 3.82, cost: 1.46 }
//   launchRotaCapacity('roastery_chain', ['chef','barista','cashier']) -> {}   (null from line 1610, the same for every roles list)
//   and the launch: a roastery opened with 2,951 units on the shelf against a door wanting 18,741, sold 2,505 units for
//   9,572 and read "stock" as its limiter, where a cafe of the same size sold 14,294 for 53,735.
// This is the cleanest red in the series: a null where a number should be.
//
// WHAT IT ASSERTS, as a relationship: the two trades share one item list, so the same rota must read the same capacity for
// both, and a roastery's opening shelf must cover the units its own month asks for rather than the catalogue's baseline mix.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness, computeBusinessMonth } = await import('../src/systems/businessEngine.js');
const { launchRotaCapacity } = await import('../src/systems/businessPremises.js');
const mk = () => { const S = createNewLifeState({ country: 'usa', seed: 11 }); ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7; return S; };

/* ONE ITEM LIST, ONE CAPACITY: the roastery sells the cafe's items, so the same rota hands over the same month. */
{
  const S = mk();
  const roles = ['chef', 'barista', 'cashier'];
  const cafe = launchRotaCapacity(S, 'cafe', ['barista', 'waiter', 'cleaner']);
  const roast = launchRotaCapacity(S, 'roastery_chain', roles);
  assert.ok(cafe && cafe.unitsMonth > 0, 'the cafe reads a capacity for its own rota');
  assert.ok(roast && roast.unitsMonth > 0,
    `a roastery reads a capacity through the cafe's item list, not null (got ${JSON.stringify(roast)}); on 6d1b4819 it was null for every roles list`);
  assert.equal(roast.unitsMonth, cafe.unitsMonth, 'the same item list hands over the same month for both trades');
  assert.ok(roast.price > 0, 'and it prices that month off the same list');
}

/* AND THE OPENING SHELF IS SIZED FROM ITS OWN DOOR, NOT THE CATALOGUE'S BASELINE MIX. */
{
  const S = mk();
  const biz = createBusiness(S, 'roastery_chain', 'R', { runBy: 'self', mode: 'full_time' }).biz;
  S.career.businesses = [biz];
  const pl = computeBusinessMonth(S, biz);
  const shelf = Object.values(biz.shelf || {}).reduce((n, x) => n + (Number(x) || 0), 0);
  const wants = Number(pl?.stockOrder?.needUnits) || 0;
  assert.ok(wants > 0, 'the month asks for stock');
  assert.ok(shelf >= wants,
    `the roastery opens with the stock its own month asks for (${shelf} units on the shelf against ${wants} wanted); on 6d1b4819 it opened with 2,951 against 18,741 and its limiter read "stock"`);
  assert.notEqual(String(pl?.doorLimit?.limit || ''), 'stock',
    `and stock is not the thing stopping its first month (limiter: ${pl?.doorLimit?.limit})`);
}
console.log('ok v803 a roastery reads the cafe\'s capacity through the alias, and its shelf is sized from its own door');
