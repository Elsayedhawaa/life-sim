/* v758 - A SHOP'S WAGES FOLLOW THE VOLUME IT SERVES, AND THREE PER CENT OF THE GOODS GOES TO HANDLING.

   The fault this closes: a 250 square metre shop and a 750 square metre shop selling three times as much were charged the same
   payroll, because three people is three people. Profit grew with the floor and the costs did not, which is what the play-tester
   found when a shop paid itself back in four months and asked the player nothing.

   Every row in shopLabour.js is asserted here on its own arithmetic, so a row cannot be edited into a number that no longer
   follows from the figures its basis names. The two countries with no row are asserted to keep the month they had: a gap is
   labelled, never filled with another country's productivity. */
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
const { SALES_PER_LABOUR_HOUR, shopLabourRowFor, shopLabourHoursFor, HOURS_PER_FULL_TIME_YEAR } = await import('../src/data/shopLabour.js');
const { priceFactor } = await import('../src/data/economy.js');

function shopAt(country, size, niche = 0) {
  const s = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', niche);
  const units = listCommercialPremises(s, s.city, country, country, { typeId: b.typeId, country, enterprise: { niche } }, null)
    .filter(u => u.kind === 'rented' && u.family === 'household_shop');
  const u = units.find(x => x.sizeKey === size);
  if (u) rentBusinessPremises(s, b, u.unitId, { confirmedMove: true });
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  return { s, b, pl: b.lastPL };
}

test('every labour rate follows from the figures its basis names', () => {
  const usa = SALES_PER_LABOUR_HOUR.usa;
  assert.equal(Math.round(usa.rate * 100) / 100, Math.round(653943e6 / 15501300 / (HOURS_PER_FULL_TIME_YEAR / 12) * 100) / 100,
    'the American rate is Census retail sales over BLS retail employment over a 2,080-hour year');
  const gbr = SALES_PER_LABOUR_HOUR.gbr;
  assert.equal(Math.round(gbr.rate * 100) / 100, Math.round(1771.0e6 / 12000 / HOURS_PER_FULL_TIME_YEAR * 100) / 100,
    'the British rate is Dunelm\'s FY25 revenue over its 12,000 colleagues over a 2,080-hour year');
  assert.equal(gbr.kind, 'estimated', 'and it says it is an estimate, not sourced: one retailer, at the conservative end');
  const deu = SALES_PER_LABOUR_HOUR.deu;
  assert.equal(Math.round(deu.rate * 100) / 100, Math.round((165000 / priceFactor('deu', 2019)) / HOURS_PER_FULL_TIME_YEAR * 100) / 100,
    'the German rate is 165,000 euros of 2019 money lifted to 2026 and divided by a 2,080-hour year');
  for (const [country, row] of Object.entries(SALES_PER_LABOUR_HOUR)) {
    assert.ok(row.rate > 0, `${country} carries a rate`);
    assert.match(row.source, /^https:\/\//, `${country} names where its figures came from`);
    assert.match(row.basis, /\d/, `${country} states its arithmetic in words`);
    assert.match(row.date, /\d{4}/, `${country} carries the year of its figures`);
    assert.ok(['sourced', 'estimated'].includes(row.kind), `${country} says whether it is sourced or an estimate`);
  }
});

test('hours follow the takings and nothing else', () => {
  assert.equal(shopLabourHoursFor(0, 'usa'), null, 'a shop that took nothing takes no hours');
  assert.equal(shopLabourHoursFor(1000, 'fra'), null, 'a country with no row takes no hours from this file');
  assert.equal(Math.round(shopLabourHoursFor(243400, 'usa')), 1000, 'a thousand hours of takings at the American rate');
});

test('a bigger American floor pays more wages, and the wage bill follows the volume', () => {
  const small = shopAt('usa', 'small').pl;
  const large = shopAt('usa', 'large').pl;
  assert.ok(large.units > small.units * 2.5, 'the larger floor serves more than two and a half times the items');
  assert.ok(large.wages > small.wages * 1.4, `the larger floor pays more wages: ${Math.round(small.wages)} against ${Math.round(large.wages)}`);
  assert.ok(large.labourToVolume > 0, 'the larger floor pays for shifts its payroll does not cover');
  assert.ok(Math.abs(large.volumeLabourHours - large.revenue / SALES_PER_LABOUR_HOUR.usa.rate) < 1, 'its hours are its takings over the rate');
});

test('three per cent of the goods bought goes to handling, shrink and delivery', () => {
  const pl = shopAt('usa', 'small').pl;
  assert.ok(pl.inventoryCost > 0, 'the shop bought goods');
  assert.equal(pl.volumeHandling, Math.round(0.03 * pl.inventoryCost), 'the handling line is three per cent of the goods');
  assert.ok(pl.costs > pl.wages + pl.rent + pl.overheadsTotal, 'and it is charged, not merely printed');
});

test('a country with no rate keeps the month it had, and says so', () => {
  assert.equal(shopLabourRowFor('egy'), null, 'Egypt has no labour rate');
  assert.equal(shopLabourRowFor('fra'), null, 'France has no labour rate either');
  const pl = shopAt('egy', 'small').pl;
  assert.equal(pl.volumeLabour, 0, 'no volume labour is invented for Egypt');
  assert.equal(pl.volumeHandling, 0, 'and no handling line either');
  assert.equal(pl.labourToVolume, 0, 'the Egyptian shop pays the payroll it hired');
});

test('a brief that is not on the household catalogue is not charged the household volume', () => {
  const { b, pl } = shopAt('usa', 'small', 1);
  assert.ok(!b.enterprise.shopVolumeCostsV758, 'the gifts brief carries no volume-cost flag');
  assert.equal(pl.volumeLabour, 0, 'and no volume labour');
  assert.equal(pl.volumeHandling, 0, 'and no handling line');
});
