/* era-c1 0041: founding years for six law and consulting employers the 1960 board offered as if they had always
   existed. An employer is offered only from its own founding year. Seven of the fourteen names on the list had no
   company or regulator source for a year (and Rajah & Tann, founded 1902, was correctly on the 1960 board already),
   so those are left alone and named in the commit message. No year is guessed. */
import assert from 'node:assert/strict';
import { employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const YEARS = { BCG: [1963, 'usa', 'consulting'], Bain: [1973, 'usa', 'consulting'], Wachtell: [1965, 'usa', 'law'],
  'Machado Meyer': [1972, 'bra', 'law'], 'Matouk Bassiouny & Hennawy': [2005, 'egy', 'law'], 'Clyde & Co UAE': [1989, 'uae', 'law'] };
for (const [name, [year]] of Object.entries(YEARS)) assert.equal(employerFoundedYear(name), year, name);
for (const [name, [year, country, sector]] of Object.entries(YEARS)) {
  assert.ok(!employerCandidates(country, year - 1, sector, sector).includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, sector, sector).includes(name), `${name} is offered from ${year}`);
}
for (const n of ['BCG Egypt', 'BCG UK', 'Bain UK', 'Freshfields Frankfurt', 'Freshfields Germany', 'Zaki Hashem KSA', 'Capgemini UK']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated, no company or regulator year found');
}
console.log('law and consulting founding ok');
