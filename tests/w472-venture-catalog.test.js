// w472 (v472 step 1): the product catalogue data. Nothing reads it yet; the guard keeps it consistent with the ventures it describes.
import assert from 'node:assert/strict';
import { VENTURE_CATALOG, NO_CATALOG_VENTURE_IDS, getVentureCatalog, hasNoCatalog, catalogBaseline, unitCostOf } from '../src/data/ventureCatalog.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAllBusinessVentures } from '../src/systems/businessEngine.js';
import { BUSINESS_TYPES } from '../src/data/institutions.js';
import { EXTRA_BUSINESSES, V1_BUSINESS_TYPES } from '../src/data/megaCareerEduMedical.js';
/* The ids come from what the game actually lists (listAllBusinessVentures), across eras, so company sectors and the tech founder path are not invisible. */
const listed = new Set();
for (const year of [1960, 1985, 2000, 2026, 2060]) {
  const S0 = createNewLifeState({ country: 'usa', seed: 1 }); ensureExtendedState(S0); S0.year = year; S0.player.age = 40;
  for (const row of listAllBusinessVentures(S0)) listed.add(row.id);
}
const staticIds = [...new Set([...BUSINESS_TYPES, ...EXTRA_BUSINESSES, ...V1_BUSINESS_TYPES].map(b => b.id))];
for (const id of staticIds) assert.ok(listed.has(id), 'static venture is listed: ' + id);
const ids = [...listed];
const S26 = createNewLifeState({ country: 'usa', seed: 1 }); ensureExtendedState(S26); S26.year = 2026; S26.player.age = 40;
const listedRows = listAllBusinessVentures(S26);
assert.equal(ids.length, 68, 'venture count changed: decide a catalogue or noCatalog line for the new ones, then update this count'); /* 68 with the repair counter, which is noCatalog: a bench of repairs and fitted parts, not a shelf of itemised goods. */
for (const id of ['tech_founder', 'enterprise_food', 'enterprise_education']) assert.ok(listed.has(id), id + ' is covered by the guard');
/* every venture has a catalogue or an explicit noCatalog entry, never both; cafe and software are catalogued */
for (const id of ids) assert.ok(!!getVentureCatalog(id) !== hasNoCatalog(id), id + ' needs exactly one of catalogue / noCatalog');
for (const id of ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym']) { assert.ok(getVentureCatalog(id), id + ' catalogued'); assert.ok(!hasNoCatalog(id), id + ' not flagged'); }
for (const id of NO_CATALOG_VENTURE_IDS) assert.ok(ids.includes(id), 'noCatalog id is a real venture: ' + id);
assert.equal(new Set(NO_CATALOG_VENTURE_IDS).size, NO_CATALOG_VENTURE_IDS.length, 'no duplicate noCatalog ids');
for (const c of VENTURE_CATALOG) assert.ok(ids.includes(c.ventureId), 'catalogue for a real venture: ' + c.ventureId);
/* baseline revenue and cost within 10% of the venture's own USD 2026 figures */
for (const c of VENTURE_CATALOG) {
  /* v686 - NO RATIO AGAINST THE ROW. A row's takings are not the number a catalogue's quantities have to reproduce: a
     labour-priced trade's takings come from its wage bill and its published labour share, and a footfall trade's from its
     door. The catalogue is an item mix, the quantities that mix implies, and each item's own price and unit cost; those
     are what this guard checks. */
  const base = catalogBaseline(c.ventureId);
  assert.ok(base.revenue > 0 && base.cogs > 0, c.ventureId + ' has a mix with revenue and goods');
  assert.ok(base.goodsShare > 0.05 && base.goodsShare < 0.75, c.ventureId + ' goods share ' + base.goodsShare.toFixed(3) + ' is a shop share, not a placeholder');
  const seen = new Set();
  for (const i of c.items) {
    assert.ok(!seen.has(i.id), 'unique item id ' + i.id); seen.add(i.id);
    for (const k of ['priceUsd2026', 'unitCostUsd2026', 'baselineUnitsPerMonth', 'prepMinutes']) assert.ok(Number.isFinite(i[k]) && i[k] > 0, i.id + ' ' + k);
    assert.ok(i.elasticity < 0 && i.elasticity >= -3, i.id + ' elasticity');
    assert.ok(i.priceUsd2026 > i.unitCostUsd2026, i.id + ' priced below unit cost');
  }
  /* v686 - the catalogue carries no fixed line: a menu-era constant that no engine line charged, read only by the guard
     that compared it with a row. The engine charges rent, labour, power and the rest itself, per country and per premises. */
  assert.ok(!('fixedMonthlyUsd2026' in c), c.ventureId + ' carries no fixed cost line');
}
/* v686 RULING (parent, 5 Dec 2026): THE GUARD SAYS WHAT IS TRUE AFTER THE CLEANUP, ALL THREE PARTS. The first cut of v686
   deleted the thirteen legacyUnitCostUsd2026 entries as well as the fixed line and left this guard asserting they were gone,
   which would have failed on correct code for ever and invited somebody to "fix" the engine to satisfy it. The three things
   that are true, each asserted here so that breaking one reds this file:
   1. the eight fixedMonthlyUsd2026 constants are gone, and the baseline carries no fixed line for anything to read;
   2. the thirteen legacy unit costs exist and are read ONLY by the v653 compatibility path, so a business with goodsV653
      never sees them - deleting one again makes unitCostOf fall through to unitCostUsd2026 and this assertion reds;
   3. the guard checks the item mix and the goods share, which is what a catalogue is, not a total cost ratio. */
{
  const legacy = VENTURE_CATALOG.flatMap(c => c.items.filter(i => 'legacyUnitCostUsd2026' in i).map(i => c.ventureId + '.' + i.id));
  assert.equal(legacy.length, 13, 'thirteen legacy unit costs are the v653 compatibility path: ' + legacy.join(', '));
  for (const id of ['cafe', 'restaurant']) {
    const b = catalogBaseline(id);
    assert.ok(!('fixed' in b), id + ' baseline carries no fixed line');
  }
  for (const c of VENTURE_CATALOG) for (const i of c.items) {
    if (!('legacyUnitCostUsd2026' in i)) continue;
    assert.equal(unitCostOf(i, null), i.unitCostUsd2026, c.ventureId + '.' + i.id + ' with no business reads the modern cost (the legacy path needs a business)');
    assert.equal(unitCostOf(i, { goodsV653: false }), i.legacyUnitCostUsd2026, c.ventureId + '.' + i.id + ' reads its legacy cost without the flag');
    assert.equal(unitCostOf(i, { goodsV653: true }), i.unitCostUsd2026, c.ventureId + '.' + i.id + ' reads the modern cost with the flag');
  }
}
/* v478: prepRole must be a real staff role of the venture; revenue and cost stay near the venture's own figures */
import { staffRolesForType } from '../src/systems/businessStaff.js';
for (const c of VENTURE_CATALOG) for (const i of c.items) assert.ok(staffRolesForType(c.ventureId).includes(i.prepRole), c.ventureId + ' ' + i.id + ' prepRole ' + i.prepRole + ' is a staff role');
/* v686 - THE GUARD CHECKS WHAT THE ENGINE COMPUTES AND A ROW CAN SETTLE: the item mix, the quantities, and the goods
   share. It no longer tests a total cost ratio, because there is no honest source for one in this file and the entry it
   used to test against was a menu constant. Parent ruling, 5 Dec 2026. */
for (const [id, rev, share] of [['restaurant', 9980, 0.381], ['bakery', 3351, 0.239], ['salon', 3805, 0.135], ['gym', 7780, 0.103]]) {
  const b = catalogBaseline(id);
  assert.equal(Math.round(b.revenue), rev, id + ' revenue');
  assert.ok(Math.abs(b.goodsShare - share) <= 0.01, id + ' goods share ' + b.goodsShare.toFixed(3));
}
const cafe = catalogBaseline('cafe'), sw = catalogBaseline('software_studio');
assert.equal(Math.round(cafe.revenue), 6381); assert.equal(Math.round(cafe.cogs), 2439); assert.ok(Math.abs(cafe.goodsShare - 0.382) <= 0.01);
assert.equal(Math.round(sw.revenue), 9500); assert.equal(Math.round(sw.cogs), 3372);
/* the two resale trades' goods share is the sourced wholesale share, not a number chosen to pass: 65.1 per cent for the
   retail list (its own items) and 60.0 per cent for books. v906 corrected the book figure: the standard trade discount
   is 40 per cent off cover, so the shop pays 60 per cent of cover; the old 42.5 read the 55-60 cost-share band as a
   discount. The catalogue comment and STOCK_SHARE_BY_TRADE.bookstore carry the same 0.60. */
for (const [id, share] of [['retail', 0.651], ['bookstore', 0.600]]) {
  const b = catalogBaseline(id);
  assert.ok(Math.abs(b.goodsShare - share) <= 0.01, id + ' sourced goods share ' + b.goodsShare.toFixed(3));
}
console.log('w472 ok - cafe', Math.round(cafe.revenue), 'goods', Math.round(cafe.cogs), 'software', Math.round(sw.revenue), 'ventures', ids.length);
/* every catalogued venture is wired now; a venture with no catalogue keeps the old revenue chain and no card */
{
  const { hasCatalog, WIRED_CATALOG_VENTURE_IDS } = await import('../src/systems/businessCatalog.js');
  assert.deepEqual(WIRED_CATALOG_VENTURE_IDS, ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym', 'retail', 'retail_shop', 'bookstore', 'roastery_chain']);
  /* v686 - every catalogue is wired, and the one wired id with no entry of its own is the roastery, which sells the cafe's
     list through CATALOG_ALIAS (a cafe that roasts). The old length equality could not survive a second catalogue. */
  for (const c of VENTURE_CATALOG) assert.ok(WIRED_CATALOG_VENTURE_IDS.includes(c.ventureId), c.ventureId + ' is wired');
  for (const id of WIRED_CATALOG_VENTURE_IDS) assert.ok(getVentureCatalog(id) || id === 'roastery_chain', id + ' is wired and has a list');
  for (const id of ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym', 'retail', 'retail_shop', 'bookstore']) assert.equal(hasCatalog(id), true, id + ' wired');
  const { createBusiness, computeBusinessMonth } = await import('../src/systems/businessEngine.js');
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  assert.equal(hasCatalog('retail_shop'), true, 'retail_shop has its own shelf-pack catalogue (margin rules)');
  createBusiness(S, 'car_wash', 'R'); const pl = computeBusinessMonth(S, S.career.businesses[0]); assert.equal(pl.items, undefined, 'an uncatalogued venture settles on the old chain');
}
