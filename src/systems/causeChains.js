/* ==========================================================================
   v3 slice S5a — CAUSE CHAINS for the numbers on screen (causeChains.js)

   The overhaul's standing acceptance test: any number on screen answers
   "what caused this?" in one tap, in plain words, with a disclosure line
   where a number is set for play. The employer (v2.47), school (v2.47.2)
   and bank (v2.48) cards already do this; this module extends the same
   pattern to the four vitals, rent, salary and relationship bonds.

   DESIGN CALLS (disclosed):
   - Every row is an honest live-state derivation: the drivers listed are
     the ones the game's own systems apply (aging, conditions, drift,
     reviews). Nothing here invents a cause that no system applies.
   - The chains describe current drivers, not a delta ledger: the game
     does not record per-cause vital deltas, so the rows name what pushes
     the number now (and recent journal lines for what happened lately).
   - Each block ends with a muted disclosure: vitals, rent, pay and bond
     numbers are game numbers.
   ========================================================================== */
import { formatMoney } from '../data/countries.js';
import { contractRuleFor } from '../data/economy.js';
import { listPhrase } from '../core/listPhrase.js';
import { worldEventEffects, crisisSalaryMultForTrack, crisisExposureNote } from './worldEvents.js';
import { inflationRate } from '../data/economy.js';
import { fitnessBand } from './mortalityModel.js';
import { salaryNetFor } from './moneyTruth.js';
import { entityFor } from './worldRoster.js';
import { driftGapMonths, quietSpan } from './socialEnergy.js';
import { happinessCausesFor } from './economyEngine.js';

function journalThisYear(S, categories, match) {
  return (S.journal || [])
    .filter(j => j && j.year === S.year && j.text
      && (!categories || categories.includes(j.category))
      && (!match || match.test(j.text)))
    .slice(-3);
}

export function vitalCauseRows(S, key) {
  const p = S.player;
  const rows = [];
  const conds = S.medical?.conditions || [];
  if (key === 'health') {
    const fit = fitnessBand(S.skills?.fitness);
    if (p.age < 38 && conds.length === 0 && p.vitals.health < 92) {
      rows.push({ label: 'Your age', detail: `At ${p.age} with no medical conditions your body still recovers on its own. About +2 a year.` });
    } else if (p.age < 50) {
      rows.push({ label: 'Your age', detail: `At ${p.age} the body holds its own. No age decline yet, and no youth recovery either.` });
    } else {
      rows.push({ label: 'Your age', detail: `From 50 the body wears down each year. Your fitness (${fit}) sets how fast, fit people lose health about half as fast as frail ones.` });
    }
    for (const c of conds) {
      const hit = Math.round((c.annualHealthHit || 0) * (c.managed ? 0.35 : 1));
      if (hit > 0) rows.push({ label: c.label, detail: `Costs about ${hit} health a year${c.managed ? ', managed, so about a third of what it would cost untreated' : ', unmanaged'}.` });
    }
    for (const j of journalThisYear(S, ['health'])) rows.push({ label: `This ${S.pacing === 'monthly' ? 'year' : 'year'}`, detail: j.text });
  }
  if (key === 'happiness') {
    for (const c of conds) {
      const hit = Math.round((c.annualHappinessHit || 0) * (c.managed ? 0.35 : 1));
      if (hit > 0) rows.push({ label: c.label, detail: `Weighs on your mood, about ${hit} a year${c.managed ? ' even managed' : ', unmanaged'}, down to a floor of 20 for a stable condition — people adapt to what does not change.` });
    }
    const spouse = S.marriage?.spouseId ? S.people?.[S.marriage.spouseId] : null;
    if (spouse?.alive !== false && spouse) {
      const aff = spouse.rel?.affection ?? 50;
      rows.push({ label: 'Your marriage', detail: aff >= 70 ? `${spouse.firstName} is close to you (${Math.round(aff)}% affection). Time together lifts your mood; the marriage itself adds nothing month by month.` : aff >= 40 ? `Things with ${spouse.firstName} are steady (${Math.round(aff)}% affection).` : `Things with ${spouse.firstName} are distant (${Math.round(aff)}% affection). The distance shows in scenes and choices, not a monthly drain.` });
    }
    if (S.career?.employed && S.career.job?.workMode === 'overtime') {
      rows.push({ label: 'Your work', detail: 'Overtime pays more and adds stress and wear each month. It does not drain happiness directly; the strain reaches your mood if it goes on long enough to burn you out.' });
    }
    if ((p.age ?? 0) >= 18 && p.vitals.happiness > 70) {
      rows.push({ label: 'A high stretch', detail: 'A very happy stretch settles down a point or two a month. Fresh joys lift it again; no lift lasts for good.' });
    }
    if ((p.age ?? 0) >= 18) {
      /* Weak-area slice B: the resting level with its maths printed, cause
         by cause, from the same sum the settlement recovers toward. */
      const { resting, rows: causes } = happinessCausesFor(S);
      const maths = causes.map(r => r.label === 'Base' ? `${r.points} base` : `${r.points > 0 ? '+' : ''}${r.points} ${r.detail}`).join(', ');
      rows.push({ label: 'Where it settles', detail: `Happiness settles toward about ${resting}% for a life like yours: ${maths}. Peaks fade toward it and hard months recover toward it, a point or two a month; a bad year is not permanent.` });
    }
    if ((S.money?.cash ?? 0) < 0) {
      rows.push({ label: 'Money', detail: 'Being in the red wears on your mood each month, but only so far. Getting back above zero lets happiness climb again.' });
    }
    if (S.housing?.crowdingTier && S.housing.crowdingTier !== 'none') {
      const hit = S.housing.crowdingTier === 'heavy' ? 2 : 1;
      rows.push({ label: 'Your home', detail: `${S.housing.crowdingHousehold} of you in ${S.housing.crowdingRooms === 1 ? 'one room' : `${S.housing.crowdingRooms} rooms`}, the crowding costs ${hit} happiness and adds ${hit} stress a month. A bigger place lifts it.` });
    }
    for (const j of journalThisYear(S, ['family', 'relationship', 'life', 'milestone'])) rows.push({ label: 'Lately', detail: j.text });
    const stressNow = Math.round(p.vitals.stress ?? 0);
    if (stressNow >= 70) rows.push({ label: 'Strain', detail: `Stress is ${stressNow} (peace of mind ${100 - stressNow}%). Strain reaches mood over time, especially if it ends in burnout.` });
    else if ((p.vitals.happiness ?? 50) < 35) rows.push({ label: 'Strain', detail: `Strain is not the cause here: stress is ${stressNow} (peace of mind ${100 - stressNow}%), so low happiness is coming from the rows above, not from pressure.` });
    if (!rows.length) rows.push({ label: 'Right now', detail: 'Nothing big is pulling your mood either way. No illness, no strain, no recent joy or loss.' });
  }
  if (key === 'smarts') {
    const edu = p.education?.degree || S.education?.degree;
    if (edu) rows.push({ label: 'Your education', detail: `${edu}, formal study built the base.` });
    /* Batch35: a school name can carry its own brackets ("United Kingdom
       International School (IB/IGCSE)"), so the name follows a colon,
       never a second pair of brackets around it. */
    else if ((p.age ?? 99) < 18 && S.education?.schoolName) rows.push({ label: 'Your education', detail: `You are still at school: ${S.education.schoolName}. This is where smarts grow fastest.` });
    else rows.push({ label: 'Your education', detail: 'No finished degree, smarts grow slowly from books, courses and work.' });
    rows.push({ label: 'Your habits', detail: 'Reading and evening courses grow it; it rarely falls.' });
  }
  if (key === 'peace') {
    const stress = p.vitals.stress ?? 0;
    rows.push({ label: 'What it is', detail: `Peace of Mind is 100 minus your stress (${Math.round(stress)} now).` });
    const loans = S.money?.loans || [];
    const debt = loans.reduce((a, l) => a + (l.outstanding || l.balance || 0), 0);
    if (debt > 0) rows.push({ label: 'Debt', detail: `${formatMoney(debt, S.country)} outstanding, owing money keeps stress up.` });
    if (S.career?.employed && S.career.job?.workMode === 'overtime') rows.push({ label: 'Your work', detail: 'Overtime hours raise stress month by month.' });
    if (!S.career?.employed && !S.career?.retired && (p.age ?? 0) >= 18 && !S.education?.schoolId) rows.push({ label: 'No work', detail: 'Having no income of your own keeps stress up.' });
    if (stress < 30) rows.push({ label: 'Right now', detail: 'Little is pressing on you. A steady routine and no heavy debts keep stress low.' });
    /* Six-lives D: peace and happiness are different numbers and can
       disagree; say so instead of letting one contradict the other. */
    const happy = Math.round(p.vitals.happiness ?? 50);
    if (stress < 40 && happy < 35) rows.push({ label: 'Peace is not happiness', detail: `Your mind is fairly calm (peace of mind ${100 - Math.round(stress)}%) while happiness is low (${happy}%). Calm and contentment recover at different speeds; the Happiness rows name what is pulling mood down.` });
    if (stress >= 70 && happy >= 60) rows.push({ label: 'Peace is not happiness', detail: `You are under real strain (peace of mind ${100 - Math.round(stress)}%) while happiness holds at ${happy}%. A good life can still be a strained one; the strain is what needs easing.` });
  }
  return rows;
}

export function rentCauseRows(S) {
  const rows = [];
  if (S.housing?.mode !== 'rent' || !(S.housing.monthlyRent > 0)) return rows;
  const homeName = S.housing.currentHomeName || 'your home';
  const homeKey = S.housing.currentHomeId || S.housing.currentHomeName || 'home';
  const landlord = entityFor(S, S.housing.landlordEntityId || `person:landlord:${homeKey}`);
  rows.push({ label: 'The rent', detail: `${formatMoney(S.housing.monthlyRent, S.country)} a month for ${homeName}${landlord ? `, collected by your landlord ${landlord.name}` : ''}.` });
  const cap = S.country === 'egy' ? 2 : 8;
  const cpi = Math.max(0, inflationRate(S.country, S.year));
  rows.push({ label: 'The rent regime', detail: `A landlord here can review the rent once a year at most, by at most this year's prices (inflation is ${cpi.toFixed(1)}% in ${S.year}) and never more than ${cap}% at a time.` });
  for (const j of (S.journal || []).filter(j => j && j.text && /raised the rent/i.test(j.text)).slice(-3)) {
    rows.push({ label: String(j.year), detail: j.text });
  }
  return rows;
}

export function salaryCauseRows(S) {
  const rows = [];
  const job = S.career?.job;
  if (!S.career?.employed || !job) return rows;
  /* the payslip's own gross (overtime, the crisis multiplier, the legal-floor repair), never the stored contract figure */
  const slip = salaryNetFor(S); slip.contractGross = Math.round(Number(job.monthlyGross) || 0);
  /* Weak13-E: a bare old-save job read "undefined at undefined,
     since undefined". Only recorded words print. */
  const jobWords = [job.title, job.employer ? `at ${job.employer}` : '', job.startYear ? `since ${job.startYear}` : '']
    .filter(Boolean).join(', ').replace(', at ', ' at ');
  rows.push({ label: 'The job', detail: `${jobWords ? jobWords + '. ' : ''}${slip.withheld ? `Your contract pays ${formatMoney(slip.contractGross, S.country)} a month, none of it paid while you have no permission to work.` : `Your gross pay is ${formatMoney(slip.gross, S.country)} a month.`}` });
  if (job.weeklyHours) {
    const stdWeek = Number(job.standardWeek) || Number(contractRuleFor(S.country).weeklyHours) || 40;
    const d = Number(job.weeklyHours) - stdWeek;
    rows.push({ label: 'Your hours', detail: `Your week is ${job.weeklyHours} hours against the ${stdWeek}-hour standard here. ${d > 0 ? `The ${d} extra hours add stress every month.` : d < 0 ? `The ${-d} hours under the standard ease stress every month.` : 'That is the standard week, so it adds nothing either way.'}` });
  }
  if (job.payIndexYear && job.payIndexYear !== job.startYear) {
    rows.push({ label: 'Prices move pay', detail: `Pay follows the year's price level, yours was last re-indexed in ${job.payIndexYear}, so an old salary is never left behind by inflation.` });
  }
  const wEff = worldEventEffects(S, S.country);
  if ((wEff.salary || 1) !== 1) {
    const exposureNote = crisisExposureNote(wEff.salary, job.track);
    rows.push({ label: 'The world outside', detail: `${listPhrase(wEff.activeNames)}: pay across the country is at ${Math.round((wEff.salary || 1) * 100)}% while ${(wEff.activeNames || []).length <= 1 ? 'it lasts' : 'they last'}, yours is at ${Math.round(crisisSalaryMultForTrack(wEff.salary, job.track) * 100)}%${exposureNote}.` });
  }
  if (job.performance != null) {
    rows.push({ label: 'Your performance', detail: `Rated ${Math.round(job.performance)}/100 at work, reviews and raises follow it.` });
    if ((job.healthPerfDrag || 0) > 0) {
      const drag = Math.round(job.healthPerfDrag * 100) / 100;
      rows.push({ label: 'Health drag', detail: `Poor health is dragging your performance by ${drag} a month (simplified): it falls every month until your health recovers, and each unmanaged serious condition adds a little more. Treatment and rest lift the drag.` });
    }
  }
  for (const j of (S.journal || []).filter(j => j && j.category === 'career' && j.text && /raise|promotion|re-index/i.test(j.text)).slice(-3)) {
    rows.push({ label: String(j.year), detail: j.text });
  }
  return rows;
}

export function relationshipCauseRows(S, p) {
  const rows = [];
  if (!p?.rel) return rows;
  const gap = driftGapMonths(S, p);
  /* v223 S1 - ONE ARITHMETIC FOR HOW LONG. The People wall prints "Not seen since 2026" from the last-contact year, and this line
     printed a span from the drift gap, which is capped at adult life and floored, so one card said 2026 and "about 22 years" in a
     year (2049) that makes it 23. Past two years the span is the same subtraction the wall does (this year less the year of the
     last contact); the drift gap still decides whether the row shows at all. */
  const lastY = Number(p.rel.lastContactYear);
  const span = gap >= 24 && Number.isFinite(lastY) && lastY > 0 && S.year - lastY >= 2 ? `about ${S.year - lastY} years` : quietSpan(gap);
  if (gap >= 6) rows.push({ label: 'Time apart', detail: `You have not really been in touch for ${span}, and the bond gets weaker when you do not talk.` });
  else if (gap <= 2) rows.push({ label: 'In touch', detail: 'You have been in touch recently. Contact keeps the bond warm.' });
  const aff = p.rel.affection ?? 50;
  rows.push({ label: 'The bond', detail: aff >= 70 ? `${p.firstName} is one of your closest people (${Math.round(aff)}% affection).` : aff >= 40 ? `The bond with ${p.firstName} is steady (${Math.round(aff)}% affection).` : `The bond with ${p.firstName} has worn thin (${Math.round(aff)}% affection).` });
  if ((p.rel.resentment || 0) > 10) rows.push({ label: 'Resentment', detail: `${p.firstName} holds something against you (${Math.round(p.rel.resentment)}% resentment). An apology can clear it.` });
  for (const m of (p.rel.memories || []).slice(0, 3)) {
    rows.push({ label: String(m.year), detail: m.summary });
  }
  return rows;
}
