// Side gigs and the creator channel commit real hours in the week
// record. Before this, a 20h/week gig beside a 48h job and a monthly
// creator publish both took no time at all: a specialist week stacked
// on top of the same evenings, and December paid it in full. Now the
// hours are stamped on the gig / channel record the month they are
// worked, the specialist button locks in plain words when they do not
// fit, a month already counted is re-counted as balanced at the deed,
// and December pays for the months actually lived. Modelled hours are
// labelled modelled wherever they are printed.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { committedWeek, focusPreview, setWeeklyTimeFocus, accrueFocusMonth, applyFocusYear, CREATOR_PUBLISH_HOURS_PER_WEEK } =
  await import('../src/systems/timeBudget.js');
const { evaluateGig, takeSideOrStudentGig, growCreatorOrExpertChannel } =
  await import('../src/systems/completeLifeSystems.js');

const life = () => {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1986, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 40; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { employer: 'Delta Bank', title: 'Clerk', weeklyHours: 48, startYear: 2020, monthsInRole: 12, monthsAtFirm: 60, performance: 60, workMode: 'normal' };
  S.player.vitals.health = 70; S.player.vitals.stress = 50; S.skills.fitness = 50;
  return S;
};
/* A real gig off the data whose hours squeeze a 10h block out of the
   22 free hours a 48h job leaves (needs more than 12h). */
const squeezingGig = (S) => {
  for (let idx = 0; idx < 200; idx++) {
    const ev = evaluateGig(S, 'parttime', idx);
    if (ev.available && ev.hoursPerWeek > 12) return { idx, ev };
  }
  throw new Error('no available squeezing gig in the data');
};

/* 1. the gig's hours are on its record, lock the specialist week in
      plain words, and re-count a month already accrued as balanced —
      the gig is over by next month's accrual, so the deed is the only
      moment this month can be told the truth */
{
  const S = life();
  assert.equal(committedWeek(S).free, 22);
  assert.equal(setWeeklyTimeFocus(S, 'wellness_longevity').ok, true);
  assert.equal(accrueFocusMonth(S).counted, 'wellness_longevity');
  const { idx, ev } = squeezingGig(S);
  assert.ok(ev.risks.some(r => /leave no room for your health and sleep week this month/.test(r) && /\(modelled\)/.test(r)),
    'the gig card warns before the player commits: ' + JSON.stringify(ev.risks));
  const took = takeSideOrStudentGig(S, 'parttime', idx);
  assert.equal(took.ok, true, took.msg);
  assert.match(took.msg, /counts as a balanced week/);
  assert.equal(S.career.gigs.active.hoursPerWeek, ev.hoursPerWeek, 'hours read off the gig record');
  assert.equal(S.career.gigs.active.year, 2026);
  assert.equal(S.career.gigs.active.month, 1);
  const week = committedWeek(S);
  assert.equal(week.gig, ev.hoursPerWeek);
  assert.equal(week.free, 22 - ev.hoursPerWeek);
  assert.deepEqual(S.timeBudget.monthsThisYear, { balanced: 1 }, 'January was spent on the gig, not on health and sleep');
  const pv = focusPreview(S, 'family_harmony');
  assert.equal(pv.ok, false, 'a 12h block does not fit beside the gig');
  assert.match(pv.reason, new RegExp(`${ev.hoursPerWeek}h of a side gig this month \\(modelled\\)`));
  assert.equal(setWeeklyTimeFocus(S, 'family_harmony').ok, false);
  assert.equal(S.timeBudget.focus, 'wellness_longevity', 'a refused week is not half-set; the label waits for a month that fits');

  /* 2. next month the gig is finished and commits nothing */
  S.month = 2;
  assert.equal(committedWeek(S).gig, 0);
  assert.equal(committedWeek(S).free, 22);
  assert.equal(accrueFocusMonth(S).counted, 'wellness_longevity');
  assert.deepEqual(S.timeBudget.monthsThisYear, { balanced: 1, wellness_longevity: 1 });
}

/* 3. publishing commits modelled hours for that month only; the back
      catalogue earning next month commits nothing */
{
  const S = life();
  setWeeklyTimeFocus(S, 'wellness_longevity');
  accrueFocusMonth(S);
  const pub = growCreatorOrExpertChannel(S, 'tech_finance');
  assert.equal(pub.ok, true, pub.msg);
  assert.match(pub.msg, new RegExp(`about ${CREATOR_PUBLISH_HOURS_PER_WEEK}h a week this month \\(modelled\\)`));
  assert.equal(S.creatorChannel.lastPublished.hoursPerWeek, CREATOR_PUBLISH_HOURS_PER_WEEK);
  assert.equal(committedWeek(S).creator, CREATOR_PUBLISH_HOURS_PER_WEEK);
  assert.equal(committedWeek(S).free, 22 - CREATOR_PUBLISH_HOURS_PER_WEEK);
  assert.deepEqual(S.timeBudget.monthsThisYear, { wellness_longevity: 1 },
    '5 modelled hours still leave room for the 10h block, so January still counts');
  S.month = 2;
  assert.ok(S.creatorChannel.followers > 0 && S.creatorChannel.monthlyIncomeLocal > 0, 'the channel still earns');
  assert.equal(committedWeek(S).creator, 0, 'but a month with no publish takes no time');
}

/* 4. gig and publish together: the lock reason names both, modelled */
{
  const S = life();
  growCreatorOrExpertChannel(S, 'lifestyle_food');
  const { idx, ev } = squeezingGig(S);
  assert.equal(takeSideOrStudentGig(S, 'parttime', idx).ok, true);
  const week = committedWeek(S);
  assert.equal(week.free, Math.max(0, 22 - ev.hoursPerWeek - CREATOR_PUBLISH_HOURS_PER_WEEK));
  const pv = focusPreview(S, 'wellness_longevity');
  assert.equal(pv.ok, false);
  assert.match(pv.reason, /h of a side gig this month \(modelled\)/);
  assert.match(pv.reason, /h publishing on your creator channel this month \(modelled\)/);
  assert.equal(focusPreview(S, 'balanced').ok, true, 'balanced is always there');
}

/* 5. December pays the months lived: eleven wellness months and a
      December spent on a gig pay eleven twelfths, not the year */
{
  const S = life();
  setWeeklyTimeFocus(S, 'wellness_longevity');
  for (let m = 1; m <= 11; m++) { S.month = m; accrueFocusMonth(S); }
  S.month = 12;
  const { idx } = squeezingGig(S);
  assert.equal(takeSideOrStudentGig(S, 'parttime', idx).ok, true);
  assert.equal(accrueFocusMonth(S).counted, 'balanced', 'December on a gig is not a health-and-sleep month');
  S.player.vitals.stress = 50;
  const months = applyFocusYear(S);
  assert.deepEqual(months, { wellness_longevity: 11, balanced: 1 });
  assert.equal(S.player.vitals.stress, 44, 'eleven twelfths of -7 rounds to -6, not the full year');
  /* the year is closed once December has paid: a publish after that
     re-counts nothing and claims nothing */
  const pub = growCreatorOrExpertChannel(S, 'tech_finance');
  assert.equal(pub.ok, true, pub.msg);
  assert.ok(!/counts as a balanced week/.test(pub.msg));
  assert.deepEqual(S.timeBudget.monthsThisYear, {});
}

/* 6. an old save is not guessed at: a cooldown and channel income with
      no stamped hours commit nothing */
{
  const S = life();
  S.cooldowns['side_gig_2026_1'] = 999999;
  S.cooldowns['creator_post_2026_1'] = 999999;
  S.creatorChannel.followers = 50000;
  S.creatorChannel.monthlyIncomeLocal = 1000;
  assert.equal(committedWeek(S).gig, 0);
  assert.equal(committedWeek(S).creator, 0);
  assert.equal(committedWeek(S).free, 22);
}

/* 7. the screens say it: the week header names the gig hours modelled
      beside the lock, and the creator card prices publishing in time
      before the player commits */
{
  const { renderLifeTabHtml, renderWorkTabHtml } = await import('../src/ui/views.js');
  const S = life();
  const { idx, ev } = squeezingGig(S);
  takeSideOrStudentGig(S, 'parttime', idx);
  const html = renderLifeTabHtml(S, {});
  assert.match(html, new RegExp(`${ev.hoursPerWeek}h side gig this month \\(modelled\\)`));
  assert.match(html, /h of a side gig this month \(modelled\) leaves/);
  const gigs = renderWorkTabHtml(S, { workSub: 'gigs' });
  assert.match(gigs, new RegExp(`Publishing takes about ${CREATOR_PUBLISH_HOURS_PER_WEEK} hours a week in the month you publish \\(modelled\\)`));
}

console.log('gig/creator hours: stamped on their own records for the month worked, specialist weeks lock when they do not fit, December pays the months lived.');
