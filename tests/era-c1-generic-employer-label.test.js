/* era-c1 0033: the plain fallback employer follows the TRACK before the sector.
   Before: the lookup was keyed by sector alone, and 'trades' is a track id, never a sector
   (JOB_EMPLOYER_SECTORS sends trades to 'retail'), so the 'Local Trades Contractor' entry was
   dead and the three uae trades cells (1940, 1950, 1960) read "Regional Retail Chain". */
import assert from 'node:assert/strict';
import { listAvailableJobs } from '../src/systems/careerEducationEngine.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const board = (c, y) => { const S = createNewLifeState({ seed: 3, country: c, birthYear: y - 30, gender: 'm' }); ensureExtendedState(S); S.year = y; S.player.age = 30; return listAvailableJobs(S); };
const GENERIC = new Set(['Local Accounting Practice', 'Regional Bank', 'Local Law Practice', 'Local Trades Contractor', 'Independent Consulting Practice', 'Regional Retail Chain', 'Regional Consumer Goods Firm', 'Regional Computing Firm']);

for (const y of [1940, 1950, 1960]) {
  const t = board('uae', y).filter(j => j.track === 'trades');
  assert.equal(t.length, 1, `uae ${y}: the trades post is still on the board`);
  assert.equal(t[0].employer, 'Local Trades Contractor', `uae ${y}: a tradesman works for a trades contractor, got ${t[0].employer}`);
}
const countries = ['usa', 'egy', 'gbr', 'deu', 'sau', 'uae', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
for (const c of countries) for (const y of [1940, 1960, 1978, 1990]) {
  for (const j of board(c, y)) {
    if (j.track === 'trades' && GENERIC.has(j.employer)) assert.notEqual(j.employer, 'Regional Retail Chain', `${c} ${y} trades reads a shop chain`);
  }
}
assert.ok(board('uae', 1990).some(j => j.employer === 'Regional Computing Firm'), 'a tech row still reads the computing firm');
assert.ok(board('uae', 1960).some(j => j.employer === 'Regional Bank'), 'a finance row still reads the regional bank');
console.log('generic employer label ok');
