/* v676cl: the net-worth block printed each parent and its only child with the same figure. The play tester read the block on his
   own save and found "Cash +27,762 EGP" twice, one over the other, and "Savings -68 EGP" over "and 1 smaller line -68 EGP". The
   money was right and the column could not be added up, because the same figure was offered twice and a player reading down it
   counted that money twice. A component whose whole change is carried by one named line, or only by lines too small to name, now
   prints once. A component with two or more parts keeps its total and its parts: there the parts are the breakdown.
   This fixture is his May 1998 save with last month's lines moved by the tester's own figures (cash -27,762, savings +68), not a
   saved game from the publisher. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const C = await import('../src/core/schema.js');
const V = await import('../src/ui/views.js');

/* every printed row of the block, in order: its label and its figure, parent and child rows alike */
const rowsOf = (S) => {
  const html = String(V.renderFinanceTabHtml(S, {}));
  const b = (html.match(/<div data-chart="net-worth-change"[\s\S]*?<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0">[\s\S]*?<\/div>/) || [''])[0];
  assert.ok(b, 'the net-worth change block renders');
  return [...b.matchAll(/<div style="display:flex;justify-content:space-between;gap:12px;padding:(5|3|7)px[^"]*">([\s\S]*?)<\/div>/g)]
    .map(m => ({ kind: m[1] === '3' ? 'child' : 'parent', cells: m[2].replace(/<[^>]+>/g, '\u0001').split('\u0001').map(s => s.trim()).filter(Boolean) }))
    .map(({ kind, cells }) => ({ kind, label: cells[0], fig: cells.slice(1).join(' ') }));
};
const withPrev = (mutate) => {
  const S = openSave();
  const lines = Object.fromEntries(C.netWorthLines(S).map(l => [l.id, l.value]));
  mutate(lines);
  S.netWorthLastMonth = { year: S.month > 1 ? S.year : S.year - 1, month: S.month > 1 ? S.month - 1 : 12, lines };
  return S;
};
const show = (rows) => JSON.stringify(rows.map(r => r.label + ' ' + r.fig));

/* 1. one named line carries the whole change: the money prints once, under the name that says what the money is */
{
  const rows = rowsOf(withPrev(l => { l.cash -= 27762; }));
  const cash = rows.filter(r => /^cash$/i.test(r.label));
  assert.equal(cash.length, 1, 'Cash prints once, not as a parent and then again as its only child: ' + show(rows));
  assert.equal(cash[0].fig, '+27,762 EGP', 'and it keeps its sign and its currency');
}

/* 2. the tester's own case: cash down 27,762 and savings up 68. No row repeats the row above it, and no "smaller line" row
      repeats the figure of the component it belongs to. */
{
  const rows = rowsOf(withPrev(l => { l.cash -= 27762; l.savings += 68; }));
  for (let i = 1; i < rows.length; i++) {
    assert.ok(!(rows[i - 1].label === rows[i].label && rows[i - 1].fig === rows[i].fig),
      `"${rows[i].label} ${rows[i].fig}" is printed twice, one over the other: ` + show(rows));
  }
  const smallIdx = rows.findIndex(r => /smaller line/i.test(r.label));
  if (smallIdx > 0) {
    assert.notEqual(rows[smallIdx - 1].fig, rows[smallIdx].fig,
      'an "and N smaller lines" row does not repeat the figure of the line above it: ' + show(rows));
  }
  assert.ok(rows.filter(r => /^savings$/i.test(r.label)).length <= 1, 'Savings prints at most once: ' + show(rows));
}

/* 3. a component with two real parts still shows its total and its parts: the fix must not flatten a breakdown */
{
  const rows = rowsOf(withPrev(l => { l['home:prop_84'] = (l['home:prop_84'] || 0) - 120000; l['home:prop_275'] = (l['home:prop_275'] || 0) + 90000; }));
  const homes = rows.findIndex(r => /^property$/i.test(r.label));
  assert.ok(homes >= 0, 'the Property component prints its total: ' + show(rows));
  assert.ok(rows.length > homes + 1, 'and its parts print under it: ' + show(rows));
  const num = (fig) => {
    const neg = String(fig).trim().startsWith('-') || String(fig).includes('\u2212');
    return (neg ? -1 : 1) * Number(String(fig).replace(/[^0-9]/g, ''));
  };
  const total = num(rows[homes].fig);
  const parts = [];
  for (let i = homes + 1; i < rows.length && rows[i].kind === 'child'; i++) if (!/smaller line/i.test(rows[i].label)) parts.push(rows[i]);
  const sum = parts.reduce((n, r) => n + num(r.fig), 0);
  assert.equal(sum, total, 'and the parts add up to the total above them: ' + show(rows));
}

/* 4. the block still totals to the header figure, and the change is the sum of the lines */
{
  const rows = rowsOf(withPrev(l => { l.cash -= 27762; }));
  const total = rows[rows.length - 1];
  assert.match(total.label, /Net worth/i, 'the last row is the net worth total');
  assert.ok(/,\s*\+27,762 EGP/.test(total.fig), 'and its change is the change of the lines above it: ' + total.fig);
}
console.log('ok v676cl a parent and its only child print once');
