/* v311 — per-country statutory retirement ages gate retireFromCareer.
   Sources pinned here: OECD Pensions at a Glance 2025 Table 3.5 (OECD rows),
   ISSA pensionable-ages database (egy/sau/uae/bra/ind), CPF Board (sgp).
   See the source block above STATUTORY_RETIREMENT_AGE in src/data/economy.js. */
import assert from 'node:assert/strict';
import { statutoryRetirementAge } from '../src/data/economy.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { retireFromCareer } from '../src/systems/careerEducationEngine.js';

// Table values
assert.equal(statutoryRetirementAge('egy', 'm'), 60, 'Egypt 60 (Law 148/2019, ISSA)');
assert.equal(statutoryRetirementAge('sau', 'm'), 58, 'Saudi 58 (GOSI, ISSA)');
assert.equal(statutoryRetirementAge('uae', 'm'), 60, 'UAE 60 (ISSA)');
assert.equal(statutoryRetirementAge('gbr', 'm'), 66, 'UK 66 (OECD)');
assert.equal(statutoryRetirementAge('usa', 'm'), 62, 'US 62 early-claim (OECD; reduction modelled in usRetirement.js)');
assert.equal(statutoryRetirementAge('deu', 'm'), 63, 'Germany 63 (OECD early)');
assert.equal(statutoryRetirementAge('can', 'm'), 60, 'Canada 60 (OECD early CPP)');
assert.equal(statutoryRetirementAge('aus', 'm'), 60, 'Australia 60 (super preservation age)');
assert.equal(statutoryRetirementAge('nld', 'm'), 67, 'Netherlands 67 (OECD)');
assert.equal(statutoryRetirementAge('fra', 'm'), 64, 'France 64 (OECD)');
assert.equal(statutoryRetirementAge('jpn', 'm'), 60, 'Japan 60 (OECD early)');
assert.equal(statutoryRetirementAge('ita', 'm'), 65, 'Italy M 65 (OECD 64.8)');
assert.equal(statutoryRetirementAge('ita', 'f'), 64, 'Italy W 64 (OECD 63.8)');
assert.equal(statutoryRetirementAge('sgp', 'm'), 65, 'Singapore 65 (CPF payout eligibility)');
assert.equal(statutoryRetirementAge('bra', 'm'), 65, 'Brazil M 65 (ISSA)');
assert.equal(statutoryRetirementAge('bra', 'f'), 62, 'Brazil W 62 (ISSA)');
assert.equal(statutoryRetirementAge('ind', 'm'), 58, 'India 58 (ISSA)');
assert.equal(statutoryRetirementAge('che', 'm'), 63, 'Switzerland M 63 (OECD early)');
assert.equal(statutoryRetirementAge('che', 'f'), 62, 'Switzerland W 62 (OECD early)');
assert.equal(statutoryRetirementAge('swe', 'm'), 63, 'Sweden 63 (OECD early)');
assert.equal(statutoryRetirementAge('tur', 'm'), 60, 'Turkiye M 60 (statutory; OECD 2024 NRA 52 is legacy EYT)');
assert.equal(statutoryRetirementAge('tur', 'f'), 58, 'Turkiye W 58');
assert.equal(statutoryRetirementAge('xyz', 'm'), 60, 'unlisted country falls back to the 60 game default');

// Gate behaviour: an Egyptian man is blocked at 59, allowed at 60; a Brit is blocked at 60.
function lifeAt(country, age, gender) {
  const S = createNewLifeState({ country, seed: 4, familyTier: 'middle', birthYear: 1960, age: 0, gender });
  ensureExtendedState(S);
  S.year = 1960 + age;
  S.player.age = age;
  S.player.gender = gender;
  S.career.employed = true;
  S.career.job = { title: 'Clerk', employer: 'Test Co', monthlyGross: 5000 };
  S.career.yearsExperience = 30;
  return S;
}
const egy59 = lifeAt('egy', 59, 'm');
assert.equal(retireFromCareer(egy59).ok, false, 'Egyptian man blocked at 59');
assert.match(retireFromCareer(egy59).msg, /60/, 'message names the country age');
const egy60 = lifeAt('egy', 60, 'm');
assert.equal(retireFromCareer(egy60).ok, true, 'Egyptian man retires at 60');
assert.equal(egy60.career.retired, true);
const gbr60 = lifeAt('gbr', 60, 'm');
assert.equal(retireFromCareer(gbr60).ok, false, 'Brit blocked at 60 (UK age is 66)');
const braW62 = lifeAt('bra', 62, 'f');
assert.equal(retireFromCareer(braW62).ok, true, 'Brazilian woman retires at 62');
const braM62 = lifeAt('bra', 62, 'm');
assert.equal(retireFromCareer(braM62).ok, false, 'Brazilian man blocked at 62 (his age is 65)');
console.log('v311 retirement-age OK');
