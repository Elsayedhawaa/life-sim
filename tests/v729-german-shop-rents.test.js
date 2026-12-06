import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{listCommercialPremises}from'../src/systems/businessPremises.js';
import{COMMERCIAL_MARKET,commercialFor}from'../src/data/propertyMarket.js';
/* v729 - A GERMAN SHOP PAYS A GERMAN RENT, AND THIS FAILS ON THE HEAD BEFORE THE ROWS.
   Before: no German city had a shop row, so a 45 sq m Berlin shop fell through to a USD baseline - 450 EUR a month, 10 a
   square metre - and the unit said so: "a USD baseline for this unit kind, no per-sqm source for this city". That is a
   placeholder wearing a rent.
   After: neospaces' Angebotsmieten-Index, read on 1 December 2026, prices three of the five German cities the game uses from
   its own listing database, advertised rents net cold per square metre a month with the mean area of each sample: Berlin 25
   (190 sq m), Munich about 33 (140 sq m), Hamburg about 24 (240 sq m).
   Frankfurt ("zu wenige Angaben") and Stuttgart (no figures) are left without a row rather than given a neighbour's number.
   https://neospaces.de/de/angebotsmieten-index */
for(const [city,rate] of [['berlin',25],['munich',33],['hamburg',24]]){
  const row=commercialFor('deu',city,'shop');
  assert.ok(row,city+' has a sourced shop row');
  assert.equal(row.rentPerSqm,rate,city+' carries the median asking rent the index publishes');
  assert.equal(row.basis,'asking',city+' is an asking rent, and says so');
  assert.ok(/neospaces/.test(row.source),city+' names the index: '+row.source);
  assert.ok(/mean area/.test(row.source),city+' records the size of the sample it was read from');
  assert.ok(row.date,city+' is dated');
}
/* The two the source cannot price keep no row, so nothing stands in for them. */
assert.equal(commercialFor('deu','frankfurt','shop'),null,'Frankfurt has no sourced shop rent and no row');
assert.equal(commercialFor('deu','stuttgart','shop'),null,'Stuttgart has no sourced shop rent and no row');
assert.ok(COMMERCIAL_MARKET.deu_2026.berlin.office,'and the Berlin office row is still there beside it');
/* A 45 sq m Berlin shop pays 25 a square metre, not the 10 the baseline charged. */
const S=createNewLifeState({country:'deu',seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;
const units=listCommercialPremises(S,'Berlin','deu','deu','deu',b);
const small=units.find(u=>u.areaM2===45);
assert.ok(small,'the 45 sq m unit is on the desk');
assert.equal(small.monthlyRentLocal,1125,'45 sq m at 25 a square metre');
assert.ok(/neospaces/.test(small.rentBasis||''),'and the card says where the rate came from: '+small.rentBasis);
/* The Egyptian rows were already right; the source string now names the adverts they came from. */
assert.ok(/Truhaus/.test(commercialFor('egy','new_cairo','shop').source),'the Cairo shop rent names its adverts');
assert.equal(commercialFor('egy','new_cairo','shop').rentPerSqm,1286,'and carries the same rate it carried before');
/* v730 - THE CITY WITH NO SOURCE KEEPS A RENT AND SAYS IT IS A BASELINE. A shop may still open in Frankfurt; what it must not
   do is read a survey into a number nobody surveyed. The label opens with the word baseline and names no city. */
const F=createNewLifeState({country:'deu',seed:5});ensureExtendedState(F);F.player.age=40;F.year=2026;F.month=1;F.money.cash=1e9;
const fb=createBusiness(F,'enterprise_food','C',{mode:'full_time'}).biz;
const frankfurt=listCommercialPremises(F,'Frankfurt','deu','deu','deu',fb).find(u=>u.areaM2===45);
assert.ok(frankfurt,'a shop can still open in Frankfurt on the baseline');
assert.ok(/^BASELINE ESTIMATE/.test(frankfurt.rentBasis||''),'and the card says baseline in its first words: '+frankfurt.rentBasis);
assert.ok(!/Frankfurt|Berlin|Munich|Hamburg|Stuttgart/.test(frankfurt.rentBasis||''),'and names no city, so nothing reads as a source');
assert.ok(/not a survey/.test(frankfurt.rentBasis||''),'and says plainly that it is not a survey');
/* v731 - THE OFFICES OF THE CITIES THAT HAD NONE, AND THE ONE INDUSTRIAL ROW THAT IS PUBLISHED. */
for(const [city,rate] of [['munich',22.5],['hamburg',21],['frankfurt',15.5],['stuttgart',16]]){
  const o=commercialFor('deu',city,'office');
  assert.ok(o,city+' has a sourced office row');
  assert.equal(o.rentPerSqm,rate,city+' office carries the published median');
  assert.ok(/neospaces/.test(o.source)&&o.date,city+' office names its index and is dated');
}
assert.equal(commercialFor('deu','berlin','office').rentPerSqm,26.9,'the Berlin office stays on Angermann, not on a publisher that contradicts itself');
assert.equal(commercialFor('deu','berlin','industrial').rentPerSqm,7.5,'Berlin industrial is published and carried');
for(const city of['munich','hamburg','frankfurt','stuttgart'])assert.equal(commercialFor('deu',city,'industrial'),null,city+' publishes no industrial rent, so no row stands in for it');
console.log('ok v729 german shop rents');
