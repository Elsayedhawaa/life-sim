/* v705 - A TITLE BELONGS TO AN EMPLOYER THAT CAN HOLD IT (second audit pass, realism
   review). On a 1997 Egypt board a Junior Foreign Service Specialist sat at the
   Ministry of Health, a Junior Cinema Specialist at Al-Ahram, and a Solar Installer
   was open in 1997. The rule, not five corrections: the employer's own name decides,
   and a track with no employer that can hold it is not offered at all. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAvailableJobs, employerCanHold } from '../src/systems/careerEducationEngine.js';

function board(country, year, degrees = ['bsc_business']) {
  const S = createNewLifeState({ seed: 7, country, birthYear: year - 22 });
  ensureExtendedState(S);
  S.player.age = 22; S.year = year; S.month = 6;
  S.education.stage = 'graduate'; S.education.degrees = degrees.slice();
  S.career.employed = false; S.career.job = null;
  return { S, jobs: listAvailableJobs(S) };
}

/* 1. The pairing rule itself. */
{
  assert.equal(employerCanHold('Ministry of Health', 'diplomacy_policy'), false);
  assert.equal(employerCanHold('Ministry of Health', 'nursing'), true);
  assert.equal(employerCanHold('Ministry of Foreign Affairs', 'diplomacy_policy'), true);
  assert.equal(employerCanHold('Ministry of Foreign Affairs', 'nursing'), false);
  assert.equal(employerCanHold('Al-Ahram', 'media_film'), false);
  assert.equal(employerCanHold('Al-Ahram', 'media'), true);
  assert.equal(employerCanHold('New York Times', 'media_film'), false);
  assert.equal(employerCanHold('Mövenpick Resort El Sokhna', 'hospitality_luxury'), true);
  assert.equal(employerCanHold('Central Bank of Egypt', 'diplomacy_policy'), false);
  assert.equal(employerCanHold('Central Bank of Egypt', 'finance'), true);
  /* A track the rules do not touch keeps its employer: a bank can hold an analyst. */
  assert.equal(employerCanHold('Bank of America', 'finance'), true);
}

/* 2. On the board: no foreign-service post outside a foreign-affairs body, no film
   post at a newspaper, and no solar installer before 2005. */
{
  const { jobs } = board('egy', 1997);
  assert.ok(jobs.length >= 40, 'the 1997 board should still be a board');
  for (const j of jobs) {
    if (j.track === 'diplomacy_policy') assert.match(j.employer, /foreign/i, `${j.title} at ${j.employer}`);
    if (j.track === 'media_film') assert.ok(!/ahram|times|press|gazette/i.test(j.employer), `${j.title} at ${j.employer}`);
  }
  assert.ok(!jobs.some(j => j.track === 'renewable_energy'), 'a solar installer is not a 1997 post');
  const later = board('egy', 2026).jobs;
  assert.ok(later.some(j => j.track === 'renewable_energy'), 'the solar track returns when it exists');
}

/* 3. No label glued onto a rank: the four tracks that did it now use their trade's
   own ranks. */
{
  for (const country of ['egy', 'usa']) {
    for (const year of [1997, 2026]) {
      const { jobs } = board(country, year);
      for (const j of jobs) {
        assert.ok(!/^Junior .* Specialist$/.test(j.title) || !/Resort|Cinema|Foreign Service/.test(j.title), `${j.title} at ${j.employer} (${country} ${year})`);
      }
    }
  }
}
console.log('w705 ok');
