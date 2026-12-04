/* v710 THE BOARD NAMES A FIRM THAT EXISTED. A job board that prints "Regional Computing
   Firm" or "Local Accounting Practice" is honest but thin: the neutral name only means
   every real firm the country has was too young for the year. This test holds the rule
   that replaces thin with real where a real firm existed, and keeps the neutral name
   where none did:
     - a firm is offered only from its founding year, never before;
     - where a real firm of that country and sector existed, the board prints it;
     - where none existed, the neutral name stays, because a short believable board beats
       an invented employer. */
import assert from 'node:assert/strict';
import { employerCandidates, JOB_EMPLOYER_SECTORS } from '../src/systems/careerEducationEngine.js';
import { EXTRA_REAL_COMPANIES } from '../src/data/megaCareerEduMedical.js';

const names = (country, year, trackId) => (employerCandidates(country, year, trackId) || [])
  .map(x => (typeof x === 'string' ? x : x.name));
const NEUTRAL = /^(Local|Regional|Independent) /;

/* No firm appears before it was founded. */
for (const co of EXTRA_REAL_COMPANIES) {
  if (!co.founded) continue;
  const before = names(co.country, co.founded - 1, co.industry);
  assert.ok(!before.includes(co.name), `${co.name} is offered in ${co.founded - 1}, before it existed`);
}

/* Where a real firm existed, the board prints it instead of a placeholder. */
const REAL = [
  ['gbr', 1985, 'tech', 'ICL'],
  ['gbr', 1997, 'product', 'Acorn Computers'],
  ['usa', 1985, 'accounting', 'Arthur Andersen'],
  ['jpn', 1997, 'business', 'Mitsubishi Bank'],
  ['ita', 1997, 'investment', 'Banca Commerciale Italiana'],
  ['ita', 1997, 'law', 'Chiomenti'],
  ['ind', 1997, 'law', 'Khaitan & Co'],
  ['ind', 1997, 'trades', 'Nilgiris'],
  ['egy', 1997, 'legacy_linotype', 'Al-Ahram'],
  ['egy', 1997, 'legacy_darkroom', 'Lehnert & Landrock'],
  ['deu', 1997, 'legacy_linotype', 'Süddeutsche Zeitung'],
  ['aus', 1997, 'tech', 'Mincom'],
  ['sgp', 1997, 'tech', 'Creative Technology'],
  ['bra', 1997, 'tech', 'Itautec'],
];
for (const [country, year, track, firm] of REAL) {
  const got = names(country, year, track);
  assert.ok(got.includes(firm), `${country} ${year} ${track} should offer ${firm}, got ${JSON.stringify(got)}`);
  assert.ok(!got.every(n => NEUTRAL.test(n)), `${country} ${year} ${track} still prints only a placeholder`);
}

/* Where no firm of that kind existed yet, the neutral name stays: the UAE had no
   computing firm to hire a programmer in 1997, so the board says so plainly. */
const uae = names('uae', 1997, 'tech');
assert.ok(uae.length > 0 && uae.every(n => NEUTRAL.test(n)), 'a thin board stays thin rather than inventing a firm');
console.log('w710 ok');
