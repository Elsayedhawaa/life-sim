// v670 - THE FROZEN TENANCY.
// An Egyptian contract signed before the 1996 law stayed under Law 49 of 1977 or Law 136 of 1981: the rent did not move
// with prices, and a household paid the same twenty pounds for thirty years. The game reviewed every rent every January,
// so that household could not exist. Law 164 of 2025 ended it: re-base by zone, then 15% a year, contracts ending seven
// years after the law.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { applyOldRentTenancy, isOldRentContract, rebasedOldRent, EGY_OLD_RENT } = await import('../src/data/egyOldRent.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');

/* the cut-off: contracts before November 1996 are the frozen ones */
assert.equal(isOldRentContract(1990, 1), true, '1990 is an old-rent contract');
assert.equal(isOldRentContract(1996, 10), true, 'October 1996 still is');
assert.equal(isOldRentContract(1996, 11), false, 'November 1996 was freed by Law 4 of 1996');
assert.equal(isOldRentContract(1997, 3), false, 'a 1997 tenancy is a market tenancy');

/* the law's own numbers */
assert.equal(rebasedOldRent(20), 400, 'twenty pounds in a middle area: ten times is 200, the floor is 400');
assert.equal(rebasedOldRent(20, 'prime'), 1000, 'prime area floor');
assert.equal(rebasedOldRent(20, 'economic'), 250, 'economic area floor');
assert.equal(rebasedOldRent(150), 1500, 'above the floor the multiplier decides');

/* the frozen life */
const S = { country: 'egy', housing: { mode: 'rent', monthlyRent: 20, currentHomeId: 'h1' }, year: 1995, month: 3 };
assert.equal(applyOldRentTenancy(S), null, 'the first settled month marks the tenancy and moves nothing');
assert.deepEqual(S.housing.oldRent, { homeId: 'h1', since: 1995 * 12 + 3, rebased: false, steppedYear: null }, 'the marker records the home and the month');
for (const [y, m] of [[1998, 1], [2005, 1], [2018, 1], [2024, 1], [2025, 8]]) {
  S.year = y; S.month = m;
  assert.equal(applyOldRentTenancy(S), null, y + ': the frozen rent does not move');
  assert.equal(S.housing.monthlyRent, 20, y + ': still twenty pounds');
}

/* Law 164 of 2025 */
S.year = 2025; S.month = 9;
const rebaseLine = applyOldRentTenancy(S);
assert.ok(rebaseLine && /Law 164 of 2025/.test(rebaseLine), 'the re-basing names the law: ' + rebaseLine);
assert.equal(S.housing.monthlyRent, 400, 're-based to the middle-area floor');
S.year = 2026; S.month = 1; assert.ok(applyOldRentTenancy(S)); assert.equal(S.housing.monthlyRent, 460, '+15% a year');
S.year = 2027; S.month = 1; applyOldRentTenancy(S); assert.equal(S.housing.monthlyRent, 529, 'and again');
assert.equal(EGY_OLD_RENT.residentialEndYears, 7, 'the contract ends seven years after the law');

/* moving out ends it: the marker belongs to the home */
S.housing.currentHomeId = 'h2'; S.year = 2028; S.month = 1;
assert.equal(applyOldRentTenancy(S), null, 'a new home is a new contract');
assert.equal(S.housing.oldRent, null, 'the frozen marker is gone');

/* a 1997 market tenancy is never marked, so its yearly review stays */
const M = { country: 'egy', housing: { mode: 'rent', monthlyRent: 800, currentHomeId: 'h9' }, year: 1997, month: 4 };
assert.equal(applyOldRentTenancy(M), null, 'nothing happens to a market tenancy');
assert.equal(M.housing.oldRent, undefined, 'no marker is written');

/* a life outside Egypt is untouched */
const G = { country: 'gbr', housing: { mode: 'rent', monthlyRent: 400, currentHomeId: 'h1' }, year: 1995, month: 3 };
assert.equal(applyOldRentTenancy(G), null, 'no Egyptian tenancy law outside Egypt');
assert.equal(G.housing.oldRent, undefined, 'and no marker');

/* and the settlement calls it: a 1995 Egyptian renter is frozen through the 1996 review */
const L = createNewLifeState({ country: 'egy', seed: 670 }); ensureExtendedState(L);
L.housing.mode = 'rent'; L.housing.monthlyRent = 20; L.housing.currentHomeId = 'home_a';
L.year = 1995; L.month = 3; L.player.age = 30;
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
settleHouseholdMonth(L);
assert.ok(L.housing.oldRent, 'the settlement marks the frozen tenancy');
const before = L.housing.monthlyRent;
L.year = 1996; L.month = 1; settleHouseholdMonth(L);
assert.equal(L.housing.monthlyRent, before, 'the January review does not touch a frozen tenancy');
console.log('v670 old rent: frozen 20 from 1995 to August 2025, re-based to 400, then 460 and 529');
