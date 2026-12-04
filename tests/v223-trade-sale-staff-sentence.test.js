/* "All 0 employees kept their jobs" on a sale with no staff. No staff, no sentence; one employee reads as one. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { acceptTradeSale } = await import('../src/systems/businessExits.js');
function sale(staff) {
  const s = createNewLifeState({ country: 'gbr', seed: 77 }); ensureExtendedState(s); s.money.cash = 100000;
  const b = { id: 'st-test', name: 'Test', country: 'gbr', typeId: 'cafe', capitalInvested: 10000, monthlyRev: 1000, monthlyCost: 500, staff, equityOwned: 100, debtLocal: 0, lastPL: { net: 0 } };
  s.career.businesses = [b]; s.career.business = b;
  acceptTradeSale(s, b, 9000);
  return s.journal.map(j => j.text).find(t => /^Sold Test to/.test(t));
}
const mk = n => Array.from({ length: n }, (_, i) => ({ id: 'e' + i, name: 'E' + i, role: 'server', salary: 1000, morale: 50 }));
const none = sale([]); assert.ok(none, 'sale journalled'); assert.ok(!/employee|jobs|Morale/.test(none), none);
const one = sale(mk(1)); assert.ok(/Your one employee kept their job/.test(one) && !/All 1/.test(one), one);
const three = sale(mk(3)); assert.ok(/All 3 employees kept their jobs/.test(three), three);
console.log('v223 S6b2: the staff sentence only prints when there is staff - OK');
