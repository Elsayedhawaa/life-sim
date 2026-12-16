/* v18: home-trained regulated degree is never sent down the foreign
   recognition route; foreign-trained still is. Property-worth journal
   lines are capped at 3 per property per life. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState, recordJournalCapped } from '../src/core/schema.js';
import { getRequiredForeignBoardForJob } from '../src/systems/careerEducationEngine.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
function life(country, degreeCountry) {
  const S = createNewLifeState({ country, birthYear: 1991, seed: 9, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 5; S.player.age = 35; S.age = 35;
  S.education.degrees = ['medicine'];
  S.education.degreeCountries = { medicine: degreeCountry };
  S.homeCountry = degreeCountry;
  return S;
}
assert.equal(getRequiredForeignBoardForJob(life('gbr', 'gbr'), 'medicine', ['medicine']), null,
  'UK-trained doctor needs no PLAB recognition in the UK');
const foreign = getRequiredForeignBoardForJob(life('gbr', 'egy'), 'medicine', ['medicine']);
assert.ok(foreign && foreign.id === 'lic_uk_plab', 'Egypt-trained doctor still needs PLAB in the UK');

const S = life('egy', 'egy');
for (let y = 2048; y <= 2060; y++) {
  S.year = y;
  recordJournalCapped(S, 'prop_worth_test', [`Modest apartment is now worth ${y} EGP.`], 'money', 3);
}
const worth = (S.journal || []).filter(j => String(j.text || j).includes('is now worth'));
assert.equal(worth.length, 3, 'property-worth journal lines capped at 3 per life');

const catalog = readFileSync(new URL('../src/systems/companyCatalog.js', import.meta.url), 'utf8');
assert.ok(catalog.includes('<h4>Staffing plan</h4>'), 'catalog team head reads Staffing plan');
const economy = readFileSync(new URL('../src/systems/economyEngine.js', import.meta.url), 'utf8');
assert.ok(economy.includes("recordJournalCapped(S, 'prop_worth_'"), 'worth writer uses the capped journal');
console.log('review-safe v18: home-trained not foreign-gated, foreign still gated, worth lines capped, Staffing plan head');
