// w483: gym settles from its catalogue. At default prices revenue, total cost and profit are identical to main
// (3 seeds x 6 country/era pairs x 14 months); price moves change units, revenue, goods cost and profit; the old price list is neutral.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { setItemPriceMult, hasCatalog, catalogCardHtml, setItemPrice, migrateLegacyPrices } from '../src/systems/businessCatalog.js';
import { pricingEffectFor, operationsCatalogue } from '../src/systems/businessOperations.js';
const MAIN = {"3usa2026": "24501/27429/-2928,23930/27429/-3499,23307/27429/-4122,17389/27429/-10040,26113/27429/-1316,26996/27429/-433,27191/27429/-238,26144/27429/-1285,26171/27429/-1258,25585/27429/-1844,24293/27429/-3136,17354/27429/-10075,25353/27429/-2076,21229/27429/-6200", "3egy2026": "68781/80313/-11532,51220/80313/-29093,77108/80313/-3205,79728/80313/-585,80304/80313/-9,77198/80313/-3115,77279/80313/-3034,75541/80313/-4772,71706/80313/-8607,51116/80313/-29197,74853/80313/-5460,62616/80313/-17697,61008/80313/-19305,79427/80313/-886", "3jpn2026": "1733710/1940874/-207164,1693345/1940874/-247529,1649242/1940874/-291632,1230472/1940874/-710402,1847803/1940874/-93071,1910297/1940874/-30577,1924038/1940874/-16836,1849966/1940874/-90908,1851897/1940874/-88977,1810440/1940874/-130434,1719001/1940874/-221873,1227984/1940874/-712890,1794042/1940874/-146832,1502219/1940874/-438655", "3gbr2010": "8393/9397/-1004,8198/9397/-1199,7984/9397/-1413,5957/9397/-3440,8946/9397/-451,9248/9397/-149,9315/9397/-82,8956/9397/-441,8966/9397/-431,8765/9397/-632,8322/9397/-1075,5945/9397/-3452,8685/9397/-712,7273/9397/-2124", "3jpn1999": "1328378/1487108/-158730,1297451/1487108/-189657,1263659/1487108/-223449,942795/1487108/-544313,1415797/1487108/-71311,1463680/1487108/-23428,1474209/1487108/-12899,1417454/1487108/-69654,1418934/1487108/-68174,1387170/1487108/-99938,1317108/1487108/-170000,940888/1487108/-546220,1374605/1487108/-112503,1151008/1487108/-336100", "3ind2026": "328823/368114/-39291,321167/368114/-46947,312802/368114/-55312,233376/368114/-134738,350462/368114/-17652,362315/368114/-5799,364921/368114/-3193,350872/368114/-17242,351238/368114/-16876,343376/368114/-24738,326033/368114/-42081,232905/368114/-135209,340265/368114/-27849,284917/368114/-83197", "7usa2026": "20312/27429/-7117,27968/27429/539,29492/27429/2063,21385/27429/-6044,18435/27429/-8994,27582/27429/153,19708/27429/-7721,21089/27429/-6340,18757/27429/-8672,21681/27429/-5748,19309/27429/-8120,21868/27429/-5561,18779/27429/-8650,27390/27429/-39", "7egy2026": "75465/80313/-4848,79615/80313/-698,57539/80313/-22774,49509/80313/-30804,74415/80313/-5898,52974/80313/-27339,56735/80313/-23578,50386/80313/-29927,58346/80313/-21967,51888/80313/-28425,58854/80313/-21459,50443/80313/-29870,73890/80313/-6423,68637/80313/-11676", "7jpn2026": "1437291/1940874/-503583,1979052/1940874/38178,2086896/1940874/146022,1513203/1940874/-427671,1304519/1940874/-636355,1951754/1940874/10880,1394568/1940874/-546306,1492304/1940874/-448570,1327304/1940874/-613570,1534186/1940874/-406688,1366346/1940874/-574528,1547387/1940874/-393487,1328799/1940874/-612075,1938130/1940874/-2744", "7gbr2010": "6958/9397/-2439,9581/9397/184,10103/9397/706,7326/9397/-2071,6316/9397/-3081,9449/9397/52,6752/9397/-2645,7225/9397/-2172,6426/9397/-2971,7427/9397/-1970,6615/9397/-2782,7491/9397/-1906,6433/9397/-2964,9383/9397/-14", "7jpn1999": "1101260/1487108/-385848,1516361/1487108/29253,1598992/1487108/111884,1159424/1487108/-327684,999530/1487108/-487578,1495445/1487108/8337,1068526/1487108/-418582,1143412/1487108/-343696,1016987/1487108/-470121,1175502/1487108/-311606,1046902/1487108/-440206,1185616/1487108/-301492,1018133/1487108/-468975,1485006/1487108/-2102", "7ind2026": "272603/368114/-95511,375355/368114/7241,395809/368114/27695,287000/368114/-81114,247421/368114/-120693,370178/368114/2064,264500/368114/-103614,283037/368114/-85077,251742/368114/-116372,290980/368114/-77134,259147/368114/-108967,293484/368114/-74630,252026/368114/-116088,367594/368114/-520", "11usa2026": "17395/27429/-10034,26061/27429/-1368,24001/27429/-3428,26041/27429/-1388,23545/27429/-3884,25797/27429/-1632,23031/27429/-4398,26456/27429/-973,23683/27429/-3746,17016/27429/-10413,18567/27429/-8862,21955/27429/-5474,16908/27429/-10521,19585/27429/-7844", "11egy2026": "79290/80313/-1023,72875/80313/-7438,79225/80313/-1088,71455/80313/-8858,78466/80313/-1847,69856/80313/-10457,80518/80313/205,71886/80313/-8427,51128/80313/-29185,55956/80313/-24357,66504/80313/-13809,50790/80313/-29523,59124/80313/-21189,78239/80313/-2074", "11jpn2026": "1230859/1940874/-710015,1844134/1940874/-96740,1698364/1940874/-242510,1842665/1940874/-98209,1666076/1940874/-274798,1825416/1940874/-115458,1629734/1940874/-311140,1872045/1940874/-68829,1675868/1940874/-265006,1204106/1940874/-736768,1313842/1940874/-627032,1553572/1940874/-387302,1196430/1940874/-744444,1385832/1940874/-555042", "11gbr2010": "5959/9397/-3438,8928/9397/-469,8222/9397/-1175,8921/9397/-476,8066/9397/-1331,8837/9397/-560,7890/9397/-1507,9063/9397/-334,8113/9397/-1284,5829/9397/-3568,6361/9397/-3036,7521/9397/-1876,5792/9397/-3605,6709/9397/-2688", "11jpn1999": "943091/1487108/-544017,1412985/1487108/-74123,1301296/1487108/-185812,1411860/1487108/-75248,1276557/1487108/-210551,1398644/1487108/-88464,1248711/1487108/-238397,1434372/1487108/-52736,1284059/1487108/-203049,922592/1487108/-564516,1006673/1487108/-480435,1190355/1487108/-296753,916711/1487108/-570397,1061832/1487108/-425276", "11ind2026": "233450/368114/-134664,349766/368114/-18348,322119/368114/-45995,349488/368114/-18626,315995/368114/-52119,346216/368114/-21898,309102/368114/-59012,355060/368114/-13054,317852/368114/-50262,228376/368114/-139738,249189/368114/-118925,294657/368114/-73457,226920/368114/-141194,262843/368114/-105271"};
const PAIRS = [['usa', 2026], ['egy', 2026], ['jpn', 2026], ['gbr', 2010], ['jpn', 1999], ['ind', 2026]];
function make(country, year, seed) {
  const S = createNewLifeState({ country, seed }); ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'gym', 'T'); return [S, S.career.businesses[0]];
}
assert.ok(hasCatalog('gym'));
for (const seed of [3, 7, 11]) for (const [country, year] of PAIRS) {
  const [S, biz] = make(country, year, seed); const r = []; let settled = false;
  for (let m = 0; m < 14; m++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; const pl = computeBusinessMonth(S, biz); settled = settled || Array.isArray(pl.items); r.push([pl.revenue, pl.costs, pl.profit].join('/')); }
  assert.ok(settled, 'gym settles from the catalogue');
  assert.equal(r.join(','), MAIN[seed + country + year], seed + country + year + ' identical to main');
}
/* price moves change profit, not only revenue */
function profit(mult) { const [S, biz] = make('usa', 2026, 7); if (mult) setItemPriceMult(biz, 'personal_training', mult); let t = 0, c = 0; for (let m = 0; m < 6; m++) { S.month = (S.month % 12) + 1; const pl = computeBusinessMonth(S, biz); t += pl.profit; c += pl.costs; } return [t, c]; }
const [p0, c0] = profit(0), [p2, c2] = profit(1.3), [ph, ch] = profit(0.7);
assert.notEqual(p2, p0); assert.notEqual(ph, p0); assert.ok(c2 < c0 && ch > c0, 'goods cost follows units');
/* old price list neutral, legacy move carried over once */
{
  const [S, biz] = make('usa', 2026, 7); biz.prices = Object.fromEntries(operationsCatalogue(biz).items.map(i => [i.id, { price: 1.2, standard: 1 }]));
  assert.equal(pricingEffectFor(S, biz).revenueMult, 1); assert.ok(Object.values(biz.prices).every(p => p.price === 1));
  assert.ok(Math.abs(biz.catalogPriceMult.membership - 1.2) < 1e-6, 'move carried to items');
}
/* card */
{
  const [S, biz] = make('egy', 2026, 7); const html = catalogCardHtml(S, biz);
  for (const id of ['membership', 'personal_training', 'day_pass', 'drop_in_class', 'smoothie']) assert.ok(html.includes('data-item="' + id + '"'), id);
  {const _r=setItemPrice(S, biz, 'day_pass', 100);assert.ok(_r.ok,"setItemPrice(S, biz, 'day_pass', 100) refused: "+_r.msg);}
}
/* absolute pins: at one moved price per wired venture, revenue, total cost and profit must land on these exact
   numbers, and the cost must move by a real magnitude. A direction-only check passes a 10x unit cost. */
const PINS = {
  cafe: ['latte', 187267, 224406, -37139, 186507, 222564, -36057, 188336, 227936, -39600],
  software_studio: ['web_build', 119833, 122580, -2747, 121179, 120687, 492, 118115, 125877, -7762],
  restaurant: ['dinner_entree', 174196, 208746, -34550, 174196, 204694, -30498, 174196, 216261, -42065],
  bakery: ['bread_loaf', 213144, 254226, -41082, 221659, 251779, -30120, 202910, 258232, -55322],
  salon: ['womens_cut', 145557, 168534, -22977, 146898, 167570, -20672, 143787, 170272, -26485],
  gym: ['membership', 145174, 164574, -19400, 139453, 163116, -23663, 153709, 167545, -13836],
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
console.log('w483 ok');
