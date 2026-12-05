/* v676p: the month selector. A closed month is read back as it printed then: from his working save after real rolls, and for a
   shop abroad whose revenue printed converted (the store keeps the printed figure, never the raw one). */
import assert from 'node:assert/strict';
import { gl, hs, docs, openSave, closeScene, upToNetWorth } from './fixtures/v676o-his-save.mjs';
const views = await import('../src/ui/views.js');
const { convertCurrency } = await import('../src/data/economy.js');
const { formatMoney } = await import('../src/data/countries.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const sel = (S, month) => views.renderStatementWithHistoryHtml(S, month ? { stmtMonth: month } : {});
const count = (html, re) => (html.match(re) || []).length;

/* 1. nothing held yet: no control that does nothing, the screen says why, and the slip is the one it always was */
{
  const S = openSave(); closeScene(S);
  const html = sel(S);
  assert.equal(count(html, /data-filter="stmtMonth"/g), 0, 'no selector when there is no older month to choose');
  assert.equal(count(html, /No past months are held yet/g), 1, 'the empty state says so, once');
  assert.ok(html.endsWith(docs.renderMonthlyCashflowSlipHtml(S)), 'the slip under it is unchanged');
}

/* 2. three real rolls from his save */
{
  const S = openSave(); closeScene(S);
  for (let i = 0; i < 3; i++) { gl.advanceSingleTurn(S); closeScene(S); }
  assert.equal(`${S.month}/${S.year}`, '8/1998');
  const held = hs.heldStatements(S);
  assert.deepEqual(held.map(x => `${x.month}/${x.year}`), ['6/1998', '7/1998', '8/1998']);
  const latestKey = `${docs.computeMonthlyStatement(S).month}/${docs.computeMonthlyStatement(S).year}`;
  const html = sel(S);
  const options = [...html.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].map(m => [m[1], m[2].trim()]);
  assert.deepEqual(options, [['', `${latestKey} (latest)`], ...held.map(x => `${x.month}/${x.year}`).filter(k => k !== latestKey).reverse().map(k => [k, k])], 'latest first, then older months newest first, the latest month listed once');
  assert.equal(count(html, /Held: /g), 1, 'the months held are named once');
  assert.ok(html.includes('What moved your net worth') || html.includes('from your next month'), 'the latest slip keeps its live net worth block');

  /* choosing an older month prints the statement as it was stored */
  const old = hs.findHeldStatement(S, 6, 1998);
  const picked = sel(S, '6/1998');
  assert.ok(picked.includes(upToNetWorth(docs.renderMonthlyStatementHtml(S, old, { held: true }))));
  assert.ok(picked.includes('<span class="figs">6/1998</span>'), 'the slip head names the month');
  assert.ok(!picked.includes('What moved your net worth') && !picked.includes('Net worth, all of it'), 'no live net worth block under a past month');
  assert.equal(count(picked, /<option [^>]*selected/g), 1, 'one option is marked, the chosen month');
  assert.ok(/<option value="6\/1998" selected>/.test(picked));

  /* a month the store does not hold falls back to the latest rather than printing nothing or inventing one */
  assert.equal(sel(S, '3/1990'), html, 'a month never held shows the latest');
  assert.equal(hs.heldStatements(S).length, 3, 'reading does not change the store');
}

/* 3. a shop abroad: the held figure is the one that printed, converted, and later changes to the shop do not move it */
{
  const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e9;
  const shop = createBusiness(S, 'cafe', 'Nile Roast', { mode: 'part_time' }).biz;
  shop.country = 'egy'; shop.figuresCurrency = 'egy';
  shop.lastPL = { year: 2025, month: 2, revenue: 9000, costs: 7000, tax: 500, net: 1500, items: [], capacity: [] };
  S.career.businesses = [shop];
  S.money.lastMonthSummary = { income: 9000, tax: 0, housing: 0, living: 0, debt: 0, support: 0, net: 28000, livingBusiness: 8000, incomeParts: [{ label: `Business revenue: ${shop.name}`, amount: 9000 }] };
  assert.equal(hs.recordHouseholdStatement(S), true);
  const kept = hs.heldStatements(S)[0];
  const home = Math.round(convertCurrency(9000, 'egy', 'usa', 2025));
  const row = kept.incomeLines.find(l => l.label.startsWith('Business revenue'));
  assert.equal(row.amount, home, 'the store holds the household figure, not the shop figure 9,000');
  assert.ok(row.label.includes(`${formatMoney(9000, 'egy')} at ${convertCurrency(1, 'egy', 'usa', 2025).toFixed(4)}`), 'and its label names the shop figure and the rate');
  const before = docs.renderMonthlyStatementHtml(S, kept, { held: true });
  assert.ok(before.includes(`+${formatMoney(home, 'usa')}`));
  /* the shop's books move on, the held month does not */
  shop.lastPL.revenue = 1; S.money.lastMonthSummary.incomeParts[0].amount = 1; shop.country = 'usa'; shop.figuresCurrency = 'usa';
  assert.equal(docs.renderMonthlyStatementHtml(S, hs.heldStatements(S)[0], { held: true }), before, 'a held month prints the same after the shop changes');
}
console.log('v676p month selector reads back rolled and converted months: ok');
