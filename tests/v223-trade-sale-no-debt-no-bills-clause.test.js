/* "0 GBP went to its unpaid bills" on a sale with no debt. No debt, no clause; with debt it still says where the money went. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { acceptTradeSale } = await import('../src/systems/businessExits.js');
function sale(debtLocal) {
  const s = createNewLifeState({ country: 'gbr', seed: 77 }); ensureExtendedState(s); s.money.cash = 100000;
  const b = { id: 'nd-test', name: 'Test', country: 'gbr', typeId: 'cafe', capitalInvested: 10000, monthlyRev: 1000, monthlyCost: 500, staff: [], equityOwned: 100, debtLocal, lastPL: { net: 0 } };
  s.career.businesses = [b]; s.career.business = b;
  acceptTradeSale(s, b, 9000);
  return s.journal.map(j => j.text).find(t => /^Sold Test to/.test(t));
}
const clean = sale(0); assert.ok(clean, 'sale journalled');
assert.ok(!/unpaid bills|\b0 GBP/.test(clean) && /9,000 GBP reached you/.test(clean), clean);
const owing = sale(2000); assert.ok(/2,000 GBP went to its unpaid bills and 7,000 GBP reached you/.test(owing), owing);
console.log('v223 S6b3: the bills clause only prints when there were bills - OK');
