import assert from'node:assert/strict';import{createNewLifeState,ensureExtendedState,guardStoredCountries}from'../src/core/schema.js';import{convertCurrency,canPriceCountry}from'../src/data/economy.js';import{COUNTRY_IDS,setUnknownCountryPolicy}from'../src/data/countries.js';
/* v627 - an unpriced country is refused, not priced as dollars, and the save boundary repairs it first */
assert.equal(COUNTRY_IDS.every(canPriceCountry),true);
assert.throws(()=>convertCurrency(1000,'zzz','egy',2026),/No exchange rate for country code "zzz"/);
assert.throws(()=>convertCurrency(1000,'egy','zzz',2026),/No exchange rate/);
assert.equal(convertCurrency(1000,'egy','usa',2026)>0,true);
/* the play path warns and keeps going rather than ending a session */
setUnknownCountryPolicy('warn');
const warned=convertCurrency(1000,'zzz','egy',2026);
assert.equal(warned,convertCurrency(1000,'usa','egy',2026)); /* priced as dollars, loudly, not silently */
setUnknownCountryPolicy('auto');
/* the boundary repairs a dead code in the player's own record and in a nested record, and says so */
const s=createNewLifeState({country:'egy',seed:4});ensureExtendedState(s);
s.career.businesses=[{id:'b1',name:'Cafe',country:'zzz',status:'active'}];
s.legal.passports=[{country:'qqq',expiresYear:2034}];
const repaired=guardStoredCountries(s);
assert.equal(repaired,2);
assert.equal(s.career.businesses[0].country,'egy');
assert.equal(s.legal.passports[0].country,'egy');
const line=s.journal[0].text;
assert.match(line,/could not be priced/);
assert.doesNotMatch(line,/business|document|property|your own country/); /* v627 the line never names the place; the record does */
assert.match(line,/Egypt/);
assert.doesNotMatch(line,/zzz|qqq/); /* the player is not handed the bad code */
/* after the repair every settlement path converts without throwing */
assert.equal(convertCurrency(500,s.career.businesses[0].country,'usa',2026)>0,true);
/* a clean save is left exactly as it was, with nothing journalled */
const clean=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(clean);
const before=clean.journal.length;
assert.equal(guardStoredCountries(clean),0);
assert.equal(clean.journal.length,before);
assert.equal(clean.country,'gbr');
/* a save whose own country is also unpriceable falls back to the game's default market, not to dollars */
const dead=createNewLifeState({country:'usa',seed:6});ensureExtendedState(dead);dead.country='zzz';dead.residenceCountry='qqq';
assert.equal(guardStoredCountries(dead),2);
assert.equal(dead.country,'egy');
/* v627 - the sentence names the country the repair actually wrote, and a player whose own country is
   priced and is not Egypt is told his own country, not Egypt */
{
  const g=createNewLifeState({country:'usa',seed:7});ensureExtendedState(g);
  g.career=g.career||{};g.career.businesses=g.career.businesses||[];
  g.career.businesses.push({id:'b1',name:'Test Co',country:'zzz',figuresCurrency:'usa'});
  const n=guardStoredCountries(g);
  assert(n>=1,'a bad code in a business is repaired');
  const line=g.journal[0].text;
  assert.match(line,/could not be priced/);
  assert.match(line,/United States/);
  assert.doesNotMatch(line,/Egypt/);
  assert.equal(g.career.businesses[0].country,'usa');
}
console.log('Unpriced country refused by convertCurrency, save boundary repairs it in plain words, clean saves untouched pass');
