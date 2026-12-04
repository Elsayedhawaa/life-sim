import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');
/* v514 — MONEY HISTORY COUNTS ONE HISTORY, AND NAMES EACH SCOPE ON SCREEN.
   Fixture: three ledger lines. Two are in the cash account (a gift in, rent out); the third is
   savings interest, which the money-in/out chart must not count because a move between accounts
   writes a line in each and would be counted twice. So the panel's two counts are 3 (every line,
   the header pill) and 2 of 3 (the cash charts), and both say so in the same words. */
const S = sc.createNewLifeState({ country: 'gbr', seed: 514, birthYear: 1990 }); sc.ensureExtendedState(S);
S.year = 2020; S.month = 3; S.player.age = 30;
sc.recordLedgerEntry(S, 1000, 'Gift', 'gift', 'cash', 1000);
S.month = 4; sc.recordLedgerEntry(S, -400, 'Rent', 'rent', 'cash', 600);
sc.recordLedgerEntry(S, 500, 'Interest', 'interest', 'savings', 500);
const html = views.renderFinanceTabHtml(S, { finSub: 'cashflow' });
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(text.includes('3 transactions recorded'), 'the pill counts every line, cash or not');
assert.equal((text.match(/2 of 3 transactions are in the cash account/g) || []).length, 2, 'both cash charts name the same scope against the whole');
assert.ok(!/cash entries|recorded cash transactions|cash lines, oldest/.test(text), 'the old second wording for the same lines is gone');
/* The money totals are a sum, not a count: 1,000 in and 400 out, from the cash lines only. */
assert.ok(html.includes('data-total-in="1000"') && html.includes('data-total-out="400"'), 'the totals sum the cash lines and nothing else');
/* Thin ledger: one line, so both charts are missing history and the note carries the same scope. */
const T = sc.createNewLifeState({ country: 'gbr', seed: 514, birthYear: 1990 }); sc.ensureExtendedState(T);
T.year = 2020; T.month = 3; T.player.age = 30;
sc.recordLedgerEntry(T, 1000, 'Gift', 'gift', 'cash', 1000);
const thin = views.renderFinanceTabHtml(T, { finSub: 'cashflow' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(thin.includes('1 transaction recorded'), 'one line reads as one transaction, not "1 transactions"');
assert.ok(!/0 of 1/.test(thin), 'the thin note never prints a scope it cannot show');
console.log('v514 ok');
