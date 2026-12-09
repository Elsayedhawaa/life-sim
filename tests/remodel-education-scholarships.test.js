import assert from 'node:assert/strict';
import { SCHOLARSHIPS } from '../src/data/educationExtras.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { scholarshipLockReason, applyScholarship } from '../src/systems/careerEducationEngine.js';
import { enrollPostgraduateProgram, postgradScholarshipAward } from '../src/systems/completeLifeSystems.js';
import { lockReason } from '../src/ui/lockReason.js';

/* Every existing country has a named route; no new countries. */
for (const c of COUNTRY_IDS) assert.ok(SCHOLARSHIPS.some(s => s.country === c), c + ' has a named scholarship');
assert.ok(SCHOLARSHIPS.every(s => s.country === 'eu' || COUNTRY_IDS.includes(s.country)));

function grad(country, year = 2026, seed = 7) {
  const S = createNewLifeState({ seed, country, birthYear: year - 24, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.player.age = 24; S.education.degrees = ['cs']; S.education.stage = 'completed';
  S.education.academicSkill = 99; S.education.languages = ['English (C1)', 'German (B2)', 'French (B2)'];
  S.career.yearsExperience = 3; S.money.cash = 0;
  return S;
}
/* Postgraduate awards are applyable with a degree, era-gated, country-gated. */
const che = grad('che');
const eth = SCHOLARSHIPS.find(s => s.id === 'eth_esop');
assert.equal(scholarshipLockReason(che, eth), null);
assert.match(scholarshipLockReason(grad('che', 1950), SCHOLARSHIPS.find(s => s.id === 'swiss_excellence')), /Not available until 1961/);
assert.match(scholarshipLockReason(grad('egy'), eth), /not available in your current country/);
const noDegree = grad('che'); noDegree.education.degrees = [];
assert.match(scholarshipLockReason(noDegree, eth), /Needs a degree/);

/* A won postgrad award pays the fee and is spent; cash untouched. */
let won = false;
for (let seed = 1; seed < 200 && !won; seed++) {
  const S = grad('che', 2026, seed);
  const r = applyScholarship(S, 'eth_esop');
  if (r.ok) {
    won = true;
    assert.ok(postgradScholarshipAward(S));
    const cash = S.money.cash;
    const e = enrollPostgraduateProgram(S, 'masters_mba', 'scholarship');
    assert.ok(e.ok, e.msg);
    assert.equal(S.money.cash, cash);
    assert.equal(S.education.awardedScholarship, null);
    assert.match(S.postgrad.active.paidBy, /ETH Excellence/);
  }
}
assert.ok(won, 'ETH award winnable');

/* Partial award pays half; the rest must be in hand. */
const nld = grad('nld');
nld.education.awardedScholarship = { schId: 'nl_scholarship', coverage: 'partial' };
assert.equal(enrollPostgraduateProgram(nld, 'masters_mba', 'scholarship').ok, false);
nld.money.cash = 10_000_000;
assert.ok(enrollPostgraduateProgram(nld, 'masters_mba', 'scholarship').ok);

/* Trips double period: reason already ends with a full stop. */
assert.ok(!lockReason('Need cash including unpaid leave.', 'Advance the month').includes('..'));
console.log('remodel-education-scholarships ok');
