/* "3,760 GBP paid unpaid bills": a sale or closure line read as if the bills had paid something. The money went to the bills. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { sellBusiness, closeBusiness } = await import('../src/systems/businessEngine.js');
for (const mode of ['sale', 'close']) {
  const s = createNewLifeState({ country: 'gbr', seed: 77 }); ensureExtendedState(s); s.money.cash = 100000;
  const b = { id: 'debt-test', name: 'Test', country: 'gbr', typeId: 'cafe', capitalInvested: 10000, monthlyRev: 1000, monthlyCost: 500, staff: [], equityOwned: 100, debtLocal: 2000, lastPL: { net: 0 } };
  s.career.businesses = [b]; s.career.business = b;
  mode === 'sale' ? sellBusiness(s, b) : closeBusiness(s, b, 'test');
  const line = s.journal.map(j => j.text).find(t => /unpaid bills/.test(t) && /Test/.test(t));
  assert.ok(line, mode + ': an exit line names the unpaid bills');
  assert.ok(!/paid unpaid bills/i.test(line), mode + ': ' + line);
  assert.ok(/went to its unpaid bills/.test(line), mode + ': ' + line);
}
console.log('v223 S6: exit lines say where the money went - OK');
