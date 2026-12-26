/* Weak17-D — fame, reputation and civic life: ONE owner.
 *
 * Audit (2026-12-22): there was no voting, election or politics system
 * at all, and reputation was a one-way farm. Measured before this
 * slice: 24 months of one part-time gig took global reputation
 * 55 -> 79 (+1 every gig month, even on a complaint, even caught
 * working cash-in-hand), nothing ever decayed it, a conviction did
 * not touch it, a missed savings-circle share journalled "hurting
 * your reputation" without lowering it, a will with 0% to charity
 * paid +2, and crossing 100,000 followers paid +5 every time the
 * audience could be dropped and regrown across the line. Sponsors
 * paid a convicted creator in full, and a creator could post from
 * a prison cell.
 *
 * This leaf module owns the rules so the gig/creator actions
 * (completeLifeSystems), the monthly settlement (economyEngine) and
 * the screens (views) all read the same numbers. It imports only
 * the rng clamp, the country table and the era wage basis — no
 * schema, no wallet, no journal — so it cannot join an import
 * cycle. Callers charge money and write journal lines; this module
 * decides eligibility, quotes and reputation movement.
 *
 * Everything civic here is MODELLED, disclosed on screen as such:
 * voting ages follow each country's broad shape (the year the age
 * fell to 18 is the real shape, not a statute table), elections run
 * on a modelled four-year cycle per country, candidacy opens at a
 * modelled 21, and a local campaign costs a modelled three entry
 * wages. Saudi Arabia and the UAE hold no general national election
 * a resident can vote in, so none is offered there — that is the
 * honest lock, not a missing button. Reputation is information and
 * a tilt, never a gate (w494): nothing here refuses an action
 * because reputation is low; a scandal only costs standing, office
 * and sponsors.
 */
import { clamp } from '../core/rng.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraSalary } from '../data/economy.js';

/* ---- Reputation: one scale, one baseline, decay, diminishing gains ---- */
export const REPUTATION_BASELINE = 55;
/* Below this, sponsors pause: brands do not pay to stand
   next to a scandal. The gig-client line already used 35. */
export const SPONSOR_PAUSE_REPUTATION = 35;

export function reputationOf(S) {
  const r = Number(S?.reputation);
  return Number.isFinite(r) ? clamp(r) : REPUTATION_BASELINE;
}

/* Gains shrink as the name grows — the tenth good deed is not news
   the way the first was — while losses land in full. Modelled.
   Returns the movement that actually happened. */
export function adjustReputation(S, delta) {
  if (!S) return 0;
  const before = reputationOf(S);
  let d = Math.round(Number(delta) || 0);
  if (d > 0 && before >= 85) d = Math.ceil(d / 3);
  else if (d > 0 && before >= 70) d = Math.ceil(d / 2);
  S.reputation = clamp(before + d);
  return S.reputation - before;
}

/* Standing fades toward ordinary. Above the baseline a name cools
   about 5% of its excess a month (100 -> 98 -> ... -> 75 in about
   a year of doing nothing); below it, people slowly forget, one
   point a month. Once per month index, so a repeated settlement
   cannot decay twice; a skipped stretch decays for the months
   skipped, capped. An old save with no stamp starts the clock now
   — no retroactive decay for years nobody settled. */
export function tickReputationMonthly(S) {
  if (!S || S.gameOver) return 0;
  const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  const last = Number(S.reputationDecayMonthIndex) || null;
  S.reputationDecayMonthIndex = nowIdx;
  if (last == null || nowIdx <= last) return 0;
  const months = Math.min(24, nowIdx - last);
  const before = reputationOf(S);
  let rep = before;
  for (let i = 0; i < months; i++) {
    if (rep > REPUTATION_BASELINE)
      rep = Math.max(REPUTATION_BASELINE, rep - Math.max(1, Math.round((rep - REPUTATION_BASELINE) * 0.05)));
    else if (rep < REPUTATION_BASELINE)
      rep = Math.min(REPUTATION_BASELINE, rep + 1);
    else break;
  }
  S.reputation = clamp(rep);
  return S.reputation - before;
}

export function sponsorsPaused(S) {
  return reputationOf(S) < SPONSOR_PAUSE_REPUTATION;
}

/* ---- Civic record: old saves start empty, never invented ---- */
export function ensureCivic(S) {
  if (!S.civic || typeof S.civic !== 'object' || Array.isArray(S.civic))
    S.civic = { votes: [], campaigns: [], office: null };
  if (!Array.isArray(S.civic.votes)) S.civic.votes = [];
  if (!Array.isArray(S.civic.campaigns)) S.civic.campaigns = [];
  const o = S.civic.office;
  if (o && (typeof o !== 'object' || !o.country
      || !Number.isFinite(Number(o.termEndsMonthIndex))
      || !Number.isFinite(Number(o.allowanceLocal))))
    S.civic.office = null;
  return S.civic;
}

/* ---- Voting age and election cycle, modelled broad shape ----
   [fromYear, age] rows; the first row covers 1960. null = no
   general national election a resident can vote in. */
const VOTING_AGE = {
  egy: [[1960, 18]],
  sau: null,
  uae: null,
  gbr: [[1960, 21], [1969, 18]],
  usa: [[1960, 21], [1971, 18]],
  deu: [[1960, 21], [1970, 18]],
  can: [[1960, 21], [1970, 18]],
  aus: [[1960, 21], [1973, 18]],
  nld: [[1960, 23], [1963, 21], [1972, 18]],
  fra: [[1960, 21], [1974, 18]],
  jpn: [[1960, 20], [2016, 18]],
  ita: [[1960, 21], [1975, 18]],
  sgp: [[1960, 21]],
  bra: [[1960, 18], [1988, 16]],
  ind: [[1960, 21], [1989, 18]],
  che: [[1960, 20], [1991, 18]],
  swe: [[1960, 21], [1969, 20], [1975, 18]],
  tur: [[1960, 21], [1987, 20], [1995, 18]],
};
export function votingAgeFor(country, year) {
  const rows = VOTING_AGE[country];
  if (!rows) return null;
  let age = rows[0][1];
  for (const [from, a] of rows) if (year >= from) age = a;
  return age;
}

/* Modelled four-year cycle; the offset only spreads countries so
   every life does not vote in the same year. Not a real calendar. */
const ELECTION_OFFSET = {
  egy: 0, gbr: 1, usa: 0, deu: 1, can: 2, aus: 3, nld: 1, fra: 2,
  jpn: 3, ita: 0, sgp: 1, bra: 2, ind: 0, che: 3, swe: 2, tur: 3,
};
export function isElectionYear(country, year) {
  if (votingAgeFor(country, year) == null) return false;
  return ((year - (ELECTION_OFFSET[country] ?? 0)) % 4 + 4) % 4 === 0;
}
export function nextElectionYear(country, year) {
  if (votingAgeFor(country, year) == null) return null;
  let y = year;
  while (!isElectionYear(country, y)) y++;
  return y;
}

const inJail = S => (Number(S?.legal?.jail?.monthsLeft) || 0) > 0;
const isCitizenHere = S =>
  Array.isArray(S?.legal?.citizenships) && S.legal.citizenships.includes(S.country);

/* Why this life cannot vote here now, in the words the button
   prints — or '' when it can. One predicate for screen and press. */
export function voteBlock(S) {
  if (!S || S.gameOver) return 'This life is over.';
  const country = S.country, year = Number(S.year) || 0;
  if (votingAgeFor(country, year) == null)
    return `${countryNameInSentence(country)} holds no general national election you can vote in.`;
  /* Switzerland: women won the federal vote in 1971. */
  if (country === 'che' && S.player?.gender === 'f' && year < 1971)
    return 'Women cannot vote in federal elections here yet. That changes in 1971.';
  if (!isCitizenHere(S))
    return `National elections in ${countryNameInSentence(country)} are for its citizens. Living here on a permit is not a vote, and no absentee ballot for home is offered.`;
  const age = votingAgeFor(country, year);
  if ((S.player?.age ?? 0) < age)
    return `Voting here starts at ${age} in ${year}. You are ${S.player?.age ?? 0}.`;
  if (inJail(S)) return 'Not available while you are inside.';
  if (!isElectionYear(country, year))
    return `No national election here in ${year}. The next one is ${nextElectionYear(country, year)}.`;
  const civic = ensureCivic(S);
  if (civic.votes.some(v => v.country === country && v.year === year))
    return `You already voted in the ${year} election. One person, one vote.`;
  return '';
}

export const VOTE_PRIORITIES = [
  { id: 'economy', label: 'Jobs and prices' },
  { id: 'health', label: 'Health care' },
  { id: 'education', label: 'Schools' },
  { id: 'security', label: 'Safety and order' },
];

/* ---- Standing for local council: cost, odds, allowance ----
   Modelled: a local campaign costs three entry wages (leaflets, a
   hall, transport, time), the seat pays a tenth of an entry wage a
   month for the four-year term (part-time public work, so even
   at the best odds the seat is service, not a money farm), and the odds follow the name and
   the people skills the life actually built — capped, so fame
   cannot buy a certainty and a nobody is never at zero. */
export function entryMonthlyLocal(S) {
  return eraSalary(getCountry(S.country).annualSalaryTiers2026.entry, S.country, S.year) / 12;
}
export function campaignWinChance(S) {
  const charisma = Number(S?.skills?.charisma) || 45;
  const volunteering = Math.min(100, Number(S?.hobbySkills?.volunteering?.level) || 0);
  const followers = Math.max(0, Number(S?.creatorChannel?.followers) || 0);
  const fame = followers >= 1000 ? Math.min(0.10, Math.log10(followers / 1000) * 0.04) : 0;
  const p = 0.16
    + (charisma - 45) * 0.004
    + (reputationOf(S) - REPUTATION_BASELINE) * 0.003
    + volunteering * 0.001
    + fame;
  return Math.max(0.05, Math.min(0.65, p));
}

export function campaignQuote(S) {
  const country = S?.country, year = Number(S?.year) || 0;
  const costLocal = Math.round(entryMonthlyLocal(S) * 3);
  const allowanceLocal = Math.round(entryMonthlyLocal(S) * 0.1);
  const quote = {
    costLocal, allowanceLocal,
    winChance: campaignWinChance(S),
    electionYear: isElectionYear(country, year) ? year : null,
    nextElectionYear: nextElectionYear(country, year),
    candidacyAge: Math.max(21, votingAgeFor(country, year) ?? 21),
    lock: '',
  };
  if (!S || S.gameOver) quote.lock = 'This life is over.';
  else if (votingAgeFor(country, year) == null)
    quote.lock = `${countryNameInSentence(country)} has no elected local council to stand for. Seats there are appointed, not won.`;
  else if (country === 'che' && S.player?.gender === 'f' && year < 1971)
    quote.lock = 'Women cannot stand in federal-era elections here yet. That changes in 1971.';
  else if (!isCitizenHere(S))
    quote.lock = `Standing for council in ${countryNameInSentence(country)} is for its citizens. A permit to live here is not a candidacy.`;
  else if ((S.player?.age ?? 0) < quote.candidacyAge)
    quote.lock = `Standing for council starts at ${quote.candidacyAge} here. You are ${S.player?.age ?? 0}.`;
  else if (inJail(S)) quote.lock = 'Not available while you are inside.';
  else if (!quote.electionYear)
    quote.lock = `No election here in ${year}. The next one is ${quote.nextElectionYear}.`;
  else if (ensureCivic(S).campaigns.some(c => c.country === country && c.year === year))
    quote.lock = `You already stood in the ${year} election. The next chance is ${year + 4}.`;
  else if ((Number(S.money?.cash) || 0) < costLocal)
    quote.lock = `A local campaign costs ${formatMoney(costLocal, country)} here. Your cash does not cover it.`;
  quote.ok = !quote.lock;
  return quote;
}

/* The seat, while it lasts: paid by the settlement in the country
   that elected it, never relabelled into another country's money,
   and it ends with the term. Returns the allowance due this month
   and whether the term just ended, so the settlement can journal
   the ending once. */
export function officeAllowanceDue(S) {
  const civic = ensureCivic(S);
  const o = civic.office;
  if (!o) return { amount: 0, ended: false };
  const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  if (nowIdx > Number(o.termEndsMonthIndex)) {
    civic.office = null;
    return { amount: 0, ended: true, office: o };
  }
  if (o.country !== S.country || inJail(S)) return { amount: 0, ended: false };
  return { amount: Math.max(0, Math.round(Number(o.allowanceLocal) || 0)), ended: false };
}

/* A conviction ends a public seat. Returns the office lost, or null. */
export function loseOfficeToScandal(S) {
  const civic = ensureCivic(S);
  const o = civic.office;
  civic.office = null;
  return o || null;
}
