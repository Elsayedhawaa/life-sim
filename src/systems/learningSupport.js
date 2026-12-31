/* Weak28-C — special educational needs / learning support + tutoring depth.
   Measured on weak27 4a994eda before this slice: dyslexia / ADHD / autism /
   special needs appeared in 0 files; a child of the player could not be
   tutored at all; the player's own tutor was one flat toggle (ages 12-17,
   fee = 3 months of the monthly tutoring anchor labelled "this school
   year", +4 academic skill instantly on the click, +1.2 a year and +2 on
   the exam whatever the subject or hours); and src/main.js carried
   committed merge-conflict markers, so the app did not parse.
   This module is the one recorded learning record both paths read: the
   player as a schoolchild (family pays, public route waits) and the player
   as a parent (cash pays, evenings are spent). A need is drawn once,
   deterministically from the record's own key (modelled prevalence, no
   seeded stream moves), and it does nothing until it is assessed and
   recorded — before that, the difficulty is already inside the marks the
   game keeps, so untouched lives measure exactly as before. Once recorded,
   unsupported need drags a little and support lifts a little, both capped:
   honest, bounded, and never a stigma line. Every price is modelled,
   labelled modelled where printed, and read from ONE quote function per
   item, so the button, the refusal and the charge are the same figure. */
import { clamp } from '../core/rng.js';
import { recordJournal, walletMove } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost } from '../data/economy.js';
import { chargeFamilyEducation, familyCanCover } from './educationFunding.js';

const periodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const learningPeriodLabel = p => `${MONTHS[((p - 1) % 12 + 12) % 12]} ${Math.floor((p - 1) / 12)}`;

/* The needs on the record. Prevalence and recognition years are modelled
   (game design, no source claimed): recognition is when ordinary schools
   here could name the need and plan for it, delayed per country below.
   `drag` is the yearly growth cost of a recorded need with no support,
   before severity; support more than answers it, and both are capped in
   the yearly ticks. Copy describes the difficulty and the help, never the
   child. */
export const LEARNING_NEEDS = [
  { id: 'dyslexia', label: 'Dyslexia', prevalence: 0.07, recognisedFrom: 1965, drag: 0.8,
    plain: 'reading and spelling take much more work than thinking does',
    support: 'structured reading help, work given in writing as well as aloud, and extra time in exams',
    accommodation: 'extra time in exams', extraTime: true },
  { id: 'adhd', label: 'ADHD', prevalence: 0.05, recognisedFrom: 1987, drag: 0.7,
    plain: 'holding attention through a long lesson is genuinely hard work',
    support: 'short clear instructions, movement breaks, a seat away from the door, and extra time in exams',
    accommodation: 'extra time and rest breaks in exams', extraTime: true },
  { id: 'autism', label: 'Autism spectrum', prevalence: 0.015, recognisedFrom: 1980, drag: 0.8,
    plain: 'unwritten social rules and sudden changes cost real energy',
    support: 'a predictable routine, changes warned about in advance, a named adult, and a quiet room for exams',
    accommodation: 'a quiet room and written instructions in exams', extraTime: true },
  { id: 'speech', label: 'Speech and language need', prevalence: 0.05, recognisedFrom: 1960, drag: 0.6,
    plain: 'finding words and following long spoken instructions takes longer',
    support: 'speech and language therapy, and time to answer without being hurried',
    accommodation: 'instructions in writing as well as aloud', extraTime: false },
  { id: 'physical', label: 'Physical / mobility need', prevalence: 0.01, recognisedFrom: 1960, drag: 0.5,
    plain: 'stairs, long corridors and practical lessons need planning, not willpower',
    support: 'step-free access, an aide for practical lessons, and rest breaks',
    accommodation: 'step-free exam rooms and rest breaks', extraTime: false }
];
export const needById = id => LEARNING_NEEDS.find(n => n.id === id) || null;

/* Per-country learning-support system, modelled: the share of an in-school
   support plan the state carries, the public assessment wait, when a public
   assessment-and-plan route exists at all, when private assessment and a
   private specialist school exist, and how many years later ordinary
   schools here could name a need than the catalogue year. Strong public
   systems (Sweden, Germany, Britain) carry most of the cost with a wait;
   thin ones (Egypt, India, the Gulf for most families) leave the family
   paying privately or going without. That is the modelled shape, labelled
   wherever it prints. */
export const SEN_SYSTEM = {
  egy: { stateShare: 0.25, waitMonths: 9, systemFrom: 1996, privateFrom: 1990, specialistFrom: 1995, recogDelay: 25 },
  sau: { stateShare: 0.40, waitMonths: 8, systemFrom: 2000, privateFrom: 1995, specialistFrom: 2000, recogDelay: 30 },
  uae: { stateShare: 0.35, waitMonths: 6, systemFrom: 2006, privateFrom: 2000, specialistFrom: 2005, recogDelay: 25 },
  gbr: { stateShare: 0.90, waitMonths: 6, systemFrom: 1970, privateFrom: 1965, specialistFrom: 1960, recogDelay: 0 },
  usa: { stateShare: 0.85, waitMonths: 4, systemFrom: 1975, privateFrom: 1965, specialistFrom: 1960, recogDelay: 0 },
  deu: { stateShare: 0.90, waitMonths: 5, systemFrom: 1973, privateFrom: 1970, specialistFrom: 1960, recogDelay: 5 },
  can: { stateShare: 0.85, waitMonths: 6, systemFrom: 1978, privateFrom: 1970, specialistFrom: 1965, recogDelay: 2 },
  aus: { stateShare: 0.80, waitMonths: 6, systemFrom: 1980, privateFrom: 1970, specialistFrom: 1965, recogDelay: 5 },
  nld: { stateShare: 0.90, waitMonths: 4, systemFrom: 1985, privateFrom: 1970, specialistFrom: 1960, recogDelay: 5 },
  fra: { stateShare: 0.85, waitMonths: 7, systemFrom: 1975, privateFrom: 1970, specialistFrom: 1965, recogDelay: 8 },
  jpn: { stateShare: 0.70, waitMonths: 5, systemFrom: 1979, privateFrom: 1980, specialistFrom: 1970, recogDelay: 15 },
  ita: { stateShare: 0.85, waitMonths: 6, systemFrom: 1977, privateFrom: 1975, specialistFrom: 1970, recogDelay: 10 },
  sgp: { stateShare: 0.55, waitMonths: 6, systemFrom: 2000, privateFrom: 1990, specialistFrom: 1995, recogDelay: 15 },
  bra: { stateShare: 0.50, waitMonths: 9, systemFrom: 1996, privateFrom: 1985, specialistFrom: 1985, recogDelay: 18 },
  ind: { stateShare: 0.30, waitMonths: 10, systemFrom: 1995, privateFrom: 1990, specialistFrom: 1990, recogDelay: 25 },
  che: { stateShare: 0.90, waitMonths: 4, systemFrom: 1970, privateFrom: 1965, specialistFrom: 1960, recogDelay: 3 },
  swe: { stateShare: 0.95, waitMonths: 3, systemFrom: 1968, privateFrom: 1970, specialistFrom: 1960, recogDelay: 0 },
  tur: { stateShare: 0.45, waitMonths: 8, systemFrom: 1997, privateFrom: 1990, specialistFrom: 1995, recogDelay: 22 }
};
export function senProfile(country, year) {
  const p = SEN_SYSTEM[country] || { stateShare: 0.5, waitMonths: 6, systemFrom: 1985, privateFrom: 1980, specialistFrom: 1985, recogDelay: 12 };
  /* Earlier decades: thinner state share, longer waits (modelled). */
  const eraShare = year < 1980 ? 0.6 : year < 2000 ? 0.8 : 1;
  const wait = p.waitMonths + Math.min(12, Math.max(0, Math.floor((2000 - year) / 10)));
  return { ...p, stateShare: Math.round(p.stateShare * eraShare * 100) / 100, waitMonths: wait };
}
export const recognisedYear = (country, needId) =>
  (needById(needId)?.recognisedFrom ?? 1960) + (SEN_SYSTEM[country]?.recogDelay ?? 12);

/* Deterministic 0..1 hash of the record's own key: the need a child is
   born with is stable across renders, saves and replays, and drawing it
   moves no seeded stream. */
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}
export function latentNeedsFor(key) {
  const out = [];
  for (const n of LEARNING_NEEDS) {
    if (hash01(`${key}:${n.id}`) < n.prevalence) {
      const sevDraw = hash01(`${key}:${n.id}:sev`);
      out.push({ id: n.id, severity: sevDraw < 0.55 ? 1 : sevDraw < 0.88 ? 2 : 3 });
    }
  }
  return out;
}

/* One record shape for the player (S.education.learning) and for a child
   (ch.learning). A record that already carries `latent` keeps it (old
   saves, and the shape an assessment writes); otherwise the latent needs
   are drawn from the key once and stored. */
export function ensureLearning(S, who) {
  const holder = who === 'player' ? (S.education ??= {}) : who;
  if (!holder.learning || typeof holder.learning !== 'object') holder.learning = {};
  const L = holder.learning;
  if (!Array.isArray(L.latent)) {
    const key = who === 'player' ? `player:${S.seed ?? 0}` : `child:${S.seed ?? 0}:${who.id}`;
    L.latent = latentNeedsFor(key);
  }
  /* Weak33-E old-save repair: a string needs, plan, assessment or
     transition record crashed the children tab; each loads as the
     absent record every reader already handles. */
  if (L.needs != null && !Array.isArray(L.needs)) L.needs = null;
  if (L.plan != null && typeof L.plan !== 'object') L.plan = null;
  if (L.assessment != null && typeof L.assessment !== 'object') L.assessment = null;
  if (L.transition != null && typeof L.transition !== 'object') L.transition = null;
  L.needs ??= null;            /* recorded needs after assessment, [] = none found */
  L.assessment ??= null;       /* { route, readyPeriod, fee } while waiting */
  L.assessedYear ??= null;
  L.plan ??= null;             /* { kind, sincePeriod, lastChargedPeriod, paused } */
  L.tutoring ??= null;         /* { subject, hours, sincePeriod, lastChargedPeriod, paused } */
  L.transition ??= null;       /* { year, accommodations: [] } */
  L.yearEffects ??= {};        /* year -> true, yearly effect applied once */
  return L;
}
const personOf = (S, who) => who === 'player' ? S.player : S.people?.[who];
const holderOf = (S, who) => who === 'player' ? 'player' : S.people?.[who];
const nameOf = (S, who) => who === 'player' ? 'You' : (S.people?.[who]?.firstName || 'Your child');
const ageOf = (S, who) => Number(personOf(S, who)?.age) || 0;
const countryOf = (S, who) => who === 'player' ? S.country : (S.people?.[who]?.residenceCountry || S.country);
const validWho = (S, who) => who === 'player' || (!!S.people?.[who]?.alive && (S.relations?.childIds || []).includes(who));

/* What a teacher would notice, printed before any assessment: the prompt
   to act, in plain words, naming the difficulty and not the child. Render
   only; nothing is recorded until an assessment is booked. */
export function teacherConcernLine(S, who) {
  if (!validWho(S, who)) return '';
  const age = ageOf(S, who);
  if (age < 5 || age >= 18) return '';
  const L = ensureLearning(S, holderOf(S, who));
  if (L.needs || L.assessment || !L.latent.length) return '';
  const first = needById(L.latent[0].id);
  if (!first) return '';
  const whoWords = who === 'player' ? 'Your teacher has noticed' : `${nameOf(S, who)}'s teacher has noticed`;
  return `${whoWords} that ${first.plain}. An assessment would say what help fits (modelled).`;
}
export function recordedNeedsLine(S, who) {
  const L = ensureLearning(S, holderOf(S, who));
  if (!L.needs) return '';
  if (!L.needs.length) return `Assessed in ${L.assessedYear}: no learning need was identified (modelled). Tutoring is still open.`;
  const parts = L.needs.map(n => n.id === 'unnamed'
    ? 'extra learning help the assessor could describe but schools here could not yet name in that year (modelled)'
    : `${needById(n.id)?.label || n.id} — ${needById(n.id)?.plain || ''}`);
  return `On record since ${L.assessedYear}: ${parts.join('; ')}.`;
}

/* Money anchor: the country's own monthly tutoring figure (2026, era
   scaled) is the local price of an hour-a-week professional's time, so
   assessment, therapy and tutoring price off the same local anchor the
   existing tutor uses, in every country and era. */
const tutorAnchor = (S, country) =>
  eraLocalCost(getCountry(country)?.examSystem?.tutoringMonthly2026 || 0, country, S.year);

/* Who pays: a child's costs come from the player's cash; the player as a
   schoolchild is paid for by family savings where they cover it, else
   their own cash, exactly as school fees already decide. */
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
const payerWords = payer => payer === 'family' ? 'paid from your family\'s savings'
  : payer === 'cash' ? 'paid from cash' : 'no fee';

/* ------------------------------------------------------------------ *
   Assessment: two routes. Public waits and the state carries its share;
   private is quick and the family carries it. Both are era-gated: before
   the route exists here, the lock says so in plain words instead of
   selling a service the year does not have. */
export function assessmentQuote(S, who, route) {
  if (!validWho(S, who) || !['public', 'private'].includes(route)) return null;
  const country = countryOf(S, who), age = ageOf(S, who);
  const prof = senProfile(country, S.year);
  const L = ensureLearning(S, holderOf(S, who));
  const list = Math.round(tutorAnchor(S, country) * 1.2);
  const fee = route === 'public' ? Math.round(list * (1 - prof.stateShare)) : Math.round(list * 1.5);
  const waitMonths = route === 'public' ? prof.waitMonths : 1;
  const name = nameOf(S, who);
  let lock = '';
  if (age < 4 || age >= 18) lock = `Learning assessments here cover ages 4 to 17; ${who === 'player' ? 'you are' : `${name} is`} ${age} (modelled).`;
  else if (L.assessment) lock = `An assessment is already booked and lands in ${learningPeriodLabel(L.assessment.readyPeriod)} (modelled wait).`;
  else if (L.needs?.length) lock = `${who === 'player' ? 'Your' : `${name}'s`} learning need is already on record from ${L.assessedYear}; a support plan is the next step, not another assessment.`;
  else if (L.needs && S.year - (L.assessedYear || 0) < 2) lock = `The ${L.assessedYear} assessment found no learning need; schools here look again after two years, not at once (modelled).`;
  else if (route === 'public' && S.year < prof.systemFrom)
    lock = `Not in ${S.year}: there is no public learning assessment and support plan here until ${prof.systemFrom} (modelled). ${prof.privateFrom <= S.year ? 'A private assessment is the only route this year.' : 'No assessment route exists here yet; teachers do what they can in class.'}`;
  else if (route === 'private' && S.year < prof.privateFrom)
    lock = `Not in ${S.year}: private learning assessment reaches ordinary families here from ${prof.privateFrom} (modelled).`;
  const feeWords = fee <= 0 ? 'free' : `${formatMoney(fee, country)}${route === 'public' && prof.stateShare > 0 ? ' after the state share (modelled)' : ' (modelled)'}`;
  return { who, route, country, fee, list, waitMonths, stateShare: prof.stateShare, lock,
    words: lock || (route === 'public'
      ? `Public learning assessment: ${feeWords}, and the wait is about ${waitMonths} month${waitMonths === 1 ? '' : 's'} (modelled). The report names the need and the help that fits.`
      : `Private learning assessment: ${feeWords}, seen within about a month (modelled). The report names the need and the help that fits.`) };
}
export function bookAssessment(S, who, route) {
  const q = assessmentQuote(S, who, route);
  if (!q) return { ok: false, msg: 'That assessment is not available.' };
  if (q.lock) return { ok: false, msg: q.lock };
  const payer = payFee(S, who, q.fee, `Learning assessment (${route})${who === 'player' ? '' : ` for ${nameOf(S, who)}`}`);
  if (!payer) return { ok: false, msg: `The ${route} assessment costs ${formatMoney(q.fee, q.country)} (modelled) and that money is not there. Nothing was booked.` };
  const L = ensureLearning(S, holderOf(S, who));
  L.assessment = { route, readyPeriod: periodOf(S) + q.waitMonths, fee: q.fee, bookedPeriod: periodOf(S) };
  const name = nameOf(S, who);
  recordJournal(S, who === 'player'
    ? `A ${route} learning assessment was booked for you: ${q.fee > 0 ? `${formatMoney(q.fee, q.country)} (modelled), ${payerWords(payer)}` : 'free (modelled)'}, report due ${learningPeriodLabel(L.assessment.readyPeriod)}.`
    : `You booked a ${route} learning assessment for ${name}: ${q.fee > 0 ? `${formatMoney(q.fee, q.country)} (modelled), ${payerWords(payer)}` : 'free (modelled)'}, report due ${learningPeriodLabel(L.assessment.readyPeriod)}.`, 'family');
  return { ok: true, quote: q, msg: `Assessment booked (${route}): report due ${learningPeriodLabel(L.assessment.readyPeriod)} (modelled wait).` };
}
function completeAssessment(S, who) {
  const L = ensureLearning(S, holderOf(S, who));
  if (!L.assessment || periodOf(S) < L.assessment.readyPeriod) return;
  const country = countryOf(S, who);
  const named = [], unnamed = [];
  for (const n of L.latent) (S.year >= recognisedYear(country, n.id) ? named : unnamed).push(n);
  L.needs = named.map(n => ({ ...n, recognised: true }));
  if (unnamed.length) L.needs.push({ id: 'unnamed', severity: Math.max(...unnamed.map(n => n.severity)), recognised: false });
  L.assessedYear = S.year;
  L.assessment = null;
  const name = nameOf(S, who);
  if (!L.needs.length) {
    recordJournal(S, who === 'player'
      ? 'Your learning assessment found no learning need to plan for (modelled). Ordinary teaching and tutoring are the tools; nothing is on your record.'
      : `${name}'s learning assessment found no learning need to plan for (modelled). Ordinary teaching and tutoring are the tools; nothing is on the record.`, 'family');
    return;
  }
  const parts = L.needs.map(n => n.id === 'unnamed'
    ? 'extra learning help the assessor could describe, though schools here cannot name it yet in this year (modelled)'
    : `${needById(n.id).label.toLowerCase()} — ${needById(n.id).plain}`);
  const help = L.needs.filter(n => n.id !== 'unnamed').map(n => needById(n.id).support).join('; ');
  recordJournal(S, who === 'player'
    ? `Your learning assessment is on record: ${parts.join('; ')}. The help that fits: ${help || 'extra help in class, planned with the teacher'}. A support plan puts it in place.`
    : `${name}'s learning assessment is on record: ${parts.join('; ')}. The help that fits: ${help || 'extra help in class, planned with the teacher'}. A support plan puts it in place.`, 'family');
}

/* ------------------------------------------------------------------ *
   Support plans. Three depths, priced monthly, state share by country
   and era: an in-school plan (the help in the report, in the ordinary
   school), private therapy on top, or a private specialist school with
   small classes for a higher need. The first month is charged on the
   tap at the quoted figure; later months charge the same quote function
   in the monthly tick, and a month that cannot be paid pauses the plan
   in words instead of silently running free or into debt. */
export const SUPPORT_PLANS = [
  { kind: 'school', label: 'In-school support plan', listMult: 0.8, shareOf: p => p.stateShare,
    plain: 'the help in the report, inside the ordinary school: extra time, a named adult, aide hours or therapy visits as the need asks' },
  { kind: 'therapy', label: 'Private therapy top-up', listMult: 1.2, shareOf: p => Math.round(p.stateShare * 0.5 * 100) / 100,
    plain: 'weekly private therapy or specialist teaching outside school, on top of ordinary lessons' },
  { kind: 'specialist', label: 'Private specialist school', listMult: 6, shareOf: p => p.stateShare,
    plain: 'small classes and specialist teachers all day, for a higher need' }
];
export function supportPlanQuote(S, who, kind) {
  const plan = SUPPORT_PLANS.find(p => p.kind === kind);
  if (!validWho(S, who) || !plan) return null;
  const country = countryOf(S, who), age = ageOf(S, who);
  const prof = senProfile(country, S.year);
  const L = ensureLearning(S, holderOf(S, who));
  const list = Math.round(tutorAnchor(S, country) * plan.listMult);
  const share = plan.shareOf(prof);
  const monthly = Math.round(list * (1 - share));
  const name = nameOf(S, who);
  let lock = '';
  if (!L.needs?.length) lock = `A support plan follows an assessment that records a need; ${who === 'player' ? 'yours' : `${name}'s`} has not, so there is nothing to plan yet.`;
  else if (age < 4 || age >= 18) lock = `School support plans cover ages 4 to 17; ${who === 'player' ? 'you are' : `${name} is`} ${age} (modelled). A transition plan carries the help past school.`;
  else if (kind === 'specialist' && S.year < prof.specialistFrom)
    lock = `Not in ${S.year}: a private specialist school is not an option here until ${prof.specialistFrom} (modelled). The in-school plan is the route this year.`;
  else if (kind === 'specialist' && !L.needs.some(n => n.severity >= 3 || (n.severity >= 2 && ['autism', 'physical'].includes(n.id))) && L.needs.length < 2)
    lock = `A specialist school place is for a higher need; the report for ${who === 'player' ? 'you' : name} points to help inside the ordinary school instead (modelled).`;
  else if (L.plan?.kind === kind && !L.plan.paused) lock = `The ${plan.label.toLowerCase()} is already running.`;
  const feeWords = monthly <= 0 ? 'free, the state carries it (modelled)'
    : `${formatMoney(monthly, country)} a month${share > 0 ? ' after the state share (modelled)' : ' (modelled)'}`;
  return { who, kind, country, list, monthly, stateShare: share, lock,
    words: lock || `${plan.label}: ${feeWords} — ${plan.plain}. Meetings and trips take evenings; the plan can be stopped any month.` };
}
export function startSupportPlan(S, who, kind) {
  const q = supportPlanQuote(S, who, kind);
  if (!q) return { ok: false, msg: 'That support plan is not available.' };
  if (q.lock) return { ok: false, msg: q.lock };
  const L = ensureLearning(S, holderOf(S, who));
  const payer = payFee(S, who, q.monthly, `${SUPPORT_PLANS.find(p => p.kind === kind).label}${who === 'player' ? '' : ` for ${nameOf(S, who)}`}`);
  if (!payer) return { ok: false, msg: `The first month is ${formatMoney(q.monthly, q.country)} (modelled) and that money is not there. The plan did not start.` };
  L.plan = { kind, sincePeriod: periodOf(S), lastChargedPeriod: periodOf(S), paused: false };
  const label = SUPPORT_PLANS.find(p => p.kind === kind).label;
  recordJournal(S, who === 'player'
    ? `Your ${label.toLowerCase()} started: ${q.monthly > 0 ? `${formatMoney(q.monthly, q.country)} a month (modelled), ${payerWords(payer)}` : 'free, the state carries it (modelled)'}. The help in the report is now in place at school.`
    : `${nameOf(S, who)}'s ${label.toLowerCase()} started: ${q.monthly > 0 ? `${formatMoney(q.monthly, q.country)} a month (modelled), ${payerWords(payer)}` : 'free, the state carries it (modelled)'}. The help in the report is now in place.`, 'family');
  return { ok: true, quote: q, msg: `${label} started${q.monthly > 0 ? ` at ${formatMoney(q.monthly, q.country)} a month (modelled)` : ', free (modelled)'}.` };
}
export function stopSupportPlan(S, who) {
  if (!validWho(S, who)) return { ok: false, msg: 'No support plan there.' };
  const L = ensureLearning(S, holderOf(S, who));
  if (!L.plan) return { ok: false, msg: 'No support plan is running.' };
  const label = SUPPORT_PLANS.find(p => p.kind === L.plan.kind)?.label || 'Support plan';
  L.plan = null;
  recordJournal(S, who === 'player'
    ? `Your ${label.toLowerCase()} stopped. The recorded need stays on file; the help does not run without the plan.`
    : `${nameOf(S, who)}'s ${label.toLowerCase()} stopped. The recorded need stays on file; the help does not run without the plan.`, 'family');
  return { ok: true, msg: `${label} stopped. Nothing more is charged.` };
}
export const supportActive = L => !!(L?.plan && !L.plan.paused);

/* ------------------------------------------------------------------ *
   Tutoring market: a subject, hours a week, a monthly price, and returns
   that diminish in the open. One hour helps, two help about twice as
   much, four do not help four times as much and they fill the evenings.
   The exam effect is capped however much is bought. */
export const TUTOR_SUBJECTS = [
  { id: 'maths', label: 'Maths', from: 1960, mult: 1 },
  { id: 'reading', label: 'Reading and writing', from: 1960, mult: 1 },
  { id: 'science', label: 'Science', from: 1960, mult: 1 },
  { id: 'languages', label: 'Languages', from: 1960, mult: 1 },
  { id: 'exam', label: 'Exam technique', from: 1970, mult: 1.1 },
  { id: 'computing', label: 'Computing', from: 1990, mult: 1.2 }
];
export const TUTOR_HOURS = [1, 2, 4];
const HOURS_PRICE = { 1: 0.55, 2: 1, 4: 1.8 };
/* Yearly standing/growth points by hours: diminishing, capped (modelled). */
export const tutorYearPoints = hours => hours >= 4 ? 3 : hours >= 2 ? 2 : hours >= 1 ? 1 : 0;
export const tutorGrowthAdj = hours => hours >= 4 ? 1.0 : hours >= 2 ? 0.8 : hours >= 1 ? 0.5 : 0;
export const tutorExamAdj = hours => hours >= 2 ? 1 : 0; /* capped; combined cap in the exam formula */

export function tutoringQuote(S, who, subjectId, hours) {
  const subject = TUTOR_SUBJECTS.find(s => s.id === subjectId);
  if (!validWho(S, who) || !subject || !TUTOR_HOURS.includes(hours)) return null;
  const country = countryOf(S, who), age = ageOf(S, who);
  const L = ensureLearning(S, holderOf(S, who));
  const monthly = Math.round(tutorAnchor(S, country) * HOURS_PRICE[hours] * subject.mult);
  const name = nameOf(S, who);
  let lock = '';
  if (age < 6 || age >= 18) lock = `Subject tutoring covers school ages 6 to 17; ${who === 'player' ? 'you are' : `${name} is`} ${age} (modelled).`;
  else if (S.year < subject.from) lock = `Not in ${S.year}: ${subject.label.toLowerCase()} tutoring reaches ordinary families here from ${subject.from} (modelled).`;
  else if (L.tutoring?.subject === subjectId && L.tutoring?.hours === hours && !L.tutoring.paused)
    lock = `${subject.label} tutoring at ${hours} hour${hours === 1 ? '' : 's'} a week is already running.`;
  return { who, subject: subjectId, subjectLabel: subject.label, hours, country, monthly, lock,
    words: lock || `${subject.label} tutoring, ${hours} hour${hours === 1 ? '' : 's'} a week: ${formatMoney(monthly, country)} a month (modelled). About +${tutorYearPoints(hours)} exam standing over a year; returns diminish — four hours is not four times one hour, and the exam effect is capped (modelled)${hours >= 4 ? '. Four hours fills the evenings' : ''}.` };
}
export function startTutoring(S, who, subjectId, hours) {
  const q = tutoringQuote(S, who, subjectId, hours);
  if (!q) return { ok: false, msg: 'That tutoring is not available.' };
  if (q.lock) return { ok: false, msg: q.lock };
  const L = ensureLearning(S, holderOf(S, who));
  const payer = payFee(S, who, q.monthly, `${q.subjectLabel} tutoring (${hours}h a week)${who === 'player' ? '' : ` for ${nameOf(S, who)}`}`);
  if (!payer) return { ok: false, msg: `The first month is ${formatMoney(q.monthly, q.country)} (modelled) and that money is not there. Tutoring did not start.` };
  const replaced = L.tutoring && !L.tutoring.paused;
  L.tutoring = { subject: subjectId, hours, sincePeriod: periodOf(S), lastChargedPeriod: periodOf(S), paused: false };
  recordJournal(S, who === 'player'
    ? `${q.subjectLabel} tutoring started, ${hours} hour${hours === 1 ? '' : 's'} a week: ${formatMoney(q.monthly, q.country)} a month (modelled), ${payerWords(payer)}.${replaced ? ' It replaces the tutoring you had.' : ''}`
    : `${nameOf(S, who)} started ${q.subjectLabel.toLowerCase()} tutoring, ${hours} hour${hours === 1 ? '' : 's'} a week: ${formatMoney(q.monthly, q.country)} a month (modelled), ${payerWords(payer)}.${replaced ? ' It replaces the tutoring that was running.' : ''}`, 'family');
  return { ok: true, quote: q, msg: `${q.subjectLabel} tutoring started at ${formatMoney(q.monthly, q.country)} a month (modelled).` };
}
export function stopTutoring(S, who) {
  if (!validWho(S, who)) return { ok: false, msg: 'No tutoring there.' };
  const L = ensureLearning(S, holderOf(S, who));
  if (!L.tutoring) return { ok: false, msg: 'No tutoring is running.' };
  const label = TUTOR_SUBJECTS.find(s => s.id === L.tutoring.subject)?.label || 'Tutoring';
  L.tutoring = null;
  recordJournal(S, who === 'player' ? `Your ${label.toLowerCase()} tutoring stopped.` : `${nameOf(S, who)}'s ${label.toLowerCase()} tutoring stopped.`, 'family');
  return { ok: true, msg: `${label} tutoring stopped. Nothing more is charged.` };
}

/* ------------------------------------------------------------------ *
   Transition: the recorded need does not end at the school gate. A
   transition plan (16+, once) writes the accommodations down for
   university and work, where they are asked for rather than re-proved. */
export function transitionQuote(S, who) {
  if (!validWho(S, who)) return null;
  const country = countryOf(S, who), age = ageOf(S, who);
  const prof = senProfile(country, S.year);
  const L = ensureLearning(S, holderOf(S, who));
  const fee = Math.round(tutorAnchor(S, country) * 0.5 * (1 - prof.stateShare));
  const name = nameOf(S, who);
  let lock = '';
  if (!L.needs?.length) lock = 'A transition plan carries a recorded need past school; there is no recorded need to carry.';
  else if (L.transition) lock = `The transition plan is already written (${L.transition.year}): ${L.transition.accommodations.join(', ')}.`;
  else if (age < 16) lock = `Transition planning starts at 16; ${who === 'player' ? 'you are' : `${name} is`} ${age} (modelled).`;
  else if (who !== 'player' && age > 21) lock = `${name} is past the school-to-adult handover age here (modelled).`;
  else if (who === 'player' && age > 30) lock = 'The school-to-adult handover is long past; an adult assessment is a different door (modelled).';
  const accommodations = (L.needs || []).filter(n => n.id !== 'unnamed').map(n => needById(n.id).accommodation);
  if (S.year >= 2000 && (L.needs || []).some(n => ['dyslexia', 'speech'].includes(n.id)))
    accommodations.push('text-to-speech and spell-check tools');
  return { who, country, fee, accommodations, lock,
    words: lock || `Transition plan: ${fee <= 0 ? 'free (modelled)' : `${formatMoney(fee, country)} after the state share (modelled)`}. It writes down ${accommodations.join(', ') || 'the help that fits'} for university and work, so it is asked for once, not proved again at every door.` };
}
export function writeTransitionPlan(S, who) {
  const q = transitionQuote(S, who);
  if (!q) return { ok: false, msg: 'No transition plan there.' };
  if (q.lock) return { ok: false, msg: q.lock };
  const payer = payFee(S, who, q.fee, `Transition plan${who === 'player' ? '' : ` for ${nameOf(S, who)}`}`);
  if (!payer) return { ok: false, msg: `The transition plan costs ${formatMoney(q.fee, q.country)} (modelled) and that money is not there.` };
  const L = ensureLearning(S, holderOf(S, who));
  L.transition = { year: S.year, accommodations: q.accommodations };
  const person = personOf(S, who);
  if (who !== 'player' && person?.vitals) person.vitals.happiness = clamp((person.vitals.happiness || 50) + 2);
  if (who !== 'player' && person && Number.isFinite(Number(person.schoolExamStanding)))
    person.schoolExamStanding = Math.min(100, person.schoolExamStanding + 1);
  recordJournal(S, who === 'player'
    ? `Your transition plan is written: ${q.accommodations.join(', ') || 'the help that fits'} goes with you to university and work (modelled), asked for once instead of proved at every door.`
    : `${nameOf(S, who)}'s transition plan is written: ${q.accommodations.join(', ') || 'the help that fits'} goes with them to university and work (modelled), asked for once instead of proved at every door.`, 'family');
  return { ok: true, quote: q, msg: 'Transition plan written; the accommodations travel past school.' };
}

/* ------------------------------------------------------------------ *
   Monthly settlement: assessments land, plans and tutoring charge the
   quoted month, a month that cannot be paid pauses in words, and school
   support ends at 18 with the transition note. Runs for the player and
   every child from the family monthly tick. */
function settleMonthlyFor(S, who) {
  const L = ensureLearning(S, holderOf(S, who));
  completeAssessment(S, who);
  const age = ageOf(S, who), now = periodOf(S), name = nameOf(S, who);
  if (L.plan && age >= 18) {
    const label = SUPPORT_PLANS.find(p => p.kind === L.plan.kind)?.label || 'Support plan';
    L.plan = null;
    recordJournal(S, who === 'player'
      ? `Your ${label.toLowerCase()} ended with school. ${L.transition ? 'The transition plan carries the accommodations into adult life.' : 'No transition plan was written, so adult help starts from a fresh ask.'}`
      : `${name}'s ${label.toLowerCase()} ended with school. ${L.transition ? 'The transition plan carries the accommodations into adult life.' : 'No transition plan was written, so adult help starts from a fresh ask.'}`, 'family');
  }
  if (L.tutoring && age >= 18) {
    L.tutoring = null;
    recordJournal(S, who === 'player' ? 'School tutoring ended with school.' : `${name}'s school tutoring ended with school.`, 'family');
  }
  if (L.plan && !L.plan.paused && L.plan.lastChargedPeriod < now) {
    const q = supportPlanQuote(S, who, L.plan.kind);
    const monthly = q ? q.monthly : 0;
    const payer = payFee(S, who, monthly, `${SUPPORT_PLANS.find(p => p.kind === L.plan.kind)?.label || 'Support plan'}${who === 'player' ? '' : ` for ${name}`}`);
    if (!payer) {
      L.plan.paused = true;
      recordJournal(S, who === 'player'
        ? `Your support plan paused: the ${formatMoney(monthly, countryOf(S, who))} month (modelled) could not be paid. The recorded need stays; the help waits until the plan restarts.`
        : `${name}'s support plan paused: the ${formatMoney(monthly, countryOf(S, who))} month (modelled) could not be paid. The recorded need stays; the help waits until the plan restarts.`, 'family');
    } else L.plan.lastChargedPeriod = now;
  }
  if (L.tutoring && !L.tutoring.paused && L.tutoring.lastChargedPeriod < now) {
    const q = tutoringQuote(S, who, L.tutoring.subject, L.tutoring.hours);
    const monthly = q ? q.monthly : 0;
    const payer = payFee(S, who, monthly, `${q?.subjectLabel || 'Tutoring'} tutoring${who === 'player' ? '' : ` for ${name}`}`);
    if (!payer) {
      L.tutoring.paused = true;
      recordJournal(S, who === 'player'
        ? `Tutoring paused: the ${formatMoney(monthly, countryOf(S, who))} month (modelled) could not be paid.`
        : `${name}'s tutoring paused: the ${formatMoney(monthly, countryOf(S, who))} month (modelled) could not be paid.`, 'family');
    } else L.tutoring.lastChargedPeriod = now;
  }
}
export function tickLearningSupportMonthly(S) {
  settleMonthlyFor(S, 'player');
  for (const id of S.relations?.childIds || []) {
    if (S.people?.[id]?.alive) settleMonthlyFor(S, id);
  }
}
/* Restarting a paused plan/tutoring is starting it again at the quote. */
export function resumeLearning(S, who, what) {
  const L = ensureLearning(S, holderOf(S, who));
  if (what === 'plan' && L.plan?.paused) { const kind = L.plan.kind; L.plan = null; return startSupportPlan(S, who, kind); }
  if (what === 'tutoring' && L.tutoring?.paused) { const { subject, hours } = L.tutoring; L.tutoring = null; return startTutoring(S, who, subject, hours); }
  return { ok: false, msg: 'Nothing paused there to restart.' };
}

/* Parent time: a running support plan and heavy tutoring take evenings —
   meetings, therapy trips, lifts. childDevelopment reads this count off
   the record so the parenting pool shrinks honestly (capped at two). */
export function learningEveningsTaken(S) {
  let taken = 0;
  for (const id of S.relations?.childIds || []) {
    const ch = S.people?.[id];
    if (!ch?.alive || ch.age >= 18 || !ch.learning) continue;
    if (supportActive(ch.learning)) taken += 1;
    if (ch.learning.tutoring && !ch.learning.tutoring.paused && ch.learning.tutoring.hours >= 4) taken += 1;
  }
  return Math.min(2, taken);
}

/* Yearly effects, bounded and once a year. A child: supported need lifts
   exam standing and wellbeing, recorded-but-unsupported need drags both a
   little, tutoring adds its diminishing points; the year's total is
   capped. The player: the same shape inside academic growth, plus the
   exam accommodation. */
export function childLearningYearEffect(S, ch) {
  if (!ch?.alive || ch.age < 6 || ch.age >= 18 || !ch.learning) return;
  const L = ch.learning;
  if (L.yearEffects?.[S.year]) return;
  const hasNeed = !!L.needs?.length;
  const tutoring = L.tutoring && !L.tutoring.paused ? L.tutoring : null;
  if (!hasNeed && !tutoring) return;
  L.yearEffects ??= {};
  L.yearEffects[S.year] = true;
  let standing = 0, happiness = 0;
  if (hasNeed) {
    if (supportActive(L)) { standing += L.plan.kind === 'specialist' ? 3 : 2; happiness += 2; }
    else { standing -= 2; happiness -= 2; }
  }
  if (tutoring) {
    standing += tutorYearPoints(tutoring.hours);
    if (tutoring.hours >= 4) happiness -= 1; /* evenings fill up */
  }
  standing = Math.max(-3, Math.min(5, standing));
  if (standing) ch.schoolExamStanding = Math.max(20, Math.min(100, (ch.schoolExamStanding ?? 70) + standing));
  if (happiness && ch.vitals) ch.vitals.happiness = clamp((ch.vitals.happiness || 50) + happiness);
}
export function playerNeedGrowthAdj(S) {
  const L = S.education?.learning;
  if (!L?.needs?.length) return 0;
  if (supportActive(L)) return 0.4;
  const drag = L.needs.reduce((sum, n) => sum + (needById(n.id)?.drag ?? 0.6) * (n.severity / 2), 0);
  return -Math.round(Math.min(1.2, drag) * 100) / 100;
}
export function playerTutoringGrowthAdj(S) {
  const L = S.education?.learning;
  return L?.tutoring && !L.tutoring.paused ? tutorGrowthAdj(L.tutoring.hours) : 0;
}
export function playerLearningGrowthAdj(S) {
  return Math.round((playerNeedGrowthAdj(S) + playerTutoringGrowthAdj(S)) * 100) / 100;
}
export function playerExamAccommodationAdj(S) {
  const L = S.education?.learning;
  if (!L?.needs?.length || !supportActive(L)) return 0;
  return L.needs.some(n => needById(n.id)?.extraTime) ? 2 : 0;
}
export function playerTutoringExamAdj(S) {
  const L = S.education?.learning;
  if (!L?.tutoring || L.tutoring.paused) return 0;
  return tutorExamAdj(L.tutoring.hours);
}
export function playerUniversityAccommodationAdj(S) {
  const L = S.education?.learning;
  return L?.transition && L.needs?.length ? 1 : 0;
}

/* One dispatcher for every button on both screens. */
export function learningAction(S, kind, who, opts = {}) {
  if (kind === 'assess-public') return bookAssessment(S, who, 'public');
  if (kind === 'assess-private') return bookAssessment(S, who, 'private');
  if (kind === 'plan-school') return startSupportPlan(S, who, 'school');
  if (kind === 'plan-therapy') return startSupportPlan(S, who, 'therapy');
  if (kind === 'plan-specialist') return startSupportPlan(S, who, 'specialist');
  if (kind === 'plan-stop') return stopSupportPlan(S, who);
  if (kind === 'plan-resume') return resumeLearning(S, who, 'plan');
  if (kind === 'tutor-start') return startTutoring(S, who, opts.subject, Number(opts.hours));
  if (kind === 'tutor-stop') return stopTutoring(S, who);
  if (kind === 'tutor-resume') return resumeLearning(S, who, 'tutoring');
  if (kind === 'transition') return writeTransitionPlan(S, who);
  return { ok: false, msg: 'Unknown learning action.' };
}

/* ------------------------------------------------------------------ *
   Rendering. One block per person, same words the quotes carry, locks
   printed instead of live buttons that refuse. Compact: assessment and
   plan buttons in the open, the tutoring market behind a details fold. */
function learningBlockHtml(S, who, esc) {
  if (!validWho(S, who)) return '';
  const age = ageOf(S, who);
  const L = ensureLearning(S, holderOf(S, who));
  const concern = teacherConcernLine(S, who);
  const recorded = recordedNeedsLine(S, who);
  const showAssessment = age >= 4 && age < 18 && !L.needs?.length;
  const showPlans = !!L.needs?.length && age >= 4 && age < 18;
  const showTutoring = age >= 6 && age < 18;
  const showTransition = !!L.needs?.length && age >= 16 && !L.transition;
  if (!concern && !recorded && !showAssessment && !showPlans && !showTutoring && !L.plan && !L.tutoring && !L.transition) return '';
  const btn = (kind, label, q, extra = '') =>
    `<button class="btn btn-sm" data-action="learning" data-kind="${kind}" data-cid="${who}" ${extra} ${q?.lock ? 'disabled' : ''}>${esc(label)}</button>`;
  const lockLine = q => q?.lock ? `<div class="muted ui-note-sm">${esc(q.lock)}</div>` : '';
  let html = '';
  if (concern) html += `<div class="muted ui-note-sm">${esc(concern)}</div>`;
  if (recorded) html += `<div class="muted ui-note-sm">${esc(recorded)}</div>`;
  if (L.assessment) html += `<div class="muted ui-note-sm">Assessment booked (${esc(L.assessment.route)}); the report lands in ${esc(learningPeriodLabel(L.assessment.readyPeriod))} (modelled wait).</div>`;
  if (showAssessment && !L.assessment) {
    const pub = assessmentQuote(S, who, 'public'), priv = assessmentQuote(S, who, 'private');
    html += `<div class="ui-cluster">${btn('assess-public', `Public assessment · ${pub.fee > 0 ? formatMoney(pub.fee, pub.country) : 'free'} · about ${pub.waitMonths} months wait`, pub)}${btn('assess-private', `Private assessment · ${formatMoney(priv.fee, priv.country)} · about a month`, priv)}</div>`;
    html += lockLine(pub.lock ? pub : priv.lock ? priv : null);
    if (!pub.lock) html += `<div class="muted ui-note-sm">${esc(pub.words)}</div>`;
  }
  if (L.plan) {
    const q = supportPlanQuote(S, who, L.plan.kind);
    const label = SUPPORT_PLANS.find(p => p.kind === L.plan.kind)?.label || 'Support plan';
    html += `<div class="muted ui-note-sm">${esc(label)} ${L.plan.paused ? 'is paused — a month could not be paid' : `running at ${q && q.monthly > 0 ? `${formatMoney(q.monthly, q.country)} a month (modelled)` : 'no fee, the state carries it (modelled)'}`}. Meetings and trips take evenings.</div>`;
    html += `<div class="ui-cluster">${L.plan.paused ? btn('plan-resume', 'Restart the plan', null) : ''}${btn('plan-stop', 'Stop the plan', null)}</div>`;
  } else if (showPlans) {
    const quotes = SUPPORT_PLANS.map(p => supportPlanQuote(S, who, p.kind));
    html += `<div class="ui-cluster">${quotes.map((q, i) => btn(`plan-${q.kind}`, `${SUPPORT_PLANS[i].label} · ${q.monthly > 0 ? `${formatMoney(q.monthly, q.country)}/month` : 'free'}`, q)).join('')}</div>`;
    const firstLock = quotes.find(q => q.lock);
    if (firstLock) html += lockLine(firstLock);
    const school = quotes[0];
    if (!school.lock) html += `<div class="muted ui-note-sm">${esc(school.words)}</div>`;
  }
  if (L.tutoring) {
    const q = tutoringQuote(S, who, L.tutoring.subject, L.tutoring.hours);
    html += `<div class="muted ui-note-sm">${esc(q?.subjectLabel || 'Tutoring')} tutoring, ${L.tutoring.hours} hour${L.tutoring.hours === 1 ? '' : 's'} a week, ${L.tutoring.paused ? 'paused — a month could not be paid' : `at ${formatMoney(q.monthly, q.country)} a month (modelled)`}. Returns diminish; the exam effect is capped.</div>`;
    html += `<div class="ui-cluster">${L.tutoring.paused ? btn('tutor-resume', 'Restart tutoring', null) : ''}${btn('tutor-stop', 'Stop tutoring', null)}</div>`;
  }
  if (showTutoring) {
    const rows = TUTOR_SUBJECTS.map(sub => {
      const cells = TUTOR_HOURS.map(h => {
        const q = tutoringQuote(S, who, sub.id, h);
        return btn('tutor-start', `${h}h · ${formatMoney(q.monthly, q.country)}/mo`, q, `data-subject="${sub.id}" data-hours="${h}"`);
      }).join('');
      const sample = tutoringQuote(S, who, sub.id, 2);
      return `<div class="muted ui-note-sm">${esc(sub.label)}${sample.lock ? ` — ${esc(sample.lock)}` : ''}</div><div class="ui-cluster">${cells}</div>`;
    }).join('');
    html += `<details class="ui-mt-2"><summary>Tutoring by subject (modelled prices, diminishing returns)</summary>${rows}<div class="muted ui-note-sm">About +1 exam standing a year at 1 hour a week, +2 at 2 hours, +3 at 4 hours — four hours is not four times one hour, the exam effect is capped, and four hours fills the evenings (modelled).</div></details>`;
  }
  if (L.transition) html += `<div class="muted ui-note-sm">Transition plan written in ${L.transition.year}: ${esc(L.transition.accommodations.join(', ') || 'the help that fits')} for university and work (modelled).</div>`;
  else if (showTransition) {
    const q = transitionQuote(S, who);
    html += `<div class="ui-cluster">${btn('transition', `Write the transition plan · ${q.fee > 0 ? formatMoney(q.fee, q.country) : 'free'}`, q)}</div>${lockLine(q)}${!q.lock ? `<div class="muted ui-note-sm">${esc(q.words)}</div>` : ''}`;
  }
  return html;
}
export function renderChildLearningHtml(S, ch, esc) {
  const inner = learningBlockHtml(S, ch.id, esc);
  return inner ? `<div class="ui-mt-2"><strong style="font-size:0.84rem">Learning support &amp; tutoring</strong>${inner}</div>` : '';
}
export function renderPlayerLearningHtml(S, esc) {
  const inner = learningBlockHtml(S, 'player', esc);
  if (!inner) return '';
  return `<details class="card edu-section" open><summary>Learning support &amp; tutoring</summary>${inner}</details>`;
}
