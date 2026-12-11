// Time that costs: the week card used to print hours and charge none —
// every specialist focus was a free yearly bonus, balanced paid nothing,
// and December paid a full year to whatever was set in December. Now one
// record counts the months actually lived on each week, the block of
// hours must fit the week the job/study/care records leave, and the cost
// is on the button before the player commits.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { committedWeek, focusPreview, setWeeklyTimeFocus, accrueFocusMonth, applyFocusYear } =
  await import('../src/systems/timeBudget.js');
const { tickMegaSystemsMonthly } = await import('../src/systems/completeLifeSystems.js');

const life = () => {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1986, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 40; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { employer: 'Delta Bank', title: 'Clerk', weeklyHours: 48, startYear: 2020, monthsInRole: 12, monthsAtFirm: 60, performance: 60, workMode: 'normal' };
  S.player.vitals.health = 70; S.player.vitals.stress = 50; S.skills.fitness = 50;
  return S;
};

/* 1. the week is read off the record: a 48h Egyptian job leaves
      112 - 42 - 48 = 22 free hours, and the preview says so */
{
  const S = life();
  const week = committedWeek(S);
  assert.equal(week.work, 48);
  assert.equal(week.free, 22);
  const pv = focusPreview(S, 'wellness_longevity');
  assert.equal(pv.ok, true);
  assert.equal(pv.hoursPerWeek, 10);
  const set = setWeeklyTimeFocus(S, 'wellness_longevity');
  assert.equal(set.ok, true);
  assert.match(set.msg, /10 of your 22 free hours/);
  assert.match(set.msg, /December pays for the months/);
}

/* 2. overtime eats the evenings: the same hours cannot be spent twice.
      48 + 20 overtime leaves 2 free hours, so a 12h block is refused in
      plain words naming the week, and balanced is still there */
{
  const S = life();
  S.career.job.workMode = 'overtime';
  assert.equal(committedWeek(S).free, 2);
  const pv = focusPreview(S, 'career_surge');
  assert.equal(pv.ok, false);
  assert.match(pv.reason, /Needs 12 free hours a week; 68h of work leaves 2/);
  const set = setWeeklyTimeFocus(S, 'career_surge');
  assert.equal(set.ok, false);
  assert.equal(S.timeBudget.focus, 'balanced', 'a refused week is not half-set');
  assert.equal(setWeeklyTimeFocus(S, 'balanced').ok, true);
}

/* 3. December pays for months lived, not the December label: eleven
      balanced months and a December flip to wellness earn a twelfth of
      the wellness year (health +0 after rounding), not the full +4 */
{
  const S = life();
  for (let m = 1; m <= 11; m++) { S.month = m; accrueFocusMonth(S); }
  S.month = 12;
  assert.equal(setWeeklyTimeFocus(S, 'wellness_longevity').ok, true);
  accrueFocusMonth(S);
  const before = S.player.vitals.health;
  const months = applyFocusYear(S);
  assert.deepEqual(months, { balanced: 11, wellness_longevity: 1 });
  assert.equal(S.player.vitals.health - before, 1, 'balanced 11/12 rounds to +1, wellness 1/12 to +0');
  assert.equal(S.skills.fitness, 50, 'one month of gym is not a year of fitness');
}

/* 4. a full year lived on one week pays exactly what it always paid,
      and a split year pays each side its share — months on one thing
      are months not on another */
{
  const S = life();
  setWeeklyTimeFocus(S, 'wellness_longevity');
  for (let m = 1; m <= 12; m++) { S.month = m; accrueFocusMonth(S); }
  applyFocusYear(S);
  assert.equal(S.player.vitals.health, 74);
  assert.equal(S.skills.fitness, 54);
  assert.equal(S.player.vitals.stress, 43);

  const T = life();
  setWeeklyTimeFocus(T, 'career_surge');
  for (let m = 1; m <= 6; m++) { T.month = m; accrueFocusMonth(T); }
  setWeeklyTimeFocus(T, 'family_harmony');
  for (let m = 7; m <= 12; m++) { T.month = m; accrueFocusMonth(T); }
  const perfBefore = T.career.job.performance;
  applyFocusYear(T);
  assert.equal(T.career.job.performance - perfBefore, 3, 'six months of long hours: half of +6');
  assert.equal(T.player.vitals.stress, 53, 'and half the stress');
}

/* 5. accrual is idempotent per month and a squeezed month counts as
      balanced, flagged once — time you have not got cannot be spent */
{
  const S = life();
  setWeeklyTimeFocus(S, 'wellness_longevity');
  S.month = 3;
  assert.equal(accrueFocusMonth(S).counted, 'wellness_longevity');
  assert.equal(accrueFocusMonth(S), null, 'the same month never counts twice');
  S.career.job.workMode = 'overtime';
  S.month = 4;
  const squeezed = accrueFocusMonth(S);
  assert.equal(squeezed.counted, 'balanced');
  assert.equal(squeezed.flag, true);
  S.month = 5;
  assert.equal(accrueFocusMonth(S).flag, false, 'said once a year, not every month');
}

/* 6. care and study commit real hours off their own records */
{
  const S = life();
  S.people['kid1'] = { id: 'kid1', firstName: 'Omar', fullName: 'Omar', alive: true, age: 2, residenceCountry: 'egy' };
  S.relations.childIds = ['kid1'];
  assert.equal(committedWeek(S).care, 8);
  assert.equal(committedWeek(S).free, 14);
  S.postgrad = { active: { tier: 'masters_mba', monthsLeft: 6 }, completed: [] };
  assert.equal(committedWeek(S).study, 10);
  assert.equal(focusPreview(S, 'family_harmony').ok, false, '48h job + baby + masters leaves no 12h block');
  assert.match(focusPreview(S, 'family_harmony').reason, /8h caring for a small child/);
}

/* 7. an old save with only { focus } is migrated without guessing the
      past: accrual starts now, and the December tick through the real
      monthly path journals the year by the week */
{
  const S = life();
  S.timeBudget = { focus: 'mastery_iq' };
  S.month = 12;
  const smartsBefore = S.player.vitals.smarts;
  tickMegaSystemsMonthly(S);
  assert.equal(S.timeBudget.lastYearMonths.mastery_iq, 1, 'only December was lived on the record');
  assert.equal(S.player.vitals.smarts, smartsBefore, 'a migrated label earns no backdated year');
  assert.ok(S.journal.some(j => j.recordKind === 'focus-year' && /1 month study and money/.test(j.text)),
    'December says what the year was spent on: ' + JSON.stringify(S.journal.slice(0, 3).map(j => j.text)));
}

/* 8. under 18 and inside, the week is not the player's to allocate */
{
  const S = life();
  S.player.age = 17;
  assert.equal(setWeeklyTimeFocus(S, 'mastery_iq').ok, false);
  S.player.age = 40;
  S.legal.jail = { charge: 'theft', months: 3, monthsLeft: 2 };
  assert.equal(setWeeklyTimeFocus(S, 'wellness_longevity').ok, false);
  assert.equal(accrueFocusMonth(S), null);
}

/* 9. the card itself shows the cost before committing: free hours in
      the header, the block on the button, the lock reason in plain
      words next to a week that does not fit — nothing in a tooltip */
{
  const { renderLifeTabHtml } = await import('../src/ui/views.js');
  const S = life();
  S.career.job.workMode = 'overtime';
  const html = renderLifeTabHtml(S, {});
  assert.match(html, /How you spend your week<\/strong> · 2 free hours after 68h work/);
  assert.match(html, /Long hours <span class="muted">12h<\/span>/);
  assert.match(html, /Needs 12 free hours a week; 68h of work leaves 2/);
  assert.ok(!/data-action="set-time-focus"[^>]*title=/.test(html), 'no tooltip-only explanation');
}

console.log('time-that-costs: the week is a record — hours must fit, months are counted as lived, December pays for those months.');
