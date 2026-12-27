/* Weak5 slice C (2026-12-20): pre-1975 land for Egypt and USA.
   Before: egy 33 plots and usa 23, with 0 on sale in 1960, 1965,
   1970 and 1974 in both countries (every other country had 3-16 in
   1960). After: 12 real-district plots per country with a 1960s
   launchYear/availableFrom, modelled-labelled ranges in local money
   (EGP/USD), era gate in the list and in the charge, quote price + closing = charge,
   deed = price, no duplicate ppm in either country, and no new plot
   above the era-c1 ceiling (0.2575x its city's built rate).

   Elsayed ruled 2026-12-20: reprice the four Egypt commercial
   plots to the era-c1 ceiling (floor of 0.2575x built rate):
     land_egy_com_cairo    12,627 -> 10,763 EGP/m2 (Cairo built 41,800)
     land_egy_com_newcairo 59,176 -> 35,907 EGP/m2 (New Cairo built 139,445)
     land_egy_com_alex     12,424 -> 10,591 EGP/m2 (Alexandria built 41,131)
     land_egy_com_oct      26,482 -> 12,270 EGP/m2 (6th of October built 47,652)
   No plot in the catalogue now sits above the ceiling. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { LAND_PLOTS, landPlotsOnMarket, NEIGHBORHOODS_BY_COUNTRY, COMPOUNDS_BY_COUNTRY } =
  await import('../src/data/megaRealEstate.js');
const { EXTRA_LAND_PLOTS_W5 } = await import('../src/data/landEraW5.js');
const { eraLocalHouseCost } = await import('../src/data/economy.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { purchaseLandPlot } = await import('../src/systems/completeLifeSystems.js');
const { closingCostsQuote } = await import('../src/systems/economyEngine.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');

/* Counts by era and country, before and after. */
assert.equal(EXTRA_LAND_PLOTS_W5.length, 24, '24 plots added');
assert.equal(EXTRA_LAND_PLOTS_W5.filter(l => l.country === 'egy').length, 12, '12 Egypt plots added');
assert.equal(EXTRA_LAND_PLOTS_W5.filter(l => l.country === 'usa').length, 12, '12 USA plots added');
assert.equal(LAND_PLOTS.length, 392, '392 plots in total weak19 thin parity');
const counts = (c, years) => years.map(y => landPlotsOnMarket(c, y).length);
assert.equal(LAND_PLOTS.filter(l => l.country === 'egy').length, 45, 'egy 45 plots in total');
assert.equal(LAND_PLOTS.filter(l => l.country === 'usa').length, 35, 'usa 35 plots in total');
assert.deepEqual(counts('egy', [1959, 1960, 1964, 1965, 1970, 1974, 1975, 2026]),
  [0, 11, 12, 12, 12, 12, 27, 45], 'egy on sale by year: 0 before 1960, 11 in 1960, 12 from 1964');
assert.deepEqual(counts('usa', [1959, 1960, 1964, 1965, 1970, 1974, 1975, 2026]),
  [0, 11, 11, 12, 12, 12, 34, 35], 'usa on sale by year: 0 before 1960, 11 in 1960, 12 from 1965');

/* Every added row: real district and city, 1960s era gate carried
   under both field names, modelled range in local money containing
   the charged ppm, no district key (so quote is the deed value). */
for (const l of EXTRA_LAND_PLOTS_W5) {
  assert.ok(LAND_PLOTS.includes(l), `${l.id} in LAND_PLOTS`);
  assert.ok(l.city && !l.city.includes('/'), `${l.id} names one real city: ${l.city}`);
  assert.ok(/ Plot$/.test(l.name) && !/^(EGY|USA) /.test(l.name), `${l.id} real district name: ${l.name}`);
  assert.ok(l.launchYear >= 1960 && l.launchYear <= 1969, `${l.id} 1960s launchYear ${l.launchYear}`);
  assert.equal(l.availableFrom, l.launchYear, `${l.id} availableFrom equals launchYear`);
  assert.equal(l.modelled, true, `${l.id} modelled label`);
  assert.equal(l.priceBasis, 'modelled', `${l.id} price basis modelled`);
  assert.ok(l.ppmRange2026[0] < l.ppm2026 && l.ppm2026 < l.ppmRange2026[1],
    `${l.id} charged ppm ${l.ppm2026} inside modelled range ${l.ppmRange2026}`);
  assert.ok(!('district' in l), `${l.id} no district key, so quote is the deed value`);
  assert.ok(l.minArea > 0 && l.maxArea > l.minArea, `${l.id} area band sane`);
  /* Era gate in the list: absent the year before, present at launch. */
  assert.ok(!landPlotsOnMarket(l.country, l.launchYear - 1).some(x => x.id === l.id),
    `${l.id} absent in ${l.launchYear - 1}`);
  assert.ok(landPlotsOnMarket(l.country, l.launchYear).some(x => x.id === l.id),
    `${l.id} present in ${l.launchYear}`);
}
/* Local-money scale: Egypt is thousands of EGP, USA hundreds-to-low-
   thousands of USD, neither copied from the other. */
assert.ok(EXTRA_LAND_PLOTS_W5.filter(l => l.country === 'egy').every(l => l.ppm2026 >= 800 && l.ppm2026 <= 5100),
  'egy ppm in EGP scale');
assert.ok(EXTRA_LAND_PLOTS_W5.filter(l => l.country === 'usa').every(l => l.ppm2026 >= 300 && l.ppm2026 <= 2600),
  'usa ppm in USD scale');

/* No duplicate ppm, id, or name+city anywhere in either country. */
for (const c of ['egy', 'usa']) {
  const rows = LAND_PLOTS.filter(l => l.country === c);
  assert.equal(new Set(rows.map(l => l.ppm2026)).size, rows.length, `${c} no two plots at one flat ppm`);
  assert.equal(new Set(rows.map(l => l.id)).size, rows.length, `${c} plot ids unique`);
  assert.equal(new Set(rows.map(l => `${l.name}|${l.city}`)).size, rows.length, `${c} plot name+city unique`);
}

/* Not above the built rate: every new plot has a comparable city
   rate and sits under the era-c1 ceiling, and no row in the whole
   catalogue sits above that ceiling (commercial plots repriced to
   the ceiling by Elsayed's 2026-12-20 ruling). */
const builtRate = (country, city) => Math.max(0,
  ...(NEIGHBORHOODS_BY_COUNTRY[country] || []).filter(r => r.city === city || r.name === city).map(r => r.ppm2026 || 0),
  ...(COMPOUNDS_BY_COUNTRY[country] || []).filter(r => r.city === city).map(r => r.ppm2026 || 0));
for (const l of EXTRA_LAND_PLOTS_W5) {
  const built = builtRate(l.country, l.city);
  assert.ok(built > 0, `${l.id} has a comparable built rate in ${l.city}`);
  assert.ok(l.ppm2026 / built <= 0.2575,
    `${l.id} at ${(l.ppm2026 / built).toFixed(3)}x the built rate in ${l.city}, under the 0.2575x ceiling`);
}
const aboveCeiling = LAND_PLOTS
  .filter(l => builtRate(l.country, l.city) > 0 && l.ppm2026 / builtRate(l.country, l.city) > 0.2575)
  .map(l => l.id).sort();
assert.deepEqual(aboveCeiling, [],
  'no plot sits above the ceiling');

/* The four commercial figures are at the ceiling, exact. */
const byId = id => LAND_PLOTS.find(l => l.id === id);
for (const [id, ppm, built, ratio] of [
  ['land_egy_com_cairo', 10763, 41800, 0.2575],
  ['land_egy_com_newcairo', 35907, 139445, 0.2575],
  ['land_egy_com_alex', 10591, 41131, 0.2575],
  ['land_egy_com_oct', 12270, 47652, 0.2575],
]) {
  const l = byId(id);
  assert.equal(l.ppm2026, ppm, `${id} ppm at ceiling ${ppm}`);
  assert.equal(builtRate('egy', l.city), built, `${id} city built rate ${built}`);
  assert.ok(Math.abs(l.ppm2026 / built - ratio) < 0.0001, `${id} at ${ratio}x the built rate`);
}

/* Quote price + closing = charge, deed = price, bought in the era
   itself. Weak11 repin: closing costs (modelled) join the first
   payment — egy land_egy_w5_garden_city 1960 cash 2,985 -> 3,060
   (price 2,985 + 2.5% closing 75), deed still stores the price. */
function base(country, year) {
  const s = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(s);
  s.player.age = 35; s.year = year; s.month = 6;
  s.money.cash = 1e13; s.money.savings = 0;
  s.housing.lands = [];
  return s;
}
for (const [country, id, year] of [
  ['egy', 'land_egy_w5_garden_city', 1960], ['egy', 'land_egy_w5_maadi', 1965],
  ['egy', 'land_egy_w5_nasr_city', 1964], ['egy', 'land_egy_w5_gleem', 1970],
  ['usa', 'land_usa_w5_brooklyn_heights', 1960], ['usa', 'land_usa_w5_silver_spring', 1965],
  ['usa', 'land_usa_w5_fishtown', 1970], ['usa', 'land_usa_w5_upper_east_side', 1962],
]) {
  const plot = byId(id);
  assert.ok(plot, `${id} in catalogue`);
  const s = base(country, year);
  const cash0 = s.money.cash;
  const r = purchaseLandPlot(s, id);
  assert.equal(r.ok, true, `${id} in ${year}: ${r.msg}`);
  const expected = Math.round(eraLocalHouseCost(plot.ppm2026 * plot.minArea, country, year));
  const closing = closingCostsQuote(s, eraLocalHouseCost(plot.ppm2026 * plot.minArea, country, year), country).native;
  assert.equal(cash0 - s.money.cash, expected + closing, `${id} cash taken equals the quote price plus closing costs in ${year}`);
  assert.equal(s.housing.lands[0].closingCostsNative, closing, `${id} deed records the closing costs paid`);
  assert.equal(s.housing.lands[0].nativeValue, expected, `${id} deed value equals the price, not price plus fees`);
  assert.equal(s.housing.lands[0].valueLocal, expected, `${id} stored local value equals the price`);
  assert.equal(s.housing.lands[0].city, plot.city, `${id} deed in ${plot.city}`);
}

/* Era gate in the charge: before launch the purchase refuses in
   words and charges nothing, one per country. */
for (const [country, id, year] of [
  ['egy', 'land_egy_w5_nasr_city', 1963], ['usa', 'land_usa_w5_silver_spring', 1964],
]) {
  const s = base(country, year);
  const cash0 = s.money.cash;
  const r = purchaseLandPlot(s, id);
  assert.equal(r.ok, false, `${id} refused in ${year}`);
  assert.equal(r.msg, `${byId(id).name} is not on sale until ${byId(id).launchYear}.`);
  assert.equal(s.money.cash, cash0, `${id} refusal charges nothing`);
  assert.equal(s.housing.lands.length, 0, `${id} refusal buys nothing`);
}

/* The screen itself in the era: Egypt and USA show real district
   plots in 1965 and none of the later developments. */
{
  const htmlEgy = renderRealEstateTabHtml(base('egy', 1965), { reSub: 'lands' });
  assert.ok(htmlEgy.includes('Garden City Plot'), 'Garden City on the Egypt screen in 1965');
  assert.ok(htmlEgy.includes('Nasr City Plot'), 'Nasr City on the Egypt screen in 1965');
  assert.ok(!htmlEgy.includes('New Capital Plot'), 'New Capital absent in 1965');
  const htmlUsa = renderRealEstateTabHtml(base('usa', 1965), { reSub: 'lands' });
  assert.ok(htmlUsa.includes('Brooklyn Heights Plot'), 'Brooklyn Heights on the USA screen in 1965');
  assert.ok(htmlUsa.includes('Silver Spring Plot'), 'Silver Spring on the USA screen in 1965');
  assert.ok(!htmlUsa.includes('Williamsburg Development Lot'), 'Williamsburg absent in 1965');
}

console.log('weak5-c land era ok: egy 0->11 in 1960, 12 from 1964 (45 total); usa 0->11 in 1960, 12 from 1965 (35 total); modelled ranges, era gates, quote price+closing=charge, deed=price; 4 Egypt commercial plots repriced to ceiling');
