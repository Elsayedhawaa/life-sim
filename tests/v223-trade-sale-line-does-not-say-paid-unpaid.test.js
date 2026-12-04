/* The sale-to-a-buyer line read "X paid unpaid bills and Y reached you". The money went to the bills. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { acceptTradeSale } = await import('../src/systems/businessExits.js');
const s = createNewLifeState({ country: 'gbr', seed: 77 }); ensureExtendedState(s); s.money.cash = 100000;
const b = { id: 'debt-test', name: 'Test', country: 'gbr', typeId: 'cafe', capitalInvested: 10000, monthlyRev: 1000, monthlyCost: 500, staff: [], equityOwned: 100, debtLocal: 2000, lastPL: { net: 0 } };
s.career.businesses = [b]; s.career.business = b;
const r = acceptTradeSale(s, b, 9000);
const line = s.journal.map(j => j.text).find(t => /^Sold Test to/.test(t));
assert.ok(line, 'sale journalled: ' + JSON.stringify(r).slice(0, 200));
assert.ok(!/paid unpaid bills/.test(line) && /went to its unpaid bills/.test(line), line);
console.log('v223 S6b: trade-sale line says where the money went - OK');
