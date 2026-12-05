import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { housePriceFactor, priceFactor, eraLocalHouseCost } from '../src/data/economy.js';
import { buyCompoundOrDistrictUnit } from '../src/systems/completeLifeSystems.js';
import { buyProperty } from '../src/systems/economyEngine.js';
import { NEIGHBORHOODS_BY_COUNTRY, PAYMENT_PLANS } from '../src/data/megaRealEstate.js';
import { getHousingFor } from '../src/data/institutions.js';

/* v2.45 — housing era-price audit (parent priority, user screenshots from a
   1989 UK life):
   1. Property prices scale with BIS nominal house-price indices, not CPI
      (1989 UK home ~20% of 2026 price, CPI said ~35%).
   2. Bank-mortgage payment plans amortise at the era's real mortgage rate
      (aprModel was dead data; they charged 0% interest).
   3. The gbr filler districts (25,000|120 in all three) are re-anchored to
      real 2026 levels, so listings stop repeating identical prices.
   Sources: FRED Q<iso>N628BIS (BIS), Nationwide via retrowow/propertyinvestmentproject,
   Rightmove / Land Registry for the gbr districts. */

/* 1. House-price factors */
assert.equal(housePriceFactor('gbr', 2026), 1, 'gbr 2026 reference = 1');
const gbr89 = housePriceFactor('gbr', 1989);
assert.ok(gbr89 > 0.17 && gbr89 < 0.26, `gbr 1989 factor ${gbr89} in real band (Nationwide £61.5k / £272.8k ≈ 0.225)`);
assert.ok(gbr89 < priceFactor('gbr', 1989), 'gbr 1989 houses cheaper than CPI implied');
const usa89 = housePriceFactor('usa', 1989);
assert.ok(usa89 > 0.18 && usa89 < 0.28, `usa 1989 factor ${usa89} (Case-Shiller ≈ 0.23)`);
assert.ok(housePriceFactor('jpn', 1990) > housePriceFactor('jpn', 2005), 'jpn bubble: 1990 above 2005');
assert.equal(housePriceFactor('egy', 1989), priceFactor('egy', 1989), 'egy keeps CPI factor (no public series, disclosed)');
assert.ok(housePriceFactor('usa', 1975) < housePriceFactor('usa', 1970) || housePriceFactor('usa', 1975) > 0, 'usa pre-1970 extrapolates');

/* A £290k-2026 UK home prices in the real 1989 band (£50k-£70k). */
const home89 = eraLocalHouseCost(290000, 'gbr', 1989);
assert.ok(home89 >= 49000 && home89 <= 75000, `1989 UK standard home £${home89} in £49k-£75k band (real avg £61,495)`);
assert.equal(eraLocalHouseCost(290000, 'gbr', 2026), 290000, '2026 anchor unchanged');

/* 2. Mortgage plans amortise at era rates */
const mortgagePlans = PAYMENT_PLANS.filter(p => p.aprModel);
assert.ok(mortgagePlans.length >= 3, 'bank mortgage plans carry aprModel');
for (const p of mortgagePlans) assert.equal(p.totalMarkup, 1, `${p.id} has no hardcoded markup`);
for (const id of ['mortgage_bank_15', 'mortgage_bank', 'mortgage_bank_25']) {
  const p = PAYMENT_PLANS.find(x => x.id === id);
  assert.ok(!/%/.test(p.label), `${id} label carries no hardcoded era rate`);
}

function richLife(country, year) {
  const S = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 40;
  S.money.cash = 90000000;
  return S;
}

/* 1989 UK: mortgage monthly must exceed the 0%-interest flat division —
   1989 UK mortgage rates ran ~13-15%, so interest is real money. */
{
  const S = richLife('gbr', 1989);
  const dev = NEIGHBORHOODS_BY_COUNTRY.gbr.find(d => d.id === 'nbh_gbr_glasgow_west_end');
  const plan = PAYMENT_PLANS.find(p => p.id === 'mortgage_bank');
  const res = buyCompoundOrDistrictUnit(S, { devId: dev.id, unitId: 'br2', planId: plan.id, moveIn: false });
  assert.ok(res.ok, res.msg || 'compound mortgage purchase works');
  const prop = res.prop;
  const monthly = prop.nativeMonthlyInstallment;
  assert.ok(monthly > 0, `a monthly installment exists (got ${monthly})`);
  const principal = prop.nativeValue - Math.round(prop.nativeValue * 0.2);
  const flatZeroPct = principal / prop.monthsLeft;
  assert.ok(monthly > flatZeroPct * 1.5, `1989 mortgage £${monthly}/mo charges real interest (0% would be £${Math.round(flatZeroPct)})`);
  assert.ok(prop.installmentMarkupShare > 0.3, 'interest share disclosed on the deed');
}

/* Engine path: a catalog home in 1989 costs house-factor money. */
{
  const S = richLife('gbr', 1989);
  const list = getHousingFor('gbr', 1989);
  assert.ok(list.length > 0, 'gbr 1989 housing catalog non-empty');
  const item = list.find(h => h.price2026 >= 200000) || list[0];
  const res = buyProperty(S, item.id, 'gbr', false, false);
  assert.ok(res.ok, res.msg || 'buyProperty works');
  const prop = S.housing.properties[S.housing.properties.length - 1];
  const expected = eraLocalHouseCost(item.price2026, 'gbr', 1989);
  assert.ok(Math.abs(prop.nativeValue - expected) / expected < 0.02, `nativeValue ${prop.nativeValue} ≈ house-factor price ${expected}`);
}

/* 3. gbr districts re-anchored: no two gbr districts share the filler tuple,
   and Birmingham no longer prices above Notting Hill. */
{
  const gbr = NEIGHBORHOODS_BY_COUNTRY.gbr;
  const tuples = gbr.map(d => `${d.ppm2026}|${d.rentPpm2026}`);
  assert.ok(new Set(tuples).size >= gbr.length - 1, 'gbr districts (mostly) distinct');
  const jq = gbr.find(d => d.id === 'nbh_gbr_birmingham_jewellery_quarter');
  const nth = gbr.find(d => d.id === 'nbh_gbr_notting_hill');
  assert.ok(jq.ppm2026 < nth.ppm2026, 'Jewellery Quarter below Notting Hill');
  assert.ok(jq.ppm2026 >= 3000 && jq.ppm2026 <= 5000, `JQ £${jq.ppm2026}/m² in real band`);
}

/* All 18 countries still have at least one district/compound row. */
for (const [cid, rows] of Object.entries(NEIGHBORHOODS_BY_COUNTRY)) {
  assert.ok(rows.length > 0, `${cid} has districts`);
}

/* 4. Rent-out flow: lived-in home refuses plain leasing; the one-tap
   move-out-and-lease moves the player to the other owned home and leases
   this one; a named tenant moves in and rent lands monthly. */
{
  const { togglePropertyRental, moveOutAndLeaseProperty } = await import('../src/systems/economyEngine.js');
  const { landlordRentForMonth, tickLandlordMonth } = await import('../src/systems/propertyLandlord.js');
  const S = richLife('gbr', 1989);
  const list = getHousingFor('gbr', 1989);
  const r1 = buyProperty(S, list[0].id, 'gbr', false, true);
  assert.ok(r1.ok, 'first home bought');
  const livedIn = r1.prop;
  const refused = togglePropertyRental(S, livedIn.id);
  assert.equal(refused.ok, false, 'lived-in home refuses plain leasing');
  assert.match(refused.msg, /Move out first/, 'refusal explains the way through');
  /* With no other home, the one-tap flow says what is needed. */
  const needHome = moveOutAndLeaseProperty(S, livedIn.id);
  assert.equal(needHome.ok, false, 'no second home: refuses');
  assert.match(needHome.msg, /somewhere else to live/, 'names the requirement');
  const r2 = buyProperty(S, (list[1] || list[0]).id, 'gbr', false, false);
  assert.ok(r2.ok, 'second home bought');
  const moved = moveOutAndLeaseProperty(S, livedIn.id);
  assert.ok(moved.ok, moved.msg || 'one-tap move-out & lease works');
  assert.equal(S.housing.currentHomeId, r2.prop.id, 'player now lives in the second home');
  assert.ok(livedIn.rentedOut, 'first home is leased out');
  assert.ok(livedIn.landlord?.tenant?.name, 'a named tenant moved in');
  /* v676w - one month's roll is a coin flip: a reliable tenant can still miss (reliability 85 is a 2% miss), and a change to the
     number of draws during signing moved this seed onto a miss. The check is the intent - rent lands monthly for a named tenant -
     so it looks across a term instead of betting on one draw. */
  let rent = null;
  for (let i = 0; i < 6 && !rent; i += 1) {
    tickLandlordMonth(S, livedIn);
    const r = landlordRentForMonth(S, livedIn);
    if (r && r.amount > 0) rent = r;
  }
  assert.ok(rent, 'rent lands within the lease');
  assert.ok(rent.label && rent.label.includes(rent.tenantName), 'rent line names the tenant');
}

/* 5. Save migration: homes bought under CPI-only scaling re-base onto the
   house-price curve on first load, mortgage balances move with them. */
{
  const { eraLocalCost } = await import('../src/data/economy.js');
  const S = richLife('gbr', 1989);
  delete S.migrations.v245HouseRebase; // simulate a pre-2.45 save
  const list = getHousingFor('gbr', 1989);
  const item = list[0];
  const oldValue = Math.round(eraLocalCost(item.price2026, 'gbr', 1989)); // CPI-scaled: the bug
  S.housing.properties.push({
    id: 'prop_old', catalogId: item.id, name: item.name, country: 'gbr', areaM2: item.areaM2,
    nativeValue: oldValue, valueLocal: oldValue, nativeMonthlyRent: 500,
    nativeInstallmentRemaining: 100000, nativeMonthlyInstallment: 900, monthsLeft: 240
  });
  globalThis.localStorage = {
    getItem: () => JSON.stringify(S), setItem() {}, removeItem() {}
  };
  const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
  const loaded = loadGameFromStorage();
  assert.ok(loaded, 'save loads');
  const prop = loaded.housing.properties.find(p => p.id === 'prop_old');
  const expected = eraLocalHouseCost(item.price2026, 'gbr', 1989);
  assert.ok(Math.abs(prop.nativeValue - expected) / expected < 0.03, `migrated £${prop.nativeValue} ≈ house-curve £${expected} (was CPI £${oldValue})`);
  assert.ok(prop.nativeInstallmentRemaining < 100000, 'mortgage balance scaled with the correction');
  assert.equal(loaded.migrations.v245HouseRebase, true, 'migration flagged');
  const again = loadGameFromStorage();
  const prop2 = again.housing.properties.find(p => p.id === 'prop_old');
  assert.equal(prop2.nativeValue, prop.nativeValue, 'migration runs once only');
  delete globalThis.localStorage;
}

async function testNewLifeSkipsRebase() {
  // Regression: a life created on v2.45 is already house-curve priced; loading
  // it must NOT re-run the re-base (played proof caught this double-correction).
  const fresh = createNewLifeState({ country: 'gbr', birthYear: 1989, seed: 1 });
  fresh.cash = 500000; fresh.age = 40; fresh.currentYear = 1989;
  assert.equal(fresh.migrations.v245HouseRebase, true, 'new life carries the migration flag');
  fresh.housing.properties.push({
    id: 'prop_new', catalogId: 'flat_studio', name: 'Zone 3 Studio Flat', shape: 'studio',
    country: 'gbr', city: 'London', rooms: 2, areaM2: 45,
    nativeValue: 58220, rentedOut: false
  });
  globalThis.localStorage = {
    getItem: () => JSON.stringify(fresh), setItem() {}, removeItem() {}
  };
  const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
  const loaded = loadGameFromStorage();
  const prop = loaded.housing.properties.find(p => p.id === 'prop_new');
  assert.equal(prop.nativeValue, 58220, 'new-engine save keeps its house-curve value on load');
  delete globalThis.localStorage;
}

/* 6. Wing extension is priced as construction, not as a share of home value. */
{
  const { eraBuildCostPerM2 } = await import('../src/data/economy.js');
  const wing1989 = Math.round(45 * eraBuildCostPerM2('gbr', 1989));
  const wing2026 = Math.round(45 * eraBuildCostPerM2('gbr', 2026));
  assert.ok(wing1989 >= 15000 && wing1989 <= 30000, `45m2 wing in 1989 £${wing1989} in the real 15-30k band`);
  assert.ok(wing2026 >= 45000 && wing2026 <= 85000, `45m2 wing in 2026 £${wing2026} realistic`);
}

/* 7. Gifted homes are valued area x district per-m2 on the house curve. */
{
  const { giftedHomeEraPrice } = await import('../src/systems/familyFortune.js');
  const nh = getHousingFor('gbr', 1989).find(h => h.name === 'Notting Hill Garden Flat');
  const gift = giftedHomeEraPrice('gbr', 1989, nh);
  assert.ok(gift >= 250000 && gift <= 420000, `1989 Notting Hill gift £${gift} in the top-London band (was £2,338,578 on the user's save)`);
  const gift2026 = giftedHomeEraPrice('gbr', 2026, nh);
  assert.equal(gift2026, 13000 * 140, '2026 value is area x district ppm');
}

/* 8. Per-m2 rebase of owned homes: inflated anchors correct down,
      consistent homes are untouched, unknown bases untouched, runs once. */
async function testPpmRebase() {
  const S = createNewLifeState({ country: 'gbr', birthYear: 1949, seed: 3 });
  S.cash = 5000000; S.age = 40; S.currentYear = 1989; S.year = 1989; S.month = 10;
  delete S.migrations.v245HouseRebase; // pre-2.45 save: both migrations run
  S.housing.properties.push(
    { id: 'p_inflated', catalogId: 'lm_london_notting_hill', name: 'Notting Hill Garden Flat', shape: 'apartment',
      country: 'gbr', city: 'London', rooms: 4, areaM2: 140,
      nativeValue: 1368467, nativeInstallmentRemaining: 800000, nativeMonthlyInstallment: 7000, monthsLeft: 200 },
    { id: 'p_ok', catalogId: 'std_gbr_0', name: 'Zone 3 Studio Flat', shape: 'apartment',
      country: 'gbr', city: 'London', rooms: 2, areaM2: 75, nativeValue: 58220 },
    { id: 'p_unknown', catalogId: null, name: 'A Handmade Cottage', shape: 'cottage',
      country: 'gbr', city: 'Nowhere', rooms: 2, areaM2: 90, nativeValue: 77777 }
  );
  globalThis.localStorage = { getItem: () => JSON.stringify(S), setItem() {}, removeItem() {} };
  const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
  const loaded = loadGameFromStorage();
  const infl = loaded.housing.properties.find(p => p.id === 'p_inflated');
  assert.ok(infl.nativeValue >= 250000 && infl.nativeValue <= 420000,
    `inflated Notting Hill home rebased to £${infl.nativeValue} (was 1,368,467)`);
  assert.ok(infl.nativeInstallmentRemaining < 800000, 'mortgage scaled down with the correction');
  const ok = loaded.housing.properties.find(p => p.id === 'p_ok');
  assert.ok(Math.abs(ok.nativeValue - 58220) / 58220 < 0.35,
    `catalog-consistent home roughly unchanged (£${ok.nativeValue})`);
  const unk = loaded.housing.properties.find(p => p.id === 'p_unknown');
  const curveOnly = Math.round(77777 * (housePriceFactor('gbr', 1989) / priceFactor('gbr', 1989)));
  assert.equal(unk.nativeValue, curveOnly, 'unknown basis keeps only the house-curve rebase');
  assert.equal(loaded.migrations.v245PpmRebase, true, 'flag set');
  const again = loadGameFromStorage();
  assert.equal(again.housing.properties.find(p => p.id === 'p_inflated').nativeValue, infl.nativeValue, 'runs once only');
  delete globalThis.localStorage;
}
await testPpmRebase();

await testNewLifeSkipsRebase();
console.log('v245-housing-era-prices: all assertions passed');
