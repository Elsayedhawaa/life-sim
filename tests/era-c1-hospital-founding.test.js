/* era-c1 0042: founding years for ten hospital employers the 1960 board offered as if they had always existed.
   An employer is offered only from its own founding year. Every year here is a company or regulator statement,
   quoted in the trailing comment of the row in src/data/employerFounded.js and in the commit message.
   The rest of the hospital names on the list either predate 1960 (Heidelberg 1386, Charite 1710, Kasr Al Ainy 1827,
   Johns Hopkins 1889, Necker 1778, Karolinska 1810, the Tokyo and Kyoto university hospitals and the rest) and need
   no gate, or had no company or regulator source, so they are left alone and named in the commit message: no year is
   guessed. King Faisal Specialist Hospital is one of those: its own site says "Since 1975" on About us and "Since our
   founding in 1976" on Journey of Excellence, so the conflicting sources stay and the row keeps the floor. */
import assert from 'node:assert/strict';
import { employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const YEARS = { 'Rashid Hospital': [1973, 'uae'], 'NMC Healthcare': [1975, 'uae'], 'National University Hospital': [1985, 'sgp'],
  'Hospital Albert Einstein': [1971, 'bra'], 'Bupa Cromwell': [1981, 'gbr'], 'Bupa Cromwell Hospital': [1981, 'gbr'],
  'Ospedale San Raffaele': [1971, 'ita'], 'King Fahd Medical City': [2004, 'sau'], 'Policlinico Gemelli': [1964, 'ita'],
  'Asklepios Klinik': [1985, 'deu'] };
for (const [name, [year]] of Object.entries(YEARS)) assert.equal(employerFoundedYear(name), year, name);
for (const [name, [year, country]] of Object.entries(YEARS)) {
  /* the short spelling is a pool alias: the gate runs before EMPLOYER_ONE_NAME, so it needs the year, but the board
     prints the full name, so only that spelling can be looked for in the list */
  if (name === 'Bupa Cromwell') continue;
  assert.ok(!employerCandidates(country, year - 1, 'medicine', 'hospitals').includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, 'medicine', 'hospitals').includes(name), `${name} is offered from ${year}`);
}
/* era-c1 0049b gated King Faisal Specialist Hospital and King Faisal Hospital at 1975, the year their own About us
   page states, once a 1956 Saudi hospital (King Saud Medical City) was in the pool. Before that the gate would have
   emptied the Saudi hospital board for 1960 to 1974, which is why they were held out of 0042. */
for (const n of ['As-Salam International Hospital', 'Universitätsklinikum Heidelberg', 'Charité Berlin', 'LMU Klinikum Munich', 'Tan Tock Seng Hospital', 'Ministry of Health KSA', 'Kasr Al Ainy Teaching Hospital']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated: predates 1960 or no company or regulator year found');
}
console.log('hospital founding ok');
