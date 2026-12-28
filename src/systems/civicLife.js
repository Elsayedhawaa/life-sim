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
   Weak22-D: fame amplifies a fall. The 100,000-follower journal
   always promised "so does every mistake", but a famous creator
   lost exactly what a nobody lost (measured -12 either way). A
   living audience of 100,000+ makes a loss half again as large,
   25,000+ a quarter again; gains are not amplified.
   Returns the movement that actually happened. */
export function adjustReputation(S, delta) {
  if (!S) return 0;
  const before = reputationOf(S);
  let d = Math.round(Number(delta) || 0);
  if (d > 0 && before >= 85) d = Math.ceil(d / 3);
  else if (d > 0 && before >= 70) d = Math.ceil(d / 2);
  else if (d < 0) {
    const followers = Math.max(0, Number(S.creatorChannel?.followers) || 0);
    if (followers >= 100000) d = Math.round(d * 1.5);
    else if (followers >= 25000) d = Math.round(d * 1.25);
  }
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
  /* Weak22-D: a famous name cools slower — strangers still know the
     face after a quiet year (modelled 3% of the excess a month at
     100,000+ followers, against 5% for an ordinary name). */
  const coolRate = (Number(S.creatorChannel?.followers) || 0) >= 100000 ? 0.03 : 0.05;
  let rep = before;
  for (let i = 0; i < months; i++) {
    if (rep > REPUTATION_BASELINE)
      rep = Math.max(REPUTATION_BASELINE, rep - Math.max(1, Math.round((rep - REPUTATION_BASELINE) * coolRate)));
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
    return `${countryNameInSentence(country)} holds no general national election you can vote in.${absenteeHint(S)}`;
  /* Switzerland: women won the federal vote in 1971. */
  if (country === 'che' && S.player?.gender === 'f' && year < 1971)
    return 'Women cannot vote in federal elections here yet. That changes in 1971.';
  if (!isCitizenHere(S))
    return `National elections in ${countryNameInSentence(country)} are for its citizens. Living here on a permit is not a vote.${absenteeHint(S)}`;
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
  /* Weak22-D: stale fame is not fame. A channel silent for more
     than three stamped months no longer puts a face in front of
     voters (measured before: five silent years counted exactly
     like a post this month). An unstamped old record is not proof
     of silence, so it still counts. */
  const lastPost = Number(S?.creatorChannel?.lastPostMonthIndex) || null;
  const silent = lastPost == null ? null
    : Math.max(0, ((Number(S?.year) || 0) * 12 + (Number(S?.month) || 1)) - lastPost);
  const livingFame = silent == null || silent <= 3;
  const fame = livingFame && followers >= 1000 ? Math.min(0.10, Math.log10(followers / 1000) * 0.04) : 0;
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

/* ---- Weak22-D: absentee / overseas voting, where law allows ----
   Audit: a citizen living abroad had no ballot at all — an Egyptian
   in the UAE in an Egyptian election year was told the UAE holds
   no election, and an Egyptian in Britain was told "no absentee
   ballot for home is modelled", although Egypt has taken expat
   votes since 2011 and most of the modelled countries let citizens
   abroad vote in some form. Modelled broad shape, disclosed as
   such: the year overseas voting opened in each home country, on
   the same modelled four-year cycle and voting ages as at home.
   Honest locks where there is no route: Saudi and UAE citizens
   have no general national election to vote in from anywhere, and
   India takes its overseas citizens' votes only in person at the
   home constituency, so no absentee ballot is offered from abroad
   (travelling home and voting there is the local route). A ballot
   costs a modelled one percent of a local entry wage in postage
   and consulate travel, quoted and charged as one figure. */
const OVERSEAS_VOTING_FROM = {
  egy: 2011, usa: 1986, gbr: 1985, deu: 1985, fra: 1976, ita: 2006,
  can: 1993, aus: 1984, nld: 1983, jpn: 2000, che: 1992, swe: 1968,
  tur: 2014, bra: 1989, sgp: 2006,
  /* ind: in-person only, no absentee route. sau/uae: no election. */
  ind: null, sau: null, uae: null,
};
export function overseasVotingFrom(country) {
  return Object.prototype.hasOwnProperty.call(OVERSEAS_VOTING_FROM, country)
    ? OVERSEAS_VOTING_FROM[country] : null;
}

/* The absentee quote for the best home country: a citizenship held
   somewhere the life does not live. With several, the one whose
   election is this year and open to this life comes first; the
   record names the country voted in, so one home election is
   still one vote however the life moves. */
export function absenteeQuote(S) {
  const year = Number(S?.year) || 0;
  const homes = (Array.isArray(S?.legal?.citizenships) ? S.legal.citizenships : [])
    .filter(c => c && c !== S.country);
  const quote = { home: null, feeLocal: 0, electionYear: null, nextElectionYear: null, lock: '' };
  if (!S || S.gameOver) { quote.lock = 'This life is over.'; quote.ok = false; return quote; }
  if (!homes.length) {
    quote.lock = 'You hold no citizenship in another country, so there is no home ballot to send for.';
    quote.ok = false; return quote;
  }
  const assessed = homes.map(home => ({ home, lock: absenteeLockFor(S, home) }));
  const picked = assessed.find(a => !a.lock) || assessed[0];
  quote.home = picked.home;
  quote.lock = picked.lock;
  quote.electionYear = isElectionYear(picked.home, year) ? year : null;
  quote.nextElectionYear = nextElectionYear(picked.home, year);
  quote.feeLocal = Math.max(1, Math.round(entryMonthlyLocal(S) * 0.01));
  if (!quote.lock && (Number(S.money?.cash) || 0) < quote.feeLocal)
    quote.lock = `Sending an absentee ballot for ${countryNameInSentence(picked.home)} costs ${formatMoney(quote.feeLocal, S.country)} in postage and consulate travel. Your cash does not cover it.`;
  quote.ok = !quote.lock;
  return quote;
}

function absenteeLockFor(S, home) {
  const year = Number(S.year) || 0;
  if (votingAgeFor(home, year) == null)
    return `${countryNameInSentence(home)} holds no general national election its citizens can vote in, at home or abroad. There is no ballot to send for.`;
  if (home === 'ind')
    return 'India takes overseas citizens\' votes only in person at the home constituency. No absentee ballot is sent abroad; voting means travelling home.';
  const from = overseasVotingFrom(home);
  if (from == null || year < from)
    return `${countryNameInSentence(home)} does not take votes from citizens abroad yet in ${year}. That route opens in ${from ?? 'a later era'}.`;
  if (home === 'che' && S.player?.gender === 'f' && year < 1971)
    return 'Women cannot vote in federal elections there yet. That changes in 1971.';
  const age = votingAgeFor(home, year);
  if ((S.player?.age ?? 0) < age)
    return `Voting in ${countryNameInSentence(home)} starts at ${age} in ${year}. You are ${S.player?.age ?? 0}.`;
  if (inJail(S)) return 'Not available while you are inside. A cell abroad posts no ballot.';
  if (!isElectionYear(home, year))
    return `No national election in ${countryNameInSentence(home)} in ${year}. The next one is ${nextElectionYear(home, year)}.`;
  if (ensureCivic(S).votes.some(v => v.country === home && v.year === year))
    return `You already voted in the ${year} election in ${countryNameInSentence(home)}. One person, one vote, at home or abroad.`;
  return '';
}

/* One honest line for the local lock, naming the home route or
   why there is none. Empty when the life holds no other
   citizenship, so a citizen at home reads exactly what he read
   before. */
function absenteeHint(S) {
  const homes = (Array.isArray(S?.legal?.citizenships) ? S.legal.citizenships : [])
    .filter(c => c && c !== S?.country);
  if (!homes.length) return '';
  const q = absenteeQuote(S);
  if (q.ok)
    return ` Your absentee ballot for ${countryNameInSentence(q.home)} is below.`;
  return ` Absentee voting for ${countryNameInSentence(q.home)}: ${q.lock.charAt(0).toLowerCase()}${q.lock.slice(1)}`;
}

/* ---- Weak22-D: creator licensing and tax registration ----
   Audit: a 100,000-follower channel in Saudi Arabia in 2026 was
   paid sponsorship in full with no advertising licence, although
   paid posts there have needed the Mawthooq licence since 2022;
   the UAE has required an e-media licence for paid promotion
   since 2018; Egypt has taxed creator income with registration
   since 2021; and everywhere else sponsorship money arrived with
   no tax registration at all. Modelled broad shape: once a
   channel reaches the 1,000-follower sponsorship line, the
   country it lives in wants its paper before sponsors pay —
   an annual licence in the Gulf, a one-off tax registration
   elsewhere — priced as a modelled share of a local entry wage,
   quoted and charged as one figure. Before the era, or under
   the line, nothing is required and the button says so. A
   channel already earning when this rule first reads it is
   treated as registered (an old save is not proof of evasion);
   the stamp then expires like any annual licence. Registration
   is per country: moving starts the question again. */
const CREATOR_PAPER = {
  sau: { fromYear: 2022, kind: 'advertising_licence', annual: true, feeShare: 0.25,
    label: 'advertising licence for paid posts (modelled on the Mawthooq licence)' },
  uae: { fromYear: 2018, kind: 'e_media_licence', annual: true, feeShare: 0.25,
    label: 'e-media licence for paid promotion' },
  egy: { fromYear: 2021, kind: 'tax_registration', annual: false, feeShare: 0.05,
    label: 'tax registration for creator income' },
};
const CREATOR_PAPER_DEFAULT = { fromYear: 2006, kind: 'tax_registration', annual: false, feeShare: 0.05,
  label: 'self-employment tax registration for creator income' };
export const CREATOR_PAPER_FOLLOWERS = 1000;

export function creatorPaperRequirement(S) {
  const spec = CREATOR_PAPER[S?.country] || CREATOR_PAPER_DEFAULT;
  const followers = Math.max(0, Number(S?.creatorChannel?.followers) || 0);
  return {
    ...spec,
    country: S?.country,
    required: (Number(S?.year) || 0) >= spec.fromYear && followers >= CREATOR_PAPER_FOLLOWERS,
    followers,
  };
}

function creatorPaperRecord(S) {
  const all = S?.creatorChannel?.paper;
  if (!all || typeof all !== 'object' || Array.isArray(all)) return null;
  const rec = all[S.country];
  return rec && typeof rec === 'object' ? rec : null;
}
const monthIndexOf = S => (Number(S?.year) || 0) * 12 + (Number(S?.month) || 1);

export function creatorPaperValid(S) {
  const req = creatorPaperRequirement(S);
  if (!req.required) return true;
  const rec = creatorPaperRecord(S);
  if (rec) {
    if (rec.kind !== req.kind) return false;
    return rec.expiresMonthIndex == null || monthIndexOf(S) < Number(rec.expiresMonthIndex);
  }
  /* Already earning with no record and never checked: registered
     before this rule read the save. ensureCreatorPaper stamps
     that reading so an annual licence still expires and must be
     renewed. Once checked, a channel that starts earning in play
     is not grandfathered by its own first payment. */
  return !S.creatorChannel.paperChecked
    && (Number(S.creatorChannel.monthlyIncomeLocal) || 0) > 0;
}

/* Stamp the grandfathered registration once, so expiry and
   renewal have a record to read. Callers journal nothing: an old
   save quietly keeps the paper it is deemed to hold. */
export function ensureCreatorPaper(S, { grandfatherIncome = null } = {}) {
  if (!S?.creatorChannel) return null;
  const req = creatorPaperRequirement(S);
  if (creatorPaperRecord(S)) return creatorPaperRecord(S);
  const earning = grandfatherIncome != null ? grandfatherIncome
    : (Number(S.creatorChannel.monthlyIncomeLocal) || 0);
  const wasChecked = !!S.creatorChannel.paperChecked;
  S.creatorChannel.paperChecked = true;
  if (!req.required || wasChecked || earning <= 0) return null;
  if (!S.creatorChannel.paper || typeof S.creatorChannel.paper !== 'object'
      || Array.isArray(S.creatorChannel.paper)) S.creatorChannel.paper = {};
  const nowIdx = monthIndexOf(S);
  S.creatorChannel.paper[S.country] = {
    kind: req.kind, sinceMonthIndex: nowIdx,
    expiresMonthIndex: req.annual ? nowIdx + 12 : null, grandfathered: true,
  };
  return S.creatorChannel.paper[S.country];
}

export function creatorPaperQuote(S) {
  const req = creatorPaperRequirement(S);
  const rec = creatorPaperRecord(S);
  const quote = {
    required: req.required, valid: creatorPaperValid(S), kind: req.kind,
    label: req.label, annual: req.annual, fromYear: req.fromYear,
    feeLocal: Math.max(1, Math.round(entryMonthlyLocal(S) * req.feeShare)),
    expiresMonthIndex: rec?.expiresMonthIndex ?? null, lock: '',
  };
  if (!S || S.gameOver) quote.lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 16) quote.lock = 'Available from age 16+.';
  else if (Number(S.year) < 2006) quote.lock = 'Online creator & video channels emerged from 2006 onward!';
  else if (inJail(S)) quote.lock = 'Not available while you are inside.';
  else if (!req.required)
    quote.lock = (Number(S.year) || 0) < req.fromYear
      ? `No ${req.label} is required here in ${S.year}. That duty starts in ${req.fromYear}, once a channel reaches ${CREATOR_PAPER_FOLLOWERS.toLocaleString()} followers.`
      : `No ${req.label} is needed yet: it starts at ${CREATOR_PAPER_FOLLOWERS.toLocaleString()} followers, when sponsorship money starts. You have ${req.followers.toLocaleString()}.`;
  else if (creatorWorkRightsBlock(S))
    quote.lock = `${creatorWorkRightsBlock(S)} Paper alone does not change that status.`;
  else if (quote.valid)
    quote.lock = req.annual && quote.expiresMonthIndex != null
      ? `Your ${req.label} is in force here. It comes up for renewal in ${Math.max(0, quote.expiresMonthIndex - monthIndexOf(S))} month${quote.expiresMonthIndex - monthIndexOf(S) === 1 ? '' : 's'}.`
      : `Your ${req.label} is already registered here.`;
  else if ((Number(S.money?.cash) || 0) < quote.feeLocal)
    quote.lock = `The ${req.label} costs ${formatMoney(quote.feeLocal, S.country)} here. Your cash does not cover it, and sponsors withhold payment until it is in force.`;
  quote.ok = !quote.lock;
  return quote;
}

/* Sponsorship is self-employment. A student visa's part-time
   allowance is for an employer's payroll, not brand deals; a
   tourist, a grace window and no papers carry no work rights at
   all (modelled, mirroring the residency kinds the work system
   reads). Citizenship here always carries the right. */
export function creatorWorkRightsBlock(S) {
  if (!S) return 'This life is over.';
  if (isCitizenHere(S)) return '';
  const res = S.legal?.residency?.kind;
  if (['citizen', 'permanent_resident', 'work_visa', 'gulf_iqama', 'golden_visa', 'post_study_work'].includes(res))
    return '';
  if (res === 'student_visa')
    return 'Your student visa allows part-time work for an employer, not self-employed brand deals. Sponsors cannot pay this channel while you study here.';
  return 'You have no permission to work in this country, so sponsors cannot pay this channel here.';
}

/* Why sponsorship money is not landing this month, in the words
   the screen and journal print — or '' when it lands. One
   predicate for the settlement, the bank and the buttons. */
export function sponsorWithholdReason(S) {
  if (!S?.creatorChannel) return '';
  if (sponsorsPaused(S))
    return 'Sponsors are paused while your reputation is below 35.';
  if (inJail(S))
    return 'Sponsors do not pay a channel from inside. The audience waits; the money does not arrive.';
  const work = creatorWorkRightsBlock(S);
  if (work) return work;
  if (!creatorPaperValid(S)) {
    const req = creatorPaperRequirement(S);
    return `Sponsors withhold payment until your ${req.label} is in force here.`;
  }
  return '';
}

/* ---- Weak22-D: the sponsor contract: pause, breach, renewal ----
   Audit: sponsorship was a tap, not a contract. A scandal paused
   it and recovery restarted it in full the same month, silence
   only stepped the rate down, changing niche under a sponsor
   cost nothing beyond audience, and no term ever ended. Modelled:
   the first paid month signs a six-month contract at that month's
   rate. A month the money cannot land — scandal, a cell, missing
   paper, no work rights, or a silent channel — pauses the
   contract and counts; three paused months in a term is breach
   of the morality and delivery clauses, the sponsor walks, and
   half a month's rate is clawed back as one named charge. A paid
   month forgives the count. At term's end an unpaused contract
   renews at the current rate; a paused one simply ends. Changing
   niche mid-contract is breach on the spot (the sponsor bought
   the old subject), handled at the post. Once per month index,
   so a repeated settlement cannot pause or claw back twice. */
export const SPONSOR_CONTRACT_MONTHS = 6;
export const SPONSOR_BREACH_PAUSED_MONTHS = 3;

export function sponsorContractOf(S) {
  const c = S?.creatorChannel?.sponsorContract;
  return c && typeof c === 'object' && Number.isFinite(Number(c.rateLocal)) ? c : null;
}

/* Advance the contract one settlement month. Pure bookkeeping on
   the record; the caller pays or withholds the money, charges any
   clawback and journals the events named here. `silentMonths` is
   the settlement's own reading (null = unstamped, not silence). */
export function tickSponsorContract(S, { silentMonths = null } = {}) {
  const out = { payable: false, formed: null, renewed: null, pausedReason: '',
    breachClawbackLocal: 0, ended: null };
  const ch = S?.creatorChannel;
  if (!ch || S.gameOver) return out;
  const nowIdx = monthIndexOf(S);
  const income = Math.max(0, Number(ch.monthlyIncomeLocal) || 0);
  let contract = sponsorContractOf(S);
  const withhold = sponsorWithholdReason(S);
  const silentPause = silentMonths != null && silentMonths > 2 && income > 0;
  const pauseReason = withhold || (silentPause
    ? 'The channel has gone quiet, so the sponsor pauses delivery payments.' : '');

  if (!contract) {
    /* Silence alone does not stop pay where no contract was ever
       signed: the settlement's step-down is already its price.
       The delivery clause only bites a signed contract. */
    if (income > 0 && !withhold && silentPause) { out.payable = true; return out; }
    if (income > 0 && !pauseReason) {
      contract = ch.sponsorContract = {
        country: S.country, rateLocal: income,
        startedMonthIndex: nowIdx, endsMonthIndex: nowIdx + SPONSOR_CONTRACT_MONTHS,
        pausedMonths: 0, lastTickMonthIndex: nowIdx, status: 'active',
      };
      out.formed = contract;
      out.payable = true;
    } else {
      out.pausedReason = pauseReason;
    }
    return out;
  }
  if (contract.lastTickMonthIndex === nowIdx) {
    out.payable = !pauseReason && income > 0;
    out.pausedReason = pauseReason;
    return out;
  }
  contract.lastTickMonthIndex = nowIdx;
  /* The sponsor bought this country's audience at this country's
     rate; a move ends the contract without breach rather than
     relabelling its rate into new money. A new contract can form
     on the next paid month here. */
  if (contract.country && contract.country !== S.country) {
    out.ended = { ...contract, breach: false, moved: true };
    ch.sponsorContract = null;
    out.payable = !pauseReason && income > 0;
    out.pausedReason = pauseReason;
    return out;
  }
  if (pauseReason) {
    contract.pausedMonths = (Number(contract.pausedMonths) || 0) + 1;
    contract.status = 'paused';
    out.pausedReason = pauseReason;
    if (contract.pausedMonths >= SPONSOR_BREACH_PAUSED_MONTHS) {
      out.breachClawbackLocal = Math.round(Number(contract.rateLocal) * 0.5);
      out.ended = { ...contract, breach: true };
      ch.sponsorContract = null;
    } else if (nowIdx >= Number(contract.endsMonthIndex)) {
      out.ended = { ...contract, breach: false };
      ch.sponsorContract = null;
    }
    return out;
  }
  contract.pausedMonths = 0;
  contract.status = 'active';
  out.payable = income > 0;
  if (nowIdx >= Number(contract.endsMonthIndex)) {
    if (income > 0) {
      contract.rateLocal = income;
      contract.startedMonthIndex = nowIdx;
      contract.endsMonthIndex = nowIdx + SPONSOR_CONTRACT_MONTHS;
      contract.country = S.country;
      out.renewed = contract;
    } else {
      out.ended = { ...contract, breach: false };
      ch.sponsorContract = null;
    }
  }
  return out;
}

/* Breach by the creator's own hand: changing subject mid-term.
   Returns the clawback due and clears the contract, or null when
   no contract was running. */
export function breachSponsorContract(S) {
  const contract = sponsorContractOf(S);
  if (!contract) return null;
  S.creatorChannel.sponsorContract = null;
  return { clawbackLocal: Math.round(Number(contract.rateLocal) * 0.5), contract };
}
