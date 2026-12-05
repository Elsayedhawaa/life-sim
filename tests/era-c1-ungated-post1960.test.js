/* era-c1 0049: founding years for eight employers that were still offered at 1960 with no row at all,
   even though the firm postdates the game's first year. Each year is the company's own statement, quoted
   in the trailing comment of its row in src/data/employerFounded.js and in the commit message. Every year
   here is a brand-existence bound, not the launch of one product: the board may offer the employer from
   the year the company existed, never before.
   Held out of this patch and named in the commit message: King Faisal Hospital (KFSHRC, 1975 on its own site).
   The gate is right but the pool has no other Saudi hospital for 1960 to 1974, so gating it deleted 7 to 10
   rows from each of the sau 1960, 1965, 1970 and 1972 boards. A real pre-1975 Saudi hospital has to go in
   first, so the row waits for that patch.
   Left ungated, no row, and named in the commit message because no company or regulator page pins a
   founding year: Apotex (only Wikipedia states 1974), Coop Italia, EMS Pharma, DentalPro Group Egypt,
   Design Group International (a LinkedIn profile only), Moral & Partners (its site claims experience
   "inherited from 1968", which is a lineage claim and not a founding year). Hacettepe University Hospital
   is correctly ungated: its own history page dates the children's hospital to 1957, before the floor. */
import assert from 'node:assert/strict';
import { employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates, getMergedCareerTracks } from '../src/systems/careerEducationEngine.js';

const ROWS = {
  'PIF (Public Investment Fund)': [1971, 'sau', 'consulting'],
  'Nishimura & Asahi': [1966, 'jpn', 'law'],
  'Bredin Prat': [1966, 'fra', 'law'],
  'Darrois Villey': [1987, 'fra', 'law'],
  'Rajah & Tann': [1976, 'sgp', 'law'],
  Enppi: [1978, 'egy', 'petroleum_energy'],
  'Panda Retail Company': [1978, 'sau', 'trades'],
  'Bain UK': [1973, 'gbr', 'consulting'],
  'BCG UK': [1963, 'gbr', 'consulting'],
  'Capgemini UK': [1967, 'gbr', 'consulting'],
};
for (const [name, [year]] of Object.entries(ROWS)) assert.equal(employerFoundedYear(name), year, name);
// Two pool spellings of one firm: the gate runs before the one-name mapping, so both carry the year.
assert.equal(employerFoundedYear('Enppi (petroleum)'), 1978, 'Enppi (petroleum)');
for (const [name, [year, country, track]] of Object.entries(ROWS)) {
  assert.ok(getMergedCareerTracks(year)[track], track + ' track missing in ' + year);
  assert.ok(!employerCandidates(country, year - 1, track).includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, track).includes(name), `${name} is offered from ${year}`);
}
for (const n of ['King Faisal Hospital', 'King Faisal Specialist Hospital', 'Apotex', 'Coop Italia', 'EMS Pharma', 'DentalPro Group Egypt', 'Design Group International', 'Moral & Partners', 'Hacettepe University Hospital']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated: no company or regulator page pins its founding year, or it predates the floor');
}
console.log('ungated post-1960 founding ok');
