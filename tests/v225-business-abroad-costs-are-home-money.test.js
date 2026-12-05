/* v225 (0006) - A PROFITABLE BUSINESS ABROAD CHARGES THE HOUSEHOLD IN HOME MONEY, AND THE STATEMENT ROW IS THE SUM OF ITS LINES.
   Fixes months settled from here on. Months already stored are not rewritten: a summary without bizHomeMoney prints as before. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { renderMonthlyCashflowSlipHtml } = await import('../src/ui/documents.js');
const { convertCurrency } = await import('../src/data/economy.js');

/* v674 - test updated for the owner-hours border ruling, not a fault fixed. This synthetic shop had no staff and traded on the
   owner's 18 hours, which v557 says he cannot give in a country he is not in: a foreign shop with nobody on its roster now
   serves nobody. The shop keeps one person behind the counter so the currency arithmetic this test is about still has a
   profitable month to read. */
const shop = (country, book) => ({ id: 'b1', name: 'Test Shop', typeId: 'roastery_chain', country, figuresCurrency: book, staff: [{ id: 'e1', name: 'A B', role: 'chef', wageLocal: 300, morale: 60, skill: 55, fit: 'average', personId: 'p_e1' }], employees: 1, level: 1, capitalInvested: 500000, history: [], monthlyRev: 80000, monthlyCost: 20000, monthsLosing: 0, premises: { district: 'x' } });
function month(country, book) {
  const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.player.age = 40; S.year = 1998; S.month = 5; S.money.cash = 5000000;
  S.career.businesses = [shop(country, book)];
  const cash0 = S.money.cash;
  settleHouseholdMonth(S);
  return { S, moved: Math.round(S.money.cash - cash0) };
}

/* 1. The arithmetic: a profitable GBP-booked shop under an EGP household. The summary's business living equals the converted
   costs the ledger posted, and the cash moved equals the summary net. */
{
  const { S, moved } = month('gbr', 'gbr');
  const pl = S.career.businesses[0].lastPL;
  assert.ok(pl.net > 0, 'the month is a profitable one');
  const sum = S.money.lastMonthSummary;
  const homeCosts = Math.round(convertCurrency(pl.costs, 'gbr', 'egy', 1998));
  assert.ok(Math.abs(sum.livingBusiness - homeCosts) <= 1, `livingBusiness ${sum.livingBusiness} is the costs in home money ${homeCosts}, not ${pl.costs} pounds`);
  const posted = S.ledger.filter(e => e.year === 1998 && e.month === 5 && /^Business costs/.test(e.label)).reduce((a, e) => a - e.delta, 0);
  assert.ok(Math.abs(sum.livingBusiness - posted) <= 1, 'the summary and the ledger line carry the same costs');
  assert.equal(moved, sum.net, 'the cash moved is the summary net');
  assert.equal(sum.bizHomeMoney, true, 'a month settled now says its business figures are home money');
}

/* 2. Same-currency business is unchanged. */
{
  const { S } = month('egy', 'egy');
  const sum = S.money.lastMonthSummary, pl = S.career.businesses[0].lastPL;
  assert.equal(sum.livingBusiness, Math.round(pl.costs));
}

/* 3. The statement of a new month: the row is the sum of its lines to the unit, lines are costs only, no credit among the costs. */
{
  const { S } = month('gbr', 'gbr');
  const html = renderMonthlyCashflowSlipHtml(S);
  const rowOf = label => { const m = html.match(new RegExp('<span>' + label + '</span><strong class="figs[^"]*">[^<]*?([\\d,]+) EGP')); return m ? Number(m[1].replace(/,/g, '')) : null; };
  const row = rowOf('Your businesses');
  const lines = [...html.matchAll(/<span>[^<]*: running costs<\/span><span class="figs">[^<]*?([\d,]+) EGP/g)].map(m => Number(m[1].replace(/,/g, '')));
  assert.ok(row > 0 && lines.length === 1, 'one company line under the row');
  assert.equal(lines.reduce((a, b) => a + b, 0), row, 'Your businesses equals the lines under it');
  assert.ok(!/running costs &amp; tax/.test(html), 'new months print costs only in the company lines');
  assert.ok(!/Company money that came back/.test(html) || /text-good">\+[\d,]+ EGP<\/strong><\/div>/.test(html), 'a credit, if any, is an income line with a plus');
}

/* 4. A summary stored before this change (no flag) prints exactly as it did: row, "& tax" lines, balancing line in the cost block. */
{
  const { S } = month('gbr', 'gbr');
  const old = { ...S.money.lastMonthSummary }; delete old.bizHomeMoney;
  S.money.lastMonthSummary = old;
  const html = renderMonthlyCashflowSlipHtml(S);
  assert.match(html, /running costs &amp; tax/, 'a stored statement keeps its older company lines');
  const same = renderMonthlyCashflowSlipHtml(S);
  assert.equal(html, same, 'rendering is stable');
}
console.log('v225 business abroad test: pass');
