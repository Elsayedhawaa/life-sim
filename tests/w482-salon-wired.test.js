// w482: salon settles from its catalogue. At default prices revenue, total cost and profit are identical to main
// (3 seeds x 6 country/era pairs x 14 months); price moves change units, revenue, goods cost and profit; the old price list is neutral.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { setItemPriceMult, hasCatalog, catalogCardHtml, setItemPrice, migrateLegacyPrices } from '../src/systems/businessCatalog.js';
import { pricingEffectFor, operationsCatalogue } from '../src/systems/businessOperations.js';
const MAIN = {"3usa2026": "24565/28089/-3524,23993/28089/-4096,23368/28089/-4721,17435/28089/-10654,26182/28089/-1907,27067/28089/-1022,27262/28089/-827,26213/28089/-1876,26240/28089/-1849,25653/28089/-2436,24357/28089/-3732,17400/28089/-10689,25420/28089/-2669,21285/28089/-6804", "3egy2026": "68965/82250/-13285,51357/82250/-30893,77314/82250/-4936,79941/82250/-2309,80519/82250/-1731,77405/82250/-4845,77486/82250/-4764,75743/82250/-6507,71898/82250/-10352,51253/82250/-30997,75053/82250/-7197,62783/82250/-19467,61171/82250/-21079,79639/82250/-2611", "3jpn2026": "1738332/1987696/-249364,1697860/1987696/-289836,1653639/1987696/-334057,1233753/1987696/-753943,1852729/1987696/-134967,1915390/1987696/-72306,1929168/1987696/-58528,1854898/1987696/-132798,1856834/1987696/-130862,1815267/1987696/-172429,1723584/1987696/-264112,1231258/1987696/-756438,1798825/1987696/-188871,1506224/1987696/-481472", "3gbr2010": "8416/9623/-1207,8220/9623/-1403,8006/9623/-1617,5973/9623/-3650,8970/9623/-653,9273/9623/-350,9340/9623/-283,8980/9623/-643,8990/9623/-633,8788/9623/-835,8345/9623/-1278,5961/9623/-3662,8709/9623/-914,7292/9623/-2331", "3jpn1999": "1331919/1522983/-191064,1300909/1522983/-222074,1267027/1522983/-255956,945308/1522983/-577675,1419571/1522983/-103412,1467582/1522983/-55401,1478138/1522983/-44845,1421233/1522983/-101750,1422716/1522983/-100267,1390867/1522983/-132116,1320619/1522983/-202364,943396/1522983/-579587,1378269/1522983/-144714,1154077/1522983/-368906", "3ind2026": "329699/376994/-47295,322023/376994/-54971,313636/376994/-63358,233998/376994/-142996,351396/376994/-25598,363280/376994/-13714,365893/376994/-11101,351807/376994/-25187,352174/376994/-24820,344290/376994/-32704,326902/376994/-50092,233525/376994/-143469,341172/376994/-35822,285676/376994/-91318", "7usa2026": "20365/28089/-7724,28042/28089/-47,29570/28089/1481,21441/28089/-6648,18484/28089/-9605,27655/28089/-434,19760/28089/-8329,21145/28089/-6944,18807/28089/-9282,21738/28089/-6351,19360/28089/-8729,21925/28089/-6164,18828/28089/-9261,27462/28089/-627", "7egy2026": "75667/82250/-6583,79828/82250/-2422,57693/82250/-24557,49641/82250/-32609,74613/82250/-7637,53115/82250/-29135,56886/82250/-25364,50520/82250/-31730,58502/82250/-23748,52027/82250/-30223,59012/82250/-23238,50578/82250/-31672,74088/82250/-8162,68820/82250/-13430", "7jpn2026": "1441123/1987696/-546573,1984328/1987696/-3368,2092460/1987696/104764,1517237/1987696/-470459,1307997/1987696/-679699,1956957/1987696/-30739,1398286/1987696/-589410,1496283/1987696/-491413,1330842/1987696/-656854,1538276/1987696/-449420,1369989/1987696/-617707,1551512/1987696/-436184,1332342/1987696/-655354,1943297/1987696/-44399", "7gbr2010": "6977/9623/-2646,9607/9623/-16,10130/9623/507,7346/9623/-2277,6333/9623/-3290,9474/9623/-149,6770/9623/-2853,7244/9623/-2379,6443/9623/-3180,7447/9623/-2176,6633/9623/-2990,7512/9623/-2111,6450/9623/-3173,9408/9623/-215", "7jpn1999": "1104196/1522983/-418787,1520403/1522983/-2580,1603254/1522983/80271,1162515/1522983/-360468,1002194/1522983/-520789,1499431/1522983/-23552,1071374/1522983/-451609,1146460/1522983/-376523,1019698/1522983/-503285,1178635/1522983/-344348,1049693/1522983/-473290,1188777/1522983/-334206,1020847/1522983/-502136,1488965/1522983/-34018", "7ind2026": "273329/376994/-103665,376355/376994/-639,396864/376994/19870,287765/376994/-89229,248080/376994/-128914,371164/376994/-5830,265204/376994/-111790,283791/376994/-93203,252413/376994/-124581,291755/376994/-85239,259837/376994/-117157,294266/376994/-82728,252697/376994/-124297,368573/376994/-8421", "11usa2026": "17440/28089/-10649,26130/28089/-1959,24064/28089/-4025,26109/28089/-1980,23607/28089/-4482,25865/28089/-2224,23092/28089/-4997,26525/28089/-1564,23746/28089/-4343,17061/28089/-11028,18616/28089/-9473,22013/28089/-6076,16952/28089/-11137,19636/28089/-8453", "11egy2026": "79501/82250/-2749,73070/82250/-9180,79437/82250/-2813,71646/82250/-10604,78676/82250/-3574,70042/82250/-12208,80733/82250/-1517,72078/82250/-10172,51264/82250/-30986,56106/82250/-26144,66682/82250/-15568,50926/82250/-31324,59282/82250/-22968,78448/82250/-3802", "11jpn2026": "1234140/1987696/-753556,1849050/1987696/-138646,1702891/1987696/-284805,1847578/1987696/-140118,1670517/1987696/-317179,1830282/1987696/-157414,1634079/1987696/-353617,1877036/1987696/-110660,1680336/1987696/-307360,1207316/1987696/-780380,1317344/1987696/-670352,1557713/1987696/-429983,1199619/1987696/-788077,1389527/1987696/-598169", "11gbr2010": "5975/9623/-3648,8952/9623/-671,8244/9623/-1379,8945/9623/-678,8088/9623/-1535,8861/9623/-762,7911/9623/-1712,9088/9623/-535,8135/9623/-1488,5845/9623/-3778,6378/9623/-3245,7542/9623/-2081,5808/9623/-3815,6727/9623/-2896", "11jpn1999": "945605/1522983/-577378,1416752/1522983/-106231,1304764/1522983/-218219,1415624/1522983/-107359,1279959/1522983/-243024,1402372/1522983/-120611,1252040/1522983/-270943,1438195/1522983/-84788,1287482/1522983/-235501,925052/1522983/-597931,1009356/1522983/-513627,1193528/1522983/-329455,919155/1522983/-603828,1064663/1522983/-458320", "11ind2026": "234072/376994/-142922,350698/376994/-26296,322977/376994/-54017,350419/376994/-26575,316837/376994/-60157,347138/376994/-29856,309926/376994/-67068,356006/376994/-20988,318699/376994/-58295,228984/376994/-148010,249853/376994/-127141,295442/376994/-81552,227524/376994/-149470,263543/376994/-113451"};
const PAIRS = [['usa', 2026], ['egy', 2026], ['jpn', 2026], ['gbr', 2010], ['jpn', 1999], ['ind', 2026]];
function make(country, year, seed) {
  const S = createNewLifeState({ country, seed }); ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'salon', 'T'); return [S, S.career.businesses[0]];
}
assert.ok(hasCatalog('salon'));
for (const seed of [3, 7, 11]) for (const [country, year] of PAIRS) {
  const [S, biz] = make(country, year, seed); const r = []; let settled = false;
  for (let m = 0; m < 14; m++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; const pl = computeBusinessMonth(S, biz); settled = settled || Array.isArray(pl.items); r.push([pl.revenue, pl.costs, pl.profit].join('/')); }
  assert.ok(settled, 'salon settles from the catalogue');
  assert.equal(r.join(','), MAIN[seed + country + year], seed + country + year + ' identical to main');
}
/* price moves change profit, not only revenue */
function profit(mult) { const [S, biz] = make('usa', 2026, 7); if (mult) setItemPriceMult(biz, 'mens_cut', mult); let t = 0, c = 0; for (let m = 0; m < 6; m++) { S.month = (S.month % 12) + 1; const pl = computeBusinessMonth(S, biz); t += pl.profit; c += pl.costs; } return [t, c]; }
const [p0, c0] = profit(0), [p2, c2] = profit(1.3), [ph, ch] = profit(0.7);
assert.notEqual(p2, p0); assert.notEqual(ph, p0); assert.ok(c2 < c0 && ch > c0, 'goods cost follows units');
/* old price list neutral, legacy move carried over once */
{
  const [S, biz] = make('usa', 2026, 7); biz.prices = Object.fromEntries(operationsCatalogue(biz).items.map(i => [i.id, { price: 1.2, standard: 1 }]));
  assert.equal(pricingEffectFor(S, biz).revenueMult, 1); assert.ok(Object.values(biz.prices).every(p => p.price === 1));
  assert.ok(Math.abs(biz.catalogPriceMult.womens_cut - 1.2) < 1e-6, 'move carried to items');
}
/* card */
{
  const [S, biz] = make('egy', 2026, 7); const html = catalogCardHtml(S, biz);
  for (const id of ['womens_cut', 'mens_cut', 'colour', 'blow_dry', 'treatment']) assert.ok(html.includes('data-item="' + id + '"'), id);
  {const _r=setItemPrice(S, biz, 'colour', 100);assert.ok(_r.ok,"setItemPrice(S, biz, 'colour', 100) refused: "+_r.msg);}
}
/* absolute pins: at one moved price per wired venture, revenue, total cost and profit must land on these exact
   numbers, and the cost must move by a real magnitude. A direction-only check passes a 10x unit cost. */
const PINS = {
  cafe: ['latte', 187267, 224406, -37139, 186507, 222564, -36057, 188336, 227936, -39600],
  software_studio: ['web_build', 119833, 122580, -2747, 121179, 120687, 492, 118115, 125877, -7762],
  restaurant: ['dinner_entree', 174196, 208746, -34550, 174196, 204694, -30498, 174196, 216261, -42065],
  bakery: ['bread_loaf', 213144, 254226, -41082, 221659, 251779, -30120, 202910, 258232, -55322],
  salon: ['womens_cut', 145557, 168534, -22977, 146898, 167570, -20672, 143787, 170272, -26485],
};
function sixMonths(type, item, mult) {
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  S.education.degrees = ['cs', 'business'];
  const cr = createBusiness(S, type, 'T'); assert.ok(cr.ok, type + ' launches: ' + cr.msg);
  const biz = S.career.businesses[0]; if (mult) setItemPriceMult(biz, item, mult);
  let r = 0, c = 0, p = 0;
  for (let m = 0; m < 6; m++) { S.month = (S.month % 12) + 1; const pl = computeBusinessMonth(S, biz); r += pl.revenue; c += pl.costs; p += pl.profit; }
  return [r, c, p];
}
for (const [type, [item, ...v]] of Object.entries(PINS)) {
  assert.deepEqual(sixMonths(type, item, 0), v.slice(0, 3), type + ' default revenue/cost/profit');
  assert.deepEqual(sixMonths(type, item, 1.3), v.slice(3, 6), type + ' dearer ' + item);
  assert.deepEqual(sixMonths(type, item, 0.7), v.slice(6, 9), type + ' cheaper ' + item);
  assert.ok(Math.abs(v[4] - v[1]) >= 500, type + ' goods cost moves by a real magnitude');
  assert.ok(Math.abs(v[5] - v[2]) >= 500, type + ' profit moves by a real magnitude');
}
console.log('w482 ok');
