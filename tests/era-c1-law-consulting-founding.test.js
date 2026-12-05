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
/* era-c1 0049: BCG UK, Bain UK and Capgemini UK left this list, not because the assertion was inconvenient but
   because each now has its own sourced row (bcg.com/about/overview/our-history, bain.com/about, Capgemini's own
   50th anniversary press kit). The pool carries these firms under a UK spelling as well as the parent spelling and
   the gate runs before any one-name mapping, so both spellings need the year; without it the 1960 and 1965 boards
   still printed them. */
for (const n of ['BCG Egypt', 'Freshfields Frankfurt', 'Freshfields Germany', 'Zaki Hashem KSA']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated, no company or regulator year found');
}
console.log('law and consulting founding ok');
