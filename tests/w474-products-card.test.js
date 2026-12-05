// w474 (v474 step 3): the Products & services card for cafe and software studio, and its price field.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { catalogCardHtml, setItemPrice, hasCatalog, catalogMonth } from '../src/systems/businessCatalog.js';
import { catalogPriceLocal } from '../src/systems/catalogPrice.js';
import { getVentureCatalog, catalogBaseline, NO_CATALOG_VENTURE_IDS } from '../src/data/ventureCatalog.js';
import { renderOperationsMenuHtml, pricingEffectFor } from '../src/systems/businessOperations.js';
function world(type) {
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, type, 'T'); return { S, b: S.career.businesses[0] };
}
const { S, b } = world('cafe');
/* the price the engine settles an item at, read from the engine (country, era and price level), never written into this test */
const engineBase = (S0, b0, id) => Math.max(0.01, Math.round(catalogPriceLocal(S0, b0, getVentureCatalog(b0.typeId).items.find(i => i.id === id).priceUsd2026) * 100) / 100);
const fieldValue = (html, id) => Number((html.match(new RegExp('value="([^"]*)"[^>]*data-catalog-price="' + id + '"')) || [])[1]);
/* before any settled month: items, cost, margin, price field; units say none yet */
let html = catalogCardHtml(S, b);
for (const l of ['Espresso', 'Americano', 'Cappuccino', 'Latte', 'Mocha', 'Croissant', 'Cake slice']) assert.ok(html.includes(l), l);
assert.equal((html.match(/data-catalog-price=/g) || []).length, 7);
assert.ok(html.includes('none yet') && html.includes('appear after the first settled month'));
assert.equal(fieldValue(html, 'espresso'), engineBase(S, b, 'espresso'), 'the card shows the price the engine settles espresso at');
for (const i of getVentureCatalog('cafe').items) assert.equal(fieldValue(html, i.id), engineBase(S, b, i.id), i.id + ' card price equals the engine price');
assert.ok(!html.includes('Best seller'));
/* after settled months: units, best seller, total, capacity line only from month two */
S.month++; const m1 = computeBusinessMonth(S, b);
assert.deepEqual(m1.capacity, [], 'opening month has no capacity line');
S.month++; const m2 = computeBusinessMonth(S, b);
html = catalogCardHtml(S, b);
assert.ok(html.includes('Best seller') && html.includes('Sold last month'));
assert.ok(!html.includes('none yet'));
assert.ok(html.includes('the sum of the items above'));
/* a shortage line: this cafe's owner covers the counter, so force a real shortage from the engine (no staff, no owner hours, four times the
   baseline) and require the card to print the engine's own line, which names the role. The wording is read, not pinned. */
{ const short = catalogMonth({ typeId: 'cafe', monthlyRev: catalogBaseline('cafe').revenue, staff: [] }, catalogBaseline('cafe').revenue * 4, u => u, 0);
  assert.equal(short.capacity.length, 1); assert.ok(/barista/.test(short.capacity[0].line), 'the engine line names the role');
  const keep = b.lastPL; b.lastPL = { ...b.lastPL, capacity: short.capacity };
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  assert.ok(catalogCardHtml(S, b).includes(esc(short.capacity[0].line)), 'the card prints the engine shortage line');
  b.lastPL = { ...b.lastPL, capacity: [] }; assert.ok(!catalogCardHtml(S, b).includes(esc(short.capacity[0].line)), 'and prints none when there is no shortage (planted: the line is not always there)');
  b.lastPL = keep; }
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
  assert.equal(setItemPrice(w.S, bb, 'espresso', engineBase(w.S, bb, 'espresso')).ok, true); assert.equal(pricingEffectFor(w.S, bb).revenueMult, 1);
  assert.equal(bb.catalogPriceMult.espresso, undefined, 'a later move is not overwritten by the migration');
  /* revenue does not jump: an untouched cafe and one migrated with no moves settle identically */
  const x = world('cafe'), y = world('cafe'); y.b.prices = { coffee: { price: 40, standard: 40 } };
  for (let m = 0; m < 3; m++) { x.S.month++; y.S.month++; assert.equal(computeBusinessMonth(x.S, x.b).revenue, computeBusinessMonth(y.S, y.b).revenue); }
}
b.prices.coffee = { price: 99, standard: 40 };
assert.ok(!renderOperationsMenuHtml(S, b, { area: 'products' }).includes('biz-ops-price'));
b.prices.coffee = { price: 40, standard: 40 };
/* the price field: Set stores a multiple, units follow the elasticity, the clamp says so */
const e0 = engineBase(S, b, 'espresso'), target = Math.round(e0 * 1.25 * 100) / 100;
const r = setItemPrice(S, b, 'espresso', target);
assert.ok(r.ok, r.msg);
assert.ok(Math.abs(b.catalogPriceMult.espresso - target / e0) < 1e-9, 'the stored multiple is the typed price over the engine price');
const before = m2.items.find(i => i.id === 'espresso').units;
S.month++; const m3 = computeBusinessMonth(S, b);
assert.ok(Math.abs(m3.items.find(i => i.id === 'espresso').price - target) <= 0.01, 'the month settles at the typed price');
const clamp = setItemPrice(S, b, 'espresso', 99);
assert.ok(clamp.ok && /limited/.test(clamp.msg) && b.catalogPriceMult.espresso === 2);
assert.equal(setItemPrice(S, b, 'espresso', 0).ok, false);
assert.equal(setItemPrice(S, b, 'nope', 2).ok, false);
assert.equal(fieldValue(catalogCardHtml(S, b), 'espresso'), Math.round(e0 * 2 * 100) / 100, 'field shows the stored price (the 2x clamp)');
/* other ventures keep the old price list and get no card */
const noneId = NO_CATALOG_VENTURE_IDS.filter(id => !hasCatalog(id)).find(id => world(id).S.career.businesses.length === 1);
assert.ok(noneId, 'an uncatalogued venture can be opened');
const w2 = world(noneId);
assert.equal(catalogCardHtml(w2.S, w2.b), '');
assert.ok(renderOperationsMenuHtml(w2.S, w2.b, { area: 'products' }).includes('biz-ops-price'));
/* PLANTED: the card and the engine disagreeing is what goes red. A card that shows the raw USD base to a player whose engine price differs would fail. */
assert.notEqual(engineBase(S, b, 'espresso'), 0, 'the engine price is read, not zero');
{ const wrong = 2.4; if (engineBase(S, b, 'espresso') !== wrong) assert.notEqual(fieldValue(catalogCardHtml(S, b), 'espresso'), wrong, 'the raw USD base is not what the card shows when the engine price differs'); }
console.log('w474 ok');
{
  const { catalogCardHtml } = await import('../src/systems/businessCatalog.js');
  const S3 = { country: 'usa', year: 2026, month: 3 };
  const b3 = { typeId: 'cafe', staff: [], lastPL: { revenue: 1000, profit: -250, items: [], capacity: [] } };
  assert.ok(/Profit before tax -250 USD after all costs/.test(catalogCardHtml(S3, b3)), 'card shows last month profit');
  console.log('w474 profit line ok');
}
