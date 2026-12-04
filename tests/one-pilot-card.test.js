/* "Pilot / Aviation" and "Commercial Airline Pilot & Captaincy" are one trade entered twice in the data. The v625 dedupe hid the twin only when both
   landed on one employer, so Egypt 2026 printed First Officer at Nile Air and First Officer at EgyptAir, both 20,563. One pilot card per board. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAvailableJobs } from '../src/systems/careerEducationEngine.js';
for (const [country, year] of [['egy', 2026], ['egy', 2021], ['usa', 2026], ['gbr', 2026]]) {
  const S = createNewLifeState({ seed: 5, country, birthYear: year - 22 });
  ensureExtendedState(S);
  S.player.age = 22; S.year = year; S.month = 6;
  S.education.stage = 'graduate'; S.education.degrees = ['bachelor'];
  S.career.employed = false; S.career.job = null; S.activeScene = null; S.sceneQueue = [];
  const pilots = listAvailableJobs(S).filter((j) => j.track === 'aviation' || j.track === 'aviation_pilot');
  assert.ok(pilots.length <= 1, country + year + ': ' + pilots.length + ' pilot cards: ' + pilots.map((j) => j.track + ' ' + j.title + ' ' + j.employer + ' ' + j.monthlyGross).join('; '));
  /* the player already on the twin track keeps their own listing */
  S.career.trackExperience = { aviation_pilot: 3 };
  assert.ok(listAvailableJobs(S).some((j) => j.track === 'aviation_pilot'), country + year + ': a player on aviation_pilot still sees it');
}
console.log('one-pilot-card ok');
