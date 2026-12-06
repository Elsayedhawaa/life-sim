import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{unitPriceFor}from'../src/data/unitPrices.js';
/* v724 - A CAIRO CAFE ORDER HAS A PRICE, AND THIS FAILS ON THE HEAD BEFORE THE ROW.
   Before: the Egyptian cafe opened at 42 EGP an order, a fraction of a salary base, against a market where a specialty coffee
   alone is 95. After: the row. EatNow's price index, 27 October 2026, puts the typical order at seven Cairo and Alexandria
   specialty cafes at 110, 120, 135, 142, 150, 165 and 175 EGP; the row carries the median, 142, and names the seven.
   https://geteatnow.app/blog/a-specialty-coffee-in-cairo-now-costs-egp-95 */
const egy=unitPriceFor('food','egy');
assert.ok(egy,'Egypt has a cafe order row');
assert.equal(egy.price,142,'the median of the seven typical orders the index names');
assert.equal(egy.minutes,2,'and two minutes at the counter per order, as the other cafe rows carry');
assert.equal(egy.date,'2026-10-27','the index is dated');
assert.ok(egy.basis&&egy.source&&egy.url,'with the basis, the source and the link on it');
assert.ok(/110.*120.*135.*142.*150.*165.*175/.test(egy.basis),'the seven orders the median was taken from are on the row, so the figure can be checked');
/* The Egyptian cafe opens at the row's price and the month carries the row. */
const S=createNewLifeState({country:'egy',seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;
assert.equal(companyAction(S,b,'niche',1).ok,true,'the Egyptian food niche opens');
assert.equal(b.enterprise.price,142,'the starting price is the row, not 42');
assert.ok(b.enterprise.priceUnitPriceRow,'and the month carries the row it came from');
assert.equal(b.enterprise.priceUnitPriceRow.source,egy.source,'with the source named');
console.log('ok v724 cairo cafe order price');
