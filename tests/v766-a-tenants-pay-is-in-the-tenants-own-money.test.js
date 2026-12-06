/* v766 (parent ruling, 6 Dec 2026) - A PERSON'S INCOME IS IN THE PERSON'S OWN COUNTRY'S MONEY. tenancyOverLine read the tenant's
   pay as the HOME's country's money and converted it into his; that is the same figure only while the tenant lives in the country
   the home stands in. A tenant living in one country and renting a home in another was measured against the wrong rate, so the
   40% line, the rent they can carry and the sentence that prints both were wrong by the exchange rate.
   Cases: a tenant abroad is read at their own country's rate; a tenant at home is unchanged; and the carry rent is 40% of their
   own money, signed into the home's money at the lease. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tenancyOverLine, tenantPayCountry, carryRentNative } from '../src/systems/propertyLandlord.js';
import { convertCurrency } from '../src/data/economy.js';

const open = (propCountry) => {
  const S = createNewLifeState({ country: 'egy', seed: 51 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8;
  const prop = { id: 'p1', name: 'Flat', country: propCountry, nativeMonthlyRent: 2000, valueInPlayerMoney: 500000,
    landlord: { tenant: null, lease: { termMonths: 12, monthsLeft: 3, count: 0, renewalOffered: false, rentNative: 2000 } } };
  S.housing.properties = [prop];
  S.housing.currentHomeId = 'p1';
  return { S, prop };
};
const tenant = (S, id, name, residenceCountry, income) => {
  S.people[id] = { id, fullName: name, name, age: 34, residenceCountry, country: residenceCountry, career: { title: 'Driver', employer: 'X', monthlyIncomeNative: income, savingsLocal: 0 } };
  return { personId: id, name };
};

/* case 1: a tenant living in another country is read at THEIR country's rate */
{
  const { S, prop } = open('gbr');
  const t = tenant(S, 'ten_abroad', 'Aya Abroad', 'egy', 3000);
  prop.landlord.tenant = t;
  assert.equal(tenantPayCountry(S, prop, t), 'egy', 'the person\'s own country owns the figure');
  const line = tenancyOverLine(S, prop, t);
  assert.equal(line.payLocal, 3000, 'an Egyptian tenant on 3,000 EGP is 3,000 EGP, not 3,000 read as pounds');
  assert.equal(line.maxRentLocal, Math.round(3000 * 0.4), 'the rent they can carry is 40% of their own money, in his');
}

/* case 2: a tenant at home is unchanged, which is why this was never caught */
{
  const { S, prop } = open('gbr');
  const t = tenant(S, 'ten_home', 'Luke Local', 'gbr', 1461);
  prop.landlord.tenant = t;
  const line = tenancyOverLine(S, prop, t);
  assert.equal(line.payLocal, Math.round(convertCurrency(1461, 'gbr', 'egy', S.year)), 'a London tenant on 1,461 GBP is still converted from pounds');
  assert.equal(line.maxRentLocal, Math.round(convertCurrency(carryRentNative(S, prop, t), 'gbr', 'egy', S.year)), 'and so is the rent they can carry');
}

/* case 3: the carry rent is 40% of the tenant's own money, and the lease signs it in the HOME's money */
{
  const { S, prop } = open('gbr');
  const t = tenant(S, 'ten_abroad2', 'Aya Abroad', 'egy', 3000);
  prop.landlord.tenant = t;
  const carry = carryRentNative(S, prop, t);
  assert.equal(carry, Math.round(3000 * 0.4), 'the carry rent is 40% of their pay in their own money');
  const signed = Math.round(convertCurrency(carry, 'egy', 'gbr', S.year));
  assert.notEqual(signed, carry, 'and the lease signs it in pounds, not pound for pound');
  assert.ok(Math.abs(signed - carry / 5.2876) < 2, 'at the save\'s own rate: ' + signed);
}

console.log('v766 a tenant\'s pay is in the tenant\'s own money: ok');
