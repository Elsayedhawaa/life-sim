import test from 'node:test';
import assert from 'node:assert/strict';

/* v804 - THE SAME ALIAS, EVERY CONSUMER THAT MISSED IT. v803 fixed launchRotaCapacity, which was the one that decided the
   opening buy. These are the rest: the price tap and the opening roster both called the DATA module's getVentureCatalog
   directly, and that lookup carries no alias, so for a roastery it answered nothing. What that looked like to the player:
   the Products tab of a roastery refused every price tap ("This business prices: ..."), and its opening crew was not led
   by the roles its own items are made by.

   Each assertion is written against the READING, not the catalogue: the multiplier the month charges after the tap, and
   the first role on the roster the press hires. A test that read a catalogue constant would pass on the broken head. */

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { launchOpeningRoster } = await import('../src/systems/businessPremises.js');
const { setPrice } = await import('../src/systems/businessOperations.js');
const { itemPriceMult, displayCatalogFor, itemRoleFor } = await import('../src/systems/businessCatalog.js');

const shop = () => {
  const S = createNewLifeState({ country: 'usa', seed: 11 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7;
  const biz = createBusiness(S, 'roastery_chain', 'X', { runBy: 'self', mode: 'full_time' }).biz;
  S.career.businesses = [biz];
  return { S, biz };
};

test('v804 a roastery price tap moves the multiplier its month charges', () => {
  const { S, biz } = shop();
  const before = itemPriceMult(biz, 'espresso');
  assert.equal(before, 1, 'the shop opens at the usual price');
  const out = setPrice(S, biz, 'espresso', 'up');
  assert.equal(out.ok, true, `the tap is refused: ${out.msg || ''}`);
  const after = itemPriceMult(biz, 'espresso');
  assert.ok(after > before,
    `the toast promised ${out.price} and the month still charges x${after} of the usual price, which is the v554 fault back again on this trade`);
});

/* THIS ONE IS A GUARD, NOT A RED, AND IT IS HONEST ABOUT WHY. On f6dbfeb3 this assertion already passes: the only alias in
   the table is the roastery, and ITEM_ROLE_BY_TYPE maps its items to chef, which is the role its roster already opens with.
   So the broken lookup was invisible on this head - exactly the way the alias was invisible on the cafe. It is written as a
   relationship rather than a constant so that the next alias, or the next item role, cannot quietly leave the crew unled:
   the first role on the roster is the role the trade's own items are made by. */
test('v804 a shop opens led by the role its own items are made by', () => {
  const { S, biz } = shop();
  const vc = displayCatalogFor('roastery_chain');
  assert.ok(vc && vc.items.length, 'a roastery sells the cafe\'s item list');
  const madeBy = [...new Set(vc.items.map(i => itemRoleFor('roastery_chain', i.prepRole || 'staff')))];
  const roster = launchOpeningRoster(S, 'roastery_chain', {
    areaM2: 45, country: 'usa', mode: 'full_time', monthlyRev: biz.monthlyRev,
    capitalInvested: biz.capitalLocal, runBy: 'self'
  });
  assert.ok(roster && Array.isArray(roster.roles) && roster.roles.length, 'a full-time launch hires a roster');
  assert.ok(madeBy.includes(roster.roles[0]),
    `the crew opens with ${roster.roles[0]} while its items are made by ${madeBy.join('/')}`);
});
