import assert from'node:assert/strict';import{createNewLifeState,ensureExtendedState,guardStoredCountries}from'../src/core/schema.js';import{convertCurrency,canPriceCountry}from'../src/data/economy.js';import{COUNTRY_IDS,setUnknownCountryPolicy}from'../src/data/countries.js';
/* v627 - an unpriced country is refused, not priced as dollars, and the save boundary repairs it first */
/* v676b (parent ruling, 5 Dec 2026): the load's own words are repairs, so they are kept in the repair log rather than the
   month feed. The guarantee each check below was written for is unchanged and is asserted against that log. Updated for that
   rule, not a fault fixed. */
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
const line=(s.repairLog||[])[0].text;
assert.match(line,/could not be priced/);
assert.doesNotMatch(line,/zzz|qqq/); /* the player is not handed the bad code */
assert.doesNotMatch(line,/businesses|documents|your own country/); /* and never the field places: the record holds those */
/* after the repair every settlement path converts without throwing */
assert.equal(convertCurrency(500,s.career.businesses[0].country,'usa',2026)>0,true);
/* a clean save is left exactly as it was, with nothing journalled */
const clean=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(clean);
const before=clean.journal.length,beforeLog=(clean.repairLog||[]).length;
assert.equal(guardStoredCountries(clean),0);
assert.equal(clean.journal.length,before);assert.equal((clean.repairLog||[]).length,beforeLog);
assert.equal(clean.country,'gbr');
/* a save whose own country is also unpriceable falls back to the game's default market, not to dollars */
const dead=createNewLifeState({country:'usa',seed:6});ensureExtendedState(dead);dead.country='zzz';dead.residenceCountry='qqq';
assert.equal(guardStoredCountries(dead),2);
assert.equal(dead.country,'egy');
/* one bad code in, exactly one repair out, and every other record in the save untouched - asserted on the object */
const solo=createNewLifeState({country:'usa',seed:9});ensureExtendedState(solo);
solo.career.businesses=[{id:'b1',name:'Cafe',country:'usa',cash:1234}];solo.legal.passports=[{country:'usa',expiresYear:2034}];
const keep={biz:structuredClone(solo.career.businesses),pp:structuredClone(solo.legal.passports),job:structuredClone(solo.career.job),housing:structuredClone(solo.housing)};
solo.country='zzz';
assert.equal(guardStoredCountries(solo),1);
assert.equal(solo.countryRepairs.length,1);
assert.equal(solo.countryRepairs[0].path,'country');
assert.deepEqual(solo.career.businesses,keep.biz);
assert.deepEqual(solo.legal.passports,keep.pp);
assert.deepEqual(solo.career.job,keep.job);
assert.deepEqual(solo.housing,keep.housing);
assert.match((solo.repairLog||[])[0].text,/has been set to Egypt\./); /* his own code was the bad one: Egypt is all that is left */
assert.match((solo.repairLog||[])[0].text,/uses that country's money/);
/* a player whose own country is priced and is not Egypt: the sentence names his country, not the constant */
const brit=createNewLifeState({country:'gbr',seed:11});ensureExtendedState(brit);
brit.career.businesses=[{id:'b',country:'zzz'}];
assert.equal(guardStoredCountries(brit),1);
assert.equal(brit.career.businesses[0].country,'gbr');
assert.match((brit.repairLog||[])[0].text,/has been set to United Kingdom\./);
assert.equal(brit.countryRepairs[0].path,'career.businesses[0].country'); /* the place lives in the record, not the sentence */
assert.doesNotMatch((brit.repairLog||[])[0].text,/Egypt/);
/* three bad fields in three places is three repairs, said in the plural */
const three=createNewLifeState({country:'usa',seed:10});ensureExtendedState(three);
three.country='zzz';three.career.businesses=[{id:'b',country:'zzz'}];three.legal.passports=[{country:'qqq'}];
assert.equal(guardStoredCountries(three),3);
assert.equal(three.countryRepairs.length,3);
assert.equal((three.repairLog||[]).filter(j=>/could not be priced/.test(j.text)).length,1); /* one line for three fields */
assert.equal(three.countryRepairs.length,3);
console.log('Unpriced country refused by convertCurrency, save boundary repairs it in plain words, clean saves untouched pass');
