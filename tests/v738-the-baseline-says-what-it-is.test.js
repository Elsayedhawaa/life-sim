import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{listCommercialPremises}from'../src/systems/businessPremises.js';
/* v738 - THE BASELINE SPEAKS, RATHER THAN THE DOOR CLOSING.
   Fourteen countries have no sourced rent for some use. Parent ruling, 6 Dec 2026: the fault was never that a baseline exists,
   it was that it was silent. A player in such a country keeps a playable number that names its country, its use and what would
   replace it. This fails on the tree before the change because nothing marked the row as unsourced and the basis named neither
   the country nor the fix. */
const biz = { typeId: 'enterprise_food' };
for (const [country, city] of [['can', 'Toronto'], ['aus', 'Sydney'], ['gbr', 'London'], ['egy', 'Cairo']]) {
  const S = createNewLifeState({ country, seed: 5 }); ensureExtendedState(S); S.year = 2026;
  const unit = listCommercialPremises(S, city, country, country, biz)[0];
  assert.ok(unit, country + ': a shop is offered');
  assert.ok(unit.monthlyRentLocal > 0, country + ': and it carries a playable rent');
  assert.equal(typeof unit.rentSourced, 'boolean', country + ': the row says whether its rent is sourced');
  if (unit.rentSourced) {
    assert.ok(!/BASELINE ESTIMATE/.test(unit.rentBasis), country + ': a sourced row does not wear a baseline label');
  } else {
    assert.ok(/BASELINE ESTIMATE/.test(unit.rentBasis), country + ': an unsourced row says it is a baseline');
    assert.ok(unit.rentBasis.includes(country) || /Canada|Australia|United Kingdom|Egypt/.test(unit.rentBasis), country + ': and names the country that has no figure, in words a player reads: ' + unit.rentBasis.slice(0, 90));
    assert.ok(/what would replace it/.test(unit.rentBasis), country + ': and what would replace it');
  }
}
console.log('ok v738 the baseline says what it is');
