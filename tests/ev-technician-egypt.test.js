/* The EV Service Technician post and its employer. Egypt's first public EV charging station opened on 11 Feb 2018 (Ahram Online, 2018-02-11;
   Masrawy, 2018-02-11), so an Egyptian board before 2018 has no such post (the old estimate was 2012). And no employer list may name a job as a company. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAvailableJobs } from '../src/systems/careerEducationEngine.js';
function board(year, degrees = []) {
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: year - 22 });
  ensureExtendedState(S);
  S.player.age = 22; S.year = year; S.month = 6;
  S.education.stage = 'graduate'; S.education.degrees = degrees;
  S.career.employed = false; S.career.job = null; S.activeScene = null; S.sceneQueue = [];
  return listAvailableJobs(S);
}
for (const y of [2013, 2016, 2017]) assert.ok(!board(y).some((j) => j.track === 'ev_technician'), y + ': no EV service post before the first charging station');
function boardIn(country, year) {
  const S = createNewLifeState({ seed: 5, country, birthYear: year - 22 });
  ensureExtendedState(S);
  S.player.age = 22; S.year = year; S.month = 6;
  S.education.stage = 'graduate'; S.education.degrees = [];
  S.career.employed = false; S.career.job = null; S.activeScene = null; S.sceneQueue = [];
  return listAvailableJobs(S);
}
/* the Egyptian date is a country fact, not a world one: the USA keeps the 2012 estimate */
assert.ok(boardIn('usa', 2014).some((j) => j.track === 'ev_technician'), 'usa 2014: the EV service post still exists');
assert.ok(board(2019).some((j) => j.track === 'ev_technician'), '2019: the post exists');
const src = readFileSync(new URL('../src/data/megaCareerEduMedical.js', import.meta.url), 'utf8');
assert.ok(!src.includes('EV Charging Installer'), 'an installer is a job, not an employer');
console.log('ev-technician-egypt ok');
