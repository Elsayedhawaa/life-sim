/* Weak25-B — addiction / habits depth.
   Before this slice the catalogue carried a full dependence table
   (V1_HABITS: dependence per use, standing spend at dependence,
   rehab price, relapse level) that nothing imported. Drinking,
   smoking and betting were flat monthly buttons: the same happiness
   every month forever, no record, no tolerance, no standing cost
   beyond the session, no withdrawal, no recovery to buy, and no
   family or work consequence a player could trace. Painkillers were
   event flavour with no memory at all.

   This module is the one owner of the dependence record
   (S.habitDependence). The activity engine notes a use, the monthly
   tick charges the standing spend / applies withdrawal and the
   family-and-work drag, and the Life tab prints the same quotes the
   presses enforce. Every figure is MODELLED (disclosed on screen):
   dependence points, tolerance, standing spend as a share of pay,
   and treatment prices are game-design anchors at local cost of
   living (eraUsdCost, the weak15-D habit basis), not sourced
   clinical or price data. Wording stays plain and non-graphic.

   Country/era law stays where weak15-D put it (activityGate: no
   legal drink/bet/lottery in Saudi Arabia, UAE gaming from 2024,
   state lottery from 1970, country drinking/smoking ages). This
   slice adds the era shape of nicotine itself: the smoke button
   reads as smoking or vaping only once vaping exists (2010+,
   modelled), and both feed the one nicotine record. */
import { clamp } from '../core/rng.js';
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, cashHoldWords } from '../data/countries.js';
import { eraUsdCost } from '../data/economy.js';
import { V1_HABITS } from '../data/megaCareerEduMedical.js';

/* Painkillers join the three catalogue habits: reliance built by
   repeatedly reaching for them in events (tooth, knee, back), not by
   a shop button. Same record shape, gentler numbers, doctor-guided
   taper as the recovery route. Modelled, like the rest. */
export const HABIT_PROFILES = {
  ...V1_HABITS,
  painkillers: {
    label: 'Painkiller reliance', icon: 'pill', activity: null,
    dependencePerUse: 6, fadePerYear: 8, spendAtDependence: 35,
    spendPayShare: 0.015, healthPerYear: 2, looksPerYear: 0,
    rehabEgp: 40000, relapseDependence: 40,
    line: 'The packet is always in reach now, and a day without it feels longer.',
  },
};
/* Session price anchors (2026 USD, modelled) for the standing spend
   floor when there is no pay to take a share of, and treatment. */
const STANDING_USD = { alcohol: 110, smoking: 70, gambling: 90, painkillers: 30 };
const TREATMENT_USD = { alcohol: 2400, smoking: 900, gambling: 1800, painkillers: 1200 };
const TREATMENT_LABEL = {
  alcohol: 'Alcohol treatment programme',
  smoking: 'Stop-smoking programme',
  gambling: 'Gambling support programme',
  painkillers: 'Doctor-guided painkiller taper',
};
const ACTIVITY_KIND = { drink: 'alcohol', smoke: 'smoking', gamble: 'gambling' };
export const habitKindFor = actId => ACTIVITY_KIND[actId] || (HABIT_PROFILES[actId] ? actId : null);
const monthIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 0);

export function ensureHabitDependence(S) {
  if (!S.habitDependence || typeof S.habitDependence !== 'object' || Array.isArray(S.habitDependence))
    S.habitDependence = {};
  for (const [kind, rec] of Object.entries(S.habitDependence)) {
    if (!HABIT_PROFILES[kind] || !rec || typeof rec !== 'object') { delete S.habitDependence[kind]; continue; }
    rec.level = clamp(Number(rec.level) || 0);
    rec.peak = clamp(Math.max(Number(rec.peak) || 0, rec.level));
    rec.uses = Math.max(0, Math.round(Number(rec.uses) || 0));
    rec.cleanMonths = Math.max(0, Math.round(Number(rec.cleanMonths) || 0));
    rec.relapses = Math.max(0, Math.round(Number(rec.relapses) || 0));
    if (rec.treatment && (!Number.isFinite(Number(rec.treatment.monthsLeft)) || rec.treatment.monthsLeft <= 0))
      rec.treatment = null;
  }
  return S.habitDependence;
}
const recordOf = (S, kind) => {
  ensureHabitDependence(S);
  if (!S.habitDependence[kind])
    S.habitDependence[kind] = { level: 0, peak: 0, uses: 0, cleanMonths: 0,
      relapses: 0, lastUseIdx: null, treatment: null, healthDebt: 0, looksDebt: 0,
      lastConsequenceIdx: null };
  return S.habitDependence[kind];
};
export const dependenceOf = (S, kind) =>
  clamp(Number(S.habitDependence?.[kind]?.level) || 0);
export function dependenceWord(level) {
  return level >= 70 ? 'a heavy dependence'
    : level >= 40 ? 'a real dependence'
    : level >= 20 ? 'a growing pull'
    : level > 0 ? 'a light hold' : 'no hold';
}
/* Tolerance: the same session lifts less as dependence grows. At a
   heavy dependence the happiness/social lift is about half, so the
   button cannot be farmed for the same points forever; the health
   cost is never softened. */
export const toleranceFactor = (S, kind) =>
  kind ? Math.max(0.4, 1 - dependenceOf(S, kind) / 160) : 1;

/* Standing monthly spend once dependence passes the profile's
   threshold: a modelled share of gross pay scaled by the level,
   floored at a local-cost anchor when there is no pay. The total
   across habits is capped at 15% of gross pay (or the modelled
   no-pay anchor) so stacked habits cannot spiral past the quote
   the panel printed — the quote function itself applies the cap,
   so quote and charge are the same number. */
export function standingSpendQuote(S, kind) {
  const p = HABIT_PROFILES[kind];
  if (!p) return 0;
  /* Weak32-C: while self-excluded (digitalLife owns that record;
     read plainly here to avoid an import cycle) the gambling
     standing spend pauses — the door is barred, so charging the
     spend beside a blocked button would double-count the habit.
     The level itself still fades only with clean months. */
  if (kind === 'gambling'
      && (Number(S.digital?.gambling?.excludedUntilAbs) || 0) >= (Number(S.year) || 0) * 12 + (Number(S.month) || 1))
    return 0;
  const level = dependenceOf(S, kind);
  if (level < p.spendAtDependence) return 0;
  if (S.habitDependence?.[kind]?.treatment) return 0;
  const gross = Number(S.career?.job?.monthlyGross) || 0;
  const rawOf = k => {
    const pr = HABIT_PROFILES[k], lv = dependenceOf(S, k);
    if (lv < pr.spendAtDependence || S.habitDependence?.[k]?.treatment) return 0;
    return Math.max(pr.spendPayShare * gross, eraUsdCost(STANDING_USD[k], S.country, S.year)) * (lv / 100);
  };
  const cap = gross > 0 ? gross * 0.15 : eraUsdCost(400, S.country, S.year);
  const total = Object.keys(HABIT_PROFILES).reduce((n, k) => n + rawOf(k), 0);
  const scale = total > cap && total > 0 ? cap / total : 1;
  return Math.round(rawOf(kind) * scale);
}

/* Recovery: a priced programme, quoted before the press and charged
   exactly as quoted. Below a growing pull there is nothing to buy —
   stopping is the player's own call and the record fades. */
export function recoveryQuote(S, kind) {
  const p = HABIT_PROFILES[kind];
  if (!p) return { ok: false, lock: 'Unknown habit.' };
  const level = dependenceOf(S, kind);
  const label = TREATMENT_LABEL[kind];
  if (S.habitDependence?.[kind]?.treatment)
    return { ok: false, label, lock: `${label} already under way.` };
  if (level < 20)
    return { ok: false, label, lock: `${p.label} is ${dependenceWord(level)}; no programme is needed to stop.` };
  const months = level >= 70 ? 6 : level >= 40 ? 3 : 2;
  const costLocal = Math.round(eraUsdCost(TREATMENT_USD[kind], S.country, S.year));
  if ((S.money?.cash ?? 0) < costLocal)
    return { ok: false, label, months, costLocal,
      lock: `Needs ${formatMoney(costLocal, S.country)} (modelled). ${cashHoldWords(S.money?.cash ?? 0, S.country, true)}.` };
  return { ok: true, label, months, costLocal };
}
export function startRecovery(S, kind, expectedCost) {
  const q = recoveryQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (expectedCost != null && Number(expectedCost) !== q.costLocal)
    return { ok: false, msg: 'The price changed. Review the current quote before starting.' };
  walletMove(S, -q.costLocal, q.label, 'health');
  const rec = recordOf(S, kind);
  rec.treatment = { monthsLeft: q.months, startedIdx: monthIdx(S), costLocal: q.costLocal };
  rec.cleanMonths = 0;
  recordJournal(S, `You started the ${q.label.toLowerCase()} for ${formatMoney(q.costLocal, S.country)} (modelled price), about ${q.months} months of support. The standing spend stops while it runs.`, 'health');
  return { ok: true, msg: `${q.label} started: ${formatMoney(q.costLocal, S.country)} (modelled), about ${q.months} months. Dependence eases each month you stay with it.` };
}
/* A quit chosen in an event (the smoker's cough) is recorded, so the
   panel and the withdrawal tick know an attempt is under way even
   before clean months accrue. No charge rides on the event choice. */
export function markQuitAttempt(S, kind) {
  if (!HABIT_PROFILES[kind]) return;
  const rec = recordOf(S, kind);
  rec.quitAttemptIdx = monthIdx(S);
}

/* One use, noted from the activity press or a painkiller event
   choice. Returns the plain sentence the result card appends. */
export function noteHabitUse(S, actIdOrKind) {
  const kind = habitKindFor(actIdOrKind);
  if (!kind) return '';
  const p = HABIT_PROFILES[kind];
  const rec = recordOf(S, kind);
  const before = rec.level;
  const wasClean = rec.cleanMonths >= 2 && rec.peak >= p.spendAtDependence;
  const inTreatment = !!rec.treatment;
  rec.uses += 1;
  rec.lastUseIdx = monthIdx(S);
  rec.cleanMonths = 0;
  delete rec.quitAttemptIdx;
  if (inTreatment || wasClean) {
    rec.relapses += 1;
    rec.treatment = null;
    rec.level = clamp(Math.max(rec.level, p.relapseDependence));
    rec.peak = Math.max(rec.peak, rec.level);
    recordJournal(S, `You went back to ${p.label.toLowerCase()} after ${inTreatment ? 'starting treatment' : 'a clean stretch'}. The pull is back at ${dependenceWord(rec.level)}; starting again is still open.`, 'health');
    const sp = (S.relations?.spouseIds || []).map(id => S.people?.[id]).find(x => x?.alive && x.rel);
    if (sp) { sp.rel.trust = clamp(sp.rel.trust - 3); sp.rel.affection = clamp(sp.rel.affection - 2); }
    return ` That was a relapse: ${p.label.toLowerCase()} is back to ${dependenceWord(rec.level)} (${rec.level}/100, modelled).`;
  }
  const gain = Math.max(1, Math.round(p.dependencePerUse * (1 - rec.level / 150)));
  rec.level = clamp(rec.level + gain);
  rec.peak = Math.max(rec.peak, rec.level);
  if (before < p.spendAtDependence && rec.level >= p.spendAtDependence) {
    const spend = standingSpendQuote(S, kind);
    recordJournal(S, `${p.line} ${p.label} is now ${dependenceWord(rec.level)}; about ${formatMoney(spend, S.country)} a month (modelled) goes on it whether you press the button or not.`, 'health');
    return ` ${p.label} is now ${dependenceWord(rec.level)} (${rec.level}/100, modelled): about ${formatMoney(spend, S.country)}/month standing spend until it eases.`;
  }
  if (rec.level >= 20)
    return ` ${p.label}: ${dependenceWord(rec.level)} (${rec.level}/100, modelled); the same session lifts less than it used to.`;
  return '';
}

const WITHDRAWAL_LINES = {
  alcohol: 'A month without drinking: restless evenings and poor sleep, then a clearer head.',
  smoking: 'A month without smoking: short temper, hungry hands, then the cough loosening.',
  gambling: 'A month without betting: the urge to chase it came and went, and the money stayed.',
  painkillers: 'A month easing off painkillers: achy, restless days, then steadier ones.',
};
/* The monthly tick (tickMegaSystemsMonthly). One pass per turn;
   a childhood year-turn scales fade and spend to the year it
   summarises, withdrawal is said once. */
export function tickHabitDependenceMonthly(S) {
  ensureHabitDependence(S);
  const idx = monthIdx(S);
  const yearTurn = S.pacing === 'yearly';
  const scale = yearTurn ? 6 : 1;
  for (const [kind, rec] of Object.entries(S.habitDependence)) {
    const p = HABIT_PROFILES[kind];
    if (!p || rec.level <= 0) continue;
    const usedRecently = rec.lastUseIdx != null && rec.lastUseIdx >= idx - 1;
    if (rec.treatment) {
      rec.treatment.monthsLeft -= 1;
      rec.cleanMonths += 1;
      rec.level = clamp(rec.level - 10 * scale);
      S.player.vitals.stress = clamp(S.player.vitals.stress + 1);
      if (rec.treatment.monthsLeft <= 0) {
        rec.treatment = null;
        recordJournal(S, `The ${TREATMENT_LABEL[kind].toLowerCase()} finished. ${p.label} is now ${dependenceWord(rec.level)} (${rec.level}/100, modelled), with ${rec.cleanMonths} clean month${rec.cleanMonths === 1 ? '' : 's'} behind you.`, 'health');
      }
      continue;
    }
    if (usedRecently) {
      const spend = standingSpendQuote(S, kind) * (yearTurn ? 12 : 1);
      if (spend > 0) {
        walletMove(S, -spend, `${p.label}: standing spend (modelled)`, 'lifestyle');
        rec.totalStandingSpend = (Number(rec.totalStandingSpend) || 0) + spend;
      }
      /* The body pays by the year, applied in whole points as the
         debt accrues so a light hold does not round to nothing. */
      rec.healthDebt = (Number(rec.healthDebt) || 0) + (p.healthPerYear / 12) * (rec.level / 50) * scale;
      rec.looksDebt = (Number(rec.looksDebt) || 0) + (p.looksPerYear / 12) * (rec.level / 50) * scale;
      while (rec.healthDebt >= 1) { rec.healthDebt -= 1; S.player.vitals.health = clamp(S.player.vitals.health - 1); }
      while (rec.looksDebt >= 1) { rec.looksDebt -= 1; S.player.vitals.looks = clamp(S.player.vitals.looks - 1); }
      /* Family and work feel a heavy dependence, traced to the
         record and said at most twice a year, not as monthly spam. */
      if (rec.level >= 60) {
        if (S.career?.employed && S.career.job)
          S.career.job.performance = clamp((S.career.job.performance ?? 65) - 1);
        if (rec.lastConsequenceIdx == null || idx - rec.lastConsequenceIdx >= 6) {
          rec.lastConsequenceIdx = idx;
          const sp = (S.relations?.spouseIds || []).map(id => S.people?.[id]).find(x => x?.alive && x.rel);
          if (sp) {
            sp.rel.trust = clamp(sp.rel.trust - 2);
            sp.rel.affection = clamp(sp.rel.affection - 2);
            recordJournal(S, `${sp.firstName} named the ${p.label.toLowerCase()} plainly: the money, the evenings, the promises. It landed because it was true.`, 'family');
          } else if (S.career?.employed && S.career.job) {
            recordJournal(S, `Work noticed the ${p.label.toLowerCase()}: late starts and a shorter temper, and your standing there slipped.`, 'career');
          }
        }
      }
      continue;
    }
    /* Abstinent month: the pull fades, the first clean months are
       plainly hard, and health edges back — never a free farm,
       because stress and happiness pay while it lasts. */
    rec.cleanMonths += 1;
    const wasLevel = rec.level;
    rec.level = clamp(rec.level - Math.max(1, Math.round(p.fadePerYear / 3)) * scale);
    if (wasLevel >= p.spendAtDependence && rec.cleanMonths <= 3) {
      S.player.vitals.stress = clamp(S.player.vitals.stress + (wasLevel >= 70 ? 5 : 3));
      S.player.vitals.happiness = clamp(S.player.vitals.happiness - 2);
      S.player.vitals.health = clamp(S.player.vitals.health + 1);
      recordJournal(S, WITHDRAWAL_LINES[kind], 'health');
    } else if (wasLevel >= 20 && rec.level < 20) {
      recordJournal(S, `${p.label} has eased to ${dependenceWord(rec.level)}. The habit no longer runs the month.`, 'health');
    }
  }
}

/* Rows for the Life tab panel: only habits that have taken some
   hold, with the standing spend and the recovery quote the press
   will charge. */
export function habitPanelRows(S) {
  ensureHabitDependence(S);
  return Object.keys(HABIT_PROFILES)
    .filter(kind => dependenceOf(S, kind) > 0 || S.habitDependence[kind]?.treatment)
    .map(kind => {
      const rec = S.habitDependence[kind];
      return { kind, label: HABIT_PROFILES[kind].label, level: rec.level,
        word: dependenceWord(rec.level), cleanMonths: rec.cleanMonths,
        relapses: rec.relapses, inTreatment: !!rec.treatment,
        treatmentMonthsLeft: rec.treatment?.monthsLeft || 0,
        standingSpend: standingSpendQuote(S, kind),
        recovery: recoveryQuote(S, kind) };
    });
}
