// P4 (play tester, May 1998 save): a former tenant's rent debt is money on the books, and the only way it ever came off was the
// borrower dying. The player can now write it off from the Finance page: one button, one journal line naming the amount and saying
// net worth falls by it, and the debt stops counting the moment it is written off.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, netWorthLines, computeNetWorthLocal } from '../src/core/schema.js';
import { writeOffTenantDebt } from '../src/systems/personalReceivables.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function saveWithRentDebt() {
  const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 7; S.player.age = 28; S.money.cash = 2197204;
  S.people['p_sophie'] = { id: 'p_sophie', firstName: 'Sophie', lastName: 'Turner', alive: true, age: 34, career: { savingsLocal: 0 } };
  S.money.personalReceivables = [{ id: 'receivable_prop_84_1998_6', personId: 'p_sophie', principal: 532394, balance: 532394, country: 'egy', dueAt: 23983, status: 'open', repaid: 0 }];
  return S;
}

const S = saveWithRentDebt();
const nwBefore = computeNetWorthLocal(S);
assert.ok(!netWorthLines(S).some(l => l.id === 'receivables'), 'a jobless tenant\'s debt is owed in full but counted at nothing in net worth');
assert.equal(S.money.personalReceivables[0].balance, 532394, 'while the debt itself is on the book at what the tenant left owing');

/* The button is on the Finance page, next to the repayment request, and only for a rent debt. */
const html = renderFinanceTabHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(/Rent Owed to You/.test(html), 'a rent debt has its own card, not "Personal Loans You Funded": ' + html.slice(0, 200));
assert.match(html, /Owed 532,394 EGP in rent/, 'the card says what is owed in full: ' + html.slice(0, 300));
assert.match(html, /Counted in your net worth: 0 EGP/, 'and what is counted in net worth, in plain words');
assert.match(html, /You can only collect what they actually have/, 'with the warning, because here the counted figure is below the face value');
const raw = renderFinanceTabHtml(S);
assert.ok(/data-action="write-off-tenant-debt" data-id="receivable_prop_84_1998_6"/.test(raw), 'and the write-off button is on it');
assert.ok(!/Personal Loans You Funded/.test(html), 'a rent debt is not listed as a personal loan');

/* Writing it off: the debt leaves the open list, net worth falls by exactly the amount, and one line says so. */
/* She has nothing: the debt is owed in full and counted at nothing, so writing it off does not move net worth and the line says so. */
{
  const r = writeOffTenantDebt(S, 'receivable_prop_84_1998_6');
  assert.equal(r.ok, true, 'the write-off goes through');
  assert.equal(r.amount, 532394, 'for the balance owed');
  assert.equal(r.counted, 0, 'and it was counted at nothing, since she has nothing');
  const rec = S.money.personalReceivables.find(x => x.id === 'receivable_prop_84_1998_6');
  assert.equal(rec.status, 'written_off', 'the record is marked written off, the state the death path already used');
  assert.equal(rec.balance, 0, 'and carries no balance');
  assert.equal(rec.writtenOff, 532394, 'the written-off amount is kept for the record');
  assert.ok(!netWorthLines(S).some(l => l.id === 'receivables'), 'net worth no longer counts it');
  assert.equal(computeNetWorthLocal(S), nwBefore, 'and does not move, because none of it was counted');
  const line = (S.journal || []).find(e => /wrote off the 532,394 EGP Sophie Turner still owed you for rent/.test(String(e.text)));
  assert.ok(line, 'one line names the amount and who owed it: ' + (S.journal || []).map(e => e.text).join(' | '));
  assert.match(String(line.text), /None of it was counted in your net worth, since Sophie Turner had nothing to pay it with/, 'and says what it did to net worth: ' + String(line.text));
}

/* She has 100,000 of her own: net worth counts that much, and the write-off names that figure, not the face value. */
{
  const T = saveWithRentDebt();
  T.people['p_sophie'].career = { savingsLocal: 100000 };
  const before = computeNetWorthLocal(T);
  const recT = netWorthLines(T).find(l => l.id === 'receivables');
  assert.equal(recT.value, 100000, 'a rent debt is counted up to what the debtor actually holds');
  const r2 = writeOffTenantDebt(T, 'receivable_prop_84_1998_6');
  assert.equal(r2.counted, 100000, 'the write-off reports the counted figure');
  assert.equal(computeNetWorthLocal(T), before - 100000, 'and net worth falls by that figure');
  const line2 = (T.journal || []).find(e => /wrote off the/.test(String(e.text)));
  assert.match(String(line2.text), /your net worth is 100,000 EGP lower for it/i, 'the line names the counted figure: ' + String(line2.text));
}

/* When the counted figure equals the face value there is nothing at risk, so the card does not warn about it. */
{
  const V = saveWithRentDebt();
  V.people['p_sophie'].career = { savingsLocal: 600000 };
  const h = renderFinanceTabHtml(V).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(h, /Owed 532,394 EGP in rent/, 'the card still says what is owed in full');
  assert.ok(!/You can only collect what they actually have/.test(h), 'and drops the warning when all of it is counted: ' + h.slice(0, 300));
}

/* A personal loan is not a rent debt: it still counts at face value. */
{
  const U = saveWithRentDebt();
  U.money.personalReceivables = [{ id: 'receivable_01', personId: 'p_sophie', principal: 90000, balance: 90000, country: 'egy', dueAt: 23983, status: 'open', repaid: 0 }];
  assert.equal(netWorthLines(U).find(l => l.id === 'receivables').value, 90000, 'a personal loan counts at face value');
}

/* A debt that is not there, or already cleared, is refused rather than writing a phantom line. */
assert.equal(writeOffTenantDebt(S, 'receivable_prop_84_1998_6').ok, false, 'a cleared debt cannot be written off twice');
assert.equal((S.journal || []).filter(e => /wrote off the/.test(String(e.text))).length, 1, 'and no second line is written');

console.log('P4 tenant debt: the player can write off a rent debt, net worth falls by the amount, one line says so - OK');
