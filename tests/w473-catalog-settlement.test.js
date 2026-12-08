// w473 (v473 step 2): cafe and software studio settle from the product catalogue; nothing else moves.
// baselineUnitsPerMonth in the catalogue is a mix ratio, not an absolute count: the game's revenue sets the demand index that scales it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth, catalogLocalPrice } from '../src/systems/businessEngine.js';
import { catalogMonth, setItemPriceMult, itemPriceMult, hasCatalog } from '../src/systems/businessCatalog.js';
import { catalogBaseline, getVentureCatalog, NO_CATALOG_VENTURE_IDS } from '../src/data/ventureCatalog.js';

/* 1. The calibration rule (v678): demand is read against the business's OWN baseline month (monthlyRev), so a month trading at its
   baseline reads index 1.0 on any currency scale, and demand above or below it moves revenue the same way. No absolute revenue is pinned,
   and no bare object without monthlyRev is the thing this rests on. */
for (const k of [1, 50, 0.0067, 17.3]) for (const typeId of ['cafe', 'software_studio']) {
  const L = u => u * k;
  const biz = { typeId, country: 'egy', staff: Array.from({ length: 12 }, () => ({ role: typeId === 'cafe' ? 'barista' : 'developer' })), monthlyRev: 5045 * k }; /* owner works 40 h a week: with nobody to serve, nothing sells, which is its own rule */
  const at = catalogMonth(biz, biz.monthlyRev, L, 40);
  assert.equal(at.demandIndex, 1, `${typeId} k=${k}: a month at its own baseline reads index 1.0`);
  const lo = catalogMonth(biz, biz.monthlyRev * 0.5, L, 40), hi = catalogMonth(biz, biz.monthlyRev * 1.5, L, 40);
  assert.ok(Math.abs(lo.demandIndex - 0.5) < 1e-9 && Math.abs(hi.demandIndex - 1.5) < 1e-9, `${typeId} k=${k}: index is raw / own baseline`);
  /* a cafe has a footfall ceiling (v611), so its takings may stop rising while demand does; they never fall. A studio has no door. */
  assert.ok(lo.revenue <= at.revenue + 1 && at.revenue <= hi.revenue + 1, `${typeId} k=${k}: revenue never falls as demand rises (${lo.revenue}, ${at.revenue}, ${hi.revenue})`);
  if (typeId === 'software_studio' && k >= 1) assert.ok(lo.revenue < at.revenue && at.revenue < hi.revenue, `studio k=${k}: revenue follows demand`);
  assert.ok(catalogMonth(biz, 0, L, 40).revenue <= at.revenue, `${typeId} k=${k}: no demand sells no more than a baseline month`);
}
const U = u => u;
const R = catalogBaseline('cafe').revenue;
const staffed = () => ({ typeId: 'cafe', country: 'egy', monthlyRev: R, staff: Array.from({ length: 12 }, () => ({ role: 'barista' })) });
const cat = getVentureCatalog('cafe');
/* 2. Baseline demand sells the catalogue's mix: index 1, each item near its catalogue baseline units (a mix ratio, so within 3 percent),
   the best seller is the catalogue's heaviest item, and the total is the sum of the item lines. Nothing here is a figure the engine derives. */
const base = catalogMonth(staffed(), R, U, 40);
assert.equal(base.demandIndex, 1);
for (const i of cat.items) { const got = base.items.find(x => x.id === i.id).units; assert.ok(Math.abs(got - i.baselineUnitsPerMonth) <= i.baselineUnitsPerMonth * 0.03 + 1, `${i.id} sells ${got} against catalogue ${i.baselineUnitsPerMonth}`); }
assert.equal(base.bestSellerId, [...cat.items].sort((x, y) => y.baselineUnitsPerMonth - x.baselineUnitsPerMonth)[0].id);
assert.ok(Math.abs(base.items.reduce((t, i) => t + i.revenue, 0) - base.revenue) <= base.items.length, 'total is the sum of the item lines');
/* 3. A price move changes the price by exactly the multiple, sells fewer units, and each line is units x price */
const biz = staffed();
assert.equal(setItemPriceMult(biz, 'espresso', 1.2).mult, 1.2);
const up = catalogMonth(biz, R, U, 40);
const esp = up.items.find(i => i.id === 'espresso'), esp0 = base.items.find(i => i.id === 'espresso');
assert.ok(Math.abs(esp.price / esp0.price - 1.2) < 0.01, `price ${esp0.price} -> ${esp.price} is 1.2x`);
assert.ok(esp.units < esp0.units, `a dearer espresso sells fewer (${esp0.units} -> ${esp.units})`);
assert.ok(Math.abs(esp.revenue - Math.round(esp.units * esp.price)) <= 1);
assert.ok(up.revenue !== base.revenue, 'a price move changes revenue');
assert.equal(setItemPriceMult(biz, 'espresso', 9).mult, 2, 'clamped to 2x');
assert.equal(setItemPriceMult(biz, 'espresso', 0.01).mult, 0.5, 'clamped to 0.5x');
setItemPriceMult(biz, 'espresso', 1); assert.equal(biz.catalogPriceMult.espresso, undefined); assert.equal(itemPriceMult(biz, 'espresso'), 1);
assert.equal(setItemPriceMult(biz, 'nope', 1).ok, false);
/* 4. Capacity: short of barista hours is reported by role; staffed or owner-run is quiet */
const own = () => ({ typeId: 'cafe', country: 'egy', monthlyRev: R, staff: [] });
const busy = catalogMonth(own(), R * 4, U, 0);
assert.equal(busy.capacity.length, 1); assert.equal(busy.capacity[0].role, 'barista'); assert.ok(/barista/.test(busy.capacity[0].line));
assert.equal(catalogMonth({ ...own(), staff: Array.from({ length: 12 }, () => ({ role: 'barista' })) }, R * 2, U, 0).capacity.length, 0);
assert.equal(catalogMonth(own(), R, U, 40).capacity.length, 0);
const swBusy = catalogMonth({ typeId: 'software_studio', country: 'egy', monthlyRev: catalogBaseline('software_studio').revenue, staff: [] }, catalogBaseline('software_studio').revenue, U, 0);
assert.equal(swBusy.capacity[0].role, 'developer');
/* 5. A venture that has no catalogue keeps the old path (the id is read from the data, not named here) */
const none = NO_CATALOG_VENTURE_IDS.find(id => !hasCatalog(id));
assert.ok(none, 'the data lists at least one venture with no catalogue');
assert.equal(hasCatalog(none), false); assert.equal(catalogMonth({ typeId: none }, 1000, U), null);
/* 6. A whole settled month, over fourteen months: relationships, not a recorded series */
const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
assert.ok(createBusiness(S, 'cafe', 'T').ok !== false);
const b = S.career.businesses[0];
/* v827 - THE FIXTURE RESTOOKS. One launch fill used to last these fourteen months, because the cafe was capped at what two
   heads could hand over. With the sourced sales-per-head figure scoped to retail the cafe opens on its own five-head
   coverage rota and sells 16,637 units a month against a launch fill of 19,963, so month thirteen settles with an empty
   shelf and takes nothing - and 'a trading cafe takes money' went red on a shop that is trading fine and simply has not
   ordered. Measured USA 2026, 45 m2: shelf 19,963 at launch, 16,637 sold a month, dry at month thirteen, cash untouched
   because the fixture never orders. A shelf is ordered, not conjured, so the shelf is put back to its launch lines each
   month and every assertion below keeps its meaning. */
const fill = { ...(b.shelf || {}) };
const { shelfSetUnits } = await import('../src/systems/businessCatalog.js');
for (let m = 0; m < 14; m++) { if (m && Object.keys(fill).length) shelfSetUnits(S, b, fill); S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; const pl = computeBusinessMonth(S, b);
  assert.equal(pl.items.length, 7); if (m === 0) assert.deepEqual(pl.capacity, [], 'no capacity line in the opening month');
  assert.ok(Math.abs(pl.items.reduce((t, i) => t + i.revenue, 0) - pl.revenue) <= 7, 'the P&L total is its item lines');
  assert.ok(pl.revenue > 0 && Number.isFinite(pl.revenue), 'a trading cafe takes money'); assert.ok(Array.isArray(pl.capacity)); }
/* 7. A venture with no catalogue has no items on its P&L */
const S2 = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S2); S2.year = 2026; S2.month = 3; S2.player.age = 35; S2.money.cash = 1e9;
const openable = NO_CATALOG_VENTURE_IDS.filter(id => !hasCatalog(id)).find(id => { S2.career.businesses = []; createBusiness(S2, id, 'R'); return S2.career.businesses.length === 1; });
assert.ok(openable, 'at least one uncatalogued venture can be opened'); const r = computeBusinessMonth(S2, S2.career.businesses[0]); assert.equal(r.items, undefined);
/* 8. PLANTED: the calibration check is not vacuous. A reading that ignores the business's own baseline (raw / catalogue base) must NOT
   pass the index test on a shop whose stored baseline differs from the catalogue base: that is the 7.8x bug v678 fixed. */
{ const k = 7.756, wrong = { typeId: 'cafe', staff: [], monthlyRev: R * k };
  const idx = catalogMonth({ ...wrong, staff: Array.from({ length: 12 }, () => ({ role: 'barista' })) }, R * k, U, 40).demandIndex;
  assert.equal(idx, 1, 'a month at the shop\'s own stored baseline reads 1.0 even when that is 7.756 catalogue bases');
  assert.notEqual(Math.max(0, R * k) / R, idx, 'the old catalogue-base denominator would have read 7.756'); }
console.log('w473 ok');
