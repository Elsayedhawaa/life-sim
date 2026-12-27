/* Weak3 slice B (2026-12-20): Egypt housing/developer dominance.
   Before (places = compounds+districts / housing rows / developers):
   egy 104/66/22 over fra,jpn,bra,ita,nld 4/15/6, aus,ind,sgp 5/15/6,
   che 6/15/8, swe 6/15/7, tur 6/15/8, can 11/21/6, deu 12/20/6,
   gbr 22/31/6, sau 22/29/9, uae 32/28/11, usa 57/43/10.
   After: every non-Egypt country has at least 24 places, 24 housing
   rows and 10 named developers; Egypt is not grown. Added project,
   district and developer names are real, every added or repriced price
   is a labelled modelled range in local money, and each row is
   era-gated by its launch year in the list and in the charge. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const realEstate = await import('../src/data/megaRealEstate.js');
const parity = await import('../src/data/realEstateParity.js');
const { HOUSING_CATALOG, getHousingFor } = await import('../src/data/institutions.js');
const { COUNTRIES } = await import('../src/data/countries.js');
const { eraLocalHouseCost } = await import('../src/data/economy.js');
const { pricedPropertyArea } = await import('../src/data/propertyAreas.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { buyCompoundOrDistrictUnit } = await import('../src/systems/completeLifeSystems.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');

const { COMPOUNDS_BY_COUNTRY, NEIGHBORHOODS_BY_COUNTRY, DEVELOPERS, compoundOnMarket } = realEstate;
const places = c => [...(COMPOUNDS_BY_COUNTRY[c] || []), ...(NEIGHBORHOODS_BY_COUNTRY[c] || [])];

/* Exact after-counts: [places, housing, developers]. */
const AFTER = {
  egy: [104, 66, 22], sau: [26, 29, 11], uae: [36, 28, 12], gbr: [26, 31, 10],
  usa: [57, 43, 12], deu: [24, 24, 10], can: [24, 24, 10], aus: [36, 30, 14] /* weak19 thin parity */,
  nld: [36, 30, 14] /* weak19 thin parity */, fra: [24, 24, 10], jpn: [36, 30, 14] /* weak19 thin parity */, ita: [24, 24, 10],
  sgp: [36, 30, 14] /* weak19 thin parity */, bra: [36, 30, 14] /* weak19 thin parity */, ind: [36, 30, 14] /* weak19 thin parity */, che: [24, 24, 10],
  swe: [36, 30, 14] /* weak19 thin parity */, tur: [24, 24, 10],
};
assert.deepEqual(Object.keys(AFTER).sort(), Object.keys(COUNTRIES).sort(), 'all 18 countries measured');
for (const [c, want] of Object.entries(AFTER)) {
  assert.deepEqual([places(c).length, HOUSING_CATALOG[c].length, DEVELOPERS[c].length], want,
    `${c} places/housing/developers`);
  if (c !== 'egy') {
    assert.ok(places(c).length >= 24 && HOUSING_CATALOG[c].length >= 24 && DEVELOPERS[c].length >= 10,
      `${c} at the parity floor`);
  }
  /* No duplicate place or housing ids; no duplicate name+city among the
     rows this slice added (usa Summerlin compound+district predates it). */
  const ids = places(c).map(x => x.id);
  assert.equal(new Set(ids).size, ids.length, `${c} place ids unique`);
  const hIds = HOUSING_CATALOG[c].map(x => x.id);
  assert.equal(new Set(hIds).size, hIds.length, `${c} housing ids unique`);
  const added = places(c).filter(x => x.id.includes('_w3_'));
  const keys = added.map(x => `${x.name}|${x.city}`);
  assert.equal(new Set(keys).size, keys.length, `${c} added place name+city unique`);
  for (const x of added) {
    assert.ok(!places(c).some(y => y !== x && y.name === x.name && y.city === x.city),
      `${c} ${x.name} does not duplicate an existing place`);
  }
}

/* Every added row: modelled label, modelled price basis, charged price
   inside its own modelled range, era gate at or after 1960. */
const addedCompounds = parity.EXTRA_COMPOUNDS_W3;
const addedDistricts = parity.EXTRA_DISTRICTS_W3;
const addedDevelopers = parity.EXTRA_DEVELOPERS_W3;
const addedHousing = parity.EXTRA_HOUSING_W3;
assert.equal(addedCompounds.length, 123, '123 compounds added');
assert.equal(addedDistricts.length, 125, '125 districts added');
assert.equal(addedDevelopers.length, 56, '56 developers added');
assert.equal(addedHousing.length, 106, '106 housing rows added');
for (const r of [...addedCompounds, ...addedDistricts]) {
  assert.equal(r.modelled, true, `${r.name} labelled modelled`);
  assert.equal(r.priceBasis, 'modelled', `${r.name} price basis modelled`);
  assert.ok(r.ppm2026 >= r.ppmRange2026[0] && r.ppm2026 <= r.ppmRange2026[1],
    `${r.name} charged ppm inside its modelled range`);
  assert.ok(r.launchYear >= 1960 && r.launchYear <= 2026, `${r.name} launch year sane`);
  assert.ok(r.city && !r.city.includes('/'), `${r.name} one city`);
  /* Present in 2025, absent the year before launch. */
  const onMarket = (row, year) => COMPOUNDS_BY_COUNTRY[r.country].includes(row)
    ? compoundOnMarket(row, r.country, year)
    : (!row.launchYear || row.launchYear <= year);
  assert.ok(onMarket(r, 2025), `${r.name} on the market in 2025`);
  if (r.launchYear > 1960) assert.ok(!onMarket(r, r.launchYear - 1), `${r.name} absent before ${r.launchYear}`);
}
for (const d of addedDevelopers) {
  assert.equal(d.modelled, true, `${d.name} labelled modelled`);
  assert.ok(DEVELOPERS[d.country].some(x => x.name === d.name), `${d.name} in DEVELOPERS.${d.country}`);
  for (const rawId of d.projects) {
    assert.ok(COMPOUNDS_BY_COUNTRY[d.country].some(x => x.rawId === rawId && x.developer === d.name),
      `${d.name} project ${rawId} resolves to its compound`);
  }
}
for (const h of addedHousing) {
  assert.equal(h.modelled, true, `${h.name} labelled modelled`);
  assert.equal(h.priceBasis, 'modelled', `${h.name} price basis modelled`);
  assert.ok(getHousingFor(h.country, 2025).some(x => x.id === h.id), `${h.name} listed in 2025`);
  if (h.launchYear > 1960) {
    assert.ok(!getHousingFor(h.country, h.launchYear - 1).some(x => x.id === h.id),
      `${h.name} absent before ${h.launchYear}`);
  }
  /* The listing price is its district price for the same area. */
  const district = NEIGHBORHOODS_BY_COUNTRY[h.country].find(x => h.name === `${x.name} apartment` && x.city === h.city);
  assert.ok(district, `${h.name} has its district row`);
  assert.equal(h.price2026, Math.round(district.ppm2026 * h.areaM2), `${h.name} priced from its district`);
}

/* The flat 25000 district price is gone in every currency; repriced rows
   keep id/name/city and gain the modelled label and range. */
for (const [c, rows] of Object.entries(NEIGHBORHOODS_BY_COUNTRY)) {
  for (const r of rows) assert.notEqual(r.ppm2026, 25000, `${c} ${r.id} not flat-priced`);
}
assert.equal(Object.keys(parity.DISTRICT_REPRICE_W3).length, 67, '67 flat district rows repriced');
for (const [id, ppm] of Object.entries(parity.DISTRICT_REPRICE_W3)) {
  const row = Object.values(NEIGHBORHOODS_BY_COUNTRY).flat().find(x => x.id === id);
  assert.ok(row, `${id} still in the catalogue`);
  assert.equal(row.ppm2026, ppm, `${id} repriced`);
  assert.equal(row.modelled, true, `${id} labelled modelled`);
  assert.ok(row.rentPpm2026 > 0 && row.rentPpm2026 < ppm, `${id} rent in local scale`);
}
/* Local scale spot checks: Tokyo is yen, Belleville is euros. */
assert.ok(NEIGHBORHOODS_BY_COUNTRY.jpn.find(x => x.id === 'nbh_jpn_tokyo_katsushika').ppm2026 >= 100000,
  'Katsushika priced in yen scale');
assert.ok(NEIGHBORHOODS_BY_COUNTRY.fra.find(x => x.id === 'nbh_fra_paris_belleville').ppm2026 < 20000,
  'Belleville priced in euro scale');

/* Quote = charge on added rows: cash plan, same-country buyer. The deed
   value is the quoted formula (era ppm x priced area x unit x finish x
   cash discount) and the cash taken is that value plus closing costs. */
function base(country, year = 2026) {
  const s = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(s);
  s.player.age = 35; s.year = year; s.month = 6;
  s.money.cash = 1e13; s.money.savings = 0;
  s.housing.properties = [];
  if (s.legal) s.legal.citizenships = [country];
  return s;
}
const unit = realEstate.PROPERTY_UNITS.find(u => u.id === 'br2');
const finish = realEstate.FINISHING_TIERS.find(f => f.id === 'standard');
const cashPlan = realEstate.PAYMENT_PLANS.find(p => p.id === 'cash');
for (const [country, devId] of [['fra', 'fra_w3_paris_rive_gauche'], ['jpn', 'nbh_jpn_w3_setagaya'], ['sgp', 'sgp_w3_marina_one_residences'], ['bra', 'bra_w3_cidade_jardim']]) {
  const dev = places(country).find(x => x.id === devId);
  assert.ok(dev, `${devId} in catalogue`);
  const s = base(country);
  const cash0 = s.money.cash;
  const r = buyCompoundOrDistrictUnit(s, { country, devId, unitId: unit.id, finishId: finish.id, planId: cashPlan.id });
  assert.equal(r.ok, true, `${devId}: ${r.msg}`);
  const expected = Math.round(eraLocalHouseCost(dev.ppm2026, country, 2026)
    * pricedPropertyArea(unit) * unit.priceMult * finish.costMult * (cashPlan.totalMarkup || 1));
  assert.equal(r.prop.nativeValue, expected, `${devId} deed value equals the quote formula`);
  assert.equal(cash0 - s.money.cash, expected + r.closingCostsLocal,
    `${devId} cash taken is price plus closing, nothing else`);
}

/* Era gate in the charge: a quarter before its launch refuses and
   charges nothing, compound and district alike. */
for (const [country, devId, year] of [['nld', 'nld_w3_ijburg', 1995], ['sgp', 'nbh_sgp_w3_woodleigh', 2005]]) {
  const s = base(country, year);
  const cash0 = s.money.cash;
  const r = buyCompoundOrDistrictUnit(s, { country, devId, unitId: unit.id, finishId: finish.id, planId: cashPlan.id });
  assert.equal(r.ok, false, `${devId} refused in ${year}`);
  assert.equal(r.msg, 'That place is not on the market yet. Nothing was signed and nothing was charged.');
  assert.equal(s.money.cash, cash0, `${devId} refusal charges nothing`);
  assert.equal(s.housing.properties.length, 0, `${devId} refusal buys nothing`);
}

/* The screen itself: France shows 24 places in 2026 with the new rows,
   and the era gate holds in 1965. */
{
  const s = base('fra');
  const html = renderRealEstateTabHtml(s, { reSub: 'compounds' });
  assert.ok(html.includes('24 places'), 'France 2026 shows 24 places');
  assert.ok(html.includes('Paris Rive Gauche'), 'new compound on screen');
  assert.ok(html.includes('Canal Saint-Martin'), 'new district on screen');
  const s65 = base('fra', 1965);
  const html65 = renderRealEstateTabHtml(s65, { reSub: 'compounds' });
  assert.ok(!html65.includes('Paris Rive Gauche'), 'Paris Rive Gauche absent in 1965');
  assert.ok(html65.includes('Canal Saint-Martin'), 'old district present in 1965');
}

console.log('weak3-b parity ok: 17 countries at 24+ places / 24+ housing / 10+ developers, modelled ranges, era gates, quote=charge');
