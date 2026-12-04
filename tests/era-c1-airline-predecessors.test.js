/* era-c1 0032: the gbr pilot board before 1974. BOAC (formed April 1940) and BEA (created 1946) are the real employers of a 1940-1973 British pilot, and both merge into British Airways in 1974.
   Before: the gbr aviation pool held only British Airways (1974), Virgin Atlantic (1984) and easyJet (1995), so the whole Pilot track was missing from the 1946-1973 boards. */
import assert from 'node:assert/strict';
import { employerCandidates, listAvailableJobs } from '../src/systems/careerEducationEngine.js';
import { employerFoundedYear, employerDisplayName } from '../src/data/employerFounded.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';

const cands = y => employerCandidates('gbr', y, 'aviation', 'aviation');
const board = y => { const S = createNewLifeState({ seed: 3, country: 'gbr', birthYear: y - 30, gender: 'm' }); ensureExtendedState(S); S.year = y; S.player.age = 30; return listAvailableJobs(S); };
const pilots = y => board(y).filter(j => j.track === 'aviation');

/* literal years, not read back from the table */
assert.equal(employerFoundedYear('BOAC'), 1940, 'BOAC formed April 1940');
assert.equal(employerFoundedYear('BEA'), 1946, 'BEA created 1946');

assert.deepEqual(cands(1939), [], 'no British airline in the pool before BOAC');
assert.deepEqual(cands(1940), ['BOAC'], 'BOAC alone from 1940');
assert.deepEqual(cands(1946), ['BOAC', 'BEA'], 'BEA joins in 1946');
assert.deepEqual(cands(1960), ['BOAC', 'BEA'], 'the 1960 board offers the two corporations');

/* the row that was missing: a 1960 First Officer on a real employer */
const p60 = pilots(1960);
assert.equal(p60.length, 1, 'the gbr 1960 board lists the pilot post again');
assert.equal(p60[0].title, 'First Officer');
assert.ok(['BOAC', 'BEA'].includes(p60[0].employer), 'the 1960 First Officer sits at a real airline, got ' + p60[0].employer);

/* 1974: the merger, one name, no predecessors beside it */
assert.equal(employerDisplayName('BOAC', 1973), 'BOAC');
assert.equal(employerDisplayName('BOAC', 1974), 'British Airways');
assert.equal(employerDisplayName('BEA', 1974), 'British Airways');
for (const y of [1974, 1975, 1990, 2026]) {
  const c = cands(y);
  assert.ok(!c.includes('BOAC') && !c.includes('BEA'), `${y}: no predecessor name beside the merged airline`);
  assert.ok(c.includes('British Airways'), `${y}: British Airways still offered`);
  assert.equal(new Set(c).size, c.length, `${y}: one name per airline`);
  assert.ok(pilots(y).length >= 1, `${y}: pilot post still on the board`);
}
console.log('airline predecessors ok');
