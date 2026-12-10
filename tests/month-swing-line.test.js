/* THE MONTH'S SWING, SAID ONCE AND ONLY ON A LOW MONTH.
   Parent ruling, 10 Dec 2026, wording his: "Takings here swing by about a fifth either way from month to month with nothing
   having changed. A low month is just the month, not a fault in the shop." It prints under the street and cap lines, and only
   when the month came in under the shop's own recent average: an explanation for a low month, not an excuse for every month.
   Two things this pins, both of them the ruling rather than the current output: the exact words, and the condition that a
   month at or above its own average says nothing. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const B = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const LINE = 'Takings here swing by about a fifth either way from month to month with nothing having changed. A low month is just the month, not a fault in the shop.';
const S = createNewLifeState({ country: 'egy', seed: 5, familyTier: 'wealthy', birthYear: 1995 });
ensureExtendedState(S);
S.year = 1998; S.month = 3; S.player.age = 30; S.money.cash = 1e9; S.city = 'Cairo';
B.createBusiness(S, 'cafe', 'Swing', { mode: 'full_time' });
const biz = S.career.businesses.at(-1);
for (let m = 0; m < 5; m++) {
  S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
  computeBusinessMonthFull(S, biz);
}
const settled = biz.history.slice(-6).filter(h => h && Number(h.revenue) > 0);
assert.ok(settled.length >= 3, 'the shop has settled months to average (' + settled.length + ')');
const last = settled[settled.length - 1];
/* the line averages the months behind the one being shown, and the month being shown is the last settled one here, so it is
   left out of the average exactly as the screen leaves it out */
const prior = settled.filter(h => !(Number(h.year) === Number(last.year) && Number(h.month) === Number(last.month)));
assert.ok(prior.length >= 2, 'there are months behind the one on screen to average (' + prior.length + ')');
const average = prior.reduce((n, h) => n + Number(h.revenue || 0), 0) / prior.length;
const render = (revenue) => {
  biz.lastPL = { ...last, revenue, profit: revenue - Number(last.costs || 0), net: revenue - Number(last.costs || 0) - Number(last.tax || 0) };
  return String(renderBusinessWorkspace(S, biz, 'money') || '');
};
/* 1. a month under the shop's own average says the line, once, in the ruling's words */
const low = render(Math.round(average * 0.8));
assert.equal(low.split(LINE).length - 1, 1, 'a low month prints the swing line exactly once');
/* 2. a month at its average, and a month above it, say nothing: the line is not an excuse for every month */
assert.ok(!render(Math.round(average)).includes(LINE), 'a month at the average prints no swing line');
assert.ok(!render(Math.round(average * 1.15)).includes(LINE), 'a month above the average prints no swing line');
/* 3. a shop with no settled history behind it has no average to be under, so it says nothing either */
{
  const S2 = createNewLifeState({ country: 'egy', seed: 5, familyTier: 'wealthy', birthYear: 1995 });
  ensureExtendedState(S2);
  S2.year = 1998; S2.month = 3; S2.player.age = 30; S2.money.cash = 1e9; S2.city = 'Cairo';
  B.createBusiness(S2, 'cafe', 'Fresh', { mode: 'full_time' });
  const fresh = S2.career.businesses.at(-1);
  const pl = computeBusinessMonthFull(S2, fresh);
  fresh.lastPL = pl;
  assert.ok(!String(renderBusinessWorkspace(S2, fresh, 'money') || '').includes(LINE), 'a shop with one month behind it has no average and prints nothing');
}
console.log('ok month swing line');
