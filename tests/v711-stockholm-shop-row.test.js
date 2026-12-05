import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{launchUnitFor,listCommercialPremises}from'../src/systems/businessPremises.js';
/* v711 - STOCKHOLM READS A SOURCED ROW, AND THIS FAILS ON THE HEAD BEFORE THE ROW.
   Before: Sweden had no commercial sheet, so a Stockholm shop fell through to the USD baseline and a 45 m2 unit read
   4,860 SEK a month - 108 a square metre, which is a dollar figure wearing kronor.
   After: Kvadr's index of advertised shop premises puts the median Stockholm shop rent at 2,982 SEK a square metre a
   year over 82 listings carrying both a rent and an area (advertised rents, not signed contracts; the index is computed
   from listings whose history starts in May 2026), which is 248.50 a square metre a month, so 45 m2 reads 11,205.
   https://www.kvadr.se/hyresnivaer/butik/stockholm */
const S=createNewLifeState({country:'swe',seed:5});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=40;S.money.cash=1e9;
createBusiness(S,'cafe','T',{mode:'full_time'});
const unit=launchUnitFor(S,'cafe',null,S.city)||listCommercialPremises(S,S.city,'swe','swe',S.career.businesses.at(-1))[0];
assert.equal(S.city,'Stockholm','the Swedish fixture trades in Stockholm');
assert.equal(unit.unitId,'comm_shop','the Stockholm cafe is still a shop');
assert.equal(unit.rentPerSqm,249,'Stockholm reads Kvadr\'s 2,982 SEK a sq m a year over 12 = 248.50, rounded to the krona (was 108, the USD baseline)');
assert.equal(unit.monthlyRentLocal,11205,'a 45 m2 Stockholm shop reads 11,205 a month (was 4,860 on the old head)');
assert.notEqual(unit.monthlyRentLocal,4860,'and it is no longer the baseline\'s 4,860');
assert.equal(unit.rentCoverage,'city','Stockholm is a city row, so the unit is not labelled a national average');
console.log('ok v711 Stockholm shop row');
