import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{unitPriceFor,unitPriceRows}from'../src/data/unitPrices.js';
/* v723 - A CAFE ORDER HAS A PRICE, AND THIS FAILS ON THE HEAD BEFORE THE ROW.
   Before: a London cafe opened at 8.00 an order, a fraction of a salary base that happened to sit near a price, and the market
   quote then cut whatever the model charged, so the month took 5.33 an order on 8.00 of price.
   After: the order's own row. Whito's UK cafe data puts the average transaction, drink plus food item, at 4.50 to 6.50, so the
   row carries 5.50 at the midpoint with the band named; Dojo's US ticket size runs 7.81 to 12.00, so the US row carries the low
   end with that said. Both carry the minutes a counter needs for one order, because a price is half of what a business can earn.
   https://whito.co.uk/cafes/uk-cafe-marketing-data/ */
const gbr=unitPriceFor('food','gbr');
assert.ok(gbr,'the UK has a cafe order row');
assert.equal(gbr.price,5.5,'4.50 to 6.50 at the midpoint');
assert.equal(gbr.minutes,2,'and two minutes at the counter per order');
assert.ok(gbr.basis&&gbr.date&&gbr.source&&gbr.url,'with the basis, the date and the source on it');
for(const row of unitPriceRows()){
  assert.ok(row.unit&&row.price>0&&row.minutes>0,`${row.sector}/${row.country}: unit, price and minutes`);
  assert.ok(row.basis&&row.date&&row.source,`${row.sector}/${row.country}: basis, date and source`);
}
/* The UK cafe opens at its row's price and charges it: no market quote cutting a sourced number. */
const S=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;
assert.equal(companyAction(S,b,'niche',1).ok,true,'the UK food niche opens');
assert.equal(b.enterprise.price,5.5,'the starting price is the row, not 8.00');
assert.ok(b.enterprise.priceUnitPriceRow,'and the month carries the row it came from');
assert.equal(b.enterprise.priceUnitPriceRow.source,gbr.source,'with the source named');
/* A country with no row keeps the formula's price and carries no row, so the card can say it is unsourced. */
const D=createNewLifeState({country:'deu',seed:5});ensureExtendedState(D);D.player.age=40;D.year=2026;D.month=1;D.money.cash=1e9;
const db=createBusiness(D,'enterprise_food','C',{mode:'full_time'}).biz;
assert.equal(companyAction(D,db,'niche',1).ok,true,'the German food niche opens');
assert.equal(unitPriceFor('food','deu'),null,'Germany has no sourced cafe order row yet');
assert.equal(db.enterprise.priceUnitPriceRow,undefined,'so no row is attached to the month');
assert.ok(db.enterprise.price>1,'and the formula price stands rather than being invented');
console.log('ok v723 cafe order price');
