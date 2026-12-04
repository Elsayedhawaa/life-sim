/* era-c1 0039: founding years for twelve pharmaceutical and pharmacy employers that the 1960 board offered
   as if they had always existed. An employer is offered only from its own founding year, so a 1960 board no
   longer lists a company that did not exist. No year is guessed: four of the sixteen names on the list had no
   company or regulator source, and they are left alone and named in the commit message. */
import assert from 'node:assert/strict';
import { employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const YEARS = {
  'Ibnsina Pharma': [2001, 'egy'], EIPICO: [1980, 'egy'], SPIMACO: [1986, 'sau'],
  'Nahdi Medical': [1986, 'sau'], 'Jamjoom Pharma': [2000, 'sau'], Julphar: [1980, 'uae'],
  'Life Pharmacy Group': [1996, 'uae'], 'Shoppers Drug Health': [1962, 'can'],
  'Mayne Pharma': [2001, 'aus'], Sanofi: [1973, 'fra'], 'MSD Singapore': [1993, 'sgp'],
  Eurofarma: [1972, 'bra'],
};
for (const [name, [year]] of Object.entries(YEARS)) assert.equal(employerFoundedYear(name), year, name);
for (const [name, [year, country]] of Object.entries(YEARS)) {
  const before = employerCandidates(country, year - 1, 'pharma', 'pharma');
  assert.ok(!before.includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, 'pharma', 'pharma').includes(name), `${name} is offered from ${year}`);
}
for (const n of ['Apotex', 'EMS Pharma', 'Aché Laboratórios', 'Nobel İlaç']) assert.equal(employerFoundedYear(n), null, n + ' stays ungated');
console.log('pharma founding ok');
