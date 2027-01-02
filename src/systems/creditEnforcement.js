/* Weak37-B — consumer credit file & enforcement: ONE owner.
 *
 * Audit (base weak36 bddfc361, grep-verified): "credit report",
 * "bailiff", "enforcement agent", "attachment of earnings",
 * "breathing space", "debt advice", "hire purchase", "guarantor
 * loan", "logbook loan", "doorstep loan", "buy now pay later",
 * "direct debit" and "returned payment" in ZERO files under src/.
 * The score moved with no visible record behind it (creditScoreScale
 * only clamps), collections garnished cash with no ladder around it
 * (collectionsDebt owns the one overdraft plan and the court-24
 * plan; the garnish sits in economyEngine), debt relief
 * (weak28-D) discharged with no file entry, credit products
 * (weak29-D) priced BNPL/pawn/rent-to-own with no file reporting,
 * and redress (weak32-B) owned complaints but not the file itself.
 *
 * This module owns S.creditFile and every quote below. Rules:
 *  - the file is a record of real state: entries are written by the
 *    settlement at the same moment the score moves, named with the
 *    points, and they expire by country. Before the bureau era
 *    there is no file and nothing is recorded.
 *  - enforcement is a ladder around the existing collections
 *    owner, never beside it: breathing space freezes interest,
 *    fees and enforcement; attachment of earnings replaces the
 *    cash garnish in the same month (never both); agent stage fees
 *    land once per stage; controlled goods sell once, surplus
 *    returned, shortfall stays. The court-24 plan is untouched.
 *  - new credit forms read the existing affordability owners
 *    (bankLoanApproval / instalmentAffordability), carry a hard
 *    search, caps and cooldowns, so borrow-to-clear loops lose
 *    money every round. Every figure is MODELLED and labelled;
 *    quote = charge. */
import { ensureExtendedState, recordJournal, walletMove, recordLedgerEntry, nextId } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, eraUsdCost, convertCurrency, computeMonthlyNetPay } from '../data/economy.js';
import { creditEnforcementProfile, ENFORCEMENT_STAGES, HIGH_COST_TOTAL_CAP_MULT,
  SEARCH_SCORE_HIT, GUARANTOR_CALL_MISSES, HP_REPO_MISSES } from '../data/creditEnforcementData.js';
import { adjustCreditScore } from './creditScoreScale.js';
import { creditScore } from './familyName.js';
import { familyMoneyKin, kinRoleWord } from './familyMoney.js';
import { totalMonthlyIncomeLocal } from './personIncome.js';
import { rememberDeed } from './soulEngine.js';
import { bankLoanApproval, instalmentAffordability, creditIncomeLocal,
  personalLoanRate, loanMonthlyPayment, feeFloorLocal, hasValidResidenceForBanking } from './economyEngine.js';
import { householdAmount, stampRecordCountry } from './recordCountry.js';
import { carValueInPlayerMoney } from './carResale.js';

export { creditEnforcementProfile };
const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const num = v => Math.max(0, Number(v) || 0);
const rentM = S => Math.max(1, eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest, S.country, S.year));
/* The protected floor the collections garnish already uses: one
   month of modest rent and food. Attachment reads the same floor. */
export const protectedFloorLocal = S => Math.round(eraLocalCost(
  (getCountry(S.country).monthlyBasket2026.rentModest || 0)
  + (getCountry(S.country).monthlyBasket2026.foodAdult || 0), S.country, S.year));
const monthWord = n => `${n} month${n === 1 ? '' : 's'}`;
const yearWord = n => `${n} year${n === 1 ? '' : 's'}`;

export function ensureCreditFile(S) {
  ensureExtendedState(S);
  if (!S.creditFile || typeof S.creditFile !== 'object' || Array.isArray(S.creditFile))
    S.creditFile = {};
  const cf = S.creditFile;
  for (const k of ['entries', 'searches', 'disputes', 'history'])
    if (!Array.isArray(cf[k])) cf[k] = [];
  cf.breathing ??= null;
  cf.lastBreathingAbs ??= 0;
  cf.lastAdviceAbs ??= 0;
  cf.lastHighCostAbs ??= 0;
  cf.lastGuarantorCalledAbs ??= 0;
  /* Old saves heal: standing defaults the file never saw are seeded
     once, from the real records, at today's date — never backdated,
     never twice. A save from before the bureau era seeds nothing. */
  if (!cf.seeded) {
    cf.seeded = true;
    const profile = creditEnforcementProfile(S.country);
    if (S.year >= profile.bureau) {
      for (const l of S.money?.loans || []) {
        if (num(l.balance) > 0 && l.inCollections)
          seedEntry(S, 'default', `${l.label} sent to collections`, num(l.balance), l.country || S.country, -30, l.id);
        else if (num(l.balance) > 0 && num(l.missedMonths) > 0)
          seedEntry(S, 'missed', `${l.label} payment missed`, num(l.balance), l.country || S.country, -12, l.id);
      }
      for (const c of S.creditCards || [])
        if (num(c.balance) > 0 && num(c.missedMonths) > 0)
          seedEntry(S, 'missed', `${c.name} minimum missed`, num(c.balance), c.country || S.country, -15, c.id);
      if (S.year <= (Number(S.money?.bankruptUntilYear) || 0))
        seedEntry(S, 'insolvency', 'Debt-relief order standing', 0, S.country, -80, 'debt-relief');
    }
  }
  return cf;
}
function seedEntry(S, kind, label, amountLocal, country, scoreDelta, refId) {
  const cf = S.creditFile;
  if (cf.entries.some(e => e.refId === refId && e.kind === kind)) return null;
  const e = { id: nextId(S, 'cfile'), kind, label, amountLocal: Math.round(amountLocal),
    country, scoreDelta, refId, abs: absMonth(S), year: S.year, month: S.month,
    status: 'standing', seeded: true };
  cf.entries.push(e);
  return e;
}

/* ---------- the credit file ---------- */
export const bureauOpen = S => S.year >= creditEnforcementProfile(S.country).bureau;
const retainYears = (S, kind) => {
  const r = creditEnforcementProfile(S.country).retain;
  return kind === 'judgment' ? r.judgment : kind === 'insolvency' ? r.insolvency
    : kind === 'search' ? r.search : r.default;
};
export const entryLive = (S, e) => absMonth(S) - (Number(e.abs) || 0) < retainYears(S, e.kind) * 12;

/* Written by the settlement at the moment the score moves. One
   entry per debt, kind and month, so a repeated settlement can
   never double-record. Before the bureau era: no file, no entry. */
export function recordCreditEntry(S, { kind, label, amountLocal = 0, country, scoreDelta = 0, refId }) {
  if (!S?.money || !bureauOpen(S)) return null;
  const cf = ensureCreditFile(S);
  const now = absMonth(S);
  if (cf.entries.some(e => e.refId === refId && e.kind === kind && e.abs === now)) return null;
  const e = { id: nextId(S, 'cfile'), kind, label, amountLocal: Math.round(num(amountLocal)),
    country: country || S.country, scoreDelta: Math.round(Number(scoreDelta) || 0),
    refId, abs: now, year: S.year, month: S.month, status: 'standing' };
  cf.entries.push(e);
  return e;
}
/* A hard search on application: recorded, and the score cost is
   named in every quote before signing. At most one hit a month, so
   shopping around in one month is one search, not a farm in either
   direction. */
export function recordCreditSearch(S, label) {
  if (!bureauOpen(S)) return null;
  const cf = ensureCreditFile(S);
  const now = absMonth(S);
  const already = cf.searches.some(x => x.abs === now);
  const s = { id: nextId(S, 'csearch'), label, abs: now, year: S.year, month: S.month };
  cf.searches.push(s);
  if (!already) adjustCreditScore(S, -SEARCH_SCORE_HIT);
  return s;
}
export function cardUtilisation(S) {
  let balance = 0, limit = 0;
  for (const c of S.creditCards || []) {
    balance += householdAmount(S, num(c.balance), stampRecordCountry(S, c));
    limit += householdAmount(S, num(c.limit), stampRecordCountry(S, c));
  }
  return { balanceLocal: Math.round(balance), limitLocal: Math.round(limit),
    pct: limit > 0 ? Math.round(balance / limit * 100) : 0 };
}
export function creditFileReport(S) {
  const cf = ensureCreditFile(S);
  const profile = creditEnforcementProfile(S.country);
  const score = creditScore(S);
  if (!bureauOpen(S))
    return { ok: false, profile, score, entries: [], searches: [], utilisation: cardUtilisation(S),
      words: `There is no credit file to read in ${getCountry(S.country).name} in ${S.year} (modelled; ${profile.bureauName} starts around ${profile.bureau}). Lenders judge you on income, savings and what they know of you. Your score of ${score} is the game's own summary, not a bureau record.` };
  const entries = cf.entries.filter(e => e.status !== 'removed' && entryLive(S, e))
    .sort((a, b) => b.abs - a.abs);
  const expired = cf.entries.filter(e => e.status !== 'removed' && !entryLive(S, e)).length;
  const searches = cf.searches.filter(x => absMonth(S) - x.abs < retainYears(S, 'search') * 12);
  const util = cardUtilisation(S);
  const entryWords = entries.length
    ? entries.map(e => `${e.label}: ${e.amountLocal ? formatMoney(e.amountLocal, e.country) + ', ' : ''}${e.month}/${e.year}, ${e.scoreDelta > 0 ? '+' : ''}${e.scoreDelta} points when recorded, ${e.status}, stays about ${yearWord(retainYears(S, e.kind))} (modelled)${e.notice ? `, your note stands beside it: "${e.notice}"` : ''}`).join('; ')
    : 'none — no missed payments, court judgments or money still owed';
  const words = `Your credit file at ${profile.bureauName}: score ${score}. `
    + `${profile.negativeOnly ? 'This file records incidents only, not good payments (modelled). ' : ''}`
    + `Standing entries: ${entryWords}. `
    + `Card use: ${formatMoney(util.balanceLocal, S.country)} of ${formatMoney(util.limitLocal, S.country)} of limit, ${util.pct}% (modelled; lenders read high use against you). `
    + (retainYears(S, 'search') > 0
      ? `${searches.length} hard search${searches.length === 1 ? '' : 'es'} in the last ${yearWord(retainYears(S, 'search'))} (modelled; each application month costs ${SEARCH_SCORE_HIT} points). `
      : `Hard searches are not kept on this file (modelled; each application month still costs ${SEARCH_SCORE_HIT} points). `)
    + `Defaults and judgments stay about ${yearWord(profile.retain.default)} and ${yearWord(profile.retain.judgment)} here, insolvency about ${yearWord(profile.retain.insolvency)}, then fall off${expired ? `; ${expired} old entr${expired === 1 ? 'y has' : 'ies have'} already fallen off` : ''}. `
    + `A clean month rebuilds the score a few points toward 740; every fall names its entry above. `
    + `A wrong entry can be disputed free: the bureau asks the lender, and an entry that does not match the real debt is removed and its points returned (modelled).`;
  return { ok: true, profile, score, entries, searches, utilisation: util, expired, words };
}
/* Dispute: succeeds only where the entry does not match real state
   (debt gone, amount wrong, duplicate). A true entry stands, and a
   notice of correction can sit beside it. Resolution lands in the
   monthly tick, one month later, exact points returned. */
export function disputeQuote(S, entryId) {
  const cf = ensureCreditFile(S);
  const e = cf.entries.find(x => x.id === entryId && x.status !== 'removed');
  if (!e) return { ok: false, words: 'That entry is not on your file any more.' };
  if (cf.disputes.some(d => d.entryId === entryId && d.status === 'open'))
    return { ok: false, words: `Your dispute on "${e.label}" is already with the bureau (modelled). It answers within a month.` };
  return { ok: true, entry: e,
    words: `Dispute "${e.label}" (${e.month}/${e.year}, ${e.scoreDelta} points) free (modelled): the bureau asks the lender to prove it against the real debt. If the debt is gone, the amount is wrong or the entry is a duplicate, it is removed and ${Math.abs(Math.min(0, e.scoreDelta))} points come back. If it is true, it stands and your own note can sit beside it.` };
}
export function disputeCreditEntry(S, entryId) {
  const q = disputeQuote(S, entryId);
  if (!q.ok) return { ok: false, msg: q.words };
  const cf = ensureCreditFile(S);
  const d = { id: nextId(S, 'cdispute'), entryId, status: 'open', openedAbs: absMonth(S) };
  cf.disputes.push(d);
  recordJournal(S, `You disputed the credit-file entry "${q.entry.label}". The bureau asks the lender to prove it; an answer lands within a month (modelled).`, 'money');
  return { ok: true, dispute: d, msg: `Dispute opened on "${q.entry.label}" (modelled, free). The answer lands within a month.` };
}
function entryMatchesReality(S, e) {
  const loan = (S.money?.loans || []).find(l => l.id === e.refId);
  const card = (S.creditCards || []).find(c => c.id === e.refId);
  const plan = (S.bnplPlans || []).find(p => p.id === e.refId);
  if (e.kind === 'insolvency') return S.year <= (Number(S.money?.bankruptUntilYear) || 0);
  if (!loan && !card && !plan) return false; /* debt gone, entry wrong to stand as standing */
  const bal = loan ? num(loan.balance) : card ? num(card.balance) : num(plan.balanceRemaining);
  if (bal <= 0) return false;
  if (e.amountLocal > 0 && Math.abs(bal - e.amountLocal) > Math.max(1, e.amountLocal * 0.5)) return false;
  return true;
}
export function addNoticeOfCorrection(S, entryId, text) {
  const cf = ensureCreditFile(S);
  const e = cf.entries.find(x => x.id === entryId && x.status !== 'removed');
  if (!e) return { ok: false, msg: 'That entry is not on your file any more.' };
  e.notice = String(text || 'I dispute the circumstances of this entry.').slice(0, 160);
  recordJournal(S, `Your note now stands beside "${e.label}" on your credit file (modelled): "${e.notice}" Lenders reading the file see it.`, 'money');
  return { ok: true, msg: `Your note stands beside "${e.label}" (modelled).` };
}

/* ---------- debt advice & breathing space ---------- */
export function debtInventoryWords(S) {
  const loans = (S.money?.loans || []).filter(l => num(l.balance) > 0);
  const owed = loans.reduce((n, l) => n + householdAmount(S, num(l.balance), stampRecordCountry(S, l)), 0)
    + (S.creditCards || []).reduce((n, c) => n + householdAmount(S, num(c.balance), stampRecordCountry(S, c)), 0)
    + (S.bnplPlans || []).reduce((n, p) => n + householdAmount(S, num(p.balanceRemaining), stampRecordCountry(S, p)), 0)
    + Math.max(0, -(Number(S.money?.cash) || 0));
  const inCollections = loans.filter(l => l.inCollections).length;
  return { owedLocal: Math.round(owed), debts: loans.length, inCollections };
}
export function debtAdviceQuote(S) {
  const cf = ensureCreditFile(S);
  const profile = creditEnforcementProfile(S.country);
  const inv = debtInventoryWords(S);
  if ((Number(S.player?.age) || 0) < 18) return { ok: false, words: 'Debt advice is for adults with debts in their own name.' };
  if (S.year < profile.adviceFrom)
    return { ok: false, words: `There is no free debt advice service here in ${S.year} (modelled; it starts around ${profile.adviceFrom}). The honest doors are paying, a collections plan, or the debt-relief routes.` };
  if (inv.owedLocal <= 0) return { ok: false, words: 'You owe nothing a debt adviser could work on. Advice opens when a real debt stands.' };
  const since = absMonth(S) - cf.lastAdviceAbs;
  if (cf.lastAdviceAbs && since < 6)
    return { ok: false, words: `You took debt advice ${monthWord(since)} ago (modelled). The next full session opens after 6 months; the plan from the last one still stands.` };
  return { ok: true, ...inv,
    words: `Free debt advice (modelled): an adviser lists every debt — yours comes to ${formatMoney(inv.owedLocal, S.country)}${inv.inCollections ? `, ${inv.inCollections} in collections` : ''} — checks what is really owed, and sets a budget from your income and essentials. It costs nothing, takes no score points, and ${profile.breathing ? `opens ${profile.breathing.name}` : 'is the honest first door here, where no formal pause exists'}.` };
}
export function takeDebtAdvice(S) {
  const q = debtAdviceQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  const cf = ensureCreditFile(S);
  cf.lastAdviceAbs = absMonth(S);
  cf.history.push({ kind: 'advice', abs: absMonth(S), owedLocal: q.owedLocal });
  const profile = creditEnforcementProfile(S.country);
  const msg = `Debt advice taken (modelled, free): ${formatMoney(q.owedLocal, S.country)} owed in all${q.inCollections ? `, ${q.inCollections} debt${q.inCollections === 1 ? '' : 's'} in collections` : ''}. ${profile.breathing && S.year >= profile.breathing.from ? `${profile.breathing.name} is open to you now.` : 'No formal pause exists here; the adviser negotiates, creditors are not forced.'}`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export const breathingActive = S => {
  const b = S?.creditFile?.breathing;
  return !!(b && absMonth(S) < b.untilAbs);
};
/* Debts the pause covers: unsecured consumer debt. Student, family
   court and mortgage/property debt keep their own owners. */
export const breathingCoversLoan = loan => !!loan
  && loan.narrativeKind !== 'student'
  && !['divorce_cost', 'child_support'].includes(loan.purpose)
  && !loan.propertyId;
export function breathingQuote(S) {
  const cf = ensureCreditFile(S);
  const profile = creditEnforcementProfile(S.country);
  const inv = debtInventoryWords(S);
  if (!profile.breathing)
    return { ok: false, words: `There is no breathing-space pause in ${getCountry(S.country).name} in this model: debt advice can negotiate, but no law freezes interest, fees or enforcement here. Paying, a collections plan or a debt-relief route are the honest doors.` };
  if (S.year < profile.breathing.from)
    return { ok: false, words: `${profile.breathing.name} does not exist here in ${S.year} (modelled; from about ${profile.breathing.from}). Debt advice can still negotiate, but nothing is frozen by law.` };
  if (breathingActive(S))
    return { ok: false, words: `Your ${profile.breathing.name} is already running, until month ${cf.breathing.untilAbs % 12 || 12}/${Math.floor((cf.breathing.untilAbs - 1) / 12)} (modelled). Interest, fees and enforcement stay frozen until then.` };
  if (cf.lastBreathingAbs && absMonth(S) - cf.lastBreathingAbs < profile.breathing.repeatMonths)
    return { ok: false, words: `You used ${profile.breathing.name} within the last ${monthWord(profile.breathing.repeatMonths)} (modelled once per ${monthWord(profile.breathing.repeatMonths)}). It opens again after that; debt advice and the relief routes stay open.` };
  if (!cf.lastAdviceAbs || absMonth(S) - cf.lastAdviceAbs > 3)
    return { ok: false, words: `${profile.breathing.name} opens through a debt adviser (modelled). Take the free debt advice first, then the pause can start.` };
  if (inv.owedLocal <= 0) return { ok: false, words: 'Nothing is owed, so there is nothing to pause.' };
  return { ok: true, months: profile.breathing.months, name: profile.breathing.name, ...inv,
    words: `${profile.breathing.name}: ${monthWord(profile.breathing.months)} where interest, late fees and enforcement on your consumer debts are frozen (modelled) — ${formatMoney(inv.owedLocal, S.country)} owed stands still, no payments fall due, no agent visits, and the pause itself takes no score points. The debt is not forgiven: when the pause ends, payments resume where they left off. Once per ${monthWord(profile.breathing.repeatMonths)}.` };
}
export function startBreathingSpace(S) {
  const q = breathingQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  const cf = ensureCreditFile(S);
  cf.breathing = { startedAbs: absMonth(S), untilAbs: absMonth(S) + q.months, name: q.name };
  cf.lastBreathingAbs = absMonth(S);
  cf.history.push({ kind: 'breathing', abs: absMonth(S), months: q.months });
  const msg = `${q.name} started: for ${monthWord(q.months)}, interest, late fees and enforcement on your consumer debts are frozen and no payments fall due. The ${formatMoney(q.owedLocal, S.country)} owed is paused, not forgiven.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* ---------- attachment of earnings & enforcement ladder ---------- */
export function netPayLocal(S) {
  const gross = Math.max(0, Number(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal) || 0);
  if (!gross || !S.career?.employed) return 0;
  return Math.max(0, Math.round(computeMonthlyNetPay(gross, S.country, S.year, true).net));
}
/* One deduction formula: the quote, the agreement and the
   settlement all read this, so the protected floor and the cap
   cannot drift. The deduction replaces the collections cash
   garnish in the same month — never both. */
export function attachmentQuote(S, loanId) {
  ensureCreditFile(S);
  const profile = creditEnforcementProfile(S.country);
  const loan = (S.money?.loans || []).find(l => l.id === loanId);
  if (!loan || num(loan.balance) <= 0) return { ok: false, words: 'That debt is not standing any more.' };
  const net = netPayLocal(S);
  const floor = protectedFloorLocal(S);
  const capLocal = Math.floor(net * profile.attachCap);
  const dueHousehold = householdAmount(S, Math.min(num(loan.balance), num(loan.monthlyPayment) || num(loan.balance)), stampRecordCountry(S, loan));
  const deductionLocal = Math.max(0, Math.min(dueHousehold, capLocal, net - floor));
  const base = { loan, netLocal: net, floorLocal: floor, capLocal, capPct: profile.attachCap, deductionLocal };
  if (!loan.inCollections)
    return { ...base, ok: false, words: `Attachment of earnings follows a court judgment on a collections debt (modelled). ${loan.label} is not in collections; paying it on time is still the cheaper door.` };
  if (net <= 0)
    return { ...base, ok: false, words: `Attachment of earnings needs wages to attach (modelled). With no job pay landing, collectors read cash above the protected floor of ${formatMoney(floor, S.country)} instead.` };
  if (deductionLocal <= 0)
    return { ...base, ok: false, words: `Your net pay of ${formatMoney(net, S.country)} does not clear the protected floor of ${formatMoney(floor, S.country)} (modelled: modest rent and food), so an attachment order would take nothing. The floor is kept whole.` };
  return { ...base, ok: true,
    words: `Attachment of earnings on ${loan.label} (modelled): ${formatMoney(deductionLocal, S.country)} a month comes straight from your pay — the least of the payment due, ${Math.round(profile.attachCap * 100)}% of net pay (${formatMoney(capLocal, S.country)}), and what stands above the protected floor of ${formatMoney(floor, S.country)} on net pay of ${formatMoney(net, S.country)}. The floor is never touched, and in a month the deduction lands, collectors take no cash garnish beside it.` };
}
export function agreeAttachment(S, loanId) {
  const q = attachmentQuote(S, loanId);
  if (!q.ok) return { ok: false, msg: q.words };
  q.loan.attachmentOrder = true;
  recordJournal(S, `An attachment of earnings order stands on ${q.loan.label} (modelled): ${formatMoney(q.deductionLocal, S.country)} a month from your pay, protected floor ${formatMoney(q.floorLocal, S.country)} kept whole, no cash garnish beside it.`, 'money');
  return { ok: true, msg: `Attachment agreed on ${q.loan.label}: ${formatMoney(q.deductionLocal, S.country)} a month from pay (modelled), floor kept whole.` };
}
export function vulnerabilityPause(S) {
  if (S.disabilityBenefit?.active) return 'disability benefit stands';
  const severe = (S.medical?.conditions || []).some(c => !c.managed
    && ['depression', 'severe_depression', 'bipolar', 'dementia'].includes(c.id));
  if (severe) return 'a serious unmanaged health condition stands';
  if ((Number(S.player?.age) || 0) >= 75) return 'age 75 or over';
  return '';
}
export function enforcementStageFor(loan) {
  const months = Number(loan?.collectionsMonths) || 0;
  let stage = null;
  for (const s of ENFORCEMENT_STAGES) if (months >= s.fromMonths) stage = s;
  return stage;
}
export function enforcementFeeLocal(S, stageId) {
  const profile = creditEnforcementProfile(S.country);
  const stage = ENFORCEMENT_STAGES.find(s => s.id === stageId);
  if (!stage) return 0;
  return Math.max(1, Math.round(rentM(S) * profile.fees[stage.feeIndex]));
}
/* Stage fees stand BESIDE the collections balance, never inside
   it: the weak11 owner froze that balance, and capitalising fees
   into it would break the frozen identity every collections probe
   reads. Total owed is balance plus fees; when the balance itself
   clears, the fees become the balance and stay owed. */
export const enforcementFeesOwed = loan => Math.max(0, Math.round(Number(loan?.enforcementFeesLocal) || 0));
export function convertEnforcementFees(loan) {
  const fees = enforcementFeesOwed(loan);
  if (!fees || num(loan.balance) > 0) return 0;
  loan.balance = fees;
  loan.enforcementFeesLocal = 0;
  loan.remainingMonths = Math.max(1, Math.ceil(fees / Math.max(1, Number(loan.monthlyPayment) || 1)));
  return fees;
}
/* Controlled goods: possessions above an exempt value, never the
   basics. The list is read from real inventory at the visit. */
export function controlledGoods(S, loan) {
  const exempt = rentM(S);
  return (S.inventory || [])
    .filter(i => num(i.valueLocal) > exempt && !i.rtoPlanId && !i.hpPlanId)
    .sort((a, b) => num(b.valueLocal) - num(a.valueLocal))
    .slice(0, 5)
    .map(i => ({ id: i.id, name: i.name, valueLocal: Math.round(num(i.valueLocal)),
      auctionLocal: Math.round(num(i.valueLocal) * 0.7) }));
}
export function enforcementQuote(S, loanId) {
  ensureCreditFile(S);
  const profile = creditEnforcementProfile(S.country);
  const loan = (S.money?.loans || []).find(l => l.id === loanId);
  if (!loan || num(loan.balance) <= 0) return { ok: false, words: 'That debt is not standing any more.' };
  const stage = enforcementStageFor(loan);
  const vuln = vulnerabilityPause(S);
  const paused = breathingActive(S) ? 'breathing space' : vuln;
  const goods = loan.controlledGoods || controlledGoods(S, loan);
  const nextStage = ENFORCEMENT_STAGES.find(s => (Number(loan.collectionsMonths) || 0) < s.fromMonths);
  const words = !loan.inCollections
    ? `${loan.label} is not in collections, so no ${profile.agent} is involved (modelled). Missed payments send it there after 3 misses.`
    : `${loan.label}: ${formatMoney(num(loan.balance), stampRecordCountry(S, loan))} in collections for ${monthWord(Number(loan.collectionsMonths) || 0)} (modelled ladder). `
      + (paused ? `Enforcement is paused: ${paused} (modelled). No visits, no stage fees while the pause stands. `
        : stage ? `Stage reached: ${stage.name} by the ${profile.agent}, fee ${formatMoney(enforcementFeeLocal(S, stage.id), S.country)} owed beside the frozen balance, once per stage${enforcementFeesOwed(loan) ? `; enforcement fees standing: ${formatMoney(enforcementFeesOwed(loan), stampRecordCountry(S, loan))}` : ''}. `
          : 'No enforcement stage reached yet. ')
      + (nextStage && !paused ? `Next: ${nextStage.name} at ${monthWord(nextStage.fromMonths)} in collections, fee ${formatMoney(enforcementFeeLocal(S, nextStage.id), S.country)}. ` : '')
      + (goods.length ? `Controlled goods listed: ${goods.map(g => `${g.name} (auction about ${formatMoney(g.auctionLocal, S.country)})`).join(', ')}. Basics under ${formatMoney(rentM(S), S.country)} are exempt and never listed. Paying, an attachment order or a pause stops the sale; a sale pays the debt from the proceeds, returns any surplus, and any shortfall stays owed.`
        : 'No controlled goods stand above the exempt basics, so there is nothing to sell; the debt itself stays owed.');
  return { ok: !!loan.inCollections, loan, stage, nextStage, paused, goods, words };
}

/* ---------- credit forms ---------- */
function formGate(S) {
  ensureCreditFile(S);
  if ((Number(S.player?.age) || 0) < 18) return 'Credit contracts need an adult.';
  if (!hasValidResidenceForBanking(S)) return 'The lender needs a valid residence status first. Regularise your visa, then ask again.';
  if (S.year <= (Number(S.money?.bankruptUntilYear) || 0))
    return `No new credit while the debt-relief block stands, until ${S.money.bankruptUntilYear} (modelled).`;
  if (breathingActive(S)) return 'No new credit during breathing space (modelled): the pause is for clearing what stands, not adding to it.';
  return '';
}
const searchWords = S => bureauOpen(S)
  ? ` Signing records a hard search on your credit file and costs ${SEARCH_SCORE_HIT} points that month (modelled).`
  : ' No credit file exists here yet, so no search is recorded (modelled).';
function bookLoan(S, fields) {
  const loan = { id: nextId(S, 'loan'), country: S.country, missedMonths: 0,
    takenAbs: absMonth(S), ...fields };
  S.money.loans = S.money.loans || [];
  S.money.loans.push(loan);
  return loan;
}

/* Hire purchase / conditional sale: the seller owns the item until
   the final payment. Past the protected fraction paid, repossession
   needs a court order — the item stays and the balance is pursued
   as a judgment instead. */
export function hirePurchaseQuote(S, { label = 'Item', priceLocal = 0, depositLocal, months = 24, itemInvId = null } = {}) {
  const profile = creditEnforcementProfile(S.country);
  const price = Math.max(0, Math.round(Number(priceLocal) || 0));
  const term = Math.max(6, Math.min(60, Math.round(Number(months) || 24)));
  const deposit = depositLocal != null ? Math.round(Number(depositLocal) || 0)
    : Math.ceil(price * 0.1);
  const gate = formGate(S);
  const base = { modelled: true, label, priceLocal: price, depositLocal: deposit, months: term, itemInvId };
  if (S.year < profile.hp.from)
    return { ...base, ok: false, words: `Hire purchase does not exist here in ${S.year} (modelled; from about ${profile.hp.from}). Save, or take a bank loan.` };
  if (gate) return { ...base, ok: false, words: gate };
  if (!(price > 0)) return { ...base, ok: false, words: 'Choose an item with a real price first: hire purchase is priced on the item, never on air.' };
  if (deposit < Math.ceil(price * 0.1))
    return { ...base, ok: false, words: `Hire purchase needs a deposit of at least 10% (modelled): ${formatMoney(Math.ceil(price * 0.1), S.country)} on a ${formatMoney(price, S.country)} cash price.` };
  if (deposit >= price) return { ...base, ok: false, words: 'That deposit covers the whole cash price. Buy it outright and own it today.' };
  const annualRate = Math.round((personalLoanRate(S) + 0.04) * 10000) / 10000;
  const financed = price - deposit;
  const monthlyLocal = loanMonthlyPayment(financed, annualRate, term / 12);
  const totalLocal = deposit + monthlyLocal * term;
  const approval = bankLoanApproval(S, { monthlyLocal, amountLocal: financed });
  const protectedAt = Math.ceil(totalLocal * profile.hp.protectedFraction);
  const words = `Hire purchase: ${label}, cash price ${formatMoney(price, S.country)} (modelled). Deposit ${formatMoney(deposit, S.country)} today, then ${term} payments of ${formatMoney(monthlyLocal, S.country)} at ${(annualRate * 100).toFixed(1)}% a year, ${formatMoney(totalLocal, S.country)} in all. The seller owns ${label} until the final payment: you cannot sell or pawn it. Miss ${HP_REPO_MISSES} payments before you have paid ${formatMoney(protectedAt, S.country)} (${Math.round(profile.hp.protectedFraction * 100)}% of the total, modelled) and it can be repossessed and auctioned, shortfall still owed. Past that point repossession needs a court order, so the item stays and the balance is pursued as a judgment.${searchWords(S)}${approval.ok ? '' : ' ' + approval.msg}`;
  return { ...base, ok: approval.ok, annualRate, financedLocal: financed, monthlyLocal,
    totalLocal, protectedAtLocal: protectedAt, approval, words };
}
export function startHirePurchase(S, opts = {}) {
  const q = hirePurchaseQuote(S, opts);
  if (!q.ok) return { ok: false, msg: q.words };
  if ((Number(S.money.cash) || 0) < q.depositLocal)
    return { ok: false, msg: `The hire-purchase deposit is ${formatMoney(q.depositLocal, S.country)} today and you hold ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)} in cash.` };
  recordCreditSearch(S, `Hire purchase application: ${q.label}`);
  const loan = bookLoan(S, { label: `Hire purchase: ${q.label}`, purpose: 'hire_purchase',
    balance: q.totalLocal - q.depositLocal, monthlyPayment: q.monthlyLocal,
    annualRate: 0, flatMarkup: true, remainingMonths: q.months,
    hpItemInvId: q.itemInvId, hpLabel: q.label, hpCashPriceLocal: q.priceLocal,
    hpTotalLocal: q.totalLocal, hpPaidLocal: q.depositLocal });
  let inv = (S.inventory || []).find(i => i.id === q.itemInvId);
  if (!inv) {
    /* The item arrives today; ownership does not. It stands in
       possessions flagged as the seller's until the final payment. */
    inv = { id: nextId(S, 'inv'), name: q.label, category: 'hire_purchase',
      boughtYear: S.year, boughtMonth: S.month,
      valueLocal: Math.round(q.priceLocal * 0.6), appreciates: false };
    S.inventory = S.inventory || [];
    S.inventory.unshift(inv);
    loan.hpItemInvId = inv.id;
  }
  inv.hpPlanId = loan.id;
  walletMove(S, -q.depositLocal, `Hire-purchase deposit: ${q.label} (modelled)`, 'lifestyle');
  recordJournal(S, `Hire purchase started: ${q.label}. Deposit ${formatMoney(q.depositLocal, S.country)} paid, ${q.months} payments of ${formatMoney(q.monthlyLocal, S.country)} to come, ${formatMoney(q.totalLocal, S.country)} in all against a cash price of ${formatMoney(q.priceLocal, S.country)} (modelled). The seller owns it until the final payment.`, 'money');
  return { ok: true, loan, quote: q, chargedLocal: q.depositLocal,
    msg: `Hire purchase started on ${q.label}: ${formatMoney(q.monthlyLocal, S.country)} a month for ${q.months} months (modelled).` };
}

/* Guarantor loan: kin guarantees the PLAYER's loan (the reverse of
   familyMoney's guarantee, where the player signs for kin). After
   2 missed payments the guarantor pays the exact balance left, and
   the relationship pays too. */
export function guarantorCandidates(S) {
  return familyMoneyKin(S).map(p => {
    const incomeNative = Math.max(0, Math.round(totalMonthlyIncomeLocal(p)));
    const incomeLocal = Math.round(convertCurrency(incomeNative,
      p.residenceCountry || S.country, S.country, S.year));
    const closeness = ((Number(p.rel?.affection) || 0) + (Number(p.rel?.trust) || 0)) / 2;
    return { person: p, incomeLocal, closeness, role: kinRoleWord(S, p) };
  }).filter(x => x.incomeLocal > 0);
}
export function guarantorLoanQuote(S, personId, amountLocal, months = 24) {
  const gate = formGate(S);
  const cand = guarantorCandidates(S).find(x => x.person.id === personId)
    || guarantorCandidates(S).sort((a, b) => b.incomeLocal - a.incomeLocal)[0];
  const amount = Math.max(0, Math.round(Number(amountLocal) || 0));
  const term = Math.max(6, Math.min(60, Math.round(Number(months) || 24)));
  const base = { modelled: true, amountLocal: amount, months: term };
  if (gate) return { ...base, ok: false, words: gate };
  if (!cand) return { ...base, ok: false, words: 'No parent, sibling or adult child with an income can guarantee a loan for you (modelled). A guarantor needs real income the lender can read.' };
  const p = cand.person;
  if ((S.money?.loans || []).some(l => l.purpose === 'guarantor_loan' && num(l.balance) > 0))
    return { ...base, ok: false, words: 'A guarantor loan already stands. One at a time (modelled): clear it before asking anyone to sign again.' };
  const cf = ensureCreditFile(S);
  if (cf.lastGuarantorCalledAbs && absMonth(S) - cf.lastGuarantorCalledAbs < 12)
    return { ...base, ok: false, words: 'A guarantor paid for you within the last year (modelled). No lender takes a new guarantee for 12 months after that.' };
  if (cand.closeness < 45)
    return { ...base, ok: false, words: `Your ${cand.role} ${p.firstName} will not guarantee you: affection and trust are too low (modelled). Mend the relationship first.` };
  const capLocal = cand.incomeLocal * 6;
  if (!(amount > 0) || amount > capLocal)
    return { ...base, ok: false, personId: p.id, capLocal,
      words: `A guarantor loan is capped at 6 months of the guarantor's income (modelled): ${formatMoney(capLocal, S.country)} on your ${cand.role} ${p.firstName}'s income of ${formatMoney(cand.incomeLocal, S.country)} a month.` };
  const annualRate = Math.max(0.03, Math.round((personalLoanRate(S) - 0.02) * 10000) / 10000);
  const monthlyLocal = loanMonthlyPayment(amount, annualRate, term / 12);
  const totalLocal = monthlyLocal * term;
  /* Affordability reads the existing owner; the guarantor's income
     is why the score gate relaxes, never the budget test. */
  const approval = bankLoanApproval(S, { monthlyLocal, amountLocal: amount });
  const budgetOk = monthlyLocal <= approval.maxMonthlyLocal + Math.floor(cand.incomeLocal * 0.2)
    && approval.residualLocal >= -Math.floor(monthlyLocal / 2);
  const words = `Guarantor loan: ${formatMoney(amount, S.country)} over ${term} months at ${(annualRate * 100).toFixed(1)}% a year (modelled, cheaper because your ${cand.role} ${p.firstName} signs), ${formatMoney(monthlyLocal, S.country)} a month, ${formatMoney(totalLocal, S.country)} in all. Warning, named before signing: miss ${GUARANTOR_CALL_MISSES} payments and ${p.firstName} pays the exact balance left at once, your credit file takes a default, and the relationship takes the hit. What they pay becomes money you owe them back.${searchWords(S)}${budgetOk ? '' : ' Even with a guarantor, that payment does not fit the budget the bank reads (modelled). Borrow less or take more months.'}`;
  return { ...base, ok: budgetOk, personId: p.id, personName: p.firstName, role: cand.role,
    guarantorIncomeLocal: cand.incomeLocal, capLocal, annualRate, monthlyLocal, totalLocal, approval, words };
}
export function takeGuarantorLoan(S, personId, amountLocal, months = 24) {
  const q = guarantorLoanQuote(S, personId, amountLocal, months);
  if (!q.ok) return { ok: false, msg: q.words };
  recordCreditSearch(S, `Guarantor loan application (guarantor: ${q.personName})`);
  const loan = bookLoan(S, { label: `Guarantor loan (guarantor: ${q.personName})`,
    purpose: 'guarantor_loan', balance: q.totalLocal, monthlyPayment: q.monthlyLocal,
    annualRate: 0, flatMarkup: true, remainingMonths: q.months,
    guarantorPersonId: q.personId, principalLocal: q.amountLocal });
  walletMove(S, q.amountLocal, `Guarantor loan received (modelled)`, 'bank');
  const p = S.people[q.personId];
  if (p) rememberDeed(S, p, 'helped_money',
    `They signed as guarantor for your loan of ${formatMoney(q.amountLocal, S.country)}.`,
    { affection: 4, trust: 6, resentment: 2 });
  recordJournal(S, `Guarantor loan taken: ${formatMoney(q.amountLocal, S.country)} received, ${formatMoney(q.monthlyLocal, S.country)} a month for ${q.months} months (modelled). Your ${q.role} ${q.personName} signed: miss ${GUARANTOR_CALL_MISSES} payments and they pay the exact balance left.`, 'money');
  return { ok: true, loan, quote: q,
    msg: `Guarantor loan received: ${formatMoney(q.amountLocal, S.country)} (modelled). ${q.personName} guarantees it.` };
}

/* Logbook / title loan and doorstep / home credit: high-cost,
   capped, honestly locked where the form does not exist. Total
   repayable never passes the modelled cap, one at a time, and the
   affordability owner still reads the budget. */
function highCostQuote(S, kind, amountLocal, months) {
  const profile = creditEnforcementProfile(S.country);
  const rule = kind === 'logbook' ? profile.logbook : profile.doorstep;
  const name = kind === 'logbook' ? 'Logbook loan' : 'Doorstep loan';
  const amount = Math.max(0, Math.round(Number(amountLocal) || 0));
  const term = Math.max(3, Math.min(36, Math.round(Number(months) || 12)));
  const base = { modelled: true, kind, amountLocal: amount, months: term };
  const gate = formGate(S);
  if (!rule)
    return { ...base, ok: false, words: kind === 'logbook'
      ? `Logbook loans do not exist in ${getCountry(S.country).name} in this model: no lender here takes ownership papers on your car for a small loan. A bank loan, hire purchase or debt advice are the honest doors.`
      : `Doorstep lending does not exist in ${getCountry(S.country).name} in this model: no licensed collector calls at the door here. A bank loan or debt advice are the honest doors.` };
  if (S.year < rule.from)
    return { ...base, ok: false, words: `${name}s do not exist here in ${S.year} (modelled; from about ${rule.from}).` };
  if (gate) return { ...base, ok: false, words: gate };
  if ((S.money?.loans || []).some(l => l.purpose === `${kind}_loan` && num(l.balance) > 0))
    return { ...base, ok: false, words: `A ${name.toLowerCase()} already stands. One at a time (modelled): high-cost loans never stack.` };
  const cf = ensureCreditFile(S);
  if (cf.lastHighCostAbs && absMonth(S) - cf.lastHighCostAbs < 3)
    return { ...base, ok: false, words: `You took high-cost credit within the last 3 months (modelled cooldown). Borrowing again to clear the last loan is the loop this stops.` };
  const capLocal = Math.round(rentM(S) * rule.maxRentMonths);
  if (!(amount > 0) || amount > capLocal)
    return { ...base, ok: false, capLocal, words: `${name}s here are capped at ${formatMoney(capLocal, S.country)} (modelled, ${rule.maxRentMonths} months of modest rent).` };
  const annualRate = rule.capApr;
  let monthlyLocal = loanMonthlyPayment(amount, annualRate, term / 12);
  let totalLocal = monthlyLocal * term;
  const totalCap = amount * HIGH_COST_TOTAL_CAP_MULT;
  if (totalLocal > totalCap) {
    totalLocal = totalCap;
    monthlyLocal = Math.ceil(totalLocal / term);
  }
  const approval = bankLoanApproval(S, { monthlyLocal, amountLocal: amount });
  const budgetOk = monthlyLocal <= Math.max(approval.maxMonthlyLocal, Math.floor(creditIncomeLocal(S) * 0.25))
    && approval.residualLocal >= -monthlyLocal;
  const instalment = instalmentAffordability(S, monthlyLocal, totalLocal - monthlyLocal);
  const ok = budgetOk && instalment.ok;
  return { ...base, ok, capLocal, annualRate, monthlyLocal, totalLocal, approval,
    words: `${name}: ${formatMoney(amount, S.country)} over ${term} months at a capped ${(annualRate * 100).toFixed(0)}% a year (modelled), ${formatMoney(monthlyLocal, S.country)} a month, ${formatMoney(totalLocal, S.country)} in all — never more than twice what you borrowed, fees included (modelled cap). ${kind === 'logbook' ? 'The lender holds your car ownership papers: miss 2 payments and the car is taken and auctioned, shortfall still owed, surplus returned.' : 'A collector calls weekly for the payment (modelled monthly here); missed payments take the usual fee and file entry.'}${searchWords(S)}${ok ? '' : ' ' + (instalment.ok ? 'That payment does not fit the budget the bank reads (modelled). Borrow less.' : instalment.words)}` };
}
export function logbookLoanQuote(S, carId, amountLocal, months = 12) {
  const q = highCostQuote(S, 'logbook', amountLocal, months);
  const car = (S.cars || []).find(c => c.id === carId) || (S.cars || [])[0];
  if (!q.ok) return q;
  if (!car) return { ...q, ok: false, words: 'A logbook loan needs a car you own outright: the lender holds its ownership papers (modelled). You hold no car to pledge.' };
  if ((S.money?.loans || []).some(l => l.carId === car.id && num(l.balance) > 0))
    return { ...q, ok: false, words: `Your ${car.name} already stands behind a loan. One pledge per car (modelled).` };
  const valueLocal = Math.max(0, Math.round(carValueInPlayerMoney(S, car)));
  const valueCap = Math.floor(valueLocal * 0.5);
  if (q.amountLocal > valueCap)
    return { ...q, ok: false, carId: car.id, valueLocal, valueCap,
      words: `Against your ${car.name}, worth about ${formatMoney(valueLocal, S.country)}, a logbook lender advances at most half (modelled): ${formatMoney(valueCap, S.country)}.` };
  return { ...q, carId: car.id, carName: car.name, valueLocal, valueCap,
    words: q.words + ` Pledged: your ${car.name}, worth about ${formatMoney(valueLocal, S.country)}; you keep driving it while payments land.` };
}
export function takeLogbookLoan(S, carId, amountLocal, months = 12) {
  const q = logbookLoanQuote(S, carId, amountLocal, months);
  if (!q.ok) return { ok: false, msg: q.words };
  recordCreditSearch(S, 'Logbook loan application');
  ensureCreditFile(S).lastHighCostAbs = absMonth(S);
  const loan = bookLoan(S, { label: `Logbook loan on ${q.carName}`, purpose: 'logbook_loan',
    balance: q.totalLocal, monthlyPayment: q.monthlyLocal, annualRate: 0, flatMarkup: true,
    remainingMonths: q.months, carId: q.carId, principalLocal: q.amountLocal });
  walletMove(S, q.amountLocal, 'Logbook loan received (modelled)', 'bank');
  recordJournal(S, `Logbook loan taken: ${formatMoney(q.amountLocal, S.country)} received against your ${q.carName}, ${formatMoney(q.monthlyLocal, S.country)} a month, ${formatMoney(q.totalLocal, S.country)} in all (modelled). Miss 2 payments and the car is taken.`, 'money');
  return { ok: true, loan, quote: q, msg: `Logbook loan received: ${formatMoney(q.amountLocal, S.country)} (modelled). Your ${q.carName} stands behind it.` };
}
export const doorstepLoanQuote = (S, amountLocal, months = 12) => highCostQuote(S, 'doorstep', amountLocal, months);
export function takeDoorstepLoan(S, amountLocal, months = 12) {
  const q = doorstepLoanQuote(S, amountLocal, months);
  if (!q.ok) return { ok: false, msg: q.words };
  recordCreditSearch(S, 'Doorstep loan application');
  ensureCreditFile(S).lastHighCostAbs = absMonth(S);
  const loan = bookLoan(S, { label: 'Doorstep loan', purpose: 'doorstep_loan',
    balance: q.totalLocal, monthlyPayment: q.monthlyLocal, annualRate: 0, flatMarkup: true,
    remainingMonths: q.months, principalLocal: q.amountLocal });
  walletMove(S, q.amountLocal, 'Doorstep loan received (modelled)', 'bank');
  recordJournal(S, `Doorstep loan taken: ${formatMoney(q.amountLocal, S.country)} received at the door, ${formatMoney(q.monthlyLocal, S.country)} a month, ${formatMoney(q.totalLocal, S.country)} in all (modelled cap).`, 'money');
  return { ok: true, loan, quote: q, msg: `Doorstep loan received: ${formatMoney(q.amountLocal, S.country)} (modelled).` };
}

/* BNPL credit-file reporting: era-gated. Before the reporting era a
   missed split still costs the late fee and score points the
   weak29-D owner names, but no file entry stands. */
export function bnplReportingQuote(S) {
  const profile = creditEnforcementProfile(S.country);
  const reporting = S.year >= profile.bnplReportFrom && bureauOpen(S);
  return { reporting, from: profile.bnplReportFrom,
    words: reporting
      ? `Buy now, pay later plans are reported to ${profile.bureauName} here since about ${profile.bnplReportFrom} (modelled): a missed split stands on your credit file beside the late fee and score fall, and a plan paid clean stands as settled.`
      : `Buy now, pay later plans are not reported to a credit file here in ${S.year} (modelled; reporting starts around ${profile.bnplReportFrom}). A missed split still costs the late fee and score points, but no file entry stands yet.` };
}

/* Direct debit: a mandate on a standing loan. The guarantee refunds
   any amount taken above the scheduled payment, exact. A returned
   payment fee is bounded at the modelled cap, never the open-ended
   late fee. */
export function returnedPaymentFeeLocal(S, loan) {
  const profile = creditEnforcementProfile(S.country);
  const cap = feeFloorLocal(S, stampRecordCountry(S, loan || {}), profile.returnedFeeUsd);
  const share = Math.round(num(loan?.monthlyPayment) * 0.05);
  return Math.max(1, Math.min(cap, Math.max(share, 1)));
}
export function directDebitQuote(S, loanId) {
  ensureCreditFile(S);
  const profile = creditEnforcementProfile(S.country);
  const loan = (S.money?.loans || []).find(l => l.id === loanId);
  if (!loan || num(loan.balance) <= 0) return { ok: false, words: 'That debt is not standing any more.' };
  if (S.year < profile.ddFrom)
    return { ok: false, words: `${profile.ddName} does not exist here in ${S.year} (modelled; from about ${profile.ddFrom}). Payments are made by hand until then.` };
  const fee = returnedPaymentFeeLocal(S, loan);
  return { ok: true, loan, returnedFeeLocal: fee, name: profile.ddName,
    words: loan.directDebit
      ? `${loan.label} is paid by ${profile.ddName} (modelled): ${formatMoney(num(loan.monthlyPayment), stampRecordCountry(S, loan))} a month leaves on its own. The guarantee refunds any amount taken above the scheduled payment, exact, on claim. A returned payment (not enough money) costs a bounded fee of ${formatMoney(fee, stampRecordCountry(S, loan))} (modelled cap), never an open-ended charge.`
      : `Pay ${loan.label} by ${profile.ddName} (modelled): ${formatMoney(num(loan.monthlyPayment), stampRecordCountry(S, loan))} a month leaves on its own, so a forgotten month cannot happen. The guarantee refunds any amount taken above the scheduled payment, exact, on claim. A returned payment (not enough money) costs a bounded fee of ${formatMoney(fee, stampRecordCountry(S, loan))} (modelled cap).` };
}
export function setDirectDebit(S, loanId, on = true) {
  const q = directDebitQuote(S, loanId);
  if (!q.ok) return { ok: false, msg: q.words };
  q.loan.directDebit = !!on;
  const msg = on
    ? `${q.loan.label} now pays by ${q.name} (modelled): ${formatMoney(num(q.loan.monthlyPayment), stampRecordCountry(S, q.loan))} a month, guarantee and bounded returned-payment fee of ${formatMoney(q.returnedFeeLocal, stampRecordCountry(S, q.loan))} named.`
    : `${q.loan.label} no longer pays by ${q.name} (modelled). Payments are by hand again.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function claimDirectDebitGuarantee(S, loanId) {
  ensureCreditFile(S);
  const loan = (S.money?.loans || []).find(l => l.id === loanId);
  const taken = loan?.lastDdTaken;
  if (!loan || !taken) return { ok: false, msg: 'No direct debit has been taken on that debt, so there is nothing for the guarantee to refund (modelled).' };
  const excess = Math.round(num(taken.amountLocal) - num(taken.scheduledLocal));
  if (excess <= 0)
    return { ok: false, msg: `The last ${creditEnforcementProfile(S.country).ddName} on ${loan.label} took the scheduled ${formatMoney(num(taken.scheduledLocal), stampRecordCountry(S, loan))} exactly (modelled), so the guarantee has nothing to refund.` };
  const excessHousehold = householdAmount(S, excess, stampRecordCountry(S, loan));
  loan.balance = Math.round(num(loan.balance) + excess);
  loan.lastDdTaken = null;
  walletMove(S, excessHousehold, `Direct debit guarantee refund: ${loan.label} (modelled)`, 'bank');
  recordJournal(S, `Direct debit guarantee paid (modelled): ${formatMoney(excess, stampRecordCountry(S, loan))} taken above the scheduled payment on ${loan.label} came back to you exact, and the balance stands where the scheduled payment left it.`, 'money');
  return { ok: true, refundedLocal: excess, msg: `Guarantee refund paid: ${formatMoney(excess, stampRecordCountry(S, loan))} back exact (modelled).` };
}

/* ---------- monthly tick (called once, inside the settlement) ---------- */
export function tickCreditEnforcementMonth(S) {
  if (!S?.money || (Number(S.player?.age) || 0) < 18) return null;
  const cf = ensureCreditFile(S);
  const now = absMonth(S);
  const profile = creditEnforcementProfile(S.country);
  /* Disputes answer within a month, against the real debt. */
  for (const d of cf.disputes) {
    if (d.status !== 'open' || d.openedAbs >= now) continue;
    const e = cf.entries.find(x => x.id === d.entryId);
    if (!e) { d.status = 'closed'; continue; }
    if (entryMatchesReality(S, e)) {
      d.status = 'upheld';
      recordJournal(S, `The bureau answered your dispute (modelled): "${e.label}" matches the real debt, so the entry stands. Your own note can sit beside it on the file.`, 'money');
    } else {
      d.status = 'removed';
      e.status = 'removed';
      const back = -Math.min(0, e.scoreDelta);
      if (back > 0) adjustCreditScore(S, back);
      recordJournal(S, `The bureau answered your dispute (modelled): "${e.label}" did not match the real debt, so the entry is removed${back ? ` and ${back} points came back` : ''}.`, 'money');
    }
  }
  /* Breathing space ends: payments resume where they left off. */
  if (cf.breathing && now >= cf.breathing.untilAbs) {
    const name = cf.breathing.name;
    cf.breathing = null;
    recordJournal(S, `${name} ended (modelled). Interest, fees and payments on your consumer debts resume where they left off; nothing was forgiven by the pause.`, 'money');
  }
  const paused = breathingActive(S) ? 'breathing space' : vulnerabilityPause(S);
  const removeLoans = new Set();
  for (const loan of [...(S.money.loans || [])]) {
    if (num(loan.balance) <= 0) continue;
    const loanCountry = stampRecordCountry(S, loan);
    /* Guarantor called: exact balance, relationship cost, recovery
       claim back on the player. Once, because the loan then ends. */
    if (loan.purpose === 'guarantor_loan' && num(loan.missedMonths) >= GUARANTOR_CALL_MISSES
        && !loan.guarantorPaid) {
      loan.guarantorPaid = true;
      const p = S.people?.[loan.guarantorPersonId];
      const exact = Math.round(num(loan.balance));
      const exactHousehold = householdAmount(S, exact, loanCountry);
      if (p) {
        p.career ??= {};
        const guarantorCountry = p.residenceCountry || S.country;
        p.career.savingsLocal = (Number(p.career.savingsLocal) || 0)
          - Math.round(convertCurrency(exactHousehold, S.country, guarantorCountry, S.year));
        rememberDeed(S, p, 'refused_help',
          `They paid ${formatMoney(exact, loanCountry)} when your guarantor loan was called after missed payments.`,
          { affection: -12, trust: -14, resentment: 12 });
        const fm = ensureFamilyMoneyRecovery(S);
        fm.loans.push({ id: nextId(S, 'famloan'), personId: p.id, direction: 'owed_to_player',
          kind: 'recovery', principal: exactHousehold, balance: exactHousehold,
          monthlyPay: Math.max(1, Math.ceil(exactHousehold / 24)), annualRate: 0,
          termMonths: 24, monthsPaid: 0, missed: 0, totalMissed: 0, country: S.country,
          status: 'open', outcome: null, startAbs: now, closedAbs: null, forgivenAsked: false });
      }
      adjustCreditScore(S, -30);
      recordCreditEntry(S, { kind: 'default', label: `${loan.label} called on the guarantor`,
        amountLocal: exact, country: loanCountry, scoreDelta: -30, refId: loan.id });
      cf.lastGuarantorCalledAbs = now;
      removeLoans.add(loan.id);
      recordJournal(S, `The guarantor loan was called after ${GUARANTOR_CALL_MISSES} missed payments (modelled): ${p ? `${p.firstName} paid` : 'your guarantor paid'} the exact ${formatMoney(exact, loanCountry)} left. Your credit score fell 30 points, the relationship took the hit, and you now owe ${p ? p.firstName : 'them'} that money back interest-free over 24 months.`, 'money');
      continue;
    }
    /* Hire purchase repossession, with the protected fraction. */
    if (loan.purpose === 'hire_purchase') {
      loan.hpPaidLocal = Math.max(num(loan.hpPaidLocal),
        Math.max(0, num(loan.hpTotalLocal) - num(loan.balance)));
      if (num(loan.missedMonths) >= HP_REPO_MISSES && !loan.hpResolved) {
        const paidFraction = num(loan.hpTotalLocal) > 0
          ? num(loan.hpPaidLocal) / num(loan.hpTotalLocal) : 0;
        if (paidFraction >= profile.hp.protectedFraction) {
          if (!loan.hpCourtOrder) {
            loan.hpCourtOrder = true;
            loan.inCollections = true;
            recordCreditEntry(S, { kind: 'judgment', label: `Court judgment: ${loan.label}`,
              amountLocal: num(loan.balance), country: loanCountry, scoreDelta: 0, refId: loan.id });
            recordJournal(S, `You have paid ${Math.round(paidFraction * 100)}% of ${loan.hpLabel} (modelled protected fraction ${Math.round(profile.hp.protectedFraction * 100)}%), so it cannot simply be repossessed: a court order stands instead, the item stays with you, and the ${formatMoney(num(loan.balance), loanCountry)} balance is pursued in collections.`, 'money');
          }
        } else {
          loan.hpResolved = true;
          const inv = (S.inventory || []).find(i => i.id === loan.hpItemInvId);
          const valueLocal = inv ? num(inv.valueLocal) : num(loan.hpCashPriceLocal);
          const auctionHousehold = Math.round(householdAmount(S, valueLocal, loanCountry) * 0.7);
          const auctionNative = Math.round(convertCurrency(auctionHousehold, S.country, loanCountry, S.year));
          S.inventory = (S.inventory || []).filter(i => i.id !== loan.hpItemInvId);
          const owed = Math.round(num(loan.balance));
          loan.balance = Math.max(0, owed - auctionNative);
          const surplus = Math.max(0, auctionHousehold - householdAmount(S, owed, loanCountry));
          if (surplus > 0) walletMove(S, surplus, `Hire-purchase auction surplus: ${loan.hpLabel} (modelled)`, 'bank');
          adjustCreditScore(S, -30);
          recordCreditEntry(S, { kind: 'default', label: `${loan.label} repossessed`,
            amountLocal: owed, country: loanCountry, scoreDelta: -30, refId: loan.id });
          recordJournal(S, `${loan.hpLabel} was repossessed after ${HP_REPO_MISSES} missed hire-purchase payments (modelled): auction recovered ${formatMoney(auctionHousehold, S.country)}.${loan.balance > 0 ? ` ${formatMoney(loan.balance, loanCountry)} remains owed in collections.` : ' The balance is cleared.'}${surplus > 0 ? ' Surplus returned to you.' : ''}`, 'money');
          if (loan.balance > 0) { loan.inCollections = true; loan.missedMonths = 0; }
          else removeLoans.add(loan.id);
          continue;
        }
      }
    }
    /* Logbook car taken after 2 misses. */
    if (loan.purpose === 'logbook_loan' && num(loan.missedMonths) >= 2 && !loan.logbookResolved) {
      loan.logbookResolved = true;
      const car = (S.cars || []).find(c => c.id === loan.carId);
      const auctionHousehold = car ? Math.round(carValueInPlayerMoney(S, car) * 0.7) : 0;
      const auctionNative = Math.round(convertCurrency(auctionHousehold, S.country, loanCountry, S.year));
      if (car) S.cars = S.cars.filter(c => c.id !== car.id);
      const owed = Math.round(num(loan.balance));
      loan.balance = Math.max(0, owed - auctionNative);
      const surplus = Math.max(0, auctionHousehold - householdAmount(S, owed, loanCountry));
      if (surplus > 0) walletMove(S, surplus, `Logbook auction surplus: ${car?.name || 'car'} (modelled)`, 'bank');
      adjustCreditScore(S, -30);
      recordCreditEntry(S, { kind: 'default', label: `${loan.label} car taken`,
        amountLocal: owed, country: loanCountry, scoreDelta: -30, refId: loan.id });
      recordJournal(S, `The logbook lender took your ${car?.name || 'car'} after 2 missed payments (modelled): auction recovered ${formatMoney(auctionHousehold, S.country)}.${loan.balance > 0 ? ` ${formatMoney(loan.balance, loanCountry)} remains owed in collections.` : ' The balance is cleared.'}${surplus > 0 ? ' Surplus returned to you.' : ''}`, 'money');
      if (loan.balance > 0) { loan.inCollections = true; loan.missedMonths = 0; }
      else removeLoans.add(loan.id);
      continue;
    }
    /* Enforcement ladder on collections debts. A pause or a paying
       attachment order stops stage fees and sale: one recovery
       route at a time, beside the collections owner. */
    /* A month paid on the plan stops the ladder: stage fees land
       only while the debt stands unpaid (missed streak running). */
    if (!loan.inCollections || paused || num(loan.missedMonths) === 0) continue;
    const attach = loan.attachmentOrder ? attachmentQuote(S, loan.id) : null;
    const payingByAttachment = !!(attach && attach.deductionLocal > 0);
    if (!loan.attachmentOrder && (Number(loan.collectionsMonths) || 0) >= 12) {
      const q = attachmentQuote(S, loan.id);
      if (q.ok) {
        loan.attachmentOrder = true;
        recordJournal(S, `A court attachment of earnings order now stands on ${loan.label} (modelled): ${formatMoney(q.deductionLocal, S.country)} a month from your pay, protected floor ${formatMoney(q.floorLocal, S.country)} kept whole, and no cash garnish beside it.`, 'money');
        continue;
      }
    }
    if (payingByAttachment) continue;
    loan.enforcementStagesPaid ??= [];
    const stage = enforcementStageFor(loan);
    if (stage && !loan.enforcementStagesPaid.includes(stage.id)) {
      const fee = enforcementFeeLocal(S, stage.id);
      const feeNative = Math.round(convertCurrency(fee, S.country, loanCountry, S.year));
      loan.enforcementStagesPaid.push(stage.id);
      loan.enforcementFeesLocal = enforcementFeesOwed(loan) + feeNative;
      recordLedgerEntry(S, householdAmount(S, feeNative, loanCountry),
        `Enforcement ${stage.name} fee: ${loan.label} (modelled)`, 'debt', 'loan',
        householdAmount(S, num(loan.balance) + loan.enforcementFeesLocal, loanCountry));
      if (stage.id === 'compliance')
        recordCreditEntry(S, { kind: 'judgment', label: `Court judgment: ${loan.label}`,
          amountLocal: num(loan.balance), country: loanCountry, scoreDelta: 0, refId: loan.id });
      if (stage.id === 'visit' && !loan.controlledGoods)
        loan.controlledGoods = controlledGoods(S, loan);
      recordJournal(S, stage.id === 'compliance'
        ? `A court judgment stands on ${loan.label} (modelled): the ${profile.agent} compliance stage fee of ${formatMoney(fee, S.country)} stands beside the frozen balance, once. Paying, an attachment order, breathing space or a vulnerability pause stops the ladder here.`
        : stage.id === 'visit'
          ? `The ${profile.agent} visited over ${loan.label} (modelled): enforcement fee ${formatMoney(fee, S.country)} stands beside the frozen balance, once${loan.controlledGoods?.length ? `, and controlled goods were listed: ${loan.controlledGoods.map(g => g.name).join(', ')}. Basics are exempt. Paying or an attachment order stops the sale` : ', and no goods above the exempt basics were listed'}.`
          : `The sale stage on ${loan.label} added a ${formatMoney(fee, S.country)} fee beside the frozen balance (modelled, once).`, 'money');
    }
    if (stage?.id === 'sale' && loan.controlledGoods?.length && !loan.controlledGoodsSold) {
      loan.controlledGoodsSold = true;
      const goods = loan.controlledGoods;
      const proceedsHousehold = goods.reduce((n, g) => n + g.auctionLocal, 0);
      const proceedsNative = Math.round(convertCurrency(proceedsHousehold, S.country, loanCountry, S.year));
      const ids = new Set(goods.map(g => g.id));
      S.inventory = (S.inventory || []).filter(i => !ids.has(i.id));
      const owed = Math.round(num(loan.balance)) + enforcementFeesOwed(loan);
      const feesPaid = Math.min(enforcementFeesOwed(loan), proceedsNative);
      loan.enforcementFeesLocal = enforcementFeesOwed(loan) - feesPaid;
      loan.balance = Math.max(0, Math.round(num(loan.balance)) - (proceedsNative - feesPaid));
      const surplus = Math.max(0, proceedsHousehold - householdAmount(S, owed, loanCountry));
      if (surplus > 0) walletMove(S, surplus, `Controlled goods sale surplus: ${loan.label} (modelled)`, 'bank');
      recordJournal(S, `Controlled goods were sold over ${loan.label} (modelled): ${goods.map(g => g.name).join(', ')} brought ${formatMoney(proceedsHousehold, S.country)} at auction, fees paid first.${loan.balance > 0 ? ` ${formatMoney(loan.balance, loanCountry)} is still owed; the sale does not forgive the rest.` : ' The debt is cleared.'}${surplus > 0 ? ' Surplus returned to you.' : ''}`, 'money');
      if (loan.balance <= 0 && !convertEnforcementFees(loan)) removeLoans.add(loan.id);
    }
  }
  if (removeLoans.size)
    S.money.loans = (S.money.loans || []).filter(l => !removeLoans.has(l.id));
  /* Final hire-purchase payment landed in the settlement: ownership
     passes, the seller's flag comes off, said once. */
  for (const inv of S.inventory || []) {
    if (inv.hpPlanId && !(S.money.loans || []).some(l => l.id === inv.hpPlanId && num(l.balance) > 0)) {
      delete inv.hpPlanId;
      recordJournal(S, `The final hire-purchase payment on ${inv.name} landed (modelled). It is yours now, outright.`, 'money');
    }
  }
  return { paused };
}
/* The recovery claim rides familyMoney's own record shape, so its
   monthly tick collects it like every other kin recovery. */
function ensureFamilyMoneyRecovery(S) {
  S.money.familyMoney ??= { loans: [], guarantees: [], support: [],
    lastClosedAbsByPerson: {}, lastBadAbsByPerson: {}, refusedGuaranteeAbsByPerson: {}, lastTickAbs: null };
  if (!Array.isArray(S.money.familyMoney.loans)) S.money.familyMoney.loans = [];
  return S.money.familyMoney;
}

/* ---------- summary, render, action ---------- */
export function creditEnforcementSummary(S) {
  const cf = ensureCreditFile(S);
  const report = creditFileReport(S);
  const advice = debtAdviceQuote(S);
  const breathing = breathingQuote(S);
  const collections = (S.money?.loans || []).filter(l => l.inCollections && num(l.balance) > 0);
  const wishlist = (S.shopWishlist || [])[0];
  const hp = wishlist ? hirePurchaseQuote(S, { label: wishlist.name,
    priceLocal: Math.max(1, Math.round(Number(wishlist.priceLocal ?? wishlist.price) || rentM(S) * 3)),
    itemInvId: null }) : null;
  const guarantor = guarantorLoanQuote(S, null, rentM(S) * 3, 24);
  const logbook = logbookLoanQuote(S, null, rentM(S) * 2, 12);
  const doorstep = doorstepLoanQuote(S, rentM(S), 12);
  return { cf, report, advice, breathing, collections,
    enforcement: collections.map(l => enforcementQuote(S, l.id)),
    attachment: collections.map(l => attachmentQuote(S, l.id)),
    hp, guarantor, logbook, doorstep, bnpl: bnplReportingQuote(S),
    loans: (S.money?.loans || []).filter(l => num(l.balance) > 0) };
}
export function renderCreditEnforcementHtml(S, esc) {
  if ((Number(S.player?.age) || 0) < 18) return '';
  const sum = creditEnforcementSummary(S);
  const btn = (kind, id, label, ok = true) =>
    `<button class="btn btn-sm" data-action="credit-enf" data-kind="${esc(kind)}" data-id="${esc(id || '')}" ${ok ? '' : 'disabled'}>${esc(label)}</button>`;
  return `<details class="card card-elevated tap-section" data-panel="fin-credit-file">
    <summary><span>Credit file, debt advice &amp; enforcement</span><span class="hud-pill mono">Score: ${sum.report.score}</span></summary>
    <p class="muted">${esc(sum.report.words)}</p>
    ${sum.report.entries.map(e => `<div class="muted">• ${esc(e.label)} — ${esc(e.status)}, ${e.scoreDelta > 0 ? '+' : ''}${e.scoreDelta} points ${btn('dispute', e.id, 'Dispute this entry (free, modelled)')} ${btn('notice', e.id, 'Add my note beside it')}</div>`).join('')}
    <p class="muted">${esc(sum.advice.words)}</p>
    ${sum.advice.ok ? `<div class="ui-cluster">${btn('advice', '', 'Take free debt advice (modelled)')}</div>` : ''}
    <p class="muted">${esc(sum.breathing.words)}</p>
    ${sum.breathing.ok ? `<div class="ui-cluster">${btn('breathing', '', `Start ${sum.breathing.name}`)}</div>` : ''}
    ${sum.enforcement.map((q, i) => `<p class="muted">${esc(q.words)}</p><p class="muted">${esc(sum.attachment[i].words)}</p>${sum.attachment[i].ok && !q.loan.attachmentOrder ? `<div class="ui-cluster">${btn('attachment', q.loan.id, `Agree attachment of earnings · ${formatMoney(sum.attachment[i].deductionLocal, S.country)}/mo (modelled)`)}</div>` : ''}`).join('')}
    <p class="muted">${esc(sum.bnpl.words)}</p>
    ${sum.hp ? `<p class="muted">${esc(sum.hp.words)}</p>${sum.hp.ok ? `<div class="ui-cluster">${btn('hp', '', `Start hire purchase · deposit ${formatMoney(sum.hp.depositLocal, S.country)} (modelled)`)}</div>` : ''}` : '<p class="muted">Hire purchase is priced on a real item: save an item to your wishlist in the Shop and its hire-purchase quote stands here (modelled). The seller owns the item until the final payment.</p>'}
    <p class="muted">${esc(sum.guarantor.words)}</p>
    ${sum.guarantor.ok ? `<div class="ui-cluster">${btn('guarantor', sum.guarantor.personId, `Take guarantor loan · ${formatMoney(sum.guarantor.amountLocal, S.country)} (modelled)`)}</div>` : ''}
    <p class="muted">${esc(sum.logbook.words)}</p>
    ${sum.logbook.ok ? `<div class="ui-cluster">${btn('logbook', sum.logbook.carId, `Take logbook loan · ${formatMoney(sum.logbook.amountLocal, S.country)} (modelled)`)}</div>` : ''}
    <p class="muted">${esc(sum.doorstep.words)}</p>
    ${sum.doorstep.ok ? `<div class="ui-cluster">${btn('doorstep', '', `Take doorstep loan · ${formatMoney(sum.doorstep.amountLocal, S.country)} (modelled)`)}</div>` : ''}
    ${sum.loans.map(l => { const dd = directDebitQuote(S, l.id); return `<p class="muted">${esc(dd.words)}</p><div class="ui-cluster">${dd.ok ? btn('dd', l.id, l.directDebit ? 'Stop direct debit (modelled)' : 'Pay by direct debit (modelled)') : ''}${l.lastDdTaken ? btn('dd-claim', l.id, 'Claim direct debit guarantee (modelled)') : ''}</div>`; }).join('')}
  </details>`;
}
export function creditEnforcementAction(S, kind, id) {
  const sum = () => creditEnforcementSummary(S);
  switch (kind) {
    case 'advice': return takeDebtAdvice(S);
    case 'breathing': return startBreathingSpace(S);
    case 'dispute': return disputeCreditEntry(S, id);
    case 'notice': return addNoticeOfCorrection(S, id);
    case 'attachment': return agreeAttachment(S, id);
    case 'hp': { const q = sum().hp; return q ? startHirePurchase(S, { label: q.label, priceLocal: q.priceLocal, months: q.months }) : { ok: false, msg: 'Save an item to your wishlist first; hire purchase is priced on the item (modelled).' }; }
    case 'guarantor': { const q = sum().guarantor; return takeGuarantorLoan(S, id || q.personId, q.amountLocal, q.months); }
    case 'logbook': { const q = sum().logbook; return takeLogbookLoan(S, id || q.carId, q.amountLocal, q.months); }
    case 'doorstep': { const q = sum().doorstep; return takeDoorstepLoan(S, q.amountLocal, q.months); }
    case 'dd': { const loan = (S.money?.loans || []).find(l => l.id === id); return setDirectDebit(S, id, !loan?.directDebit); }
    case 'dd-claim': return claimDirectDebitGuarantee(S, id);
    default: return { ok: false, msg: 'That credit action is not known.' };
  }
}
