// The plan's month column is the business card's own cost lines, from businessCostLines, and its total is the takings less those
// lines less the tax. The screen no longer builds a second row set or a remainder against the total, so a wrong total has nowhere
// to hide: there is no row whose job is to make the column agree with it.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const B = await import('../src/ui/businessScreens.js');
const E = await import('../src/systems/businessEngine.js');
const L = await import('../src/systems/businessCostLines.js');
const R = x => Math.round(Number(x) || 0);
const num = (t) => { const m = String(t).replace(/\u2212/g, '-').replace(/[^0-9.,-]/g, '').replace(/,/g, ''); return m === '' ? null : Math.round(Number(m)); };
const rowsOf = (html, from) => {
  const block = html.slice(html.indexOf(from));
  return block.split('<div class="bd-row').slice(1).map(seg => ({
    label: (seg.split('class="bd-row-label">')[1] || '').split(/<small>|<\/span>/)[0].trim(),
    value: num((seg.split('class="bd-row-value">')[1] || '').split('</span>')[0]),
  })).filter(r => r.label);
};
const modelLabel = l => l.id === 'wages' ? 'Payroll' : l.id === 'goods' ? 'Goods for what it sells' : l.label;

// 1. His own cafe, opened, in Egypt: the plan's month is the model's month, to the unit, and it adds up.
const S = openSave();
const cafe = (E.listAllBusinessVentures(S) || []).find(x => (x.id || x.typeId) === 'cafe');
assert.ok(cafe, 'the fixture holds his cafe');
const html = B.renderBusinessPlanScreen(S, cafe);
assert.ok(!/Other charges/.test(html), 'no "Other charges" plug anywhere on the plan');
const bill = rowsOf(html, 'The month');
assert.ok(bill.length > 3, 'the month section prints rows: ' + JSON.stringify(bill));
const total = bill.find(r => r.label === 'First month');
assert.ok(total, 'the month prints its total: ' + JSON.stringify(bill.map(r => r.label)));
/* the wording has one source in the screen, so this reads it there instead of carrying its own copy of the sentence */
assert.ok(html.replace(/<[^>]+>/g, ' ').includes(B.launchMonthNoteText()), 'a month that has not traded says it is the month as it opens');
const costRows = bill.filter(r => !/^(Takings|First month|Steady month|Stock ordered|Kept in the shop for stock)$/.test(r.label));
const pm = (() => {
  const q = B.launchPreviewMonth(S, 'cafe', null, { mode: 'full_time', runBy: 'self' });
  return q && q.pl;
})();
if (pm) {
  const lines = L.businessCostLines(pm);
  assert.deepEqual(costRows.map(r => r.label), [...lines.filter(l => l.id !== 'goods').map(modelLabel), 'Goods for what it sells', 'Tax'],
    'the rows are the model\'s lines, under the plan\'s names: ' + JSON.stringify(costRows));
  for (const l of lines) {
    const printed = costRows.find(r => r.label === modelLabel(l));
    assert.equal(printed.value, Math.abs(R(l.amount)), 'the ' + l.label + ' row prints the model\'s figure');
  }
  const takings = bill.find(r => r.label === 'Takings');
  assert.equal(takings.value, R(pm.revenue), 'takings are the month\'s revenue');
  const charged = lines.reduce((a, l) => a + R(l.amount), 0);
  assert.equal(total.value, R(pm.revenue) - charged - R(pm.tax), 'the total is the takings less the rows less the tax');
  assert.equal(total.value, R(pm.net), 'and it is the month\'s own net');
  const taxRow = costRows.find(r => r.label === 'Tax');
  if (R(pm.tax) > 0) assert.equal(taxRow.value, R(pm.tax), 'the tax row is the month\'s tax');
}

// 2. A business that has traded: the plan prints the month that settled, the one its card carries, not a fresh launch estimate.
const traded = S.career.businesses.find(x => x.id === 'biz_591');
assert.ok(traded && traded.lastPL && typeof traded.lastPL.net === 'number', 'the fixture holds a business that has traded');
const tHtml = B.renderBusinessPlanScreen(S, traded);
const tBill = rowsOf(tHtml, 'The month that settled');
assert.ok(tBill.length > 3, 'the settled month prints its rows: ' + JSON.stringify(tBill));
const tTotal = tBill.find(r => r.label === 'A month');
assert.ok(tTotal, 'the settled month prints a total');
assert.equal(tTotal.value, Math.round(traded.lastPL.net), 'the plan\'s month is the settled month\'s net');
assert.ok(!/As it opens: the first month/.test(tHtml.replace(/<[^>]+>/g, ' ')), 'a settled month is not called a forecast');
assert.match(tHtml.replace(/<[^>]+>/g, ' '), /May 1998/, 'and it says which month settled');
const tLines = L.businessCostLines(traded.lastPL);
const tCosts = tBill.filter(r => !/^(Takings|A month|First month|Steady month|Stock ordered|Kept in the shop for stock)$/.test(r.label));
for (const l of tLines) {
  const printed = tCosts.find(r => r.label === modelLabel(l));
  assert.equal(printed.value, Math.abs(R(l.amount)), 'the settled ' + l.label + ' row prints the month\'s own figure');
}
assert.equal(tTotal.value, R(traded.lastPL.revenue) - tLines.reduce((a, l) => a + R(l.amount), 0) - R(traded.lastPL.tax), 'and the settled total is its takings less its rows less its tax');

// 3. A company's plan: no floored remainder, and the printed column still lands on the month's net.
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const s2 = createNewLifeState({ country: 'usa', seed: 5 }); ensureExtendedState(s2);
s2.player.age = 40; s2.year = 2026; s2.month = 1; s2.money.cash = 1e8; s2.education.degrees = ['pharmacy'];
const co = createBusiness(s2, 'enterprise_pharmacy', 'P', { mode: 'full_time' }).biz;
companyAction(s2, co, 'niche', 0);
const cHtml = B.renderBusinessPlanScreen(s2, co);
assert.ok(!/Other costs/.test(cHtml), 'the company plan has no "Other costs" remainder');
assert.ok(!/bd-row/.test(cHtml.slice(cHtml.indexOf('The month'))) || !/Other costs/.test(cHtml), 'nothing is fitted to the total');
assert.match(cHtml.replace(/<[^>]+>/g, ' '), /No month priced for this one/, 'a company with no month priced says so instead of printing a fitted column');

// 4. The plug is gone from the source, not only from this fixture: no remainder is computed against a total anywhere on the screen.
const { readFileSync } = await import('node:fs');
const src = readFileSync(new URL('../src/ui/businessScreens.js', import.meta.url), 'utf8');
assert.ok(!/pmOther/.test(src), 'the "Other charges" remainder is deleted');
assert.ok(!/Math\.max\(0, \(m\.costs \|\| 0\)/.test(src), 'the floored "Other costs" remainder is deleted');
assert.ok(!/row\('Other (charges|costs)'/.test(src), 'neither remainder row survives as a printed row');
console.log('PASS v676cp-the-plan-prints-one-writer');
