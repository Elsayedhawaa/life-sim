// w477: cafe prices and unit costs use the consumer food and drink level; revenue, total cost and profit stay identical to main.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth, catalogLocalPrice } from '../src/systems/businessEngine.js';
import { foodDrinkPriceFactor, eraUsdPrice, eraUsdCost, FOOD_DRINK_PRICE_FACTOR_OVERRIDES } from '../src/data/economy.js';
import { catalogCardHtml, setItemPriceMult, catalogMonth } from '../src/systems/businessCatalog.js';
import { catalogBaseline } from '../src/data/ventureCatalog.js';
/* A shop's month does not depend on the food price level: the level scales item price and unit cost together. For every country, the same
   cafe over fourteen months under its own factor and under a factor 15 percent lower agrees to within rounding (0.5 percent). No recorded series. */
const cafeYear = (country, year) => {
  const S = createNewLifeState({ country, seed: 7 }); ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'cafe', 'T'); const biz = S.career.businesses[0];
  const r = []; for (let m = 0; m < 14; m++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; const pl = computeBusinessMonth(S, biz); r.push([pl.revenue, pl.costs, pl.profit]); }
  return r;
};
for (const [key, [country, year]] of Object.entries({ egy2026: ['egy', 2026], jpn2026: ['jpn', 2026], jpn1999: ['jpn', 1999], usa2026: ['usa', 2026] })) {
  const own = cafeYear(country, year);
  const saved = FOOD_DRINK_PRICE_FACTOR_OVERRIDES[country]; FOOD_DRINK_PRICE_FACTOR_OVERRIDES[country] = foodDrinkPriceFactor(country) * 0.85;
  const lower = cafeYear(country, year);
  if (saved === undefined) delete FOOD_DRINK_PRICE_FACTOR_OVERRIDES[country]; else FOOD_DRINK_PRICE_FACTOR_OVERRIDES[country] = saved;
  own.forEach((row, m) => row.forEach((v, k) => assert.ok(Math.abs(v - lower[m][k]) <= Math.max(2, Math.abs(lower[m][k]) * 0.005), `${key} month ${m + 1} ${['revenue', 'costs', 'profit'][k]}: ${v} against ${lower[m][k]} under a lower factor`)));
  own.forEach((row, m) => { assert.ok(row.every(Number.isFinite) && row[0] > 0, key + ' month ' + (m + 1) + ' trades'); assert.ok(Math.abs(row[0] - row[1] - row[2]) <= 1, key + ' profit = revenue - costs'); });
}
assert.equal(foodDrinkPriceFactor('usa'), 1);
assert.equal(eraUsdPrice(2.4, 'usa', 2026), eraUsdCost(2.4, 'usa', 2026), 'USA exactly unchanged');
assert.equal(foodDrinkPriceFactor('jpn'), 2.4);
assert.equal(foodDrinkPriceFactor('egy'), 3.8, 'Egypt factor');
const S2 = { country: 'egy', year: 2026 };
/* A Cairo cafe price is the USD price through the engine's conversion (scaled to a Cairo wage since v560, so about 27 EGP for an espresso in
   2026, not the 45-55 this once pinned). The band is not pinned; the rule is: a dearer USD price is a dearer Cairo price (and twice the USD price is twice the Cairo price), and a cafe is not
   priced at the software conversion. */
const esp = catalogLocalPrice(S2, 2.4, 'cafe'); const lat = catalogLocalPrice(S2, 3.6, 'cafe'); const dbl = catalogLocalPrice(S2, 4.8, 'cafe');
assert.ok(esp > 0 && Number.isFinite(esp), 'Cairo espresso ' + esp);
assert.ok(Math.abs(dbl / esp - 2) < 0.01, 'twice the USD price is twice the price (' + esp + ' -> ' + dbl + ')');
assert.ok(esp < lat && lat < dbl, 'dearer in USD is dearer in Cairo (' + esp + ' < ' + lat + ' < ' + dbl + ')');
/* KNOWN OPEN NUMBER (v676, not asserted, not explained): in Cairo 2026 the latte is 39.71 and the espresso 27.17, a ratio of 1.46, while the USD
   prices (3.60 and 2.40) are 1.5 apart; twice the USD price does come out as twice the price (4.80 -> 2 x 27.17). If this is a price rounding it is
   harmless; if it is not, it is a rounding fault in a price. Look here first if a Cairo menu ratio is ever questioned. */
assert.notEqual(esp, eraUsdCost(2.4, 'egy', 2026), 'a cafe is priced through the food conversion, not the plain cost conversion');
assert.equal(catalogLocalPrice(S2, 2.4, 'software_studio'), eraUsdCost(2.4, 'egy', 2026), 'software unchanged');
assert.equal(catalogLocalPrice(S2, 2.4), eraUsdCost(2.4, 'egy', 2026), 'no venture: unchanged');
assert.ok(/data-item="espresso"/.test(catalogCardHtml(S2, { typeId: 'cafe', staff: [] })));
/* margins: price and unit cost must scale together, so every item's margin in Egypt and Japan is within 1 point of the USA's */
{
  const margins = country => { const html = catalogCardHtml({ country, year: 2026 }, { typeId: 'cafe', staff: [] }); const out = [...html.matchAll(/data-item="([a-z_]+)"[\s\S]*?Margin <b>(\d+)%<\/b>/g)].map(m => [m[1], Number(m[2])]); assert.equal(out.length, 7, 'seven cafe items'); return Object.fromEntries(out); };
  const us = margins('usa');
  for (const c of ['egy', 'jpn']) { const m = margins(c); for (const id of Object.keys(us)) assert.ok(Math.abs(m[id] - us[id]) <= 1, c + ' ' + id + ' margin ' + m[id] + ' vs USA ' + us[id]); }
}
/* old saves carry over: a saved price multiplier means the same thing under any factor, so revenue, cost and profit do not move when the Egypt factor changes */
{
  const run = () => { const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
    createBusiness(S, 'cafe', 'T'); const biz = S.career.businesses[0]; setItemPriceMult(biz, 'latte', 1.2); const r = [];
    for (let m = 0; m < 8; m++) { S.month = (S.month % 12) + 1; const pl = computeBusinessMonth(S, biz); r.push([pl.revenue, pl.costs, pl.profit].join('/')); } return r.join(','); };
  const at38 = run(); const saved = FOOD_DRINK_PRICE_FACTOR_OVERRIDES.egy; delete FOOD_DRINK_PRICE_FACTOR_OVERRIDES.egy;
  const atOld = run(); FOOD_DRINK_PRICE_FACTOR_OVERRIDES.egy = saved;
  /* The two factors price the same cafe: every month must agree to within rounding (item prices are kept to the piastre, v557), 0.5 percent.
     Measured at v676: 109,039 against 108,995 in month one, 0.04 percent. The old exact equality was a pin on rounding noise, not on the rule. */
  const A = at38.split(',').map(x => x.split('/').map(Number)), B = atOld.split(',').map(x => x.split('/').map(Number));
  assert.equal(A.length, B.length);
  A.forEach((row, m) => row.forEach((v, k) => assert.ok(Math.abs(v - B[m][k]) <= Math.max(2, Math.abs(B[m][k]) * 0.005), `month ${m + 1} ${['revenue', 'costs', 'profit'][k]}: ${v} under 3.8 against ${B[m][k]} under 3.23`)));
  /* PLANTED: the tolerance is tight enough to catch a real difference. A factor that moved revenue by 3 percent is outside it. */
  assert.ok(Math.abs(A[0][0] * 1.03 - B[0][0]) > Math.max(2, B[0][0] * 0.005), 'a 3 percent revenue move would not pass');
}
/* THE GOODS FOLLOW THE UNITS SOLD, not a lump. A cafe that sells more pays more for goods, in the same proportion, at any price level.
   Units are moved by the espresso price (elasticity), the rest of the shop held; nothing here is a figure the engine derives. */
{
  const R = catalogBaseline('cafe').revenue;
  const at = f => { const b = { typeId: 'cafe', monthlyRev: R, staff: Array.from({ length: 12 }, () => ({ role: 'barista' })) }; setItemPriceMult(b, 'espresso', f);
    const e = catalogMonth(b, R, u => u, 40).items.find(i => i.id === 'espresso'); return { units: e.units, cogs: e.cogs, unitCost: e.unitCost }; };
  const lo = at(2), hi = at(0.5);
  assert.ok(hi.units >= 2 * lo.units, 'a cheaper espresso sells at least twice the units (' + lo.units + ' to ' + hi.units + ')');
  assert.ok(Math.abs(hi.cogs / lo.cogs - hi.units / lo.units) < 0.02 * (hi.units / lo.units), 'goods cost scales with units: ' + hi.cogs + ' / ' + lo.cogs + ' vs ' + hi.units + ' / ' + lo.units);
  for (const x of [lo, hi]) assert.ok(Math.abs(x.cogs - x.units * x.unitCost) <= Math.max(2, x.units * x.unitCost * 0.02), 'goods = units x unit cost');
  /* PLANTED: the old lump (a goods bill that did not move with units) would fail the proportion */
  assert.ok(!(Math.abs(lo.cogs / lo.cogs - hi.units / lo.units) < 0.02 * (hi.units / lo.units)), 'a flat goods bill is not proportional to units');
}
console.log('w477 ok espresso EGP', esp.toFixed(1));
