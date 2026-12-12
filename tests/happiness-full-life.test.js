// Full-life happiness playtest, beyond the batch-5 hardship floor.
// Played before (passive lives answering cards, first choice):
//  - 18 countries born 1990 middle: mean happiness 75.2, at 90+ for 41.2%
//    of adult months (runs to 334 months), at 100 for 10.1% — boosts
//    stacked and never faded, then an old-age cliff (h70 mostly 15-58).
//  - Every NPC death cost a flat -12/-24 whatever the bond, so clustered
//    acquaintance deaths in the yearly tick could zero happiness.
//  - Burnout help added +34/+38 with a floor in one click, the free choice
//    said "reset pace" with no job, and on cooldown happiness silently
//    reset to at least 28 with no scene or journal line.
//  - A long prison sentence pinned happiness 0 / stress 100.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { settleHouseholdMonth, HAPPINESS_HIGH_SETTLE, happinessRestingFor } from '../src/systems/economyEngine.js';
import { griefHitFor, handleNpcDeath } from '../src/systems/soulEngine.js';
import { buildBurnoutScene, tickHealthAndMortalityYearly } from '../src/systems/healthDirectorEngine.js';
import { sendToPrison, tickJail } from '../src/systems/jail.js';
import { vitalCauseRows } from '../src/systems/causeChains.js';

function adult(country = 'egy', year = 2026) {
  const s = createNewLifeState({ country, seed: 7, birthYear: year - 30, familyTier: 'middle' });
  ensureExtendedState(s);
  s.player.age = 30; s.year = year; s.month = 1; s.turn = 0;
  s.money.cash = 10000000; s.money.savings = 0;
  s.career.employed = false; s.career.job = null; s.career.businesses = [];
  s.housing.mode = 'parents'; s.housing.monthlyRent = 0;
  return s;
}
const month = s => { s.turn++; s.month++; if (s.month > 12) { s.month = 1; s.year++; } settleHouseholdMonth(s); s.activeScene = null; s.sceneQueue = []; };

// 1. A peak settles: 100 fades 2/month above 90, then 1/month, stops at 70.
{
  const s = adult(); s.player.vitals.happiness = 100;
  month(s); assert.equal(s.player.vitals.happiness, 98, 'peak fades 2');
  for (let i = 0; i < 11; i++) month(s);
  assert.equal(s.player.vitals.happiness, 83, 'a year after the peak: ' + s.player.vitals.happiness);
  for (let i = 0; i < 24; i++) month(s);
  assert.equal(s.player.vitals.happiness, HAPPINESS_HIGH_SETTLE, 'settles at 70, no lower on this rule');
  assert.ok(vitalCauseRows(s, 'happiness').every(r => r.label && r.detail), 'cause rows labelled');
  s.player.vitals.happiness = 95;
  assert.ok(vitalCauseRows(s, 'happiness').some(r => /settle/i.test(r.detail)), 'high stretch explained');
}

// 1b. The resting level is the player's own life, not a flat 50 for all.
{
  const s = adult();
  assert.equal(happinessRestingFor(s), 50, 'jobless, single, healthy rests at 50');
  s.career.employed = true;
  s.people.sp1 = { id: 'sp1', firstName: 'Mona', fullName: 'Mona Adel', role: 'spouse', alive: true, rel: { affection: 85 } };
  s.relations.spouseIds = ['sp1'];
  assert.equal(happinessRestingFor(s), 58, 'work and a close marriage rest higher');
  s.player.vitals.happiness = 40;
  for (let i = 0; i < 12; i++) month(s);
  assert.equal(s.player.vitals.happiness, 58, 'recovery climbs to the personal resting level');
  s.player.vitals.health = 20;
  assert.equal(happinessRestingFor(s), 53, 'poor health lowers the resting level');
}

// 2. Grief follows the bond.
{
  assert.equal(griefHitFor({ role: 'mother', rel: { affection: 90 } }), 25, 'close mother');
  assert.equal(griefHitFor({ role: 'mother', rel: { affection: 0 } }), 14, 'estranged mother still a loss');
  assert.equal(griefHitFor({ role: 'sibling', rel: { affection: 80 } }), 12, 'close sibling');
  assert.equal(griefHitFor({ role: 'friend', rel: { affection: 50 } }), 9, 'friend');
  assert.equal(griefHitFor({ role: 'colleague', rel: { affection: 20 } }), 2, 'distant colleague is sad news, not bereavement');
  assert.equal(griefHitFor({ role: 'landlord', rel: { affection: 50 } }), 4, 'landlord');
  const s = adult(); s.player.vitals.happiness = 60; s.player.vitals.stress = 30;
  const colleague = { id: 'c1', firstName: 'Omar', fullName: 'Omar Nasser', role: 'colleague', alive: true, age: 70, residenceCountry: 'egy', relationLabel: 'colleague', rel: { affection: 20 }, career: { savingsLocal: 0 } };
  s.people.c1 = colleague;
  handleNpcDeath(s, colleague);
  assert.equal(s.player.vitals.happiness, 58, 'colleague death -2, not flat -12');
  assert.equal(s.player.vitals.stress, 31, 'stress follows the same scale');
}

// 3. Burnout: no silent bounce, help eases without a fake cure or floor.
{
  const s = adult(); s.player.vitals.happiness = 3; s.player.vitals.stress = 96; s.player.vitals.health = 85;
  s.medical.conditions = [];
  s.cooldowns['burnout_any'] = s.turn + 60;
  tickHealthAndMortalityYearly(s);
  assert.equal(s.player.vitals.happiness, 3, 'no silent reset to 28 on cooldown');
  assert.equal(s.player.vitals.stress, 96, 'no silent stress cut');
  const scene = buildBurnoutScene(s, { stageId: 'burnout_stage_1', stageTitle: 'Emotional Exhaustion & Burnout Point', fee: 200, country: 'egy' });
  assert.match(scene.choices[0].label, /practical support/, 'jobless choice does not say reset pace');
  s.player.vitals.happiness = 0; s.player.vitals.stress = 100;
  scene.choices[0].effect(s);
  assert.equal(s.player.vitals.happiness, 12, 'support +12, no floor of 38');
  assert.equal(s.player.vitals.stress, 75, 'support stress -25');
  s.player.vitals.happiness = 0; s.player.vitals.stress = 100;
  scene.choices[1].effect(s);
  assert.equal(s.player.vitals.happiness, 16, 'counselling +16, no floor of 42');
  assert.equal(s.player.vitals.stress, 70, 'counselling stress -30');
}

// 4. Prison adapts: a long sentence bites but does not pin 0/100.
{
  const s = adult(); s.player.vitals.happiness = 60; s.player.vitals.stress = 30;
  sendToPrison(s, 36, 'theft');
  for (let i = 0; i < 36; i++) tickJail(s);
  assert.equal(s.player.vitals.happiness, 15, 'prison happiness floor');
  assert.equal(s.player.vitals.stress, 90, 'prison stress ceiling');
}
console.log('happiness-full-life OK: peaks settle to 70, grief follows the bond, no silent/fake burnout cure, prison adapts');
