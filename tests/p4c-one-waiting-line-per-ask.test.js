/* P4c — a play tester's June 1998 Timeline printed the same "still waiting on the answer about the pay review"
   sentence for Clara Ward three times: once from the chapter shelf and twice in the diary, six months apart, for
   one question the player had never answered. The writer gated the line on the calendar year, so an ask left open
   through a December and a June was re-announced as new. One line per unanswered ask, and the next ask starts its
   own record. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickEmployeeChoice, answerEmployeeRequest } = await import('../src/systems/businessPeople.js');

const s = createNewLifeState({ country: 'usa', seed: 55 }); ensureExtendedState(s); s.year = 1997; s.month = 1;
const b = { id: 'b', name: 'Test business', country: 'usa' }, e = { id: 'e', name: 'Test Worker', role: 'cashier', wageLocal: 2000, morale: 20 };
const waiting = () => s.journal.map(j => j.text).filter(t => /still waiting on the answer/.test(t));
const asked = () => s.journal.map(j => j.text).filter(t => / asked for a pay review\.$/.test(t));

for (let i = 0; i < 30; i++) {
  e.morale = 20; e.unhappyMonths = 0;
  tickEmployeeChoice(s, b, e);
  s.month++; if (s.month > 12) { s.month = 1; s.year++; }
}
const first = waiting();
assert.equal(first.length, 1, 'one unanswered ask is announced once, not once per calendar year: ' + JSON.stringify(first));
assert.ok(/^Test Worker at Test business is still waiting on the answer about the pay review\.$/.test(first[0]), 'verbatim line: ' + first[0]);

for (let i = 0; i < 12 && !e.request; i++) {
  e.morale = 20; e.unhappyMonths = 0;
  tickEmployeeChoice(s, b, e);
  s.month++; if (s.month > 12) { s.month = 1; s.year++; }
}
assert.ok(e.request, 'an ask comes round again once the last one expired');
answerEmployeeRequest(s, b, e, true);
for (let i = 0; i < 12; i++) {
  e.morale = 20; e.unhappyMonths = 0;
  tickEmployeeChoice(s, b, e);
  s.month++; if (s.month > 12) { s.month = 1; s.year++; }
}
assert.equal(waiting().length, 2, 'the next ask is announced once, for its own record: ' + JSON.stringify(waiting()));
assert.ok(asked().length >= 2, 'each new ask still gets its full ask line: ' + JSON.stringify(asked()));
console.log('ok p4c one waiting line per ask');
