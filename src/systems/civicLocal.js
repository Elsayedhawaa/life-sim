/* Weak33-B — civic and local tax depth: ONE owner.
 *
 * Audit (2026-12-23, base weak32 bf3f03d4, grep-verified):
 * "political party" and "party membership" in 0 files, "jury
 * service"/"juror"/"jury duty" in 0 (every "jury" hit is an
 * injury), "council tax" in 2 mentions (a weak29 audit line and
 * its test), and every "recall" hit is a product recall. The
 * weak25-C politics ladder (council, mayor, regional, national)
 * had no party to join, no selection to win, no donation rules
 * and no recall; nobody was ever summoned to a jury; and the
 * monthly property tax estimate (propertyLandlord, charged by
 * the settlement) had no banding, no discount, no empty-home
 * premium, no appeal and no arrears road.
 *
 * This module owns S.civicLocal and every quote, so the button,
 * the charge and the journal cannot disagree. Local tax does NOT
 * double-charge the existing monthly property tax: the banded
 * bill is reconciled against that exact monthly figure and only
 * the difference moves, as a named top-up or rebate, so existing
 * charge plus top-up equals the banded monthly bill to the unit.
 *
 * Everything priced or ruled here is MODELLED and labelled so on
 * screen: which countries allow parties, juries and recalls and
 * from when, dues, disclosure thresholds, compensation caps,
 * signature thresholds, band factors and discounts. The shapes
 * are real (dues and branch evenings before selection, loss of
 * earnings capped by the court, signatures before a recall vote,
 * a banded bill with a single-person discount and an appeal);
 * no figure is a statute.
 *
 * No farming: a donation buys no favour and no selection chance
 * (said plainly, and tested), branch standing is earned by
 * evenings given, jury compensation never exceeds the loss plus
 * expenses, one recall at a time behind a cooldown, and a local
 * tax appeal can reband a home up as well as down.
 */
import { ensureExtendedState, recordJournal, walletMove, nextId } from '../core/schema.js';
import { clamp, rand, chance } from '../core/rng.js';
import { formatMoney, getCountry, countryNameInSentence } from '../data/countries.js';
import { eraUsdCost, eraSalary } from '../data/economy.js';
import { ensureCivic, officeLevelOf, officeLevelIdOf, vacateOfficeRecord,
  adjustReputation, reputationOf, entryMonthlyLocal, nextElectionYear } from './civicLife.js';
import { propertyChargesForMonth, allLettableHomes, isShopOrOffice } from './propertyLandlord.js';
import { isInJail } from './jail.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
export const civicAbsMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const civicMonthWords = abs => `${MONTHS[((abs - 1) % 12 + 12) % 12]} ${Math.floor((abs - 1) / 12)}`;
const money = (S, n) => formatMoney(round(n), S.country);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pct = x => `${Math.round(x * 100)}%`;

/* ---- Modelled 18-country table (labelled modelled on screen) ----
   party: open | restricted (parties exist under a dominant-party
   shape) | none (parties banned or not modelled as joinable).
   partyFrom: first modelled year joinable parties exist; before
   it the lock names the one-party or no-party shape. duesUsd and
   discloseUsd and donateCapUsd are yearly. jury: jury | lay
   (lay assessors or lay judges beside professional judges) |
   none; juryFrom/juryUntil bound the era; juryCapUsd caps loss
   of earnings per day, juryExpUsd is daily expenses,
   employerShare is the modelled share of lost pay the employer
   still pays. recall: recall | petition (signatures force a
   debate or referendum, never a removal) | none; sigPct is the
   modelled signature threshold as a share of the electorate.
   taxName is the honest local name; singlePct/studentPct/lowPct
   are modelled discounts (best one only, never stacked);
   emptyPct is the empty or second-home premium. */
export const CIVIC_RULES = {
  egy: { party: 'restricted', partyFrom: 1977, duesUsd: 12, discloseUsd: 1000, donateCapUsd: 5000, jury: 'none', juryFrom: null, juryCapUsd: 0, juryExpUsd: 0, employerShare: 0, juryChance: 0, recall: 'petition', recallFrom: 2014, sigPct: 5, popFactor: 3, taxName: 'real-estate tax', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 20 },
  sau: { party: 'none', partyFrom: null, duesUsd: 0, discloseUsd: 0, donateCapUsd: 0, jury: 'none', juryFrom: null, juryCapUsd: 0, juryExpUsd: 0, employerShare: 0, juryChance: 0, recall: 'none', recallFrom: null, sigPct: 0, popFactor: 1, taxName: 'no yearly local property tax modelled', singlePct: 0, studentPct: 0, lowPct: 0, emptyPct: 0, appealFeeUsd: 0 },
  uae: { party: 'none', partyFrom: null, duesUsd: 0, discloseUsd: 0, donateCapUsd: 0, jury: 'none', juryFrom: null, juryCapUsd: 0, juryExpUsd: 0, employerShare: 0, juryChance: 0, recall: 'none', recallFrom: null, sigPct: 0, popFactor: 0.4, taxName: 'no yearly local property tax modelled', singlePct: 0, studentPct: 0, lowPct: 0, emptyPct: 0, appealFeeUsd: 0 },
  gbr: { party: 'open', partyFrom: 1960, duesUsd: 60, discloseUsd: 1500, donateCapUsd: 50000, jury: 'jury', juryFrom: 1960, juryCapUsd: 90, juryExpUsd: 15, employerShare: 0, juryChance: 0.004, recall: 'recall', recallFrom: 2015, sigPct: 10, popFactor: 2, taxName: 'council tax', singlePct: 25, studentPct: 100, lowPct: 50, emptyPct: 100, appealFeeUsd: 0 },
  usa: { party: 'open', partyFrom: 1960, duesUsd: 50, discloseUsd: 200, donateCapUsd: 10000, jury: 'jury', juryFrom: 1960, juryCapUsd: 60, juryExpUsd: 12, employerShare: 0.5, juryChance: 0.005, recall: 'recall', recallFrom: 1960, sigPct: 15, popFactor: 10, taxName: 'property tax', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 50 },
  deu: { party: 'open', partyFrom: 1960, duesUsd: 120, discloseUsd: 10000, donateCapUsd: 50000, jury: 'lay', juryFrom: 1960, juryCapUsd: 80, juryExpUsd: 12, employerShare: 1, juryChance: 0.002, recall: 'petition', recallFrom: 1960, sigPct: 3, popFactor: 3, taxName: 'Grundsteuer', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 40 },
  can: { party: 'open', partyFrom: 1960, duesUsd: 40, discloseUsd: 200, donateCapUsd: 2000, jury: 'jury', juryFrom: 1960, juryCapUsd: 80, juryExpUsd: 15, employerShare: 0.5, juryChance: 0.004, recall: 'recall', recallFrom: 1995, sigPct: 20, popFactor: 1.2, taxName: 'property tax', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 50, appealFeeUsd: 40 },
  aus: { party: 'open', partyFrom: 1960, duesUsd: 60, discloseUsd: 15000, donateCapUsd: 50000, jury: 'jury', juryFrom: 1960, juryCapUsd: 100, juryExpUsd: 15, employerShare: 0.8, juryChance: 0.004, recall: 'petition', recallFrom: 1960, sigPct: 5, popFactor: 0.8, taxName: 'council rates', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 50, appealFeeUsd: 40 },
  nld: { party: 'open', partyFrom: 1960, duesUsd: 80, discloseUsd: 1000, donateCapUsd: 10000, jury: 'none', juryFrom: null, juryCapUsd: 0, juryExpUsd: 0, employerShare: 0, juryChance: 0, recall: 'petition', recallFrom: 2015, sigPct: 3, popFactor: 0.6, taxName: 'onroerendezaakbelasting (OZB)', singlePct: 0, studentPct: 0, lowPct: 50, emptyPct: 0, appealFeeUsd: 0 },
  fra: { party: 'open', partyFrom: 1960, duesUsd: 60, discloseUsd: 150, donateCapUsd: 7500, jury: 'jury', juryFrom: 1960, juryCapUsd: 70, juryExpUsd: 12, employerShare: 0.5, juryChance: 0.001, recall: 'petition', recallFrom: 2003, sigPct: 5, popFactor: 2, taxName: 'taxe foncière', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 50, appealFeeUsd: 0 },
  jpn: { party: 'open', partyFrom: 1960, duesUsd: 80, discloseUsd: 500, donateCapUsd: 20000, jury: 'lay', juryFrom: 2009, juryCapUsd: 90, juryExpUsd: 15, employerShare: 0.5, juryChance: 0.002, recall: 'recall', recallFrom: 1960, sigPct: 15, popFactor: 4, taxName: 'fixed asset tax', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 30 },
  ita: { party: 'open', partyFrom: 1960, duesUsd: 50, discloseUsd: 500, donateCapUsd: 30000, jury: 'lay', juryFrom: 1960, juryCapUsd: 60, juryExpUsd: 12, employerShare: 0.5, juryChance: 0.002, recall: 'petition', recallFrom: 1960, sigPct: 3, popFactor: 2, taxName: 'IMU', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 30 },
  sgp: { party: 'restricted', partyFrom: 1965, duesUsd: 30, discloseUsd: 10000, donateCapUsd: 20000, jury: 'none', juryFrom: null, juryUntil: 1969, juryCapUsd: 0, juryExpUsd: 0, employerShare: 0, juryChance: 0, recall: 'none', recallFrom: null, sigPct: 0, popFactor: 0.3, taxName: 'property tax', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 30 },
  bra: { party: 'open', partyFrom: 1985, duesUsd: 30, discloseUsd: 500, donateCapUsd: 10000, jury: 'jury', juryFrom: 1960, juryCapUsd: 50, juryExpUsd: 10, employerShare: 0.5, juryChance: 0.0015, recall: 'petition', recallFrom: 1988, sigPct: 5, popFactor: 6, taxName: 'IPTU', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 50, appealFeeUsd: 20 },
  ind: { party: 'open', partyFrom: 1960, duesUsd: 10, discloseUsd: 250, donateCapUsd: 5000, jury: 'none', juryFrom: null, juryUntil: 1960, juryCapUsd: 0, juryExpUsd: 0, employerShare: 0, juryChance: 0, recall: 'recall', recallFrom: 2000, sigPct: 25, popFactor: 12, taxName: 'property tax', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 10 },
  che: { party: 'open', partyFrom: 1960, duesUsd: 100, discloseUsd: 15000, donateCapUsd: 50000, jury: 'lay', juryFrom: 1960, juryCapUsd: 90, juryExpUsd: 15, employerShare: 0.8, juryChance: 0.001, recall: 'recall', recallFrom: 1960, sigPct: 10, popFactor: 0.4, taxName: 'cantonal property tax', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 50 },
  swe: { party: 'open', partyFrom: 1960, duesUsd: 60, discloseUsd: 2500, donateCapUsd: 20000, jury: 'lay', juryFrom: 1960, juryCapUsd: 70, juryExpUsd: 12, employerShare: 0.5, juryChance: 0.002, recall: 'petition', recallFrom: 2011, sigPct: 3, popFactor: 0.4, taxName: 'municipal property fee', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 30 },
  tur: { party: 'restricted', partyFrom: 1983, duesUsd: 20, discloseUsd: 1000, donateCapUsd: 10000, jury: 'none', juryFrom: null, juryCapUsd: 0, juryExpUsd: 0, employerShare: 0, juryChance: 0, recall: 'petition', recallFrom: 2012, sigPct: 5, popFactor: 2.5, taxName: 'emlak vergisi', singlePct: 0, studentPct: 0, lowPct: 25, emptyPct: 0, appealFeeUsd: 15 },
};
export const civicRule = (S, countryId = S.country) => CIVIC_RULES[countryId] || CIVIC_RULES.usa;

/* ---- The record, old-save safe ---- */
export function ensureCivicLocal(S) {
  if (!S.civicLocal || typeof S.civicLocal !== 'object' || Array.isArray(S.civicLocal))
    S.civicLocal = { party: null, jury: [], recalls: [], taxHomes: {},
      lastJuryServedAbs: null, lastRecallAbs: null, recallImmuneUntilAbs: null,
      partyCooldownUntilAbs: null, totalDonatedLocal: 0 };
  const c = S.civicLocal;
  if (c.party && (typeof c.party !== 'object' || !c.party.country || !c.party.leaning
      || !Number.isFinite(Number(c.party.sinceAbs)))) c.party = null;
  if (!Array.isArray(c.jury)) c.jury = [];
  c.jury = c.jury.filter(j => j && typeof j === 'object' && j.id && j.status).slice(-20);
  if (!Array.isArray(c.recalls)) c.recalls = [];
  c.recalls = c.recalls.filter(r => r && typeof r === 'object' && r.id && r.status).slice(-20);
  if (!c.taxHomes || typeof c.taxHomes !== 'object' || Array.isArray(c.taxHomes)) c.taxHomes = {};
  for (const [id, t] of Object.entries(c.taxHomes))
    if (!t || typeof t !== 'object' || Array.isArray(t)) delete c.taxHomes[id];
  c.totalDonatedLocal = round(num(c.totalDonatedLocal));
  return c;
}
const adultGate = S => {
  if (S.gameOver || S.player?.alive === false) return 'This life is over.';
  if ((S.player?.age ?? 0) < 18) return 'Jury service, recalls and local tax in your own name open at 18.';
  return '';
};
const isCitizenHere = S =>
  Array.isArray(S?.legal?.citizenships) && S.legal.citizenships.includes(S.country);
const lowIncome = S => {
  const gross = S.career?.employed && S.career?.job ? num(S.career.job.monthlyGross) : 0;
  return gross < entryMonthlyLocal(S) * 0.6;
};
const isStudent = S => !!(S.education && S.education.university);

/* ================= Political party membership =================
   Dues, branch evenings and standing come before selection;
   selection feeds the existing ladder (civicLife reads the
   selection record and halves the campaign cost, the party
   carrying the rest). A donation is published above the modelled
   disclosure threshold and buys no policy favour and no
   selection chance, in plain words on every quote. */
export const PARTY_LEANINGS = {
  left: 'a party of the left', centre: 'a party of the centre', right: 'a party of the right',
};
export const PARTY_SELECTION_MONTHS = 12;  /* modelled membership before selection */
export const PARTY_SELECTION_STANDING = 6; /* modelled branch evenings of standing */
export function partyLock(S) {
  const rule = civicRule(S);
  if (S.gameOver || S.player?.alive === false) return 'This life is over.';
  if (rule.party === 'none')
    return `${countryNameInSentence(S.country)} has no political party a resident can join (modelled): parties are banned or not part of how the place is run, so there is no membership, no dues and no selection to win. Nothing is charged.`;
  if (S.year < rule.partyFrom)
    return `Joinable parties do not exist here yet in ${S.year} (modelled from ${rule.partyFrom}): this is the one-party or closed-party era, and membership is the state's to give, not yours to buy. Nothing is charged.`;
  if ((S.player?.age ?? 0) < 16) return 'Party membership opens at 16 (modelled).';
  if (isInJail(S)) return 'Not available while you are inside (modelled).';
  return '';
}
export function partyDuesLocal(S) {
  const rule = civicRule(S);
  const full = round(eraUsdCost(rule.duesUsd, S.country, S.year));
  return (isStudent(S) || lowIncome(S)) ? Math.ceil(full / 2) : full;
}
export function joinPartyQuote(S, leaning = 'centre') {
  const c = ensureCivicLocal(S);
  const rule = civicRule(S);
  const dues = partyDuesLocal(S);
  const q = { ok: false, leaning, chargeLocal: dues, duesLocal: dues, lock: '' };
  if (!PARTY_LEANINGS[leaning]) q.lock = 'Choose a party leaning first.';
  else if (partyLock(S)) q.lock = partyLock(S);
  else if (c.party) q.lock = `You already belong to ${PARTY_LEANINGS[c.party.leaning] || 'a party'} here. Leave it before joining another; two memberships at once is how expulsions start (modelled).`;
  else if (c.partyCooldownUntilAbs != null && civicAbsMonth(S) < c.partyCooldownUntilAbs)
    q.lock = `You were expelled from a party here and cannot rejoin until ${civicMonthWords(c.partyCooldownUntilAbs)} (modelled cooling-off). Nothing is charged.`;
  else if (num(S.money?.cash) < dues)
    q.lock = `Yearly dues are ${money(S, dues)} (modelled) and need that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Nothing is charged.`;
  else q.line = `Join ${PARTY_LEANINGS[leaning]} in ${countryNameInSentence(S.country)}${rule.party === 'restricted' ? ', where parties exist under a dominant-party shape (modelled)' : ''}. Dues are exactly ${money(S, dues)} a year${(isStudent(S) || lowIncome(S)) ? ', the modelled reduced rate for a student or a low income' : ''}, charged now and each anniversary. Branch evenings cost time, about 2 evenings a month, and build the standing selection asks for: ${PARTY_SELECTION_MONTHS} months of membership and ${PARTY_SELECTION_STANDING} points of branch standing before the local party will consider you for the council seat (modelled). Membership alone wins nothing and buys no favour.`;
  q.ok = !q.lock;
  return q;
}
export function joinParty(S, leaning = 'centre') {
  ensureExtendedState(S);
  const q = joinPartyQuote(S, leaning);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureCivicLocal(S);
  walletMove(S, -q.chargeLocal, `Party dues, ${PARTY_LEANINGS[leaning]}`, 'life');
  c.party = { country: S.country, leaning, sinceAbs: civicAbsMonth(S),
    duesLocal: q.duesLocal, standing: 0, lastBranchAbs: null,
    donatedYear: S.year, donatedYearLocal: 0, duesGraceUntilAbs: null };
  const msg = `You joined ${PARTY_LEANINGS[leaning]} in ${countryNameInSentence(S.country)} and paid exactly ${money(S, q.chargeLocal)} in yearly dues (modelled). Branch evenings build standing; selection for the council seat opens after ${PARTY_SELECTION_MONTHS} months and ${PARTY_SELECTION_STANDING} points of standing.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function branchActivityQuote(S) {
  const c = ensureCivicLocal(S);
  const q = { ok: false, chargeLocal: 0, lock: '' };
  if (!c.party) q.lock = 'You belong to no party here, so there is no branch evening to give. Join one first.';
  else if (c.party.country !== S.country) q.lock = `Your party membership is in ${countryNameInSentence(c.party.country)}, not here. The branch evenings there are not yours to give from abroad (modelled).`;
  else if (c.party.lastBranchAbs === civicAbsMonth(S)) q.lock = 'You already gave this month\u2019s branch evenings. Standing is built a month at a time, not farmed in a week (modelled).';
  else if (isInJail(S)) q.lock = 'Not available while you are inside (modelled).';
  else q.line = `Give about 2 evenings this month to the local branch of ${PARTY_LEANINGS[c.party.leaning]}: leaflets, a meeting, doorsteps. It costs no money; it costs time and a little tiredness, and it adds 1 point of branch standing (now ${c.party.standing}, selection asks ${PARTY_SELECTION_STANDING}, modelled).`;
  q.ok = !q.lock;
  return q;
}
export function branchActivity(S) {
  ensureExtendedState(S);
  const q = branchActivityQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureCivicLocal(S);
  c.party.lastBranchAbs = civicAbsMonth(S);
  c.party.standing = Math.min(30, c.party.standing + 1);
  if (S.player?.vitals) {
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2, 0, 100);
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 1, 0, 100);
  }
  if (S.career?.employed && S.career?.job)
    S.career.job.performance = clamp((Number(S.career.job.performance) ?? 70) - 1, 0, 100);
  const msg = `Branch evenings given to ${PARTY_LEANINGS[c.party.leaning]}: leaflets and doorsteps done, standing now ${c.party.standing} of the ${PARTY_SELECTION_STANDING} selection asks for (modelled). The evenings cost time and tiredness, not money.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function selectionQuote(S) {
  const c = ensureCivicLocal(S);
  const q = { ok: false, chargeLocal: 0, lock: '' };
  if (!c.party) q.lock = 'Selection is for party members. Join a party, give branch evenings, and the local party may put your name forward (modelled).';
  else if (c.party.country !== S.country) q.lock = `Your membership is in ${countryNameInSentence(c.party.country)}. Selection there is not open from abroad (modelled).`;
  else if (!isCitizenHere(S)) q.lock = `Standing for the council in ${countryNameInSentence(S.country)} is for its citizens, so the party cannot select you here. Membership and branch work stay open (modelled).`;
  else {
    const months = civicAbsMonth(S) - c.party.sinceAbs;
    const electionYear = nextElectionYear(S.country, S.year);
    q.monthsMember = months; q.electionYear = electionYear;
    q.winChance = Math.round(clamp(0.30 + c.party.standing * 0.02
      + ((Number(S.skills?.charisma) || 45) - 45) * 0.004, 0.05, 0.80) * 100) / 100;
    if (electionYear == null) q.lock = `${countryNameInSentence(S.country)} holds no election a party can select a candidate for (modelled).`;
    else if (months < PARTY_SELECTION_MONTHS)
      q.lock = `Selection asks ${PARTY_SELECTION_MONTHS} months of membership first (modelled). You have ${plural(months, 'month')}. Branch evenings meanwhile still build standing.`;
    else if (c.party.standing < PARTY_SELECTION_STANDING)
      q.lock = `Selection asks ${PARTY_SELECTION_STANDING} points of branch standing (modelled). You have ${c.party.standing}. Give branch evenings; money does not substitute.`;
    else if (ensureCivic(S).selection?.country === S.country
        && ensureCivic(S).selection?.year === electionYear)
      q.lock = `The local party already selected you for the ${electionYear} council election. Standing for the seat is on the campaign card, at half the usual cost with the party carrying the rest (modelled).`;
    else q.line = `Ask the local party to select you as its council candidate for the ${electionYear} election. It costs nothing. On ${plural(months, 'month')} of membership and ${c.party.standing} points of branch standing, about ${pct(q.winChance)} of members like you are selected here (modelled). Selected, the party carries half the campaign cost and your name goes to voters with the party behind it; not selected, you stay a member and can ask again next election. Donations never enter this decision.`;
  }
  q.ok = !q.lock;
  return q;
}
export function seekSelection(S) {
  ensureExtendedState(S);
  const q = selectionQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (chance(S, q.winChance)) {
    ensureCivic(S).selection = { country: S.country, level: 'council', year: q.electionYear };
    const msg = `The local party selected you as its council candidate for the ${q.electionYear} election (modelled). Standing for the seat now costs half the usual campaign figure, with the party carrying the rest, and voters see the party behind your name.`;
    recordJournal(S, msg, 'milestone');
    return { ok: true, msg };
  }
  const msg = `The local party chose someone else for the ${q.electionYear} council election (modelled). Your membership and standing stay; the next selection is the next election.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export const DONATION_TIERS = { small: 0.25, large: 2 }; /* entry months, modelled */
export function donateQuote(S, tier = 'small') {
  const c = ensureCivicLocal(S);
  const rule = civicRule(S);
  const share = DONATION_TIERS[tier];
  const amount = share ? Math.max(1, round(entryMonthlyLocal(S) * share)) : 0;
  const threshold = round(eraUsdCost(rule.discloseUsd, S.country, S.year));
  const cap = round(eraUsdCost(rule.donateCapUsd, S.country, S.year));
  const givenThisYear = c.party && c.party.donatedYear === S.year ? num(c.party.donatedYearLocal) : 0;
  const q = { ok: false, tier, chargeLocal: amount, amountLocal: amount,
    thresholdLocal: threshold, capLocal: cap, disclosed: amount > threshold, lock: '' };
  if (!share) q.lock = 'Choose a donation size first.';
  else if (partyLock(S)) q.lock = partyLock(S);
  else if (!c.party) q.lock = 'Donations here go through a party you belong to. Join one first; a stranger\u2019s envelope is not a donation road (modelled).';
  else if (givenThisYear + amount > cap)
    q.lock = `The modelled donation cap here is ${money(S, cap)} a year and you have already given ${money(S, givenThisYear)} this year. This donation would pass the cap, so it is refused and nothing is charged.`;
  else if (num(S.money?.cash) < amount)
    q.lock = `That donation is ${money(S, amount)} (modelled) and needs that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Nothing is charged.`;
  else q.line = `Donate exactly ${money(S, amount)} to ${PARTY_LEANINGS[c.party.leaning]}. Donations above ${money(S, threshold)} are published with your name here (modelled disclosure threshold); this one ${q.disclosed ? 'passes that threshold, so your name is published as a donor' : 'stays under that threshold, so it is not published'}. The modelled cap is ${money(S, cap)} a year and you have given ${money(S, givenThisYear)} this year. A donation buys no policy favour, no contract and no selection chance; it is money for leaflets and halls, and that is all it is.`;
  q.ok = !q.lock;
  return q;
}
export function donateToParty(S, tier = 'small') {
  ensureExtendedState(S);
  const q = donateQuote(S, tier);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureCivicLocal(S);
  walletMove(S, -q.chargeLocal, `Party donation, ${PARTY_LEANINGS[c.party.leaning]}`, 'life');
  if (c.party.donatedYear !== S.year) { c.party.donatedYear = S.year; c.party.donatedYearLocal = 0; }
  c.party.donatedYearLocal += q.amountLocal;
  c.totalDonatedLocal += q.amountLocal;
  const msg = `You donated exactly ${money(S, q.amountLocal)} to ${PARTY_LEANINGS[c.party.leaning]} (modelled). ${q.disclosed ? `It passes the ${money(S, q.thresholdLocal)} disclosure threshold, so your name is published as a donor.` : `It stays under the ${money(S, q.thresholdLocal)} disclosure threshold, so it is not published.`} It buys no policy favour and no selection chance.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function leaveParty(S) {
  ensureExtendedState(S);
  const c = ensureCivicLocal(S);
  if (!c.party) return { ok: false, msg: 'You belong to no party here, so there is nothing to leave.' };
  const leaning = c.party.leaning;
  c.party = null;
  if (ensureCivic(S).selection?.country === S.country) ensureCivic(S).selection = null;
  const msg = `You left ${PARTY_LEANINGS[leaning]}. Dues already paid stay paid, standing goes with the membership, and any selection the party gave you goes too (modelled).`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}

/* ================= Jury service =================
   A summons where a jury or lay bench exists, an honest sentence
   where it does not. The figures are locked on the summons when
   it arrives: days, daily loss, the employer's modelled share,
   the court's capped loss-of-earnings payment and expenses, so
   the settlement pays exactly the quote. Deferral once, excusal
   on named grounds, a fine for simply not turning up, and a
   repeat-service cooldown. A self-employed loss is bounded at
   twice the daily cap, never a whole business. */
export const JURY_COOLDOWN_MONTHS = 24; /* modelled repeat-service rest */
export const JURY_EXCUSAL_GROUNDS = {
  health: { label: 'your health makes sitting impossible', chance: 0.80 },
  caring: { label: 'you are the only carer for someone who cannot be left', chance: 0.60 },
  essential: { label: 'your work is essential and cannot be covered', chance: 0.35 },
};
export function juryLock(S) {
  const rule = civicRule(S);
  if (rule.jury === 'none' || rule.juryFrom == null)
    return rule.juryUntil
      ? `${countryNameInSentence(S.country)} has no jury service to be summoned to in ${S.year} (modelled: juries ended here around ${rule.juryUntil} and professional judges decide). Nobody will summon you, and no compensation road exists because no service is asked.`
      : `${countryNameInSentence(S.country)} has no jury service to be summoned to (modelled): professional judges decide cases here, so nobody will summon you and no compensation road exists because no service is asked.`;
  if (S.year < rule.juryFrom)
    return `Lay service does not exist here yet in ${S.year} (modelled from ${rule.juryFrom}): professional judges decide alone, so nobody will summon you yet.`;
  return '';
}
export function juryEligible(S) {
  const c = ensureCivicLocal(S);
  if (juryLock(S) || adultGate(S) || isInJail(S)) return false;
  if ((S.player?.age ?? 0) > 70 || !isCitizenHere(S)) return false;
  if (c.jury.some(j => ['summoned', 'deferred'].includes(j.status))) return false;
  if (c.lastJuryServedAbs != null
      && civicAbsMonth(S) - c.lastJuryServedAbs < JURY_COOLDOWN_MONTHS) return false;
  return true;
}
export function recordJurySummons(S, opts = {}) {
  const c = ensureCivicLocal(S);
  if (!juryEligible(S)) return null;
  const rule = civicRule(S);
  const days = clamp(round(opts.days) || 2 + Math.floor(rand(S) * 9), 1, 15);
  const capPerDay = round(eraUsdCost(rule.juryCapUsd, S.country, S.year));
  const employed = !!(S.career?.employed && S.career?.job);
  const selfEmployed = !employed
    && (S.career?.businesses || []).some(b => b && !b.dead);
  const dailyLoss = employed
    ? round(num(S.career.job.monthlyGross) / 22)
    : selfEmployed ? Math.min(round(entryMonthlyLocal(S) / 22), capPerDay * 2) : 0;
  const unpaidLoss = round(dailyLoss * days * (1 - rule.employerShare));
  const compensation = Math.min(unpaidLoss, capPerDay * days);
  const expenses = round(eraUsdCost(rule.juryExpUsd, S.country, S.year)) * days;
  const j = {
    id: nextId(S, 'jury'), country: S.country, kind: rule.jury,
    status: 'summoned', summonedAbs: civicAbsMonth(S),
    dueAbs: civicAbsMonth(S) + 1, days, dailyLossLocal: dailyLoss,
    employerShare: rule.employerShare, selfEmployed,
    unpaidLossLocal: unpaidLoss, compensationLocal: compensation,
    expensesLocal: expenses, capPerDayLocal: capPerDay,
    fineLocal: Math.max(round(eraUsdCost(100, S.country, S.year)), compensation + expenses),
    deferrals: 0, excusalTried: [], settledLocal: 0,
  };
  c.jury.push(j);
  recordJournal(S, `A ${rule.jury === 'lay' ? 'lay bench' : 'jury'} summons arrived: report in ${civicMonthWords(j.dueAbs)} for about ${plural(days, 'day')} of service (modelled). The court pays capped loss of earnings plus expenses, priced exactly on the card; deferral once and excusal on named grounds are open before the date, and simply not turning up is fined.`, 'life');
  return j;
}
const juryById = (S, id) => ensureCivicLocal(S).jury.find(j => j.id === id) || null;
export function juryServeQuote(S, juryId) {
  const j = juryById(S, juryId);
  const q = { ok: false, jury: j, chargeLocal: 0, lock: '' };
  if (!j) q.lock = 'That summons is no longer on record.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (!['summoned', 'deferred'].includes(j.status)) q.lock = 'That summons is already settled. One summons, one service.';
  else if (civicAbsMonth(S) < j.dueAbs)
    q.lock = `Service starts in ${civicMonthWords(j.dueAbs)} (modelled). Defer or ask for excusal before then if you must; the figures below are locked either way.`;
  else {
    q.netLocal = j.compensationLocal + j.expensesLocal - j.unpaidLossLocal;
    q.line = `Serve ${plural(j.days, 'day')} on the ${j.kind === 'lay' ? 'lay bench' : 'jury'}. ${j.dailyLossLocal > 0
      ? `Your lost pay is ${money(S, j.dailyLossLocal)} a day${j.selfEmployed ? ', a bounded figure for a closed business, never the whole business (modelled)' : ''}; your employer still pays ${pct(j.employerShare)} of it (modelled), so unpaid leave costs exactly ${money(S, j.unpaidLossLocal)}.`
      : 'You lose no pay by serving.'} The court pays exactly ${money(S, j.compensationLocal)} in capped loss of earnings (cap ${money(S, j.capPerDayLocal)} a day, modelled) plus exactly ${money(S, j.expensesLocal)} in expenses. Net, service ${q.netLocal >= 0 ? `leaves you ${money(S, q.netLocal)} ahead` : `costs you ${money(S, -q.netLocal)}`} — compensation never exceeds the loss plus expenses.`;
  }
  q.ok = !q.lock;
  return q;
}
export function serveJury(S, juryId) {
  ensureExtendedState(S);
  const q = juryServeQuote(S, juryId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const j = q.jury;
  if (j.unpaidLossLocal > 0) walletMove(S, -j.unpaidLossLocal, `Unpaid leave, ${j.kind === 'lay' ? 'lay bench' : 'jury'} service`, 'life');
  if (j.compensationLocal > 0) walletMove(S, j.compensationLocal, `Loss-of-earnings payment, ${j.kind === 'lay' ? 'lay bench' : 'jury'} service`, 'life');
  if (j.expensesLocal > 0) walletMove(S, j.expensesLocal, `Expenses, ${j.kind === 'lay' ? 'lay bench' : 'jury'} service`, 'life');
  j.status = 'served'; j.settledLocal = q.netLocal;
  ensureCivicLocal(S).lastJuryServedAbs = civicAbsMonth(S);
  adjustReputation(S, 1);
  const msg = `You served ${plural(j.days, 'day')} on the ${j.kind === 'lay' ? 'lay bench' : 'jury'} (modelled). Unpaid leave cost ${money(S, j.unpaidLossLocal)}, the court paid ${money(S, j.compensationLocal)} in capped loss of earnings and ${money(S, j.expensesLocal)} in expenses, so the net was ${q.netLocal >= 0 ? `${money(S, q.netLocal)} ahead` : `${money(S, -q.netLocal)} down`}. Repeat service rests for ${JURY_COOLDOWN_MONTHS} months.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function deferJury(S, juryId) {
  ensureExtendedState(S);
  const j = juryById(S, juryId);
  if (!j) return { ok: false, msg: 'That summons is no longer on record.' };
  if (!['summoned', 'deferred'].includes(j.status)) return { ok: false, msg: 'That summons is already settled. One summons, one service.' };
  if (j.deferrals >= 1)
    return { ok: false, msg: 'This summons was already deferred once. A second deferral is refused (modelled): serve on the date, or ask for excusal on a named ground. Nothing is charged.' };
  j.deferrals += 1; j.status = 'deferred'; j.dueAbs += 6;
  const msg = `Service deferred once, free, to ${civicMonthWords(j.dueAbs)} (modelled). The locked figures travel with the summons: ${plural(j.days, 'day')}, unpaid leave ${money(S, j.unpaidLossLocal)}, court payment ${money(S, j.compensationLocal)} plus ${money(S, j.expensesLocal)} expenses. A second deferral will be refused.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function juryExcusalQuote(S, juryId, ground = 'health') {
  const j = juryById(S, juryId);
  const spec = JURY_EXCUSAL_GROUNDS[ground];
  const q = { ok: false, jury: j, ground, chargeLocal: 0, lock: '' };
  if (!j) q.lock = 'That summons is no longer on record.';
  else if (!spec) q.lock = 'Choose an excusal ground first.';
  else if (!['summoned', 'deferred'].includes(j.status)) q.lock = 'That summons is already settled. One summons, one service.';
  else if (j.excusalTried.includes(ground))
    q.lock = `Excusal because ${spec.label} was already refused on this summons (modelled). The same ground is not heard twice; serve, defer if you still can, or try a different true ground. Nothing is charged.`;
  else {
    q.winChance = spec.chance;
    q.line = `Ask to be excused because ${spec.label}. It costs nothing. About ${pct(spec.chance)} of requests on this ground are granted here (modelled); granted, the summons ends with no service and no payment, and refused, the date stands and the same ground is not heard again.`;
  }
  q.ok = !q.lock;
  return q;
}
export function requestJuryExcusal(S, juryId, ground = 'health') {
  ensureExtendedState(S);
  const q = juryExcusalQuote(S, juryId, ground);
  if (!q.ok) return { ok: false, msg: q.lock };
  const j = q.jury;
  j.excusalTried.push(ground);
  if (chance(S, q.winChance)) {
    j.status = 'excused';
    const msg = `Excused from ${j.kind === 'lay' ? 'lay bench' : 'jury'} service because ${JURY_EXCUSAL_GROUNDS[ground].label} (modelled). No service, no payment and no fine; a fresh summons can still arrive in a later year.`;
    recordJournal(S, msg, 'life');
    return { ok: true, msg };
  }
  const msg = `Excusal refused: ${JURY_EXCUSAL_GROUNDS[ground].label} was not accepted on this summons (modelled). Service stands for ${civicMonthWords(j.dueAbs)}; the same ground will not be heard again.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}

/* ================= Recall and petition =================
   Signatures first, priced exactly, then a bounded outcome
   behind a cooldown. Where only a petition exists, signatures
   force a debate and remove nobody, and the card says so. Where
   neither exists, the lock says so. Holding office makes the
   player a target: a recall can be aimed at the seat, with a
   priced defence, and losing vacates the office. */
export const RECALL_COOLDOWN_MONTHS = 24; /* modelled rest between attempts */
const ELECTORATE = { council: 20000, mayor: 100000, regional: 500000, national: 2000000 };
const RECALL_TARGET = { council: 'the sitting local councillor', mayor: 'the sitting mayor',
  regional: 'the sitting regional representative', national: 'the sitting national representative' };
export function recallLock(S) {
  const rule = civicRule(S);
  if (rule.recall === 'none')
    return `${countryNameInSentence(S.country)} has no recall and no binding petition road modelled: an official here serves the term out, and signatures remove nobody. Nothing is charged.`;
  if (S.year < rule.recallFrom)
    return `The ${rule.recall} road does not exist here yet in ${S.year} (modelled from ${rule.recallFrom}). Nothing is charged.`;
  return '';
}
export function recallQuote(S, levelId = 'council') {
  const c = ensureCivicLocal(S);
  const rule = civicRule(S);
  const spec = officeLevelOf(levelId);
  const electorate = round((ELECTORATE[spec.id] || ELECTORATE.council) * rule.popFactor);
  const signatures = Math.max(50, Math.round(electorate * rule.sigPct / 100 / 10) * 10);
  const filing = round(eraUsdCost(250, S.country, S.year));
  const organising = round(signatures * eraUsdCost(0.05, S.country, S.year));
  const cost = Math.min(filing + organising, Math.max(filing, round(entryMonthlyLocal(S) * 24)));
  const standing = c.party && c.party.country === S.country ? c.party.standing : 0;
  const winChance = Math.round(clamp((rule.recall === 'petition' ? 0.45 : 0.32)
    + (reputationOf(S) - 55) * 0.004 + Math.min(0.12, standing * 0.01)
    + ((Number(S.skills?.charisma) || 45) - 45) * 0.002, 0.05, 0.75) * 100) / 100;
  const q = { ok: false, level: spec.id, kind: rule.recall, signatures,
    electorate, filingLocal: filing, organisingLocal: cost - filing,
    chargeLocal: cost, winChance, lock: '' };
  if (adultGate(S)) q.lock = adultGate(S);
  else if (recallLock(S)) q.lock = recallLock(S);
  else if (isInJail(S)) q.lock = 'Not available while you are inside (modelled).';
  else if (ensureCivic(S).office && ensureCivic(S).office.country === S.country
      && officeLevelIdOf(ensureCivic(S).office) === spec.id)
    q.lock = `You hold ${spec.seat} here yourself. A ${rule.recall} against your own seat is not a road; resigning is. Nothing is charged.`;
  else if (c.recalls.some(r => r.status === 'gathering'))
    q.lock = 'A signature drive is already running. One at a time (modelled); nothing is charged.';
  else if (c.lastRecallAbs != null && civicAbsMonth(S) - c.lastRecallAbs < RECALL_COOLDOWN_MONTHS)
    q.lock = `The last ${rule.recall} drive ended recently and the road rests until ${civicMonthWords(c.lastRecallAbs + RECALL_COOLDOWN_MONTHS)} (modelled cooldown). Nothing is charged.`;
  else if (num(S.money?.cash) < cost)
    q.lock = `The drive costs ${money(S, cost)} (modelled) and needs that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Nothing is charged.`;
  else q.line = rule.recall === 'recall'
    ? `Start a recall against ${RECALL_TARGET[spec.id]} here. The modelled threshold is ${signatures.toLocaleString('en-US')} signatures, ${rule.sigPct}% of a modelled electorate of ${electorate.toLocaleString('en-US')}. The drive costs exactly ${money(S, cost)} — ${money(S, q.filingLocal)} filing plus ${money(S, q.organisingLocal)} organising — charged now, and gathering takes about 3 months. About ${pct(winChance)} of drives like this reach the threshold and win the recall vote here (modelled); success removes ${RECALL_TARGET[spec.id].replace('the sitting ','the ')} and forces a fresh election, failure removes nobody and the cost stays paid. The road then rests ${RECALL_COOLDOWN_MONTHS} months either way.`
    : `Start a petition on a local grievance here. The modelled threshold is ${signatures.toLocaleString('en-US')} signatures, ${rule.sigPct}% of a modelled electorate of ${electorate.toLocaleString('en-US')}. The drive costs exactly ${money(S, cost)} — ${money(S, q.filingLocal)} filing plus ${money(S, q.organisingLocal)} organising — charged now, and gathering takes about 3 months. About ${pct(winChance)} of petitions like this reach the threshold here (modelled); success forces a public debate and removes nobody, because a petition is not a recall, and failure changes nothing with the cost staying paid. The road then rests ${RECALL_COOLDOWN_MONTHS} months either way.`;
  q.ok = !q.lock;
  return q;
}
export function startRecall(S, levelId = 'council') {
  ensureExtendedState(S);
  const q = recallQuote(S, levelId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureCivicLocal(S);
  walletMove(S, -q.chargeLocal, `${q.kind === 'recall' ? 'Recall' : 'Petition'} drive, ${officeLevelOf(q.level).label}`, 'life');
  const r = { id: nextId(S, 'recall'), kind: q.kind, target: 'official',
    level: q.level, country: S.country, status: 'gathering',
    signatures: q.signatures, costLocal: q.chargeLocal,
    winChance: q.winChance, resolveAbs: civicAbsMonth(S) + 3 };
  c.recalls.push(r);
  const msg = `${q.kind === 'recall' ? 'Recall' : 'Petition'} drive started against ${RECALL_TARGET[q.level]} here: exactly ${money(S, q.chargeLocal)} paid for filing and organising, ${q.signatures.toLocaleString('en-US')} signatures to gather by about ${civicMonthWords(r.resolveAbs)} (modelled).`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg, recall: r };
}
export function recordRecallAgainstPlayer(S) {
  const c = ensureCivicLocal(S);
  const office = ensureCivic(S).office;
  if (!office || office.country !== S.country || recallLock(S)) return null;
  if (c.recalls.some(r => r.target === 'player' && r.status === 'gathering')) return null;
  if (c.recallImmuneUntilAbs != null && civicAbsMonth(S) < c.recallImmuneUntilAbs) return null;
  const spec = officeLevelOf(officeLevelIdOf(office));
  const defence = Math.max(round(eraUsdCost(250, S.country, S.year)),
    round(entryMonthlyLocal(S) * (spec.id === 'council' ? 1 : 4)));
  const r = { id: nextId(S, 'recall'), kind: civicRule(S).recall, target: 'player',
    level: spec.id, country: S.country, status: 'gathering',
    signatures: 0, costLocal: 0, defenceLocal: defence,
    resolveAbs: civicAbsMonth(S) + 2 };
  c.recalls.push(r);
  recordJournal(S, `A ${r.kind} drive has been aimed at your seat: opponents are gathering signatures against ${spec.seat} you hold (modelled). Defending the seat is priced on the card; ignoring it lets the drive run against you, and resigning ends it by ending the term.`, 'life');
  return r;
}
export function recallDefenceQuote(S, recallId) {
  const c = ensureCivicLocal(S);
  const r = c.recalls.find(x => x.id === recallId) || null;
  const standing = c.party && c.party.country === S.country ? c.party.standing : 0;
  const q = { ok: false, recall: r, chargeLocal: r ? round(num(r.defenceLocal)) : 0, lock: '' };
  if (!r || r.target !== 'player') q.lock = 'That drive is no longer on record.';
  else if (r.status !== 'gathering') q.lock = 'That drive is already settled.';
  else if (!ensureCivic(S).office) q.lock = 'You no longer hold the seat, so there is nothing to defend.';
  else if (num(S.money?.cash) < q.chargeLocal)
    q.lock = `Defending the seat costs ${money(S, q.chargeLocal)} (modelled) and needs that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Ignoring the drive is free and worse.`;
  else {
    q.surviveChance = Math.round(clamp(0.45 + (reputationOf(S) - 55) * 0.005
      + Math.min(0.15, standing * 0.015), 0.10, 0.85) * 100) / 100;
    q.line = `Defend ${officeLevelOf(r.level).seat} against the ${r.kind} drive. The defence campaign costs exactly ${money(S, q.chargeLocal)}, charged now (modelled). About ${pct(q.surviveChance)} of office holders with your standing survive a drive like this here (modelled); surviving rests the road against you for ${RECALL_COOLDOWN_MONTHS} months, and losing vacates the seat at once with the cost staying paid. Ignoring the drive costs nothing and survives less often.`;
  }
  q.ok = !q.lock;
  return q;
}
function settleRecallAgainstPlayer(S, r, surviveChance, defended) {
  const c = ensureCivicLocal(S);
  const spec = officeLevelOf(r.level);
  if (chance(S, surviveChance)) {
    r.status = 'survived';
    c.recallImmuneUntilAbs = civicAbsMonth(S) + RECALL_COOLDOWN_MONTHS;
    const msg = `The ${r.kind} drive against ${spec.seat} you hold fell short${defended ? ` after a defence costing exactly ${money(S, r.defenceLocal)}` : ''} (modelled). The seat is yours and the road against you rests for ${RECALL_COOLDOWN_MONTHS} months.`;
    recordJournal(S, msg, 'life');
    return { ok: true, msg };
  }
  r.status = 'removed';
  vacateOfficeRecord(S);
  adjustReputation(S, -6);
  const msg = `The ${r.kind} drive against you reached its threshold and the vote removed you from ${spec.seat} (modelled). The seat is vacant, the term is over early, and standing again waits for the next election.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function defendRecall(S, recallId) {
  ensureExtendedState(S);
  const q = recallDefenceQuote(S, recallId);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -q.chargeLocal, `Defence campaign, ${officeLevelOf(q.recall.level).label} recall`, 'life');
  return settleRecallAgainstPlayer(S, q.recall, q.surviveChance, true);
}

/* ================= Council / local property tax =================
   The settlement already charges a monthly property tax estimate
   on every owned home (propertyLandlord). This road bands that
   bill by home value, applies a claimed discount or an empty or
   second-home premium, and moves only the difference as a named
   top-up or rebate, so the home is never charged twice and the
   lines sum exactly: base estimate, plus the band difference,
   less any discount, plus any premium, equals the yearly bill;
   the monthly estimate already charged plus the top-up equals
   the banded monthly bill. Bands run A to H on modelled factors
   against entry-wage multiples of value. An appeal can reband
   down with an exact refund of the months already charged this
   year, or reband up. Arrears on the top-up are bounded: a
   capped late fee, one court-order fee, one credit hit, and
   collection when cash returns. Shops and offices pay business
   charges elsewhere and are not banded here. */
export const LOCAL_TAX_BANDS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const LOCAL_TAX_BAND_FACTORS = [6 / 9, 7 / 9, 8 / 9, 1, 11 / 9, 13 / 9, 15 / 9, 2];
const BAND_THRESHOLDS = [2.5, 4, 5.5, 7.5, 10, 13, 17]; /* entry-wage multiples, modelled */
export function localTaxBandIndex(S, home) {
  const cid = home.country || S.country;
  const entryAnnual = eraSalary(getCountry(cid).annualSalaryTiers2026.entry, cid, S.year);
  const valueNative = num(home.nativeValue) > 0 ? num(home.nativeValue)
    : num(home.valueInPlayerMoney);
  if (entryAnnual <= 0 || valueNative <= 0) return 3;
  const multiple = valueNative / entryAnnual;
  let idx = 0;
  while (idx < BAND_THRESHOLDS.length && multiple >= BAND_THRESHOLDS[idx]) idx++;
  return idx;
}
const taxHomeRecord = (S, homeId) => {
  const c = ensureCivicLocal(S);
  if (!c.taxHomes[homeId]) c.taxHomes[homeId] = {
    lastTopUpIdx: null, assessedYear: null, monthsChargedYear: 0,
    assessedJournalSaid: 0,
    bandOverride: null, bandOverrideUntilAbs: null,
    discountClaimYear: null, discountKind: null,
    arrearsLocal: 0, arrearsSinceAbs: null, arrearsCourtCharged: false,
    appealCooldownUntilAbs: null,
  };
  return c.taxHomes[homeId];
};
export function localTaxHomes(S) {
  return allLettableHomes(S).filter(h => h && !h.ruralCabin && !isShopOrOffice(h));
}
const isMainHome = (S, home) => !!home.ownerOccupied
  || home.id === S.housing?.currentHomeId || home.id === S.housing?.currentHomeUnitId;
export function localTaxDiscountEligible(S, home) {
  const rule = civicRule(S, home.country || S.country);
  if (!isMainHome(S, home)) return null;
  const options = [];
  if (isStudent(S) && rule.studentPct > 0) options.push({ kind: 'student', pct: rule.studentPct });
  if (!(S.relations?.spouseIds || []).length && rule.singlePct > 0)
    options.push({ kind: 'single-person', pct: rule.singlePct });
  if (lowIncome(S) && rule.lowPct > 0) options.push({ kind: 'low-income', pct: rule.lowPct });
  return options.sort((a, b) => b.pct - a.pct)[0] || null;
}
export function localTaxQuote(S, home, opts = {}) {
  const rule = civicRule(S, home.country || S.country);
  const existingMonthly = propertyChargesForMonth(S, home).taxLocal;
  const rec = taxHomeRecord(S, home.id);
  const naturalBand = localTaxBandIndex(S, home);
  const overrideActive = rec.bandOverride != null
    && rec.bandOverrideUntilAbs != null && civicAbsMonth(S) < rec.bandOverrideUntilAbs;
  const band = opts.band != null ? clamp(round(opts.band), 0, 7)
    : overrideActive ? clamp(round(rec.bandOverride), 0, 7) : naturalBand;
  const baseAnnual = existingMonthly * 12;
  const bandedAnnual = round(baseAnnual * LOCAL_TAX_BAND_FACTORS[band]);
  const claimed = rec.discountClaimYear === S.year ? rec.discountKind : null;
  const eligible = localTaxDiscountEligible(S, home);
  const discountPct = claimed && eligible && claimed === eligible.kind ? eligible.pct : 0;
  const discountAnnual = round(bandedAnnual * discountPct / 100);
  const emptyOrSecond = !isMainHome(S, home) && !home.rentedOut;
  const premiumPct = emptyOrSecond ? rule.emptyPct : 0;
  const premiumAnnual = round(bandedAnnual * premiumPct / 100);
  const totalAnnual = bandedAnnual - discountAnnual + premiumAnnual;
  const monthly = round(totalAnnual / 12);
  const q = {
    home, rule, taxName: rule.taxName, band, bandLetter: LOCAL_TAX_BANDS[band],
    naturalBand, overrideActive, existingMonthly, baseAnnual, bandedAnnual,
    bandDifferenceAnnual: bandedAnnual - baseAnnual,
    discountKind: discountPct > 0 ? claimed : null, discountPct, discountAnnual,
    eligibleDiscount: eligible, premiumPct, premiumAnnual,
    emptyOrSecond, totalAnnual, monthly, topUpMonthly: monthly - existingMonthly,
  };
  q.line = existingMonthly <= 0
    ? `${home.name}: ${rule.taxName} here, so the banded bill is ${money(S, 0)} and nothing moves (modelled). The monthly property tax estimate already charges nothing on this home, and banding invents no charge where no yearly tax exists.`
    : `${home.name}: ${rule.taxName} band ${q.bandLetter} (modelled banding by home value${overrideActive ? ', rebanded on appeal' : ''}). Yearly lines: base estimate ${money(S, baseAnnual)}, band difference ${q.bandDifferenceAnnual >= 0 ? '+' : '−'}${money(S, Math.abs(q.bandDifferenceAnnual))}${discountAnnual > 0 ? `, ${claimed} discount −${money(S, discountAnnual)} (${discountPct}%, claimed)` : ''}${premiumAnnual > 0 ? `, empty or second-home premium +${money(S, premiumAnnual)} (${premiumPct}%, modelled)` : ''}, total exactly ${money(S, totalAnnual)} a year, ${money(S, monthly)} a month. The settlement already charges ${money(S, existingMonthly)} a month in property tax estimate, so only the difference moves: a ${q.topUpMonthly >= 0 ? `top-up of ${money(S, q.topUpMonthly)}` : `rebate of ${money(S, -q.topUpMonthly)}`} a month, never a second full charge.`;
  return q;
}
export function claimLocalTaxDiscount(S, homeId) {
  ensureExtendedState(S);
  const home = localTaxHomes(S).find(h => h.id === homeId) || null;
  if (!home) return { ok: false, msg: 'That home is no longer on record.' };
  if (adultGate(S)) return { ok: false, msg: adultGate(S) };
  const q = localTaxQuote(S, home);
  if (q.existingMonthly <= 0)
    return { ok: false, msg: `${home.name}: ${q.taxName} here, so there is no bill to discount (modelled). Nothing is charged.` };
  if (!q.eligibleDiscount)
    return { ok: false, msg: `No modelled discount fits ${home.name} this year: discounts here are for a main home lived in alone, by a student, or on a low income, where the local rules allow them. Nothing is charged.` };
  const rec = taxHomeRecord(S, home.id);
  if (rec.discountClaimYear === S.year)
    return { ok: false, msg: `The ${rec.discountKind} discount on ${home.name} is already claimed for ${S.year}. One claim a year, best discount only, never stacked (modelled).` };
  rec.discountClaimYear = S.year;
  rec.discountKind = q.eligibleDiscount.kind;
  const after = localTaxQuote(S, home);
  const msg = `${q.eligibleDiscount.kind === 'single-person' ? 'Single-person' : q.eligibleDiscount.kind === 'student' ? 'Student' : 'Low-income'} discount claimed on ${home.name} for ${S.year}: ${after.discountPct}% off the band ${after.bandLetter} ${after.taxName} bill, exactly ${money(S, after.discountAnnual)} a year (modelled). The monthly top-up is now ${after.topUpMonthly >= 0 ? money(S, after.topUpMonthly) : `a rebate of ${money(S, -after.topUpMonthly)}`}. Claim again next year; discounts do not roll over unclaimed.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}
export const LOCAL_TAX_APPEAL_COOLDOWN = 24; /* modelled months between appeals */
export function localTaxAppealQuote(S, homeId) {
  const home = localTaxHomes(S).find(h => h.id === homeId) || null;
  const q = { ok: false, home, chargeLocal: 0, lock: '' };
  if (!home) { q.lock = 'That home is no longer on record.'; return q; }
  const bill = localTaxQuote(S, home);
  const rec = taxHomeRecord(S, home.id);
  const fee = round(eraUsdCost(bill.rule.appealFeeUsd, home.country || S.country, S.year));
  q.bill = bill; q.chargeLocal = fee; q.feeLocal = fee;
  q.winChance = 0.45; q.upChance = 0.10;
  const lower = bill.band > 0 ? localTaxQuote(S, home, { band: bill.band - 1 }) : null;
  q.lowerMonthly = lower ? lower.monthly : bill.monthly;
  q.refundLocal = lower
    ? Math.max(0, (bill.monthly - lower.monthly)) * (rec.assessedYear === S.year ? rec.monthsChargedYear : 0)
    : 0;
  if (adultGate(S)) q.lock = adultGate(S);
  else if (bill.existingMonthly <= 0)
    q.lock = `${home.name}: ${bill.taxName} here, so there is no band to appeal (modelled). Nothing is charged.`;
  else if (bill.band === 0)
    q.lock = `${home.name} already sits in band A, the lowest modelled band. An appeal cannot lower it further; nothing is charged.`;
  else if (rec.appealCooldownUntilAbs != null && civicAbsMonth(S) < rec.appealCooldownUntilAbs)
    q.lock = `An appeal on ${home.name} was heard recently and the road rests until ${civicMonthWords(rec.appealCooldownUntilAbs)} (modelled cooldown). Nothing is charged.`;
  else if (num(S.money?.cash) < fee)
    q.lock = `The appeal fee is ${money(S, fee)} (modelled) and needs that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Nothing is charged.`;
  else q.line = `Appeal the band ${bill.bandLetter} ${bill.taxName} banding of ${home.name}, arguing similar homes sit a band lower. ${fee === 0 ? 'Appeals are free here (modelled), so no fee is charged.' : `The fee is exactly ${money(S, fee)}, charged now.`} About ${pct(q.winChance)} of appeals like this win here (modelled); winning rebands the home to band ${LOCAL_TAX_BANDS[bill.band - 1]} for ${LOCAL_TAX_APPEAL_COOLDOWN} months and refunds exactly ${money(S, q.refundLocal)} for the ${plural(rec.assessedYear === S.year ? rec.monthsChargedYear : 0, 'month')} already charged this year at the higher band. ${fee === 0 ? 'Losing costs nothing' : 'Losing keeps the fee paid'}, and about ${pct(q.upChance)} of losing appeals are rebanded up a band instead for the same stretch — an appeal is a risk, not a free roll.`;
  q.ok = !q.lock;
  return q;
}
export function appealLocalTax(S, homeId) {
  ensureExtendedState(S);
  const q = localTaxAppealQuote(S, homeId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const rec = taxHomeRecord(S, q.home.id);
  if (q.feeLocal > 0) walletMove(S, -q.feeLocal, `Local tax appeal fee, ${q.home.name}`, 'housing');
  rec.appealCooldownUntilAbs = civicAbsMonth(S) + LOCAL_TAX_APPEAL_COOLDOWN;
  if (chance(S, q.winChance)) {
    rec.bandOverride = q.bill.band - 1;
    rec.bandOverrideUntilAbs = civicAbsMonth(S) + LOCAL_TAX_APPEAL_COOLDOWN;
    if (q.refundLocal > 0) walletMove(S, q.refundLocal, `Local tax rebanding refund, ${q.home.name}`, 'housing');
    const msg = `Appeal won on ${q.home.name}: rebanded from band ${q.bill.bandLetter} to band ${LOCAL_TAX_BANDS[q.bill.band - 1]} for ${LOCAL_TAX_APPEAL_COOLDOWN} months (modelled), fee ${money(S, q.feeLocal)} paid and exactly ${money(S, q.refundLocal)} refunded for the months already charged this year at the higher band.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg };
  }
  if (q.bill.band < 7 && chance(S, q.upChance / (1 - q.winChance))) {
    rec.bandOverride = q.bill.band + 1;
    rec.bandOverrideUntilAbs = civicAbsMonth(S) + LOCAL_TAX_APPEAL_COOLDOWN;
    const msg = `Appeal lost on ${q.home.name}, and the review found the home under-banded: it moves up to band ${LOCAL_TAX_BANDS[q.bill.band + 1]} for ${LOCAL_TAX_APPEAL_COOLDOWN} months (modelled). The ${money(S, q.feeLocal)} fee stays paid. That is the named risk of appealing.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg };
  }
  const msg = `Appeal lost on ${q.home.name}: band ${q.bill.bandLetter} stands (modelled) and the ${money(S, q.feeLocal)} fee stays paid. The road rests for ${LOCAL_TAX_APPEAL_COOLDOWN} months.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* ================= Monthly tick ================= */
function tickParty(S, c, now) {
  const p = c.party;
  if (!p) return;
  if (p.country === S.country && reputationOf(S) < 30 && chance(S, 0.30)) {
    c.party = null;
    c.partyCooldownUntilAbs = now + 12;
    if (ensureCivic(S).selection?.country === S.country) ensureCivic(S).selection = null;
    recordJournal(S, `Expelled from ${PARTY_LEANINGS[p.leaning]}: the local party decided your name had become a cost it would not carry (modelled). Standing and any selection go with the membership, dues already paid stay paid, and rejoining rests for 12 months.`, 'life');
    return;
  }
  const anniversary = (now - p.sinceAbs) > 0 && (now - p.sinceAbs) % 12 === 0;
  if (!anniversary || p.country !== S.country) return;
  const dues = partyDuesLocal(S);
  if (num(S.money?.cash) >= dues) {
    walletMove(S, -dues, `Party dues, ${PARTY_LEANINGS[p.leaning]}`, 'life');
    p.duesLocal = dues; p.duesGraceUntilAbs = null;
    recordJournal(S, `Yearly dues of exactly ${money(S, dues)} paid to ${PARTY_LEANINGS[p.leaning]} (modelled). Membership and standing carry on.`, 'life');
  } else if (p.duesGraceUntilAbs == null) {
    p.duesGraceUntilAbs = now + 2;
    recordJournal(S, `Party dues of ${money(S, dues)} could not be paid this month (modelled). The membership holds for a 2-month grace; unpaid after that, it lapses and standing goes with it.`, 'life');
  }
}
function tickPartyGrace(S, c, now) {
  const p = c.party;
  if (!p || p.duesGraceUntilAbs == null || now < p.duesGraceUntilAbs) return;
  const dues = partyDuesLocal(S);
  if (num(S.money?.cash) >= dues) {
    walletMove(S, -dues, `Party dues, ${PARTY_LEANINGS[p.leaning]}`, 'life');
    p.duesLocal = dues; p.duesGraceUntilAbs = null;
    recordJournal(S, `Party dues of exactly ${money(S, dues)} paid inside the grace stretch (modelled). Membership and standing carry on.`, 'life');
  } else {
    c.party = null;
    if (ensureCivic(S).selection?.country === S.country) ensureCivic(S).selection = null;
    recordJournal(S, `Party membership lapsed: dues of ${money(S, dues)} stayed unpaid past the grace stretch (modelled). Standing and any selection go with it; rejoining later starts again.`, 'life');
  }
}
function tickJury(S, c, now) {
  for (const j of c.jury) {
    if (['summoned', 'deferred'].includes(j.status) && now > j.dueAbs) {
      j.status = 'fined';
      walletMove(S, -j.fineLocal, `Fine for not attending ${j.kind === 'lay' ? 'lay bench' : 'jury'} service`, 'life');
      adjustReputation(S, -3);
      recordJournal(S, `You did not turn up for ${j.kind === 'lay' ? 'lay bench' : 'jury'} service in ${civicMonthWords(j.dueAbs)} and the court fined exactly ${money(S, j.fineLocal)} (modelled). Deferral once and excusal on named grounds were the roads; silence was the expensive one.`, 'life');
    }
  }
  const rule = civicRule(S);
  if (rule.juryChance > 0 && juryEligible(S) && chance(S, rule.juryChance))
    recordJurySummons(S);
}
function tickRecalls(S, c, now) {
  for (const r of c.recalls) {
    if (r.status !== 'gathering') continue;
    if (r.target === 'player') {
      if (!ensureCivic(S).office) {
        r.status = 'moot';
        recordJournal(S, 'The drive against your seat is moot: you no longer hold it, so there is nobody to remove (modelled).', 'life');
      } else if (now >= r.resolveAbs) {
        const standing = c.party && c.party.country === S.country ? c.party.standing : 0;
        const survive = clamp(0.30 + (reputationOf(S) - 55) * 0.005
          + Math.min(0.10, standing * 0.01), 0.05, 0.80);
        settleRecallAgainstPlayer(S, r, survive, false);
      }
    } else if (now >= r.resolveAbs) {
      c.lastRecallAbs = now;
      if (chance(S, r.winChance)) {
        r.status = 'won';
        adjustReputation(S, 3);
        recordJournal(S, r.kind === 'recall'
          ? `The recall drive reached ${r.signatures.toLocaleString('en-US')} signatures and the vote removed ${RECALL_TARGET[r.level]} (modelled). A fresh election follows; the ${money(S, r.costLocal)} drive cost stays paid, and the road rests for ${RECALL_COOLDOWN_MONTHS} months.`
          : `The petition reached ${r.signatures.toLocaleString('en-US')} signatures and forced a public debate (modelled). Nobody was removed, because a petition is not a recall; the ${money(S, r.costLocal)} drive cost stays paid, and the road rests for ${RECALL_COOLDOWN_MONTHS} months.`, 'life');
      } else {
        r.status = 'failed';
        recordJournal(S, `The ${r.kind} drive fell short of ${r.signatures.toLocaleString('en-US')} signatures (modelled). Nobody was removed, the ${money(S, r.costLocal)} cost stays paid, and the road rests for ${RECALL_COOLDOWN_MONTHS} months.`, 'life');
      }
    }
  }
  const office = ensureCivic(S).office;
  if (office && office.country === S.country && !recallLock(S)
      && reputationOf(S) < 45 && chance(S, 0.01)) {
    const since = Number(office.sinceMonthIndex)
      || (Number(office.sinceYear) || 0) * 12 + (Number(office.sinceMonth) || 1);
    if (now - since >= 6) recordRecallAgainstPlayer(S);
  }
}
function tickLocalTax(S, c, now) {
  for (const home of localTaxHomes(S)) {
    const rec = taxHomeRecord(S, home.id);
    const q = localTaxQuote(S, home);
    if (q.existingMonthly <= 0) continue;
    /* Collect old arrears first, exactly, when cash returns. */
    if (rec.arrearsLocal > 0 && num(S.money?.cash) > 0) {
      const collect = Math.min(round(num(S.money.cash)), rec.arrearsLocal);
      if (collect > 0) {
        walletMove(S, -collect, `Local tax arrears collected, ${home.name}`, 'housing');
        rec.arrearsLocal -= collect;
        if (rec.arrearsLocal === 0) {
          rec.arrearsSinceAbs = null; rec.arrearsCourtCharged = false;
          recordJournal(S, `Local tax arrears on ${home.name} are cleared in full (modelled). The band ${q.bandLetter} ${q.taxName} bill carries on monthly.`, 'housing');
        }
      }
    }
    if (rec.lastTopUpIdx === now) continue; /* never twice in one month */
    rec.lastTopUpIdx = now;
    if (rec.assessedYear !== S.year) {
      rec.assessedYear = S.year; rec.monthsChargedYear = 0;
      /* The yearly assessment is a yearly record with that year's
         figures, and a lifelong owner read the same line every year
         (journal census, weak33-on-weak32: x25 in one bra life,
         x7/x6/x4 by band in one tur life). The charge and the card carry on every
         year; the journal line is capped at the first three
         assessments per home, as the fraud line was capped. */
      rec.assessedJournalSaid = (Number(rec.assessedJournalSaid) || 0) + 1;
      if (rec.assessedJournalSaid <= 3) recordJournal(S, q.line, 'housing');
    }
    rec.monthsChargedYear += 1;
    if (q.topUpMonthly < 0) {
      walletMove(S, -q.topUpMonthly, `Local tax banding rebate, ${home.name} (${q.taxName} band ${q.bandLetter}, modelled)`, 'housing');
    } else if (q.topUpMonthly > 0) {
      const paid = Math.min(Math.max(0, round(num(S.money?.cash))), q.topUpMonthly);
      if (paid > 0) walletMove(S, -paid, `Local tax banding top-up, ${home.name} (${q.taxName} band ${q.bandLetter}, modelled)`, 'housing');
      const short = q.topUpMonthly - paid;
      if (short > 0) {
        if (rec.arrearsLocal === 0) {
          rec.arrearsSinceAbs = now;
          recordJournal(S, `The ${money(S, q.topUpMonthly)} local tax top-up on ${home.name} could not be paid in full, so ${money(S, short)} went into arrears (modelled). Arrears collect when cash returns, with a capped late fee; the banded bill itself does not grow beyond its lines.`, 'housing');
        }
        rec.arrearsLocal += short;
      }
    }
    if (rec.arrearsLocal > 0 && rec.arrearsSinceAbs != null) {
      const lateFee = Math.min(round(rec.arrearsLocal * 0.01),
        round(eraUsdCost(50, home.country || S.country, S.year)));
      rec.arrearsLocal += lateFee;
      if (now - rec.arrearsSinceAbs >= 3 && !rec.arrearsCourtCharged) {
        rec.arrearsCourtCharged = true;
        const courtFee = round(eraUsdCost(75, home.country || S.country, S.year));
        rec.arrearsLocal += courtFee;
        if (S.money && Number.isFinite(Number(S.money.creditScore)))
          S.money.creditScore = Math.max(300, round(S.money.creditScore) - 15);
        recordJournal(S, `Local tax arrears on ${home.name} reached a court order: a ${money(S, courtFee)} fee joined the arrears, now ${money(S, rec.arrearsLocal)}, and the missed payments marked your credit record (modelled, bounded: no home is seized over a top-up). Paying the arrears clears the order.`, 'housing');
      }
    }
  }
}
export function tickCivicLocalMonthly(S) {
  if (!S || S.gameOver || S.player?.alive === false) return;
  const c = ensureCivicLocal(S);
  const now = civicAbsMonth(S);
  if ((S.player?.age ?? 0) >= 16 && !isInJail(S)) {
    tickPartyGrace(S, c, now);
    tickParty(S, c, now);
  }
  if ((S.player?.age ?? 0) >= 18 && !isInJail(S)) {
    tickJury(S, c, now);
    tickRecalls(S, c, now);
    tickLocalTax(S, c, now);
  }
}

/* ================= Summary, dispatch, card ================= */
export function civicLocalSummary(S) {
  const c = ensureCivicLocal(S);
  return {
    rule: civicRule(S), party: c.party,
    juryOpen: c.jury.filter(j => ['summoned', 'deferred'].includes(j.status)),
    recallsOpen: c.recalls.filter(r => r.status === 'gathering'),
    taxBills: localTaxHomes(S).map(h => localTaxQuote(S, h)),
    totalDonatedLocal: c.totalDonatedLocal,
  };
}
export function civicLocalAction(S, kind, id, extra) {
  switch (kind) {
    case 'join-party': return joinParty(S, extra?.leaning || id || 'centre');
    case 'branch': return branchActivity(S);
    case 'selection': return seekSelection(S);
    case 'donate': return donateToParty(S, extra?.tier || id || 'small');
    case 'leave-party': return leaveParty(S);
    case 'jury-serve': return serveJury(S, id);
    case 'jury-defer': return deferJury(S, id);
    case 'jury-excuse': return requestJuryExcusal(S, id, extra?.ground || 'health');
    case 'recall-start': return startRecall(S, extra?.level || id || 'council');
    case 'recall-defend': return defendRecall(S, id);
    case 'tax-discount': return claimLocalTaxDiscount(S, id);
    case 'tax-appeal': return appealLocalTax(S, id);
    default: return { ok: false, msg: 'That civic action is not on record.' };
  }
}
export function renderCivicLocalHtml(S, esc) {
  if ((S.player?.age ?? 0) < 16) return '';
  const sum = civicLocalSummary(S);
  const c = ensureCivicLocal(S);
  const btn = (kind, id, label, disabled = false, extra = '') =>
    `<button type="button" class="btn btn-sm" data-action="civic-local" data-kind="${kind}" data-id="${esc(id)}" ${extra} ${disabled ? 'disabled' : ''}>${label}</button>`;
  const row = (title, line, buttons = '') =>
    `<div class="item-row"><div class="item-row-main"><strong>${esc(title)}</strong><span>${esc(line)}</span></div>${buttons}</div>`;
  let body = `<div class="muted ui-mb-2">Party membership, jury service, recalls and the banded local tax bill, each priced exactly and labelled modelled: dues and branch evenings before selection, capped loss of earnings for service, signatures before any removal, and a banded bill reconciled against the property tax estimate already charged so no home pays twice.</div>`;
  /* Party */
  if (partyLock(S)) body += row('Political party', partyLock(S));
  else if (!sum.party) {
    body += row('Political party', joinPartyQuote(S, 'centre').line || joinPartyQuote(S, 'centre').lock,
      Object.keys(PARTY_LEANINGS).map(l => {
        const q = joinPartyQuote(S, l);
        return btn('join-party', l, `Join ${esc(PARTY_LEANINGS[l])} · dues ${esc(money(S, q.duesLocal))}/year (modelled)`, !q.ok);
      }).join(''));
  } else {
    const p = sum.party;
    const months = civicAbsMonth(S) - p.sinceAbs;
    body += row(`Party member: ${PARTY_LEANINGS[p.leaning]}`,
      `${plural(months, 'month')} a member here, ${p.standing} points of branch standing, dues ${money(S, p.duesLocal)} a year (modelled). Selection asks ${PARTY_SELECTION_MONTHS} months and ${PARTY_SELECTION_STANDING} points; donations buy no policy favour and no selection chance.`);
    const bq = branchActivityQuote(S);
    body += row('Branch evenings', bq.line || bq.lock,
      btn('branch', '', 'Give branch evenings · 2 evenings, no money (modelled)', !bq.ok));
    const sq = selectionQuote(S);
    body += row('Selection for the council seat', sq.line || sq.lock,
      btn('selection', '', `Seek selection · free, about ${sq.winChance ? pct(sq.winChance) : '—'} (modelled)`, !sq.ok));
    for (const tier of ['small', 'large']) {
      const dq = donateQuote(S, tier);
      body += row(`Donate (${tier})`, dq.line || dq.lock,
        btn('donate', tier, `Donate ${esc(money(S, dq.amountLocal))}${dq.disclosed ? ', published' : ', unpublished'} (modelled)`, !dq.ok));
    }
    body += row('Leave the party', 'Dues already paid stay paid and standing goes with the membership (modelled).',
      btn('leave-party', '', 'Leave the party · free'));
  }
  /* Jury */
  if (juryLock(S)) body += row('Jury service', juryLock(S));
  else if (!sum.juryOpen.length)
    body += row('Jury service', `No summons stands. Where ${sum.rule.jury === 'lay' ? 'a lay bench' : 'a jury'} sits here, a summons can arrive by post (modelled); service pays capped loss of earnings plus expenses, deferral once and excusal on named grounds are open, and repeat service rests ${JURY_COOLDOWN_MONTHS} months.`);
  for (const j of sum.juryOpen) {
    const q = juryServeQuote(S, j.id);
    body += row(`${j.kind === 'lay' ? 'Lay bench' : 'Jury'} summons: ${plural(j.days, 'day')} from ${civicMonthWords(j.dueAbs)}`,
      q.line || q.lock,
      btn('jury-serve', j.id, `Serve · net ${esc(money(S, Math.abs(j.compensationLocal + j.expensesLocal - j.unpaidLossLocal)))} ${j.compensationLocal + j.expensesLocal - j.unpaidLossLocal >= 0 ? 'ahead' : 'down'} (modelled)`, !q.ok)
      + btn('jury-defer', j.id, 'Defer once · free, 6 months (modelled)', j.deferrals >= 1)
      + Object.keys(JURY_EXCUSAL_GROUNDS).map(g => {
          const eq = juryExcusalQuote(S, j.id, g);
          return btn('jury-excuse', j.id, `Excusal: ${g} · about ${pct(JURY_EXCUSAL_GROUNDS[g].chance)} (modelled)`, !eq.ok, `data-ground="${g}"`);
        }).join(''));
  }
  /* Recall / petition */
  for (const r of sum.recallsOpen.filter(r => r.target === 'player')) {
    const q = recallDefenceQuote(S, r.id);
    body += row(`A ${r.kind} drive targets your seat`, q.line || q.lock,
      btn('recall-defend', r.id, `Defend the seat · ${esc(money(S, q.chargeLocal))} (modelled)`, !q.ok));
  }
  if (recallLock(S)) body += row('Recall and petition', recallLock(S));
  else {
    const open = sum.recallsOpen.find(r => r.target === 'official');
    if (open) body += row(`${open.kind === 'recall' ? 'Recall' : 'Petition'} drive running`,
      `${open.signatures.toLocaleString('en-US')} signatures to gather by about ${civicMonthWords(open.resolveAbs)} (modelled). The ${money(S, open.costLocal)} cost is already paid; success and failure are both bounded and the road rests ${RECALL_COOLDOWN_MONTHS} months after.`);
    else {
      const q = recallQuote(S, 'council');
      body += row(sum.rule.recall === 'recall' ? 'Recall the sitting council' : 'Petition on a local grievance',
        q.line || q.lock,
        btn('recall-start', 'council', `${sum.rule.recall === 'recall' ? 'Start the recall' : 'Start the petition'} · ${esc(money(S, q.chargeLocal))} (modelled)`, !q.ok));
    }
  }
  /* Local tax */
  if (!sum.taxBills.length)
    body += row('Local tax on homes you own', 'You own no home to band. Renters here pay no owner\u2019s local tax bill in this model; buying a home opens its banded bill, reconciled against the monthly property tax estimate so nothing is charged twice (modelled).');
  for (const q of sum.taxBills) {
    const rec = taxHomeRecord(S, q.home.id);
    let buttons = '';
    if (q.eligibleDiscount && rec.discountClaimYear !== S.year)
      buttons += btn('tax-discount', q.home.id,
        `Claim the ${esc(q.eligibleDiscount.kind)} discount · ${q.eligibleDiscount.pct}% off (modelled)`);
    const aq = localTaxAppealQuote(S, q.home.id);
    if (q.existingMonthly > 0)
      buttons += btn('tax-appeal', q.home.id,
        `Appeal the band · fee ${esc(money(S, aq.feeLocal))}, ${esc(money(S, aq.refundLocal))} refund if won (modelled)`, !aq.ok);
    body += row(`${q.home.name}: ${q.taxName}${q.existingMonthly > 0 ? ` band ${q.bandLetter}` : ''}`,
      q.line + (rec.arrearsLocal > 0 ? ` Arrears of ${money(S, rec.arrearsLocal)} stand on the top-up and collect when cash returns (modelled).` : ''),
      buttons);
  }
  const openCount = sum.juryOpen.length + sum.recallsOpen.length;
  return `<details class="card tap-section" data-panel="life-civic-local">
        <summary><span>Party, Jury, Recall &amp; Local Tax</span>
          <span class="hud-pill">${openCount ? `${openCount} open matter${openCount === 1 ? '' : 's'}` : sum.party ? 'Party member' : 'Nothing open'}</span>
        </summary>
        ${body}
      </details>`;
}
