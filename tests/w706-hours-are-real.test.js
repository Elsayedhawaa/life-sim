/* v706 - THE HOURS ON THE CARD ARE THE HOURS HE WORKS. The listing printed a weekly
   figure nothing read: Egypt showed 48 on every row because 48 is the country's
   statutory week, and the month cost him nothing for it. One number now owns it: the
   contract's hours, which is the same function the listing prints, priced against the
   country's own standard week in the monthly tick. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tickCareerMonthly, listAvailableJobs, describeJobOffer, weeklyHoursForTrack } from '../src/systems/careerEducationEngine.js';
import { contractRuleFor } from '../src/data/economy.js';
import { salaryCauseRows } from '../src/systems/causeChains.js';

function employed(track, weeklyHours) {
  const S = createNewLifeState({ seed: 12, country: 'egy', birthYear: 1998 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2028; S.month = 6;
  S.career.employed = true;
  S.career.job = { title: 'T', employer: 'E', track, level: 0, monthlyGross: 9000, payIndexYear: 2028, startYear: 2028, monthsInRole: 0, monthsAtFirm: 0, performance: 60, workMode: 'normal', weeklyHours };
  S.career.trackExperience = { [track]: 3 };
  return S;
}

/* 1. The standard week costs nothing either way; a long week costs stress; a short one
   eases it. The Egyptian standard week is the law's 48. */
{
  const std = Number(contractRuleFor('egy').weeklyHours);
  assert.equal(std, 48);
  const base = employed('finance', std);
  const before = base.player.vitals.stress;
  tickCareerMonthly(base);
  assert.equal(base.player.vitals.stress, before, 'the standard week must not move stress');
  assert.equal(base.career.job.weekHours, std);

  const long = employed('medicine', 64);
  const b2 = long.player.vitals.stress;
  tickCareerMonthly(long);
  assert.ok(long.player.vitals.stress > b2, 'a 64-hour week must cost stress');
  assert.equal(long.career.job.weekHours, 64);

  const short = employed('teaching', 32);
  const b3 = short.player.vitals.stress;
  tickCareerMonthly(short);
  assert.ok(short.player.vitals.stress < b3, 'a 32-hour week must ease stress');
}

/* 2. The board prints the same number the month charges: for every listed job, the
   card's hours are the job's contracted hours. */
{
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1975 });
  ensureExtendedState(S);
  S.player.age = 40; S.year = 1997; S.month = 6;
  S.education.stage = 'graduate'; S.education.degrees = ['business'];
  S.career.employed = false; S.career.job = null;
  const std = Number(contractRuleFor('egy').weeklyHours);
  for (const j of listAvailableJobs(S)) {
    assert.equal(describeJobOffer(S, j).hoursPerWeek, weeklyHoursForTrack(j.track, std), `${j.title}: card hours are not the contract's`);
  }
  /* And the tick charges the number the card printed, not a second answer. */
  const med = listAvailableJobs(S).find(j => j.track === 'medicine');
  if (med) {
    const hours = describeJobOffer(S, med).hoursPerWeek;
    const S2 = employed('medicine', hours);
    tickCareerMonthly(S2);
    assert.equal(S2.career.job.weekHours, hours);
  }
}

/* 3. The payslip's cause rows say what the week costs, in the same numbers. */
{
  const S = employed('medicine', 64);
  tickCareerMonthly(S);
  const rows = salaryCauseRows(S) || [];
  const hoursRow = rows.find(r => r.label === 'Your hours');
  assert.ok(hoursRow, 'the payslip must explain the week');
  assert.match(hoursRow.detail, /64 hours against the 48-hour standard/);
  assert.match(hoursRow.detail, /add stress/);
}
console.log('w706 ok');
