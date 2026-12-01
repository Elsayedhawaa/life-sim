// v416: employers named in the static lists must not hire before they exist.
import assert from 'node:assert/strict';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';
import { employerFoundedYear } from '../src/data/employerFounded.js';

assert.equal(employerFoundedYear('Google'), 1998);
assert.equal(employerFoundedYear('Google Zurich'), 1998, 'prefix match follows the parent firm');
assert.equal(employerFoundedYear('Googleplex Catering'), null, 'a different name is not matched');
assert.equal(employerFoundedYear('Mayo Clinic'), null, 'unlisted firms are left alone');

const tech = (year) => employerCandidates('usa', year, 'software', 'tech');
const y1978 = tech(1978);
for (const bad of ['Google', 'OpenAI', 'Stripe', 'Amazon', 'Netflix']) assert.ok(!y1978.includes(bad), `${bad} listed in 1978`);
const y1995 = tech(1995);
assert.ok(!y1995.includes('OpenAI') && !y1995.includes('Google'), 'OpenAI or Google listed in 1995');
const y2026 = tech(2026);
assert.ok(y2026.includes('Google') && y2026.includes('OpenAI'), 'modern firms must be there in 2026');
// the filter must never empty the Career list: counts per era stay where they were before v416
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAvailableJobs } from '../src/systems/careerEducationEngine.js';
const jobsIn = (c, y) => { const S = createNewLifeState({ seed: 3, country: c, birthYear: 1960, gender: 'm' }); ensureExtendedState(S); S.year = y; S.player.age = y - 1960; return listAvailableJobs(S); };
assert.ok(jobsIn('usa', 1978).length >= 55, 'US 1978 list shrank');
assert.ok(jobsIn('usa', 2026).length >= 70, 'US 2026 list shrank');
assert.ok(jobsIn('usa', 1978).every(j => !['Google', 'OpenAI', 'Netflix', 'Amazon'].includes(j.employer)), 'a 1978 job names a firm that did not exist');
console.log('w429 ok');
