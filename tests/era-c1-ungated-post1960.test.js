/* era-c1 0049: founding years for eight employers that were still offered at 1960 with no row at all,
   even though the firm postdates the game's first year. Each year is the company's own statement, quoted
   in the trailing comment of its row in src/data/employerFounded.js and in the commit message. Every year
   here is a brand-existence bound, not the launch of one product: the board may offer the employer from
   the year the company existed, never before.
   era-c1 0049b adds the Saudi hospitals: King Saud Medical City 1956 in the pool, then King Faisal Hospital and
   its full spelling gated at 1975, and King Fahd Medical City at 2004 (inaugurated 2004, foundation stone 1983).
   Before that, gating King Faisal deleted 7 to 10 rows from each sau board for 1960 to 1972.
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
  /* era-c1 0049c: the sau hospitals pool carries this hospital as "King Faisal Hospital" and the board shows the full
     name (EMPLOYER_ONE_NAME), so the name the board offers is the full one. Both spellings keep the 1975 row. */
  'King Faisal Specialist Hospital': [1975, 'sau', 'surgery'],
  'King Fahd Medical City': [2004, 'sau', 'surgery'],
  'BCG UK': [1963, 'gbr', 'consulting'],
  'Capgemini UK': [1967, 'gbr', 'consulting'],
};
for (const [name, [year]] of Object.entries(ROWS)) assert.equal(employerFoundedYear(name), year, name);
assert.equal(employerFoundedYear('King Faisal Hospital'), 1975, 'the short pool spelling keeps the same 1975 row (era-c1 0049c)');
// Two pool spellings of one firm: the gate runs before the one-name mapping, so both carry the year.
assert.equal(employerFoundedYear('Enppi (petroleum)'), 1978, 'Enppi (petroleum)');
for (const [name, [year, country, track]] of Object.entries(ROWS)) {
  assert.ok(getMergedCareerTracks(year)[track], track + ' track missing in ' + year);
  assert.ok(!employerCandidates(country, year - 1, track).includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, track).includes(name), `${name} is offered from ${year}`);
}
for (const n of ['Apotex', 'Coop Italia', 'EMS Pharma', 'DentalPro Group Egypt', 'Design Group International', 'Moral & Partners', 'Hacettepe University Hospital']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated: no company or regulator page pins its founding year, or it predates the floor');
}
console.log('ungated post-1960 founding ok');
