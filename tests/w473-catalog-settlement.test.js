// w473 (v473 step 2): cafe and software studio settle from the product catalogue; nothing else moves.
// baselineUnitsPerMonth in the catalogue is a mix ratio, not an absolute count: the game's revenue sets the demand index that scales it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth, catalogLocalPrice } from '../src/systems/businessEngine.js';
import { catalogMonth, setItemPriceMult, itemPriceMult, hasCatalog } from '../src/systems/businessCatalog.js';
import { catalogBaseline } from '../src/data/ventureCatalog.js';

/* 1. At default prices the catalogue reproduces the old revenue exactly, for any demand and any currency scale. */
for (const k of [1, 50, 0.0067, 17.3]) for (const raw of [0, 1234.4, 26201.2, 99999.7, 5045 * k]) {
  const m = catalogMonth({ typeId: 'cafe', staff: [] }, raw, u => u * k);
  assert.ok(Math.abs(m.revenue - Math.max(0, Math.round(raw))) <= 1, `cafe k=${k} raw=${raw} -> ${m.revenue}`);
  const s = catalogMonth({ typeId: 'software_studio', staff: [] }, raw, u => u * k);
  assert.ok(Math.abs(s.revenue - Math.max(0, Math.round(raw))) <= 1, `software k=${k} raw=${raw} -> ${s.revenue}`);
}
const U = u => u;
/* 2. Baseline demand sells the catalogue baseline units */
const base = catalogMonth({ typeId: 'cafe', staff: [] }, catalogBaseline('cafe').revenue, U);
assert.equal(base.demandIndex, 1);
assert.equal(base.items.find(i => i.id === 'espresso').units, 520);
assert.equal(base.revenue, 5045);
assert.equal(base.bestSellerId, 'espresso');
/* 3. A price move changes units by the item's elasticity, and revenue = units x price */
const biz = { typeId: 'cafe', staff: [] };
assert.equal(setItemPriceMult(biz, 'espresso', 1.2).mult, 1.2);
const up = catalogMonth(biz, catalogBaseline('cafe').revenue, U);
const esp = up.items.find(i => i.id === 'espresso');
assert.ok(Math.abs(esp.units - 520 * Math.pow(1.2, -1.2)) < 0.01, 'units ' + esp.units);
assert.equal(esp.price, 2.88);
assert.ok(Math.abs(esp.revenue - Math.round(esp.units * 2.88)) <= 1);
assert.ok(up.revenue !== base.revenue, 'a price move changes revenue');
assert.equal(setItemPriceMult(biz, 'espresso', 9).mult, 2, 'clamped to 2x');
assert.equal(setItemPriceMult(biz, 'espresso', 0.01).mult, 0.5, 'clamped to 0.5x');
setItemPriceMult(biz, 'espresso', 1); assert.equal(biz.catalogPriceMult.espresso, undefined); assert.equal(itemPriceMult(biz, 'espresso'), 1);
assert.equal(setItemPriceMult(biz, 'nope', 1).ok, false);
/* 4. Capacity: short of barista hours is reported by role; staffed or owner-run is quiet */
const busy = catalogMonth({ typeId: 'cafe', staff: [] }, catalogBaseline('cafe').revenue * 4, U, 0);
assert.equal(busy.capacity.length, 1); assert.equal(busy.capacity[0].role, 'barista'); assert.ok(/barista/.test(busy.capacity[0].line));
assert.equal(catalogMonth({ typeId: 'cafe', staff: [{ role: 'barista' }] }, catalogBaseline('cafe').revenue * 2, U, 0).capacity.length, 0);
assert.equal(catalogMonth({ typeId: 'cafe', staff: [] }, catalogBaseline('cafe').revenue, U, 40).capacity.length, 0);
const swBusy = catalogMonth({ typeId: 'software_studio', staff: [] }, catalogBaseline('software_studio').revenue, U, 0);
assert.equal(swBusy.capacity[0].role, 'developer');
/* 5. Other ventures have no catalogue and keep the old path */
assert.equal(hasCatalog('retail'), false); assert.equal(catalogMonth({ typeId: 'retail' }, 1000, U), null);
/* 6. Whole-month check against the pre-catalogue engine: same seed, same revenues (series taken from main before this change) */
const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
assert.ok(createBusiness(S, 'cafe', 'T').ok !== false);
const b = S.career.businesses[0];
const expected = [26201, 36077, 38043, 27585, 23781, 35580, 25423, 27204, 24196, 27968, 24908, 28208, 24224, 35331];
const got = [];
for (let m = 0; m < 14; m++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; const pl = computeBusinessMonth(S, b); got.push(pl.revenue);
  assert.equal(pl.items.length, 7); if (m === 0) assert.deepEqual(pl.capacity, [], 'no capacity line in the opening month'); assert.ok(Math.abs(pl.items.reduce((s, i) => s + i.revenue, 0) - pl.revenue) <= 7); assert.ok(Array.isArray(pl.capacity)); }
assert.deepEqual(got, expected, 'cafe revenue unchanged at default prices');
/* 7. A retail business has no items on its P&L, and an old P&L without items is untouched */
const S2 = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S2); S2.year = 2026; S2.month = 3; S2.player.age = 35; S2.money.cash = 1e9;
createBusiness(S2, 'retail', 'R'); const r = computeBusinessMonth(S2, S2.career.businesses[0]); assert.equal(r.items, undefined);
assert.equal(catalogLocalPrice({ country: 'usa', year: 2026 }, 2.4), 2.4, 'US 2026 prices are the catalogue prices');
console.log('w473 ok');
