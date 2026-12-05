/* The Gazette prints the date in its header and dateline, so the "still waiting" pay-review line must not start with a year.
   P4c — this test used to collect its sample by ticking 40 months and asserting the line appeared in more than one
   calendar year, which pinned the defect a play tester found in June 1998: one unanswered ask re-announced every
   January. The sample now comes from answering each ask and letting the next one come round, so the subject here is
   only what the sentence looks like. One line per ask is pinned by p4c-one-waiting-line-per-ask. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickEmployeeChoice, answerEmployeeRequest } = await import('../src/systems/businessPeople.js');
const s = createNewLifeState({ country: 'usa', seed: 55 }); ensureExtendedState(s); s.year = 2026; s.month = 1;
const b = { id: 'b', name: 'Test business', country: 'usa' }, e = { id: 'e', name: 'Test Worker', role: 'cashier', wageLocal: 2000, morale: 20 };
for (let i = 0; i < 40; i++) {
  e.morale = 20; e.unhappyMonths = 0;
  tickEmployeeChoice(s, b, e);
  if (e.request && e.waitingLoggedYear !== undefined) answerEmployeeRequest(s, b, e, true);
  s.month++; if (s.month > 12) { s.month = 1; s.year++; }
}
const waiting = s.journal.map(j => j.text).filter(t => /still waiting on the answer/.test(t));
assert.ok(waiting.length >= 2, 'several asks were announced: ' + waiting.length);
for (const t of waiting) assert.ok(!/^\d{4}: /.test(t), 'no year prefix: ' + t);
assert.ok(waiting.every(t => /^Test Worker at Test business is still waiting on the answer about the /.test(t)));
console.log('pay review line without year prefix ok: ' + waiting.length + ' lines');
