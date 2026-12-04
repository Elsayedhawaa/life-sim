/* Pay follows the role, the sector and the seniority, and age closes the posts
   that have a real ceiling. (Play-test, deploy 17.) Two audit faults: the board
   was a pay table (14 of 35 pairs sharing gross and net exactly), and age blocked
   nothing, so a 113-year-old was offered Junior Software Engineer and House Officer.
   The gate must close those without closing the door on a 55-year-old. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAvailableJobs, jobEligibility, ageGateFor } from '../src/systems/careerEducationEngine.js';
import { payShape } from '../src/systems/payShape.js';

/* v706: the game's degree ids are bare fields (the major id pushed onto a degree is
   'business', 'engineering', 'cs'), so a test that holds 'bsc_engineering' or 'mba'
   is holding a degree the game cannot issue and its counts prove nothing. */
function board(age, degrees = ['engineering', 'business']) {
  const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1980 });
  ensureExtendedState(S);
  S.player.age = age; S.year = 2020; S.month = 4;
  S.education.degrees = degrees.slice();
  return { S, jobs: listAvailableJobs(S) };
}

/* 1. Pay is no longer a table: the same rung in unrelated sectors pays differently. */
{
  const { jobs } = board(40);
  const seen = new Map();
  for (const j of jobs) { const k = String(j.monthlyGross); seen.set(k, (seen.get(k) || 0) + 1); }
  const ties = [...seen.values()].filter(n => n > 1).length;
  /* Was 11 prices shared by 46 of 77 cards. What is left is same-sector or
     sourced: two healthcare entry posts, two tech posts on the published tech
     line, and a duplicated aviation track. A sourced figure is not ours to nudge. */
  assert.ok(ties <= 6, `pay still ties across ${ties} prices on a ${jobs.length}-job board`);
  assert.ok(jobs.length >= 40, 'the board should still be a board');
  /* The two pairs the audit named must no longer price to the pound. */
  const pay = t => (jobs.find(j => t.test(j.title)) || {}).monthlyGross;
  const architect = pay(/Junior Architect/i), analyst = pay(/Junior Data Analyst/i);
  const business = pay(/Business Analyst/i), civil = pay(/Junior Civil Engineer/i);
  if (architect && analyst) assert.notEqual(architect, analyst, 'Junior Architect and Junior Data Analyst still tie');
  if (business && civil) assert.notEqual(business, civil, 'Business Analyst and Junior Civil Engineer still tie');
}

/* 2. Sector moves the number for the same track and rung, and seniority still dominates. */
{
  const base = payShape('egy', 'eng', 1, 1, 'engineering');
  const other = payShape('egy', 'eng', 1, 1, 'retail');
  assert.notEqual(base, other, 'sector must move the number');
  const senior = payShape('egy', 'eng', 1, 1.6, 'engineering');
  assert.ok(senior > base * 1.3, 'a senior rung must still outpay the sector spread');
}

/* 3. Age closes the posts with a real ceiling and says why. */
{
  /* Age 50: under the retirement age (60 in Egypt), so the 45 ceiling is the rule that fires. A 113-year-old now meets the
     board's retirement-age rule first (0031) and cannot reach it. */
  const { S, jobs } = board(50, ['bsc_engineering', 'mba', 'md']);
  const ho = jobs.find(j => /House Officer/i.test(j.title));
  assert.ok(ho, 'the house officer post should be on the board to be refused');
  const e = jobEligibility(S, ho);
  assert.equal(e.eligible, false, 'a 50-year-old must not be eligible for a first hospital post');
  const row = e.rows.find(r => r.label === 'Age');
  assert.ok(row && row.met === false && /past 45/.test(row.reason), 'the card must say why it closed');
}

/* 4. The gate does not close the door on an ordinary late-career hire. */
{
  const { S, jobs } = board(55);
  const open = jobs.filter(j => jobEligibility(S, j).eligible);
  assert.ok(open.length >= 10, `a 55-year-old should still have work to apply to, got ${open.length}`);
  /* Age is not what stops a 55-year-old: on the same card the Age row is met, and
     whatever closes it is a real requirement (degree, travel), not the year he was born. */
  const junior = jobs.find(j => /Junior Software Engineer/i.test(j.title));
  if (junior) {
    const ageRow = jobEligibility(S, junior).rows.find(r => r.label === 'Age');
    assert.equal(ageRow.met, true, '55 must not trip the age gate on a junior dev post');
    assert.ok(!jobEligibility(S, junior).blockedBy.some(r => /past \d+|stops taking applications/.test(r)), 'nothing closes that card on age');
  }
}

/* 5. The gate is a ceiling, not a band, and the ladder is stated per kind of post. */
{
  assert.equal(ageGateFor('med', 0, 'House Officer / Resident Intern').ageMax, 45);
  assert.equal(ageGateFor('eng', 0, 'Site / Graduate Engineer').ageMax, 70);
  assert.equal(ageGateFor('any', 0, 'Night Watchman').ageMax, 58);
  const { S, jobs } = board(59);
  const watch = jobs.find(j => /Watchman|Security Guard/i.test(j.title));
  if (watch) assert.equal(jobEligibility(S, watch).eligible, false, 'a physical post closes past 58');
}
