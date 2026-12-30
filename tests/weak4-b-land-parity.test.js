/* Weak4 slice B (2026-12-20): land-plot parity. Weak3 lifted housing
   (egy 66 vs 24 floor) but left LAND_PLOTS at egy 33, usa 23, sau 8,
   can/gbr/uae 7 and twelve countries at 4, 56 of those rows being the
   templated empty-city "FRA Suburban Housing Plot" set. After: every
   non-Egypt country holds at least 16 plots, Egypt and USA are not
   grown, every plot names a real district and city, added/repriced
   prices are labelled modelled ranges in local money, era gates hold
   in the list and in the charge, and quote price + closing = charge, deed = price. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { LAND_PLOTS, landPlotsOnMarket, NEIGHBORHOODS_BY_COUNTRY, COMPOUNDS_BY_COUNTRY } =
  await import('../src/data/megaRealEstate.js');
const parity = await import('../src/data/landParity.js');
const { COUNTRIES } = await import('../src/data/countries.js');
const { eraLocalHouseCost } = await import('../src/data/economy.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { purchaseLandPlot } = await import('../src/systems/completeLifeSystems.js');
const { closingCostsQuote } = await import('../src/systems/economyEngine.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');

const BEFORE = { egy: 33, usa: 23, sau: 8, can: 7, gbr: 7, uae: 7, aus: 4, bra: 4, che: 4, deu: 4, fra: 4, ind: 4, ita: 4, jpn: 4, nld: 4, sgp: 4, swe: 4, tur: 4 };
/* Weak5 slice C repin: +12 pre-1975 plots each for egy/usa (measured
   behaviour change, tests/weak5-c-land-era.test.js), so egy 45, usa 35. */
const AFTER = { egy: 45, usa: 35, sau: 16, can: 16, gbr: 16, uae: 16, aus: 24, bra: 24, che: 16, deu: 16, fra: 16, ind: 24, ita: 16, jpn: 24, nld: 24, sgp: 24, swe: 24, tur: 16 };
assert.deepEqual(Object.keys(AFTER).sort(), Object.keys(COUNTRIES).sort(), 'all 18 countries measured');
assert.equal(LAND_PLOTS.length, 392, '392 plots in total (336 + 7 thin countries x8 weak19)');
for (const [c, want] of Object.entries(AFTER)) {
  const rows = LAND_PLOTS.filter(l => l.country === c);
  assert.equal(rows.length, want, `${c} plot count`);
  if (c !== 'egy') assert.ok(rows.length >= 16, `${c} at the 16-plot floor`);
  assert.equal(landPlotsOnMarket(c, 2026).length, want, `${c} all on the market in 2026`);
  const ids = rows.map(l => l.id);
  assert.equal(new Set(ids).size, ids.length, `${c} plot ids unique`);
  const keys = rows.map(l => `${l.name}|${l.city}`);
  assert.equal(new Set(keys).size, keys.length, `${c} plot name+city unique`);
  /* No flat copy: no two plots in one country share a per-m2 price. */
  const ppms = rows.map(l => l.ppm2026);
  assert.equal(new Set(ppms).size, ppms.length, `${c} no two plots at one flat ppm`);
}

/* The templated set is gone: every plot has a city and a district
   name, none is "XXX Suburban Housing Plot". */
for (const l of LAND_PLOTS) {
  assert.ok(l.city, `${l.id} has a city`);
  /* The one slash city left is Katameya / Eastern Cairo, a district
     name by design (v450c), not a missing city. */
  if (l.city.includes('/')) assert.equal(l.city, 'Katameya / Eastern Cairo', `${l.id} slash city is the named district`);
  assert.ok(!/^[A-Z]{3} (Suburban|Prime|Multi|Commercial)/.test(l.name), `${l.id} not templated: ${l.name}`);
  assert.ok(l.minArea > 0 && l.maxArea >= l.minArea, `${l.id} area band sane`);
  assert.ok(l.launchYear >= 1960 && l.launchYear <= 2026, `${l.id} launch year sane`);
}

/* Added and rewritten rows: modelled label, charged ppm inside its
   own modelled range, era gate in the market list. */
assert.equal(parity.EXTRA_LAND_PLOTS_W4.length, 179, '179 plots added');
assert.equal(Object.keys(parity.LAND_EXP_REWRITE_W4).length, 56, '56 templated rows rewritten');
assert.equal(Object.keys(parity.LAND_REPRICE_W4).length, 31, '31 flat/anachronism rows fixed');
const touched = LAND_PLOTS.filter(l => l.modelled);
assert.equal(touched.length, 334, '334 rows carry the modelled label (278 + 56 weak19 thin plots)');
for (const l of touched) {
  assert.equal(l.priceBasis, 'modelled', `${l.id} price basis modelled`);
  assert.ok(l.ppm2026 >= l.ppmRange2026[0] && l.ppm2026 <= l.ppmRange2026[1],
    `${l.id} charged ppm inside its modelled range`);
}
for (const l of parity.EXTRA_LAND_PLOTS_W4) {
  assert.ok(LAND_PLOTS.includes(l), `${l.id} in LAND_PLOTS`);
  assert.ok(!('district' in l), `${l.id} no district key, so quote is the deed value`);
  if (l.launchYear > 1960) {
    assert.ok(!landPlotsOnMarket(l.country, l.launchYear - 1).some(x => x.id === l.id),
      `${l.id} absent before ${l.launchYear}`);
  }
}
/* Local scale spot checks: Tokyo is yen, Paris is euros, Istanbul lira. */
assert.ok(LAND_PLOTS.find(l => l.id === 'land_jpn_exp_0').ppm2026 >= 100000, 'Setagaya priced in yen scale');
assert.ok(LAND_PLOTS.find(l => l.id === 'land_fra_exp_0').ppm2026 < 20000, 'Vaugirard priced in euro scale');
assert.ok(LAND_PLOTS.find(l => l.id === 'land_tur_w4_sisli').ppm2026 >= 10000, 'Sisli priced in lira scale');

/* Below the built rate: every plot with a comparable city rate sits
   under the era-c1 ceiling (Egypt commercial plots repriced to the
   ceiling by Elsayed's 2026-12-20 ruling). Before this slice
   Las Vegas sat at 1.00x and Seattle at 0.29x, and 56 empty-city rows
   escaped the check entirely; now 309 of 336 rows are checked. */
const builtRate = (country, city) => Math.max(0,
  ...(NEIGHBORHOODS_BY_COUNTRY[country] || []).filter(r => r.city === city || r.name === city).map(r => r.ppm2026 || 0),
  ...(COMPOUNDS_BY_COUNTRY[country] || []).filter(r => r.city === city).map(r => r.ppm2026 || 0));
let checked = 0;
for (const l of LAND_PLOTS) {
  const built = builtRate(l.country, l.city);
  if (!built) continue;
  checked++;
  assert.ok(l.ppm2026 / built <= 0.2575, `${l.id} at ${(l.ppm2026 / built).toFixed(3)}x the built rate in ${l.city}`);
}
assert.ok(checked >= 309, `below-built check reaches ${checked} rows`);

/* The named flat copies and anachronisms are fixed. */
const byId = id => LAND_PLOTS.find(l => l.id === id);
assert.ok(byId('land_sahel_front').ppm2026 > byId('land_sahel_bay').ppm2026, 'first-line sea land dearer than second line');
assert.equal(byId('land_sahel_front').launchYear, 2024, 'Ras El Hekma not sold in 1975');
assert.equal(byId('land_hs_sau_neom').launchYear, 2017, 'NEOM not sold in 1975');
assert.equal(byId('land_uae_dubai_hills').launchYear, 2013, 'Dubai Hills not sold in 1975');
assert.equal(byId('land_new_capital').launchYear, 2015, 'New Capital not sold in 1975');
assert.equal(byId('land_smouha_alex').city, 'Alexandria', 'Smouha in Alexandria, not a slash city');
assert.ok(byId('land_smouha_alex').ppm2026 < builtRate('egy', 'Alexandria'), 'Smouha land below the built rate');
for (const id of ['land_hs_usa_miami', 'land_hs_usa_seattle', 'land_hs_usa_boston', 'land_hs_deu_hamburg']) {
  assert.notEqual(byId(id).ppm2026, 2575, `${id} off the flat 2575`);
}

/* Quote price + closing = charge, deed = price, on added and rewritten
   rows, same country buyer. Weak11 repin: land is a deed like a home, so
   closing costs (modelled) join the first payment — fra land_fra_exp_0
   cash 505,600 -> 520,768 (price 505,600 + 3% closing 15,168), and the
   deed still stores the price, not price-plus-fees. */
function base(country, year = 2026) {
  const s = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(s);
  s.player.age = 35; s.year = year; s.month = 6;
  s.money.cash = 1e13; s.money.savings = 0;
  s.housing.lands = [];
  return s;
}
for (const [country, id] of [['fra', 'land_fra_exp_0'], ['jpn', 'land_jpn_w4_nerima'],
  ['sgp', 'land_sgp_w4_bukit_timah'], ['sau', 'land_sau_w4_hittin'], ['deu', 'land_deu_w4_mitte'],
  ['gbr', 'land_gbr_w4_islington']]) {
  const plot = byId(id);
  assert.ok(plot, `${id} in catalogue`);
  const s = base(country);
  const cash0 = s.money.cash;
  const r = purchaseLandPlot(s, id);
  assert.equal(r.ok, true, `${id}: ${r.msg}`);
  const expected = Math.round(eraLocalHouseCost(plot.ppm2026 * plot.minArea, country, 2026));
  /* Weak29-A: land is not a first home, so the quote the screen and
     the charge use passes firstHome: false — full stamp duty. This
     test quoted without it, so a British first-home buyer read
     legal fees only (4,560) while the charge took stamp duty too
     (13,680 on the 456,000 Islington plot). Quote = charge again. */
  const closing = closingCostsQuote(s, eraLocalHouseCost(plot.ppm2026 * plot.minArea, country, 2026), country, { firstHome: false }).native;
  assert.equal(cash0 - s.money.cash, expected + closing, `${id} cash taken equals the quote price plus closing costs`);
  assert.equal(s.housing.lands[0].closingCostsNative, closing, `${id} deed records the closing costs paid`);
  assert.equal(s.housing.lands[0].nativeValue, expected, `${id} deed value equals the price, not price plus fees`);
  assert.equal(s.housing.lands[0].valueLocal, expected, `${id} stored local value equals the price`);
  assert.equal(s.housing.lands[0].city, plot.city, `${id} deed in ${plot.city}`);
}

/* Era gate in the charge: before launch the purchase refuses in
   words and charges nothing. */
for (const [country, id, year] of [['sau', 'land_hs_sau_neom', 2010], ['nld', 'land_nld_w4_ijburg', 1995],
  ['uae', 'land_uae_dubai_hills', 2010], ['egy', 'land_sahel_front', 2020]]) {
  const s = base(country, year);
  const cash0 = s.money.cash;
  const r = purchaseLandPlot(s, id);
  assert.equal(r.ok, false, `${id} refused in ${year}`);
  assert.equal(r.msg, `${byId(id).name} is not on sale until ${byId(id).launchYear}.`);
  assert.equal(s.money.cash, cash0, `${id} refusal charges nothing`);
  assert.equal(s.housing.lands.length, 0, `${id} refusal buys nothing`);
}

/* The screen itself: France shows its real plots in 2026, none of the
   templated names, and the era gate holds in 1965. */
{
  const s = base('fra');
  const html = renderRealEstateTabHtml(s, { reSub: 'lands' });
  assert.ok(html.includes('Vaugirard Plot'), 'rewritten plot on screen');
  assert.ok(html.includes('Canal Saint-Martin Plot'), 'added plot on screen');
  assert.ok(!html.includes('FRA Suburban'), 'templated name off screen');
  const s65 = base('nld', 1965);
  const html65 = renderRealEstateTabHtml(s65, { reSub: 'lands' });
  assert.ok(!html65.includes('IJburg Plot'), 'IJburg absent in 1965');
  assert.ok(html65.includes('Rivierenbuurt Plot'), 'old district present in 1965');
}

console.log('weak4-b land parity ok: egy 45 / usa 35 / 16 elsewhere, 179 added + 56 rewritten, modelled ranges, era gates, quote price+closing=charge, deed=price');
