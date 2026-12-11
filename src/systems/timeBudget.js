/* ============================================================================
   TIME THAT COSTS — how you spend your week is a real allocation, not a
   label. One record (S.timeBudget) every screen reads:

     { focus, focusSince: {year, month}, accrualYear,
       monthsThisYear: { <focusId>: months lived under it this year },
       lastAccruedMonthIndex }

   Before this, the week card printed hours in its labels ("62h Work",
   "14h Wellness") and charged none of them: every specialist mode was a
   free yearly bonus, balanced was strictly worse than all of them, the
   explanation hid in a tooltip, and December paid the full year to
   whatever focus was set in December — flip to wellness in the last
   month, collect a year of health. A 68-hour overtime week in Egypt
   could also stack "long hours" on top, the same evenings counted twice.

   Now:
   - Committed hours come off the records that already own them: work is
     managementCapacityInfo's workloadHours (job pace + the business
     hours actually allocated, the one week ledger), study is the
     enrolment record, care is a child under six living in your country,
     a side gig is the gig record stamped the month it is worked
     (S.career.gigs.active), and a creator channel is its last-published
     stamp (S.creatorChannel.lastPublished). No second hours
     computation, no country fallback. A gig or a publish commits its
     hours for that month only: next month the gig is finished and the
     channel's back catalogue earns without the player, so neither
     locks the week for ever. An old save whose cooldown says a gig was
     worked but whose record carries no hours is not guessed at.
   - A specialist focus is a block of free hours a week. If the week has
     not got them, the button is locked and says why, in plain words,
     before the player commits. Balanced spreads whatever is left, so it
     is always available — and it now pays a small all-round return
     instead of nothing.
   - Months are accrued as they are lived (one per monthly tick,
     idempotent per month). December pays each focus for the months
     actually spent on it: months on one thing are months not on
     another, which is the trade-off. A month where the chosen block no
     longer fits the week (overtime started, a baby arrived) counts as
     balanced, and the journal says so once that year — time you have
     not got cannot be spent, and it never fails silently.
   - Old saves carry only { focus }. The past is not guessed: accrual
     starts the month this record first ticks, so a migrated save earns
     December's return only for months lived after the migration.

   GAME DESIGN (modelled, not sourced): a waking week is 112 hours
   (16 x 7; sleep is not the player's to allocate here) and 42 of them
   go on meals, commute and chores before any choice is made. Study
   blocks: university 25h, postgraduate alongside life 10h. Care: 8h a
   week per child under six at home, capped at 16 — a spouse, family
   and paid help carry the rest, which is why it is not 40. Side-gig
   hours are the gig data's own typed hoursPerWeek (cash work: its
   8 paid days spread over the month) and publishing a creator post is
   5h a week for that month (about 20 hours scripting, filming and
   editing one monthly post). Both are modelled hours and the screens
   that print them say so.
   ========================================================================== */

import { clamp } from '../core/rng.js';
import { monthIndex } from '../core/monthIndex.js';
import { managementCapacityInfo } from './businessCapacity.js';

export const WAKING_HOURS_PER_WEEK = 112;
export const ESSENTIAL_HOURS_PER_WEEK = 42;
/* Modelled, not sourced: one monthly creator publish, about 20 hours
   across the month. Stamped onto the channel record when published, so
   committedWeek reads the record, not this constant. */
export const CREATOR_PUBLISH_HOURS_PER_WEEK = 5;

/* hoursPerWeek: the deliberate block the mode takes from free time.
   balanced takes no fixed block — it spreads what is left.
   year: the full-year return at twelve months lived, the same
   magnitudes the December tick always paid, now earned by the month. */
export const WEEKLY_FOCUS_MODES = [
  { id: 'balanced', label: 'Balanced week', hoursPerWeek: 0,
    gives: 'a little of everything: health, mood, calm',
    year: { health: 1, happiness: 1, stress: -2 } },
  { id: 'career_surge', label: 'Long hours', hoursPerWeek: 12,
    gives: 'standing at work and people who know your name, at the cost of stress',
    year: { performance: 6, wasta: 3, stress: 6 } },
  { id: 'wellness_longevity', label: 'Health and sleep', hoursPerWeek: 10,
    gives: 'health, fitness and calm',
    year: { health: 4, fitness: 4, stress: -7 } },
  { id: 'family_harmony', label: 'Present at home', hoursPerWeek: 12,
    gives: 'closer spouse and children, and a happier house',
    year: { happiness: 4, familyDevotion: 2, affection: 3 } },
  { id: 'mastery_iq', label: 'Study and money', hoursPerWeek: 10,
    gives: 'smarts, money sense and ideas',
    year: { smarts: 3, financialIq: 4, creativity: 3 } }
];

export function focusMode(focusId) {
  return WEEKLY_FOCUS_MODES.find(m => m.id === focusId) || WEEKLY_FOCUS_MODES[0];
}

export function ensureTimeBudget(S) {
  if (!S.timeBudget || typeof S.timeBudget !== 'object') S.timeBudget = {};
  const tb = S.timeBudget;
  tb.focus = focusMode(tb.focus).id;
  if (!tb.monthsThisYear || typeof tb.monthsThisYear !== 'object') tb.monthsThisYear = {};
  if (!Number.isFinite(tb.accrualYear)) tb.accrualYear = S.year;
  if (!Number.isFinite(tb.lastAccruedMonthIndex)) tb.lastAccruedMonthIndex = null;
  if (!tb.focusSince || !Number.isFinite(tb.focusSince.year)) {
    tb.focusSince = { year: S.year, month: S.month };
  }
  return tb;
}

/* The week already spoken for, off the records that own each part. */
export function committedWeek(S) {
  const work = managementCapacityInfo(S).workloadHours;
  const study = S.education?.stage === 'university' ? 25
    : S.postgrad?.active ? 10 : 0;
  const smallAtHome = (S.relations?.childIds || [])
    .map(id => S.people?.[id])
    .filter(p => p && p.alive && (Number(p.age) || 0) < 6 && p.residenceCountry === S.country)
    .length;
  const care = Math.min(16, smallAtHome * 8);
  /* This month's gig / publish only, off their own records. A stamp
     from another month commits nothing now, and a record with no
     stamped hours commits nothing either — the past is not guessed. */
  const thisMonthHours = (rec) => (rec && rec.year === S.year && rec.month === S.month)
    ? Math.max(0, Number(rec.hoursPerWeek) || 0) : 0;
  const gigRec = S.career?.gigs?.active;
  const gig = thisMonthHours(gigRec);
  const creatorRec = S.creatorChannel?.lastPublished;
  const creator = thisMonthHours(creatorRec);
  const committed = work + study + care + gig + creator;
  const free = Math.max(0, WAKING_HOURS_PER_WEEK - ESSENTIAL_HOURS_PER_WEEK - committed);
  return {
    work, study, care, gig, creator, committed, free,
    gigLabel: gig ? (gigRec.label || null) : null,
    creatorLabel: creator ? (creatorRec.niche || null) : null
  };
}

function inJail(S) {
  return (Number(S.legal?.jail?.monthsLeft) || 0) > 0;
}

/* What choosing this mode costs and whether the week can pay it — the
   same answer the button, the refusal and the monthly accrual read. */
export function focusPreview(S, focusId) {
  const mode = focusMode(focusId);
  const week = committedWeek(S);
  const base = { mode, week, hoursPerWeek: mode.hoursPerWeek };
  if ((Number(S.player?.age) || 0) < 18) {
    return { ...base, ok: false, reason: 'Your week is school and home until 18. This choice starts then.' };
  }
  if (inJail(S)) {
    return { ...base, ok: false, reason: 'Inside, the week is not yours to spend.' };
  }
  if (mode.hoursPerWeek > week.free) {
    const parts = [
      week.work ? `${week.work}h of work` : null,
      week.study ? `${week.study}h of study` : null,
      week.care ? `${week.care}h caring for a small child` : null,
      week.gig ? `${week.gig}h of a side gig this month (modelled)` : null,
      week.creator ? `${week.creator}h publishing on your creator channel this month (modelled)` : null
    ].filter(Boolean).join(', ');
    return {
      ...base, ok: false,
      reason: `Needs ${mode.hoursPerWeek} free hours a week; ${parts || 'your week'} leaves ${week.free}. Ease the week first.`
    };
  }
  return { ...base, ok: true, reason: null };
}

export function setWeeklyTimeFocus(S, focusId) {
  const tb = ensureTimeBudget(S);
  const mode = focusMode(focusId);
  if (mode.id === tb.focus) {
    return { ok: true, msg: `Your week is already set to ${mode.label.toLowerCase()}.` };
  }
  const preview = focusPreview(S, mode.id);
  if (!preview.ok) return { ok: false, msg: preview.reason };
  tb.focus = mode.id;
  tb.focusSince = { year: S.year, month: S.month };
  const cost = mode.hoursPerWeek
    ? `${mode.hoursPerWeek} of your ${preview.week.free} free hours a week`
    : 'whatever free time the week leaves, spread around';
  return {
    ok: true,
    msg: `Week set to ${mode.label.toLowerCase()}: ${cost}, for ${mode.gives}. It counts from this month; December pays for the months you actually live it.`
  };
}

/* One month lived under the current focus. Idempotent per month index,
   so a re-run tick can never count a month twice. Returns the focus the
   month counted as, or null when nothing was accrued. A month whose
   chosen block no longer fits counts as balanced and is flagged once a
   year (flaggedYear) for the caller to journal in plain words. */
export function accrueFocusMonth(S) {
  if ((Number(S.player?.age) || 0) < 18 || inJail(S)) return null;
  const tb = ensureTimeBudget(S);
  const idx = monthIndex(S.year, S.month);
  if (tb.lastAccruedMonthIndex === idx) return null;
  if (tb.accrualYear !== S.year) {
    tb.accrualYear = S.year;
    tb.monthsThisYear = {};
    tb.flaggedYear = null;
  }
  tb.lastAccruedMonthIndex = idx;
  let counted = tb.focus;
  let squeezed = false;
  if (!focusPreview(S, counted).ok) { counted = 'balanced'; squeezed = true; }
  tb.lastCountedFocus = counted;
  tb.monthsThisYear[counted] = (tb.monthsThisYear[counted] || 0) + 1;
  const flag = squeezed && tb.flaggedYear !== S.year;
  if (flag) tb.flaggedYear = S.year;
  return { counted, squeezed, flag, monthsThisYear: { ...tb.monthsThisYear } };
}

/* A gig worked or a post published part-way through a month the tick
   has already accrued: the month is not finished, so if the new hours
   leave no room for the block that month counted as, that month is
   re-counted as balanced there and then, at the deed. Without this a
   one-month gig could never squeeze anything — by next month's accrual
   the gig is over, and December would pay a specialist month that was
   spent working evenings. Only the current month, only if it was
   accrued on the record (lastCountedFocus — an old save without it is
   not guessed at), and only while the year's ledger is still open:
   after December has paid, the year is closed and nothing is clawed
   back. Returns what changed, or null when nothing did. */
export function reclassifyCurrentMonthIfSqueezed(S) {
  if ((Number(S.player?.age) || 0) < 18 || inJail(S)) return null;
  const tb = ensureTimeBudget(S);
  if (tb.accrualYear !== S.year) return null;
  if (tb.lastAccruedMonthIndex !== monthIndex(S.year, S.month)) return null;
  const counted = tb.lastCountedFocus;
  if (!counted || counted === 'balanced') return null;
  if (!(tb.monthsThisYear[counted] > 0)) return null;
  if (focusPreview(S, counted).ok) return null;
  tb.monthsThisYear[counted] -= 1;
  if (!tb.monthsThisYear[counted]) delete tb.monthsThisYear[counted];
  tb.monthsThisYear.balanced = (tb.monthsThisYear.balanced || 0) + 1;
  tb.lastCountedFocus = 'balanced';
  const flag = tb.flaggedYear !== S.year;
  if (flag) tb.flaggedYear = S.year;
  return { from: counted, to: 'balanced', flag, monthsThisYear: { ...tb.monthsThisYear } };
}

/* December: pay each focus for the months lived on it, then clear the
   year's ledger. Twelve months on one mode pays exactly what it always
   paid; one month pays a twelfth of it, rounded. Returns the months
   paid, for the journal and the tests. */
export function applyFocusYear(S) {
  const tb = ensureTimeBudget(S);
  const months = tb.accrualYear === S.year ? { ...tb.monthsThisYear } : {};
  const scale = (full, m) => Math.round(full * Math.min(12, m) / 12);
  for (const mode of WEEKLY_FOCUS_MODES) {
    const m = months[mode.id] || 0;
    if (!m) continue;
    const y = mode.year;
    if (y.health) S.player.vitals.health = clamp(S.player.vitals.health + scale(y.health, m));
    if (y.happiness) S.player.vitals.happiness = clamp(S.player.vitals.happiness + scale(y.happiness, m));
    if (y.stress) S.player.vitals.stress = clamp(S.player.vitals.stress + scale(y.stress, m));
    if (y.smarts) S.player.vitals.smarts = clamp(S.player.vitals.smarts + scale(y.smarts, m));
    if (y.fitness) S.skills.fitness = clamp((S.skills.fitness || 50) + scale(y.fitness, m));
    if (y.wasta) S.skills.wasta = clamp((S.skills.wasta || 35) + scale(y.wasta, m));
    if (y.financialIq) S.skills.financialIq = clamp((S.skills.financialIq || 40) + scale(y.financialIq, m));
    if (y.creativity) S.skills.creativity = clamp((S.skills.creativity || 40) + scale(y.creativity, m));
    if (y.familyDevotion) S.values.familyDevotion = clamp((S.values.familyDevotion || 65) + scale(y.familyDevotion, m));
    if (y.performance && S.career.job) {
      S.career.job.performance = clamp(S.career.job.performance + scale(y.performance, m));
    }
    if (y.affection) {
      for (const pid of [...(S.relations.spouseIds || []), ...(S.relations.childIds || [])]) {
        const np = S.people[pid];
        if (np && np.alive && np.rel) np.rel.affection = clamp(np.rel.affection + scale(y.affection, m));
      }
    }
  }
  tb.lastYearMonths = months;
  tb.lastYear = S.year;
  tb.monthsThisYear = {};
  tb.accrualYear = S.year + 1;
  return months;
}
