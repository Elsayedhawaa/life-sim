import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{commercialRentPerSqm,listCommercialPremises}from'../src/systems/businessPremises.js';
/* v739 - FRANCE AND JAPAN GET THEIR OFFICE ROWS FROM AVERAGES, NOT FROM PRIMES.
   France had a Paris shop row and no office row at all, so every French practice read a converted US baseline. Japan had a Tokyo
   shop row and no office row. Both rows come from the publisher's own average - ImmoStat's average facial rent and Miki Shoji's
   average asking rent - because a prime headline prices a building the game never opens. This fails on the tree before the change
   because both uses answered null and fell to the baseline. */
const cases = [
  ['fra', 'Paris', 'office', /ImmoStat/, 'France office'],
  ['jpn', 'Tokyo', 'office', /Miki Shoji/, 'Japan office']
];
for (const [country, city, use, publisher, label] of cases) {
  const S = createNewLifeState({ country, seed: 5 }); ensureExtendedState(S); S.year = 2026;
  const rate = commercialRentPerSqm(S, city, country, use);
  assert.ok(rate, label + ': the use has a sourced rate rather than falling to a baseline');
  assert.ok(rate.perSqm > 0, label + ': and the rate is a real figure');
  assert.ok(publisher.test(String(rate.source || '')), label + ': and it names its publisher: ' + rate.source);
  const unit = listCommercialPremises(S, city, country, country, { typeId: 'enterprise_clinic' })[0];
  assert.equal(unit.rentSourced, true, label + ': the unit it prices is marked as sourced');
  assert.ok(!/BASELINE ESTIMATE/.test(unit.rentBasis), label + ': and carries no baseline label');
}
console.log('ok v739 fra and jpn office rows');
