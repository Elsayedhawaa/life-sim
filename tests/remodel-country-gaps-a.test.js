// Country gaps A: five tables that were missing most of the 18 countries
// are filled with one simple modelled rule each, labelled modelled, with
// Egypt and every existing sourced/stated row kept exact.
//   consultation 17+17, districts 17, shop rent 15, turnover 13, basket 12.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const { COUNTRIES } = await import('../src/data/countries.js');
const { eraLocalCost, convertCurrency, usdRate, wageFactor } = await import('../src/data/economy.js');
const { CONSULTATION_ANCHORS, PUBLIC_CONSULTATION_ANCHORS, consultationFeeLocal, publicConsultationFeeLocal, consultationBasis, SWISS_FEE_MULTIPLIERS } = await import('../src/data/consultationFees.js');
const { DISTRICTS, COMMERCIAL_MARKET, districtFor, yieldFor, cityId } = await import('../src/data/propertyMarket.js');
const { RESIDENTIAL_YIELD_ANCHORS } = await import('../src/data/residentialYields.js');
const { SHOP_RENT_PER_M2_V782, shopCeilingPerM2MonthV782, TURNOVER_PER_FTE_HEAD_2026, TURNOVER_PER_FTE_HEAD_BASIS_2026, turnoverPerHeadYear } = await import('../src/data/ventureCatalog.js');
const { SHOP_BASKET_V780, SHOP_BASKET_BASIS_V780, shopPayrollV780 } = await import('../src/systems/businessPremises.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { visitHospitalCheckup } = await import('../src/systems/healthDirectorEngine.js');

const IDS = Object.keys(COUNTRIES);
assert.equal(IDS.length, 18, 'the existing 18 countries, none added');

/* 1. Consultation: private 2026 = own checkup2026, public 2026 =
   checkup2026 x (1 - publicCoveragePct), era-shaped, modelled. Egypt exact. */
assert.deepEqual(Object.keys(CONSULTATION_ANCHORS).sort(), [...IDS].sort(), 'private anchors for all 18');
assert.deepEqual(Object.keys(PUBLIC_CONSULTATION_ANCHORS).sort(), [...IDS].sort(), 'public anchors for all 18');
assert.deepEqual(CONSULTATION_ANCHORS.egy.map(r => [r.year, r.fee]), [[1997, 10], [2024, 400], [2026, 500]], 'Egypt private anchors untouched');
assert.deepEqual(PUBLIC_CONSULTATION_ANCHORS.egy.map(r => [r.year, r.fee]), [[1997, 1], [2024, 15], [2026, 15]], 'Egypt public anchors untouched');
assert.equal(consultationFeeLocal('egy', 2026), 500);
for (const id of IDS.filter(x => x !== 'egy')) {
  const h = COUNTRIES[id].healthcare;
  const priv = CONSULTATION_ANCHORS[id], pub = PUBLIC_CONSULTATION_ANCHORS[id];
  assert.deepEqual(priv.map(r => r.year), [1960, 2026], `${id} private anchor years`);
  assert.deepEqual(pub.map(r => r.year), [1960, 2026], `${id} public anchor years`);
  assert.equal(priv[1].fee, h.checkup2026, `${id} private 2026 is its own checkup price`);
  assert.equal(pub[1].fee, Math.round(h.checkup2026 * (1 - h.publicCoveragePct) * 100) / 100, `${id} public 2026 derivation`);
  for (const row of [...priv, ...pub]) {
    assert.equal(row.kind, 'estimate', `${id} ${row.year} labelled modelled`);
    assert.match(row.source, /^estimate:/, `${id} ${row.year} source states the derivation`);
  }
  assert.equal(priv[0].fee, eraLocalCost(h.checkup2026, id, 1960), `${id} 1960 anchor era-shaped`);
  /* Switzerland is on its own method from 9 Dec 2026: the modelled mid wage
     for the year times the documented multiplier, not the checkup price carried
     by the era factor. Every other country keeps the checkup equality below. */
  if (id === 'che') {
    const monthlyMidWage = (COUNTRIES.che.annualSalaryTiers2026.mid / 12) * wageFactor('che', 2026);
    assert.equal(consultationFeeLocal('che', 2026), Math.round(monthlyMidWage * SWISS_FEE_MULTIPLIERS.privateConsultation), 'che 2026 private fee is the mid wage times its multiplier');
    assert.equal(publicConsultationFeeLocal('che', 2026), Math.round(monthlyMidWage * SWISS_FEE_MULTIPLIERS.publicConsultation), 'che 2026 public fee is the mid wage times its multiplier');
  } else {
    assert.equal(consultationFeeLocal(id, 2026), eraLocalCost(h.checkup2026, id, 2026), `${id} 2026 fee`);
  }
  assert.ok(consultationFeeLocal(id, 1960) < consultationFeeLocal(id, 2026) || id === 'tur', `${id} 1960 fee is not 2026 nominal`);
  assert.match(consultationBasis(id, 2026), /estimated/, `${id} basis says modelled`);
}
/* before/after, private 2026: was 1.65x checkup, now the checkup price */
/* Swiss private consultation: 85,000 a year mid wage / 12 x 1.0 x 0.035 = 248 (was 250, the checkup price carried by the era factor). */
assert.equal(consultationFeeLocal('che', 2026), 248, 'che private fee is the mid wage times 0.035');
assert.equal(consultationFeeLocal('usa', 2026), 320, 'usa after (was charged 528)');
assert.equal(consultationFeeLocal('sau', 2026), 450, 'sau after (was charged 743)');
/* Swiss public consultation: 85,000 / 12 x 1.0 x 0.02 = 142 (was 2.5, the old 1 per cent of the checkup price). */
assert.equal(publicConsultationFeeLocal('che', 2026), 142, 'che public fee is the mid wage times 0.02');
assert.equal(publicConsultationFeeLocal('usa', 2026), 240, 'usa public = 320 x 0.75');
assert.equal(publicConsultationFeeLocal('sau', 2026), 68, 'sau public = 450 x 0.15, era-rounded');
/* Turkey era shape crosses the lira redenomination in old lira */
assert.equal(consultationFeeLocal('tur', 1960), 43, 'tur 1960 in old lira');
assert.equal(consultationFeeLocal('tur', 2000), 11175775, 'tur 2000 in old lira, not a line to 2026 new lira');
assert.equal(consultationFeeLocal('tur', 2026), 1500);
/* what the player is charged follows the filled table */
const charged = (country, sector) => {
  const S = createNewLifeState({ country, seed: 9 }); ensureExtendedState(S);
  S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 1e6;
  const before = S.money.cash; visitHospitalCheckup(S, sector); return before - S.money.cash;
};
/* the charge follows the wage-method fee: 248, not the old 250 and not the 413 it charged before the fix */
assert.equal(charged('che', 'private'), 248, 'che private charged the modelled wage-method fee, not 413');
assert.equal(charged('usa', 'private'), 320, 'usa private charged the modelled fee, not 528');
assert.equal(charged('sau', 'private'), 450, 'sau private charged the modelled fee, not 743');
assert.equal(charged('egy', 'private'), 500, 'Egypt charge unchanged');

/* 2. Districts: a row per own city for the 17, yield = 2026 residential
   yield read from RESIDENTIAL_YIELD_ANCHORS, kind/basis modelled. */
assert.deepEqual(Object.keys(DISTRICTS).sort(), IDS.map(id => id + '_2026').sort(), 'district sheets for all 18');
assert.equal(DISTRICTS.egy_2026.new_cairo.yield.pct, 9.1, 'Egypt district rows untouched');
assert.equal(districtFor('egy', 2026, 'Downtown Cairo'), null, 'unassigned Egypt district still null');
for (const id of IDS.filter(x => x !== 'egy')) {
  const anchor2026 = RESIDENTIAL_YIELD_ANCHORS[id].find(r => r.year === 2026);
  assert.ok(anchor2026, `${id} has a 2026 residential yield anchor`);
  assert.deepEqual(Object.keys(DISTRICTS[id + '_2026']).sort(),
    COUNTRIES[id].cities.map(cityId).sort(), `${id} rows keyed by its own city slugs`);
  for (const city of COUNTRIES[id].cities) {
    const row = districtFor(id, 2026, city);
    assert.ok(row, `${id} ${city} district row exists (was null)`);
    assert.equal(row.yield.pct, anchor2026.pct, `${id} ${city} yield is the 2026 residential yield`);
    assert.equal(row.yield.kind, 'estimate', `${id} ${city} yield kind modelled`);
    assert.equal(row.yield.basis, 'modelled', `${id} ${city} yield basis modelled`);
    assert.match(row.yield.source, /RESIDENTIAL_YIELD_ANCHORS/, `${id} ${city} source names the derivation`);
    assert.equal(yieldFor(id, 2026, city).pct, anchor2026.pct, `${id} ${city} yieldFor`);
  }
}
assert.equal(yieldFor('gbr', 2026, 'London').pct, 5.8, 'gbr London yield after (was null)');
assert.equal(yieldFor('jpn', 2026, 'Tokyo').pct, 2.66, 'jpn Tokyo yield after (was null)');

/* 3. Shop rent per m2: 15 modelled rows, 3 sourced rows exact. */
assert.deepEqual(Object.keys(SHOP_RENT_PER_M2_V782).sort(), [...IDS].sort(), 'shop rent rows for all 18');
assert.equal(SHOP_RENT_PER_M2_V782.egy.monthlyLocal, 1600, 'egy sourced row untouched');
assert.equal(SHOP_RENT_PER_M2_V782.gbr.monthlyLocal, 24.94, 'gbr sourced row untouched');
assert.equal(SHOP_RENT_PER_M2_V782.usa.monthlyLocal, 253.8, 'usa sourced row untouched');
for (const id of IDS.filter(x => !['egy', 'gbr', 'usa'].includes(x))) {
  const row = SHOP_RENT_PER_M2_V782[id];
  assert.equal(row.kind, 'estimate', `${id} shop rent labelled modelled`);
  assert.match(row.basis, /^estimate:/, `${id} shop rent basis states the derivation`);
  const sheet = COMMERCIAL_MARKET[id + '_2026'] || {};
  const commercial = Object.values(sheet).find(u => u && u.shop && u.shop.rentPerSqm > 0);
  if (commercial) assert.equal(row.monthlyLocal, commercial.shop.rentPerSqm, `${id} takes its COMMERCIAL_MARKET shop rent`);
  else assert.equal(row.monthlyLocal, COUNTRIES[id].monthlyBasket2026.rentStandard / 50, `${id} is rentStandard/50`);
}
assert.equal(SHOP_RENT_PER_M2_V782.fra.monthlyLocal, 43.62, 'fra Paris shop rent');
assert.equal(SHOP_RENT_PER_M2_V782.deu.monthlyLocal, 25, 'deu Berlin shop rent');
assert.equal(SHOP_RENT_PER_M2_V782.swe.monthlyLocal, 248.5, 'swe Stockholm shop rent');
assert.equal(SHOP_RENT_PER_M2_V782.jpn.monthlyLocal, 7783, 'jpn Tokyo shop rent');
/* implied ceiling before null, after rent / 0.12 */
assert.ok(Math.abs(shopCeilingPerM2MonthV782('che') - 44 / 0.12) < 1e-9, 'che ceiling after (was null)');
assert.equal(shopCeilingPerM2MonthV782('sau'), 800, 'sau ceiling after (was null)');
assert.ok(Math.abs(shopCeilingPerM2MonthV782('ind') - 640 / 0.12) < 1e-9, 'ind ceiling after (was null)');

/* 4. Turnover per head: 13 generated, existing five exact, no USA base for
   a known country, unknown strict throws. */
assert.deepEqual(Object.keys(TURNOVER_PER_FTE_HEAD_2026).sort(), [...IDS].sort(), 'turnover rows for all 18');
assert.deepEqual(
  Object.fromEntries(['gbr', 'usa', 'egy', 'tur', 'jpn'].map(id => [id, TURNOVER_PER_FTE_HEAD_2026[id]])),
  { gbr: 51211, usa: 91325, egy: 267421, tur: 802265, jpn: 6462646 }, 'existing five rows exact');
const turnoverRule = (id) => Math.round(convertCurrency(51211, 'gbr', id, 2026)
  * ((COUNTRIES[id].annualSalaryTiers2026.mid / usdRate(id, 2026))
    / (COUNTRIES.gbr.annualSalaryTiers2026.mid / usdRate('gbr', 2026))));
for (const id of ['usa', 'egy', 'tur', 'jpn']) {
  assert.ok(Math.abs(turnoverRule(id) / TURNOVER_PER_FTE_HEAD_2026[id] - 1) < 0.001,
    `rule reproduces existing modelled ${id} within 0.1%: ${turnoverRule(id)} vs ${TURNOVER_PER_FTE_HEAD_2026[id]}`);
}
for (const id of IDS.filter(x => !['gbr', 'usa', 'egy', 'tur', 'jpn'].includes(x))) {
  assert.equal(TURNOVER_PER_FTE_HEAD_2026[id], turnoverRule(id), `${id} generated by the stated rule`);
  assert.equal(TURNOVER_PER_FTE_HEAD_BASIS_2026[id].kind, 'estimate', `${id} turnover labelled modelled`);
  assert.equal(turnoverPerHeadYear(id, 2026), TURNOVER_PER_FTE_HEAD_2026[id], `${id} reads its own row, not the USA base`);
}
assert.equal(TURNOVER_PER_FTE_HEAD_BASIS_2026.gbr.kind, 'sourced', 'gbr turnover stays sourced');
/* before/after 2026: was the USA number 91,325 read as local money */
assert.equal(turnoverPerHeadYear('sau', 2026), 200391, 'sau after (was 91325)');
assert.equal(turnoverPerHeadYear('che', 2026), 94629, 'che after (was 91325)');
assert.equal(turnoverPerHeadYear('ind', 2026), 1224611, 'ind after (was 91325)');
assert.equal(turnoverPerHeadYear('bra', 2026), 80156, 'bra after (was 91325)');
assert.throws(() => turnoverPerHeadYear('xxx', 2026), /unknown country/, 'unknown code strict-throws');

/* 5. Shop basket: 12 modelled from own food basket, six stated exact,
   unknown is a named gap, never the USA 30. */
assert.deepEqual(Object.keys(SHOP_BASKET_V780).sort(), [...IDS].sort(), 'basket rows for all 18');
assert.deepEqual(
  Object.fromEntries(['usa', 'deu', 'gbr', 'ind', 'jpn', 'egy'].map(id => [id, SHOP_BASKET_V780[id]])),
  { usa: 30, deu: 30, gbr: 25, ind: 800, jpn: 3000, egy: 400 }, 'six stated baskets exact');
for (const id of IDS.filter(x => !['usa', 'deu', 'gbr', 'ind', 'jpn', 'egy'].includes(x))) {
  assert.equal(SHOP_BASKET_V780[id], Math.round(COUNTRIES[id].monthlyBasket2026.foodAdult / 14), `${id} basket is foodAdult/14`);
  assert.equal(SHOP_BASKET_BASIS_V780[id].kind, 'estimate', `${id} basket labelled modelled`);
}
/* the rule roughly reproduces the stated six (Egypt the outlier) */
for (const id of ['usa', 'deu', 'gbr', 'ind', 'jpn']) {
  const ratio = (COUNTRIES[id].monthlyBasket2026.foodAdult / 14) / SHOP_BASKET_V780[id];
  assert.ok(ratio > 0.8 && ratio < 1.3, `${id} rule/stated ratio ${ratio.toFixed(2)} is rough, not exact`);
}
assert.equal(shopPayrollV780('retail_shop', 'sau', 100000).basket, 136, 'sau basket after (was USA 30)');
assert.equal(shopPayrollV780('retail_shop', 'tur', 100000).basket, 857, 'tur basket after (was USA 30)');
assert.equal(shopPayrollV780('retail_shop', 'swe', 100000).basket, 250, 'swe basket after (was USA 30)');
assert.throws(() => shopPayrollV780('retail_shop', 'xxx', 100000), /no shop basket for unknown country/, 'unknown basket is a named gap');

console.log('country gaps A: consultation 17+17, districts 17, shop rent 15, turnover 13, basket 12 filled modelled; Egypt and existing rows exact');
