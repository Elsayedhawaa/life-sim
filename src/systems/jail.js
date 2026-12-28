/* Prison, probation and the criminal record: one owner (deploy 17,
   extended weak23-D).
   A conviction with months sends the character inside. While there he
   cannot work or apply, his health and mood take the hit, family
   contact softens it a little, the month's money statement and the
   journal say why no pay came in, and the Career tab says so instead
   of offering him listings.
   Weak23-D audit (measured on weak22 26fbd73c): the record never
   expired, so a shoplift at 20 barred a tourist visa and
   naturalisation at 80; employers never read the record at all (same
   interview score with and without one); release had no probation
   and no reintegration gradient; a minor sentenced in a yearly turn
   never counted the months down; and family contact inside did not
   exist. Now: a conviction is unspent for a modelled period and then
   spent, which flips legal.criminalRecord off so every existing
   reader (visas, naturalisation, marriage permit) lifts together;
   employers read the unspent record; a longer sentence ends in
   modelled probation, and a new imprisonable conviction inside it
   lengthens the next sentence; the yearly turn serves months too.
   All periods below are modelled, not a statute table for any one
   country, and the screens that print them say so. */
import { clamp } from '../core/rng.js';
import { recordJournal } from '../core/schema.js';

export function monthIndexOf(S) {
  return (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
}
export function monthsLater(S, months) {
  const total = (Number(S.year) || 0) * 12 + (Number(S.month) || 1) - 1 + Math.max(0, Math.round(months));
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
export function monthIndexWords(idx) {
  const i = Math.round(Number(idx) || 0);
  return `${MONTH_NAMES[((i - 1) % 12 + 12) % 12]} ${Math.floor((i - 1) / 12)}`;
}

export function isInJail(S) {
  return !!(S && S.legal && S.legal.jail && (Number(S.legal.jail.monthsLeft) || 0) > 0);
}

export function jailMonthsLeft(S) {
  return isInJail(S) ? Math.max(0, Math.round(Number(S.legal.jail.monthsLeft) || 0)) : 0;
}

export function sendToPrison(S, months, charge) {
  const m = Math.max(0, Math.round(Number(months) || 0));
  if (!m) return null;
  const end = monthsLater(S, m);
  /* A sentence ends the job in the same turn, and repairs any save where the two
     were both set: prison and employment must never be true together, or the
     screens end up offering a job to a man who is inside. */
  if (S.career && S.career.employed) { S.career.employed = false; S.career.job = null; }
  S.legal.jail = {
    charge: charge || 'the charge',
    months: m, monthsLeft: m,
    sinceYear: S.year, sinceMonth: S.month,
    untilYear: end.year, untilMonth: end.month,
  };
  return S.legal.jail;
}

/* ---- The record: unspent, then spent (modelled) ---- */

/* How long a conviction stays unspent, counted from release (or from
   the conviction when there is no time inside). Modelled periods in
   the shape of rehabilitation-of-offenders rules: a fine-only
   offence clears fastest, violence slowest, and a child's record
   clears by a year after adulthood at the latest. */
export function spentPeriodMonths({ months = 0, violent = false } = {}) {
  if (violent) return 120;
  if (months > 6) return 84;
  if (months > 0) return 60;
  return 36;
}

export function convictionsOf(S) {
  return (S.legal?.record?.convictions || []).filter(c => c && typeof c === 'object');
}
export function unspentConvictions(S) {
  const now = monthIndexOf(S);
  return convictionsOf(S).filter(c => (Number(c.spentAt) || 0) > now);
}
/* The record stands while any conviction is unspent. An old save with
   the flag set and no detail behind it still stands until the tick
   gives it a modelled spent date. */
export function recordStands(S) {
  if (!S.legal) return false;
  if (convictionsOf(S).length) return unspentConvictions(S).length > 0;
  return !!S.legal.criminalRecord;
}
export function recordSpentAt(S) {
  const unspent = unspentConvictions(S);
  if (!unspent.length) return null;
  return Math.max(...unspent.map(c => Number(c.spentAt) || 0));
}

/* Write a conviction onto the record. A new conviction pushes every
   still-unspent earlier one out to at least its own spent date, the
   way a fresh offence restarts rehabilitation in real rules. */
export function recordConviction(S, { charge, crimeId = null, months = 0, fine = 0,
  violent = false, financial = false } = {}) {
  S.legal ??= {};
  S.legal.record ??= { convictions: [] };
  S.legal.record.convictions ??= [];
  const now = monthIndexOf(S);
  const releaseAt = now + Math.max(0, Math.round(months));
  let spentAt = releaseAt + spentPeriodMonths({ months, violent });
  const age = Number(S.player?.age) || 0;
  if (age > 0 && age < 18) {
    /* A child's record: spent by a year after the eighteenth
       birthday at the latest (modelled), never before release. */
    spentAt = Math.min(spentAt, Math.max(releaseAt, now + (18 - age) * 12 + 12));
  }
  const entry = { charge: charge || 'the charge', crimeId, year: S.year, month: S.month,
    months: Math.max(0, Math.round(months)), fine: Math.round(fine) || 0,
    violent: !!violent, financial: !!financial, spentAt };
  for (const c of S.legal.record.convictions) {
    if ((Number(c.spentAt) || 0) > now) c.spentAt = Math.max(Number(c.spentAt) || 0, spentAt);
  }
  S.legal.record.convictions.push(entry);
  S.legal.criminalRecord = true;
  return entry;
}

/* Probation after a sentence of six months or more (modelled): half
   the sentence again, capped at a year, counted from release. */
export function probationMonthsFor(servedMonths) {
  const m = Math.max(0, Math.round(servedMonths) || 0);
  return m >= 6 ? Math.min(12, Math.ceil(m / 2)) : 0;
}
export function onProbation(S) {
  const until = Number(S.legal?.probation?.untilMonthIndex) || 0;
  return until > monthIndexOf(S) && !isInJail(S);
}

/* Once a turn (monthly, and once on the yearly childhood turn): an
   old save's bare flag gets a modelled spent date instead of barring
   visas for life, a record whose period has run becomes spent, and
   probation ends on its date. Each change is journalled once. */
export function tickLegalRecord(S) {
  if (!S.legal) return;
  const now = monthIndexOf(S);
  if (S.legal.criminalRecord && !convictionsOf(S).length && !isInJail(S)) {
    S.legal.record = { convictions: [{ charge: 'an earlier conviction', crimeId: null,
      year: S.year, month: S.month, months: 0, fine: 0, violent: false,
      financial: false, spentAt: now + 60, grandfathered: true }] };
    recordJournal(S, `Your criminal record is on file with no date behind it, so it is treated as spent after ${monthIndexWords(now + 60)} (modelled). Until then it still bars visas and naturalisation.`, 'life');
  }
  if (S.legal.criminalRecord && convictionsOf(S).length
      && !unspentConvictions(S).length && !isInJail(S)) {
    S.legal.criminalRecord = false;
    recordJournal(S, 'Your criminal record is now spent (the required period served with no new conviction). It no longer bars visas, naturalisation or a job application, though the court history stays on file.', 'life');
  }
  const prob = S.legal.probation;
  if (prob && (Number(prob.untilMonthIndex) || 0) <= now && !isInJail(S)) {
    delete S.legal.probation;
    recordJournal(S, `Your probation ended with no new conviction.${S.legal.criminalRecord ? ' The record itself stays unspent until its own date.' : ''}`, 'life');
  }
}

/* The Courts card sentences, owned here so the wording and the
   figures cannot drift from the record they describe. */
export function recordStatusLines(S) {
  const lines = [];
  if (recordStands(S) && recordSpentAt(S))
    lines.push(`Your record stays unspent until after ${monthIndexWords(recordSpentAt(S))} (modelled). Until then it bars visas and naturalisation, weighs at job panels, and closes the matching trust posts.`);
  if (!recordStands(S) && convictionsOf(S).length)
    lines.push('Your record is spent (modelled period served). It no longer bars visas, naturalisation or a job application.');
  if (onProbation(S))
    lines.push(`You are on probation until ${monthIndexWords(S.legal.probation.untilMonthIndex)} (modelled). A new imprisonable conviction in that time lengthens the next sentence.`);
  return lines;
}

/* ---- What the record does to a job application (modelled) ---- */

/* Interview points an unspent record costs, easing as the conviction
   ages: the reintegration gradient. A bare flag from an old save
   costs the middle figure, since its age is unknown. */
export function recordInterviewPenalty(S) {
  if (!recordStands(S)) return 0;
  const unspent = unspentConvictions(S);
  if (!unspent.length) return 10;
  const now = monthIndexOf(S);
  const latest = Math.max(...unspent.map(c =>
    (Number(c.year) || 0) * 12 + (Number(c.month) || 1) + (Number(c.months) || 0)));
  const sinceRelease = now - latest;
  if (sinceRelease < 24) return 14;
  if (sinceRelease < 60) return 10;
  return 6;
}

const FINANCIAL_TRACKS = ['finance', 'accounting', 'investment', 'islamic_finance',
  'fintech_product', 'quant_risk', 'law', 'prosecutor', 'government',
  'cybersecurity', 'cybersecurity_analyst'];
const TRUST_TRACKS = ['medicine', 'surgery', 'pediatrics', 'cardiology', 'nursing',
  'dentistry', 'pharmacy', 'teaching', 'veterinary', 'psychology', 'sports_medicine'];

/* Posts that will not take an unspent conviction of the matching
   kind: money and law posts after a dishonesty offence, care and
   teaching posts after a violent one. Modelled, and it lifts when
   the record is spent. Returns the whole refusal sentence or ''. */
export function recordJobBar(S, track) {
  if (!track || !recordStands(S)) return '';
  const unspent = unspentConvictions(S);
  const spentWords = recordSpentAt(S) ? ` It lifts when the record is spent after ${monthIndexWords(recordSpentAt(S))} (modelled).` : '';
  if (FINANCIAL_TRACKS.includes(track) && unspent.some(c => c.financial)) {
    const c = unspent.find(x => x.financial);
    return `This post handles other people's money or the law, and your unspent conviction for ${c.charge} bars it (modelled).${spentWords}`;
  }
  if (TRUST_TRACKS.includes(track) && unspent.some(c => c.violent)) {
    const c = unspent.find(x => x.violent);
    return `This post is trusted with patients, children or animals, and your unspent conviction for ${c.charge} bars it (modelled).${spentWords}`;
  }
  return '';
}

/* The closest living family member who would visit or write: a
   spouse first, then a parent, then an adult child. */
function familyContact(S) {
  const ids = [...(S.relations?.spouseIds || []), S.relations?.motherId,
    S.relations?.fatherId, ...(S.relations?.childIds || [])];
  for (const id of ids) {
    const p = id && S.people?.[id];
    if (p && p.alive && (Number(p.age) || 0) >= 16) return p;
  }
  return null;
}

/* Serve time. Monthly turns call this with one month; the yearly
   childhood turn serves up to twelve, so a minor's sentence ends
   inside childhood instead of waiting for the monthly clock. */
export function tickJail(S, months = 1) {
  if (!isInJail(S)) return;
  const j = S.legal.jail;
  if (S.career && S.career.employed) { S.career.employed = false; S.career.job = null; }
  const serve = Math.min(j.monthsLeft, Math.max(1, Math.round(months) || 1));
  j.monthsLeft = Math.max(0, j.monthsLeft - serve);
  const v = S.player.vitals;
  v.health = clamp((Number(v.health) || 60) - 2 * serve);
  /* Standing hardship adapts, prison included: the monthly hit bites on
     the way down but stops at a floor/ceiling instead of pinning a long
     sentence at happiness 0 / stress 100 for years. Family contact
     (visits and letters, modelled) softens the happiness hit by a
     point a month; with nobody left, the full hit lands. */
  const contact = familyContact(S);
  const happyHit = (contact ? 2 : 3) * serve;
  if ((Number(v.happiness) || 60) > 15) v.happiness = Math.max(15, clamp((Number(v.happiness) || 60) - happyHit));
  if ((Number(v.stress) || 30) < 90) v.stress = Math.min(90, clamp((Number(v.stress) || 30) + 3 * serve));
  const servedSoFar = j.months - j.monthsLeft;
  if (contact && servedSoFar % 3 === 0 && j.monthsLeft > 0) {
    /* The strain is real even with visits: resentment creeps while
       the household carries on without him. */
    if (contact.rel) contact.rel.resentment = clamp((Number(contact.rel.resentment) || 0) + 1);
    recordJournal(S, `${contact.firstName} visited this month. The visits help, and the household still carries on without you.`, 'life');
  }
  recordJournal(S, serve === 1
    ? `Month ${S.month}, ${S.year}: you were inside for ${j.charge}, so no pay came in.`
    : `You served ${serve} months inside for ${j.charge}, so no pay came in.`, 'life');
  if (j.monthsLeft <= 0) {
    const served = j.months;
    delete S.legal.jail;
    const probMonths = probationMonthsFor(served);
    if (probMonths > 0) {
      S.legal.probation = { charge: j.charge, months: probMonths,
        untilMonthIndex: monthIndexOf(S) + probMonths };
    }
    recordJournal(S, `Released after ${served} month${served === 1 ? '' : 's'} for ${j.charge}. The record stays on file.${probMonths > 0 ? ` Probation runs for ${probMonths} months (modelled): a new imprisonable conviction in that time lengthens the next sentence.` : ''}`, 'life');
  }
}
