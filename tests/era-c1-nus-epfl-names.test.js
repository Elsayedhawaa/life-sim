/* era-c1 0044: two universities that existed in 1960 under other names, so they are renamed by year, not gated.
   NUS: the National Archives of Singapore agency history (nas.gov.sg/archivesonline/government_records/agency-details/102)
   gives the chain: the University of Malaya from the 1949 merger, autonomous divisions in Singapore and Kuala Lumpur in
   1959, "the establishment of the University of Singapore in 1962", and on 8 August 1980 the University of Singapore
   merged with Nanyang University to become the National University of Singapore (the merger Act is the National
   University of Singapore Bill 1980, sso.agc.gov.sg).
   EPFL: actu.epfl.ch/news/highlights-from-our-50th-anniversary-year/ says "EPFL was founded in 1969, when the Ecole
   Polytechnique de l'Universite de Lausanne (EPUL) changed its name and joined ETH Zurich", and epfl.ch/about/overview/
   says the school was "renamed Ecole Polytechnique Federale de Lausanne in 1969". The school itself goes back to 1853.
   Neither gets a founding row: a gate would delete a real 1960 employer. */
import assert from 'node:assert/strict';
import { employerFoundedYear, employerDisplayName } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const NUS = { 1960: 'University of Malaya', 1961: 'University of Malaya', 1962: 'University of Singapore', 1979: 'University of Singapore', 1980: 'NUS', 2026: 'NUS' };
for (const [year, name] of Object.entries(NUS)) assert.equal(employerDisplayName('NUS', Number(year)), name, 'NUS in ' + year);
const EPUL = "Ecole Polytechnique de l'Universite de Lausanne (EPUL)";
assert.equal(employerDisplayName('EPFL', 1960), EPUL);
assert.equal(employerDisplayName('EPFL', 1968), EPUL);
assert.equal(employerDisplayName('EPFL', 1969), 'EPFL');
assert.equal(employerDisplayName('EPFL', 2026), 'EPFL');
/* no founding row: the institution is there in 1960, only the name changes */
assert.equal(employerFoundedYear('NUS'), null);
assert.equal(employerFoundedYear('EPFL'), null);
/* the board reads the name of the year */
const sgp1970 = employerCandidates('sgp', 1970, 'academia', 'universities');
assert.ok(sgp1970.includes('University of Singapore'), 'the 1970 Singapore board reads University of Singapore');
assert.ok(!sgp1970.includes('NUS'), 'the 1970 board never reads NUS');
assert.ok(employerCandidates('sgp', 1980, 'academia', 'universities').includes('NUS'), 'from 1980 it reads NUS');
const che1960 = employerCandidates('che', 1960, 'teaching');
assert.ok(che1960.includes(EPUL), 'the 1960 Swiss board reads EPUL');
assert.ok(!che1960.includes('EPFL'), 'the 1960 board never reads EPFL');
assert.ok(employerCandidates('che', 1969, 'teaching').includes('EPFL'), 'from 1969 it reads EPFL');
console.log('nus and epfl names ok');
