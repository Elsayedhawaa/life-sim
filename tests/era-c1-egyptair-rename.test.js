/* era-c1 0038: EgyptAir under the name it flew with. The airline's own story page (egyptair.com) gives
   Misr Airlines 1935, MisrAir 1946, United Arab Airlines from the 1960 merger with Syrian Airlines, and
   EGYPTAIR from the 1971 split. Before: every year from 1900 read "EgyptAir", including the whole 1960-1970
   window when the airline was United Arab Airlines. */
import assert from 'node:assert/strict';
import { employerDisplayName, employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates, listAvailableJobs } from '../src/systems/careerEducationEngine.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';

assert.equal(employerFoundedYear('EgyptAir'), 1932, 'established May 1932');
assert.equal(employerDisplayName('EgyptAir', 2026), 'EgyptAir');
assert.equal(employerDisplayName('EgyptAir', 1971), 'EgyptAir', 'the 1971 split produced EGYPTAIR');
assert.equal(employerDisplayName('EgyptAir', 1970), 'United Arab Airlines');
assert.equal(employerDisplayName('EgyptAir', 1960), 'United Arab Airlines', 'the 1960 merger with Syrian Airlines');
assert.equal(employerDisplayName('EgyptAir', 1959), 'MisrAir');
assert.equal(employerDisplayName('EgyptAir', 1946), 'MisrAir');
assert.equal(employerDisplayName('EgyptAir', 1945), 'Misr Airlines');
assert.equal(employerDisplayName('EgyptAir', 1935), 'Misr Airlines');

const board = y => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: y - 30, gender: 'm' }); ensureExtendedState(S); S.year = y; S.player.age = 30; return listAvailableJobs(S); };
const pilots = y => board(y).filter(j => j.track === 'aviation').map(j => j.employer);
assert.ok(pilots(1960).includes('United Arab Airlines'), 'the 1960 egy board flies United Arab Airlines, got ' + pilots(1960).join(','));
assert.ok(!pilots(1960).includes('EgyptAir'), 'no EgyptAir row in 1960');
assert.ok(pilots(1971).includes('EgyptAir'), 'the 1971 board reads EgyptAir');
assert.ok(!pilots(1971).includes('United Arab Airlines'));
assert.ok(!employerCandidates('egy', 1931, 'aviation', 'aviation').includes('EgyptAir'), 'nothing before 1932');
assert.ok(employerCandidates('egy', 1932, 'aviation', 'aviation').includes('EgyptAir'));
console.log('egyptair rename ok');
