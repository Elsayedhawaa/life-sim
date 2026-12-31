/* Weak32-B — consumer/worker redress depth: ONE owner.
 *
 * Audit (2026-12-23, base weak31 fa3c47de, grep-verified by the
 * parent): "ombudsman" in 0 files, "class action" in 0,
 * "whistleblow" in 1, "mediation" in 7 thin places (a marriage
 * fee and a neighbour-noise button). A bank, energy firm, phone
 * company or health insurer could overcharge with no complaint
 * road past the firm itself; a mass harm (bank fees, a data
 * breach, emissions) never reached the player as one of thousands;
 * seeing wrongdoing at work had no protected-disclosure choice;
 * and a neighbour, family or workplace row had no priced mediation
 * against a priced court alternative.
 *
 * This module owns S.redress and every quote, so the button, the
 * charge and the journal cannot disagree: each action charges or
 * pays exactly its quote function, and every conditional figure a
 * quote prints (award if upheld, payout if the class case settles,
 * tribunal award if detriment is proved, mediation settlement if
 * it settles, court recovery if won) is locked on the record at
 * quote time and paid to the unit, or not paid at all.
 *
 * Everything priced or ruled here is MODELLED and labelled so on
 * screen: which ombudsman routes exist in which country from which
 * year, the firm-first wait, time limits, award caps, uphold
 * rates, opt-in/opt-out class regimes, funding deductions, waits,
 * whistleblower protection strength and the one modelled reward
 * road (USA accounts fraud after 2011), mediation fees and success
 * rates, and court fees. The shapes are real (firm first, then a
 * free ombudsman; small per-person class payouts after a funding
 * cut and years of waiting; protection for a reasonable belief,
 * none for knowing exaggeration; a binding mediated settlement);
 * no figure is a statute and no body is named as law.
 *
 * No farming: a grievance is money already taken, recovered at
 * most once and never beside a chargeback, bank recovery or court
 * claim on the same loss; repeat ombudsman filings are capped;
 * one open matter per road; generation cooldowns on every road;
 * class payouts are the small per-person share, never the headline
 * sum; a whistleblower reward exists only on the one modelled
 * road; mediation compromise pays part of the stake, not all.
 */
import { ensureExtendedState, recordJournal, walletMove, nextId } from '../core/schema.js';
import { clamp, rand, chance } from '../core/rng.js';
import { formatMoney } from '../data/countries.js';
import { eraUsdCost, eraSalary } from '../data/economy.js';
import { getCountry } from '../data/countries.js';
import { isInJail } from './jail.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
export const redressAbsMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const redressMonthWords = abs => `${MONTHS[((abs - 1) % 12 + 12) % 12]} ${Math.floor((abs - 1) / 12)}`;
const money = (S, n) => formatMoney(round(n), S.country);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pct = x => `${Math.round(x * 100)}%`;

/* ---- Modelled 18-country table (labelled modelled on screen) ----
   routes: first modelled year each ombudsman-style road exists,
   null = no such road modelled there (court or regulator only).
   binding: the decision binds the firm if the player accepts it;
   where false it is a regulator complaint or a recommendation the
   firm usually follows, and the screen says which. capUsd: award
   cap. uphold: base uphold rate before the case's own evidence.
   firmWait: months the firm gets first (2 = the 8-week shape).
   ombWindow: months after the firm's final answer to go further.
   classRegime: opt-out | opt-in | limited (associations/courts
   only, joined by signing up) — fundingPct is taken off the top.
   whistleProtect: 0..1 strength once whistleFrom is reached;
   before it, protection is modelled at 40% of that. reward: the
   one modelled reward road. mediationUsd: whole session fee
   before the split; mediationSuccess before the dispute's facts. */
export const REDRESS_RULES = {
  egy: { routes: { financial: 2006, energy: 2015, telecom: 2003, health: null }, binding: false, capUsd: 5000, uphold: 0.35, firmWait: 1, ombWindow: 12, classRegime: 'limited', classFrom: 2018, fundingPct: 20, classWait: 48, whistleFrom: 2014, whistleProtect: 0.30, reward: false, mediationUsd: 60, mediationSuccess: 0.55 },
  sau: { routes: { financial: 2019, energy: 2020, telecom: 2018, health: null }, binding: true, capUsd: 50000, uphold: 0.40, firmWait: 1, ombWindow: 12, classRegime: 'opt-in', classFrom: 2019, fundingPct: 20, classWait: 36, whistleFrom: 2019, whistleProtect: 0.35, reward: false, mediationUsd: 300, mediationSuccess: 0.55 },
  uae: { routes: { financial: 2023, energy: 2020, telecom: 2015, health: null }, binding: true, capUsd: 50000, uphold: 0.40, firmWait: 1, ombWindow: 12, classRegime: 'limited', classFrom: 2022, fundingPct: 25, classWait: 36, whistleFrom: 2020, whistleProtect: 0.30, reward: false, mediationUsd: 400, mediationSuccess: 0.50 },
  gbr: { routes: { financial: 1981, energy: 2006, telecom: 2003, health: 1996 }, binding: true, capUsd: 400000, uphold: 0.40, firmWait: 2, ombWindow: 6, classRegime: 'opt-out', classFrom: 2015, fundingPct: 25, classWait: 36, whistleFrom: 1999, whistleProtect: 0.80, reward: false, mediationUsd: 500, mediationSuccess: 0.70 },
  usa: { routes: { financial: 2011, energy: 1970, telecom: 1980, health: 1990 }, binding: false, capUsd: 25000, uphold: 0.30, firmWait: 1, ombWindow: 12, classRegime: 'opt-out', classFrom: 1966, fundingPct: 33, classWait: 36, whistleFrom: 1989, whistleProtect: 0.75, reward: true, mediationUsd: 600, mediationSuccess: 0.65 },
  deu: { routes: { financial: 1992, energy: 2011, telecom: 2005, health: null }, binding: false, capUsd: 100000, uphold: 0.45, firmWait: 2, ombWindow: 12, classRegime: 'opt-in', classFrom: 2018, fundingPct: 0, classWait: 48, whistleFrom: 2023, whistleProtect: 0.70, reward: false, mediationUsd: 450, mediationSuccess: 0.65 },
  can: { routes: { financial: 1996, energy: 2005, telecom: 2007, health: 1975 }, binding: false, capUsd: 100000, uphold: 0.40, firmWait: 2, ombWindow: 12, classRegime: 'opt-out', classFrom: 1992, fundingPct: 30, classWait: 42, whistleFrom: 2005, whistleProtect: 0.60, reward: false, mediationUsd: 500, mediationSuccess: 0.65 },
  aus: { routes: { financial: 1990, energy: 1998, telecom: 1993, health: 1993 }, binding: true, capUsd: 350000, uphold: 0.45, firmWait: 1, ombWindow: 12, classRegime: 'opt-out', classFrom: 1992, fundingPct: 25, classWait: 36, whistleFrom: 2013, whistleProtect: 0.70, reward: false, mediationUsd: 450, mediationSuccess: 0.70 },
  nld: { routes: { financial: 2007, energy: 2005, telecom: 2005, health: 2016 }, binding: true, capUsd: 100000, uphold: 0.45, firmWait: 2, ombWindow: 12, classRegime: 'opt-out', classFrom: 2020, fundingPct: 25, classWait: 42, whistleFrom: 2016, whistleProtect: 0.75, reward: false, mediationUsd: 450, mediationSuccess: 0.70 },
  fra: { routes: { financial: 2008, energy: 2007, telecom: 2003, health: 2002 }, binding: false, capUsd: 75000, uphold: 0.45, firmWait: 2, ombWindow: 12, classRegime: 'opt-in', classFrom: 2014, fundingPct: 15, classWait: 48, whistleFrom: 2016, whistleProtect: 0.75, reward: false, mediationUsd: 400, mediationSuccess: 0.65 },
  jpn: { routes: { financial: 2010, energy: 2016, telecom: 2015, health: null }, binding: false, capUsd: 50000, uphold: 0.40, firmWait: 2, ombWindow: 12, classRegime: 'opt-in', classFrom: 2016, fundingPct: 20, classWait: 48, whistleFrom: 2006, whistleProtect: 0.50, reward: false, mediationUsd: 400, mediationSuccess: 0.60 },
  ita: { routes: { financial: 2009, energy: 2017, telecom: 2008, health: null }, binding: true, capUsd: 100000, uphold: 0.45, firmWait: 2, ombWindow: 12, classRegime: 'opt-in', classFrom: 2010, fundingPct: 20, classWait: 48, whistleFrom: 2017, whistleProtect: 0.60, reward: false, mediationUsd: 350, mediationSuccess: 0.60 },
  sgp: { routes: { financial: 2005, energy: 2018, telecom: 2015, health: null }, binding: true, capUsd: 75000, uphold: 0.40, firmWait: 1, ombWindow: 12, classRegime: 'limited', classFrom: 2015, fundingPct: 20, classWait: 36, whistleFrom: 2020, whistleProtect: 0.40, reward: false, mediationUsd: 400, mediationSuccess: 0.65 },
  bra: { routes: { financial: 2010, energy: 2005, telecom: 2005, health: 2010 }, binding: false, capUsd: 25000, uphold: 0.40, firmWait: 1, ombWindow: 12, classRegime: 'limited', classFrom: 1990, fundingPct: 20, classWait: 60, whistleFrom: 2019, whistleProtect: 0.50, reward: false, mediationUsd: 200, mediationSuccess: 0.60 },
  ind: { routes: { financial: 1995, energy: 2003, telecom: 2007, health: null }, binding: true, capUsd: 25000, uphold: 0.45, firmWait: 1, ombWindow: 12, classRegime: 'opt-in', classFrom: 2013, fundingPct: 15, classWait: 48, whistleFrom: 2014, whistleProtect: 0.45, reward: false, mediationUsd: 80, mediationSuccess: 0.60 },
  che: { routes: { financial: 1993, energy: 2010, telecom: 2008, health: null }, binding: false, capUsd: 100000, uphold: 0.45, firmWait: 2, ombWindow: 12, classRegime: 'limited', classFrom: 2011, fundingPct: 10, classWait: 42, whistleFrom: 2020, whistleProtect: 0.45, reward: false, mediationUsd: 600, mediationSuccess: 0.65 },
  swe: { routes: { financial: 1968, energy: 1968, telecom: 1968, health: 1980 }, binding: false, capUsd: 75000, uphold: 0.50, firmWait: 1, ombWindow: 12, classRegime: 'opt-in', classFrom: 2003, fundingPct: 20, classWait: 42, whistleFrom: 2017, whistleProtect: 0.80, reward: false, mediationUsd: 450, mediationSuccess: 0.70 },
  tur: { routes: { financial: 2013, energy: 2015, telecom: 2010, health: null }, binding: true, capUsd: 25000, uphold: 0.40, firmWait: 1, ombWindow: 12, classRegime: 'limited', classFrom: 2011, fundingPct: 20, classWait: 48, whistleFrom: 2015, whistleProtect: 0.30, reward: false, mediationUsd: 150, mediationSuccess: 0.60 },
};
export const redressRule = (S, countryId = S.country) => REDRESS_RULES[countryId] || REDRESS_RULES.usa;
export const OMBUDSMAN_ROUTES = {
  financial: { label: 'Financial ombudsman', firm: 'your bank', grievance: 'bank charges and a wrongly taken payment' },
  energy: { label: 'Energy ombudsman', firm: 'your energy supplier', grievance: 'an estimated bill far above your real use' },
  telecom: { label: 'Telecom ombudsman', firm: 'your phone company', grievance: 'charges for a service you had cancelled' },
  health: { label: 'Health ombudsman', firm: 'your health insurer', grievance: 'a refused claim for treatment you were covered for' },
};
export function ombudsmanRouteFrom(S, route) {
  const from = redressRule(S).routes[route];
  return from == null ? null : from;
}
export const ombudsmanAvailable = (S, route) => {
  const from = ombudsmanRouteFrom(S, route);
  return from != null && S.year >= from;
};

/* ---- The record, old-save safe ---- */
export function ensureRedress(S) {
  if (!S.redress || typeof S.redress !== 'object' || Array.isArray(S.redress))
    S.redress = { grievances: [], classCases: [], wrongdoing: [], disputes: [], filings: [], lastGrievanceAbs: null, lastClassAbs: null, lastWrongdoingAbs: null, lastDisputeAbs: null, totalRecoveredLocal: 0 };
  const r = S.redress;
  for (const k of ['grievances', 'classCases', 'wrongdoing', 'disputes', 'filings'])
    if (!Array.isArray(r[k])) r[k] = [];
  r.grievances = r.grievances.filter(g => g && typeof g === 'object' && g.id && OMBUDSMAN_ROUTES[g.route] && num(g.lossLocal) > 0).slice(-30);
  r.classCases = r.classCases.filter(c => c && typeof c === 'object' && c.id && c.kind).slice(-20);
  r.wrongdoing = r.wrongdoing.filter(w => w && typeof w === 'object' && w.id && w.kind).slice(-20);
  r.disputes = r.disputes.filter(d => d && typeof d === 'object' && d.id && d.kind && num(d.stakeLocal) > 0).slice(-20);
  r.filings = r.filings.filter(f => Number.isFinite(Number(f))).map(Number).slice(-20);
  r.totalRecoveredLocal = round(num(r.totalRecoveredLocal));
  if (!r.disputeJournalSaid || typeof r.disputeJournalSaid !== 'object' || Array.isArray(r.disputeJournalSaid))
    r.disputeJournalSaid = {};
  return r;
}
const adultGate = S => {
  if (S.gameOver || S.player?.alive === false) return 'This life is over.';
  if ((S.player?.age ?? 0) < 18) return 'Complaints, cases and mediation in your own name open at 18.';
  return '';
};

/* ================= Ombudsman complaints =================
   Firm first, always: the firm gets its modelled wait and may
   refund in full; only a refusal (or silence past the wait) opens
   the free ombudsman road, inside its time limit, with a locked
   award if upheld and nothing if not. */
export const OMBUDSMAN_EVENT_LIMIT_MONTHS = 72; /* modelled six years from the event */
export const OMBUDSMAN_FILING_CAP = 2;          /* modelled: 2 filings per rolling 24 months */
export const OMBUDSMAN_FILING_WINDOW = 24;

export function recordGrievance(S, route, lossLocal, opts = {}) {
  const r = ensureRedress(S);
  const spec = OMBUDSMAN_ROUTES[route];
  const loss = round(num(lossLocal));
  if (!spec || loss <= 0) return null;
  if (r.grievances.some(g => g.route === route && ['open', 'with_firm', 'firm_refused', 'with_ombudsman'].includes(g.status))) return null;
  if (opts.sourceId && r.grievances.some(g => g.sourceId === opts.sourceId)) return null;
  const now = redressAbsMonth(S);
  const g = {
    id: nextId(S, 'grv'), route, country: S.country,
    label: String(opts.label || spec.grievance), firm: String(opts.firm || spec.firm),
    lossLocal: loss, atAbs: now, status: 'open',
    evidence: clamp(Number.isFinite(Number(opts.evidence)) ? Number(opts.evidence) : 0.35 + rand(S) * 0.55, 0.05, 0.95),
    sourceKind: opts.sourceKind || null, sourceId: opts.sourceId || null,
    firmFinalAbs: null, ombudsmanDueAbs: null, awardLocal: null, upholdChance: null, settledLocal: 0,
  };
  r.grievances.push(g);
  r.lastGrievanceAbs = now;
  if (!opts.alreadyPaid) walletMove(S, -loss, `Overcharge: ${g.label}`, 'bank');
  recordJournal(S, `Money taken wrongly: ${money(S, loss)} went to ${g.firm} for ${g.label}. Complain to the firm first${ombudsmanAvailable(S, route) ? `; if they refuse, the ${spec.label.toLowerCase()} road is free (modelled)` : `; there is no ${spec.label.toLowerCase()} road here in ${S.year} (modelled), so the firm and the courts are the roads that exist`}. Nothing is recovered until a complaint is made.`, 'money');
  return g;
}

/* A scam shortfall can go the ombudsman road instead of (never as
   well as) a chargeback or bank recovery: the award base is only
   what is still missing, and claiming it here locks those roads
   on that incident (consumerRights reads the same flag). */
export function incidentShortfall(S, incidentId) {
  const inc = (S.consumer?.incidents || []).find(i => i.id === incidentId) || null;
  if (!inc || inc.redressFiled) return null;
  const missing = round(num(inc.amountLocal) - num(inc.recoveredLocal));
  return missing > 0 ? { incident: inc, missingLocal: missing } : null;
}
export function complainAboutIncident(S, incidentId) {
  ensureExtendedState(S);
  const gate = adultGate(S);
  if (gate) return { ok: false, msg: gate };
  const found = incidentShortfall(S, incidentId);
  if (!found) return { ok: false, msg: 'That incident has no missing money left to complain about, or it is already claimed on another road. One loss, one recovery.' };
  const { incident: inc, missingLocal } = found;
  const g = recordGrievance(S, 'financial', missingLocal, {
    alreadyPaid: true, sourceKind: 'scam_incident', sourceId: inc.id, evidence: 0.65,
    label: 'the part of a scam loss the bank did not put back', firm: 'your bank',
  });
  if (!g) return { ok: false, msg: 'A financial complaint is already open. One open complaint per road at a time (modelled).' };
  inc.redressFiled = true;
  const msg = `Complaint opened on the ${money(S, missingLocal)} still missing from the scam loss. The bank gets the first word; a chargeback or bank recovery on the same loss is now closed, so the same money can never be recovered twice (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, grievance: g };
}

function grievanceAward(S, g) {
  const rule = redressRule(S, g.country || S.country);
  const capLocal = round(eraUsdCost(rule.capUsd, g.country || S.country, S.year));
  const distress = Math.min(round(g.lossLocal * 0.25), round(eraUsdCost(500, g.country || S.country, S.year)));
  return { capLocal, distressLocal: distress, awardLocal: Math.min(capLocal, g.lossLocal + distress) };
}
export function firmComplaintQuote(S, grievanceId) {
  const r = ensureRedress(S);
  const g = r.grievances.find(x => x.id === grievanceId) || null;
  const rule = redressRule(S, g?.country || S.country);
  const q = { ok: false, grievance: g, chargeLocal: 0, refundLocal: g ? g.lossLocal : 0, firmWait: rule.firmWait, lock: '' };
  if (!g) q.lock = 'That complaint is no longer on record.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (g.status !== 'open') q.lock = `That complaint is already ${g.status === 'with_firm' ? 'with the firm' : 'past the firm stage'}. One complaint per loss.`;
  else q.line = `Complain to ${g.firm} first about the ${money(S, g.lossLocal)} taken for ${g.label}. It costs nothing. The firm gets ${plural(rule.firmWait, 'month')} to answer (modelled firm-first rule); if they accept it, they refund the full ${money(S, g.lossLocal)}, and if they refuse, ${ombudsmanAvailable(S, g.route) ? `the free ${OMBUDSMAN_ROUTES[g.route].label.toLowerCase()} road opens` : 'the courts are the road that remains (modelled)'}.`;
  q.ok = !q.lock;
  return q;
}
export function complainToFirm(S, grievanceId) {
  ensureExtendedState(S);
  const q = firmComplaintQuote(S, grievanceId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const g = q.grievance;
  g.status = 'with_firm';
  g.firmFinalAbs = redressAbsMonth(S) + q.firmWait;
  const msg = `Complaint sent to ${g.firm} about the ${money(S, g.lossLocal)} taken for ${g.label}. Their answer is due by ${redressMonthWords(g.firmFinalAbs)} (modelled firm-first wait); a full refund of ${money(S, g.lossLocal)} is what acceptance pays.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

export function ombudsmanQuote(S, grievanceId) {
  const r = ensureRedress(S);
  const g = r.grievances.find(x => x.id === grievanceId) || null;
  const rule = redressRule(S, g?.country || S.country);
  const now = redressAbsMonth(S);
  const spec = g ? OMBUDSMAN_ROUTES[g.route] : null;
  const { capLocal, distressLocal, awardLocal } = g ? grievanceAward(S, g) : { capLocal: 0, distressLocal: 0, awardLocal: 0 };
  const upholdChance = g ? clamp(rule.uphold + (g.evidence - 0.5) * 0.3, 0.05, 0.9) : 0;
  const decisionMonths = 3 + Math.round((1 - rule.uphold) * 6);
  const recentFilings = r.filings.filter(f => now - f < OMBUDSMAN_FILING_WINDOW).length;
  const q = { ok: false, grievance: g, chargeLocal: 0, awardLocal, capLocal, distressLocal, upholdChance, decisionMonths, binding: rule.binding, lock: '' };
  if (!g) q.lock = 'That complaint is no longer on record.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (!ombudsmanAvailable(S, g.route)) {
    const from = ombudsmanRouteFrom(S, g.route);
    q.lock = from == null
      ? `There is no ${spec.label.toLowerCase()} road modelled here at all. The firm and the courts are the roads that exist; nothing is charged.`
      : `The ${spec.label.toLowerCase()} road does not exist here yet in ${S.year} (modelled from ${from}). The firm and the courts are the roads that exist; nothing is charged.`;
  }
  else if (g.status === 'open') q.lock = `Firm first: ${g.firm} must get the complaint and its ${plural(rule.firmWait, 'month')} to answer before the ${spec.label.toLowerCase()} will look at it (modelled). Nothing is charged.`;
  else if (g.status === 'with_firm') q.lock = `${g.firm} still has until ${redressMonthWords(g.firmFinalAbs)} to answer (modelled firm-first wait). The ${spec.label.toLowerCase()} road opens on a refusal or on silence past that date.`;
  else if (g.status === 'with_ombudsman') q.lock = `That complaint is already with the ${spec.label.toLowerCase()}; a decision is due by ${redressMonthWords(g.ombudsmanDueAbs)} (modelled).`;
  else if (g.status !== 'firm_refused') q.lock = 'That complaint is closed. One complaint per loss, and the same money is never recovered twice.';
  else if (now - g.atAbs > OMBUDSMAN_EVENT_LIMIT_MONTHS) q.lock = `That loss is more than ${OMBUDSMAN_EVENT_LIMIT_MONTHS / 12} years old, past the modelled time limit. The ${spec.label.toLowerCase()} will not take it now; nothing is charged.`;
  else if (now - g.firmFinalAbs > rule.ombWindow) q.lock = `The modelled ${plural(rule.ombWindow, 'month')} window after the firm's final answer has closed. The ${spec.label.toLowerCase()} will not take it now; nothing is charged.`;
  else if (recentFilings >= OMBUDSMAN_FILING_CAP) q.lock = `You have already filed ${OMBUDSMAN_FILING_CAP} ombudsman complaints in the last ${OMBUDSMAN_FILING_WINDOW} months (modelled repeat cap). This road rests until the oldest falls out of the window; nothing is charged.`;
  else q.line = `Take the ${money(S, g.lossLocal)} complaint about ${g.label} to the ${spec.label.toLowerCase()}. It is free to complain. A decision lands in about ${plural(decisionMonths, 'month')} (modelled). On the recorded evidence about ${pct(upholdChance)} of complaints like this are upheld here (modelled uphold rate); upheld, it pays exactly ${money(S, awardLocal)} — the ${money(S, g.lossLocal)} taken plus ${money(S, distressLocal)} for the trouble, under the modelled award cap of ${money(S, capLocal)}${rule.binding ? ', and the decision binds the firm if you accept it' : ', as a recommendation the firm usually follows rather than a binding award (modelled)'} — and not upheld, it pays nothing. Accepting closes the loss for good: no court claim or chargeback on the same money after it.`;
  q.ok = !q.lock;
  return q;
}
export function fileOmbudsmanComplaint(S, grievanceId) {
  ensureExtendedState(S);
  const q = ombudsmanQuote(S, grievanceId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const r = ensureRedress(S);
  const g = q.grievance;
  g.status = 'with_ombudsman';
  g.awardLocal = q.awardLocal;
  g.upholdChance = q.upholdChance;
  g.ombudsmanDueAbs = redressAbsMonth(S) + q.decisionMonths;
  r.filings.push(redressAbsMonth(S));
  const msg = `Complaint filed free with the ${OMBUDSMAN_ROUTES[g.route].label.toLowerCase()} about the ${money(S, g.lossLocal)} taken for ${g.label}. A decision is due by ${redressMonthWords(g.ombudsmanDueAbs)} (modelled); upheld, it pays exactly ${money(S, q.awardLocal)}, and not upheld, nothing.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* ================= Class / collective actions =================
   Joining an existing case, never founding one: the per-person
   share is small, the funding cut comes off the top, and the wait
   is years. Opt-out regimes include you unless you leave;
   opt-in and limited regimes pay only people who signed up in
   time. The net payout is locked when the case reaches you. */
export const CLASS_CASES = {
  bank_fees: { label: 'Bank fees charged to millions of account holders', grossUsd: 180, from: 1990, success: 0.65, eligible: S => (S.creditCards || []).length > 0 || (S.money?.loans || []).length > 0 || num(S.money?.savings) > 0 },
  mis_sold_insurance: { label: 'Insurance sold alongside loans to people it never covered', grossUsd: 420, from: 1995, success: 0.70, eligible: S => !!(S.insurance && Object.values(S.insurance).some(Boolean)) },
  car_emissions: { label: 'Cars sold with emissions figures the maker knew were false', grossUsd: 650, from: 2015, success: 0.60, eligible: S => (S.cars || []).length > 0 },
  data_breach: { label: 'A data breach that exposed customers\u2019 personal details', grossUsd: 90, from: 2010, success: 0.55, eligible: S => S.year >= 2010 },
  phone_charges: { label: 'Phone contracts that kept charging after they ended', grossUsd: 120, from: 2005, success: 0.65, eligible: S => S.year >= 2005 },
  wage_underpayment: { label: 'A large employer that underpaid a whole workforce for years', grossUsd: 800, from: 1980, success: 0.60, eligible: S => !!(S.career?.employed && S.career?.job) },
};
export function recordClassCase(S, kind) {
  const r = ensureRedress(S);
  const spec = CLASS_CASES[kind];
  const rule = redressRule(S);
  if (!spec || S.year < Math.max(spec.from, rule.classFrom)) return null;
  const now = redressAbsMonth(S);
  if (r.classCases.some(c => ['open', 'joined', 'included'].includes(c.status))) return null;
  if (r.classCases.some(c => c.kind === kind && now - c.atAbs < 120)) return null;
  const grossLocal = round(eraUsdCost(spec.grossUsd, S.country, S.year));
  const fundingLocal = round(grossLocal * rule.fundingPct / 100);
  const c = {
    id: nextId(S, 'cls'), kind, country: S.country, label: spec.label, atAbs: now,
    regime: rule.classRegime, fundingPct: rule.fundingPct,
    grossLocal, fundingLocal, netLocal: grossLocal - fundingLocal,
    successChance: spec.success, deadlineAbs: now + 6,
    dueAbs: now + 6 + rule.classWait, waitMonths: rule.classWait,
    status: rule.classRegime === 'opt-out' ? 'included' : 'open', settledLocal: 0,
  };
  r.classCases.push(c);
  r.lastClassAbs = now;
  recordJournal(S, `A collective case has opened: ${spec.label.toLowerCase()}. ${c.regime === 'opt-out' ? 'Here you are in unless you opt out (modelled opt-out regime)' : `Here only people who sign up in time are paid (modelled ${c.regime} regime)`}. The per-person share is ${money(S, grossLocal)} before a modelled ${rule.fundingPct}% funding deduction, so ${money(S, c.netLocal)} if it settles — the headline millions are split across everyone affected. Any payout is about ${plural(rule.classWait, 'month')} away (modelled).`, 'money');
  return c;
}
export function classCaseQuote(S, caseId) {
  const r = ensureRedress(S);
  const c = r.classCases.find(x => x.id === caseId) || null;
  const now = redressAbsMonth(S);
  const q = { ok: false, classCase: c, chargeLocal: 0, lock: '' };
  if (!c) q.lock = 'That case is no longer on record.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (c.status === 'joined') q.lock = `You are already in that case. If it settles it pays exactly ${money(S, c.netLocal)} around ${redressMonthWords(c.dueAbs)} (modelled); joining twice pays once.`;
  else if (c.status === 'included') q.lock = `You are already included in that case unless you opt out (modelled opt-out regime). If it settles it pays exactly ${money(S, c.netLocal)} around ${redressMonthWords(c.dueAbs)} (modelled).`;
  else if (c.status !== 'open') q.lock = 'That case is closed to new names.';
  else if (now > c.deadlineAbs) q.lock = `The sign-up deadline for that case passed in ${redressMonthWords(c.deadlineAbs)} (modelled). Late names are not paid; nothing is charged.`;
  else q.line = `Join the collective case: ${c.label.toLowerCase()}. Joining costs nothing now; the lawyers and funders take a modelled ${c.fundingPct}% off the top, so the ${money(S, c.grossLocal)} per-person share becomes exactly ${money(S, c.netLocal)} if the case settles, around ${redressMonthWords(c.dueAbs)} — about ${plural(c.waitMonths, 'month')} of waiting (modelled). About ${pct(c.successChance)} of cases like this settle (modelled); if it fails, it pays nothing and you owe nothing. The small per-person figure is the truth of these cases: the headline sum is split across everyone affected.`;
  q.ok = !q.lock;
  return q;
}
export function joinClassCase(S, caseId) {
  ensureExtendedState(S);
  const q = classCaseQuote(S, caseId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = q.classCase;
  c.status = 'joined';
  const msg = `You joined the collective case (${c.label.toLowerCase()}). Nothing is charged now; if it settles around ${redressMonthWords(c.dueAbs)} (modelled) it pays exactly ${money(S, c.netLocal)} after the modelled ${c.fundingPct}% funding deduction, and if it fails it pays nothing.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function optOutClassCase(S, caseId) {
  ensureExtendedState(S);
  const r = ensureRedress(S);
  const c = r.classCases.find(x => x.id === caseId) || null;
  if (!c) return { ok: false, msg: 'That case is no longer on record.' };
  if (c.status !== 'included') return { ok: false, msg: 'You are not automatically included in that case, so there is nothing to opt out of.' };
  if (redressAbsMonth(S) > c.deadlineAbs) return { ok: false, msg: `The opt-out deadline passed in ${redressMonthWords(c.deadlineAbs)} (modelled), so you stay in the case and its settlement will bind you.` };
  c.status = 'opted_out';
  const msg = `You opted out of the collective case (${c.label.toLowerCase()}). No payout will come from it, and its settlement does not bind you; suing alone over a ${money(S, c.grossLocal)} share would cost more than the share (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* ================= Whistleblowing at work =================
   A protected disclosure is a choice of road (inside the firm,
   to the regulator named or anonymously, or to the press) and of
   stance (only what you can show, or naming names beyond your
   evidence). Reasonable belief is protected where the law is
   strong; knowing exaggeration loses that protection everywhere.
   Detriment, if it comes, opens a tribunal claim with a locked
   award. A regulator reward is modelled on one road only: USA
   accounts fraud reported to the regulator from 2011. */
export const WRONGDOING = {
  accounts_fraud: { label: 'the accounts are being dressed up before they go out', sanctionUsd: 2000000, rewardRoad: true },
  safety_coverup: { label: 'safety checks are being signed off without being done', sanctionUsd: 500000, rewardRoad: false },
  wage_theft: { label: 'hours are being shaved off everyone\u2019s pay', sanctionUsd: 200000, rewardRoad: false },
  pollution: { label: 'waste is being dumped where it should never go', sanctionUsd: 750000, rewardRoad: false },
  discrimination: { label: 'hiring quietly screens out people it should never screen out', sanctionUsd: 150000, rewardRoad: false },
};
export const DISCLOSURE_ROUTES = {
  internal: { label: 'Report it inside the firm', protectFactor: 0.8, actFactor: 0.7, named: true },
  regulator_named: { label: 'Report it to the regulator in your name', protectFactor: 1, actFactor: 1, named: true },
  regulator_anon: { label: 'Report it to the regulator anonymously', protectFactor: 1, actFactor: 0.85, named: false },
  press: { label: 'Take it to the press', protectFactor: 0.5, actFactor: 0.6, named: true },
};
export function recordWrongdoing(S, kind, opts = {}) {
  const r = ensureRedress(S);
  const spec = WRONGDOING[kind];
  const job = S.career?.employed && S.career?.job ? S.career.job : null;
  if (!spec || !job) return null;
  if (r.wrongdoing.some(w => ['open', 'disclosed', 'detriment'].includes(w.status))) return null;
  const now = redressAbsMonth(S);
  const w = {
    id: nextId(S, 'whi'), kind, country: S.country, label: spec.label,
    employer: String(job.employer || 'your employer'),
    grossLocal: round(num(job.monthlyGross)),
    evidence: clamp(Number.isFinite(Number(opts.evidence)) ? Number(opts.evidence) : 0.3 + rand(S) * 0.65, 0.05, 0.95),
    atAbs: now, status: 'open', route: null, stance: null,
    resolveAbs: null, detrimentChance: null, actChance: null,
    tribunalAwardLocal: null, tribunalFeeLocal: null, tribunalWinChance: null,
    rewardLocal: 0, settledLocal: 0,
  };
  r.wrongdoing.push(w);
  r.lastWrongdoingAbs = now;
  recordJournal(S, `At ${w.employer} you have seen that ${spec.label}. Saying nothing keeps your head down; reporting it is a protected disclosure on some roads here and a career risk on others (modelled). The choice, and its price, are on the Finance tab under Complaints, cases and mediation.`, 'career');
  return w;
}
export function disclosureQuote(S, wrongdoingId, route = 'regulator_anon', stance = 'evidence') {
  const r = ensureRedress(S);
  const w = r.wrongdoing.find(x => x.id === wrongdoingId) || null;
  const road = DISCLOSURE_ROUTES[route] || null;
  const rule = redressRule(S, w?.country || S.country);
  const q = { ok: false, wrongdoing: w, route, stance, chargeLocal: 0, lock: '' };
  if (!w) q.lock = 'That wrongdoing is no longer on record.';
  else if (!road || !['evidence', 'exaggerate'].includes(stance)) q.lock = 'Choose a road and a stance first.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (w.status !== 'open') q.lock = 'That disclosure was already made. One disclosure per wrongdoing on record.';
  else {
    const eraFactor = S.year >= rule.whistleFrom ? 1 : 0.4;
    const protection = clamp(rule.whistleProtect * eraFactor * road.protectFactor, 0, 0.95);
    const exaggerate = stance === 'exaggerate';
    q.protection = Math.round(protection * 100) / 100;
    q.detrimentChance = Math.round(clamp(0.55 - protection * 0.5 + (road.named ? 0.08 : -0.15) + (exaggerate ? 0.10 : 0), 0.02, 0.85) * 100) / 100;
    q.actChance = Math.round(clamp((0.15 + w.evidence * 0.55) * road.actFactor + (exaggerate ? 0.10 : 0), 0.02, 0.9) * 100) / 100;
    const awardMonths = Math.max(1, Math.round(3 + protection * 9));
    q.tribunalAwardLocal = round(w.grossLocal * awardMonths);
    q.awardMonths = awardMonths;
    q.tribunalFeeLocal = S.career?.rights?.union ? 0 : round(w.grossLocal * 0.25);
    q.tribunalWinChance = Math.round(clamp(protection * 0.8 + w.evidence * 0.25 - (exaggerate ? 0.35 : 0), 0.02, 0.9) * 100) / 100;
    const rewardRoad = !!(rule.reward && WRONGDOING[w.kind].rewardRoad && S.year >= 2011
      && (route === 'regulator_named' || route === 'regulator_anon'));
    q.rewardLocal = rewardRoad
      ? Math.min(round(eraUsdCost(WRONGDOING[w.kind].sanctionUsd, S.country, S.year) * 0.15), round(w.grossLocal * 24))
      : 0;
    q.line = `${road.label} at ${w.employer}, where ${w.label}, ${exaggerate ? 'naming names beyond what you can show' : 'reporting only what you can show'}. It costs nothing now. Protection here in ${S.year} is ${protection >= 0.6 ? 'strong' : protection >= 0.35 ? 'partial' : 'weak'} (modelled${S.year < rule.whistleFrom ? `; a dedicated whistleblower law is modelled from ${rule.whistleFrom}` : ''}${route === 'press' ? '; the press road carries the least protection' : ''}${!road.named ? '; anonymity lowers the chance anyone connects it to you' : ''}). About ${pct(q.actChance)} of reports like this make the firm or regulator act (modelled). The chance of detriment at work — a warning, a frozen rise, a colder boss — is about ${pct(q.detrimentChance)} (modelled); if it comes, a tribunal claim costs ${q.tribunalFeeLocal > 0 ? money(S, q.tribunalFeeLocal) : 'nothing with union cover'} and a win pays exactly ${money(S, q.tribunalAwardLocal)} (${plural(awardMonths, 'month')} of gross pay, modelled), with about a ${pct(q.tribunalWinChance)} chance on this evidence. ${q.rewardLocal > 0 ? `On this one modelled road a regulator reward exists: if the regulator acts on the accounts fraud, the reward is exactly ${money(S, q.rewardLocal)} (modelled share of the sanction, capped at two years of your gross pay).` : 'No regulator reward is modelled on this road here; reporting is protection and conscience, not a payday.'} ${exaggerate ? 'Naming names beyond your evidence loses the protection a reasonable belief carries: if it does not stand up, the discipline lands on you (modelled).' : 'A reasonable belief stays protected even if the report turns out wrong, where protection is strong (modelled).'}`;
  }
  q.ok = !q.lock;
  return q;
}
export function discloseWrongdoing(S, wrongdoingId, route = 'regulator_anon', stance = 'evidence') {
  ensureExtendedState(S);
  const q = disclosureQuote(S, wrongdoingId, route, stance);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = q.wrongdoing;
  w.status = 'disclosed';
  w.route = route; w.stance = stance;
  w.detrimentChance = q.detrimentChance; w.actChance = q.actChance;
  w.tribunalAwardLocal = q.tribunalAwardLocal; w.tribunalFeeLocal = q.tribunalFeeLocal;
  w.tribunalWinChance = q.tribunalWinChance; w.rewardLocal = q.rewardLocal;
  w.resolveAbs = redressAbsMonth(S) + 2;
  const msg = `Disclosure made: ${DISCLOSURE_ROUTES[route].label.toLowerCase()} at ${w.employer}, ${stance === 'exaggerate' ? 'naming names beyond what you can show' : 'reporting only what you can show'} (modelled). What follows lands within about two months; detriment, if it comes, opens a tribunal claim paying exactly ${money(S, q.tribunalAwardLocal)} on a win${q.rewardLocal > 0 ? `, and a regulator reward of exactly ${money(S, q.rewardLocal)} if the regulator acts` : ''}.`;
  recordJournal(S, msg, 'career');
  return { ok: true, msg };
}
export function whistleTribunalQuote(S, wrongdoingId) {
  const r = ensureRedress(S);
  const w = r.wrongdoing.find(x => x.id === wrongdoingId) || null;
  const q = { ok: false, wrongdoing: w, chargeLocal: w ? round(num(w.tribunalFeeLocal)) : 0, lock: '' };
  if (!w) q.lock = 'That case is no longer on record.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (w.status !== 'detriment') q.lock = 'No detriment claim is open on that disclosure. A tribunal claim opens only if the firm punishes the report (modelled).';
  else if (num(S.money?.cash) < q.chargeLocal) q.lock = `The tribunal fee is ${money(S, q.chargeLocal)} (modelled) and needs that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Nothing is charged.`;
  else q.line = `Tribunal claim against ${w.employer} for punishing a protected disclosure. The fee is ${q.chargeLocal > 0 ? money(S, q.chargeLocal) : 'covered by your union membership'} (modelled), the hearing lands in 3 months, a win pays exactly ${money(S, w.tribunalAwardLocal)} and a loss pays nothing with the fee staying paid. About ${pct(w.tribunalWinChance)} of claims on this evidence win here (modelled).`;
  q.ok = !q.lock;
  return q;
}
export function fileWhistleTribunal(S, wrongdoingId) {
  ensureExtendedState(S);
  const q = whistleTribunalQuote(S, wrongdoingId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = q.wrongdoing;
  if (q.chargeLocal > 0) walletMove(S, -q.chargeLocal, `Whistleblower tribunal fee, ${w.employer}`, 'legal');
  w.status = 'tribunal_filed';
  w.tribunalDueAbs = redressAbsMonth(S) + 3;
  const msg = `Tribunal claim filed against ${w.employer} for punishing the disclosure${q.chargeLocal > 0 ? `, fee ${money(S, q.chargeLocal)} paid` : ', fee covered by the union'} (modelled). A win in about 3 months pays exactly ${money(S, w.tribunalAwardLocal)}; a loss pays nothing.`;
  recordJournal(S, msg, 'career');
  return { ok: true, msg };
}

/* ================= Mediation depth =================
   Neighbour, family and workplace rows: a priced mediation with
   the fee split, a success rate, and a binding compromise if it
   settles — against a priced court alternative with a hearing
   wait, cost-shifting on a loss, and the full stake on a win.
   The stake is money owed to the player; mediation compromise
   pays part of it, never all, and a settled dispute cannot be
   reopened in court. */
export const DISPUTE_KINDS = {
  neighbour: { label: 'Neighbour dispute', matter: 'a fence and damage along the boundary', successAdj: 0.05 },
  family: { label: 'Family dispute', matter: 'money lent inside the family and not repaid', successAdj: -0.05 },
  workplace: { label: 'Workplace dispute', matter: 'a bonus and rota row with your employer', successAdj: 0 },
};
export function recordDispute(S, kind, stakeLocal, opts = {}) {
  const r = ensureRedress(S);
  const spec = DISPUTE_KINDS[kind];
  const stake = round(num(stakeLocal));
  if (!spec || stake <= 0) return null;
  if (r.disputes.some(d => d.kind === kind && ['open', 'mediation_failed', 'in_court'].includes(d.status))) return null;
  const now = redressAbsMonth(S);
  const d = {
    id: nextId(S, 'dsp'), kind, country: S.country, matter: String(opts.matter || spec.matter),
    otherName: String(opts.otherName || (kind === 'neighbour' ? 'your neighbour' : kind === 'family' ? 'your family' : 'your employer')),
    stakeLocal: stake, atAbs: now, status: 'open',
    evidence: clamp(Number.isFinite(Number(opts.evidence)) ? Number(opts.evidence) : 0.35 + rand(S) * 0.55, 0.05, 0.95),
    settlementLocal: round(stake * 0.65), courtDueAbs: null, courtWinChance: null,
    courtFeeLocal: null, courtRecoveryLocal: null, settledLocal: 0,
  };
  r.disputes.push(d);
  r.lastDisputeAbs = now;
  /* A dispute kind can open more than three times in one life and
     every opening wrote the same sentence (journal census, weak33
     stream shift: family dispute x4-x5 open and soured). The
     dispute, its card and its roads land every time; each journal
     saying is capped at three per kind, as the fraud line was. */
  r.disputeJournalSaid[`open:${kind}`] = (Number(r.disputeJournalSaid[`open:${kind}`]) || 0) + 1;
  if (r.disputeJournalSaid[`open:${kind}`] <= 3) recordJournal(S, `A ${spec.label.toLowerCase()} is open: ${money(S, stake)} is at stake over ${d.matter}, owed by ${d.otherName}. Mediation splits its fee and compromises; court prices the full stake against fees, a wait and the risk of paying the other side\u2019s costs (modelled). Doing nothing lets it sour.`, 'life');
  return d;
}
function mediationTerms(S, d) {
  const rule = redressRule(S, d.country || S.country);
  const totalFee = Math.max(round(eraUsdCost(rule.mediationUsd, d.country || S.country, S.year)), round(d.stakeLocal * 0.08));
  const playerShare = Math.ceil(totalFee / 2);
  const successChance = Math.round(clamp(rule.mediationSuccess + DISPUTE_KINDS[d.kind].successAdj + (d.evidence - 0.5) * 0.2, 0.05, 0.92) * 100) / 100;
  return { totalFee, playerShare, successChance };
}
function courtTerms(S, d) {
  const fee = Math.max(round(eraUsdCost(250, d.country || S.country, S.year)), round(d.stakeLocal * 0.12));
  const winChance = Math.round(clamp(0.25 + d.evidence * 0.6, 0.05, 0.92) * 100) / 100;
  return { fee, winChance, hearingMonths: 6, recoveryLocal: d.stakeLocal + round(fee / 2), loseCostsLocal: fee };
}
export function mediationQuote(S, disputeId) {
  const r = ensureRedress(S);
  const d = r.disputes.find(x => x.id === disputeId) || null;
  const q = { ok: false, dispute: d, chargeLocal: 0, lock: '' };
  if (!d) q.lock = 'That dispute is no longer on record.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (d.status === 'settled') q.lock = 'That dispute settled in mediation and the settlement binds both sides (modelled). It cannot be reopened in court for the rest.';
  else if (d.status !== 'open') q.lock = 'Mediation was already tried or the dispute is already in court. One mediation per dispute (modelled).';
  else {
    const m = mediationTerms(S, d);
    const c = courtTerms(S, d);
    q.chargeLocal = m.playerShare; q.totalFeeLocal = m.totalFee;
    q.successChance = m.successChance; q.settlementLocal = d.settlementLocal;
    q.court = c;
    if (num(S.money?.cash) < m.playerShare) q.lock = `Your half of the mediation fee is ${money(S, m.playerShare)} (modelled) and needs that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Nothing is charged.`;
    else q.line = `Mediate the ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter} (${money(S, d.stakeLocal)} at stake, owed by ${d.otherName}). The mediator\u2019s fee is ${money(S, m.totalFee)} in all, split half and half, so your share is exactly ${money(S, m.playerShare)}, charged now (modelled). About ${pct(m.successChance)} of mediations like this settle here (modelled); a settlement pays exactly ${money(S, d.settlementLocal)} — a compromise, not the full stake — and binds both sides, so the rest can never be claimed in court. If it fails, the fee stays paid and court remains open: ${money(S, c.fee)} in fees, a hearing in about ${plural(c.hearingMonths, 'month')}, about a ${pct(c.winChance)} chance of winning the full ${money(S, d.stakeLocal)} plus half your fee back, and the other side\u2019s ${money(S, c.loseCostsLocal)} costs to pay on a loss (all modelled).`;
  }
  q.ok = !q.lock;
  return q;
}
export function mediateDispute(S, disputeId) {
  ensureExtendedState(S);
  const q = mediationQuote(S, disputeId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = q.dispute;
  walletMove(S, -q.chargeLocal, `Mediation share, ${DISPUTE_KINDS[d.kind].label.toLowerCase()}`, 'legal');
  if (chance(S, q.successChance)) {
    d.status = 'settled'; d.settledLocal = q.settlementLocal;
    walletMove(S, q.settlementLocal, `Mediated settlement, ${d.otherName}`, 'legal');
    ensureRedress(S).totalRecoveredLocal += q.settlementLocal;
    const msg = `Mediation settled the ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter}: ${d.otherName} pays exactly ${money(S, q.settlementLocal)} of the ${money(S, d.stakeLocal)} at stake, your fee share was ${money(S, q.chargeLocal)}, and the settlement binds both sides — the rest is given up for good (modelled).`;
    recordJournal(S, msg, 'life');
    return { ok: true, msg };
  }
  d.status = 'mediation_failed';
  const msg = `Mediation failed on the ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter}: no agreement, your ${money(S, q.chargeLocal)} fee share stays paid, and the ${money(S, d.stakeLocal)} is still owed. Court is the road that remains, priced on the card (modelled).`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function courtQuote(S, disputeId) {
  const r = ensureRedress(S);
  const d = r.disputes.find(x => x.id === disputeId) || null;
  const q = { ok: false, dispute: d, chargeLocal: 0, lock: '' };
  if (!d) q.lock = 'That dispute is no longer on record.';
  else if (adultGate(S)) q.lock = adultGate(S);
  else if (d.status === 'settled') q.lock = 'That dispute settled in mediation and the settlement binds both sides (modelled). Court cannot reopen it for the rest.';
  else if (d.status === 'in_court') q.lock = `That dispute is already in court; the hearing lands by ${redressMonthWords(d.courtDueAbs)} (modelled).`;
  else if (!['open', 'mediation_failed'].includes(d.status)) q.lock = 'That dispute is closed.';
  else {
    const c = courtTerms(S, d);
    q.chargeLocal = c.fee; q.winChance = c.winChance;
    q.recoveryLocal = c.recoveryLocal; q.loseCostsLocal = c.loseCostsLocal;
    q.hearingMonths = c.hearingMonths;
    if (num(S.money?.cash) < c.fee) q.lock = `Court fees are ${money(S, c.fee)} (modelled) and need that much cash. You hold ${money(S, round(num(S.money?.cash)))}. Nothing is charged.`;
    else q.line = `Take the ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter} to court instead of compromising. Fees are exactly ${money(S, c.fee)}, charged now, the hearing lands in about ${plural(c.hearingMonths, 'month')}, and about ${pct(c.winChance)} of claims on this evidence win here (all modelled). A win pays exactly ${money(S, c.recoveryLocal)} — the full ${money(S, d.stakeLocal)} stake plus half your fee back — and a loss pays nothing and adds the other side\u2019s ${money(S, c.loseCostsLocal)} costs on top of your fee.`;
  }
  q.ok = !q.lock;
  return q;
}
export function takeDisputeToCourt(S, disputeId) {
  ensureExtendedState(S);
  const q = courtQuote(S, disputeId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = q.dispute;
  walletMove(S, -q.chargeLocal, `Court fees, ${DISPUTE_KINDS[d.kind].label.toLowerCase()}`, 'legal');
  d.status = 'in_court';
  d.courtFeeLocal = q.chargeLocal; d.courtWinChance = q.winChance;
  d.courtRecoveryLocal = q.recoveryLocal; d.courtLoseCostsLocal = q.loseCostsLocal;
  d.courtDueAbs = redressAbsMonth(S) + q.hearingMonths;
  const msg = `Court claim filed on the ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter}: fees ${money(S, q.chargeLocal)} paid, hearing by ${redressMonthWords(d.courtDueAbs)} (modelled). A win pays exactly ${money(S, q.recoveryLocal)}; a loss adds ${money(S, q.loseCostsLocal)} of the other side\u2019s costs.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}

/* ================= Monthly tick =================
   Resolutions land on their locked figures; generation is rare,
   gated on the life actually holding the thing complained about,
   and cooled down per road so redress is an episode, not income. */
function tickGrievances(S, r, now) {
  for (const g of r.grievances) {
    if (g.status === 'with_firm' && now >= g.firmFinalAbs) {
      const rule = redressRule(S, g.country || S.country);
      const firmSettles = chance(S, clamp(rule.uphold + (g.evidence - 0.5) * 0.35, 0.05, 0.9));
      if (firmSettles) {
        g.status = 'firm_settled'; g.settledLocal = g.lossLocal;
        walletMove(S, g.lossLocal, `Complaint refund, ${g.firm}`, 'bank');
        r.totalRecoveredLocal += g.lossLocal;
        recordJournal(S, `${g.firm} accepted the complaint about ${g.label} and refunded the full ${money(S, g.lossLocal)}. The loss is closed; the same money cannot be claimed again on any road (modelled).`, 'money');
      } else {
        g.status = 'firm_refused';
        recordJournal(S, `${g.firm} refused the complaint about the ${money(S, g.lossLocal)} taken for ${g.label}. ${ombudsmanAvailable(S, g.route) ? `The free ${OMBUDSMAN_ROUTES[g.route].label.toLowerCase()} road is now open for ${plural(rule.ombWindow, 'month')} (modelled time limit).` : 'No ombudsman road is modelled here for this, so the courts are what remain.'}`, 'money');
      }
    } else if (g.status === 'with_ombudsman' && now >= g.ombudsmanDueAbs) {
      if (chance(S, g.upholdChance)) {
        g.status = 'upheld'; g.settledLocal = g.awardLocal;
        walletMove(S, g.awardLocal, `Ombudsman award, ${g.firm}`, 'bank');
        r.totalRecoveredLocal += g.awardLocal;
        recordJournal(S, `The ${OMBUDSMAN_ROUTES[g.route].label.toLowerCase()} upheld the complaint about ${g.label} and ${g.firm} paid exactly ${money(S, g.awardLocal)} (modelled). Accepting it closes the loss for good.`, 'money');
      } else {
        g.status = 'not_upheld'; g.settledLocal = 0;
        recordJournal(S, `The ${OMBUDSMAN_ROUTES[g.route].label.toLowerCase()} did not uphold the complaint about ${g.label}. Nothing is paid, the ${money(S, g.lossLocal)} stays taken, and complaining was free (modelled).`, 'money');
      }
    } else if (g.status === 'firm_refused' && now - g.firmFinalAbs > redressRule(S, g.country || S.country).ombWindow) {
      g.status = 'expired';
      recordJournal(S, `The modelled window to take the ${money(S, g.lossLocal)} complaint about ${g.label} further has closed. The firm's refusal stands.`, 'money');
    }
  }
}
function tickClassCases(S, r, now) {
  for (const c of r.classCases) {
    if (c.status === 'open' && now > c.deadlineAbs) {
      c.status = 'expired';
      recordJournal(S, `The sign-up deadline for the collective case (${c.label.toLowerCase()}) passed without your name on it, so no payout can come from it (modelled ${c.regime} regime).`, 'money');
    } else if (['joined', 'included'].includes(c.status) && now >= c.dueAbs) {
      if (chance(S, c.successChance)) {
        c.status = 'settled'; c.settledLocal = c.netLocal;
        walletMove(S, c.netLocal, 'Collective case payout', 'bank');
        r.totalRecoveredLocal += c.netLocal;
        recordJournal(S, `The collective case settled (${c.label.toLowerCase()}): your share is exactly ${money(S, c.netLocal)}, the ${money(S, c.grossLocal)} per-person figure less the modelled ${c.fundingPct}% funding deduction of ${money(S, c.fundingLocal)}, after about ${plural(c.waitMonths, 'month')} of waiting. Small, late, and real — that is the shape of these cases.`, 'money');
      } else {
        c.status = 'failed'; c.settledLocal = 0;
        recordJournal(S, `The collective case failed (${c.label.toLowerCase()}). It pays nothing, and because joining cost nothing, nothing is owed either (modelled).`, 'money');
      }
    }
  }
}
function tickWrongdoing(S, r, now) {
  for (const w of r.wrongdoing) {
    if (w.status === 'disclosed' && now >= w.resolveAbs) {
      const acted = chance(S, w.actChance);
      const exaggerated = w.stance === 'exaggerate';
      const unfounded = w.evidence < 0.35 && !acted;
      let rewardNote = '';
      if (acted && w.rewardLocal > 0) {
        walletMove(S, w.rewardLocal, 'Regulator reward, accounts fraud disclosure', 'legal');
        r.totalRecoveredLocal += w.rewardLocal;
        w.settledLocal += w.rewardLocal;
        rewardNote = ` The regulator acted on the accounts fraud and the modelled reward of exactly ${money(S, w.rewardLocal)} is paid.`;
      }
      if (exaggerated && unfounded) {
        w.status = 'disciplined';
        S.reputation = clamp((S.reputation ?? 55) - 8, 0, 100);
        if (S.player?.vitals) S.player.vitals.stress = clamp(S.player.vitals.stress + 8, 0, 100);
        const job = S.career?.employed && S.career?.job && S.career.job.employer === w.employer ? S.career.job : null;
        if (job) job.performance = clamp((Number(job.performance) || 50) - 15, 0, 100);
        recordJournal(S, `The disclosure at ${w.employer} named names beyond the evidence and did not stand up. Knowing exaggeration carries no protection (modelled): a formal warning lands on you, your standing at work drops, and no tribunal claim opens on it.${rewardNote}`, 'career');
        continue;
      }
      if (chance(S, w.detrimentChance)) {
        w.status = 'detriment';
        const job = S.career?.employed && S.career?.job && S.career.job.employer === w.employer ? S.career.job : null;
        if (job) {
          job.performance = clamp((Number(job.performance) || 50) - 10, 0, 100);
          const boss = job.bossId ? S.people?.[job.bossId] : null;
          if (boss?.rel) { boss.rel.resentment = clamp((boss.rel.resentment || 0) + 12, 0, 100); boss.rel.respect = clamp((boss.rel.respect ?? 50) - 5, 0, 100); }
        }
        if (S.player?.vitals) S.player.vitals.stress = clamp(S.player.vitals.stress + 6, 0, 100);
        recordJournal(S, `${acted ? `The report at ${w.employer} was acted on.` : `Nothing visibly changed at ${w.employer} after the report.`} Then the detriment came: a warning on file, colder management, a frozen rise (modelled). Punishing a protected disclosure opens a tribunal claim paying exactly ${money(S, w.tribunalAwardLocal)} on a win, priced on the card.${rewardNote}`, 'career');
      } else {
        w.status = acted ? 'acted' : 'no_action';
        S.reputation = clamp((S.reputation ?? 55) + (acted ? 3 : 0), 0, 100);
        recordJournal(S, acted
          ? `The disclosure at ${w.employer} was acted on and no detriment followed (modelled). The wrongdoing stops; your job carries on.${rewardNote}`
          : `The disclosure at ${w.employer} led to no visible action and no detriment (modelled). A reasonable belief stayed protected even though nothing came of it.${rewardNote}`, 'career');
      }
    } else if (w.status === 'tribunal_filed' && now >= w.tribunalDueAbs) {
      if (chance(S, w.tribunalWinChance)) {
        w.status = 'tribunal_won'; w.settledLocal += w.tribunalAwardLocal;
        walletMove(S, w.tribunalAwardLocal, `Whistleblower tribunal award, ${w.employer}`, 'legal');
        r.totalRecoveredLocal += w.tribunalAwardLocal;
        recordJournal(S, `The tribunal found that ${w.employer} punished a protected disclosure and awarded exactly ${money(S, w.tribunalAwardLocal)} (modelled).`, 'career');
      } else {
        w.status = 'tribunal_lost';
        recordJournal(S, `The tribunal found for ${w.employer} on the disclosure claim. No award is paid${w.tribunalFeeLocal > 0 ? ` and the ${money(S, w.tribunalFeeLocal)} fee stays paid` : ''} (modelled).`, 'career');
      }
    }
  }
}
function tickDisputes(S, r, now) {
  for (const d of r.disputes) {
    if (d.status === 'in_court' && now >= d.courtDueAbs) {
      if (chance(S, d.courtWinChance)) {
        d.status = 'court_won'; d.settledLocal = d.courtRecoveryLocal;
        walletMove(S, d.courtRecoveryLocal, `Court recovery, ${d.otherName}`, 'legal');
        r.totalRecoveredLocal += d.courtRecoveryLocal;
        recordJournal(S, `The court found for you on the ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter} and ${d.otherName} paid exactly ${money(S, d.courtRecoveryLocal)} — the full ${money(S, d.stakeLocal)} stake plus half your fee back (modelled).`, 'life');
      } else {
        d.status = 'court_lost';
        walletMove(S, -d.courtLoseCostsLocal, `Other side's court costs, ${d.otherName}`, 'legal');
        recordJournal(S, `The court found for ${d.otherName} on the ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter}. Nothing of the ${money(S, d.stakeLocal)} stake is recovered, your ${money(S, d.courtFeeLocal)} fee stays paid, and the other side\u2019s ${money(S, d.courtLoseCostsLocal)} costs are charged on top (modelled).`, 'life');
      }
    } else if (['open', 'mediation_failed'].includes(d.status) && now - d.atAbs > 12) {
      d.status = 'soured';
      if (S.player?.vitals) S.player.vitals.stress = clamp(S.player.vitals.stress + 4, 0, 100);
      r.disputeJournalSaid[`soured:${d.kind}`] = (Number(r.disputeJournalSaid[`soured:${d.kind}`]) || 0) + 1;
      if (r.disputeJournalSaid[`soured:${d.kind}`] <= 3) recordJournal(S, `The ${DISPUTE_KINDS[d.kind].label.toLowerCase()} over ${d.matter} sat for a year and soured. The ${money(S, d.stakeLocal)} is given up and the relationship with ${d.otherName} is colder for it (modelled).`, 'life');
    }
  }
}
const entryMonthlyLocal = S => eraSalary(getCountry(S.country).annualSalaryTiers2026.entry, S.country, S.year) / 12;
function generateRedress(S, r, now) {
  /* One generation roll per road, each behind its own cooldown and
     an eligibility read of the actual life. */
  if ((r.lastGrievanceAbs == null || now - r.lastGrievanceAbs >= 18) && chance(S, 0.004)) {
    const routes = [];
    if ((S.creditCards || []).length || (S.money?.loans || []).length || num(S.money?.savings) > 0) routes.push('financial');
    if (['rent', 'owned'].includes(S.housing?.mode)) routes.push('energy');
    if (S.year >= 1990) routes.push('telecom');
    if (S.medical?.healthInsurance || S.insurance?.health) routes.push('health');
    const open = routes.filter(route => !r.grievances.some(g => g.route === route && ['open', 'with_firm', 'firm_refused', 'with_ombudsman'].includes(g.status)));
    if (open.length) {
      const route = open[Math.floor(rand(S) * open.length)];
      const loss = Math.max(round(eraUsdCost(20, S.country, S.year)), round(entryMonthlyLocal(S) * (0.1 + rand(S) * 0.5)));
      if (num(S.money?.cash) >= loss) recordGrievance(S, route, loss);
    }
  }
  if ((r.lastClassAbs == null || now - r.lastClassAbs >= 36) && chance(S, 0.002)) {
    const rule = redressRule(S);
    const kinds = Object.keys(CLASS_CASES).filter(k => S.year >= Math.max(CLASS_CASES[k].from, rule.classFrom) && CLASS_CASES[k].eligible(S));
    if (kinds.length) recordClassCase(S, kinds[Math.floor(rand(S) * kinds.length)]);
  }
  if ((r.lastWrongdoingAbs == null || now - r.lastWrongdoingAbs >= 30) && S.career?.employed && S.career?.job && chance(S, 0.003)) {
    const kinds = Object.keys(WRONGDOING);
    recordWrongdoing(S, kinds[Math.floor(rand(S) * kinds.length)]);
  }
  if ((r.lastDisputeAbs == null || now - r.lastDisputeAbs >= 24) && chance(S, 0.003)) {
    const kinds = [];
    if (['rent', 'owned'].includes(S.housing?.mode)) kinds.push('neighbour');
    if ((S.relations?.spouseIds || []).length || S.relations?.fatherId || S.relations?.motherId) kinds.push('family');
    if (S.career?.employed && S.career?.job) kinds.push('workplace');
    if (kinds.length) {
      const kind = kinds[Math.floor(rand(S) * kinds.length)];
      const stake = Math.max(round(eraUsdCost(100, S.country, S.year)), round(entryMonthlyLocal(S) * (0.3 + rand(S) * 1.2)));
      recordDispute(S, kind, stake);
    }
  }
}
export function tickRedressMonthly(S) {
  if (!S || S.gameOver || S.player?.alive === false || (S.player?.age ?? 0) < 18 || isInJail(S)) return;
  const r = ensureRedress(S);
  const now = redressAbsMonth(S);
  tickGrievances(S, r, now);
  tickClassCases(S, r, now);
  tickWrongdoing(S, r, now);
  tickDisputes(S, r, now);
  generateRedress(S, r, now);
}

/* ================= Summary, dispatch, card ================= */
export function redressSummary(S) {
  const r = ensureRedress(S);
  const rule = redressRule(S);
  return {
    rule,
    grievances: r.grievances.filter(g => ['open', 'with_firm', 'firm_refused', 'with_ombudsman'].includes(g.status)),
    classCases: r.classCases.filter(c => ['open', 'joined', 'included'].includes(c.status)),
    wrongdoing: r.wrongdoing.filter(w => ['open', 'disclosed', 'detriment', 'tribunal_filed'].includes(w.status)),
    disputes: r.disputes.filter(d => ['open', 'mediation_failed', 'in_court'].includes(d.status)),
    incidentShortfalls: (S.consumer?.incidents || [])
      .map(i => incidentShortfall(S, i.id)).filter(Boolean),
    totalRecoveredLocal: r.totalRecoveredLocal,
    routesLine: Object.keys(OMBUDSMAN_ROUTES).map(route => {
      const from = ombudsmanRouteFrom(S, route);
      return `${OMBUDSMAN_ROUTES[route].label}: ${from == null ? 'no road modelled here' : S.year >= from ? `open (modelled from ${from})` : `from ${from} (modelled)`}`;
    }).join(' · '),
  };
}
export function redressAction(S, kind, id, extra) {
  switch (kind) {
    case 'firm-complaint': return complainToFirm(S, id);
    case 'ombudsman': return fileOmbudsmanComplaint(S, id);
    case 'incident-complaint': return complainAboutIncident(S, id);
    case 'class-join': return joinClassCase(S, id);
    case 'class-opt-out': return optOutClassCase(S, id);
    case 'disclose': return discloseWrongdoing(S, id, extra?.route || 'regulator_anon', extra?.stance || 'evidence');
    case 'whistle-tribunal': return fileWhistleTribunal(S, id);
    case 'mediate': return mediateDispute(S, id);
    case 'court': return takeDisputeToCourt(S, id);
    default: return { ok: false, msg: 'That redress action is not on record.' };
  }
}
export function renderRedressHtml(S, esc) {
  if ((S.player?.age ?? 0) < 18) return '';
  const sum = redressSummary(S);
  const rule = sum.rule;
  const btn = (kind, id, label, disabled = false, extra = '') =>
    `<button class="btn btn-sm" data-action="redress" data-kind="${kind}" data-id="${esc(id)}" ${extra} ${disabled ? 'disabled' : ''}>${label}</button>`;
  const row = (title, line, buttons = '') =>
    `<div class="item-row"><div class="item-row-main"><strong>${esc(title)}</strong><span>${esc(line)}</span></div>${buttons}</div>`;
  let body = `<div class="muted ui-mb-2">When a firm takes money wrongly, complain to the firm first; a refusal opens a free ombudsman road where one exists. Mass harms arrive as collective cases with small per-person shares. Wrongdoing at work can be reported on protected roads, and a neighbour, family or workplace row can be mediated for a split fee instead of priced court. Every figure, wait, cap and rate here is modelled, not law. ${esc(sum.routesLine)}. Collective cases here are ${rule.classRegime} with a modelled ${rule.fundingPct}% funding deduction and about ${plural(rule.classWait, 'month')} to any payout. ${sum.totalRecoveredLocal > 0 ? `Redress has recovered ${esc(money(S, sum.totalRecoveredLocal))} for you so far.` : 'Nothing has been recovered through these roads yet.'}</div>`;
  for (const g of sum.grievances) {
    if (g.status === 'open') {
      const q = firmComplaintQuote(S, g.id);
      body += row(`Complaint: ${money(S, g.lossLocal)} taken by ${g.firm}`, q.line || q.lock,
        btn('firm-complaint', g.id, `Complain to the firm first · free (modelled)`, !q.ok));
    } else if (g.status === 'with_firm') {
      body += row(`Complaint with ${g.firm}: ${money(S, g.lossLocal)}`,
        `Their answer is due by ${redressMonthWords(g.firmFinalAbs)} (modelled firm-first wait). Acceptance refunds the full ${money(S, g.lossLocal)}; a refusal opens the next road.`);
    } else if (g.status === 'firm_refused') {
      const q = ombudsmanQuote(S, g.id);
      body += row(`Refused by ${g.firm}: ${money(S, g.lossLocal)}`, q.line || q.lock,
        btn('ombudsman', g.id, `File free with the ${OMBUDSMAN_ROUTES[g.route].label.toLowerCase()} · ${esc(money(S, q.awardLocal))} if upheld (modelled)`, !q.ok));
    } else {
      body += row(`With the ${OMBUDSMAN_ROUTES[g.route].label.toLowerCase()}: ${money(S, g.lossLocal)}`,
        `A decision is due by ${redressMonthWords(g.ombudsmanDueAbs)} (modelled). Upheld, it pays exactly ${money(S, g.awardLocal)}; not upheld, nothing. Complaining was free.`);
    }
  }
  for (const { incident, missingLocal } of sum.incidentShortfalls) {
    body += row(`Scam shortfall: ${money(S, missingLocal)} still missing`,
      `The bank did not put this part back. Complaining about the shortfall puts the bank first and then the free financial ombudsman road where one exists, and closes a chargeback or bank recovery on the same loss so it is never recovered twice (modelled).`,
      btn('incident-complaint', incident.id, `Complain about the ${esc(money(S, missingLocal))} shortfall · free`));
  }
  for (const c of sum.classCases) {
    if (c.status === 'open') {
      const q = classCaseQuote(S, c.id);
      body += row(`Collective case: ${c.label}`, q.line || q.lock,
        btn('class-join', c.id, `Join free · ${esc(money(S, c.netLocal))} if it settles around ${redressMonthWords(c.dueAbs)} (modelled)`, !q.ok));
    } else if (c.status === 'included') {
      body += row(`Collective case: ${c.label}`,
        `You are included unless you opt out by ${redressMonthWords(c.deadlineAbs)} (modelled opt-out regime). If it settles around ${redressMonthWords(c.dueAbs)} it pays exactly ${money(S, c.netLocal)} after the modelled ${c.fundingPct}% funding deduction; if it fails it pays nothing and you owe nothing.`,
        btn('class-opt-out', c.id, 'Opt out · no payout, not bound'));
    } else {
      body += row(`Collective case joined: ${c.label}`,
        `If it settles around ${redressMonthWords(c.dueAbs)} (modelled) it pays exactly ${money(S, c.netLocal)} after the modelled ${c.fundingPct}% funding deduction; if it fails it pays nothing and you owe nothing.`);
    }
  }
  for (const w of sum.wrongdoing) {
    if (w.status === 'open') {
      const roads = ['regulator_anon', 'regulator_named', 'internal', 'press'].map(route => {
        const q = disclosureQuote(S, w.id, route, 'evidence');
        return row(`${DISCLOSURE_ROUTES[route].label} — ${w.employer}`, q.line || q.lock,
          btn('disclose', w.id, `${esc(DISCLOSURE_ROUTES[route].label)} · free (modelled)`, !q.ok, `data-route="${route}" data-stance="evidence"`));
      }).join('');
      const ex = disclosureQuote(S, w.id, 'regulator_named', 'exaggerate');
      body += row(`Wrongdoing seen at ${w.employer}`, `You have seen that ${w.label}. Each road below reports only what you can show, at its modelled protection, detriment risk and tribunal price.`)
        + roads
        + row('Name names beyond your evidence', ex.line || ex.lock,
          btn('disclose', w.id, 'Report and exaggerate · free, unprotected if wrong (modelled)', !ex.ok, 'data-route="regulator_named" data-stance="exaggerate"'));
    } else if (w.status === 'disclosed') {
      body += row(`Disclosure made at ${w.employer}`,
        `What follows lands by about ${redressMonthWords(w.resolveAbs)} (modelled). Detriment, if it comes, opens a tribunal claim paying exactly ${money(S, w.tribunalAwardLocal)} on a win${w.rewardLocal > 0 ? `; a regulator reward of exactly ${money(S, w.rewardLocal)} pays if the regulator acts` : ''}.`);
    } else if (w.status === 'detriment') {
      const q = whistleTribunalQuote(S, w.id);
      body += row(`Detriment after disclosure at ${w.employer}`, q.line || q.lock,
        btn('whistle-tribunal', w.id, `File the tribunal claim · fee ${q.chargeLocal > 0 ? esc(money(S, q.chargeLocal)) : 'union-covered'}, ${esc(money(S, w.tribunalAwardLocal))} on a win (modelled)`, !q.ok));
    } else {
      body += row(`Tribunal claim against ${w.employer}`,
        `The hearing lands by ${redressMonthWords(w.tribunalDueAbs)} (modelled). A win pays exactly ${money(S, w.tribunalAwardLocal)}; a loss pays nothing.`);
    }
  }
  for (const d of sum.disputes) {
    if (d.status === 'in_court') {
      body += row(`${DISPUTE_KINDS[d.kind].label} in court: ${money(S, d.stakeLocal)} at stake`,
        `The hearing lands by ${redressMonthWords(d.courtDueAbs)} (modelled). A win pays exactly ${money(S, d.courtRecoveryLocal)}; a loss adds the other side\u2019s ${money(S, d.courtLoseCostsLocal)} costs.`);
    } else {
      const mq = mediationQuote(S, d.id);
      const cq = courtQuote(S, d.id);
      body += row(`${DISPUTE_KINDS[d.kind].label}: ${money(S, d.stakeLocal)} at stake`,
        d.status === 'mediation_failed'
          ? `Mediation failed and its fee stayed paid. ${cq.line || cq.lock}`
          : (mq.line || mq.lock),
        (d.status === 'open' ? btn('mediate', d.id, `Mediate · your share ${esc(money(S, mq.chargeLocal))}, ${esc(money(S, d.settlementLocal))} if it settles (modelled)`, !mq.ok) : '')
        + btn('court', d.id, `Court instead · fees ${esc(money(S, cq.chargeLocal))}, ${esc(money(S, cq.recoveryLocal))} on a win (modelled)`, !cq.ok));
    }
  }
  if (!sum.grievances.length && !sum.classCases.length && !sum.wrongdoing.length && !sum.disputes.length && !sum.incidentShortfalls.length)
    body += `<div class="muted ui-mb-2">No complaint, case, disclosure or dispute is open. These roads open on recorded events — an overcharge, a collective case that reaches you, wrongdoing seen at work, a row with a neighbour, family or employer — never on a button that invents one.</div>`;
  const openCount = sum.grievances.length + sum.classCases.length + sum.wrongdoing.length + sum.disputes.length;
  return `<details class="card tap-section" data-panel="fin-redress">
        <summary><span>Complaints, Cases &amp; Mediation</span>
          <span class="hud-pill">${openCount ? `${openCount} open matter${openCount === 1 ? '' : 's'}` : 'Nothing open'}</span>
        </summary>
        ${body}
      </details>`;
}
