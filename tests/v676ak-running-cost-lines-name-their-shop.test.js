// v676ak - THE RUNNING-COST LINES NAME THEIR SHOP TOO.
// v676ai named the place on every revenue line. The same statement still printed "Testfield Specialty: running costs" - the biggest
// running cost on it, 18,084 EGP - beside "Hawaa Specialty, Second shop Edinburgh: running costs", so the one figure a reader most
// needs to place was the one they could not. The same rule now covers both families: the name carries the city when the stored name
// does not, the shop is found by name or name-plus-city, and no two shop lines on one statement share a label. A stored month is
// not rewritten; its labels are placed when they print, like the revenue lines.
import assert from 'node:assert/strict';
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { computeMonthlyStatement, renderMonthlyStatementHtml } from '../src/ui/documents.js';

const S = openSave();
const bookName = (s) => String(s || '').split(' — ').join(', ').trim();
const shops = (S.career && Array.isArray(S.career.businesses) ? S.career.businesses : []).filter(b => b && !b.dead);
assert.ok(shops.length >= 2, 'the save runs more than one shop: ' + shops.length);

const stmts = [];
for (let i = 0; i < 4; i++) {
  advanceSingleTurn(S);
  closeScene(S);
  const st = computeMonthlyStatement(S);
  if (st && !st.nothingSettled) stmts.push(st);
}

/* the shop a line names, by its name or its name-plus-city, and whether that label says the place */
const shopOf = (named) => {
  const raw = String(named || '').replace(/ \([^()]* at [\d.]+\)$/, '').trim();
  return shops.find(b => bookName(b.name) === bookName(raw))
    || shops.find(b => bookName(`${b.name}, ${b.city || ''}`) === bookName(raw));
};

let costLines = 0, placed = 0;
for (const st of stmts) {
  const cost = ((st.businesses && st.businesses.lines) || []).filter(l => /: running costs( & tax)?$/.test(String(l.label)));
  if (!cost.length) continue;
  costLines += cost.length;
  const labels = cost.map(l => String(l.label));
  assert.equal(new Set(labels).size, labels.length, `${st.month}/${st.year}: no two running-cost lines share a label: ${labels.join(' | ')}`);
  for (const line of cost) {
    const named = String(line.label).replace(/: running costs( & tax)?$/, '').trim();
    const shop = shopOf(named);
    if (!shop) continue; /* a statement stored before the shops carried a place keeps its own wording */
    placed += 1;
    const city = String(shop.city || '').trim();
    assert.ok(city.length > 0, `the shop has a city to name: ${shop.name}`);
    assert.ok(named.toLowerCase().includes(city.toLowerCase()),
      `${st.month}/${st.year}: "${line.label}" says which place the shop is in (${city})`);
  }
  /* revenue and cost lines never carry the same shop name twice on one statement */
  const revNames = ((st.incomeLines || [])).filter(l => String(l.label).startsWith('Business revenue: '))
    .map(l => String(l.label).slice('Business revenue: '.length).replace(/ \([^()]* at [\d.]+\)$/, '').trim());
  for (const r of revNames) assert.ok(shopOf(r), `the revenue name is a shop: ${r}`);
}
assert.ok(costLines >= 4, 'the statements measured carry running-cost lines at all: ' + costLines);
assert.equal(placed, costLines, 'every running-cost line on a shop that exists says its place: ' + placed + ' of ' + costLines);

/* the biggest one, in the words the statement prints */
const html = renderMonthlyStatementHtml(S, stmts[stmts.length - 1]);
assert.ok(/Testfield Specialty, Cairo: running costs/.test(html), 'the Cairo shop names Cairo on its running-cost line');
assert.ok(!/Testfield Specialty: running costs/.test(html), 'and no line names the shop without its place');

console.log('v676ak running-cost lines name their shop: ok');
