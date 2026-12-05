// v674b: a branch whose month the team set says so under Sold last month, from the month's own chain.limit. Any other limit
// prints nothing here: the parent shop's Overview names every limit in its own line and a branch would say it twice.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e9;
const parent = createBusiness(S, 'cafe', 'Corner Cafe', { mode: 'part_time' }).biz;
parent.lastPL = { year: 2025, month: 2, revenue: 5000, costs: 4200, tax: 0, net: 800, items: [], capacity: [] };
const base = { ...parent, id: 'branch1', isBranch: true, parentBusinessId: parent.id, name: 'Corner Cafe Nasr City', city: 'Cairo', staff: [] };
const pl = { ...parent.lastPL, items: [{ id: 'a', units: 900, price: 5 }], chain: { limit: 'staff', unitsMonth: 900, serviceUnits: 640 } };
const text = renderBusinessWorkspace(S, { ...base, lastPL: pl }, 'overview').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(text, /The team set the month: the roles this shop sells with are not all filled\./, 'the staff limit is named: ' + text);
for (const limit of ['people', 'stock', 'service', '']) {
  const other = renderBusinessWorkspace(S, { ...base, lastPL: { ...pl, chain: { ...pl.chain, limit } } }, 'overview');
  assert.ok(!other.includes('The team set the month'), `limit ${limit || '(none)'} does not print the staff line`);
}
console.log('v674b branch overview names the staff limit: ok');
