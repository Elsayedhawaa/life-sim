/* Weak37-C — school & youth daily life: ONE owner for the
 * residuals between the existing owners. Audit on base weak36
 * bddfc361 measured "babysitter", "breakfast club", "parents
 * evening", "truancy", "Saturday job", "careers advice",
 * "personal statement", "student accommodation", "halls of
 * residence" and "freshers" in zero files under src/. What
 * already existed is read, never rebuilt: the yearly teacher
 * review (schoolReview), September intake and 3 terms
 * (schoolCalendar), homeschool / boarding / gap / au pair
 * (youthPathways), SEN and tutoring (learningSupport), nursery
 * places and enrichment clubs (marriageFamilyEngine), the
 * automatic under-6 childcare bill and pocket money
 * (economyEngine), child benefit and the nursery subsidy
 * (parentalLeave), free school meals help (benefitsSupport),
 * the automatic teen part-time job and its minimum age
 * (childDevelopment), school tracks (educationExtras) and
 * student halls vs a private flatshare (flatshare). The
 * country table and its honest no-system cases live in
 * data/schoolYouthData.js.
 *
 * Money rules, the same as every weak slice: quote = charge to
 * the unit, every figure labelled modelled where it is
 * printed, era gates named in the words, and no money printer
 * — wraparound care and clubs only leave, a teenager's pay is
 * capped by an hours cap and half of a child's is saved, an
 * application fee buys a decision, not a place. Outcomes
 * (detention, truancy, subject grades) use a hash of the
 * record and the date, never the life's seeded stream, so
 * adding this system does not move any other roll in a saved
 * life. The monthly tick runs after the settlement's wallet
 * moves, beside the youth-pathways tick, and only ever touches
 * arrangements the player chose to start: an old save with
 * none of them is charged nothing and told nothing. The player
 * as a schoolchild ticks yearly, on the childhood turn, beside
 * pocket money: teen pay for 12 months, club terms, homework
 * and conduct once a school year.
 *
 * No double charge, by construction: a childminder replaces
 * the automatic under-6 childcare bill for that child
 * (economyEngine reads this record), a nursery place refuses
 * a childminder beside it, boarding and home education refuse
 * separate uniform / meals / trip charges, a chosen teen job
 * refuses beside the automatic part-time job (and stops it
 * starting), school clubs share the two-club cap with
 * enrichment clubs, and student halls are quoted and joined
 * through the flatshare owner, deposit and all. */
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, getCountry, countryNameInSentence } from '../data/countries.js';
import { eraLocalCost, eraSalary, convertCurrency } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import { chargeFamilyEducation, familyCanCover } from './educationFunding.js';
import { nurserySubsidyFor, childBenefitQuote } from './parentalLeave.js';
import { benefitQuote } from './benefitsSupport.js';
import { ensureBenefitsRecord } from '../data/benefitsSupportData.js';
import { partTimeMinAge } from './childDevelopment.js';
import { latestSchoolReview } from './schoolReview.js';
import { flatshareQuote, joinFlatshare } from './flatshare.js';
import { childPocketMoneyMonthly } from './economyEngine.js';
import {
  SCHOOL_YOUTH_COUNTRY, schoolYouthProfile, applicationSystemFor,
  ensureSchoolYouthRecord
} from '../data/schoolYouthData.js';

export { SCHOOL_YOUTH_COUNTRY, ensureSchoolYouthRecord };
const round = v => Math.round(Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const moneyIn = (v, country) => formatMoney(round(v), country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const era = (S, anchor2026, country = S.country) => round(eraLocalCost(anchor2026, country, S.year));
export const ensureSchoolYouth = S => ensureSchoolYouthRecord(S);
function vitalsMove(S, person, key, delta) {
  const v = person?.vitals;
  if (v) v[key] = clamp((Number(v[key]) || 0) + delta);
}
function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
const personOf = (S, who) => who === 'player' ? S.player : S.people?.[who];
const nameOf = (S, who) => who === 'player' ? 'You' : (S.people?.[who]?.firstName || 'Your child');
const ageOf = (S, who) => Number(personOf(S, who)?.age) || 0;
const validWho = (S, who) => who === 'player'
  || (!!S.people?.[who]?.alive && (S.relations?.childIds || []).includes(who));
const countryOf = (S, who) => who === 'player' ? S.country
  : (S.people?.[who]?.residenceCountry || S.country);
const inPlayerMoney = (S, amountLocal, country) =>
  round(convertCurrency(amountLocal, country, S.country, S.year));
/* Who pays: a child's costs come from the player's cash; the
   player as a schoolchild is paid for by family savings where
   they cover it, else their own cash, exactly as school fees
   and youth pathways already decide. */
function payerCheck(S, who, fee) {
  if (fee <= 0) return { ok: true, payer: 'none' };
  if (who !== 'player') return S.money.cash >= fee ? { ok: true, payer: 'cash' } : { ok: false, payer: 'cash' };
  if (familyCanCover(S, fee)) return { ok: true, payer: 'family' };
  if (S.money.cash >= fee) return { ok: true, payer: 'cash' };
  return { ok: false, payer: 'none' };
}
function payFee(S, who, fee, label) {
  if (fee <= 0) return 'none';
  const check = payerCheck(S, who, fee);
  if (!check.ok) return null;
  if (check.payer === 'family') { if (!chargeFamilyEducation(S, fee)) return null; return 'family'; }
  walletMove(S, -fee, label, 'education');
  return 'cash';
}
const payerWords = payer => payer === 'family' ? "paid from your family's savings"
  : payer === 'cash' ? 'paid from cash' : 'no fee';
function standingMove(S, who, delta) {
  if (who === 'player') {
    S.education ??= {};
    S.education.academicSkill = clamp((Number(S.education.academicSkill) || 55) + delta, 0, 100);
    return;
  }
  const ch = S.people?.[who];
  if (ch) ch.schoolExamStanding = Math.max(20, Math.min(100, (ch.schoolExamStanding ?? 70) + delta));
}
const standingOf = (S, who) => who === 'player'
  ? round(S.education?.academicSkill ?? 55)
  : round(S.people?.[who]?.schoolExamStanding ?? 70);
const hashPct = key => hashSeed(key) % 100;
const pathwayOf = (S, who) => S.youthPathways?.homeschool?.[who] ? 'homeschool'
  : S.youthPathways?.boarding?.[who] ? 'boarding' : null;

/* ================= Wraparound care =================
 * Childminder, babysitter, breakfast club, after-school club
 * and holiday club: the hours around the school day and the
 * working day. Priced monthly so the settlement can carry it;
 * a babysitter is 4 evenings a month and a holiday club is
 * 1 week in each of the 3 school holidays, smoothed over the
 * year, both said in the quote. The subsidy reads the existing
 * owners (nursery subsidy under 6, a child benefit claim, a
 * school-meals claim) and takes the largest one standing,
 * never two together. A second child in the same form gets
 * the sibling discount while both stand. */
export const CARE_KINDS = {
  childminder: { label: 'childminder', minAge: 0, maxAge: 11, fromField: null },
  babysitter: { label: 'babysitter', minAge: 0, maxAge: 12, fromField: null },
  breakfast: { label: 'breakfast club', minAge: 5, maxAge: 11, fromField: 'breakfastFrom' },
  afterschool: { label: 'after-school club', minAge: 5, maxAge: 14, fromField: 'afterFrom' },
  holiday: { label: 'holiday club', minAge: 5, maxAge: 14, fromField: 'holidayFrom' }
};
function careBaseMonthly(S, country, kind) {
  const w = schoolYouthProfile(country).wrap;
  if (kind === 'childminder') return era(S, w.childminder, country);
  if (kind === 'babysitter') return era(S, w.babysitterEvening, country) * 4;
  if (kind === 'breakfast') return era(S, w.breakfast, country);
  if (kind === 'afterschool') return era(S, w.afterSchool, country);
  return round(era(S, w.holidayWeek, country) * 3 / 12);
}
function careSubsidy(S, child, country) {
  const w = schoolYouthProfile(country).wrap;
  const nursery = nurserySubsidyFor(S, child);
  if (nursery.pct > 0) return { pct: nursery.pct, source: 'the nursery subsidy on your child benefit claim' };
  if (!(w.subsidyPct > 0) || S.year < w.subsidyFrom) return { pct: 0, source: '' };
  if (ensureBenefitsRecord(S).claims?.schoolMeals)
    return { pct: w.subsidyPct, source: 'your free school meals and school-cost help claim' };
  if (childBenefitQuote(S).claimed)
    return { pct: w.subsidyPct, source: 'your child benefit claim' };
  return { pct: 0, source: '' };
}
/* The one price: base, sibling discount, subsidy, in that
   order, rounded once at each named step so the quote, the
   button and the monthly charge are the same figure. */
export function carePrice(S, childId, kind) {
  const y = ensureSchoolYouth(S);
  const child = S.people?.[childId];
  const country = child?.residenceCountry || S.country;
  const w = schoolYouthProfile(country).wrap;
  const baseLocal = careBaseMonthly(S, country, kind);
  const sibling = Object.values(y.care).some(r => r.kind === kind && r.childId !== childId);
  const siblingPct = sibling ? w.siblingPct : 0;
  const afterSibling = round(baseLocal * (1 - siblingPct));
  const subsidy = careSubsidy(S, child, country);
  const monthlyLocal = round(afterSibling * (100 - subsidy.pct) / 100);
  return { country, baseLocal, sibling, siblingPct, subsidyPct: subsidy.pct,
    subsidySource: subsidy.source, monthlyLocal,
    monthlyPlayerLocal: inPlayerMoney(S, monthlyLocal, country) };
}
export function wraparoundQuote(S, childId, kind) {
  const y = ensureSchoolYouth(S);
  const meta = CARE_KINDS[kind];
  const child = S.people?.[childId];
  if (!meta || !child?.alive || !(S.relations?.childIds || []).includes(childId))
    return { ok: false, modelled: true, words: 'That child is not on your record.' };
  const name = child.firstName || 'Your child';
  const country = child.residenceCountry || S.country;
  const prof = schoolYouthProfile(country);
  const key = `${childId}:${kind}`;
  if (y.care[key])
    return { ok: false, modelled: true,
      words: `${name} already has a ${meta.label} arrangement (modelled). Stop it before starting another.` };
  if (country !== S.country)
    return { ok: false, modelled: true,
      words: `${name} lives in ${countryNameInSentence(country)}. Wraparound care here is not theirs to attend (modelled).` };
  if (child.age < meta.minAge || child.age > meta.maxAge)
    return { ok: false, modelled: true,
      words: `A ${meta.label} here covers ages ${meta.minAge} to ${meta.maxAge} (modelled); ${name} is ${child.age}.` };
  if (meta.fromField && S.year < prof.wrap[meta.fromField])
    return { ok: false, modelled: true,
      words: `No ${meta.label} is modelled in ${countryNameInSentence(country)} in ${S.year}: it reaches ordinary families from ${prof.wrap[meta.fromField]} (modelled). A childminder or a babysitter is the road in this era. Nothing is charged.` };
  if (kind === 'childminder' && child.nursery?.year === S.year)
    return { ok: false, modelled: true,
      words: `${name} has a paid nursery place this year (modelled), which already buys this care. A childminder beside it would charge for the same hours twice, so nothing is charged.` };
  if ((kind === 'breakfast' || kind === 'afterschool' || kind === 'holiday')
      && pathwayOf(S, childId))
    return { ok: false, modelled: true,
      words: pathwayOf(S, childId) === 'boarding'
        ? `${name} boards at school (modelled), so the school day already includes these hours. Nothing is charged.`
        : `${name} is educated at home (modelled), so there is no school day to wrap care around. Nothing is charged.` };
  const p = carePrice(S, childId, kind);
  const shape = kind === 'babysitter'
    ? `4 evenings a month at ${moneyIn(era(S, prof.wrap.babysitterEvening, country), country)} an evening`
    : kind === 'holiday'
      ? `1 week in each of the 3 school holidays at ${moneyIn(era(S, prof.wrap.holidayWeek, country), country)} a week, smoothed over the year`
      : kind === 'childminder'
        ? 'weekday care in the childminder\'s home, and it replaces the automatic under-6 childcare bill for this child, never beside it'
        : kind === 'breakfast'
          ? 'the hour before school, breakfast included, on school days'
          : 'the hours after school until the end of the working day, on school days';
  const words = `${/^[aeiou]/i.test(meta.label) ? 'An' : 'A'} ${meta.label} for ${name} in ${countryNameInSentence(country)} (modelled; ${prof.note}): ${shape}. The list price is ${moneyIn(p.baseLocal, country)} a month${p.sibling ? `, less the ${round(p.siblingPct * 100)}% sibling discount while a brother or sister is in the same form, ${moneyIn(round(p.baseLocal * (1 - p.siblingPct)), country)}` : ''}${p.subsidyPct > 0 ? `, less a ${p.subsidyPct}% subsidy through ${p.subsidySource} (modelled)` : ', with no subsidy standing on your record'}. Exactly ${moneyIn(p.monthlyLocal, country)} a month is charged, first month on starting, and 2 unpaid months end the arrangement. It ends by itself at age ${meta.maxAge + 1}.`;
  return { ok: true, kind, childId, country, ...p, modelled: true, words };
}
export function startWraparound(S, childId, kind) {
  const y = ensureSchoolYouth(S);
  const q = wraparoundQuote(S, childId, kind);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const name = nameOf(S, childId);
  if (S.money.cash < q.monthlyPlayerLocal)
    return { ...cashRefusal(S, `Starting a ${CARE_KINDS[kind].label} for ${name}`, q.monthlyPlayerLocal), quote: q };
  walletMove(S, -q.monthlyPlayerLocal,
    `${CARE_KINDS[kind].label[0].toUpperCase()}${CARE_KINDS[kind].label.slice(1)} for ${name} (modelled)`, 'family');
  const rec = { childId, kind, country: q.country, startedAbs: absIdx(S),
    arrearsLocal: 0, unpaidMonths: 0, monthsPaid: 1, modelled: true };
  y.care[`${childId}:${kind}`] = rec;
  const msg = `${name} started ${/^[aeiou]/i.test(CARE_KINDS[kind].label) ? 'an' : 'a'} ${CARE_KINDS[kind].label} in ${countryNameInSentence(q.country)} (modelled): exactly ${money(S, q.monthlyPlayerLocal)} a month, first month charged now${q.subsidyPct > 0 ? ` after the ${q.subsidyPct}% subsidy through ${q.subsidySource}` : ''}${q.sibling ? ' with the sibling discount standing' : ''}.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, quote: q, chargedLocal: q.monthlyPlayerLocal, record: rec };
}
export function stopWraparound(S, childId, kind) {
  const y = ensureSchoolYouth(S);
  const key = `${childId}:${kind}`;
  if (!y.care[key]) return { ok: false, msg: `No ${CARE_KINDS[kind]?.label || 'care'} arrangement stands for ${nameOf(S, childId)}.` };
  delete y.care[key];
  const msg = `The ${CARE_KINDS[kind].label} for ${nameOf(S, childId)} ended at your word (modelled). The monthly charge stops; nothing already paid comes back.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
/* Read by economyEngine's automatic childcare bill: a chosen
   childminder already buys this child's care. */
export function hasChildminder(S, childId) {
  return !!S?.schoolYouth?.care?.[`${childId}:childminder`];
}

/* ================= The school year =================
 * Uniform, school meals and the school trip, priced once a
 * year with a hardship waiver that reads the free-school-meals
 * claim (parent side) or the family tier (player as a child).
 * Parents' evening and the report are free and once a year;
 * the report names subjects and reads the standing and the
 * teacher review already on file. Homework is a routine with
 * a bounded yearly effect. Music, swimming and sport clubs
 * charge by the term and share the two-club cap with the
 * enrichment clubs a parent already buys. */
function hardshipWaiver(S, who) {
  if (who !== 'player') {
    if (ensureBenefitsRecord(S).claims?.schoolMeals)
      return { pct: 100, source: 'your free school meals and school-cost help claim' };
    const q = benefitQuote(S, 'schoolMeals');
    if (q.ok && q.monthly > 0)
      return { pct: 0, source: '', eligible: true };
    return { pct: 0, source: '' };
  }
  if (S.familyTier === 'struggling')
    return { pct: 100, source: 'the hardship waiver on your family\'s means' };
  if (S.familyTier === 'working')
    return { pct: 50, source: 'a half hardship waiver on your family\'s means' };
  return { pct: 0, source: '' };
}
export function schoolYearQuote(S, who) {
  ensureSchoolYouth(S);
  if (!validWho(S, who)) return { ok: false, modelled: true, words: 'That child is not on your record.' };
  const name = nameOf(S, who);
  const age = ageOf(S, who);
  const country = countryOf(S, who);
  const prof = schoolYouthProfile(country);
  if (age < 5 || age > 17)
    return { ok: false, modelled: true,
      words: `School-year costs here cover ages 5 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  const path = pathwayOf(S, who);
  if (path === 'boarding')
    return { ok: false, modelled: true,
      words: `${name} boards at school (modelled): uniform, meals and trips sit inside the boarding term fee, so nothing is charged twice.` };
  if (path === 'homeschool')
    return { ok: false, modelled: true,
      words: `${name} is educated at home (modelled): there is no uniform, no school meals and no school trip to charge for.` };
  const rec = ensureSchoolYouth(S).schoolYear[who];
  if (rec?.paidYear === S.year)
    return { ok: false, modelled: true,
      words: `This year's uniform, meals and trip for ${name} are already paid (modelled): ${moneyIn(rec.paidLocal, country)} for ${S.year}. One school year, paid once.` };
  const uniformLocal = era(S, prof.school.uniform, country);
  const mealMonthLocal = era(S, prof.school.mealMonth, country);
  const mealsLocal = mealMonthLocal * 9;
  const tripLocal = era(S, prof.school.trip, country);
  const waiver = hardshipWaiver(S, who);
  const uniformDue = round(uniformLocal * (100 - round(waiver.pct / 2)) / 100);
  const mealsDue = round(mealsLocal * (100 - waiver.pct) / 100);
  const tripDue = round(tripLocal * (100 - waiver.pct) / 100);
  const totalLocal = uniformDue + mealsDue + tripDue;
  const mealsWords = prof.school.mealMonth === 0
    ? 'school meals are free at the point of use here, so meals cost nothing'
    : `school meals ${moneyIn(mealMonthLocal, country)} a month for the 9 term months, ${moneyIn(mealsLocal, country)} in all`;
  const waiverWords = waiver.pct > 0
    ? ` The hardship waiver through ${waiver.source} (modelled) takes ${waiver.pct}% off meals and the trip and ${round(waiver.pct / 2)}% off uniform.`
    : waiver.eligible
      ? ' Free school meals and school-cost help stands unclaimed on the Finance tab (modelled): claim it and the hardship waiver takes meals and the trip to nothing.'
      : ' No hardship waiver stands on this record.';
  const words = `The school year for ${name} in ${countryNameInSentence(country)} (modelled): uniform ${moneyIn(uniformLocal, country)} for the year, ${mealsWords}, and 1 school trip ${moneyIn(tripLocal, country)}.${waiverWords} Exactly ${moneyIn(totalLocal, country)} is charged once for ${S.year}, and the same year is never charged twice.`;
  return { ok: true, who, country, uniformLocal, mealMonthLocal, mealsLocal,
    tripLocal, waiverPct: waiver.pct, waiverSource: waiver.source,
    eligibleUnclaimed: !!waiver.eligible, totalLocal,
    totalPlayerLocal: inPlayerMoney(S, totalLocal, country), modelled: true, words };
}
function schoolYearRecord(S, who) {
  const y = ensureSchoolYouth(S);
  if (!y.schoolYear[who] || typeof y.schoolYear[who] !== 'object')
    y.schoolYear[who] = { who, paidYear: null, paidLocal: 0, homework: null,
      clubs: [], parentsEveningYear: null, report: null, conductYear: null,
      effectYear: null, modelled: true };
  const rec = y.schoolYear[who];
  if (!Array.isArray(rec.clubs)) rec.clubs = [];
  return rec;
}
export function paySchoolYear(S, who) {
  const q = schoolYearQuote(S, who);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const name = nameOf(S, who);
  const payer = payFee(S, who, q.totalPlayerLocal,
    `School year uniform, meals and trip, ${name} (modelled)`);
  if (!payer) return { ...cashRefusal(S, `The school year for ${name}`, q.totalPlayerLocal), quote: q };
  const rec = schoolYearRecord(S, who);
  rec.paidYear = S.year; rec.paidLocal = q.totalLocal;
  const msg = who === 'player'
    ? `Your school year is paid for ${S.year} (modelled): uniform, meals and the school trip, exactly ${money(S, q.totalPlayerLocal)}, ${payerWords(payer)}${q.waiverPct > 0 ? ` after the hardship waiver through ${q.waiverSource}` : ''}.`
    : `The school year for ${name} is paid for ${S.year} (modelled): uniform, meals and the school trip, exactly ${money(S, q.totalPlayerLocal)}, ${payerWords(payer)}${q.waiverPct > 0 ? ` after the hardship waiver through ${q.waiverSource}` : ''}.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, quote: q, chargedLocal: q.totalPlayerLocal };
}
const SUBJECTS_YOUNG = ['Mathematics', 'English', 'Science', 'History', 'Geography', 'Art'];
const SUBJECTS_OLD = ['Mathematics', 'English', 'Biology', 'Chemistry', 'History', 'Geography'];
export function schoolReportFor(S, who) {
  const rec = ensureSchoolYouth(S).schoolYear[who];
  return rec?.report || null;
}
export function attendParentsEvening(S, who) {
  if (!validWho(S, who)) return { ok: false, msg: 'That child is not on your record.' };
  const name = nameOf(S, who);
  const age = ageOf(S, who);
  if (age < 5 || age > 17)
    return { ok: false, msg: `Parents' evening here covers school ages 5 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  if (pathwayOf(S, who) === 'homeschool')
    return { ok: false, msg: `${name} is educated at home (modelled): there is no parents' evening, the inspection and the exam are the record.` };
  const rec = schoolYearRecord(S, who);
  if (rec.parentsEveningYear === S.year)
    return { ok: false, msg: `This year's parents' evening for ${name} already happened (modelled), and the school report is on the record. One evening a year.` };
  rec.parentsEveningYear = S.year;
  const base = standingOf(S, who);
  const subjects = (age >= 12 ? SUBJECTS_OLD : SUBJECTS_YOUNG).map(subject => ({
    subject,
    grade: clamp(base + (hashPct(`${who}:subject:${subject}:${S.year}`) % 17) - 8, 5, 100)
  }));
  const best = [...subjects].sort((a, b) => b.grade - a.grade)[0];
  const weakest = [...subjects].sort((a, b) => a.grade - b.grade)[0];
  const review = who === 'player' ? latestSchoolReview(S) : null;
  const teacherWords = review
    ? ` ${review.teacherName}'s yearly review stands beside it: ${review.grade}/100, attendance ${review.attendancePct}%, behaviour ${review.behaviourLabel}.`
    : '';
  const subjectLine = subjects.map(s => `${s.subject} ${s.grade}/100`).join(', ');
  rec.report = { year: S.year, subjects, best: best.subject, weakest: weakest.subject,
    standing: base, modelled: true };
  const msg = who === 'player'
    ? `Parents' evening and your school report for ${S.year} (modelled): ${subjectLine}. ${best.subject} is the strongest subject and ${weakest.subject} is where the work is.${teacherWords}`
    : `Parents' evening for ${name} and the school report for ${S.year} (modelled): ${subjectLine}. ${best.subject} is the strongest subject and ${weakest.subject} is where the work is.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, report: rec.report };
}
export function setHomeworkRoutine(S, who, routine) {
  if (!validWho(S, who)) return { ok: false, msg: 'That child is not on your record.' };
  if (!['steady', 'light'].includes(routine)) return { ok: false, msg: 'Choose a steady or a light homework routine.' };
  const name = nameOf(S, who);
  const age = ageOf(S, who);
  if (age < 6 || age > 17)
    return { ok: false, msg: `A homework routine here covers school ages 6 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  const rec = schoolYearRecord(S, who);
  if (rec.homework === routine)
    return { ok: false, msg: `${name} already keeps a ${routine} homework routine (modelled).` };
  rec.homework = routine;
  const pocket = who === 'player' ? childPocketMoneyMonthly(S) : 0;
  const msg = routine === 'steady'
    ? `${name} keeps a steady homework routine (modelled): the work is done the evening it is set, exam standing rises a little over the school year, and detention and truancy grow less likely.${pocket > 0 ? ` Pocket money of ${money(S, pocket)} a month from your parents stands beside it, unchanged.` : ''}`
    : `${who === 'player' ? 'You keep' : `${name} keeps`} a light homework routine (modelled): evenings are freer and happier, standing holds still, and detention and truancy grow likelier.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg };
}
export const SCHOOL_CLUBS = {
  music: { label: 'music club', effect: { happiness: 2, smarts: 1 },
    words: 'choir, orchestra or band practice after school' },
  swimming: { label: 'swimming club', effect: { health: 2 },
    words: 'weekly lengths at the pool with a coach' },
  sport: { label: 'school sport', effect: { health: 2, happiness: 1 },
    words: 'training twice a week and weekend matches' }
};
export function schoolClubQuote(S, who, kind) {
  const meta = SCHOOL_CLUBS[kind];
  if (!meta || !validWho(S, who)) return { ok: false, modelled: true, words: 'That club is not on offer.' };
  const name = nameOf(S, who);
  const age = ageOf(S, who);
  const country = countryOf(S, who);
  if (age < 5 || age > 17)
    return { ok: false, modelled: true,
      words: `School clubs here cover ages 5 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  if (pathwayOf(S, who))
    return { ok: false, modelled: true,
      words: pathwayOf(S, who) === 'boarding'
        ? `${name} boards at school (modelled): clubs sit inside the boarding term, so nothing is charged twice.`
        : `${name} is educated at home (modelled): the home-education club is the social road, not a school club.` };
  const rec = ensureSchoolYouth(S).schoolYear[who];
  const mine = rec?.clubs || [];
  if (mine.some(c => c.kind === kind))
    return { ok: false, modelled: true, words: `${name} is already in the ${meta.label} (modelled). One place, paid by the term.` };
  const enrichment = who === 'player' ? 0
    : (Array.isArray(S.people[who]?.clubTerms) ? S.people[who].clubTerms : []).filter(t => t.year === S.year).length;
  if (mine.length + enrichment >= 2)
    return { ok: false, modelled: true,
      words: `${name} already has 2 clubs this year (modelled), school and enrichment together. A third leaves no week for school or sleep.` };
  const termLocal = era(S, schoolYouthProfile(country).school.clubTerm, country);
  const eff = Object.entries(meta.effect).map(([k, v]) => `${k} +${v}`).join(', ');
  const words = `The ${meta.label} for ${who === 'player' ? 'you' : name} (modelled): ${meta.words}. Exactly ${moneyIn(termLocal, country)} a term, 3 terms a year (September, January, April), first term on joining. Over a school year it gives ${eff}, bounded, and no more however long it runs.`;
  return { ok: true, who, kind, country, termLocal,
    termPlayerLocal: inPlayerMoney(S, termLocal, country), modelled: true, words };
}
export function joinSchoolClub(S, who, kind) {
  const q = schoolClubQuote(S, who, kind);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const name = nameOf(S, who);
  const payer = payFee(S, who, q.termPlayerLocal,
    `${SCHOOL_CLUBS[kind].label[0].toUpperCase()}${SCHOOL_CLUBS[kind].label.slice(1)} term, ${name} (modelled)`);
  if (!payer) return { ...cashRefusal(S, `The ${SCHOOL_CLUBS[kind].label} for ${name}`, q.termPlayerLocal), quote: q };
  const rec = schoolYearRecord(S, who);
  rec.clubs.push({ kind, country: q.country, startedAbs: absIdx(S),
    chargedTermKey: `${S.year}-${S.month}`, arrearsLocal: 0, modelled: true });
  const msg = `${who === 'player' ? 'You' : name} joined the ${SCHOOL_CLUBS[kind].label} (modelled): exactly ${money(S, q.termPlayerLocal)} a term, first term charged now, ${payerWords(payer)}.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, quote: q, chargedLocal: q.termPlayerLocal };
}
export function leaveSchoolClub(S, who, kind) {
  const rec = ensureSchoolYouth(S).schoolYear[who];
  const club = rec?.clubs?.find(c => c.kind === kind);
  if (!club) return { ok: false, msg: `${nameOf(S, who)} is not in the ${SCHOOL_CLUBS[kind]?.label || 'club'} (modelled).` };
  rec.clubs = rec.clubs.filter(c => c.kind !== kind);
  const msg = `${nameOf(S, who)} left the ${SCHOOL_CLUBS[kind].label} (modelled). The term charge stops from the next term; the term already paid is not refunded.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg };
}
/* Detention and truancy, bounded: once a school year at most,
   likelier when coasting, on a light homework routine and at
   low standing, and never for a young child. The parent
   consequence is a meeting and, where the table says a fine
   is real, one modelled fine charged once — never a spiral. */
export function schoolConductYear(S, who) {
  if (!validWho(S, who)) return null;
  const age = ageOf(S, who);
  if (age < 11 || age > 17 || pathwayOf(S, who)) return null;
  const rec = schoolYearRecord(S, who);
  if (rec.conductYear === S.year) return null;
  rec.conductYear = S.year;
  const effort = who === 'player' ? (S.education?.studyEffort || 'normal') : 'normal';
  let risk = 8;
  if (effort === 'coasting') risk += 14;
  if (effort === 'hard') risk -= 5;
  if (rec.homework === 'light') risk += 10;
  if (rec.homework === 'steady') risk -= 6;
  if (standingOf(S, who) < 50) risk += 8;
  if (standingOf(S, who) >= 75) risk -= 4;
  risk = Math.max(0, Math.min(45, risk));
  if (hashPct(`${who}:conduct:${S.year}`) >= risk) return null;
  const truancy = hashPct(`${who}:conduct-kind:${S.year}`) < 45;
  const name = nameOf(S, who);
  const country = countryOf(S, who);
  standingMove(S, who, -1);
  vitalsMove(S, personOf(S, who), 'happiness', -1);
  let fineLocal = 0;
  if (truancy) {
    const fine = era(S, schoolYouthProfile(country).school.truancyFine, country);
    if (fine > 0 && who !== 'player') {
      fineLocal = inPlayerMoney(S, fine, country);
      if (S.money.cash >= fineLocal)
        walletMove(S, -fineLocal, `Truancy penalty notice, ${name} (modelled)`, 'family');
      else {
        ensureSchoolYouth(S).arrearsLocal += fineLocal;
        fineLocal = -fineLocal;
      }
    }
  }
  const fineWords = !truancy ? ''
    : fineLocal > 0 ? ` A penalty notice of exactly ${money(S, fineLocal)} was charged to you as the parent (modelled), once, and the school wants a meeting.`
    : fineLocal < 0 ? ` A penalty notice of exactly ${money(S, -fineLocal)} stands in arrears against you as the parent (modelled), charged once, and the school wants a meeting.`
    : who === 'player' ? ' The school told your parents and wants a meeting; any penalty notice is theirs as parents, never charged to you (modelled).'
    : ' The school wants a meeting with you; no parent fine is modelled here.';
  const msg = truancy
    ? (who === 'player'
      ? `Truancy: you skipped school and the school found out (modelled). Exam standing slips a little.${fineWords}`
      : `Truancy: ${name} skipped school and the school found out (modelled). Exam standing slips a little.${fineWords}`)
    : (who === 'player'
      ? 'Detention: you kept your name on the school record this term and served a detention after school (modelled). Exam standing slips a little, and your parents were told.'
      : `Detention: ${name} kept their name on the school record this term and served a detention after school (modelled). Exam standing slips a little, and the school told you.`);
  recordJournal(S, msg, 'school');
  return { kind: truancy ? 'truancy' : 'detention', fineLocal: Math.abs(fineLocal), msg };
}

/* ================= Teen transition =================
 * A paper round and a Saturday job, chosen instead of the
 * automatic part-time job childDevelopment starts on its own:
 * the age law is read from that owner, the hours cap and the
 * paper-round age from this table, pay is exact and monthly,
 * and half of a child's pay is saved where the record can see
 * it. Pocket money is the existing owner's and stands beside
 * the pay, never replaced by it. */
export const TEEN_JOBS = {
  'paper-round': { label: 'paper round', hours: 6, payFactor: 0.08, from: 1960, to: 2100 },
  'saturday-job': { label: 'Saturday job', hours: 8, payFactor: 0.18, from: 1960, to: 2100 },
  babysitting: { label: 'babysitting', hours: 6, payFactor: 0.10, from: 1960, to: 2100 },
  'cafe-counter': { label: 'cafe counter', hours: 10, payFactor: 0.22, from: 1980, to: 2100 }
};
function teenMinAge(S, who, kind) {
  const country = countryOf(S, who);
  const general = partTimeMinAge(country, S.year);
  if (kind === 'paper-round') return schoolYouthProfile(country).teen.paperAge;
  if (kind === 'babysitting') return Math.max(14, general - 1);
  return general;
}
export function teenWorkQuote(S, who, kind) {
  const meta = TEEN_JOBS[kind];
  if (!meta || !validWho(S, who)) return { ok: false, modelled: true, words: 'That job is not on offer.' };
  const name = nameOf(S, who);
  const age = ageOf(S, who);
  const country = countryOf(S, who);
  const prof = schoolYouthProfile(country);
  const y = ensureSchoolYouth(S);
  if (y.teenWork[who])
    return { ok: false, modelled: true,
      words: `${name} already works a ${TEEN_JOBS[y.teenWork[who].kind].label} (modelled). Stop it before starting another; school hours are not endless.` };
  if (who !== 'player' && S.people[who]?.development?.partTimeJob)
    return { ok: false, modelled: true,
      words: `${name} already has part-time work on the record (modelled). One job beside school, never two.` };
  if (who === 'player' && S.career?.employed && S.career?.job)
    return { ok: false, modelled: true,
      words: 'You already hold a job (modelled). A teen job beside it is not modelled.' };
  if (pathwayOf(S, who) === 'boarding')
    return { ok: false, modelled: true,
      words: `${name} boards at school (modelled), so a job at home in term time is not theirs to hold.` };
  if (S.year < meta.from || S.year > meta.to)
    return { ok: false, modelled: true,
      words: kind === 'paper-round'
        ? `The paper round is not modelled in ${countryNameInSentence(country)} in ${S.year}: printed papers delivered by children end in this table in ${meta.to} (modelled). A Saturday job is the road now. Nothing is charged.`
        : `A ${meta.label} is not modelled in ${S.year}: it reaches teenagers from ${meta.from} (modelled). Nothing is charged.` };
  const minAge = teenMinAge(S, who, kind);
  if (!minAge)
    return { ok: false, modelled: true,
      words: `No paper round is modelled in ${countryNameInSentence(country)} (modelled): children do not deliver the papers here. A Saturday job from age ${partTimeMinAge(country, S.year)} is the road.` };
  if (age < minAge || age > 17)
    return { ok: false, modelled: true,
      words: `A ${meta.label} here is lawful from age ${minAge} to 17 in a school week (modelled law); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  const hours = Math.min(meta.hours, prof.teen.hoursCap);
  const entryMonthly = eraSalary(getCountry(country).annualSalaryTiers2026.entry / 12, country, S.year);
  const monthlyLocal = Math.max(1, round(entryMonthly * meta.payFactor * hours / meta.hours));
  const pocket = who === 'player' ? childPocketMoneyMonthly(S) : 0;
  const words = `${/^[aeiou]/i.test(meta.label) ? 'An' : 'A'} ${meta.label} for ${who === 'player' ? 'you' : name} in ${countryNameInSentence(country)} (modelled): lawful from age ${minAge}, ${hours} hours a week inside the ${prof.teen.hoursCap}-hour school-week cap (modelled law), paying exactly ${moneyIn(monthlyLocal, country)} a month. ${who === 'player'
    ? `Half is saved on the record and half is yours to spend; pocket money${pocket > 0 ? ` of ${money(S, pocket)} a month` : ''} from your parents stands beside it, unchanged, because the two are different money.`
    : `Half is saved into ${name}'s own savings and half is spent, the same split the automatic part-time job uses.`} ${hours > 8
    ? 'At over 8 hours a week exam standing slips a little over a school year (modelled).'
    : 'At 8 hours a week or under exam standing does not slip for the work (modelled).'} It ends by itself at 18.`;
  return { ok: true, who, kind, country, minAge, hours, hoursCap: prof.teen.hoursCap,
    monthlyLocal, monthlyPlayerLocal: inPlayerMoney(S, monthlyLocal, country),
    pocketMonthlyLocal: pocket, modelled: true, words };
}
export function startTeenWork(S, who, kind) {
  const q = teenWorkQuote(S, who, kind);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const y = ensureSchoolYouth(S);
  y.teenWork[who] = { who, kind, country: q.country, hours: q.hours,
    monthlyLocal: q.monthlyLocal, startedAbs: absIdx(S), lastPaidAbs: null,
    monthsPaid: 0, paidThisYear: 0, paidYear: S.year, totalPaidLocal: 0,
    savedLocal: 0, effectYear: null, modelled: true };
  const name = nameOf(S, who);
  const msg = `${who === 'player' ? 'You' : name} started a ${TEEN_JOBS[kind].label} in ${countryNameInSentence(q.country)} (modelled): ${q.hours} hours a week inside the ${q.hoursCap}-hour school-week cap, exactly ${moneyIn(q.monthlyLocal, q.country)} a month, half of it saved.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, quote: q, record: y.teenWork[who] };
}
export function stopTeenWork(S, who) {
  const y = ensureSchoolYouth(S);
  const rec = y.teenWork[who];
  if (!rec) return { ok: false, msg: `${nameOf(S, who)} holds no teen job (modelled).` };
  delete y.teenWork[who];
  const msg = `${nameOf(S, who)} stopped the ${TEEN_JOBS[rec.kind].label} (modelled): ${moneyIn(rec.totalPaidLocal, rec.country)} paid in all, ${moneyIn(rec.savedLocal, rec.country)} of it saved. What was saved stays saved.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
function payTeenMonth(S, who, rec) {
  const payPlayer = inPlayerMoney(S, rec.monthlyLocal, rec.country);
  const saved = Math.floor(rec.monthlyLocal / 2);
  rec.monthsPaid += 1;
  rec.paidThisYear = (rec.paidYear === S.year ? rec.paidThisYear : 0) + 1;
  rec.paidYear = S.year;
  rec.totalPaidLocal += rec.monthlyLocal;
  rec.savedLocal += saved;
  if (who === 'player') {
    walletMove(S, payPlayer, `${TEEN_JOBS[rec.kind].label[0].toUpperCase()}${TEEN_JOBS[rec.kind].label.slice(1)} pay (modelled)`, 'work');
  } else {
    const ch = S.people[who];
    ch.career ??= {};
    ch.career.savingsLocal = (Number(ch.career.savingsLocal) || 0) + saved;
  }
  return payPlayer;
}

/* ================= Careers, subjects, application =================
 * Careers advice once a year, a subject set that feeds named
 * university routes, and one application through the country's
 * own system: a personal statement where the system has one,
 * an honest lock where it does not, and Clearing or a late
 * round where those are real. The application buys a decision;
 * enrolment and its fees stay with the existing owner. */
export const SUBJECT_SETS = {
  science: { label: 'sciences', subjects: ['Mathematics', 'Biology', 'Chemistry', 'Physics'],
    routes: ['medicine', 'engineering', 'cs', 'pharmacy'],
    words: 'the road to medicine, engineering, computing and pharmacy' },
  humanities: { label: 'humanities', subjects: ['History', 'Geography', 'Literature', 'Languages'],
    routes: ['law', 'media', 'education', 'business'],
    words: 'the road to law, media, education and business' },
  business: { label: 'business and economics', subjects: ['Economics', 'Mathematics', 'Business Studies', 'Languages'],
    routes: ['business', 'law', 'cs'],
    words: 'the road to business, law and computing' },
  creative: { label: 'creative subjects', subjects: ['Art', 'Music', 'Drama', 'Literature'],
    routes: ['media', 'education', 'architecture'],
    words: 'the road to media, education and architecture' },
  vocational: { label: 'vocational subjects', subjects: ['Practical Technology', 'Mathematics', 'Business Studies', 'Science'],
    routes: ['engineering', 'business', 'education'],
    words: 'the road to applied engineering, business and education' }
};
const MAJOR_BARS = { medicine: 92, dentistry: 90, pharmacy: 88, engineering: 80,
  architecture: 78, cs: 78, law: 75, business: 65, media: 60, education: 55 };
const PRIVATE_ADVICE_COUNTRIES = ['egy', 'sau', 'uae', 'ind', 'bra', 'tur'];
export function careersAdviceQuote(S, who) {
  if (!validWho(S, who)) return { ok: false, modelled: true, words: 'That child is not on your record.' };
  const name = nameOf(S, who);
  const age = ageOf(S, who);
  const country = countryOf(S, who);
  if (age < 13 || age > 17)
    return { ok: false, modelled: true,
      words: `Careers advice here covers ages 13 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  const rec = ensureSchoolYouth(S).careers[who];
  if (rec?.adviceYear === S.year)
    return { ok: false, modelled: true,
      words: `${name} already had careers advice this year (modelled). Once a year is what a school gives; subject choices are the next step.` };
  const priv = PRIVATE_ADVICE_COUNTRIES.includes(country) || S.year < 1990;
  const feeLocal = priv ? round(era(S, schoolYouthProfile(country).school.clubTerm, country) / 2) : 0;
  const chosen = rec?.subjectSet ? SUBJECT_SETS[rec.subjectSet] : null;
  const words = `Careers advice for ${who === 'player' ? 'you' : name} in ${countryNameInSentence(country)} (modelled): ${priv
    ? `a private adviser, exactly ${moneyIn(feeLocal, country)} for the session, because school careers advice is thin here in ${S.year}`
    : 'the school careers adviser, free, as schools here provide it'}. It reads the school report and the subjects on the record${chosen ? ` — ${chosen.label}, ${chosen.words}` : ' and names which subject set feeds which university route'}, and it strengthens a later application a bounded amount. Once a year.`;
  return { ok: true, who, country, feeLocal,
    feePlayerLocal: inPlayerMoney(S, feeLocal, country), private: priv, modelled: true, words };
}
export function attendCareersAdvice(S, who) {
  const q = careersAdviceQuote(S, who);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const name = nameOf(S, who);
  const payer = payFee(S, who, q.feePlayerLocal, `Careers advice, ${name} (modelled)`);
  if (!payer) return { ...cashRefusal(S, `Careers advice for ${name}`, q.feePlayerLocal), quote: q };
  const y = ensureSchoolYouth(S);
  y.careers[who] ??= { who, subjectSet: null, adviceYear: null, adviceCount: 0, modelled: true };
  y.careers[who].adviceYear = S.year;
  y.careers[who].adviceCount += 1;
  const msg = q.feePlayerLocal > 0
    ? `${who === 'player' ? 'You' : name} had careers advice in ${countryNameInSentence(q.country)} (modelled): exactly ${money(S, q.feePlayerLocal)}, ${payerWords(payer)}. The adviser read the school report and named which subjects feed which university route.`
    : `${who === 'player' ? 'You' : name} had careers advice at school in ${countryNameInSentence(q.country)} (modelled), free. The adviser read the school report and named which subjects feed which university route.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, quote: q, chargedLocal: q.feePlayerLocal };
}
export function chooseSubjectSet(S, who, setId) {
  const set = SUBJECT_SETS[setId];
  if (!set || !validWho(S, who)) return { ok: false, msg: 'That subject set is not on offer.' };
  const name = nameOf(S, who);
  const age = ageOf(S, who);
  if (age < 13 || age > 17)
    return { ok: false, msg: `Subject choices here are made at ages 13 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  const y = ensureSchoolYouth(S);
  y.careers[who] ??= { who, subjectSet: null, adviceYear: null, adviceCount: 0, modelled: true };
  const rec = y.careers[who];
  if (rec.subjectSet === setId)
    return { ok: false, msg: `${name} already studies ${set.label} (modelled): ${set.subjects.join(', ')}.` };
  const changing = !!rec.subjectSet;
  rec.subjectSet = setId;
  rec.subjectYear = S.year;
  if (changing) standingMove(S, who, -1);
  const msg = `${who === 'player' ? 'You' : name} chose ${set.label} (modelled): ${set.subjects.join(', ')} — ${set.words}.${changing ? ' Changing subjects mid-course costs a little exam standing while the new work catches up.' : ''} A university route outside these subjects asks for a higher score at application (modelled).`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg };
}
export function subjectFitFor(S, who, majorId) {
  const rec = ensureSchoolYouth(S).careers[who];
  if (!rec?.subjectSet) return { fit: null, barAdj: 0, words: 'No subject set is chosen yet (modelled), so no route is fed or closed by subjects.' };
  const set = SUBJECT_SETS[rec.subjectSet];
  const fit = set.routes.includes(majorId);
  return { fit, barAdj: fit ? 0 : 5,
    words: fit
      ? `${set.label} feeds this route (modelled): the subjects on the record are the ones this course asks for.`
      : `${set.label} does not feed this route (modelled): the application bar stands 5 points higher, because the subjects this course asks for are not on the record.` };
}
export function applicationQuote(S, majorId = 'business') {
  const y = ensureSchoolYouth(S);
  const age = ageOf(S, 'player');
  const prof = schoolYouthProfile(S.country);
  const system = applicationSystemFor(S.country, S.year);
  if (y.application && !y.application.decided)
    return { ok: false, modelled: true,
      words: `An application through ${y.application.system} for ${y.application.majorId} already stands (modelled). One application at a time; draft the statement or wait for the decision.` };
  if (age < 16 || age > 19)
    return { ok: false, modelled: true,
      words: `A university application here is made at ages 16 to 19 (modelled); you are ${age}.` };
  if (S.education?.university)
    return { ok: false, modelled: true, words: 'You are already enrolled at university (modelled). A second application is not modelled here.' };
  const feeLocal = era(S, prof.apply.fee, S.country);
  const fit = subjectFitFor(S, 'player', majorId);
  const bar = (MAJOR_BARS[majorId] ?? 65) + fit.barAdj;
  const clearingWords = prof.apply.clearing === 'clearing'
    ? 'If the score lands within 5 points of the bar, Clearing is the road to a late place (modelled)'
    : prof.apply.clearing === 'late'
      ? 'If the score lands within 5 points of the bar, a late or waiting-list round is the road to a place (modelled)'
      : 'There is no clearing or late round modelled here: the score meets the bar or the application waits a year';
  const words = `Applying for ${majorId} through ${system} in ${countryNameInSentence(S.country)} (modelled): ${prof.apply.choices} choice${prof.apply.choices === 1 ? '' : 's'} on one application, a fee of exactly ${money(S, feeLocal)}, ${prof.apply.statement
    ? 'and a personal statement to draft, up to 3 drafts, each strengthening the application a bounded amount'
    : 'and no personal statement in this system — placement runs on the exam score alone, so no statement is invented'}. The modelled bar for this route is ${bar}/100. ${fit.words} ${clearingWords}. The fee buys a decision, not a place; enrolment and tuition stay with the university itself.`;
  return { ok: true, majorId, system, country: S.country, feeLocal, bar,
    statement: prof.apply.statement, clearing: prof.apply.clearing,
    choices: prof.apply.choices, fit: fit.fit, modelled: true, words };
}
export function startApplication(S, majorId = 'business') {
  const q = applicationQuote(S, majorId);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const payer = payFee(S, 'player', q.feeLocal, `University application through ${q.system} (modelled)`);
  if (!payer) return { ...cashRefusal(S, `Applying through ${q.system}`, q.feeLocal), quote: q };
  const y = ensureSchoolYouth(S);
  y.application = { majorId, system: q.system, country: S.country, feeLocal: q.feeLocal,
    bar: q.bar, statement: q.statement, clearing: q.clearing, drafts: 0,
    lastDraftAbs: null, startedAbs: absIdx(S), decided: false, outcome: null, modelled: true };
  const msg = `You applied for ${majorId} through ${q.system} (modelled): exactly ${money(S, q.feeLocal)}, ${payerWords(payer)}, bar ${q.bar}/100.${q.statement ? ' The personal statement is yours to draft.' : ' No personal statement stands in this system; the exam score decides.'}`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, quote: q, chargedLocal: q.feeLocal };
}
export function draftPersonalStatement(S) {
  const y = ensureSchoolYouth(S);
  const app = y.application;
  if (!app || app.decided) return { ok: false, msg: 'No open application stands (modelled). Apply first.' };
  if (!app.statement)
    return { ok: false, msg: `${app.system} has no personal statement (modelled): placement runs on the exam score alone, so there is nothing to draft and nothing is charged.` };
  if (app.drafts >= 3)
    return { ok: false, msg: 'The personal statement has had its 3 drafts (modelled). More polishing does not strengthen it further.' };
  if (app.lastDraftAbs === absIdx(S))
    return { ok: false, msg: 'A draft was written this month (modelled). Let it sit, then draft again.' };
  app.drafts += 1;
  app.lastDraftAbs = absIdx(S);
  const msg = `Personal statement draft ${app.drafts} of 3 is written (modelled): the application stands a bounded amount stronger, and no fee was charged for your own words.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, drafts: app.drafts };
}
export function settleApplication(S) {
  const y = ensureSchoolYouth(S);
  const app = y.application;
  if (!app) return { ok: false, msg: 'No application stands (modelled).' };
  if (app.decided) return { ok: false, msg: `The application already decided (modelled): ${app.outcome}.` };
  const score = S.education?.highSchoolScore;
  if (score == null)
    return { ok: false, msg: 'No exam score stands yet (modelled): the decision waits for the secondary exam result.' };
  const advice = Math.min(2, y.careers.player?.adviceCount || 0);
  const strength = app.drafts + advice;
  const effective = score + strength;
  app.decided = true;
  app.score = score;
  app.strength = strength;
  if (effective >= app.bar) {
    app.outcome = 'firm place';
    const msg = `A firm place through ${app.system} for ${app.majorId} (modelled): exam score ${score}/100${strength ? ` and ${strength} point${strength === 1 ? '' : 's'} of application strength from drafts and careers advice` : ''} against a bar of ${app.bar}/100. Enrolment and tuition are the university's own next step.`;
    recordJournal(S, msg, 'school');
    return { ok: true, msg, outcome: app.outcome };
  }
  if (app.clearing !== 'none' && effective >= app.bar - 5) {
    app.outcome = app.clearing === 'clearing' ? 'clearing place' : 'late-round place';
    const msg = app.clearing === 'clearing'
      ? `Clearing through ${app.system} found a late place for ${app.majorId} (modelled): exam score ${score}/100${strength ? ` and ${strength} point${strength === 1 ? '' : 's'} of application strength` : ''} against a bar of ${app.bar}/100, inside the 5-point clearing reach. Enrolment and tuition are the university's own next step.`
      : `A late-round place for ${app.majorId} (modelled): exam score ${score}/100${strength ? ` and ${strength} point${strength === 1 ? '' : 's'} of application strength` : ''} against a bar of ${app.bar}/100, inside the 5-point late reach. Enrolment and tuition are the university's own next step.`;
    recordJournal(S, msg, 'school');
    return { ok: true, msg, outcome: app.outcome };
  }
  app.outcome = 'no place this year';
  const msg = `No place this year through ${app.system} for ${app.majorId} (modelled): exam score ${score}/100${strength ? ` and ${strength} point${strength === 1 ? '' : 's'} of application strength` : ''} against a bar of ${app.bar}/100${app.clearing === 'none' ? ', and no clearing or late round stands here' : ', outside even the late reach'}. A gap year, work, or applying again next year are the roads; the fee is not refunded.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, outcome: app.outcome };
}

/* ================= Student living =================
 * Halls of residence vs private rent are the flatshare
 * owner's, quoted and joined through it so deposit, bills and
 * liability are charged once, there. What is new here is the
 * comparison in the education context, freshers week and
 * societies: bounded first-year texture with a price. */
export function studentLivingQuote(S) {
  const prof = schoolYouthProfile(S.country);
  const enrolled = !!S.education?.university;
  const halls = flatshareQuote(S, 'halls', 'single');
  const priv = flatshareQuote(S, 'flatshare', 'single');
  const parts = [];
  if (enrolled && halls.ok)
    parts.push(`Student accommodation in halls of residence (modelled): exactly ${money(S, halls.totalShareLocal)} a month all in, deposit ${money(S, halls.depositLocal)} held as your money, bills inside the one payment`);
  else if (enrolled)
    parts.push(`Student accommodation in halls: ${halls.lock}`);
  else
    parts.push('Student accommodation in halls of residence opens once you are enrolled (modelled): enrol first, then the halls quote stands with its deposit');
  if (priv.ok)
    parts.push(`private rent in a shared house (modelled): exactly ${money(S, priv.totalShareLocal)} a month all in, deposit ${money(S, priv.depositLocal)} held as your money`);
  else
    parts.push(`private rent: ${priv.lock}`);
  if (S.housing?.mode === 'parents')
    parts.push('living at home with your parents costs the board you already pay, and no second rent stands beside it');
  const words = `${parts.join('; ')}. ${prof.student.label[0].toUpperCase()}${prof.student.label.slice(1)} costs exactly ${money(S, era(S, prof.student.freshers))} once in the first year and a society exactly ${money(S, era(S, prof.student.society))} a year, at most 2 societies, each a bounded lift and no more (modelled).`;
  return { ok: enrolled || priv.ok, enrolled, halls, private: priv,
    freshersLocal: era(S, prof.student.freshers),
    societyLocal: era(S, prof.student.society),
    freshersLabel: prof.student.label, modelled: true, words };
}
function studentLifeRecord(S) {
  const y = ensureSchoolYouth(S);
  if (!y.studentLife || typeof y.studentLife !== 'object')
    y.studentLife = { freshersYear: null, societies: [], modelled: true };
  if (!Array.isArray(y.studentLife.societies)) y.studentLife.societies = [];
  return y.studentLife;
}
export function joinFreshers(S) {
  const q = studentLivingQuote(S);
  if (!q.enrolled) return { ok: false, msg: `${q.freshersLabel[0].toUpperCase()}${q.freshersLabel.slice(1)} is for enrolled students (modelled): enrol first.` };
  const uni = S.education.university;
  if ((uni.yearInProgram ?? 1) > 1)
    return { ok: false, msg: `${q.freshersLabel[0].toUpperCase()}${q.freshersLabel.slice(1)} is a first-year week (modelled); you are past it.` };
  const rec = studentLifeRecord(S);
  if (rec.freshersYear != null)
    return { ok: false, msg: `You already did ${q.freshersLabel} (modelled), in ${rec.freshersYear}. Once, at the start.` };
  if (S.money.cash < q.freshersLocal)
    return cashRefusal(S, q.freshersLabel, q.freshersLocal);
  walletMove(S, -q.freshersLocal, `${q.freshersLabel[0].toUpperCase()}${q.freshersLabel.slice(1)} (modelled)`, 'education');
  rec.freshersYear = S.year;
  vitalsMove(S, S.player, 'happiness', 3);
  vitalsMove(S, S.player, 'stress', 1);
  const msg = `${q.freshersLabel[0].toUpperCase()}${q.freshersLabel.slice(1)} at ${uni.name} (modelled): exactly ${money(S, q.freshersLocal)} for the wristband, the societies fair and the first nights out. New faces everywhere, sleep in short supply, and the year feels started.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, chargedLocal: q.freshersLocal };
}
export const SOCIETIES = ['debate society', 'sports society', 'music society', 'film society'];
export function joinSociety(S, society) {
  if (!SOCIETIES.includes(society)) return { ok: false, msg: 'That society is not on offer.' };
  if (!S.education?.university) return { ok: false, msg: 'Societies are for enrolled students (modelled): enrol first.' };
  const rec = studentLifeRecord(S);
  const thisYear = rec.societies.filter(s => s.year === S.year);
  if (thisYear.some(s => s.name === society))
    return { ok: false, msg: `You are already in the ${society} this year (modelled). One membership, paid once.` };
  if (thisYear.length >= 2)
    return { ok: false, msg: 'You already hold 2 societies this year (modelled). A third leaves no week for the degree.' };
  const fee = era(S, schoolYouthProfile(S.country).student.society);
  if (S.money.cash < fee) return cashRefusal(S, `The ${society}`, fee);
  walletMove(S, -fee, `${society[0].toUpperCase()}${society.slice(1)} membership (modelled)`, 'education');
  rec.societies.push({ name: society, year: S.year, feeLocal: fee });
  vitalsMove(S, S.player, 'happiness', 2);
  vitalsMove(S, S.player, 'smarts', 1);
  const msg = `You joined the ${society} (modelled): exactly ${money(S, fee)} for the year. Weekly meetings, a bounded lift, and people who know your name by the second month.`;
  recordJournal(S, msg, 'school');
  return { ok: true, msg, chargedLocal: fee };
}

/* ================= Ticks ================= */
function tickCareMonth(S, y) {
  for (const key of Object.keys(y.care)) {
    const rec = y.care[key];
    const child = S.people?.[rec.childId];
    const meta = CARE_KINDS[rec.kind];
    if (!child?.alive || !meta) { delete y.care[key]; continue; }
    if (child.age > meta.maxAge) {
      delete y.care[key];
      recordJournal(S, `The ${meta.label} for ${child.firstName} ended at age ${child.age} (modelled): past the age it covers, and the monthly charge stops.`, 'family');
      continue;
    }
    const price = carePrice(S, rec.childId, rec.kind);
    if (S.money.cash >= price.monthlyPlayerLocal) {
      walletMove(S, -price.monthlyPlayerLocal,
        `${meta.label[0].toUpperCase()}${meta.label.slice(1)} for ${child.firstName} (modelled)`, 'family');
      rec.monthsPaid += 1;
      rec.unpaidMonths = 0;
    } else {
      rec.arrearsLocal += price.monthlyPlayerLocal;
      rec.unpaidMonths += 1;
      y.arrearsLocal += price.monthlyPlayerLocal;
      if (rec.unpaidMonths >= 2) {
        delete y.care[key];
        recordJournal(S, `Two months of the ${meta.label} for ${child.firstName} stand unpaid (${money(S, rec.arrearsLocal)} in arrears, modelled), so the arrangement ended. The arrears stays owed.`, 'family');
      } else {
        recordJournal(S, `The ${money(S, price.monthlyPlayerLocal)} ${meta.label} month for ${child.firstName} could not be paid and went into arrears: ${money(S, rec.arrearsLocal)} now stands (modelled). A second unpaid month ends the arrangement.`, 'family');
      }
    }
  }
}
function tickClubsTerm(S, who, rec) {
  if (![9, 1, 4].includes(S.month)) return;
  const termKey = `${S.year}-${S.month}`;
  for (const club of [...rec.clubs]) {
    if (club.chargedTermKey === termKey) continue;
    club.chargedTermKey = termKey;
    const termLocal = era(S, schoolYouthProfile(club.country).school.clubTerm, club.country);
    const due = inPlayerMoney(S, termLocal, club.country);
    const payer = payFee(S, who, due,
      `${SCHOOL_CLUBS[club.kind].label[0].toUpperCase()}${SCHOOL_CLUBS[club.kind].label.slice(1)} term, ${nameOf(S, who)} (modelled)`);
    if (!payer) {
      club.arrearsLocal += due;
      ensureSchoolYouth(S).arrearsLocal += due;
      rec.clubs = rec.clubs.filter(c => c !== club);
      recordJournal(S, `The ${money(S, due)} ${SCHOOL_CLUBS[club.kind].label} term for ${nameOf(S, who)} could not be paid (modelled), so the place was given up and the term stands in arrears.`, 'school');
    }
  }
}
function schoolYearEffect(S, who, rec) {
  if (rec.effectYear === S.year) return;
  rec.effectYear = S.year;
  if (rec.homework === 'steady') standingMove(S, who, 1);
  for (const club of rec.clubs) {
    for (const [k, v] of Object.entries(SCHOOL_CLUBS[club.kind].effect))
      vitalsMove(S, personOf(S, who), k, v);
  }
  const teen = ensureSchoolYouth(S).teenWork[who];
  if (teen && teen.hours > 8 && teen.effectYear !== S.year) {
    teen.effectYear = S.year;
    standingMove(S, who, -1);
  }
}
/* Monthly tick, after the settlement's wallet moves. Deduped
   by month, so a settlement run twice charges once. */
export function tickSchoolYouthAfterSettlement(S) {
  if (!S || !S.player) return;
  const y = ensureSchoolYouth(S);
  const idx = absIdx(S);
  if (y.lastTickAbs === idx) return;
  y.lastTickAbs = idx;
  tickCareMonth(S, y);
  for (const who of Object.keys(y.schoolYear)) {
    if (who === 'player' && S.player.age < 18) continue;
    if (who !== 'player' && !S.people?.[who]?.alive) { delete y.schoolYear[who]; continue; }
    tickClubsTerm(S, who, y.schoolYear[who]);
    if (S.month === 9) {
      schoolYearEffect(S, who, y.schoolYear[who]);
      schoolConductYear(S, who);
    }
  }
  for (const who of Object.keys(y.teenWork)) {
    const rec = y.teenWork[who];
    if (ageOf(S, who) >= 18) {
      delete y.teenWork[who];
      recordJournal(S, `${nameOf(S, who)}'s ${TEEN_JOBS[rec.kind].label} ended at 18 (modelled): ${moneyIn(rec.totalPaidLocal, rec.country)} paid in all, ${moneyIn(rec.savedLocal, rec.country)} of it saved.`, 'family');
      continue;
    }
    if (rec.lastPaidAbs === idx) continue;
    rec.lastPaidAbs = idx;
    payTeenMonth(S, who, rec);
    if (S.month === 9)
      recordJournal(S, `${nameOf(S, who)}'s ${TEEN_JOBS[rec.kind].label} paid ${moneyIn(rec.monthlyLocal, rec.country)} a month this year (modelled), half of it saved: ${moneyIn(rec.savedLocal, rec.country)} saved in all.`, 'family');
  }
}
/* The player as a schoolchild ticks yearly, on the childhood
   turn beside pocket money: 12 months of teen pay, 3 club
   terms, homework and club effects, and conduct once. The
   paid-months guard means a life that also ticked monthly
   never pays a thirteenth month. */
export function tickSchoolYouthYearly(S) {
  if (!S || !S.player || S.player.age >= 18) return;
  const y = ensureSchoolYouth(S);
  const rec = y.schoolYear.player;
  if (rec) {
    for (const club of [...rec.clubs]) {
      for (let t = 0; t < 3; t++) {
        const termLocal = era(S, schoolYouthProfile(club.country).school.clubTerm, club.country);
        const due = inPlayerMoney(S, termLocal, club.country);
        const payer = payFee(S, 'player', due,
          `${SCHOOL_CLUBS[club.kind].label[0].toUpperCase()}${SCHOOL_CLUBS[club.kind].label.slice(1)} term (modelled)`);
        if (!payer) {
          club.arrearsLocal += due;
          y.arrearsLocal += due;
          rec.clubs = rec.clubs.filter(c => c !== club);
          recordJournal(S, `The ${money(S, due)} ${SCHOOL_CLUBS[club.kind].label} term could not be paid (modelled), so the place was given up and the term stands in arrears.`, 'school');
          break;
        }
      }
    }
    schoolYearEffect(S, 'player', rec);
  }
  if (S.player.age >= 11 && S.education?.schoolId) schoolConductYear(S, 'player');
  const teen = y.teenWork.player;
  if (teen) {
    const already = teen.paidYear === S.year ? teen.paidThisYear : 0;
    const months = Math.max(0, 12 - already);
    for (let i = 0; i < months; i++) payTeenMonth(S, 'player', teen);
    if (months > 0)
      recordJournal(S, `Your ${TEEN_JOBS[teen.kind].label} paid ${moneyIn(teen.monthlyLocal, teen.country)} a month this year (modelled), half of it saved: ${moneyIn(teen.savedLocal, teen.country)} saved in all, beside your pocket money.`, 'family');
  }
}

export function schoolYouthAction(S, kind, id, arg) {
  switch (kind) {
    case 'care-start': return startWraparound(S, id, arg);
    case 'care-stop': return stopWraparound(S, id, arg);
    case 'school-year-pay': return paySchoolYear(S, id);
    case 'parents-evening': return attendParentsEvening(S, id);
    case 'homework': return setHomeworkRoutine(S, id, arg);
    case 'club-join': return joinSchoolClub(S, id, arg);
    case 'club-leave': return leaveSchoolClub(S, id, arg);
    case 'teen-start': return startTeenWork(S, id, arg);
    case 'teen-stop': return stopTeenWork(S, id);
    case 'careers-advice': return attendCareersAdvice(S, id);
    case 'subject-set': return chooseSubjectSet(S, id, arg);
    case 'apply-start': return startApplication(S, arg || 'business');
    case 'apply-draft': return draftPersonalStatement(S);
    case 'apply-settle': return settleApplication(S);
    case 'freshers': return joinFreshers(S);
    case 'society': return joinSociety(S, arg);
    case 'halls-join': return joinFlatshare(S, 'halls', 'single');
    case 'private-join': return joinFlatshare(S, 'flatshare', 'single');
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}

/* Education panel: wraparound care for each young child, the
   school year for each school-age person, teen work, careers
   and subjects, the application, and student living. Each
   fact once; a form a country or era does not have says so in
   one line, on its button's quote. */
export function renderSchoolYouthHtml(S, esc) {
  if (!S || !S.player) return '';
  const y = ensureSchoolYouth(S);
  const age = ageOf(S, 'player');
  const kids = (S.relations?.childIds || []).map(id => S.people?.[id])
    .filter(c => c?.alive && (Number(c.age) || 0) < 18);
  const btn = (kind, label, id = '', arg = '') =>
    `<button class="btn btn-sm" data-action="school-youth" data-kind="${kind}"${id ? ` data-id="${esc(id)}"` : ''}${arg ? ` data-arg="${esc(arg)}"` : ''}>${esc(label)}</button>`;
  const section = (title, lines, buttons) =>
    `<div class="ui-mb-2"><strong>${esc(title)}</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`;
  const blocks = [];

  /* Wraparound care, the parent side. */
  const careKids = kids.filter(c => c.age <= 14);
  if (careKids.length) {
    const lines = []; const buttons = [];
    for (const c of careKids) {
      const standing = Object.values(y.care).filter(r => r.childId === c.id);
      for (const rec of standing) {
        const p = carePrice(S, c.id, rec.kind);
        lines.push(`${c.firstName}'s ${CARE_KINDS[rec.kind].label} stands (modelled): exactly ${money(S, p.monthlyPlayerLocal)} a month${p.subsidyPct > 0 ? ` after the ${p.subsidyPct}% subsidy through ${p.subsidySource}` : ''}${rec.arrearsLocal > 0 ? `, ${money(S, rec.arrearsLocal)} in arrears` : ''}.`);
        buttons.push(btn('care-stop', `Stop ${c.firstName}'s ${CARE_KINDS[rec.kind].label}`, c.id, rec.kind));
      }
      for (const kind of Object.keys(CARE_KINDS)) {
        if (standing.some(r => r.kind === kind)) continue;
        const q = wraparoundQuote(S, c.id, kind);
        if (q.ok) buttons.push(btn('care-start',
          `${CARE_KINDS[kind].label[0].toUpperCase()}${CARE_KINDS[kind].label.slice(1)} for ${c.firstName} · ${money(S, q.monthlyPlayerLocal)} a month (modelled)`, c.id, kind));
      }
    }
    if (!lines.length)
      lines.push('Wraparound care around the school and working day (modelled): a childminder, a babysitter, breakfast and after-school clubs and a holiday club, each priced in full on its button, with sibling discount and any subsidy standing already inside the figure.');
    blocks.push(section('Wraparound care: childminder, babysitter and clubs', lines, buttons));
  }

  /* The school year, both sides. */
  const schoolWhos = [];
  if (age >= 5 && age <= 17) schoolWhos.push('player');
  for (const c of kids) if (c.age >= 5) schoolWhos.push(c.id);
  if (schoolWhos.length) {
    const lines = []; const buttons = [];
    for (const who of schoolWhos) {
      const q = schoolYearQuote(S, who);
      lines.push(q.words);
      if (q.ok) buttons.push(btn('school-year-pay',
        `Pay the school year for ${nameOf(S, who)} · ${money(S, q.totalPlayerLocal)} (modelled)`, who));
      const rec = y.schoolYear[who];
      if (rec?.report)
        lines.push(`School report for ${nameOf(S, who)}, ${rec.report.year} (modelled): ${rec.report.subjects.map(s => `${s.subject} ${s.grade}/100`).join(', ')}.`);
      if (rec?.parentsEveningYear !== S.year && !pathwayOf(S, who))
        buttons.push(btn('parents-evening', `Parents' evening and school report (${nameOf(S, who)})`, who));
      if (ageOf(S, who) >= 6) {
        if (rec?.homework !== 'steady') buttons.push(btn('homework', `Steady homework routine (${nameOf(S, who)})`, who, 'steady'));
        if (rec?.homework !== 'light') buttons.push(btn('homework', `Light homework routine (${nameOf(S, who)})`, who, 'light'));
      }
      for (const club of rec?.clubs || [])
        buttons.push(btn('club-leave', `Leave the ${SCHOOL_CLUBS[club.kind].label} (${nameOf(S, who)})`, who, club.kind));
      for (const kind of Object.keys(SCHOOL_CLUBS)) {
        const cq = schoolClubQuote(S, who, kind);
        if (cq.ok) buttons.push(btn('club-join',
          `${SCHOOL_CLUBS[kind].label[0].toUpperCase()}${SCHOOL_CLUBS[kind].label.slice(1)} for ${nameOf(S, who)} · ${money(S, cq.termPlayerLocal)} a term (modelled)`, who, kind));
      }
    }
    blocks.push(section('The school year: uniform, meals, trip, report and clubs', lines, buttons));
  }

  /* Teen work, careers and subjects. */
  const teenWhos = [];
  if (age >= 11 && age <= 17) teenWhos.push('player');
  for (const c of kids) if (c.age >= 11) teenWhos.push(c.id);
  if (teenWhos.length) {
    const lines = []; const buttons = [];
    for (const who of teenWhos) {
      const teen = y.teenWork[who];
      if (teen) {
        lines.push(`${nameOf(S, who)} works a ${TEEN_JOBS[teen.kind].label} (modelled): ${teen.hours} hours a week, exactly ${moneyIn(teen.monthlyLocal, teen.country)} a month, ${moneyIn(teen.savedLocal, teen.country)} saved in all.`);
        buttons.push(btn('teen-stop', `Stop the ${TEEN_JOBS[teen.kind].label} (${nameOf(S, who)})`, who));
      } else {
        for (const kind of Object.keys(TEEN_JOBS)) {
          const q = teenWorkQuote(S, who, kind);
          if (q.ok) buttons.push(btn('teen-start',
            `${TEEN_JOBS[kind].label[0].toUpperCase()}${TEEN_JOBS[kind].label.slice(1)} for ${nameOf(S, who)} · ${moneyIn(q.monthlyLocal, q.country)} a month (modelled)`, who, kind));
        }
      }
      if (ageOf(S, who) >= 13) {
        const cq = careersAdviceQuote(S, who);
        lines.push(cq.words);
        if (cq.ok) buttons.push(btn('careers-advice',
          `Careers advice for ${nameOf(S, who)}${cq.feePlayerLocal > 0 ? ` · ${money(S, cq.feePlayerLocal)}` : ' · free'} (modelled)`, who));
        const chosen = y.careers[who]?.subjectSet;
        if (chosen)
          lines.push(`${nameOf(S, who)} studies ${SUBJECT_SETS[chosen].label} (modelled): ${SUBJECT_SETS[chosen].subjects.join(', ')} — ${SUBJECT_SETS[chosen].words}.`);
        for (const setId of Object.keys(SUBJECT_SETS)) {
          if (setId === chosen) continue;
          buttons.push(btn('subject-set', `Choose ${SUBJECT_SETS[setId].label} (${nameOf(S, who)})`, who, setId));
        }
      }
    }
    blocks.push(section('Teen work, careers advice and subject choices', lines, buttons));
  }

  /* The application and student living. */
  if (age >= 16 && age <= 25) {
    const lines = []; const buttons = [];
    if (y.application && !y.application.decided) {
      const app = y.application;
      lines.push(`An application for ${app.majorId} through ${app.system} stands (modelled): bar ${app.bar}/100, fee ${money(S, app.feeLocal)} paid${app.statement ? `, personal statement at draft ${app.drafts} of 3` : ', no personal statement in this system'}.`);
      if (app.statement && app.drafts < 3)
        buttons.push(btn('apply-draft', 'Draft the personal statement'));
      if (S.education?.highSchoolScore != null)
        buttons.push(btn('apply-settle', 'Take the application decision'));
    } else if (age <= 19 && !S.education?.university) {
      const q = applicationQuote(S, 'business');
      lines.push(q.words);
      if (q.ok) {
        for (const majorId of ['medicine', 'engineering', 'cs', 'business', 'law', 'education']) {
          const mq = applicationQuote(S, majorId);
          buttons.push(btn('apply-start',
            `Apply for ${majorId} through ${mq.system} · ${money(S, mq.feeLocal)} fee, bar ${mq.bar}/100 (modelled)`, '', majorId));
        }
      }
    }
    const living = studentLivingQuote(S);
    lines.push(living.words);
    if (living.enrolled && living.halls.ok)
      buttons.push(btn('halls-join', `Move into halls of residence · ${money(S, living.halls.totalShareLocal)} a month (modelled)`));
    if (living.private.ok)
      buttons.push(btn('private-join', `Private rent, shared house · ${money(S, living.private.totalShareLocal)} a month (modelled)`));
    const rec = y.studentLife;
    if (living.enrolled && (S.education.university.yearInProgram ?? 1) <= 1 && rec?.freshersYear == null)
      buttons.push(btn('freshers', `${living.freshersLabel[0].toUpperCase()}${living.freshersLabel.slice(1)} · ${money(S, living.freshersLocal)} (modelled)`));
    if (living.enrolled) {
      for (const society of SOCIETIES) {
        if ((rec?.societies || []).some(s => s.name === society && s.year === S.year)) continue;
        buttons.push(btn('society', `Join the ${society} · ${money(S, living.societyLocal)} a year (modelled)`, '', society));
      }
    }
    if (lines.length) blocks.push(section('University application and student living', lines, buttons));
  }

  if (!blocks.length) return '';
  return `<div class="card"><div class="section-head"><h3>School and youth daily life</h3><span class="muted">Modelled figures</span></div>${blocks.join('')}</div>`;
}
