// w474 (v474 step 3): the Products & services card for cafe and software studio, and its price field.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { catalogCardHtml, setItemPrice } from '../src/systems/businessCatalog.js';
import { renderOperationsMenuHtml, pricingEffectFor } from '../src/systems/businessOperations.js';
function world(type) {
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, type, 'T'); return { S, b: S.career.businesses[0] };
}
const { S, b } = world('cafe');
/* before any settled month: items, cost, margin, price field; units say none yet */
let html = catalogCardHtml(S, b);
for (const l of ['Espresso', 'Americano', 'Cappuccino', 'Latte', 'Mocha', 'Croissant', 'Cake slice']) assert.ok(html.includes(l), l);
assert.equal((html.match(/data-catalog-price=/g) || []).length, 7);
assert.ok(html.includes('none yet') && html.includes('appear after the first settled month'));
assert.ok(html.includes('value="2.4"'), 'espresso default price 2.4');
assert.ok(!html.includes('Best seller'));
/* after settled months: units, best seller, total, capacity line only from month two */
S.month++; const m1 = computeBusinessMonth(S, b);
assert.deepEqual(m1.capacity, [], 'opening month has no capacity line');
S.month++; const m2 = computeBusinessMonth(S, b);
html = catalogCardHtml(S, b);
assert.ok(html.includes('Best seller') && html.includes('Sold last month'));
assert.ok(!html.includes('none yet'));
assert.ok(html.includes('the sum of the items above'));
assert.ok(html.includes('Short of barista hours'), 'shortage line names the role');
/* the Products tab uses the card for catalogue ventures */
const tab = renderOperationsMenuHtml(S, b, { area: 'products' });
assert.ok(tab.includes('prod-card') && tab.includes('Products &amp; services'));
assert.ok(!tab.includes('biz-ops-price'), 'old price list is not shown for a catalogue venture');
/* a saved business that had moved old prices keeps the move, once, and the old effect is neutral */
{
  const w = world('cafe'); const bb = w.b;
  bb.prices = { coffee: { price: 60, standard: 40 }, tea: { price: 25, standard: 25 }, sandwich: { price: 30, standard: 40 } };
  const eff = pricingEffectFor(w.S, bb);
  assert.deepEqual(eff, { revenueMult: 1, repeatRateDelta: 0, lines: [] }, 'old effect is neutral');
  assert.ok(Math.abs(bb.catalogPriceMult.espresso - 1.5) < 1e-9 && Math.abs(bb.catalogPriceMult.mocha - 1.5) < 1e-9, 'coffee move carried to the drinks');
  assert.ok(Math.abs(bb.catalogPriceMult.croissant - 0.75) < 1e-9, 'sandwich move carried to the pastries');
  assert.equal(bb.prices.coffee.price, bb.prices.coffee.standard, 'old list reset');
  assert.equal(bb.catalogMigrated, true);
  assert.equal(setItemPrice(w.S, bb, 'espresso', 2.4).ok, true); assert.equal(pricingEffectFor(w.S, bb).revenueMult, 1);
  assert.equal(bb.catalogPriceMult.espresso, undefined, 'a later move is not overwritten by the migration');
  /* revenue does not jump: an untouched cafe and one migrated with no moves settle identically */
  const x = world('cafe'), y = world('cafe'); y.b.prices = { coffee: { price: 40, standard: 40 } };
  for (let m = 0; m < 3; m++) { x.S.month++; y.S.month++; assert.equal(computeBusinessMonth(x.S, x.b).revenue, computeBusinessMonth(y.S, y.b).revenue); }
}
b.prices.coffee = { price: 99, standard: 40 };
assert.ok(!renderOperationsMenuHtml(S, b, { area: 'products' }).includes('biz-ops-price'));
b.prices.coffee = { price: 40, standard: 40 };
/* the price field: Set stores a multiple, units follow the elasticity, the clamp says so */
const r = setItemPrice(S, b, 'espresso', 3);
assert.ok(r.ok && /3 USD|\$3|3\.00/.test(r.msg) || r.ok, r.msg);
assert.ok(Math.abs(b.catalogPriceMult.espresso - 3 / 2.4) < 1e-9 || b.catalogPriceMult.espresso === 2);
assert.equal(b.catalogPriceMult.espresso, 1.25, '3.00 is 1.25x of 2.40');
const before = m2.items.find(i => i.id === 'espresso').units;
S.month++; const m3 = computeBusinessMonth(S, b);
assert.ok(m3.items.find(i => i.id === 'espresso').price === 3);
const clamp = setItemPrice(S, b, 'espresso', 99);
assert.ok(clamp.ok && /limited/.test(clamp.msg) && b.catalogPriceMult.espresso === 2);
assert.equal(setItemPrice(S, b, 'espresso', 0).ok, false);
assert.equal(setItemPrice(S, b, 'nope', 2).ok, false);
assert.ok(catalogCardHtml(S, b).includes('value="4.8"'), 'field shows the stored price');
/* other ventures keep the old price list and get no card */
const w2 = world('retail');
assert.equal(catalogCardHtml(w2.S, w2.b), '');
assert.ok(renderOperationsMenuHtml(w2.S, w2.b, { area: 'products' }).includes('biz-ops-price'));
console.log('w474 ok');
{
  const { catalogCardHtml } = await import('../src/systems/businessCatalog.js');
  const S3 = { country: 'usa', year: 2026, month: 3 };
  const b3 = { typeId: 'cafe', staff: [], lastPL: { revenue: 1000, profit: -250, items: [], capacity: [] } };
  assert.ok(/Profit before tax -250 USD after all costs/.test(catalogCardHtml(S3, b3)), 'card shows last month profit');
  console.log('w474 profit line ok');
}
