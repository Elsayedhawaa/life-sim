// v676ai - EVERY REVENUE LINE SAYS WHERE IT CAME FROM.
// One revenue line read "Business revenue: Hawaa Specialty" while its siblings named Manchester, Edinburgh and Alexandria, so a
// player running more than one shop could not tell which shop the money came from. The label now names the city when the shop's own
// name does not, and leaves a name that already carries it alone. Two shops never share one label. A month settled before the change
// keeps its stored label and prints the place anyway: this is a display transform, the same rule v676h set for the conversion, and no
// stored summary is rewritten.
import assert from 'node:assert/strict';
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { computeMonthlyStatement } from '../src/ui/documents.js';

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
let revenueLines = 0;
for (const st of stmts) {
  const rev = (st.incomeLines || []).filter(l => String(l.label).startsWith('Business revenue: '));
  if (!rev.length) continue;
  revenueLines += rev.length;
  const labels = rev.map(l => String(l.label));
  assert.equal(new Set(labels).size, labels.length, `two shops never share one label in ${st.month}/${st.year}: ${labels.join(' | ')}`);
  for (const line of rev) {
    /* the label may carry a converted amount and its rate after the name; the name is what precedes it */
    const named = String(line.label).slice('Business revenue: '.length).replace(/ \([^()]* at [\d.]+\)$/, '').trim();
    const shop = shops.find(b => bookName(b.name) === bookName(named))
      || shops.find(b => bookName(`${b.name}, ${b.city || ''}`) === bookName(named));
    assert.ok(shop, `${st.month}/${st.year}: the revenue line names a shop that exists: "${line.label}"`);
    const city = String(shop.city || '').trim();
    assert.ok(city.length > 0, `the shop has a city to name: ${shop.name}`);
    assert.ok(named.toLowerCase().includes(city.toLowerCase()),
      `${st.month}/${st.year}: "${named}" says which place the shop is in (${city})`);
  }
}
assert.ok(revenueLines >= 4, 'the statements measured carry revenue lines at all: ' + revenueLines);
console.log('v676ai every revenue line names its shop: ok');
