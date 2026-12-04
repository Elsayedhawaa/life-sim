/* Batch 1 of the second audit pass, on deploy 24. Four screen faults, and one
   question the audit asked that the numbers answer instead of the screen:
   - the job card printed GROSS and NET with nothing saying where the difference
     went, while the payslip two levels down had both lines;
   - the 15-year-old study options read like tooltips ("Family covers fees; high
     academic boost, +stress");
   - the admissions option ran a school's entry index and the player's own score
     into one sentence;
   - the world-event salary line said the event names as a comma run.
   And the repeated pay pairs: each card must read its own band, so this file
   recomputes every card from its own track, rung and sector. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  listAvailableJobs, describeJobOffer, tickEducationYearly,
  getMergedCareerTracks, presentUniversityMajorPicker
} from '../src/systems/careerEducationEngine.js';
import { payShape } from '../src/systems/payShape.js';
import { eraSalary, statutoryMinMonthlyGross } from '../src/data/economy.js';
import { getCountry } from '../src/data/countries.js';
import { getUniversitiesFor } from '../src/data/institutions.js';
import { renderWorkTabHtml, renderPayslipHtml } from '../src/ui/views.js';
import { listPhrase } from '../src/core/listPhrase.js';

function life({ country = 'egy', birthYear = 1994, age = 22, year = 2016, degrees = ['bachelor'] } = {}) {
  const S = createNewLifeState({ seed: 5, country, birthYear });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 6;
  S.education.stage = 'graduate'; S.education.degrees = degrees.slice();
  S.career.employed = false; S.career.job = null;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* 1. The card says where the difference went, in the payslip's own numbers, and
   the sentence is true for every card on the board. */
{
  const S = life();
  const jobs = listAvailableJobs(S);
  assert.ok(jobs.length > 10, 'the board should have cards');
  const html = renderWorkTabHtml(S, {});
  assert.ok(html.includes('Net is what is left after'), 'the card must explain the gross/net gap');
  for (const j of jobs) {
    const p = describeJobOffer(S, j).pay;
    assert.equal(p.gross - p.net, p.incomeTax + p.socialSecurity, `${j.title}: the gap is not the two payslip lines`);
  }
  /* A job with no tax and no insurance has no gap, so it says nothing. */
  const S0 = life({ country: 'sau', age: 30, year: 2020 });
  const free = listAvailableJobs(S0).find(j => describeJobOffer(S0, j).pay.gross === describeJobOffer(S0, j).pay.net);
  if (free) {
    const p = describeJobOffer(S0, free).pay;
    assert.equal(p.incomeTax + p.socialSecurity, 0);
  }
}

/* 2. The repeated pay pairs read their own band. Recompute every card from its
   own track, rung and sector: nothing on the board is a shared default. */
{
  const S = life({ birthYear: 1976, age: 22, year: 1998 });
  const jobs = listAvailableJobs(S);
  const merged = getMergedCareerTracks(1998);
  const base = eraSalary(getCountry('egy').annualSalaryTiers2026.entry, 'egy', 1998);
  const floor = statutoryMinMonthlyGross('egy', 1998, { month: 6 });
  const shapeOf = j => {
    const tr = merged[j.track];
    const rung = tr.rungs.find(r => r.level === j.level) || tr.rungs[0];
    return payShape('egy', j.track, tr.payMult, rung.mult, tr.industry);
  };
  for (const j of jobs) {
    const own = Math.max(Math.round((base / 12) * shapeOf(j)), floor);
    assert.equal(j.monthlyGross, own, `${j.title} is not priced from its own band`);
  }
  /* The pairs the audit named: different bands, a tenth of a percent apart,
     landing on the same whole unit after rounding. Not one shared number. */
  const teacher = jobs.find(j => j.title === 'Assistant Teacher');
  const telegraph = jobs.find(j => j.title === 'Telegraph Operator');
  if (teacher && telegraph) {
    assert.equal(teacher.monthlyGross, telegraph.monthlyGross);
    assert.notEqual(shapeOf(teacher).toFixed(6), shapeOf(telegraph).toFixed(6));
    assert.ok(Math.abs(shapeOf(teacher) - shapeOf(telegraph)) < 0.002);
  }
  const teller = jobs.find(j => j.title === 'Junior Analyst / Teller');
  const analyst = jobs.find(j => j.title === 'Junior Business Analyst');
  if (teller && analyst) {
    assert.equal(teller.monthlyGross, analyst.monthlyGross);
    assert.notEqual(teller.track, analyst.track);
  }
}

/* 3. The study routine options read as choices. The funding fact is in the
   scene, where it explains why a tutor may not be on offer, not in the label. */
{
  const S = createNewLifeState({ seed: 11, country: 'egy' });
  ensureExtendedState(S);
  S.player.age = 15; S.education.stage = 'middle'; S.activeScene = null; S.sceneQueue = [];
  tickEducationYearly(S);
  assert.equal(S.activeScene.title, 'Secondary school: choose your study routine');
  const labels = S.activeScene.choices.map(c => c.label);
  for (const l of labels) {
    assert.ok(!/Family covers fees/.test(l), `tooltip in a label: ${l}`);
    assert.ok(!/;/.test(l), `semicolon run in a label: ${l}`);
  }
  assert.ok(/costs money/.test(S.activeScene.text), 'the scene must say whether a tutor can be paid for');
}

/* 4. The admissions label says the school's bar and the player's score as two
   sentences, so a 62/100 index and a 74% score cannot read as one figure. */
{
  const S = createNewLifeState({ seed: 13, country: 'egy' });
  ensureExtendedState(S);
  S.player.age = 18; S.year = 2026; S.education.stage = 'graduated_high';
  S.education.highSchoolScore = 74; S.activeScene = null; S.sceneQueue = [];
  presentUniversityMajorPicker(S, getUniversitiesFor('egy', 2026)[0]);
  const labels = S.activeScene.choices.map(c => c.label);
  for (const l of labels) assert.ok(!/budget, entry index/.test(l), `run-on label: ${l}`);
  assert.ok(labels.some(l => /\. Entry index \d+(\.\d+)?\/100 at .+\. Your score: \d+%\.$/.test(l)), 'expected the split label');
}

/* 5. A list of world events is said as a list: two names join with "and", three
   with commas and a final "and", one name stands alone. */
{
  assert.equal(listPhrase(['A']), 'A');
  assert.equal(listPhrase(['A', 'B']), 'A and B');
  assert.equal(listPhrase(['A', 'B', 'C']), 'A, B and C');
  assert.equal(listPhrase([]), '');
  const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1976 });
  ensureExtendedState(S);
  S.player.age = 22; S.year = 1998; S.month = 6;
  S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Cairo Audit Office', track: 'accounting', level: 0, monthlyGross: 2000, payIndexYear: 1998 };
  const html = renderPayslipHtml(S, S.career.job, getCountry('egy'), true);
  if (html.includes('world events last')) {
    assert.ok(html.includes('The Asian Financial Crisis and The Attack at Luxor'), 'the names must be said as a list');
    assert.ok(!/Crisis, The Attack/.test(html));
  }
}
console.log('Passed batch-1 screen copy checks.');
