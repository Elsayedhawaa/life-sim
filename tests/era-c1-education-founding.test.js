/* era-c1 0043: founding years for eight school and university employers the 1960 board offered as if they had
   always existed. An employer is offered only from its own founding year. Every year here is the institution's own
   statement, quoted in the trailing comment of the row in src/data/employerFounded.js and in the commit message.
   New Cairo British International sits on the pool name, because employerDisplayName shows it as Heliopolis British
   International School before 1998, so the board reads the old name and the row still gates the school.
   Left ungated and named in the commit message: NUS and EPFL, because the institution existed before 1960 under
   another name (the University of Malaya and the Ecole polytechnique de l'Universite de Lausanne), so they need the
   EgyptAir treatment, a name change by year, not a gate that would delete a real 1960 employer; and Cairo British
   International School and Riyadh International Schools, which have no company or regulator source for a year. */
import assert from 'node:assert/strict';
import { employerFoundedYear, employerDisplayName } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const YEARS = { KFUPM: [1963, 'sau', 'academia', 'universities'], 'Boğaziçi University': [1971, 'tur', 'teaching', 'schools'],
  Unicamp: [1966, 'bra', 'teaching', 'schools'], 'IIT Delhi': [1961, 'ind', 'teaching', 'schools'],
  'Dubai College': [1978, 'uae', 'teaching', 'schools'], 'Berlin International School': [1998, 'deu', 'teaching', 'schools'],
  'British International School Cairo': [1976, 'egy', 'teaching', 'schools'], 'New Cairo British International': [1978, 'egy', 'teaching', 'schools'] };
for (const [name, [year]] of Object.entries(YEARS)) assert.equal(employerFoundedYear(name), year, name);
for (const [name, [year, country, track, industry]] of Object.entries(YEARS)) {
  const before = employerDisplayName(name, year - 1), at = employerDisplayName(name, year);
  assert.ok(!employerCandidates(country, year - 1, track, industry).includes(before), `${before} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, track, industry).includes(at), `${at} is offered from ${year}`);
}
/* the board reads the old name for the New Cairo school until 1998, so the gate is visible under that name */
assert.equal(employerDisplayName('New Cairo British International', 1978), 'Heliopolis British International School');
for (const n of ['NUS', 'EPFL', 'Cairo British International School', 'Riyadh International Schools']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated: the institution predates 1960 under another name, or no company or regulator year was found');
}
console.log('education founding ok');
