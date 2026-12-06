import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{unitPriceFor}from'../src/data/unitPrices.js';
/* v727 - THE US CAFE ORDER IS ONE STATED FIGURE, NOT THE LOW END OF A BAND THAT ARGUES WITH ITSELF. AND THIS FAILS ON THE
   HEAD BEFORE THE ROW, which carried Dojo's 7.81 while the same page put average spend per customer at 6.80: a band whose
   bottom is above its own average. The joe.coffee network, 64,697 independent shops, reports an average ticket of 8.47 in
   2026 against 7.82 in 2025, and Roastworthy prints it on 12 August 2026. An independent cafe is what this game's cafe is, so
   the row is that figure. https://roastworthy.coffee/coffee-shop-statistics/ */
const usa=unitPriceFor('food','usa');
assert.ok(usa,'the USA has a cafe order row');
assert.equal(usa.price,8.47,'the average ticket the joe.coffee network reports for an independent shop');
assert.equal(usa.date,'2026-08-12','the date the figure was printed');
assert.equal(usa.minutes,2,'two minutes at the counter per order, as the other cafe rows carry');
assert.ok(usa.basis&&usa.source&&usa.url,'with the basis, the source and the link on it');
assert.ok(/independent coffee shop/.test(usa.basis),'the basis says which shops the figure is for');
/* The US cafe opens at the row's price and the month carries the row. */
const S=createNewLifeState({country:'usa',seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;
assert.equal(companyAction(S,b,'niche',1).ok,true,'the US food niche opens');
assert.equal(b.enterprise.price,8.47,'the starting price is the row, not the band floor');
assert.equal(b.enterprise.priceUnitPriceRow.source,usa.source,'and the month carries the source it came from');
console.log('ok v727 us cafe order price');
