/* era-c1 0055: the Egyptian catalogue was priced at about twice what the homes sold for.
   Katameya Heights carries its own source on the row: first-phase villas at USD 258k to 430k in 1994, and the row's
   note says the per-m2 display models a 200 m2 villa, so the anchor is USD 1,290 to 2,150 a square metre. The
   catalogue charged USD 3,429. One constant (EGY_BASE_CORRECTION) corrects every Egyptian base price, and one
   migration moves an owned Egyptian home and its debt by the same ratio.
   This file asserts the guarantee, not the arithmetic: the row that has a source sits inside its own sourced range,
   the rows without one move by the same rule, and the villa his save holds is affordable at 1998 after the correction.
   The affordability test is the check, not the target: the value is set by the source and the rent follows from it. */
import assert from 'node:assert/strict';
import { COMPOUNDS_BY_COUNTRY, NEIGHBORHOODS_BY_COUNTRY, LAND_PLOTS, PROPERTY_UNITS, EGY_BASE_CORRECTION } from '../src/data/megaRealEstate.js';
import { eraLocalHouseCost, usdRate, eraSalary } from '../src/data/economy.js';
import { residentialGrossYield } from '../src/data/residentialYields.js';
import { pricedPropertyArea } from '../src/data/propertyAreas.js';
import { getCountry } from '../src/data/countries.js';
import { migrateEgyptBaseCorrection, migrateEgyptMarketSeries } from '../src/core/gameLoop.js';

/* the constant is the midpoint of the row's own sourced range, and the range is recorded beside it */
assert.equal(EGY_BASE_CORRECTION, 0.5016, 'the correction is the midpoint of the sourced 1994 range');

const kat = COMPOUNDS_BY_COUNTRY.egy.find((c) => c.id === 'egy_katameya_heights');
assert.ok(kat, 'Katameya Heights is in the Egyptian catalogue');

/* 1. the row that has a source now sits inside its own range, in the year the source names */
const ppm1994 = eraLocalHouseCost(kat.ppm2026, 'egy', 1994);
const usd1994 = ppm1994 / usdRate('egy', 1994);
assert.ok(usd1994 >= 1290 && usd1994 <= 2150, `Katameya 1994 sits inside its sourced USD 1,290 to 2,150 a square metre (got USD ${Math.round(usd1994)})`);
assert.ok(Math.abs(usd1994 - 1720) < 40, `and it lands near the range midpoint (got USD ${Math.round(usd1994)} against 1,720)`);

/* 2. no Egyptian base price is left at the old level: the most expensive Egyptian row in 2026 is Katameya and it is
      below what the uncorrected catalogue charged, so a row cannot quietly keep the old figure */
const egyRows = [...COMPOUNDS_BY_COUNTRY.egy, ...NEIGHBORHOODS_BY_COUNTRY.egy, ...LAND_PLOTS.filter((p) => p.country === 'egy')];
assert.ok(egyRows.length >= 130, 'the Egyptian catalogue is still whole: ' + egyRows.length + ' rows');
const dearest = Math.max(...egyRows.map((r) => r.ppm2026));
assert.ok(dearest < 150000, 'no Egyptian row is left at an uncorrected price: dearest is ' + dearest);
assert.equal(kat.ppm2026, 139445, 'Katameya 2026 per m2 is corrected from 278,000');
/* a row that launches after 1998 takes the same constant: the error is in the base, not in the launch year */
const madinaty = COMPOUNDS_BY_COUNTRY.egy.find((c) => c.id === 'egy_madinaty');
assert.equal(madinaty.ppm2026, 37620, 'a 2006 launch is corrected by the same constant, not left at 75,000');

/* 3. the villa his save holds, at 1998: value from the corrected catalogue, rent from the value, against the ceiling */
const Y = 1998;
const pool = PROPERTY_UNITS.find((u) => u.id === 'egy_pool_villa');
const area = pricedPropertyArea(pool) * (pool.priceMult || 1);
const value = Math.round(eraLocalHouseCost(kat.ppm2026, 'egy', Y) * area);
const rent = Math.round((value * residentialGrossYield('egy', Y)) / 12);
const ceiling = eraSalary((getCountry('egy').annualSalaryTiers2026.exec || 0) / 12, 'egy', Y) * 3;
assert.ok(value > 4000000 && value < 5500000, 'the 1998 pool villa is about 4.8M EGP after the correction (got ' + value + ')');
assert.ok(rent < ceiling, `its rent of ${rent} now fits under the ${Math.round(ceiling)} ceiling that no tenant could exceed`);
assert.ok(rent > ceiling * 0.6, 'and it is not absurdly cheap either: rent is ' + Math.round((rent / ceiling) * 100) + ' percent of the ceiling');

/* 4. the migration moves the home and its debt together, once, and says so in the journal.
      A save that has already had the ppm rebase holds the old inflated value; that is the case this fixes. */
const prop = { country: 'egy', catalogId: kat.id, name: 'Katameya Heights, Private-Pool Villa', nativeValue: 9545357, nativeMonthlyInst: 1000, nativeRemaining: 500000 };
const S = { country: 'egy', year: 1998, month: 1, housing: { properties: [prop], lands: [] }, journal: [], migrations: { v245PpmRebase: true } };
migrateEgyptBaseCorrection(S);
assert.equal(prop.nativeValue, Math.round(9545357 * EGY_BASE_CORRECTION), 'the home is re-valued by the same constant');
assert.equal(prop.nativeRemaining, Math.round(500000 * EGY_BASE_CORRECTION), 'the mortgage balance moves with it, so the debt still matches the house');
assert.equal(prop.nativeMonthlyInst, Math.max(1, Math.round(1000 * EGY_BASE_CORRECTION)), 'and so does the monthly payment: nothing is forgiven');
/* era-c1 0058: the base correction does not write its own entry. One correction, one entry, written by the series pass
   that follows it in the same load. */
const none = (S.journal || []).filter((j) => /Market correction/.test(j.text || ''));
assert.equal(none.length, 0, 'the base correction alone writes no entry');
migrateEgyptMarketSeries(S);
const said = (S.journal || []).filter((j) => /Market correction/.test(j.text || ''));
assert.equal(said.length, 1, 'one entry for the one correction: ' + said.map((j) => j.text).join(' | '));
const line = String(said[0].text || '');
assert.ok(/Katameya Heights/.test(line), 'the line names the home rather than a count of homes: ' + line);
assert.ok(/consumer prices instead of the series this country's house prices use/.test(line), 'and says why it was wrong: ' + line);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
assert.ok(line.includes(fmt(9545357)) && line.includes(fmt(Math.round(9545357 * EGY_BASE_CORRECTION))), 'and carries the figure it was and the figure it is now: ' + line);
assert.ok(/nothing is forgiven/.test(line), 'and says the balance moved with it without forgiving anything');
assert.ok(!/net worth/i.test(line), 'and never recites his net worth, which is a screen and not a journal entry');
/* a second load does nothing: the correction is not applied twice */
const before = prop.nativeValue;
migrateEgyptBaseCorrection(S);
assert.equal(prop.nativeValue, before, 'the correction runs once per save');
/* a save that has not had the ppm rebase is left to it, which re-reads the corrected catalogue */
const fresh = { country: 'egy', year: 1998, month: 1, housing: { properties: [{ country: 'egy', nativeValue: 9545357 }], lands: [] }, journal: [], migrations: {} };
migrateEgyptBaseCorrection(fresh);
assert.equal(fresh.housing.properties[0].nativeValue, 9545357, 'a save without the ppm rebase is not corrected twice');
/* and a home outside Egypt is never touched */
const other = { country: 'usa', year: 1998, month: 1, housing: { properties: [{ country: 'usa', nativeValue: 250000 }], lands: [] }, journal: [], migrations: { v245PpmRebase: true } };
migrateEgyptBaseCorrection(other);
assert.equal(other.housing.properties[0].nativeValue, 250000, 'a non-Egyptian home is untouched');

console.log('era-c1 0055 pass: Katameya 1994 at USD ' + Math.round(usd1994) + '/m2 inside its sourced range; 1998 villa ' + value.toLocaleString() + ' EGP, rent ' + rent + ' against a ' + Math.round(ceiling) + ' ceiling');
