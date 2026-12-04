import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');
/* v517 — THE CASH CHART'S LABELS SAY BALANCE.
   Two line charts sit one above the other. The income chart's labels are that period's money in and
   out ("1993: in 4,519 EGP, out 768 EGP"); the cash chart's labels are balances. Bare figures in the
   cash chart could be read as the income chart's, so its labels carry the word. Net worth keeps its
   own bare figures: its label already says net worth and the number is the year's. */
const S = sc.createNewLifeState({ country: 'egy', seed: 517, birthYear: 1970 }); sc.ensureExtendedState(S);
S.year = 1996; S.month = 1; S.player.age = 26;
sc.recordLedgerEntry(S, 5000, 'Salary', 'salary', 'cash', 5000);
S.month = 2; sc.recordLedgerEntry(S, -1200, 'Rent', 'rent', 'cash', 3800);
S.month = 3; sc.recordLedgerEntry(S, 5000, 'Salary', 'salary', 'cash', 8800);
S.financeHistory = [{ year: 1994, age: 24, netWorth: 1200 }, { year: 1995, age: 25, netWorth: 2400 }];
const html = views.renderFinanceTabHtml(S, { finSub: 'cashflow' });
const labels = [...html.matchAll(/<div class="chart-labels"[^>]*>([\s\S]*?)<\/div>/g)].map(m => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
const cash = labels.find(l => /balance/.test(l));
assert.ok(cash, 'the cash chart labels carry the word balance');
assert.match(cash, /Mar 1996: balance 8,800 EGP/, 'each cash label reads period, then balance, then the figure');
assert.ok(!/balance/.test(labels.find(l => /in \d/.test(l)) || ''), 'the income chart keeps its in/out labels');
const nw = labels[labels.length - 1];
assert.match(nw, /^\s*19\d\d: [\d,.\u2212-]+ EGP/, 'the net worth chart is drawn, with bare figures: that chart is already named');
assert.ok(!/balance/.test(nw), 'net worth labels stay bare');
console.log('v517 ok');
