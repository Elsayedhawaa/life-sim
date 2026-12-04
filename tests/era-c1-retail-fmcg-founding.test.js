/* era-c1 0046: founding years for eight retail and FMCG employers the 1960 board offered as if they had always existed.
   An employer is offered only from its own founding year, and each year here is the company's own statement, quoted in
   the trailing comment of the row in src/data/employerFounded.js and in the commit message.
   Left ungated and named in the commit message: Spinneys Egypt, because the company's own 2024 integrated report dates
   Spinneys to 1924 in Alexandria, before the game's first year, so it needs no gate; Coop Italia, because coop.it traces
   the cooperative to 1854, the national consortium (AICC) to 1947 and no company source dates the Coop Italia name, so
   the sources conflict and stay; and PepsiCo Egypt, because no company or regulator page dates the Egyptian operation. */
import assert from 'node:assert/strict';
import { employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const YEARS = { Walmart: [1962, 'usa', 'trades', 'retail'], Target: [1962, 'usa', 'trades', 'retail'], 'Home Depot': [1978, 'usa', 'trades', 'retail'],
  'Jarir Bookstore': [1974, 'sau', 'trades', 'retail'], Decathlon: [1976, 'fra', 'trades', 'retail'], FairPrice: [1973, 'sgp', 'trades', 'retail'],
  'Sheng Siong': [1985, 'sgp', 'trades', 'retail'], PepsiCo: [1965, 'usa', 'marketing', 'fmcg'] };
for (const [name, [year]] of Object.entries(YEARS)) assert.equal(employerFoundedYear(name), year, name);
for (const [name, [year, country, track, industry]] of Object.entries(YEARS)) {
  assert.ok(!employerCandidates(country, year - 1, track, industry).includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, track, industry).includes(name), `${name} is offered from ${year}`);
}
for (const n of ['Spinneys Egypt', 'Coop Italia', 'PepsiCo Egypt']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated: before the floor already, conflicting sources, or no company or regulator year');
}
console.log('retail and fmcg founding ok');
