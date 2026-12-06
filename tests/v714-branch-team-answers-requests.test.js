// v714: a person on a branch roster is answered where he is read. The branch Team row carries the same controls the
// parent shop's row has, and the request answers print only for a request that exists.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e9;
const parent = createBusiness(S, 'cafe', 'Corner Cafe', { mode: 'part_time' }).biz;
parent.lastPL = { year: 2025, month: 2, revenue: 5000, costs: 4200, tax: 0, net: 800, items: [], capacity: [] };
const branch = { ...parent, id: 'branch1', isBranch: true, parentBusinessId: parent.id, name: 'Corner Cafe Nasr City', city: 'Cairo',
  staff: [
    { id: 'e1', name: 'Mona Fahmy', role: 'barista', wageLocal: 900, skill: 55, morale: 40, request: { kind: 'raise', expires: '2025-06' } },
    { id: 'e2', name: 'Tarek Ali', role: 'cashier', wageLocal: 800, skill: 60, morale: 50, request: { kind: 'training', expires: '2025-06' } },
    { id: 'e3', name: 'Hala Said', role: 'barista', wageLocal: 850, skill: 62, morale: 70 }
  ], lastPL: { ...parent.lastPL } };
S.career.businesses = [parent, branch];
const html = renderBusinessWorkspace(S, branch, 'team');
const rows = html.split('<div class="bd-person">').slice(1);
const row = id => rows.find(r => r.includes(`data-staff="${id}"`)) || '';
for (const id of ['e1', 'e2', 'e3']) {
  const r = row(id);
  assert.ok(r, `a row for ${id}`);
  assert.ok(r.includes(`data-action="biz-ops-dayoff" data-biz="branch1" data-staff="${id}"`), 'the day off is wired to the branch');
  assert.ok(r.includes(`data-action="biz-train" data-biz="branch1" data-staff="${id}"`), 'the course is wired to the branch');
  assert.ok(r.includes('Give the day off · morale +8'), 'the day off says what it gives');
}
assert.ok(row('e1').includes('data-accept="yes">Raise 10%'), 'a pay review is answered');
assert.ok(!row('e3').includes('data-accept='), 'nobody without a request gets an answer button');
assert.ok(row('e2').includes('data-accept="no">Decline request'), 'any request can be declined');
/* v794 moved this line: the shop pays for its own training out of its own money, so the note states the cost, who pays it and
   the skill it buys instead of naming the button to press. The test moves with the rule that moved it, named here; the button
   itself is still asserted above, and its own label still carries the cost. */
assert.ok(row('e2').includes("The course costs 400 USD from the shop's own money and takes Tarek Ali from skill 60 to 68."), 'a course request states the cost, who pays it and the skill it buys');
assert.ok(row('e2').includes('Train · 400 USD'), 'and the button that answers it names the cost it charges');
assert.ok(html.includes('Mona Fahmy</strong><small>barista · wants a pay review'), 'the ask is named on the row');
assert.ok(html.includes('Hala Said</strong><small>barista</small>'), 'and a person who asked for nothing is not labelled');
console.log('v714 branch team answers requests: ok');
