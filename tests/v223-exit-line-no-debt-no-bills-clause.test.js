/* Sale and closure lines in businessEngine: no debt, no "0 GBP went to its unpaid bills" clause. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { sellBusiness, closeBusiness } = await import('../src/systems/businessEngine.js');
for (const mode of ['sale', 'close']) for (const debt of [0, 2000]) {
  const s = createNewLifeState({ country: 'gbr', seed: 77 }); ensureExtendedState(s); s.money.cash = 100000;
  const b = { id: 'nd', name: 'Test', country: 'gbr', typeId: 'cafe', capitalInvested: 10000, monthlyRev: 1000, monthlyCost: 500, staff: [], equityOwned: 100, debtLocal: debt, lastPL: { net: 0 } };
  s.career.businesses = [b]; s.career.business = b;
  mode === 'sale' ? sellBusiness(s, b) : closeBusiness(s, b, 'test');
  const line = s.journal.map(j => j.text).find(t => /Test/.test(t) && /(Sold|closed)/.test(t) && /(paid to you|returned to you)/.test(t));
  assert.ok(line, `${mode}/${debt}: exit line journalled`);
  if (debt === 0) assert.ok(!/unpaid bills|\b0 GBP went/.test(line), `${mode}: ${line}`);
  else assert.ok(/2,000 GBP went to its unpaid bills/.test(line), `${mode}: ${line}`);
}
console.log('v223 S6c: exit lines name the bills only when there were bills - OK');
