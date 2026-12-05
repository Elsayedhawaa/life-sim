/* era-c1 0049c: one hospital, one name. The sau hospitals pool carries "King Faisal Hospital" while the career
   engine's fallback list and the medicine institution list carry "King Faisal Specialist Hospital". Both are the one
   institution at kfshrc.edu.sa/en/about-us ("Since 1975, we have set the standard for outstanding clinical care"), so
   the short pool spelling reads the full name and a sau board never prints two names for one hospital.
   The founding gate runs before this mapping, so both spellings keep their 1975 row in src/data/employerFounded.js.
   On the base this test fails: employerDisplayName('King Faisal Hospital', y) returned 'King Faisal Hospital'. */
import assert from 'node:assert/strict';
import { employerDisplayName } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const FULL = 'King Faisal Specialist Hospital';
const shown = (n, y) => employerDisplayName(n, y);

for (let y = 1975; y <= 2026; y += 1) {
  assert.equal(shown('King Faisal Hospital', y), FULL, 'the short pool spelling reads the full name in ' + y);
  assert.equal(shown(FULL, y), FULL, 'the full spelling is unchanged in ' + y);
}

const names = employerCandidates('sau', 2026, 'surgery').map((n) => shown(n, 2026));
assert.ok(names.includes(FULL), 'the hospital is still offered at 2026');
assert.ok(!names.includes('King Faisal Hospital'), 'no sau board prints the short spelling beside the full one');
assert.equal(names.filter((n) => /king faisal/i.test(n)).length, 1, 'one King Faisal name per board, not two');
console.log('king faisal one name ok');
