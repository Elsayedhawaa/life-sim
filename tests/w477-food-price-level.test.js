// w477: cafe prices and unit costs use the consumer food and drink level; revenue, total cost and profit stay identical to main.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth, catalogLocalPrice } from '../src/systems/businessEngine.js';
import { foodDrinkPriceFactor, eraUsdPrice, eraUsdCost, FOOD_DRINK_PRICE_FACTOR_OVERRIDES } from '../src/data/economy.js';
import { catalogCardHtml, setItemPriceMult } from '../src/systems/businessCatalog.js';
const MAIN = {"egy2026": "97350/109515/-12165,102704/109515/-6811,74226/109515/-35289,63867/109515/-45648,95995/109515/-13520,68337/109515/-41178,73188/109515/-36327,64998/109515/-44517,75267/109515/-34248,66936/109515/-42579,75922/109515/-33593,65072/109515/-44443,95319/109515/-14196,88542/109515/-20973", "jpn2026": "1854104/2646610/-792506,2552976/2646610/-93634,2692095/2646610/45485,1952030/2646610/-694580,1682829/2646610/-963781,2517761/2646610/-128849,1798992/2646610/-847618,1925071/2646610/-721539,1712221/2646610/-934389,1979099/2646610/-667511,1762586/2646610/-884024,1996128/2646610/-650482,1714150/2646610/-932460,2500187/2646610/-146423", "jpn1999": "1420625/2027847/-607222,1956104/2027847/-71743,2062697/2027847/34850,1495656/2027847/-532191,1289392/2027847/-738455,1929122/2027847/-98725,1378397/2027847/-649450,1475000/2027847/-552847,1311913/2027847/-715934,1516396/2027847/-511451,1350503/2027847/-677344,1529444/2027847/-498403,1313391/2027847/-714456,1915656/2027847/-112191", "usa2026": "26201/37401/-11200,36077/37401/-1324,38043/37401/642,27585/37401/-9816,23781/37401/-13620,35580/37401/-1821,25423/37401/-11978,27204/37401/-10197,24196/37401/-13205,27968/37401/-9433,24908/37401/-12493,28208/37401/-9193,24224/37401/-13177,35331/37401/-2070"};
for (const [key, [country, year]] of Object.entries({ egy2026: ['egy', 2026], jpn2026: ['jpn', 2026], jpn1999: ['jpn', 1999], usa2026: ['usa', 2026] })) {
  const S = createNewLifeState({ country, seed: 7 }); ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'cafe', 'T'); const biz = S.career.businesses[0];
  const r = []; for (let m = 0; m < 14; m++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; const pl = computeBusinessMonth(S, biz); r.push([pl.revenue, pl.costs, pl.profit].join('/')); }
  assert.equal(r.join(','), MAIN[key], key + ' revenue/cost/profit identical to main');
}
assert.equal(foodDrinkPriceFactor('usa'), 1);
assert.equal(eraUsdPrice(2.4, 'usa', 2026), eraUsdCost(2.4, 'usa', 2026), 'USA exactly unchanged');
assert.equal(foodDrinkPriceFactor('jpn'), 2.4);
assert.equal(foodDrinkPriceFactor('egy'), 3.8, 'Egypt factor');
const S2 = { country: 'egy', year: 2026 };
const esp = catalogLocalPrice(S2, 2.4, 'cafe'); assert.ok(esp > 45 && esp < 55, 'Cairo espresso ' + esp);
const lat = catalogLocalPrice(S2, 3.6, 'cafe'); assert.ok(lat > 68 && lat < 78, 'Cairo latte ' + lat);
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
  assert.equal(at38, atOld, 'saved multiplier: same revenue/cost/profit under factor 3.8 and 3.23');
}
console.log('w477 ok espresso EGP', esp.toFixed(1));
