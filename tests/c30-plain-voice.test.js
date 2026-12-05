// c27/c29/c30: no marketing exclamation marks, no system-explained lines, no 2018 app in a 1997 savings circle, no repeated build-instalment journal line.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const v = read('src/ui/views.js');
for (const bad of ['MoneyFellow', 'Pick <strong>Early Slot', 'for disciplined savings!', 'burst-pipe home water damage', 'talking parrot, Arabian horse, or falcon below!', 'without a prior sponsor!', 'Scales the monthly chance', 'every ${currencyUnitWord(S.country)} traced']) assert.ok(!v.includes(bad), 'still in views.js: ' + bad);
assert.ok(!read('src/ui/propertyLandlord.js').includes('not made up'), 'self-defending market line');
assert.ok(!read('src/ui/propertyDevView.js').includes('like every other line on this plan'), 'system-explained line');
assert.ok(!read('src/core/gameLoop.js').includes('No choice was made for you'), 'developer voice in the journal');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, x) => store.set(k, String(x)), removeItem: k => store.delete(k) };
const vv = await import('../src/ui/views.js');
const s = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(s); s.player.age = 30; s.year = 1997;
const fin = vv.renderFinanceTabHtml(s, { finSub: 'banks' }).replace(/<[^>]+>/g, ' ');
assert.ok(!/MoneyFellow|ROSCA/.test(fin), 'MoneyFellows or ROSCA on the 1997 finance screen');
const { recordJournalCapped } = await import('../src/core/schema.js');
for (let i = 0; i < 4; i++) recordJournalCapped(s, 'build_instalment_x', ['same line'], 'career', 1);
assert.equal(s.journal.filter(j => j.text === 'same line').length, 1);
console.log('c30 ok');
// c25: a monthly loss is not "sent home"; unit counts carry thousands separators.
// v676c (parent ruling, 5 Dec 2026): the remittance is no longer a journal sentence at all. The month's own record carries it,
// with the book figure signed, so a loss is still a loss and is still told apart from money sent home. Updated for that rule,
// not a fault fixed.
{ const e = fs.readFileSync(new URL('../src/systems/economyEngine.js', import.meta.url), 'utf8');
  assert.ok(/pl\.remittance = \{ home, book: amountBook/.test(e), 'the month carries its remittance with the book figure signed');
  assert.ok(!/recordJournal\(S, amountBook < 0/.test(e), 'the remittance is not written into his life journal'); }
{ const o = fs.readFileSync(new URL('../src/systems/businessOperations.js', import.meta.url), 'utf8'); assert.ok(!/\$\{q\} units/.test(o), 'unformatted unit count'); }
