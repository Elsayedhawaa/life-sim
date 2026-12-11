import assert from 'node:assert/strict';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { UNIVERSITIES, getUniversitiesFor, canonicalUniversityId } from '../src/data/institutions.js';
import { annualUniversityBudget } from '../src/data/universityCosts.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { applyToUniversity } from '../src/systems/careerEducationEngine.js';
import { universityCountry } from '../src/systems/educationFunding.js';

/* USA universities: the generic "State University" placeholder (the only
   accessible row, cutoff 60, next option 80, founded 1950 like Harvard, MIT,
   Stanford and UC Berkeley) is replaced by a real named ladder — accessible
   regional publics, flagships, selective privates. Cutoffs and fees are a
   modelled ladder, labelled as such on every row; founded is the era gate. */

const usa = UNIVERSITIES.usa;
assert.equal(COUNTRY_IDS.length, 18, 'still the existing 18 countries');
assert.equal(Object.keys(UNIVERSITIES).length, 18, 'no country added or dropped');
assert.equal(usa.length, 24, 'USA list is the full real ladder');
assert.equal(new Set(usa.map(u => u.id)).size, usa.length, 'unique ids');
assert.equal(new Set(usa.map(u => u.name)).size, usa.length, 'unique names');

/* No generic placeholder stands in for an institution. */
for (const u of usa) {
  assert.ok(!/^(state|public|private|local|national|american|united states) (university|college|academy)$/i.test(u.name), `${u.name} is a generic placeholder`);
  assert.equal(u.country, 'usa');
  assert.match(u.feeBasis, /Modelled/, `${u.name} fee is labelled modelled`);
  assert.match(u.feeBasis, /not sourced/, `${u.name} fee does not claim a source`);
  assert.ok(Number.isInteger(u.founded) && u.founded !== 1950, `${u.name} carries a real founding year, not the 1950 placeholder`);
}

/* Founding years, pinned row by row. */
const FOUNDED = {
  'Arizona State University': 1885, 'San José State University': 1857,
  'Florida International University': 1965, 'University of Houston': 1927,
  'Howard University': 1867, 'University of South Florida': 1956,
  'Drexel University': 1891, 'Pennsylvania State University': 1855,
  'Ohio State University': 1870, 'University of Florida': 1853,
  'Boston University': 1839, 'University of Texas at Austin': 1883,
  'University of California, Irvine (UC Irvine)': 1965,
  'University of California, Los Angeles (UCLA)': 1919,
  'New York University (NYU)': 1831, 'UC Berkeley': 1868,
  'University of Michigan': 1817, 'Columbia University': 1754,
  'University of Chicago': 1890, 'Harvard': 1636, 'Stanford': 1885,
  'Yale University': 1701, 'Princeton University': 1746, 'MIT': 1861,
};
for (const u of usa) assert.equal(u.founded, FOUNDED[u.name], `${u.name} founded ${FOUNDED[u.name]}`);

/* Era gate: the two 1965 institutions are absent before 1965, present from it,
   and every year of the game still offers an accessible public route. */
for (const year of [1960, 1964]) {
  const names = getUniversitiesFor('usa', year).map(u => u.name);
  assert.ok(!names.includes('Florida International University'), `no FIU in ${year}`);
  assert.ok(!names.includes('University of California, Irvine (UC Irvine)'), `no UC Irvine in ${year}`);
  assert.equal(names.length, 22, `22 USA universities in ${year}`);
}
assert.equal(getUniversitiesFor('usa', 1965).length, 24, 'both 1965 institutions open in 1965');
for (let year = 1960; year <= 2026; year++) {
  const list = getUniversitiesFor('usa', year);
  assert.ok(list.length >= 22, `${year} has a USA list`);
  assert.ok(list.every(u => u.founded <= year), `${year} offers nothing before it existed`);
  assert.ok(list.some(u => u.sector === 'public' && u.cutoff <= 65), `${year} keeps an accessible public route`);
}

/* The ladder has no cliff: sorted by cutoff, no gap over 4 points, and a
   middling score meets real choices instead of one placeholder. */
const cutoffs = usa.map(u => u.cutoff);
assert.deepEqual(cutoffs, [...cutoffs].sort((a, b) => a - b), 'listed easiest first');
for (let i = 1; i < cutoffs.length; i++) assert.ok(cutoffs[i] - cutoffs[i - 1] <= 4, `no cutoff cliff at ${cutoffs[i]}`);
for (const [score, atLeast] of [[65, 3], [70, 7], [75, 9], [80, 13]]) {
  assert.ok(usa.filter(u => u.cutoff <= score).length >= atLeast, `score ${score} meets at least ${atLeast} institutions`);
}
for (const u of usa) {
  if (u.cutoff >= 90) assert.equal(u.prestige, 10, `${u.name} prestige matches its tier`);
  if (u.cutoff < 70) assert.ok(u.prestige <= 7, `${u.name} prestige matches its tier`);
}

/* Fees form tiers, not one public price and one private price. */
const pub = usa.filter(u => u.sector === 'public'), priv = usa.filter(u => u.sector === 'private');
assert.ok(new Set(pub.map(u => u.annualTuition2026)).size >= 4, 'public fees vary by institution');
assert.ok(new Set(priv.map(u => u.annualTuition2026)).size >= 4, 'private fees vary by institution');
assert.ok(Math.max(...pub.map(u => u.annualTuition2026)) < Math.min(...priv.map(u => u.annualTuition2026)),
  'even the dearest modelled in-state public budget sits below the cheapest private one');

/* An in-state modelled budget never becomes a foreign student's price. */
const foreign = createNewLifeState({ country: 'egy', seed: 14, birthYear: 2008 });
ensureExtendedState(foreign); foreign.year = 2026;
const fiu = usa.find(u => u.id === 'usa_florida_international');
assert.ok(annualUniversityBudget(foreign, fiu, 'cs') > fiu.annualTuition2026 * 3,
  'a non-citizen is not charged the modelled in-state budget');

/* The removed placeholder id still resolves, so an existing enrolment or a
   saved choice naming it lands on a real institution instead of nowhere. */
assert.equal(canonicalUniversityId('usa_state'), 'usa_arizona_state');
assert.ok(!usa.some(u => u.id === 'usa_state'), 'the placeholder row itself is gone');
const s = createNewLifeState({ country: 'usa', seed: 14, birthYear: 2008 });
ensureExtendedState(s); s.player.age = 18; s.year = 2026;
s.education.stage = 'graduated_high'; s.education.highSchoolScore = 99; s.money.cash = 1e9;
const res = applyToUniversity(s, 'usa_state', 'cs');
assert.ok(res.ok, `legacy usa_state enrolment resolves: ${res.msg || ''}`);
assert.equal(s.education.university.name, 'Arizona State University');
assert.equal(universityCountry(s, { id: 'usa_state' }), 'usa', 'a legacy record with no country still prices as USA');

console.log('USA universities: 24 real named institutions, no generic placeholder, 1965 era gates held, modelled fees labelled, legacy usa_state id resolves to Arizona State University');
