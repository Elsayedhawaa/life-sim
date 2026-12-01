// w472 (v472 step 1): the product catalogue data. Nothing reads it yet; the guard keeps it consistent with the ventures it describes.
import assert from 'node:assert/strict';
import { VENTURE_CATALOG, NO_CATALOG_VENTURE_IDS, getVentureCatalog, hasNoCatalog, catalogBaseline } from '../src/data/ventureCatalog.js';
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
assert.equal(ids.length, 67, 'venture count changed: decide a catalogue or noCatalog line for the new ones, then update this count');
for (const id of ['tech_founder', 'enterprise_food', 'enterprise_education']) assert.ok(listed.has(id), id + ' is covered by the guard');
/* every venture has a catalogue or an explicit noCatalog entry, never both; cafe and software are catalogued */
for (const id of ids) assert.ok(!!getVentureCatalog(id) !== hasNoCatalog(id), id + ' needs exactly one of catalogue / noCatalog');
for (const id of ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym']) { assert.ok(getVentureCatalog(id), id + ' catalogued'); assert.ok(!hasNoCatalog(id), id + ' not flagged'); }
for (const id of NO_CATALOG_VENTURE_IDS) assert.ok(ids.includes(id), 'noCatalog id is a real venture: ' + id);
assert.equal(new Set(NO_CATALOG_VENTURE_IDS).size, NO_CATALOG_VENTURE_IDS.length, 'no duplicate noCatalog ids');
for (const c of VENTURE_CATALOG) assert.ok(ids.includes(c.ventureId), 'catalogue for a real venture: ' + c.ventureId);
/* baseline revenue and cost within 10% of the venture's own USD 2026 figures */
for (const c of VENTURE_CATALOG) {
  const row = BUSINESS_TYPES.find(b => b.id === c.ventureId) || listedRows.find(b => b.id === c.ventureId);
  const base = catalogBaseline(c.ventureId);
  assert.ok(Math.abs(base.revenue / row.monthlyRevUsd2026 - 1) <= 0.1, c.ventureId + ' revenue ' + base.revenue);
  assert.ok(Math.abs(base.cost / row.monthlyCostUsd2026 - 1) <= 0.1, c.ventureId + ' cost ' + base.cost);
  const seen = new Set();
  for (const i of c.items) {
    assert.ok(!seen.has(i.id), 'unique item id ' + i.id); seen.add(i.id);
    for (const k of ['priceUsd2026', 'unitCostUsd2026', 'baselineUnitsPerMonth', 'prepMinutes']) assert.ok(Number.isFinite(i[k]) && i[k] > 0, i.id + ' ' + k);
    assert.ok(i.elasticity < 0 && i.elasticity >= -3, i.id + ' elasticity');
    assert.ok(i.priceUsd2026 > i.unitCostUsd2026, i.id + ' priced below unit cost');
  }
  assert.ok(c.fixedMonthlyUsd2026 >= 0);
}
/* v478: prepRole must be a real staff role of the venture; revenue and cost stay near the venture's own figures */
import { staffRolesForType } from '../src/systems/businessStaff.js';
for (const c of VENTURE_CATALOG) for (const i of c.items) assert.ok(staffRolesForType(c.ventureId).includes(i.prepRole), c.ventureId + ' ' + i.id + ' prepRole ' + i.prepRole + ' is a staff role');
for (const [id, rev, cost] of [['restaurant', 9980, 4000], ['bakery', 3351, 1720], ['salon', 3805, 1400], ['gym', 7780, 3000]]) { const b = catalogBaseline(id); assert.equal(Math.round(b.revenue), rev, id + ' revenue'); assert.equal(Math.round(b.cost), cost, id + ' cost'); }
const cafe = catalogBaseline('cafe'), sw = catalogBaseline('software_studio');
assert.equal(Math.round(cafe.revenue), 5045); assert.equal(Math.round(cafe.cogs * 10) / 10, 1256.5); assert.equal(Math.round(cafe.cost), 3600);
assert.equal(Math.round(sw.revenue), 9500); assert.equal(Math.round(sw.cogs), 3372); assert.equal(Math.round(sw.cost), 5900);
console.log('w472 ok - cafe', Math.round(cafe.revenue), Math.round(cafe.cost), 'software', Math.round(sw.revenue), Math.round(sw.cost), 'ventures', ids.length);
/* every catalogued venture is wired now; a venture with no catalogue keeps the old revenue chain and no card */
{
  const { hasCatalog, WIRED_CATALOG_VENTURE_IDS } = await import('../src/systems/businessCatalog.js');
  assert.deepEqual(WIRED_CATALOG_VENTURE_IDS, ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym']);
  assert.equal(WIRED_CATALOG_VENTURE_IDS.length, VENTURE_CATALOG.length, 'every catalogue is wired');
  for (const id of ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym']) assert.equal(hasCatalog(id), true, id + ' wired');
  const { createBusiness, computeBusinessMonth } = await import('../src/systems/businessEngine.js');
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'retail_shop', 'R'); const pl = computeBusinessMonth(S, S.career.businesses[0]); assert.equal(pl.items, undefined, 'an uncatalogued venture settles on the old chain');
}
