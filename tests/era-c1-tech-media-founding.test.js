/* era-c1 0048: founding years for three tech and media employers the 1960 board offered as always-there.
   Each year is the company's own statement, quoted in the trailing comment of the row in src/data/employerFounded.js
   and in the commit message.
   Left ungated and named in the commit message: Wipro (incorporated 29 December 1945 as Western India Vegetable
   Products, before the game's first year, so no gate is needed), Marriott International and Hilton Worldwide (1927
   and 1919, before the floor), and Marriott Makkah (a single property with no company page dating it). The Mena House
   is already read by year by the existing display rule, so it needs nothing here. */
import assert from 'node:assert/strict';
import { employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';

const YEARS = { SAP: [1972, 'deu', 'software', 'tech'], TCS: [1968, 'ind', 'software', 'tech'], CNN: [1980, 'usa', 'media', 'media'] };
for (const [name, [year]] of Object.entries(YEARS)) assert.equal(employerFoundedYear(name), year, name);
for (const [name, [year, country, track, industry]] of Object.entries(YEARS)) {
  assert.ok(!employerCandidates(country, year - 1, track, industry).includes(name), `${name} must not be offered in ${year - 1}`);
  assert.ok(employerCandidates(country, year, track, industry).includes(name), `${name} is offered from ${year}`);
}
for (const n of ['Wipro', 'Marriott International', 'Hilton Worldwide', 'Marriott Makkah']) {
  assert.equal(employerFoundedYear(n), null, n + ' stays ungated: before the floor already, or no company page dates it');
}
console.log('tech and media founding ok');
