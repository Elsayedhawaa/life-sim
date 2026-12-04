/* era-c1 0047: founding years for four oil, gas and mining employers the 1960 board offered as always-there.
   Each year is the company's own statement or a regulator filing, quoted in the trailing comment of the row in
   src/data/employerFounded.js and in the commit message.
   Left ungated and named in the commit message: Chevron and EGPC, because both were established before the game's
   first year (1876 and 1956, so no gate is needed); and ConocoPhillips, Petrojet and Apache Egypt, which have no
   company or regulator page pinning a year, so no year is guessed. */
import assert from 'node:assert/strict';
import { employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const YEARS = { ExxonMobil: [1999, 'usa'], SABIC: [1976, 'sau'], ADNOC: [1971, 'uae'], Maaden: [1997, 'sau'] };
for (const [name, [year]] of Object.entries(YEARS)) assert.equal(employerFoundedYear(name), year, name);
for (const [name, [year, country]] of Object.entries(YEARS)) {
  assert.ok(!employerCandidates(country, year - 1, 'petroleum_energy', 'oil_gas').includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, 'petroleum_energy', 'oil_gas').includes(name), `${name} is offered from ${year}`);
}
for (const n of ['ConocoPhillips', 'Petrojet', 'Apache Egypt', 'Chevron', 'EGPC (Egyptian General Petroleum)']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated: before the floor already, or no company or regulator year');
}
console.log('oil gas and mining founding ok');
