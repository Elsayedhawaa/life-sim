/* Weak33-A — youth pathways: homeschooling, boarding school,
 * gap year / working holiday, au pair, and child trust / junior
 * savings. ONE owner for the routes a young life can take that
 * the game did not have: audit on base weak32 bf3f03d4 measured
 * "homeschool", "boarding school", "working holiday" and
 * "junior ISA" in zero files. The country tables and their
 * honest no-system cases live in data/youthPathwaysData.js.
 *
 * Money rules, the same as every weak slice: quote = charge to
 * the unit, every figure labelled modelled where it is printed,
 * era gates named in the words, and no money printer — a
 * homeschooling parent gives up paid hours, boarding fees only
 * leave, a working holiday nets casual wages less tax and
 * living costs inside an age window that closes, au pair pocket
 * money is capped by an hours cap, and junior savings are
 * capped, locked until 18 and paid to the child, never back to
 * the parent. Outcomes (an inspection, homesickness, a host
 * family that does not fit) use a hash of the record and the
 * date, never the life's seeded stream, so adding this system
 * does not move any other roll in a saved life. The monthly
 * tick runs after the settlement's wallet moves, beside the
 * home-leisure tick, and only ever touches pathways the player
 * chose to start: an old save with none of them is charged
 * nothing and told nothing.
 *
 * Standing effects are bounded against the school routes that
 * already exist: the free local school slips exam standing 3 a
 * year, a paid local year adds 2, international adds 4
 * (educationFunding). Homeschooling adds 1 with a club and
 * nothing without one; boarding adds 3. Neither route is a
 * shortcut past a paid school, and both cost real money or
 * real parental time. */
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import { addLanguage } from '../core/stateTruth.js';
import { chargeFamilyEducation, familyCanCover, educationFamilyPayers } from './educationFunding.js';
import { LANGUAGE_NAMES, languageLevelWord } from './leisureLife.js';
import {
  YOUTH_COUNTRY, WORKING_HOLIDAY, AU_PAIR_HOSTS, youthProfile,
  homeschoolStatusFor, juniorSchemeFor, workingHolidayDestinationsFor,
  auPairHostsFor, ensureYouthPathwaysRecord
} from '../data/youthPathwaysData.js';

export { YOUTH_COUNTRY, WORKING_HOLIDAY, AU_PAIR_HOSTS, ensureYouthPathwaysRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const moneyIn = (v, country) => formatMoney(round(v), country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const yearsWord = n => `${n} year${n === 1 ? '' : 's'}`;
const pctWord = p => `${Math.round(p * 100)}%`;
const era = (S, anchor2026, country = S.country) => round(eraLocalCost(anchor2026, country, S.year));
/* A destination figure in the player's own money, exact: the
   era cost in destination money, converted at the year's rate
   and rounded once. Quotes print both monies; charges move the
   player-money figure and nothing else. */
const inPlayerMoney = (S, anchor2026, country) =>
  round(convertCurrency(era(S, anchor2026, country), country, S.country, S.year));
const countryName = c => getCountry(c)?.name || c;
export const ensureYouthPathways = S => ensureYouthPathwaysRecord(S);
function vitalsMove(S, person, key, delta) {
  const v = person?.vitals;
  if (v) v[key] = clamp((Number(v[key]) || 0) + delta);
}
function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
/* Who a pathway is for: 'player' (the player as a schoolchild
   or young adult) or a living child of the player. */
const personOf = (S, who) => who === 'player' ? S.player : S.people?.[who];
const nameOf = (S, who) => who === 'player' ? 'You' : (S.people?.[who]?.firstName || 'Your child');
const ageOf = (S, who) => Number(personOf(S, who)?.age) || 0;
const validWho = (S, who) => who === 'player'
  || (!!S.people?.[who]?.alive && (S.relations?.childIds || []).includes(who));
const countryOf = (S, who) => who === 'player' ? S.country
  : (S.people?.[who]?.residenceCountry || S.country);
/* Who pays: a child's costs come from the player's cash; the
   player as a schoolchild is paid for by family savings where
   they cover it, else their own cash, exactly as school fees
   and learning support already decide. */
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
/* Exam standing moves the same record schooling writes, bounded
   to the same 20..100 the free-local slip and paid years use. */
function standingMove(S, who, delta) {
  if (who === 'player') {
    S.education ??= {};
    S.education.academicSkill = clamp((Number(S.education.academicSkill) || 55) + delta, 0, 100);
    return;
  }
  const ch = S.people?.[who];
  if (ch) ch.schoolExamStanding = Math.max(20, Math.min(100, (ch.schoolExamStanding ?? 70) + delta));
}
const hashPct = key => hashSeed(key) % 100;

/* ================= Homeschooling =================
 * Lawful, restricted or banned by country and era, said in one
 * honest sentence where it cannot be done. Where it can: a
 * parent's time is the real price (modelled lost pay while a
 * child of the player is homeschooled and the player works),
 * curriculum and exam entry are charged each September, a club
 * answers the socialisation gap for a monthly fee, inspection
 * happens where the table says it does, and returning to school
 * is a transition with a small settling cost, not a free toggle.
 * One homeschooled child at a time per family teaching load is
 * NOT the rule — siblings can share the kitchen table — but the
 * lost-pay deduction is taken once however many are taught. */
const HOMESCHOOL_LOST_PAY_PCT = 0.15;
export function homeschoolQuote(S, who) {
  const y = ensureYouthPathways(S);
  if (!validWho(S, who)) return { ok: false, modelled: true, words: 'That child is not on your record.' };
  const age = ageOf(S, who);
  const country = countryOf(S, who);
  const p = youthProfile(country).home;
  const status = homeschoolStatusFor(country, S.year);
  const name = nameOf(S, who);
  if (y.homeschool[who]) {
    return { ok: false, modelled: true,
      words: who === 'player'
        ? 'You are already educated at home (modelled). Returning to school is the other route.'
        : `${name} is already educated at home (modelled). Returning to school is the other route.` };
  }
  if (y.boarding[who]) {
    return { ok: false, modelled: true,
      words: `${name} boards at school (modelled), so home education cannot also run. End the boarding place first.` };
  }
  if (age < 6 || age >= 18) {
    return { ok: false, modelled: true,
      words: `Home education here covers school ages 6 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  }
  if (who !== 'player' && S.people[who]?.schoolEnrollment?.until > absIdx(S)) {
    return { ok: false, modelled: true,
      words: `${name} has a paid school year already running (modelled), so home education starts when that year ends, not beside it.` };
  }
  if (status === 'banned') {
    return { ok: false, status, modelled: true,
      words: `Homeschooling is not an option in ${countryName(country)} in ${S.year}: ${p.note}. ${who === 'player' ? 'You stay' : `${name} stays`} in school.` };
  }
  const curriculumLocal = era(S, p.curriculum, country);
  const examLocal = era(S, p.examFee, country);
  const clubLocal = era(S, p.clubMonthly, country);
  const yearlyLocal = curriculumLocal + examLocal;
  const inspectionWords = p.inspection === 'inspect'
    ? 'The authorities inspect the education each year (modelled); a poor inspection ends it.'
    : p.inspection === 'exam'
      ? 'Progress is proved by exam each year (modelled).'
      : p.inspection === 'register'
        ? 'The family registers and may be asked how the education is going (modelled).'
        : 'No registration or inspection is modelled here.';
  const restrictionWords = status === 'restricted'
    ? `It is restricted here: ${p.note}.`
    : `It is lawful here: ${p.note}.`;
  const timeWords = who === 'player'
    ? 'Your parents teach you at home, and their time is the real cost (modelled).'
    : `Your time is the real cost: while you teach at home and hold a job, ${pctWord(HOMESCHOOL_LOST_PAY_PCT)} of your monthly pay is given up to shorter hours (modelled${S.career?.job?.monthlyGross ? `, about ${money(S, round(S.career.job.monthlyGross * HOMESCHOOL_LOST_PAY_PCT))} a month on your current pay` : ''}), taken once however many children you teach.`;
  const words = `Educating ${who === 'player' ? 'you' : name} at home in ${countryName(country)} (modelled): ${restrictionWords} Curriculum and materials ${moneyIn(curriculumLocal, country)} a year and exam entry ${moneyIn(examLocal, country)} a year, charged each September (${moneyIn(yearlyLocal, country)} in all, first year on starting). ${timeWords} ${inspectionWords} A home-education club for friends and group work costs ${moneyIn(clubLocal, country)} a month (modelled) and is what keeps exam standing rising; without it standing holds still and loneliness bites a little. Returning to school later is allowed, with a settling term.`;
  return { ok: true, status, country, curriculumLocal, examLocal, clubLocal,
    yearlyLocal, inspection: p.inspection, modelled: true, words };
}
export function startHomeschool(S, who, withClub = true) {
  const y = ensureYouthPathways(S);
  const q = homeschoolQuote(S, who);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const name = nameOf(S, who);
  const dueLocal = round(convertCurrency(q.yearlyLocal, q.country, S.country, S.year));
  const payer = payFee(S, who, dueLocal, `Home education curriculum and exam entry, ${name} (modelled)`);
  if (!payer) return { ...cashRefusal(S, `Starting home education for ${name}`, dueLocal), quote: q };
  y.homeschool[who] = { who, country: q.country, startedAbs: absIdx(S),
    startedYear: S.year, club: !!withClub, arrearsLocal: 0, warnings: 0,
    yearsTaught: 0, chargedSeptYear: S.month >= 9 ? S.year : S.year - 1,
    modelled: true };
  if (who === 'player') {
    S.education ??= {};
    S.education.schoolName = 'Home education (modelled)';
  } else {
    const ch = S.people[who];
    ch.schooling = { status: 'homeschool', schoolName: 'Home education (modelled)',
      systemLabel: 'Home education', checkedYear: S.year };
  }
  const msg = who === 'player'
    ? `You left school to be educated at home in ${countryName(q.country)} (modelled): ${money(S, dueLocal)} for the first year of curriculum and exam entry, ${payerWords(payer)}${withClub ? `, and a home-education club at ${moneyIn(q.clubLocal, q.country)} a month for friends and group work` : ', with no club joined'}. Your parents' time is the real cost.`
    : `${name} left school to be educated at home in ${countryName(q.country)} (modelled): ${money(S, dueLocal)} for the first year of curriculum and exam entry, ${payerWords(payer)}${withClub ? `, and a home-education club at ${moneyIn(q.clubLocal, q.country)} a month for friends and group work` : ', with no club joined'}. Your teaching time comes out of your working hours.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, quote: q, chargedLocal: dueLocal, record: y.homeschool[who] };
}
export function setHomeschoolClub(S, who, join) {
  const y = ensureYouthPathways(S);
  const rec = y.homeschool[who];
  if (!rec) return { ok: false, msg: 'Nobody is educated at home on that record.' };
  const name = nameOf(S, who);
  if (!!rec.club === !!join) {
    return { ok: false, msg: join
      ? `${name} already goes to a home-education club (modelled).`
      : `${name} is not in a home-education club (modelled).` };
  }
  rec.club = !!join;
  const clubLocal = era(S, youthProfile(rec.country).home.clubMonthly, rec.country);
  const msg = join
    ? `${name} joined a home-education club (modelled): ${moneyIn(clubLocal, rec.country)} a month for friends, group work and exam practice.`
    : `${name} left the home-education club (modelled). The ${moneyIn(clubLocal, rec.country)} a month stops, and so does the easy company of other children.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
export function returnToSchool(S, who) {
  const y = ensureYouthPathways(S);
  const rec = y.homeschool[who];
  if (!rec) return { ok: false, msg: 'Nobody is educated at home on that record.' };
  const name = nameOf(S, who);
  delete y.homeschool[who];
  /* A settling term: standing dips a little while routines,
     teachers and a class of strangers become ordinary again. */
  standingMove(S, who, -1);
  vitalsMove(S, personOf(S, who), 'happiness', -2);
  if (who === 'player') {
    if (S.education?.schoolName === 'Home education (modelled)') S.education.schoolName = null;
  } else {
    const ch = S.people[who];
    if (ch?.schooling?.status === 'homeschool') delete ch.schooling;
  }
  const msg = who === 'player'
    ? `You returned to school after ${yearsWord(Math.max(1, rec.yearsTaught + 1))} of home education (modelled). The first term is a settling term: new teachers, new routines, exam standing down a little while it becomes ordinary.${num(rec.arrearsLocal) > 0 ? ` ${money(S, rec.arrearsLocal)} of curriculum arrears is written off with the return.` : ''}`
    : `${name} returned to school after ${yearsWord(Math.max(1, rec.yearsTaught + 1))} of home education (modelled). The first term is a settling term: new teachers, new routines, exam standing down a little while it becomes ordinary.${num(rec.arrearsLocal) > 0 ? ` ${money(S, rec.arrearsLocal)} of curriculum arrears is written off with the return.` : ''}`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
export function homeschoolWords(S, who) {
  const rec = ensureYouthPathways(S).homeschool[who];
  if (!rec) return '';
  const p = youthProfile(rec.country).home;
  const yearlyLocal = era(S, p.curriculum, rec.country) + era(S, p.examFee, rec.country);
  const clubLocal = era(S, p.clubMonthly, rec.country);
  const name = nameOf(S, who);
  return `${who === 'player' ? 'You are' : `${name} is`} educated at home in ${countryName(rec.country)} (modelled, since ${rec.startedYear}): curriculum and exam entry ${moneyIn(yearlyLocal, rec.country)} each September${rec.club ? `, club ${moneyIn(clubLocal, rec.country)} a month` : ', no club joined'}${num(rec.arrearsLocal) > 0 ? `, ${money(S, rec.arrearsLocal)} in arrears` : ''}${rec.warnings > 0 ? `, ${rec.warnings} inspection warning${rec.warnings === 1 ? '' : 's'} standing` : ''}. Exam standing ${rec.club ? 'rises a little each year' : 'holds still without a club'} (modelled).`;
}

/* ================= Boarding school =================
 * Termly fees (3 terms: September, January, April), a
 * means-tested bursary assessed on household income and
 * savings, a 10% sibling discount for the second and later
 * boarding child (bounded: the two together never take the fee
 * below 10% of list, and a full bursary leaves only exeat
 * travel), exeat travel home each term, homesickness in the
 * first year, and a place lost if two terms stand unpaid.
 * Effect bounded: exam standing +3 a year, between a paid local
 * year (+2) and international (+4). */
const BOARDING_SIBLING_PCT = 0.10;
function boardingSiblings(S, who) {
  const y = ensureYouthPathways(S);
  return Object.keys(y.boarding).filter(k => k !== who).length;
}
export function boardingBursaryPct(S, country, who = null) {
  const b = youthProfile(country).board;
  const thresholdLocal = era(S, b.meansThreshold, country);
  /* The means tested are the household paying: the player's own
     job for a child of the player, the parents' incomes for the
     player as a schoolchild. */
  const monthlyIncome = who === 'player'
    ? educationFamilyPayers(S).reduce((n, p) =>
        n + (Number(p.career?.monthlyIncomeNative) || 0), 0)
    : (Number(S.career?.job?.monthlyGross) || 0);
  const incomeLocal = round(convertCurrency(
    monthlyIncome * 12, S.country, country, S.year));
  const cashLocal = round(convertCurrency(num(S.money?.cash), S.country, country, S.year));
  if (thresholdLocal <= 0) return 0;
  let pct = clamp((thresholdLocal - incomeLocal) / thresholdLocal, 0, 1) * b.bursaryMax;
  /* Savings count too: a family holding twice the threshold in
     cash is not the family the bursary fund is for. */
  if (cashLocal > thresholdLocal * 2) pct *= 0.5;
  return Math.round(pct * 100) / 100;
}
export function boardingTermQuote(S, who, bursaryPct = null) {
  const country = countryOf(S, who);
  const b = youthProfile(country).board;
  const listLocal = era(S, b.termFee, country);
  const bursary = bursaryPct == null ? boardingBursaryPct(S, country, who) : bursaryPct;
  const siblingPct = boardingSiblings(S, who) > 0 ? BOARDING_SIBLING_PCT : 0;
  const feeLocal = Math.max(round(listLocal * 0.10),
    round(listLocal * (1 - bursary) * (1 - siblingPct)));
  const exeatLocal = era(S, b.exeat, country);
  return { country, listLocal, bursaryPct: bursary, siblingPct,
    feeLocal, exeatLocal, termLocal: feeLocal + exeatLocal, modelled: true };
}
export function boardingQuote(S, who) {
  const y = ensureYouthPathways(S);
  if (!validWho(S, who)) return { ok: false, modelled: true, words: 'That child is not on your record.' };
  const age = ageOf(S, who);
  const country = countryOf(S, who);
  const b = youthProfile(country).board;
  const name = nameOf(S, who);
  if (y.boarding[who]) {
    return { ok: false, modelled: true,
      words: `${name} already boards at school (modelled). Leaving boarding is the other route.` };
  }
  if (y.homeschool[who]) {
    return { ok: false, modelled: true,
      words: `${name} is educated at home (modelled), so a boarding place cannot also run. Return to school first.` };
  }
  if (!b.exists) {
    return { ok: false, modelled: true,
      words: `No boarding-school system is modelled in ${countryName(country)} (modelled), so there is no place to take.` };
  }
  if (age < 8 || age >= 18) {
    return { ok: false, modelled: true,
      words: `Boarding places here cover ages 8 to 17 (modelled); ${who === 'player' ? 'you are' : `${name} is`} ${age}.` };
  }
  if (who !== 'player' && S.people[who]?.schoolEnrollment?.until > absIdx(S)) {
    return { ok: false, modelled: true,
      words: `${name} has a paid school year already running (modelled), so a boarding place starts when that year ends, not beside it.` };
  }
  const t = boardingTermQuote(S, who);
  const bursaryWords = t.bursaryPct > 0
    ? `A means-tested bursary on your income and savings covers ${pctWord(t.bursaryPct)} of the fee (modelled), so the term fee is ${moneyIn(t.feeLocal, country)}`
    : `No bursary on your income and savings (modelled means test), so the term fee is the full ${moneyIn(t.feeLocal, country)}`;
  const siblingWords = t.siblingPct > 0
    ? `, with the ${pctWord(t.siblingPct)} sibling discount already in that figure`
    : '';
  const words = `A boarding place for ${who === 'player' ? 'you' : name} in ${countryName(country)} (modelled): ${b.note}. List fee ${moneyIn(t.listLocal, country)} a term, 3 terms a year (September, January, April). ${bursaryWords}${siblingWords}. Exeat travel home adds ${moneyIn(t.exeatLocal, country)} a term, so ${moneyIn(t.termLocal, country)} a term in all, first term on starting. The first year is homesick for most children (modelled); exam standing rises a little more than a day school, less than the best international year. Two unpaid terms lose the place.`;
  return { ok: true, ...t, words };
}
export function startBoarding(S, who) {
  const y = ensureYouthPathways(S);
  const q = boardingQuote(S, who);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const name = nameOf(S, who);
  const dueLocal = round(convertCurrency(q.termLocal, q.country, S.country, S.year));
  const payer = payFee(S, who, dueLocal, `Boarding school term fee and exeat travel, ${name} (modelled)`);
  if (!payer) return { ...cashRefusal(S, `The first boarding term for ${name}`, dueLocal), quote: q };
  y.boarding[who] = { who, country: q.country, startedAbs: absIdx(S),
    startedYear: S.year, bursaryPct: q.bursaryPct, arrearsLocal: 0,
    unpaidTerms: 0, termsPaid: 1, yearsBoarded: 0,
    chargedTermKey: `${S.year}-${S.month >= 9 ? 9 : S.month >= 4 ? 4 : 1}`,
    modelled: true };
  if (who === 'player') {
    S.education ??= {};
    S.education.schoolName = 'Boarding school (modelled)';
  } else {
    const ch = S.people[who];
    ch.schooling = { status: 'boarding', schoolName: 'Boarding school (modelled)',
      systemLabel: 'Boarding school', checkedYear: S.year };
  }
  vitalsMove(S, personOf(S, who), 'happiness', -3);
  const msg = who === 'player'
    ? `You started at boarding school in ${countryName(q.country)} (modelled): first term ${money(S, dueLocal)} in all, ${payerWords(payer)}${q.bursaryPct > 0 ? `, bursary covering ${pctWord(q.bursaryPct)} of the fee` : ''}. The first nights away from home are hard ones.`
    : `${name} started at boarding school in ${countryName(q.country)} (modelled): first term ${money(S, dueLocal)} in all, ${payerWords(payer)}${q.bursaryPct > 0 ? `, bursary covering ${pctWord(q.bursaryPct)} of the fee` : ''}. The first nights away from home are hard ones, and the house is quieter.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, quote: q, chargedLocal: dueLocal, record: y.boarding[who] };
}
export function leaveBoarding(S, who) {
  const y = ensureYouthPathways(S);
  const rec = y.boarding[who];
  if (!rec) return { ok: false, msg: 'Nobody boards at school on that record.' };
  const name = nameOf(S, who);
  delete y.boarding[who];
  if (who === 'player') {
    if (S.education?.schoolName === 'Boarding school (modelled)') S.education.schoolName = null;
  } else {
    const ch = S.people[who];
    if (ch?.schooling?.status === 'boarding') delete ch.schooling;
  }
  const msg = `${who === 'player' ? 'You left' : `${name} left`} boarding school after ${yearsWord(Math.max(1, rec.yearsBoarded + 1))} (modelled) and came back to a day school at home.${num(rec.arrearsLocal) > 0 ? ` ${money(S, rec.arrearsLocal)} of term arrears stays owed to the school.` : ' No term fee is owed.'}`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, arrearsLocal: round(rec.arrearsLocal) };
}
export function boardingWords(S, who) {
  const rec = ensureYouthPathways(S).boarding[who];
  if (!rec) return '';
  const t = boardingTermQuote(S, who, rec.bursaryPct);
  const name = nameOf(S, who);
  return `${who === 'player' ? 'You board' : `${name} boards`} at school in ${countryName(rec.country)} (modelled, since ${rec.startedYear}): ${moneyIn(t.termLocal, rec.country)} a term in all (${moneyIn(t.feeLocal, rec.country)} fee${rec.bursaryPct > 0 ? ` after a ${pctWord(rec.bursaryPct)} bursary` : ''}${t.siblingPct > 0 ? `, ${pctWord(t.siblingPct)} sibling discount in` : ''}, plus ${moneyIn(t.exeatLocal, rec.country)} exeat travel), 3 terms a year${num(rec.arrearsLocal) > 0 ? `, ${money(S, rec.arrearsLocal)} in arrears` : ''}. Exam standing rises a little each year (modelled).`;
}

/* ================= Gap year =================
 * One year out between school and whatever comes next, ages 17
 * to 24, once in a life. Three shapes: casual work at home
 * (wages less living costs, experience), travel (a monthly cost
 * and no wage), volunteering (a small monthly cost, experience
 * and people). The year is settled monthly and ends by itself;
 * experience is capped and converts to at most 1 year of career
 * experience, once. A working holiday or au pair year is the
 * same season of life abroad, so the three never run together. */
const GAP_KINDS = {
  work: { label: 'working gap year', wage2026: null, costShare: 0.55,
    words: 'casual work at home, saving what living costs do not take' },
  travel: { label: 'travelling gap year', wage2026: 0, costShare: 1.15,
    words: 'travelling, with no wage coming in' },
  volunteer: { label: 'volunteering gap year', wage2026: 0, costShare: 0.35,
    words: 'volunteering, with keep covered and a small monthly cost' }
};
/* A modelled monthly anchor for casual youth work and living
   costs at home: the working-holiday table's wage and living
   figures where the home country is a destination, elsewhere a
   flat modelled share of the boarding means threshold. One
   function, so quote and tick always agree. */
function homeYouthMonthly(S) {
  const dest = WORKING_HOLIDAY[S.country];
  if (dest) return { wageLocal: era(S, dest.wageMonthly), livingLocal: era(S, dest.livingMonthly) };
  const threshold = youthProfile(S.country).board.meansThreshold;
  return { wageLocal: era(S, Math.round(threshold / 36)),
    livingLocal: era(S, Math.round(threshold / 55)) };
}
export function gapYearQuote(S, kind = 'work') {
  const y = ensureYouthPathways(S);
  const age = ageOf(S, 'player');
  const k = GAP_KINDS[kind] || GAP_KINDS.work;
  if (y.gap) return { ok: false, modelled: true, words: `Your ${GAP_KINDS[y.gap.kind].label} is already running (modelled), ${monthsWord(y.gap.monthsLeft)} left.` };
  if (y.whv) return { ok: false, modelled: true, words: `You are away on a working holiday in ${countryName(y.whv.dest)} (modelled); a gap year at home cannot run beside it.` };
  if (y.aupair) return { ok: false, modelled: true, words: `You are an au pair in ${countryName(y.aupair.dest)} (modelled); a gap year at home cannot run beside it.` };
  if (y.gapDone) return { ok: false, modelled: true, words: 'You already took your gap year (modelled: once in a life).' };
  if (S.career?.job) return { ok: false, modelled: true, words: `You hold a job as ${S.career.job.title || 'an employee'} (modelled); a gap year starts after leaving it, not beside it.` };
  if (age < 17 || age > 24) {
    return { ok: false, modelled: true,
      words: `A gap year here is for ages 17 to 24, between school and what comes next (modelled); you are ${age}.` };
  }
  const { wageLocal, livingLocal } = homeYouthMonthly(S);
  const wage = kind === 'work' ? wageLocal : 0;
  const costLocal = round(livingLocal * k.costShare);
  const netLocal = wage - costLocal;
  const words = `A ${k.label} at home (modelled): 12 months ${k.words}. ${wage > 0 ? `Casual work pays about ${money(S, wage)} a month before living costs of about ${money(S, costLocal)}, so about ${money(S, netLocal)} a month is saved` : `It costs about ${money(S, costLocal)} a month, ${money(S, costLocal * 12)} over the year`}. It counts as experience (modelled, at most 1 year of career experience) and it happens once.`;
  return { ok: true, kind, months: 12, wageLocal: wage, costLocal, netLocal, modelled: true, words };
}
export function startGapYear(S, kind = 'work') {
  const y = ensureYouthPathways(S);
  const q = gapYearQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  y.gap = { kind: q.kind, startedAbs: absIdx(S), monthsLeft: 12,
    wageLocal: q.wageLocal, costLocal: q.costLocal, netLocal: 0, modelled: true };
  const msg = `Your ${GAP_KINDS[q.kind].label} started (modelled): 12 months ${GAP_KINDS[q.kind].words}, settled monthly. University, work or training waits on the other side of it.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg, quote: q, record: y.gap };
}
export function endGapYearEarly(S) {
  const y = ensureYouthPathways(S);
  if (!y.gap) return { ok: false, msg: 'No gap year is running.' };
  const done = 12 - y.gap.monthsLeft;
  const net = y.gap.netLocal;
  y.gap = null;
  y.gapDone = true;
  const msg = `You ended the gap year early after ${monthsWord(done)} (modelled). It netted ${money(S, net)} and the experience still counts, a little.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}

/* ================= Working holiday =================
 * A modelled origin/destination table: age window, proof of
 * funds held in cash before the fee is taken, the fee itself
 * (health surcharge itemised where one is real), work limits
 * in words, casual wages taxed and living costs taken monthly
 * in destination money converted exactly, language gained a
 * bounded amount, and an overstay choice at the end that lands
 * in the existing visa record (entry ban, overstay history).
 * Once per destination; the age window closes for good. */
export function workingHolidayQuote(S, dest) {
  const y = ensureYouthPathways(S);
  const age = ageOf(S, 'player');
  const origin = S.legal?.citizenships?.[0] || S.country;
  const d = WORKING_HOLIDAY[dest];
  if (!d) {
    return { ok: false, modelled: true,
      words: `No working-holiday route is modelled into ${countryName(dest)} (modelled)${dest === 'usa' ? ': the United States has no working holiday visa, and exchange-visitor routes are a different system, not built here' : ''}.` };
  }
  if (y.whv) return { ok: false, modelled: true, words: `You are already on a working holiday in ${countryName(y.whv.dest)} (modelled), ${monthsWord(y.whv.monthsLeft)} left.` };
  if (y.gap) return { ok: false, modelled: true, words: 'Your gap year at home is already running (modelled); a working holiday cannot run beside it.' };
  if (y.aupair) return { ok: false, modelled: true, words: `You are an au pair in ${countryName(y.aupair.dest)} (modelled); a working holiday cannot run beside it.` };
  if (y.whvUsed.includes(dest)) {
    return { ok: false, modelled: true,
      words: `You already used your working holiday in ${countryName(dest)} (modelled: once per country).` };
  }
  if (S.year < d.from) {
    return { ok: false, modelled: true,
      words: `The working-holiday route into ${countryName(dest)} does not exist yet in ${S.year} (modelled: from ${d.from}).` };
  }
  if (!d.hosts.includes(origin) || (d.hostsFrom?.[origin] && S.year < d.hostsFrom[origin])) {
    const dests = workingHolidayDestinationsFor(origin, S.year);
    return { ok: false, modelled: true,
      words: `${countryName(dest)} does not take working holidaymakers from ${countryName(origin)}${d.hostsFrom?.[origin] ? ` until ${d.hostsFrom[origin]}` : ''} (modelled eligibility table). ${dests.length ? `From ${countryName(origin)} the modelled routes are: ${dests.map(countryName).join(', ')}.` : `No working-holiday route is modelled for a passport from ${countryName(origin)} at all.`}` };
  }
  if (age < 18 || age > d.ageMax) {
    return { ok: false, modelled: true,
      words: `A working holiday in ${countryName(dest)} is for ages 18 to ${d.ageMax} (modelled); you are ${age}. The window ${age > d.ageMax ? 'has closed for good' : 'opens at 18'}.` };
  }
  if (S.career?.job) {
    return { ok: false, modelled: true,
      words: `You hold a job as ${S.career.job.title || 'an employee'} (modelled); a working holiday starts after leaving it, not beside it.` };
  }
  if (d.degree && !(S.education?.degrees || []).length) {
    return { ok: false, modelled: true,
      words: `${countryName(dest)}'s Work Holiday Pass needs a degree from a recognised university (modelled), and you do not hold one yet.` };
  }
  const feeLocal = inPlayerMoney(S, d.fee, dest);
  const fundsLocal = inPlayerMoney(S, d.funds, dest);
  const wageLocal = inPlayerMoney(S, d.wageMonthly, dest);
  const livingLocal = inPlayerMoney(S, d.livingMonthly, dest);
  const taxLocal = round(wageLocal * d.taxPct);
  const netLocal = wageLocal - taxLocal - livingLocal;
  const feeWords = d.fee === 0
    ? 'no visa fee (modelled)'
    : `a fee of ${money(S, feeLocal)} (${moneyIn(era(S, d.fee, dest), dest)}${d.feeWords ? `, modelled: ${d.feeWords}` : ', modelled'})`;
  const words = `A working holiday in ${countryName(dest)} (modelled): ${monthsWord(d.months)} for ages 18 to ${d.ageMax}, ${feeWords}, and proof of ${money(S, fundsLocal)} in funds (${moneyIn(era(S, d.funds, dest), dest)}, modelled) held before you go — the funds stay yours, the fee does not come back. Work: ${d.workRule}. Casual work pays about ${money(S, wageLocal)} a month, less ${pctWord(d.taxPct)} tax (${money(S, taxLocal)}) and about ${money(S, livingLocal)} living costs, so about ${money(S, netLocal)} a month is saved (modelled). ${LANGUAGE_NAMES[d.lang]} improves while you are there, a bounded amount. Staying past the end is overstaying, with the usual consequences.`;
  return { ok: true, dest, months: d.months, feeLocal, fundsLocal,
    wageLocal, taxLocal, taxPct: d.taxPct, livingLocal, netLocal,
    lang: d.lang, modelled: true, words };
}
export function startWorkingHoliday(S, dest) {
  const y = ensureYouthPathways(S);
  const q = workingHolidayQuote(S, dest);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.fundsLocal + q.feeLocal) {
    return { ok: false, quote: q,
      msg: `A working holiday in ${countryName(dest)} needs proof of ${money(S, q.fundsLocal)} in funds plus the ${money(S, q.feeLocal)} fee (modelled), and you hold ${money(S, S.money.cash)} in cash. Nothing was charged and no visa was granted.` };
  }
  if (q.feeLocal > 0) walletMove(S, -q.feeLocal, `Working holiday visa fee, ${countryName(dest)} (modelled)`, 'visa');
  y.whv = { dest, startedAbs: absIdx(S), monthsLeft: q.months,
    wageLocal: q.wageLocal, taxLocal: q.taxLocal, livingLocal: q.livingLocal,
    netLocal: 0, lang: q.lang, langGained: 0, monthsDone: 0, overstayMonths: 0, modelled: true };
  y.whvUsed.push(dest);
  const msg = `Working holiday granted for ${countryName(dest)} (modelled): ${monthsWord(q.months)}, fee ${money(S, q.feeLocal)} paid, proof of ${money(S, q.fundsLocal)} shown and still yours. Casual work, tax and living costs settle monthly; come home when the time runs out.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg, quote: q, record: y.whv };
}
function finishWorkingHoliday(S, overstayed) {
  const y = ensureYouthPathways(S);
  const rec = y.whv;
  if (!rec) return null;
  y.whv = null;
  y.experience = Math.min(24, (y.experience || 0) + 12);
  if (S.career) S.career.yearsExperience = (Number(S.career.yearsExperience) || 0) + 1;
  const langName = LANGUAGE_NAMES[rec.lang];
  const pts = S.languageLearning?.[rec.lang]?.points;
  const level = pts != null ? languageLevelWord(pts) : null;
  if (langName && level && level !== 'starting out' && S.education) {
    S.education.languages = addLanguage(S.education.languages || [], `${langName} (${level})`);
  }
  const msg = overstayed
    ? `You came home from ${countryName(rec.dest)} after overstaying your working holiday by ${monthsWord(rec.overstayMonths)} (modelled). The stay netted ${money(S, rec.netLocal)} and the experience counts, but the overstay is on your record.`
    : `You came home from your working holiday in ${countryName(rec.dest)} on time (modelled). It netted ${money(S, rec.netLocal)} over ${monthsWord(rec.monthsDone || 0)}, counts as a year of experience, and your ${langName} is ${level || 'a little better'} now.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg, netLocal: rec.netLocal };
}
export function endWorkingHoliday(S, overstay = false) {
  const y = ensureYouthPathways(S);
  const rec = y.whv;
  if (!rec) return { ok: false, msg: 'No working holiday is running.' };
  if (overstay && rec.monthsLeft > 0) {
    return { ok: false, msg: `Your working holiday in ${countryName(rec.dest)} still has ${monthsWord(rec.monthsLeft)} to run (modelled); overstaying starts only when the time runs out.` };
  }
  if (overstay) {
    /* The existing visa record carries the consequence: an
       entry ban and an overstay history entry, the same fields
       the migration engine writes. */
    S.legal ??= {};
    S.legal.entryBans ??= {};
    S.legal.entryBans[rec.dest] = S.year + 2;
    S.legal.overstayHistory ??= [];
    S.legal.overstayHistory.push({ country: rec.dest,
      months: Math.max(1, rec.overstayMonths), leftVoluntarily: false,
      year: S.year, month: S.month, modelled: true });
    const done = finishWorkingHoliday(S, true);
    const msg = `${done.msg} ${countryName(rec.dest)} bans you from re-entering until ${S.year + 2} (modelled entry ban).`;
    return { ok: true, msg, netLocal: done.netLocal };
  }
  return finishWorkingHoliday(S, false);
}
export function workingHolidayWords(S) {
  const rec = ensureYouthPathways(S).whv;
  if (!rec) return '';
  const net = rec.wageLocal - rec.taxLocal - rec.livingLocal;
  return `Working holiday in ${countryName(rec.dest)} (modelled): ${rec.monthsLeft > 0 ? `${monthsWord(rec.monthsLeft)} left` : `time run out, ${monthsWord(rec.overstayMonths)} overstayed`}, about ${money(S, net)} a month saved after tax and living costs, ${money(S, rec.netLocal)} netted so far.`;
}

/* ================= Au pair =================
 * Going: a host family, room and food, pocket money capped by
 * an hours cap, an agency or programme fee upfront, language
 * gained a bounded amount, and a safeguarding exit that is
 * always open — leave early, or ask the agency to rematch —
 * because a young person in a stranger's house must never be
 * trapped by a fee. Hosting: the same table read from the other
 * side of the kitchen table. */
export function auPairQuote(S, dest, months = 12) {
  const y = ensureYouthPathways(S);
  const age = ageOf(S, 'player');
  const h = AU_PAIR_HOSTS[dest];
  if (!h) {
    return { ok: false, modelled: true,
      words: `No au pair programme is modelled in ${countryName(dest)} (modelled), so there is no placement to take there.` };
  }
  if (y.aupair) return { ok: false, modelled: true, words: `You are already an au pair in ${countryName(y.aupair.dest)} (modelled), ${monthsWord(y.aupair.monthsLeft)} left.` };
  if (y.gap) return { ok: false, modelled: true, words: 'Your gap year at home is already running (modelled); an au pair placement cannot run beside it.' };
  if (y.whv) return { ok: false, modelled: true, words: `You are on a working holiday in ${countryName(y.whv.dest)} (modelled); an au pair placement cannot run beside it.` };
  if (S.year < h.from || (h.until && S.year > h.until)) {
    return { ok: false, modelled: true,
      words: `Au pair placements in ${countryName(dest)} are ${h.until && S.year > h.until ? `closed since ${h.until + 1}` : `not modelled before ${h.from}`} (modelled): ${h.note}.` };
  }
  if (age < 18 || age > h.ageMax) {
    return { ok: false, modelled: true,
      words: `An au pair placement in ${countryName(dest)} is for ages 18 to ${h.ageMax} (modelled); you are ${age}.` };
  }
  if (S.career?.job) {
    return { ok: false, modelled: true,
      words: `You hold a job as ${S.career.job.title || 'an employee'} (modelled); an au pair placement starts after leaving it, not beside it.` };
  }
  const stayMonths = months === 6 ? 6 : 12;
  const agencyLocal = inPlayerMoney(S, h.agency, dest);
  const pocketLocal = inPlayerMoney(S, h.pocket, dest);
  const courseLocal = inPlayerMoney(S, h.course, dest);
  const words = `An au pair placement in ${countryName(dest)} (modelled): ${monthsWord(stayMonths)} living with a host family, room and food included, pocket money ${money(S, pocketLocal)} a month (${moneyIn(era(S, h.pocket, dest), dest)}, modelled) for at most ${h.hoursWeek} hours a week of childcare and light housework. The agency or programme fee is ${money(S, agencyLocal)} upfront (modelled) and a language course about ${money(S, courseLocal)} for the stay. ${h.note[0].toUpperCase()}${h.note.slice(1)}. ${LANGUAGE_NAMES[h.lang]} improves a bounded amount. If the family does not fit, you can ask the agency to rematch or leave early: the fee is not refunded, but nobody can make you stay (modelled safeguarding).`;
  return { ok: true, dest, months: stayMonths, agencyLocal, pocketLocal,
    courseLocal, hoursWeek: h.hoursWeek, lang: h.lang, modelled: true, words };
}
export function startAuPair(S, dest, months = 12, withCourse = true) {
  const y = ensureYouthPathways(S);
  const q = auPairQuote(S, dest, months);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const dueLocal = q.agencyLocal + (withCourse ? q.courseLocal : 0);
  if ((Number(S.money.cash) || 0) < dueLocal) return { ...cashRefusal(S, `The au pair placement in ${countryName(dest)}`, dueLocal), quote: q };
  walletMove(S, -dueLocal, `Au pair agency fee${withCourse ? ' and language course' : ''}, ${countryName(dest)} (modelled)`, 'education');
  y.aupair = { dest, startedAbs: absIdx(S), monthsLeft: q.months,
    pocketLocal: q.pocketLocal, hoursWeek: q.hoursWeek, lang: q.lang,
    langGained: 0, trouble: false, rematches: 0, netLocal: 0, modelled: true };
  const msg = `You moved in with a host family in ${countryName(dest)} as an au pair (modelled): ${monthsWord(q.months)}, pocket money ${money(S, q.pocketLocal)} a month, at most ${q.hoursWeek} hours a week, ${money(S, dueLocal)} paid upfront. If it does not fit, the agency can rematch you or you can leave.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg, quote: q, chargedLocal: dueLocal, record: y.aupair };
}
export function auPairSafeguardingExit(S, mode = 'leave') {
  const y = ensureYouthPathways(S);
  const rec = y.aupair;
  if (!rec) return { ok: false, msg: 'No au pair placement is running.' };
  if (mode === 'rematch') {
    rec.rematches += 1;
    rec.trouble = false;
    const worked = hashPct(`${rec.dest}:aupair-rematch:${rec.rematches}:${absIdx(S)}`) < 75;
    if (worked) {
      const msg = `The agency rematched you with a new host family in ${countryName(rec.dest)} (modelled safeguarding). Pocket money and the ${rec.hoursWeek}-hour cap stand as before, and ${monthsWord(rec.monthsLeft)} of the placement remain.`;
      recordJournal(S, msg, 'life');
      return { ok: true, msg, rematched: true };
    }
    const msg = `The agency could not find you another host family in ${countryName(rec.dest)} (modelled). You can leave now with no penalty beyond the fee already paid, or stay and try again next month.`;
    recordJournal(S, msg, 'life');
    return { ok: true, msg, rematched: false };
  }
  const flightLocal = inPlayerMoney(S, 250, rec.dest);
  const paidFlight = (Number(S.money.cash) || 0) >= flightLocal;
  if (paidFlight) walletMove(S, -flightLocal, `Flight home from au pair placement, ${countryName(rec.dest)} (modelled)`, 'life');
  const net = rec.netLocal;
  y.aupair = null;
  y.aupairDone = true;
  const msg = `You left the au pair placement in ${countryName(rec.dest)} early (modelled safeguarding exit). The agency fee is not refunded, pocket money stops, and ${paidFlight ? `the ${money(S, flightLocal)} flight home came from your cash` : 'family covered the flight home'}. The placement netted ${money(S, net)} in pocket money.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg, flightLocal: paidFlight ? flightLocal : 0 };
}
export function auPairWords(S) {
  const rec = ensureYouthPathways(S).aupair;
  if (!rec) return '';
  return `Au pair in ${countryName(rec.dest)} (modelled): ${monthsWord(rec.monthsLeft)} left, pocket money ${money(S, rec.pocketLocal)} a month, at most ${rec.hoursWeek} hours a week${rec.trouble ? ', and the placement is not fitting — rematch or leave' : ''}.`;
}
/* Hosting an au pair: a parent-side pathway. The same hours cap
   binds the host, the pocket money and agency fee are the
   host's, and the au pair can leave — help with the children
   is bounded relief, not a servant. */
export function hostAuPairQuote(S) {
  const y = ensureYouthPathways(S);
  const h = AU_PAIR_HOSTS[S.country];
  const kids = (S.relations?.childIds || []).map(id => S.people?.[id])
    .filter(c => c?.alive && (Number(c.age) || 0) < 13);
  if (y.hostAupair) {
    return { ok: false, modelled: true,
      words: `${y.hostAupair.name} already lives with you as an au pair (modelled), ${monthsWord(y.hostAupair.monthsLeft)} left.` };
  }
  if (!h || S.year < h.from || (h.until && S.year > h.until)) {
    return { ok: false, modelled: true,
      words: `Hosting an au pair is not modelled in ${countryName(S.country)} in ${S.year} (modelled)${h?.note ? `: ${h.note}` : ''}.` };
  }
  if (!kids.length) {
    return { ok: false, modelled: true,
      words: 'An au pair helps with children under 13 (modelled), and none live with you.' };
  }
  const agencyLocal = era(S, h.agency);
  const pocketLocal = era(S, h.pocket);
  const words = `Hosting an au pair in ${countryName(S.country)} (modelled): a young person lives with your family for 12 months, helps with the children at most ${h.hoursWeek} hours a week, and gets room, food and pocket money of ${money(S, pocketLocal)} a month. The agency fee is ${money(S, agencyLocal)} upfront (modelled). The hours cap binds you as host, and the au pair can leave if the fit is wrong (modelled safeguarding).`;
  return { ok: true, agencyLocal, pocketLocal, hoursWeek: h.hoursWeek, months: 12, modelled: true, words };
}
const AU_PAIR_NAMES = ['Lena', 'Mateo', 'Yuki', 'Nora', 'Felix', 'Priya', 'Omar', 'Sofia', 'Jonas', 'Mia'];
export function startHostAuPair(S) {
  const y = ensureYouthPathways(S);
  const q = hostAuPairQuote(S);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.agencyLocal) return { ...cashRefusal(S, 'The au pair agency fee', q.agencyLocal), quote: q };
  walletMove(S, -q.agencyLocal, 'Au pair agency fee, hosting (modelled)', 'family');
  const name = AU_PAIR_NAMES[hashSeed(`host-aupair:${absIdx(S)}`) % AU_PAIR_NAMES.length];
  y.hostAupair = { name, startedAbs: absIdx(S), monthsLeft: 12,
    pocketLocal: q.pocketLocal, hoursWeek: q.hoursWeek, modelled: true };
  vitalsMove(S, S.player, 'stress', -2);
  const msg = `${name} moved in as your au pair (modelled): 12 months, pocket money ${money(S, q.pocketLocal)} a month, at most ${q.hoursWeek} hours a week helping with the children, ${money(S, q.agencyLocal)} agency fee paid.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, quote: q, record: y.hostAupair };
}
export function endHostAuPair(S) {
  const y = ensureYouthPathways(S);
  const rec = y.hostAupair;
  if (!rec) return { ok: false, msg: 'No au pair lives with you.' };
  y.hostAupair = null;
  const msg = `The au pair arrangement with ${rec.name} ended (modelled). Pocket money stops; the agency fee does not come back.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ================= Child trust / junior savings =================
 * Money put aside for a child, in the child's name, locked
 * until 18. Contributions are capped by country and era
 * (Junior ISA, Child Trust Fund with its government seed,
 * RESP with its grant, and a generic modelled account where no
 * named scheme is modelled). Growth is modelled and not
 * guaranteed: a yearly return drawn from the record's own hash
 * between -3% and +8%. A parent cannot raid it — the refusal
 * is the feature — and at 18 it pays to the child: to the
 * player's own cash if it is the player's account, out of the
 * household if it is a child's. Deposit-withdraw farming is
 * impossible because there is no withdrawal before 18 at all. */
export function juniorQuote(S, who) {
  const y = ensureYouthPathways(S);
  if (!validWho(S, who)) return { ok: false, modelled: true, words: 'That child is not on your record.' };
  const age = ageOf(S, who);
  const country = countryOf(S, who);
  const scheme = juniorSchemeFor(country, S.year);
  const name = nameOf(S, who);
  if (age >= 18) {
    return { ok: false, modelled: true,
      words: `${who === 'player' ? 'You are' : `${name} is`} ${age}: junior savings lock until 18 (modelled), so an adult account is the route now.` };
  }
  const capLocal = era(S, scheme.cap2026, country);
  const seedLocal = era(S, scheme.seed2026, country);
  const matchWords = scheme.matchPct > 0
    ? ` The government matches ${pctWord(scheme.matchPct)} of the first ${moneyIn(era(S, scheme.matchOn2026, country), country)} paid in each year (modelled grant).`
    : '';
  const existing = y.junior[who];
  const words = existing
    ? `${who === 'player' ? 'Your' : `${name}'s`} ${existing.label} (modelled): balance ${moneyIn(existing.balanceLocal, existing.country)}, ${moneyIn(existing.paidThisYearLocal, existing.country)} paid in this year of the ${moneyIn(capLocal, country)} yearly cap. It is locked until 18, grows or falls with the market (modelled, not guaranteed), and nobody can take it out early.`
    : `A ${scheme.label} for ${who === 'player' ? 'you' : name} in ${countryName(country)} (modelled): pay in up to ${moneyIn(capLocal, country)} a year${seedLocal > 0 ? `, with a government opening payment of ${moneyIn(seedLocal, country)}` : ''}. The money is ${who === 'player' ? 'yours' : `${name}'s`}, locked until 18, and grows or falls with the market (modelled, not guaranteed: between -3% and +8% a year). A parent cannot raid it, and there is no early withdrawal.${matchWords}`;
  return { ok: true, country, label: scheme.label, capLocal, seedLocal,
    matchPct: scheme.matchPct, matchOnLocal: era(S, scheme.matchOn2026, country),
    existing: !!existing, modelled: true, words };
}
export function openJunior(S, who) {
  const y = ensureYouthPathways(S);
  const q = juniorQuote(S, who);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if (q.existing) return { ok: false, msg: q.words, quote: q };
  const name = nameOf(S, who);
  y.junior[who] = { who, country: q.country, label: q.label,
    openedYear: S.year, balanceLocal: q.seedLocal, paidInLocal: 0,
    paidThisYearLocal: 0, paidYear: S.year, growthYear: S.year,
    modelled: true };
  const msg = `Opened a ${q.label} for ${who === 'player' ? 'you' : name} in ${countryName(q.country)} (modelled)${q.seedLocal > 0 ? ` with a government opening payment of ${moneyIn(q.seedLocal, q.country)}` : ''}. Up to ${moneyIn(q.capLocal, q.country)} a year may be paid in; it is locked until 18 and nobody can raid it.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, quote: q, record: y.junior[who] };
}
export function depositJunior(S, who, amountLocal) {
  const y = ensureYouthPathways(S);
  const rec = y.junior[who];
  const name = nameOf(S, who);
  if (!rec) return { ok: false, msg: `No junior savings account is open for ${name} (modelled). Open one first.` };
  if (ageOf(S, who) >= 18) return { ok: false, msg: `${name} is 18: the junior account has paid out and closed (modelled).` };
  const scheme = juniorSchemeFor(rec.country, S.year);
  const capLocal = era(S, scheme.cap2026, rec.country);
  if (rec.paidYear !== S.year) { rec.paidYear = S.year; rec.paidThisYearLocal = 0; }
  const roomLocal = Math.max(0, capLocal - rec.paidThisYearLocal);
  const wanted = round(amountLocal);
  if (wanted <= 0) return { ok: false, msg: 'Name an amount above zero to pay in (modelled).' };
  if (roomLocal <= 0) {
    return { ok: false, msg: `The ${moneyIn(capLocal, rec.country)} yearly cap on ${name}'s ${rec.label} is already paid in full this year (modelled). Nothing more can go in until January.` };
  }
  const depositLocal = Math.min(wanted, roomLocal);
  const dueLocal = round(convertCurrency(depositLocal, rec.country, S.country, S.year));
  if ((Number(S.money.cash) || 0) < dueLocal) return cashRefusal(S, `Paying into ${name}'s ${rec.label}`, dueLocal);
  walletMove(S, -dueLocal, `Junior savings paid in, ${name} (modelled)`, 'family');
  const matchRoom = Math.max(0, era(S, scheme.matchOn2026, rec.country)
    - Math.min(rec.paidThisYearLocal, era(S, scheme.matchOn2026, rec.country)));
  const matchLocal = round(Math.min(depositLocal, matchRoom) * scheme.matchPct);
  rec.balanceLocal += depositLocal + matchLocal;
  rec.paidInLocal += depositLocal;
  rec.paidThisYearLocal += depositLocal;
  const cappedWords = depositLocal < wanted
    ? ` Only ${moneyIn(depositLocal, rec.country)} of the ${moneyIn(wanted, rec.country)} asked for went in: the yearly cap binds (modelled).`
    : '';
  const msg = `Paid ${money(S, dueLocal)} into ${name}'s ${rec.label} (modelled)${matchLocal > 0 ? `, and the government matched ${moneyIn(matchLocal, rec.country)}` : ''}. Balance ${moneyIn(rec.balanceLocal, rec.country)}, locked until 18.${cappedWords}`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, depositLocal, matchLocal, chargedLocal: dueLocal,
    balanceLocal: rec.balanceLocal };
}
export function withdrawJunior(S, who) {
  const y = ensureYouthPathways(S);
  const rec = y.junior[who];
  const name = nameOf(S, who);
  if (!rec) return { ok: false, msg: `No junior savings account is open for ${name} (modelled).` };
  if (ageOf(S, who) < 18) {
    return { ok: false,
      msg: `${name}'s ${rec.label} holds ${moneyIn(rec.balanceLocal, rec.country)} and it is ${name}'s money, locked until 18 (modelled). A parent cannot raid it and there is no early withdrawal, for any reason.` };
  }
  return payOutJunior(S, who);
}
export function payOutJunior(S, who) {
  const y = ensureYouthPathways(S);
  const rec = y.junior[who];
  if (!rec) return { ok: false, msg: 'No junior savings account is open on that record.' };
  const name = nameOf(S, who);
  const balanceLocal = round(rec.balanceLocal);
  const inPlayer = round(convertCurrency(balanceLocal, rec.country, S.country, S.year));
  delete y.junior[who];
  if (who === 'player') {
    walletMove(S, inPlayer, 'Junior savings paid out at 18 (modelled)', 'family');
    const msg = `Your ${rec.label} paid out at 18 (modelled): ${money(S, inPlayer)} landed in your cash, ${moneyIn(rec.paidInLocal, rec.country)} of it paid in over the years and the rest growth, up and down as markets went.`;
    recordJournal(S, msg, 'family');
    return { ok: true, msg, paidLocal: inPlayer };
  }
  const ch = S.people?.[who];
  if (ch?.rel) ch.rel.affection = clamp((Number(ch.rel.affection) || 0) + 4);
  const msg = `${name} turned 18 and the ${rec.label} paid out to ${name} (modelled): ${moneyIn(balanceLocal, rec.country)}, of which ${moneyIn(rec.paidInLocal, rec.country)} was paid in over the years. It was always ${name}'s money, and now it is in ${name}'s hands.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, paidLocal: balanceLocal };
}
export function juniorWords(S, who) {
  const rec = ensureYouthPathways(S).junior[who];
  if (!rec) return '';
  const q = juniorQuote(S, who);
  return q.ok ? q.words : '';
}
/* The player's own locked junior balance, for net worth: a
   child's account is the child's money and is never counted
   as the parent's. */
export function juniorNetWorthLocal(S) {
  const rec = S?.youthPathways?.junior?.player;
  if (!rec) return 0;
  return round(convertCurrency(num(rec.balanceLocal), rec.country || S.country, S.country, S.year));
}

/* Language gained by living somewhere: 2 points a month,
   capped at 24 points for one stay, written to the same
   languageLearning record practice and exams read. A native
   speaker gains nothing. */
function languageGainMonth(S, rec) {
  if (!rec.lang || (rec.langGained || 0) >= 24) return;
  S.languageLearning ??= {};
  const cur = S.languageLearning[rec.lang] || { points: 0, sessions: 0, lastMonthIndex: null };
  if ((Number(cur.points) || 0) >= 100) return;
  cur.points = clamp((Number(cur.points) || 0) + 2);
  cur.lastMonthIndex = absIdx(S);
  S.languageLearning[rec.lang] = cur;
  rec.langGained = (rec.langGained || 0) + 2;
}
function languageFinishWords(S, lang) {
  const name = LANGUAGE_NAMES[lang];
  const pts = S.languageLearning?.[lang]?.points;
  const level = pts != null ? languageLevelWord(pts) : null;
  if (name && level && level !== 'starting out' && S.education) {
    S.education.languages = addLanguage(S.education.languages || [], `${name} (${level})`);
  }
  return { name, level };
}

/* Monthly tick, after the settlement's wallet moves. September
   carries the school-year charges and effects (homeschool
   curriculum and exam entry, boarding term fees with January
   and April), January carries junior growth, and every month
   carries club fees, lost pay, gap/working-holiday/au pair
   settlement and pocket money. A charge cash cannot cover goes
   into arrears with a journal line, never silently out of an
   empty account. The tick is deduped by month, so a settlement
   run twice charges once. */
export function tickYouthPathwaysAfterSettlement(S) {
  if (!S || !S.player) return;
  const y = ensureYouthPathways(S);
  const idx = absIdx(S);
  if (y.lastTickAbs === idx) return;
  y.lastTickAbs = idx;
  const september = S.month === 9;
  const january = S.month === 1;

  /* Homeschooling: club monthly, September curriculum/exam and
     the year's effect, inspection where the table asks. */
  let teachingChild = false;
  for (const who of Object.keys(y.homeschool)) {
    const rec = y.homeschool[who];
    const person = personOf(S, who);
    if (!person || (who !== 'player' && !person.alive)) { delete y.homeschool[who]; continue; }
    if (ageOf(S, who) >= 18) {
      delete y.homeschool[who];
      recordJournal(S, who === 'player'
        ? 'Home education ended at 18 (modelled); the exams sat along the way are the record it leaves.'
        : `${nameOf(S, who)}'s home education ended at 18 (modelled); the exams sat along the way are the record it leaves.`, 'family');
      continue;
    }
    if (who !== 'player') teachingChild = true;
    const p = youthProfile(rec.country).home;
    if (rec.club) {
      const clubLocal = round(convertCurrency(era(S, p.clubMonthly, rec.country), rec.country, S.country, S.year));
      const payer = payFee(S, who, clubLocal, `Home-education club, ${nameOf(S, who)} (modelled)`);
      if (!payer) {
        rec.arrearsLocal = round(rec.arrearsLocal) + clubLocal;
        recordJournal(S, `The ${money(S, clubLocal)} home-education club fee for ${nameOf(S, who)} could not be paid and went into arrears: ${money(S, rec.arrearsLocal)} now stands (modelled).`, 'family');
      }
    }
    if (september && rec.chargedSeptYear < S.year) {
      rec.chargedSeptYear = S.year;
      rec.yearsTaught += 1;
      const yearlyLocal = round(convertCurrency(
        era(S, p.curriculum, rec.country) + era(S, p.examFee, rec.country),
        rec.country, S.country, S.year));
      const payer = payFee(S, who, yearlyLocal,
        `Home education curriculum and exam entry, ${nameOf(S, who)} (modelled)`);
      if (!payer) {
        rec.arrearsLocal = round(rec.arrearsLocal) + yearlyLocal;
        recordJournal(S, `The ${money(S, yearlyLocal)} yearly curriculum and exam entry for ${nameOf(S, who)} could not be paid and went into arrears: ${money(S, rec.arrearsLocal)} now stands (modelled). Exam standing does not rise on an unpaid year.`, 'family');
      } else {
        standingMove(S, who, rec.club ? 1 : 0);
        if (!rec.club) vitalsMove(S, person, 'happiness', -2);
        recordJournal(S, `Home education year for ${nameOf(S, who)}: ${money(S, yearlyLocal)} curriculum and exam entry charged (modelled, ${payerWords(payer)}). ${rec.club ? 'Club, group work and exam practice keep standing rising a little.' : 'With no club, standing holds still and the days are quiet ones.'}`, 'family');
      }
      if (p.inspection === 'inspect'
          && hashPct(`${who}:homeschool-inspect:${S.year}`) < 20) {
        rec.warnings += 1;
        if (rec.warnings >= 2) {
          delete y.homeschool[who];
          if (who !== 'player' && S.people[who]?.schooling?.status === 'homeschool') {
            delete S.people[who].schooling;
          }
          recordJournal(S, `A second poor inspection ended home education for ${nameOf(S, who)} in ${countryName(rec.country)} (modelled): the education provided was judged not suitable, and a school place follows.`, 'family');
        } else {
          recordJournal(S, `The home-education inspection for ${nameOf(S, who)} found gaps to close (modelled warning 1). A second poor inspection ends home education here.`, 'family');
        }
      }
    }
  }
  /* The teaching parent's shorter hours, taken once. */
  if (teachingChild && S.career?.job?.monthlyGross) {
    const lostLocal = round(S.career.job.monthlyGross * HOMESCHOOL_LOST_PAY_PCT);
    if (lostLocal > 0) {
      walletMove(S, -lostLocal, 'Shorter hours to teach at home (modelled)', 'family');
      if (september) {
        recordJournal(S, `Teaching at home costs ${money(S, lostLocal)} a month in shorter working hours (modelled: ${pctWord(HOMESCHOOL_LOST_PAY_PCT)} of pay), taken once however many children are taught.`, 'family');
      }
    }
  }

  /* Boarding: term fees in September, January and April; the
     year's effect in September; two unpaid terms lose the
     place; 18 ends it. */
  for (const who of Object.keys(y.boarding)) {
    const rec = y.boarding[who];
    const person = personOf(S, who);
    if (!person || (who !== 'player' && !person.alive)) { delete y.boarding[who]; continue; }
    if (ageOf(S, who) >= 18) {
      delete y.boarding[who];
      recordJournal(S, who === 'player'
        ? 'Boarding school ended at 18 (modelled); you came home with the exams and the friends it gave you.'
        : `${nameOf(S, who)}'s boarding ended at 18 (modelled), and home is home again.`, 'family');
      continue;
    }
    const termKey = `${S.year}-${S.month}`;
    if ([9, 1, 4].includes(S.month) && rec.chargedTermKey !== termKey) {
      rec.chargedTermKey = termKey;
      const t = boardingTermQuote(S, who, rec.bursaryPct);
      const dueLocal = round(convertCurrency(t.termLocal, rec.country, S.country, S.year));
      const payer = payFee(S, who, dueLocal,
        `Boarding school term fee and exeat travel, ${nameOf(S, who)} (modelled)`);
      if (!payer) {
        rec.arrearsLocal = round(rec.arrearsLocal) + dueLocal;
        rec.unpaidTerms += 1;
        if (rec.unpaidTerms >= 2) {
          delete y.boarding[who];
          if (who !== 'player' && S.people[who]?.schooling?.status === 'boarding') {
            delete S.people[who].schooling;
          }
          recordJournal(S, `Two boarding terms for ${nameOf(S, who)} stand unpaid (${money(S, rec.arrearsLocal)} in arrears, modelled), so the school withdrew the place. A day school at home follows, and the arrears stays owed.`, 'family');
          continue;
        }
        recordJournal(S, `The ${money(S, dueLocal)} boarding term for ${nameOf(S, who)} could not be paid and went into arrears: ${money(S, rec.arrearsLocal)} now stands (modelled). A second unpaid term loses the place.`, 'family');
      } else {
        rec.termsPaid += 1;
        rec.unpaidTerms = 0;
        recordJournal(S, `Boarding term for ${nameOf(S, who)}: ${money(S, dueLocal)} charged (modelled, ${payerWords(payer)}: fee${rec.bursaryPct > 0 ? ` after a ${pctWord(rec.bursaryPct)} bursary` : ''} plus exeat travel home).`, 'family');
      }
    }
    if (september && rec.effectYear !== S.year && rec.startedYear < S.year) {
      rec.effectYear = S.year;
      rec.yearsBoarded += 1;
      standingMove(S, who, 3);
      vitalsMove(S, person, 'smarts', 1);
      vitalsMove(S, person, 'happiness', rec.yearsBoarded <= 1 ? -2 : 1);
      recordJournal(S, rec.yearsBoarded <= 1
        ? `${nameOf(S, who)}'s first boarding year is done (modelled): homesickness easing, exam standing up a little, friends made the slow way.`
        : `Another boarding year for ${nameOf(S, who)} (modelled): settled now, exam standing up a little.`, 'family');
    }
  }

  /* Gap year: settled monthly, ends by itself. */
  if (y.gap) {
    const rec = y.gap;
    const net = rec.wageLocal - rec.costLocal;
    if (net !== 0) walletMove(S, net, `Gap year month, ${GAP_KINDS[rec.kind].label} (modelled)`, 'life');
    rec.netLocal += net;
    rec.monthsLeft -= 1;
    if (rec.monthsLeft <= 0) {
      y.gap = null;
      y.gapDone = true;
      y.experience = Math.min(24, (y.experience || 0) + 12);
      if (S.career) S.career.yearsExperience = (Number(S.career.yearsExperience) || 0) + 1;
      vitalsMove(S, S.player, 'happiness', 3);
      recordJournal(S, `Your ${GAP_KINDS[rec.kind].label} ended (modelled): 12 months, ${money(S, rec.netLocal)} netted, and a year of experience on the record. What comes next starts now.`, 'life');
    }
  }

  /* Working holiday: wages, tax and living costs monthly;
     overstay months earn nothing and still cost living. */
  if (y.whv) {
    const rec = y.whv;
    if (rec.monthsLeft > 0) {
      const net = rec.wageLocal - rec.taxLocal - rec.livingLocal;
      if (net !== 0) walletMove(S, net, `Working holiday month, ${countryName(rec.dest)} (modelled)`, 'visa');
      rec.netLocal += net;
      languageGainMonth(S, rec);
      rec.monthsLeft -= 1;
      rec.monthsDone = (rec.monthsDone || 0) + 1;
      if (rec.monthsLeft === 0) {
        recordJournal(S, `Your working holiday time in ${countryName(rec.dest)} has run out (modelled). Come home on time, or overstay and carry the record of it.`, 'visa');
      }
    } else {
      rec.overstayMonths += 1;
      if (rec.livingLocal > 0) walletMove(S, -rec.livingLocal, `Overstay living costs, ${countryName(rec.dest)} (modelled)`, 'visa');
      rec.netLocal -= rec.livingLocal;
      recordJournal(S, `${monthsWord(rec.overstayMonths)} overstayed in ${countryName(rec.dest)} (modelled): no lawful work, living costs still landing, and the entry ban grows likelier.`, 'visa');
    }
  }

  /* Au pair going: pocket money monthly, language bounded, a
     placement that does not fit sometimes. */
  if (y.aupair) {
    const rec = y.aupair;
    walletMove(S, rec.pocketLocal, `Au pair pocket money, ${countryName(rec.dest)} (modelled)`, 'life');
    rec.netLocal += rec.pocketLocal;
    languageGainMonth(S, rec);
    rec.monthsLeft -= 1;
    if (!rec.trouble && rec.monthsLeft > 0
        && hashPct(`${rec.dest}:aupair-trouble:${idx}`) < 8) {
      rec.trouble = true;
      vitalsMove(S, S.player, 'stress', 3);
      recordJournal(S, `The au pair placement in ${countryName(rec.dest)} is not fitting (modelled): hours creeping past the ${rec.hoursWeek}-hour cap and a cold house. Ask the agency to rematch you, or leave — nobody can make you stay.`, 'life');
    }
    if (rec.monthsLeft <= 0) {
      const { name, level } = languageFinishWords(S, rec.lang);
      const net = rec.netLocal;
      y.aupair = null;
      y.aupairDone = true;
      y.experience = Math.min(24, (y.experience || 0) + 6);
      vitalsMove(S, S.player, 'happiness', 3);
      recordJournal(S, `Your au pair placement in ${countryName(rec.dest)} ended on time (modelled): ${money(S, net)} of pocket money over the stay, and your ${name} is ${level || 'a little better'} now.`, 'life');
    }
  }

  /* Hosting an au pair: pocket money out monthly; unpaid means
     the au pair leaves, as safeguarding says they may. */
  if (y.hostAupair) {
    const rec = y.hostAupair;
    if ((Number(S.money.cash) || 0) >= rec.pocketLocal) {
      walletMove(S, -rec.pocketLocal, `Au pair pocket money paid, ${rec.name} (modelled)`, 'family');
      rec.monthsLeft -= 1;
      if (rec.monthsLeft <= 0) {
        y.hostAupair = null;
        recordJournal(S, `${rec.name}'s au pair year with your family ended (modelled). The children will miss them; pocket money stops.`, 'family');
      }
    } else {
      y.hostAupair = null;
      recordJournal(S, `You could not pay ${rec.name}'s ${money(S, rec.pocketLocal)} au pair pocket money, so ${rec.name} left (modelled safeguarding: an au pair is never trapped by an unpaid host).`, 'family');
    }
  }

  /* Junior savings: January growth, modelled and not
     guaranteed; payout the month the child turns 18. */
  for (const who of Object.keys(y.junior)) {
    const rec = y.junior[who];
    if (who !== 'player' && !S.people?.[who]?.alive) { delete y.junior[who]; continue; }
    if (january && rec.paidYear !== S.year) { rec.paidYear = S.year; rec.paidThisYearLocal = 0; }
    if (january && rec.growthYear < S.year && rec.balanceLocal > 0) {
      rec.growthYear = S.year;
      const pct = -3 + (hashSeed(`${who}:junior-growth:${S.year}`) % 12);
      const changeLocal = round(rec.balanceLocal * pct / 100);
      rec.balanceLocal = Math.max(0, rec.balanceLocal + changeLocal);
      recordJournal(S, `${nameOf(S, who)}'s ${rec.label} ${changeLocal >= 0 ? 'grew' : 'fell'} ${Math.abs(pct)}% last year (modelled market, not guaranteed): ${changeLocal >= 0 ? '+' : '−'}${moneyIn(Math.abs(changeLocal), rec.country)}, balance ${moneyIn(rec.balanceLocal, rec.country)}, still locked until 18.`, 'family');
    }
    if (ageOf(S, who) >= 18) payOutJunior(S, who);
  }
}

export function youthPathwaysAction(S, kind, id, arg) {
  switch (kind) {
    case 'home-start': return startHomeschool(S, id, arg !== 'noclub');
    case 'home-club': return setHomeschoolClub(S, id, true);
    case 'home-noclub': return setHomeschoolClub(S, id, false);
    case 'home-return': return returnToSchool(S, id);
    case 'board-start': return startBoarding(S, id);
    case 'board-leave': return leaveBoarding(S, id);
    case 'gap-start': return startGapYear(S, arg || 'work');
    case 'gap-end': return endGapYearEarly(S);
    case 'whv-start': return startWorkingHoliday(S, id);
    case 'whv-home': return endWorkingHoliday(S, false);
    case 'whv-overstay': return endWorkingHoliday(S, true);
    case 'aupair-start': return startAuPair(S, id, arg === '6' ? 6 : 12, true);
    case 'aupair-rematch': return auPairSafeguardingExit(S, 'rematch');
    case 'aupair-leave': return auPairSafeguardingExit(S, 'leave');
    case 'host-aupair-start': return startHostAuPair(S);
    case 'host-aupair-end': return endHostAuPair(S);
    case 'junior-open': return openJunior(S, id);
    case 'junior-deposit': return depositJunior(S, id, Number(arg) || 0);
    case 'junior-withdraw': return withdrawJunior(S, id);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}

/* Education panel: each pathway with its quote and its buttons,
   for the player and for each child of school age. Each fact
   once; a country with no system says so in one line. */
export function renderYouthPathwaysHtml(S, esc) {
  if (!S || !S.player) return '';
  const y = ensureYouthPathways(S);
  const age = ageOf(S, 'player');
  const kids = (S.relations?.childIds || []).map(id => S.people?.[id])
    .filter(c => c?.alive && (Number(c.age) || 0) < 18);
  const btn = (kind, label, id = '', arg = '') =>
    `<button class="btn btn-sm" data-action="youth" data-kind="${kind}"${id ? ` data-id="${esc(id)}"` : ''}${arg ? ` data-arg="${esc(arg)}"` : ''}>${esc(label)}</button>`;
  const section = (title, lines, buttons) =>
    `<div class="ui-mb-2"><strong>${esc(title)}</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`;
  const blocks = [];
  const whos = [];
  if (age >= 6 && age < 18) whos.push('player');
  for (const c of kids) if (c.age >= 6) whos.push(c.id);

  /* Homeschooling + boarding, per school-age person. */
  if (whos.length) {
    const lines = []; const buttons = [];
    for (const who of whos) {
      if (y.homeschool[who]) {
        lines.push(homeschoolWords(S, who));
        buttons.push(btn(y.homeschool[who].club ? 'home-noclub' : 'home-club',
          y.homeschool[who].club ? `Leave the club (${nameOf(S, who)})` : `Join a home-education club (${nameOf(S, who)})`, who));
        buttons.push(btn('home-return', `Return to school (${nameOf(S, who)})`, who));
      } else if (!y.boarding[who]) {
        const q = homeschoolQuote(S, who);
        lines.push(q.words);
        if (q.ok) {
          buttons.push(btn('home-start', `Educate ${nameOf(S, who)} at home, with club · ${moneyIn(q.yearlyLocal, q.country)} first year (modelled)`, who));
          buttons.push(btn('home-start', `Educate ${nameOf(S, who)} at home, no club (modelled)`, who, 'noclub'));
        }
      }
      if (y.boarding[who]) {
        lines.push(boardingWords(S, who));
        buttons.push(btn('board-leave', `Leave boarding school (${nameOf(S, who)})`, who));
      } else if (!y.homeschool[who]) {
        const q = boardingQuote(S, who);
        lines.push(q.words);
        if (q.ok) buttons.push(btn('board-start',
          `Boarding place for ${nameOf(S, who)} · ${moneyIn(q.termLocal, q.country)} a term (modelled)`, who));
      }
    }
    blocks.push(section('Home education and boarding school', lines, buttons));
  }

  /* Gap year, working holiday, au pair: the young-adult routes. */
  if (age >= 16 && age <= 35) {
    const lines = []; const buttons = [];
    if (y.gap) {
      lines.push(`Your ${GAP_KINDS[y.gap.kind].label} is running (modelled): ${monthsWord(y.gap.monthsLeft)} left, ${money(S, y.gap.netLocal)} netted so far.`);
      buttons.push(btn('gap-end', 'End the gap year early'));
    } else if (!y.whv && !y.aupair) {
      for (const kind of Object.keys(GAP_KINDS)) {
        const q = gapYearQuote(S, kind);
        lines.push(q.words);
        if (q.ok) buttons.push(btn('gap-start', `Start a ${GAP_KINDS[kind].label} (modelled)`, '', kind));
        if (!q.ok) break;
      }
    }
    if (y.whv) {
      lines.push(workingHolidayWords(S));
      buttons.push(btn('whv-home', 'Come home from the working holiday'));
      if (y.whv.monthsLeft <= 0) buttons.push(btn('whv-overstay', 'Stay on and overstay (modelled consequences)'));
    } else if (!y.gap && !y.aupair) {
      const origin = S.legal?.citizenships?.[0] || S.country;
      const dests = workingHolidayDestinationsFor(origin, S.year);
      if (!dests.length) {
        lines.push(`No working-holiday route is modelled for a passport from ${countryName(origin)} (modelled eligibility table), so there is nowhere to apply.`);
      }
      for (const dest of dests) {
        const q = workingHolidayQuote(S, dest);
        lines.push(q.words);
        if (q.ok) buttons.push(btn('whv-start',
          `Working holiday in ${countryName(dest)} · ${money(S, q.feeLocal)} fee, proof of ${money(S, q.fundsLocal)} (modelled)`, dest));
      }
    }
    if (y.aupair) {
      lines.push(auPairWords(S));
      buttons.push(btn('aupair-rematch', 'Ask the agency to rematch you'));
      buttons.push(btn('aupair-leave', 'Leave the placement (safeguarding exit)'));
    } else if (!y.gap && !y.whv) {
      for (const dest of auPairHostsFor(S.year)) {
        const q = auPairQuote(S, dest, 12);
        lines.push(q.words);
        if (q.ok) {
          buttons.push(btn('aupair-start',
            `Au pair in ${countryName(dest)}, 12 months · ${money(S, q.agencyLocal + q.courseLocal)} upfront (modelled)`, dest));
          buttons.push(btn('aupair-start',
            `Au pair in ${countryName(dest)}, 6 months (modelled)`, dest, '6'));
        }
      }
    }
    if (blocks.length || lines.length) {
      blocks.push(section('Gap year, working holiday and au pair', lines, buttons));
    }
  }

  /* Hosting an au pair + junior savings, the parent side. */
  {
    const lines = []; const buttons = [];
    if (age >= 18) {
      if (y.hostAupair) {
        lines.push(`${y.hostAupair.name} lives with you as an au pair (modelled): ${monthsWord(y.hostAupair.monthsLeft)} left, pocket money ${money(S, y.hostAupair.pocketLocal)} a month, at most ${y.hostAupair.hoursWeek} hours a week.`);
        buttons.push(btn('host-aupair-end', 'End the au pair arrangement'));
      } else {
        const q = hostAuPairQuote(S);
        lines.push(q.words);
        if (q.ok) buttons.push(btn('host-aupair-start',
          `Host an au pair · ${money(S, q.agencyLocal)} agency fee, ${money(S, q.pocketLocal)} a month pocket money (modelled)`));
      }
    }
    const juniorWhos = [];
    if (age < 18) juniorWhos.push('player');
    for (const c of kids) juniorWhos.push(c.id);
    for (const who of juniorWhos) {
      const q = juniorQuote(S, who);
      lines.push(q.words);
      if (q.ok && !q.existing) {
        buttons.push(btn('junior-open', `Open ${q.label} for ${nameOf(S, who)} (modelled)`, who));
      }
      if (q.ok && q.existing) {
        const rec = y.junior[who];
        const step = Math.max(1, round(q.capLocal / 4));
        buttons.push(btn('junior-deposit',
          `Pay ${moneyIn(step, rec.country)} into ${nameOf(S, who)}'s ${rec.label} (modelled)`, who, String(step)));
        buttons.push(btn('junior-withdraw', `Take money out of ${nameOf(S, who)}'s ${rec.label}`, who));
      }
    }
    if (lines.length) blocks.push(section('Au pair hosting and junior savings', lines, buttons));
  }

  if (!blocks.length) return '';
  return `<div class="card"><div class="section-head"><h3>Youth pathways</h3><span class="muted">Modelled figures</span></div>${blocks.join('')}</div>`;
}
