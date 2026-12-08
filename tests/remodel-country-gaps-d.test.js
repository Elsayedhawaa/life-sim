/* country-gaps-d: employer founding rows for well-known post-1960 firms that leaked into early
   eras, an explicit unknown list for every other pool name, tech-niche era gates, and
   availableFrom on the six internships that had none. Counts are recounted live from the pools
   employerCandidates and employerSeedMap compose: EMPLOYERS, V1_COMPANIES_BY_COUNTRY and
   EXTRA_REAL_COMPANIES. Before this pass: 1,169 pool names, 424 founding rows, 745 names with no
   row (599 of them reachable through at least one ungated pool entry). After: 458 rows and 711
   named unknowns (565 unverified, 146 gated in the pool data itself). */
import assert from 'node:assert/strict';
import { EMPLOYERS } from '../src/data/institutions.js';
import { V1_COMPANIES_BY_COUNTRY, EXTRA_REAL_COMPANIES } from '../src/data/megaCareerEduMedical.js';
import { EMPLOYER_FOUNDED, EMPLOYER_FOUNDED_UNKNOWN, EMPLOYER_FOUNDED_UNKNOWN_COUNT, employerFoundedYear } from '../src/data/employerFounded.js';
import { employerSeedMap } from '../src/systems/npcCompanies.js';
import { TECH_NICHES, techAction, renderTech, initTech } from '../src/systems/techStartup.js';
import { INTERNSHIPS } from '../src/data/educationExtras.js';
import { internshipLockReason } from '../src/systems/careerEducationEngine.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';

/* 1. Employer pools: every name is accounted for exactly once. */
const pool = new Map(); /* name -> { ungated, gated } pool-entry counts */
const addName = (name, poolYear) => {
  if (!name) return;
  if (!pool.has(name)) pool.set(name, { ungated: 0, gated: 0 });
  pool.get(name)[poolYear ? 'gated' : 'ungated']++;
};
for (const tracks of Object.values(EMPLOYERS)) for (const list of Object.values(tracks)) for (const n of list) addName(typeof n === 'string' ? n : n?.name, null);
for (const sectors of Object.values(V1_COMPANIES_BY_COUNTRY)) for (const list of Object.values(sectors)) for (const c of list) addName(typeof c === 'string' ? c : c?.name, typeof c === 'object' ? (c.founded || c.availableFrom || null) : null);
for (const c of EXTRA_REAL_COMPANIES) addName(c.name, c.founded || c.availableFrom || null);

assert.equal(pool.size, 1169, 'pool names recounted');
assert.equal(EMPLOYER_FOUNDED.length, 458, 'founding rows after adding 34');
assert.equal(new Set(EMPLOYER_FOUNDED.map(r => r[0])).size, EMPLOYER_FOUNDED.length, 'no duplicate founding rows');
assert.equal(EMPLOYER_FOUNDED_UNKNOWN_COUNT, EMPLOYER_FOUNDED_UNKNOWN.length);
assert.equal(EMPLOYER_FOUNDED_UNKNOWN.length, 711, 'named unknowns after the pass');
const unknownByName = new Map(EMPLOYER_FOUNDED_UNKNOWN);
assert.equal(unknownByName.size, EMPLOYER_FOUNDED_UNKNOWN.length, 'no duplicate unknowns');
let unverified = 0, gatedInPool = 0;
for (const [name, reason] of EMPLOYER_FOUNDED_UNKNOWN) {
  assert.ok(pool.has(name), `${name} is in a pool`);
  assert.equal(employerFoundedYear(name), null, `${name} has no founding row`);
  assert.ok(['unverified', 'gated-in-pool'].includes(reason), `${name} reason ${reason}`);
  if (reason === 'unverified') { unverified++; assert.ok(pool.get(name).ungated > 0, `${name} unverified means an ungated pool entry exists`); }
  else { gatedInPool++; assert.equal(pool.get(name).ungated, 0, `${name} gated-in-pool means every pool entry carries a year`); }
}
assert.equal(unverified, 565);
assert.equal(gatedInPool, 146);
for (const name of pool.keys()) {
  assert.ok(employerFoundedYear(name) !== null || unknownByName.has(name), `${name} is accounted for`);
  assert.ok(!(employerFoundedYear(name) !== null && unknownByName.has(name)), `${name} is not in both lists`);
}

/* The 34 added rows, grouped as in employerFounded.js, each gated in the seed map. */
const ADDED = {
  /* tech, industrial and BPO */
  ABB: [1988, 'che'], Datacom: [1965, 'aus'], 'GE Vernova': [2024, 'usa'], 'Lockheed Martin': [1995, 'usa'],
  'Majorel Egypt': [2019, 'egy'], Prysmian: [2005, 'ita'], Safran: [2005, 'fra'], Sembcorp: [1998, 'sgp'],
  Keppel: [1968, 'sgp'], Transcosmos: [1966, 'jpn'], 'Sutherland Egypt': [1986, 'egy'], 'Xceed (Telecom Egypt)': [2001, 'egy'],
  /* Gulf */
  'Aldar Properties': [2004, 'uae'], 'Damac Properties': [2002, 'uae'], 'Emaar Properties': [1997, 'uae'],
  Nakheel: [2000, 'uae'], Alfanar: [1976, 'sau'], 'Public Investment Fund (PIF) Advisory': [1971, 'sau'],
  /* Egypt */
  'Novartis Egypt': [1996, 'egy'], 'Sanofi Egypt': [1973, 'egy'], 'Hikma Egypt': [1978, 'egy'],
  'Talaat Moustafa Group': [1970, 'egy'],
  /* airlines, aerospace and defence */
  Airbus: [1970, 'deu'], Embraer: [1969, 'bra'], ASELSAN: [1975, 'tur'], 'TUSAŞ': [1973, 'tur'],
  /* banks and law */
  ANZ: [1970, 'aus'], NAB: [1982, 'aus'], 'Loyens & Loeff': [1999, 'nld'], 'Mannheimer Swartling': [1990, 'swe'],
  'Bär & Karrer': [1969, 'che'], 'Mattos Filho': [1992, 'bra'],
  /* retail and education */
  Jumbo: [1979, 'nld'], 'NIT Trichy': [1964, 'ind'],
};
assert.equal(Object.keys(ADDED).length, 34);
for (const [name, [year, country]] of Object.entries(ADDED)) {
  assert.equal(employerFoundedYear(name), year, name);
  assert.ok(!(name in employerSeedMap(country, year - 1)), `${name} not seeded in ${country} ${year - 1}`);
  assert.ok(name in employerSeedMap(country, year), `${name} seeded in ${country} ${year}`);
}
/* Egypt is otherwise unchanged: a pre-1960 Egyptian employer stays ungated. */
assert.equal(employerFoundedYear('Banque Misr'), null);

/* 2. Tech niches: modelled era bounds gate a new choice, never an existing one. */
const NICHE_YEARS = { games: 1975, fintech: 1980, marketplace: 1995, saas: 1999, social: 2004, apps: 2008, ai: 2015 };
assert.deepEqual(Object.keys(TECH_NICHES).sort(), Object.keys(NICHE_YEARS).sort());
for (const [id, year] of Object.entries(NICHE_YEARS)) {
  assert.equal(TECH_NICHES[id].availableFrom, year, id);
  assert.match(TECH_NICHES[id].basis, /^estimate:/, `${id} basis is labelled modelled`);
}
function techBiz(year) {
  const S = createNewLifeState({ country: 'usa', seed: 7 });
  ensureExtendedState(S); S.year = year; S.month = 1; S.player.age = 30; S.money.cash = 1e7;
  const launched = createBusiness(S, 'tech_founder', 'Era Labs', { mode: 'full_time' });
  const b = launched.biz || { id: 'b1', name: 'Era Labs', country: 'usa', staff: [] };
  if (!b.tech) initTech(S, b);
  return { S, b };
}
for (const [id, year] of Object.entries(NICHE_YEARS)) {
  const early = techBiz(year - 1);
  const refused = techAction(early.S, early.b, 'niche', id);
  assert.equal(refused.ok, false, `${id} refused in ${year - 1}`);
  assert.match(refused.msg, new RegExp(`not available until ${year}`), `${id} refusal names the year`);
  assert.equal(early.b.tech.niche, null, `${id} refusal commits nothing`);
  const atYear = techBiz(year);
  assert.equal(techAction(atYear.S, atYear.b, 'niche', id).ok, true, `${id} accepted in ${year}`);
  assert.equal(atYear.b.tech.niche, id);
}
/* The product list locks a too-early niche with its year and leaves an open one buildable. */
{
  const { S, b } = techBiz(1990);
  const html = renderTech(S, b, 'products');
  assert.match(html, /AI workflow tools[\s\S]*?Not available until 2015/);
  assert.match(html, /data-value="ai" disabled/);
  assert.match(html, /data-value="games" >/);
  assert.match(html, /Premium games<\/strong><p>Co-op strategy game · One-time sales<\/p>/);
}
/* A save that already chose a niche keeps working before its year: no re-gating. */
{
  const { S, b } = techBiz(1990);
  b.tech.niche = 'ai'; b.tech.product = TECH_NICHES.ai.product; b.tech.stage = 'ready';
  assert.equal(techAction(S, b, 'release', '').ok, true, 'existing ai niche still releases in 1990');
  assert.match(renderTech(S, b, 'products'), /Document assistant/);
}

/* 3. Internships: all fourteen carry availableFrom; the lock reason names the year. */
const INTERN_YEARS = { un_intern: 1960, mcit_intern: 1999, unpaid_ngo: 1960, hospital_imtyaz: 1960, goldman_intern: 1960, airbus_intern: 1970 };
assert.equal(INTERNSHIPS.length, 14);
for (const intn of INTERNSHIPS) assert.ok(Number.isInteger(intn.availableFrom), `${intn.id} has availableFrom`);
for (const [id, year] of Object.entries(INTERN_YEARS)) {
  const intn = INTERNSHIPS.find(i => i.id === id);
  assert.equal(intn.availableFrom, year, id);
  assert.equal(internshipLockReason({ year: year - 1 }, intn), `Not available until ${year}`, `${id} lock reason before ${year}`);
  assert.doesNotMatch(String(internshipLockReason({ year, country: intn.country, education: {} }, intn)), /Not available until/, `${id} era gate opens in ${year}`);
}
console.log('PASS remodel-country-gaps-d: 1169 pool names = 458 founding rows + 711 named unknowns (565 unverified, 146 gated-in-pool); 34 added rows gated; 7 tech niches era-gated; 6 internships dated');
