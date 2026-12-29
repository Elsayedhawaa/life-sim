/* Weak25-B addiction / habits depth.
   Before: V1_HABITS (dependence per use, standing spend, rehab,
   relapse) existed in the data and nothing imported it. Drink,
   smoke and gamble were flat monthly buttons — measured 24 months
   at happiness reset to 50 each month: drink +96 happiness, smoke
   +24, no dependence record, no standing spend, no withdrawal, no
   recovery to buy, no family/work trace. Saudi/UAE/lottery era
   gates (weak15-D) verified still refusing.
   After: one dependence record per habit (alcohol, smoking/vaping,
   gambling, painkiller reliance from event choices), tolerance so
   the lift shrinks, a capped standing spend quoted on the panel
   and charged by the tick, plain withdrawal on clean months,
   priced recovery quoted = charged, relapse after clean months or
   treatment, and family/work consequences traced to the record.
   All figures modelled and labelled as such. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  doDailyActivity, activityAvailability, activityLabelFor,
  tickMegaSystemsMonthly, habitPanelRows, recoveryQuote, startRecovery,
} from '../src/systems/completeLifeSystems.js';
import {
  noteHabitUse, dependenceOf, dependenceWord, standingSpendQuote,
  tickHabitDependenceMonthly, toleranceFactor,
} from '../src/systems/habitDependence.js';
import { formatMoney } from '../src/data/countries.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (country = 'egy', year = 2026, age = 36) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = age; S.pacing = 'monthly';
  S.money.cash = 1000000; S.money.savings = 0;
  S.career.employed = true;
  S.career.job = { title: 'Clerk', monthlyGross: 20000, performance: 70 };
  S.activeScene = null; S.sceneQueue = [];
  return S;
};
const nextMonth = S => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } };
const journalHas = (S, line) => (S.journal || []).some(e => e.text === line);

/* Dependence builds from the press and tolerance shrinks the lift:
   the same night out no longer farms the same happiness. */
{
  const S = life();
  let hap = 0;
  for (let m = 0; m < 24; m++) {
    S.player.vitals.happiness = 50;
    const r = doDailyActivity(S, 'drink');
    assert.equal(r.ok, true, 'a legal night out still runs');
    hap += S.player.vitals.happiness - 50;
    nextMonth(S);
  }
  assert.equal(dependenceOf(S, 'alcohol'), 100,
    'two years of monthly drinking build a full dependence record');
  assert.equal(hap < 96, true,
    'tolerance cuts the 24-month happiness farm below the old flat +96');
  assert.equal(toleranceFactor(S, 'alcohol') < 0.5, true,
    'at a heavy dependence the same session lifts less than half as much');
}

/* Crossing into dependence is said once, in the result and the
   journal, with the standing spend the tick will charge. */
{
  const S = life();
  let crossed = null;
  for (let m = 0; m < 8 && !crossed; m++) {
    const r = doDailyActivity(S, 'smoke');
    if (r.msg.includes('standing spend')) crossed = r;
    nextMonth(S);
  }
  assert.ok(crossed, 'crossing the dependence threshold is named in the result');
  const spend = standingSpendQuote(S, 'smoking');
  assert.equal(spend > 0, true, 'a dependent smoker carries a standing monthly spend');
  assert.equal(journalHas(S,
    `The pack is a standing cost now, and it shows on your skin and your breath. Smoking is now ${dependenceWord(dependenceOf(S, 'smoking'))}; about ${formatMoney(spend, S.country)} a month (modelled) goes on it whether you press the button or not.`),
    true, 'the journal names the standing spend in one whole modelled sentence');
  /* The tick charges exactly the quoted standing spend. */
  const cash = S.money.cash;
  tickHabitDependenceMonthly(S);
  assert.equal(cash - S.money.cash, spend,
    'the monthly tick charges the standing spend the panel quoted, to the pound');
}

/* Standing spend is capped across stacked habits at 15% of pay. */
{
  const S = life();
  for (const kind of ['alcohol', 'smoking', 'gambling', 'painkillers'])
    S.habitDependence[kind] = { level: 100, peak: 100, uses: 30, cleanMonths: 0,
      relapses: 0, lastUseIdx: S.year * 12 + S.month, treatment: null };
  const total = ['alcohol', 'smoking', 'gambling', 'painkillers']
    .reduce((n, k) => n + standingSpendQuote(S, k), 0);
  assert.equal(total <= 3000, true,
    'four heavy dependences together never take more than 15% of a 20,000 gross pay');
}

/* Clean months: plain withdrawal, fading pull, no free farm. */
{
  const S = life();
  S.habitDependence.alcohol = { level: 80, peak: 80, uses: 20, cleanMonths: 0,
    relapses: 0, lastUseIdx: (S.year * 12 + S.month) - 4, treatment: null };
  S.player.vitals.stress = 40; S.player.vitals.happiness = 60; S.player.vitals.health = 60;
  tickHabitDependenceMonthly(S);
  assert.equal(S.player.vitals.stress, 45,
    'the first clean month at a heavy dependence costs five stress, plainly');
  assert.equal(S.player.vitals.happiness, 58,
    'the first clean month costs two happiness, so abstinence is not a free farm');
  assert.equal(dependenceOf(S, 'alcohol') < 80, true,
    'an abstinent month fades the pull');
  assert.equal(journalHas(S,
    'A month without drinking: restless evenings and poor sleep, then a clearer head.'),
    true, 'withdrawal is one plain non-graphic journal sentence');
}

/* Recovery: quote = charge, standing spend stops, level eases,
   completion is journalled; a stale quote is refused. */
{
  const S = life();
  S.habitDependence.gambling = { level: 75, peak: 75, uses: 24, cleanMonths: 0,
    relapses: 0, lastUseIdx: S.year * 12 + S.month, treatment: null };
  const q = recoveryQuote(S, 'gambling');
  assert.equal(q.ok, true, 'a heavy gambling dependence can buy the support programme');
  const stale = startRecovery(S, 'gambling', q.costLocal + 1);
  assert.equal(stale.msg, 'The price changed. Review the current quote before starting.',
    'a stale recovery quote is refused in one whole sentence');
  const cash = S.money.cash;
  const r = startRecovery(S, 'gambling', q.costLocal);
  assert.equal(r.msg,
    `Gambling support programme started: ${formatMoney(q.costLocal, S.country)} (modelled), about ${q.months} months. Dependence eases each month you stay with it.`,
    'starting recovery reports the modelled price and length in one whole sentence');
  assert.equal(cash - S.money.cash, q.costLocal,
    'recovery charges exactly the quoted modelled price');
  assert.equal(standingSpendQuote(S, 'gambling'), 0,
    'the standing spend stops while treatment runs');
  for (let m = 0; m < q.months; m++) { nextMonth(S); tickHabitDependenceMonthly(S); }
  assert.equal(S.habitDependence.gambling.treatment, null,
    'treatment finishes after its quoted months');
  assert.equal(dependenceOf(S, 'gambling'), 75 - 10 * q.months,
    'each treatment month eases dependence by ten points');
  assert.equal((S.journal || []).some(e => e.text.startsWith(
    'The gambling support programme finished. Gambling is now')), true,
    'finishing treatment is journalled with the new dependence word');
  /* Below a growing pull there is nothing to buy. */
  const light = life();
  light.habitDependence.smoking = { level: 10, peak: 10, uses: 2, cleanMonths: 0,
    relapses: 0, lastUseIdx: null, treatment: null };
  assert.equal(recoveryQuote(light, 'smoking').lock,
    'Smoking is a light hold; no programme is needed to stop.',
    'a light hold is told stopping needs no programme, in one whole sentence');
  /* And it cannot be bought with money the player does not hold. */
  const broke = life(); broke.money.cash = 10;
  broke.habitDependence.alcohol = { level: 60, peak: 60, uses: 9, cleanMonths: 0,
    relapses: 0, lastUseIdx: null, treatment: null };
  assert.equal(recoveryQuote(broke, 'alcohol').ok, false,
    'treatment is refused when the cash does not cover the modelled quote');
}

/* Relapse after clean months restores the pull and reaches the
   spouse; starting again stays open. */
{
  const S = life();
  const sp = createPerson(S, { age: 34, role: 'spouse', nationality: S.country });
  sp.alive = true; sp.residenceCountry = S.country;
  S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
  S.habitDependence.alcohol = { level: 30, peak: 80, uses: 20, cleanMonths: 4,
    relapses: 0, lastUseIdx: (S.year * 12 + S.month) - 5, treatment: null };
  const trust = sp.rel.trust;
  const note = noteHabitUse(S, 'drink');
  assert.equal(note,
    ' That was a relapse: drinking is back to a real dependence (45/100, modelled).',
    'a relapse is named in the result in one whole modelled sentence');
  assert.equal(S.habitDependence.alcohol.relapses, 1,
    'the relapse is counted on the record');
  assert.equal(sp.rel.trust, trust - 3,
    'a relapse costs three trust with the spouse who watched the clean stretch');
}

/* Heavy dependence reaches family and work from the record, said
   at most twice a year. */
{
  const S = life();
  const sp = createPerson(S, { age: 34, role: 'spouse', nationality: S.country });
  sp.alive = true; sp.residenceCountry = S.country;
  S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
  S.habitDependence.smoking = { level: 85, peak: 85, uses: 30, cleanMonths: 0,
    relapses: 0, lastUseIdx: S.year * 12 + S.month, treatment: null };
  const trust = sp.rel.trust, perf = S.career.job.performance;
  tickHabitDependenceMonthly(S);
  assert.equal(sp.rel.trust, trust - 2,
    'a heavy dependence costs two spouse trust when it is named');
  assert.equal(S.career.job.performance, perf - 1,
    'a heavy dependence drags job performance by one a month');
  assert.equal(journalHas(S,
    `${sp.firstName} named the smoking plainly: the money, the evenings, the promises. It landed because it was true.`),
    true, 'the family consequence is one whole journal sentence traced to the record');
  nextMonth(S); S.habitDependence.smoking.lastUseIdx = S.year * 12 + S.month;
  tickHabitDependenceMonthly(S);
  assert.equal(sp.rel.trust, trust - 2,
    'the family consequence is not repeated the next month as spam');
}

/* Painkiller reliance builds from repeated event choices, with its
   own recovery route, and no shop button. */
{
  const S = life();
  for (let m = 0; m < 8; m++) { noteHabitUse(S, 'painkillers'); nextMonth(S); }
  assert.equal(dependenceOf(S, 'painkillers') >= 35, true,
    'eight stretches on painkillers build a real reliance record');
  assert.equal(recoveryQuote(S, 'painkillers').label,
    'Doctor-guided painkiller taper',
    'painkiller reliance recovers through a doctor-guided taper, not a shop');
}

/* Country/era law (weak15-D) still refuses, and nicotine is era
   shaped: cigarettes only before vaping, smoke-or-vape after. */
{
  const sau = life('sau');
  assert.equal(activityAvailability(sau, 'drink').reason,
    'Not legally available in Saudi Arabia.',
    'there is still no legal night out drinking to buy in Saudi Arabia');
  assert.equal(activityAvailability(sau, 'gamble').reason,
    'Not legally available in Saudi Arabia.',
    'there is still no legal bet to place in Saudi Arabia');
  const uae = life('uae', 2020);
  assert.equal(activityAvailability(uae, 'gamble').reason,
    'No licensed lottery or gaming here yet.',
    'UAE gaming still starts with the 2024 licence, modelled');
  const old = life('egy', 1995);
  assert.equal(activityLabelFor(old, { id: 'smoke', label: 'Smoke a pack' }),
    'Smoke a pack', 'in 1995 the nicotine button is cigarettes only');
  const now = life('egy', 2026);
  assert.equal(activityLabelFor(now, { id: 'smoke', label: 'Smoke a pack' }),
    'Smoke or vape', 'in 2026 the nicotine button covers vaping too');
}

/* Old saves heal; the panel rows and the Life tab show the record,
   the modelled standing spend and the recovery button. */
{
  const S = life();
  S.habitDependence = { alcohol: { level: 'high', cleanMonths: -2 }, junk: { level: 50 } };
  ensureExtendedState(S);
  assert.equal(S.habitDependence.alcohol.level, 0,
    'a malformed dependence level heals to zero rather than rendering NaN');
  assert.equal('junk' in S.habitDependence, false,
    'an unknown habit record is dropped on load, never charged');
  S.habitDependence.alcohol = { level: 65, peak: 65, uses: 12, cleanMonths: 0,
    relapses: 1, lastUseIdx: S.year * 12 + S.month, treatment: null };
  const rows = habitPanelRows(S);
  assert.equal(rows.length, 1, 'the panel lists only habits that have taken hold');
  assert.equal(rows[0].word, 'a real dependence',
    'the panel words the level plainly');
  const html = renderLifeTabHtml(S, {});
  assert.equal(html.includes('Habits that can take hold'), true,
    'the Life tab shows the dependence panel');
  assert.equal(html.includes('data-action="start-recovery"'), true,
    'the Life tab offers the recovery programme at its printed quote');
  assert.equal(html.includes('modelled dependence, standing spend and treatment prices'), true,
    'the panel labels its figures modelled on screen');
}

console.log('Weak25-B: dependence record, tolerance, capped standing spend quote=charge, plain withdrawal, priced recovery, relapse, family/work drag, painkiller reliance, era nicotine and country law all hold.');
