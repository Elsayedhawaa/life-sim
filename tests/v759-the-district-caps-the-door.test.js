/* v759 - THE DISTRICT CAPS THE DOOR.

   A 250 square metre shop could take 2,605,448 Egyptian pounds a month standing in a shiyakha of 10,563 people - 189 per cent of
   everything those households spend on household goods. The ceiling is the district's households times their spend times the share
   a shop can win, and this file asserts the arithmetic, the district being recorded at the lease, and the case that matters: the
   Downtown Cairo shop trades at a loss, which is the first time in this game that where a shop stands has cost someone money. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const { hireBusinessEmployee } = await import('../src/systems/businessStaff.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { rentBusinessPremises, listCommercialPremises } = await import('../src/systems/businessPremises.js');
const { DISTRICT_CENSUS, HIECS, populationFactor, POOL } = await import('../src/data/supermarketDemand.js');
const { HOUSEHOLD_GOODS_SPEND, householdGoodsSpendMonthly, districtShopCeiling } = await import('../src/data/districtCap.js');
const { priceFactor } = await import('../src/data/economy.js');

function cairoShop(district, size = 'small') {
  const s = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 0);
  const units = listCommercialPremises(s, s.city, 'egy', 'egy', { typeId: b.typeId, country: 'egy', enterprise: { niche: 0 } }, district)
    .filter(u => u.kind === 'rented' && u.family === 'household_shop');
  assert.ok(units.length > 0, `there is a household-goods shop to rent in ${district}`);
  const unit = units.find(u => u.sizeKey === size) || units[0];
  rentBusinessPremises(s, b, unit.unitId, { confirmedMove: true, district });
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  return { s, b, pl: b.lastPL };
}

test('the Egyptian spend row is the survey figure in the year played', () => {
  const row = HOUSEHOLD_GOODS_SPEND.egy;
  assert.ok(row, 'Egypt carries a household-goods spend row');
  assert.match(row.source, /^https:\/\//, 'it names where the figure came from');
  assert.match(row.basis, /2,255\.77/, 'its basis carries the survey figure');
  assert.match(row.date, /\d{4}/, 'and its year');
  const monthly = householdGoodsSpendMonthly('egy', 2026);
  const expected = (2255.77 * (priceFactor('egy', 2026) / priceFactor('egy', 2022))) / 12;
  assert.equal(Math.round(monthly * 100) / 100, Math.round(expected * 100) / 100, 'lifted from 2022 money to 2026 with the game\'s own Egyptian price factor');
  assert.equal(householdGoodsSpendMonthly('usa', 2026), null, 'a country with no row has no spend figure');
});

test('the ceiling is households times spend times the share a shop can win', () => {
  const s = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(s); s.year = 2026;
  const b = { country: 'egy', premises: { district: 'Downtown Cairo' } };
  const cap = districtShopCeiling(s, b);
  const households = Math.round(DISTRICT_CENSUS['Downtown Cairo'].pop * populationFactor(2026) / HIECS.householdSize);
  assert.equal(cap.households, households, 'the households are the census grown to the year played, over the survey\'s household size');
  assert.equal(cap.poolShare, POOL.share, 'and the share is the one the supermarket demand already carries');
  assert.equal(cap.ceiling, Math.round(households * householdGoodsSpendMonthly('egy', 2026) * POOL.share), 'the ceiling follows its own arithmetic');
  assert.equal(districtShopCeiling(s, { country: 'egy', premises: { district: 'Nowhere' } }), null, 'a district with no census has no ceiling');
  assert.equal(districtShopCeiling(s, { country: 'usa', premises: { district: 'Downtown Cairo' } }), null, 'and a country with no spend row has none either');
});

test('a shop remembers the district its rent was priced for', () => {
  const { b } = cairoShop('Downtown Cairo');
  assert.equal(b.premises.district, 'Downtown Cairo', 'the premises carries the district');
  assert.equal(b.enterprise.districtV759, 'Downtown Cairo', 'and the month read it');
});

/* THE TEST IS THE FLOOR AGAINST THE HOUSEHOLDS, NOT A DISTRICT NAME. A 250 square metre shop in Downtown Cairo is small against
   2,909 households and profits; the same shop at 750 square metres is three times the floor for the same households and loses
   money. Downtown is chosen on purpose and the choice is the argument: it is the cheapest rent row in the city, so the loss at 750
   cannot be blamed on rent. The district's pool is 610,047 a month whatever the floor, and a 750 square metre shop's costs are
   more than that. That is a decision a player can make and regret. */
test('a floor too big for its district loses money, and a small one in the same district does not', () => {
  const small = cairoShop('Downtown Cairo', 'small');
  const big = cairoShop('Downtown Cairo', 'large');
  assert.equal(big.b.premises.areaM2, 750, 'the big floor is 750 square metres');
  assert.ok(small.pl.profit > 0, `250 square metres in the same district profits: ${Math.round(small.pl.profit)}`);
  assert.ok(big.pl.profit < 0, `750 square metres loses money: ${Math.round(big.pl.profit)}`);
  assert.ok(big.b.enterprise.districtCappedV759, 'and the district is what capped it');
  assert.equal(big.b.enterprise.districtCeilingV759.ceiling, small.b.enterprise.districtCeilingV759.ceiling, 'the pool is the district\'s, not the floor\'s');
  assert.ok(Math.abs(big.pl.revenue - big.b.enterprise.districtCeilingV759.ceiling) < big.pl.price * 2, 'its takings are the ceiling, to a couple of items');
});

test('a shop in a district that can carry it is not capped', () => {
  const { b, pl } = cairoShop('Nasr City');
  assert.ok(!b.enterprise.districtCappedV759, 'Nasr City can carry a 250 square metre shop');
  assert.ok(pl.profit > 0, 'and it trades at a profit');
  assert.ok(b.enterprise.districtCeilingV759.ceiling > pl.revenue, 'because the district pool is larger than its takings');
});

test('a shop whose district is unknown keeps the month it had', () => {
  const s = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(s); s.year = 2026;
  const b = { country: 'egy', premises: {} };
  assert.equal(districtShopCeiling(s, b), null, 'no district, no ceiling');
});
