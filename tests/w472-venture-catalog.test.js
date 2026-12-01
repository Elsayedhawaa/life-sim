// w472 (v472 step 1): the product catalogue data. Nothing reads it yet; the guard keeps it consistent with the ventures it describes.
import assert from 'node:assert/strict';
import { VENTURE_CATALOG, NO_CATALOG_VENTURE_IDS, getVentureCatalog, hasNoCatalog, catalogBaseline } from '../src/data/ventureCatalog.js';
import { BUSINESS_TYPES } from '../src/data/institutions.js';
import { EXTRA_BUSINESSES, V1_BUSINESS_TYPES } from '../src/data/megaCareerEduMedical.js';
const ids = [...new Set([...BUSINESS_TYPES, ...EXTRA_BUSINESSES, ...V1_BUSINESS_TYPES].map(b => b.id))];
/* every venture has a catalogue or an explicit noCatalog entry, never both; cafe and software are catalogued */
for (const id of ids) assert.ok(!!getVentureCatalog(id) !== hasNoCatalog(id), id + ' needs exactly one of catalogue / noCatalog');
for (const id of ['cafe', 'software_studio']) { assert.ok(getVentureCatalog(id), id + ' catalogued'); assert.ok(!hasNoCatalog(id), id + ' not flagged'); }
for (const id of NO_CATALOG_VENTURE_IDS) assert.ok(ids.includes(id), 'noCatalog id is a real venture: ' + id);
assert.equal(new Set(NO_CATALOG_VENTURE_IDS).size, NO_CATALOG_VENTURE_IDS.length, 'no duplicate noCatalog ids');
for (const c of VENTURE_CATALOG) assert.ok(ids.includes(c.ventureId), 'catalogue for a real venture: ' + c.ventureId);
/* baseline revenue and cost within 10% of the venture's own USD 2026 figures */
for (const c of VENTURE_CATALOG) {
  const row = BUSINESS_TYPES.find(b => b.id === c.ventureId);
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
const cafe = catalogBaseline('cafe'), sw = catalogBaseline('software_studio');
assert.equal(Math.round(cafe.revenue), 5045); assert.equal(Math.round(cafe.cogs * 10) / 10, 1256.5); assert.equal(Math.round(cafe.cost), 3600);
assert.equal(Math.round(sw.revenue), 9500); assert.equal(Math.round(sw.cogs), 3372); assert.equal(Math.round(sw.cost), 5900);
console.log('w472 ok - cafe', Math.round(cafe.revenue), Math.round(cafe.cost), 'software', Math.round(sw.revenue), Math.round(sw.cost), 'ventures', ids.length);
