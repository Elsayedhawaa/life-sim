/* ============================================================================
   Weak27-B — Workplace rights: union and strike, workplace injury
   compensation, dismissal tribunal, non-compete, remote work and its
   tax-residence edge, and wage-theft / unpaid-overtime claims.
   Before (measured): no union membership existed (one lunch-meeting
   event charged a flat fee and recorded nothing, and it fired in
   Saudi Arabia and the UAE where independent unions do not exist);
   the strike-day event fired in every country and era at a flat
   250-USD-era cost that was not a day's pay; no workplace injury
   could happen to the player at all; dismissal after warnings and
   redundancy paid severance with no appeal or tribunal road; the
   non-compete blocked one employer for two years in every country
   with no enforceability, garden-leave pay, challenge or buyout;
   remote work did not exist; wage arrears could only be settled
   when the job ended, and overtime was always paid in full.
   Now: one modelled table for all 18 countries shapes each right,
   every figure is MODELLED game tuning shaped like the real
   schemes, and the screens say so; no line claims a statute.
   Money truth: each button prints the engine quote and the action
   charges or pays exactly that figure; monthly dues, injury
   deductions and garden-leave pay use the same locked formula the
   card prints. Old saves get an empty record, nothing invented.
   ========================================================================== */
import { recordJournal, walletMove, moneyEvent } from '../core/schema.js';
import { chance, clamp } from '../core/rng.js';
import { formatMoney } from '../data/countries.js';
import { computeOvertimePay } from '../data/economy.js';
import { sectorOf } from './payShape.js';
import { recordCivilLoss } from './civilClaims.js';
import { onFamilyLeave } from './parentalLeave.js';

/* union: free | restricted | none (no independent unions).
   strike: legal | restricted | illegal. duesPct of gross a month.
   injuryShare: % of gross replaced while off work after an injury;
   injuryLump: months of gross for a severe injury (lesser injuries
   scale down). tribunalWindow/Cap in months, tribunalBase the win
   chance before the case's own facts, tribunalTenure the service
   floor in months. nonCompete: unenforceable | paid (garden-leave
   pay at ncPayShare of the old gross) | enforceable.
   wagePenalty: share added to arrears when a demand succeeds. */
export const WORKPLACE_RIGHTS_RULES = {
  egy: { union: 'restricted', duesPct: 0.5, strike: 'restricted', strikePayShare: 0, injuryShare: 75, injuryLump: 6, tribunalWindow: 6, tribunalCap: 24, tribunalBase: 0.45, tribunalTenure: 3, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.25 },
  sau: { union: 'none', duesPct: 0, strike: 'illegal', strikePayShare: 0, injuryShare: 75, injuryLump: 12, tribunalWindow: 12, tribunalCap: 12, tribunalBase: 0.35, tribunalTenure: 3, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.5 },
  uae: { union: 'none', duesPct: 0, strike: 'illegal', strikePayShare: 0, injuryShare: 75, injuryLump: 12, tribunalWindow: 12, tribunalCap: 12, tribunalBase: 0.35, tribunalTenure: 3, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.5 },
  gbr: { union: 'free', duesPct: 1, strike: 'legal', strikePayShare: 50, injuryShare: 80, injuryLump: 6, tribunalWindow: 3, tribunalCap: 12, tribunalBase: 0.5, tribunalTenure: 24, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.25 },
  usa: { union: 'free', duesPct: 1.5, strike: 'legal', strikePayShare: 40, injuryShare: 66, injuryLump: 6, tribunalWindow: 6, tribunalCap: 6, tribunalBase: 0.25, tribunalTenure: 0, nonCompete: 'unenforceable', ncPayShare: 0, wagePenalty: 0.5 },
  deu: { union: 'free', duesPct: 1, strike: 'legal', strikePayShare: 60, injuryShare: 80, injuryLump: 9, tribunalWindow: 3, tribunalCap: 12, tribunalBase: 0.65, tribunalTenure: 6, nonCompete: 'paid', ncPayShare: 50, wagePenalty: 0.25 },
  can: { union: 'free', duesPct: 1.5, strike: 'legal', strikePayShare: 50, injuryShare: 85, injuryLump: 6, tribunalWindow: 6, tribunalCap: 12, tribunalBase: 0.5, tribunalTenure: 3, nonCompete: 'unenforceable', ncPayShare: 0, wagePenalty: 0.25 },
  aus: { union: 'free', duesPct: 1, strike: 'legal', strikePayShare: 40, injuryShare: 85, injuryLump: 9, tribunalWindow: 1, tribunalCap: 6, tribunalBase: 0.55, tribunalTenure: 6, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.5 },
  nld: { union: 'free', duesPct: 0.8, strike: 'legal', strikePayShare: 70, injuryShare: 70, injuryLump: 6, tribunalWindow: 2, tribunalCap: 12, tribunalBase: 0.6, tribunalTenure: 0, nonCompete: 'paid', ncPayShare: 30, wagePenalty: 0.5 },
  fra: { union: 'free', duesPct: 0.8, strike: 'legal', strikePayShare: 50, injuryShare: 80, injuryLump: 9, tribunalWindow: 12, tribunalCap: 20, tribunalBase: 0.65, tribunalTenure: 0, nonCompete: 'paid', ncPayShare: 40, wagePenalty: 0.25 },
  jpn: { union: 'free', duesPct: 1, strike: 'legal', strikePayShare: 50, injuryShare: 80, injuryLump: 9, tribunalWindow: 12, tribunalCap: 12, tribunalBase: 0.55, tribunalTenure: 0, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.5 },
  ita: { union: 'free', duesPct: 1, strike: 'legal', strikePayShare: 40, injuryShare: 75, injuryLump: 9, tribunalWindow: 6, tribunalCap: 24, tribunalBase: 0.6, tribunalTenure: 0, nonCompete: 'paid', ncPayShare: 30, wagePenalty: 0.25 },
  sgp: { union: 'restricted', duesPct: 0.5, strike: 'restricted', strikePayShare: 30, injuryShare: 75, injuryLump: 12, tribunalWindow: 6, tribunalCap: 6, tribunalBase: 0.35, tribunalTenure: 6, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.25 },
  bra: { union: 'free', duesPct: 1, strike: 'legal', strikePayShare: 50, injuryShare: 90, injuryLump: 12, tribunalWindow: 12, tribunalCap: 12, tribunalBase: 0.55, tribunalTenure: 0, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.5 },
  ind: { union: 'free', duesPct: 0.5, strike: 'legal', strikePayShare: 30, injuryShare: 50, injuryLump: 12, tribunalWindow: 12, tribunalCap: 12, tribunalBase: 0.45, tribunalTenure: 12, nonCompete: 'unenforceable', ncPayShare: 0, wagePenalty: 0.5 },
  che: { union: 'free', duesPct: 0.8, strike: 'legal', strikePayShare: 60, injuryShare: 80, injuryLump: 9, tribunalWindow: 6, tribunalCap: 6, tribunalBase: 0.45, tribunalTenure: 3, nonCompete: 'paid', ncPayShare: 30, wagePenalty: 0.25 },
  swe: { union: 'free', duesPct: 1.2, strike: 'legal', strikePayShare: 70, injuryShare: 80, injuryLump: 9, tribunalWindow: 6, tribunalCap: 24, tribunalBase: 0.65, tribunalTenure: 0, nonCompete: 'paid', ncPayShare: 60, wagePenalty: 0.5 },
  tur: { union: 'restricted', duesPct: 1, strike: 'restricted', strikePayShare: 30, injuryShare: 66, injuryLump: 12, tribunalWindow: 1, tribunalCap: 8, tribunalBase: 0.5, tribunalTenure: 6, nonCompete: 'enforceable', ncPayShare: 0, wagePenalty: 0.25 },
};
const nowAt = S => S.year * 12 + S.month;
const money = (S, n) => formatMoney(Math.round(n), S.country);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* Era shape, modelled: injury cover and tribunal awards were thinner
   in earlier decades; remote work barely existed before broadband. */
function eraScale(year) {
  if (year < 1970) return { injury: 0.7, tribunal: 0.7 };
  if (year < 1990) return { injury: 0.85, tribunal: 0.85 };
  return { injury: 1, tribunal: 1 };
}
export function workplaceRule(S, countryId = S.country) {
  return WORKPLACE_RIGHTS_RULES[countryId] || WORKPLACE_RIGHTS_RULES.usa;
}

export function ensureRightsState(S) {
  S.career ??= {};
  const r = S.career.rights;
  if (!r || typeof r !== 'object' || Array.isArray(r)) {
    S.career.rights = { union: null, strikeCooldownUntil: 0, injury: null, tribunal: null, abroadCooldownUntil: 0 };
  }
  /* Weak32-E: a string or bare tribunal record rendered its
     missing status as undefined on the Work tab; it loads as
     the absent case every reader already handles. */
  const t = S.career.rights.tribunal;
  if (t != null && (typeof t !== 'object' || Array.isArray(t)
    || typeof t.status !== 'string')) S.career.rights.tribunal = null;
  return S.career.rights;
}
const jobOf = S => (S.career?.employed && S.career?.job ? S.career.job : null);
const grossOf = S => Math.max(0, Math.round(Number(jobOf(S)?.monthlyGross) || 0));

/* ---------------- union ---------------- */
export function unionDuesFor(S) {
  const rule = workplaceRule(S);
  return Math.round(grossOf(S) * rule.duesPct / 100);
}
export function unionQuote(S) {
  const rule = workplaceRule(S);
  const r = ensureRightsState(S);
  if (rule.union === 'none') return { ok: false, block: 'There are no independent trade unions here, so there is no union to join (modelled). Wage and injury claims still run through the labour office and the courts.' };
  if (!jobOf(S)) return { ok: false, block: 'Union membership runs with a job. Join once you are employed (modelled).' };
  if (r.union) return { ok: true, member: true, dues: unionDuesFor(S), months: Math.max(0, nowAt(S) - r.union.since),
    line: `You are a union member of ${plural(Math.max(0, nowAt(S) - r.union.since), 'month')} standing. Dues are ${money(S, unionDuesFor(S))} a month (${rule.duesPct}% of gross pay, modelled), taken in each settled month while you are employed. Membership covers your tribunal fee and strengthens wage and non-compete claims (modelled).` };
  return { ok: true, member: false, dues: unionDuesFor(S),
    line: `Joining the union costs ${money(S, unionDuesFor(S))} a month in dues (${rule.duesPct}% of gross pay, modelled${rule.union === 'restricted' ? '; unions here work inside tight state rules' : ''}). Membership covers your tribunal fee, pays strike pay after 6 months, and strengthens wage and non-compete claims (modelled).` };
}
export function joinUnion(S) {
  const q = unionQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (q.member) return { ok: false, msg: 'You are already a union member.' };
  const r = ensureRightsState(S);
  r.union = { since: nowAt(S) };
  if (q.dues > 0) walletMove(S, -q.dues, 'Union dues, first month', 'career');
  recordJournal(S, `You joined the union. Dues are ${money(S, q.dues)} a month while you are employed (modelled).`, 'career');
  return { ok: true, msg: `Union member. Dues ${money(S, q.dues)} a month (modelled).` };
}
export function leaveUnion(S) {
  const r = ensureRightsState(S);
  if (!r.union) return { ok: false, msg: 'You are not a union member.' };
  r.union = null;
  recordJournal(S, 'You left the union. Dues stop from the next settled month; strike pay and fee cover end with the membership (modelled).', 'career');
  return { ok: true, msg: 'Left the union. Dues stop next month.' };
}
const unionMonths = S => { const r = ensureRightsState(S); return r.union ? Math.max(0, nowAt(S) - r.union.since) : 0; };

/* ---------------- strike ---------------- */
export const STRIKE_DAYS = 5;
export function strikeQuote(S) {
  const rule = workplaceRule(S);
  const r = ensureRightsState(S);
  const job = jobOf(S);
  if (rule.strike === 'illegal') return { ok: false, block: 'Strikes are not lawful here, and there is no union to call one (modelled). The wage-claim and tribunal roads are the ones that exist.' };
  if (!job) return { ok: false, block: 'A strike needs a job to strike from (modelled).' };
  if (!r.union) return { ok: false, block: 'Only union members can take part in a lawful strike here. Join the union first (modelled).' };
  if (unionMonths(S) < 3) return { ok: false, block: `A strike ballot needs 3 months of membership first; you have ${plural(unionMonths(S), 'month')} (modelled).` };
  if (onFamilyLeave(S)) return { ok: false, block: 'You are on family leave. A strike runs from work, not from leave (modelled).' };
  if (nowAt(S) < (r.strikeCooldownUntil || 0)) return { ok: false, block: `The last strike settled recently. Another ballot opens in ${plural(r.strikeCooldownUntil - nowAt(S), 'month')} (modelled).` };
  const lostPay = Math.round(grossOf(S) * STRIKE_DAYS / 22);
  const strikePay = unionMonths(S) >= 6 ? Math.round(lostPay * rule.strikePayShare / 100) : 0;
  return { ok: true, days: STRIKE_DAYS, lostPay, strikePay, netCost: lostPay - strikePay,
    line: `A ${STRIKE_DAYS}-day strike costs ${money(S, lostPay)} in lost pay${strikePay > 0 ? `, of which the union pays back ${money(S, strikePay)} in strike pay (${rule.strikePayShare}%, modelled)` : rule.strikePayShare > 0 ? ' with no strike pay yet (strike pay starts at 6 months of membership, modelled)' : ' with no strike pay (modelled)'}, so ${money(S, lostPay - strikePay)} in all. It may win a pay rise; it will cool things with management${rule.strike === 'restricted' ? ', and strikes here run inside tight state rules, so the risk to your standing is higher' : ''} (modelled).` };
}
export function callStrike(S) {
  const q = strikeQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  const rule = workplaceRule(S);
  const r = ensureRightsState(S);
  const job = jobOf(S);
  r.strikeCooldownUntil = nowAt(S) + 12;
  if (q.netCost > 0) walletMove(S, -q.netCost, `Strike, ${q.days} days without full pay`, 'career');
  const boss = job.bossId ? S.people?.[job.bossId] : null;
  if (boss?.rel) { boss.rel.resentment = clamp((boss.rel.resentment || 0) + (rule.strike === 'restricted' ? 10 : 6)); boss.rel.respect = clamp((boss.rel.respect ?? 50) - 2); }
  S.reputation = clamp((S.reputation ?? 55) + 2);
  S.player.vitals.stress = clamp(S.player.vitals.stress + 4);
  const won = chance(S, rule.strike === 'restricted' ? 0.3 : 0.5);
  if (won) {
    const risePct = 3;
    job.monthlyGross = Math.round(job.monthlyGross * (1 + risePct / 100));
    recordJournal(S, `The ${q.days}-day strike at ${job.employer} settled with a ${risePct}% pay rise, now ${money(S, job.monthlyGross)} gross a month. The strike cost you ${money(S, q.netCost)} in all (modelled).`, 'career');
    return { ok: true, msg: `Strike won a ${risePct}% rise. It cost ${money(S, q.netCost)} (modelled).` };
  }
  recordJournal(S, `The ${q.days}-day strike at ${job.employer} ended with no rise. It cost you ${money(S, q.netCost)} in all, and management has not forgotten it (modelled).`, 'career');
  return { ok: true, msg: `Strike ended with no rise. It cost ${money(S, q.netCost)} (modelled).` };
}

/* ---------------- workplace injury ---------------- */
const INJURY_RISK = { construction: 0.004, logistics: 0.003, health: 0.0025, engineering: 0.002, hospitality: 0.0015, retail: 0.001, energy: 0.0025 };
export function injuryRiskFor(S) {
  const job = jobOf(S);
  if (!job) return 0;
  let p = INJURY_RISK[sectorOf(job.track, job.industry)] ?? 0.0006;
  if (job.workMode === 'overtime') p *= 1.5;
  if (job.remote) p *= 0.3;
  return p;
}
export function injuryLine(S) {
  const rule = workplaceRule(S);
  const r = ensureRightsState(S);
  if (r.injury) return `You are recovering from a workplace injury: ${plural(r.injury.monthsLeft, 'month')} of recovery left, pay replaced at ${r.injury.share}% of gross (${money(S, r.injury.monthlyPay)} a month, modelled), the rest deducted in each settled month.`;
  if (!jobOf(S)) return 'Workplace injury cover runs with a job (modelled).';
  return `If you are hurt at work, pay is replaced at ${Math.round(rule.injuryShare * eraScale(S.year).injury)}% of gross while you recover, with a lump sum for a serious injury of up to ${plural(rule.injuryLump, 'month')} of gross pay (modelled). Working overtime raises the risk; working remotely lowers it.`;
}
function rollInjury(S) {
  const job = jobOf(S);
  const rule = workplaceRule(S);
  const r = ensureRightsState(S);
  if (!job || r.injury || onFamilyLeave(S)) return;
  if (!chance(S, injuryRiskFor(S))) return;
  const roll = chance(S, 0.05) ? 'severe' : chance(S, 0.26) ? 'moderate' : 'minor';
  const gross = grossOf(S);
  const share = Math.round(rule.injuryShare * eraScale(S.year).injury);
  const monthsOff = roll === 'severe' ? 6 : roll === 'moderate' ? 3 : 1;
  const lumpMonths = rule.injuryLump * (roll === 'severe' ? 1 : roll === 'moderate' ? 0.5 : 0.25);
  const lump = Math.round(gross * lumpMonths);
  const monthlyPay = Math.round(gross * share / 100);
  const deduction = Math.max(0, gross - monthlyPay);
  r.injury = { severity: roll, monthsLeft: monthsOff, share, monthlyPay, deduction, employer: job.employer, at: nowAt(S) };
  S.player.vitals.health = clamp(S.player.vitals.health - (roll === 'severe' ? 12 : roll === 'moderate' ? 6 : 3));
  S.player.vitals.stress = clamp(S.player.vitals.stress + (roll === 'severe' ? 10 : 5));
  const disputed = lump > 0 && chance(S, 0.25);
  const paidLump = disputed ? Math.floor(lump / 2) : lump;
  if (paidLump > 0) walletMove(S, paidLump, `Workplace injury compensation, ${job.employer}`, 'career');
  let disputeNote = '';
  if (disputed) {
    const withheld = lump - paidLump;
    const loss = recordCivilLoss(S, 'workplace_injury', withheld, job.employer, { frozenLocal: withheld, defendantName: job.employer });
    if (loss) loss.evidence = { kind: 'injury report', model: 'withheld half of the modelled lump sum only' };
    disputeNote = ` The employer disputes the rest: ${money(S, withheld)} is withheld and recorded as a claim you can file from the Courts tab.`;
  }
  recordJournal(S, `You were hurt at work at ${job.employer} (${roll} injury). Compensation pays ${money(S, paidLump)} now and replaces pay at ${share}% of gross (${money(S, monthlyPay)} a month) for ${plural(monthsOff, 'month')} of recovery, the rest deducted in each settled month (modelled).${disputeNote}`, 'career');
}

/* ---------------- dismissal tribunal ---------------- */
export function recordDismissalCase(S, facts = {}) {
  const r = ensureRightsState(S);
  const rule = workplaceRule(S);
  r.tribunal = {
    kind: facts.kind || 'dismissed', employer: facts.employer || 'your employer',
    gross: Math.max(0, Math.round(Number(facts.gross) || 0)),
    tenureMonths: Math.max(0, Math.round(Number(facts.tenureMonths) || 0)),
    warnings: Math.max(0, Math.round(Number(facts.warnings) || 0)),
    performance: Math.round(Number(facts.performance) || 50),
    contractType: facts.contractType || 'permanent', /* Weak36-C */
    at: nowAt(S), status: 'open', country: S.country,
    windowMonths: rule.tribunalWindow,
  };
  return r.tribunal;
}
export function tribunalQuote(S) {
  const r = ensureRightsState(S);
  const c = r.tribunal;
  if (!c) return { ok: false, block: 'No dismissal case is on record. A tribunal claim opens when an employer ends your job (modelled).' };
  const rule = workplaceRule(S, c.country || S.country);
  if (c.status === 'filed') return { ok: false, filed: true, block: `Your tribunal claim against ${c.employer} is filed. The hearing lands in ${plural(Math.max(0, c.hearingAt - nowAt(S)), 'month')} (modelled).` };
  if (c.status !== 'open') return { ok: false, block: `The tribunal case against ${c.employer} is closed (${c.status}, modelled).` };
  /* Weak36-C: agency and contractor engagements carry no dismissal
     tribunal against the hirer; the road is honestly closed. */
  if (c.contractType === 'agency') return { ok: false, block: `No tribunal claim runs against ${c.employer}: on an agency assignment the agency was your employer, not the hirer, and an assignment can end with a week's notice (modelled). Nothing is charged.` };
  if (c.contractType === 'contractor') return { ok: false, block: `No tribunal claim runs against ${c.employer}: a contractor engagement carries none of an employee's dismissal rights, and the engagement simply ended (modelled). Nothing is charged.` };
  const monthsSince = nowAt(S) - c.at;
  if (monthsSince > c.windowMonths) return { ok: false, expired: true, block: `The modelled ${plural(c.windowMonths, 'month')} window to claim against ${c.employer} has closed. Nothing is charged.` };
  if (c.tenureMonths < rule.tribunalTenure) return { ok: false, block: `A tribunal claim here needs ${plural(rule.tribunalTenure, 'month')} of service first; you had ${plural(c.tenureMonths, 'month')} at ${c.employer} (modelled). Nothing is charged.` };
  let strength = rule.tribunalBase
    + Math.min(0.15, (c.tenureMonths / 12) * 0.02)
    + (c.performance >= 70 ? 0.1 : c.performance < 45 ? -0.15 : 0)
    - c.warnings * 0.12
    + (c.kind === 'redundant' ? 0.05 : 0)
    + (r.union ? 0.1 : 0);
  strength = Math.min(0.9, Math.max(0.05, strength));
  const capMonths = Math.max(1, Math.round(rule.tribunalCap * eraScale(S.year).tribunal));
  const compMonths = Math.max(1, Math.round(capMonths * strength));
  const compensation = Math.round(c.gross * compMonths);
  const fee = r.union ? 0 : Math.round(c.gross * 0.25);
  return { ok: true, strength, compMonths, compensation, fee, windowLeft: c.windowMonths - monthsSince,
    line: `Tribunal claim against ${c.employer}: file within ${plural(c.windowMonths - monthsSince, 'month')} (modelled window). The fee is ${fee > 0 ? money(S, fee) : 'covered by your union membership'} and the hearing lands in 3 months. On the recorded facts (${plural(c.tenureMonths, 'month')} of service, ${plural(c.warnings, 'warning')} on file, performance ${c.performance}%) the case is ${strength >= 0.6 ? 'strong' : strength >= 0.4 ? 'arguable' : 'weak'}; a win pays ${money(S, compensation)} (${plural(compMonths, 'month')} of gross pay, modelled cap ${plural(capMonths, 'month')}) and softens the reference. A loss pays nothing and the fee stays paid.` };
}
export function fileTribunalClaim(S) {
  const q = tribunalQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.fee) return { ok: false, msg: `Not enough cash for the ${money(S, q.fee)} tribunal fee. Nothing is charged.` };
  const r = ensureRightsState(S);
  if (q.fee > 0) moneyEvent(S, -q.fee, { line: m => `You paid ${m} to file a tribunal claim against ${r.tribunal.employer}.`, label: 'Tribunal claim fee', category: 'legal' });
  r.tribunal.status = 'filed';
  r.tribunal.hearingAt = nowAt(S) + 3;
  r.tribunal.strength = q.strength;
  r.tribunal.compensation = q.compensation;
  r.tribunal.feePaid = q.fee;
  recordJournal(S, `You filed a tribunal claim against ${r.tribunal.employer}. The hearing is in 3 months; a win pays ${money(S, q.compensation)} (modelled).`, 'career');
  return { ok: true, msg: `Tribunal claim filed. Hearing in 3 months; a win pays ${money(S, q.compensation)} (modelled).` };
}
function tickTribunal(S) {
  const r = ensureRightsState(S);
  const c = r.tribunal;
  if (!c) return;
  if (c.status === 'open' && nowAt(S) - c.at > c.windowMonths) {
    c.status = 'expired';
    recordJournal(S, `The modelled window to claim against ${c.employer} at a tribunal has closed. The dismissal stands as recorded.`, 'career');
    return;
  }
  if (c.status !== 'filed' || nowAt(S) < c.hearingAt) return;
  if (chance(S, c.strength)) {
    c.status = 'won';
    walletMove(S, c.compensation, `Tribunal award, ${c.employer}`, 'legal');
    if (S.career.lastReference?.kind === 'poor') S.career.lastReference = { ...S.career.lastReference, kind: 'mixed', note: 'Dismissal found unfair at a tribunal (modelled).' };
    recordJournal(S, `The tribunal found for you against ${c.employer} and awarded ${money(S, c.compensation)} (modelled). Your reference no longer reads as a plain dismissal.`, 'career');
  } else {
    c.status = 'lost';
    recordJournal(S, `The tribunal found for ${c.employer}. No award is paid${c.feePaid > 0 ? ` and the ${money(S, c.feePaid)} fee stays paid` : ''} (modelled).`, 'career');
  }
}

/* ---------------- non-compete ---------------- */
export function nonCompeteQuote(S) {
  const nc = S.career?.market?.nonCompete;
  if (!nc) return { ok: false, block: 'No non-compete is on record (modelled).' };
  const rule = workplaceRule(S);
  const oldGross = Math.max(0, Math.round(Number(nc.monthlyGross) || grossOf(S)));
  const yearsLeft = Math.max(0, nc.untilYear - S.year);
  const gardenPay = rule.nonCompete === 'paid' ? Math.round(oldGross * rule.ncPayShare / 100) : 0;
  const fee = Math.round(Math.max(oldGross, grossOf(S)) * 0.5);
  const buyout = Math.round(oldGross * yearsLeft * 0.5);
  const kindLine = rule.nonCompete === 'unenforceable'
    ? 'Non-competes are modelled as unenforceable here, so a challenge removes it'
    : rule.nonCompete === 'paid'
      ? `While it runs, ${nc.employer} pays garden-leave pay of ${money(S, gardenPay)} a month (${rule.ncPayShare}% of the old gross, modelled); a challenge removes both the block and that pay`
      : 'Non-competes are modelled as enforceable here, so a challenge is a gamble and a buyout is the sure road';
  return { ok: true, employer: nc.employer, untilYear: nc.untilYear, yearsLeft, gardenPay, fee, buyout, kind: rule.nonCompete,
    line: `Non-compete with ${nc.employer} until ${nc.untilYear}: you cannot work for them until then. ${kindLine} (modelled). Challenging costs ${money(S, fee)} in fees; buying it out costs ${money(S, buyout)}.` };
}
export function challengeNonCompete(S) {
  const q = nonCompeteQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.fee) return { ok: false, msg: `Not enough cash for the ${money(S, q.fee)} challenge fee. Nothing is charged.` };
  const r = ensureRightsState(S);
  moneyEvent(S, -q.fee, { line: m => `You paid ${m} to challenge the non-compete with ${q.employer}.`, label: 'Non-compete challenge', category: 'legal' });
  const winChance = q.kind === 'unenforceable' ? 1 : q.kind === 'paid' ? 0.8 : 0.3 + (r.union ? 0.1 : 0);
  if (chance(S, winChance)) {
    S.career.market.nonCompete = null;
    recordJournal(S, `The non-compete with ${q.employer} was struck down on challenge (${money(S, q.fee)} in fees, modelled). You can work for them again${q.gardenPay > 0 ? `, and the ${money(S, q.gardenPay)} a month garden-leave pay ends with it` : ''}.`, 'career');
    return { ok: true, msg: `Non-compete struck down. Fees ${money(S, q.fee)} (modelled).` };
  }
  recordJournal(S, `The challenge to the non-compete with ${q.employer} failed. It runs until ${q.untilYear} and the ${money(S, q.fee)} fee stays paid (modelled).`, 'career');
  return { ok: true, msg: `Challenge failed. The non-compete runs until ${q.untilYear} (modelled).` };
}
export function buyOutNonCompete(S) {
  const q = nonCompeteQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.buyout) return { ok: false, msg: `Not enough cash for the ${money(S, q.buyout)} buyout. Nothing is charged.` };
  moneyEvent(S, -q.buyout, { line: m => `You paid ${m} to buy out the non-compete with ${q.employer}.`, label: 'Non-compete buyout', category: 'legal' });
  S.career.market.nonCompete = null;
  recordJournal(S, `You bought out the non-compete with ${q.employer} for ${money(S, q.buyout)} (modelled). You can work for them again.`, 'career');
  return { ok: true, msg: `Non-compete bought out for ${money(S, q.buyout)} (modelled).` };
}

/* ---------------- remote work and tax residence ---------------- */
const REMOTE_SECTORS_EARLY = ['tech', 'finance', 'media'];
const REMOTE_SECTORS_LATE = ['tech', 'finance', 'media', 'legal', 'general', 'education', 'engineering'];
export function remoteQuote(S) {
  const job = jobOf(S);
  const employer = job?.employer || 'your employer'; /* a bare old-save job ({}) has no employer name to print */
  if (!job) return { ok: false, block: 'Remote work runs with a job (modelled).' };
  if (job.remote) return { ok: true, remote: true, line: `You work remotely for ${employer} (modelled). The commute is gone and the injury risk is lower; the tax-residence edge is the thing to watch if you work from another country for more than about 6 months in a year (modelled 183-day shape).` };
  if (S.year < 2005) return { ok: false, block: `In ${S.year} remote work barely exists for a job like this; broadband and the tools are not there yet (modelled era gate).` };
  const sector = sectorOf(job.track, job.industry);
  const allowed = S.year >= 2020 ? REMOTE_SECTORS_LATE : REMOTE_SECTORS_EARLY;
  if (!allowed.includes(sector)) return { ok: false, block: `This job is done in person; ${employer} cannot run it from your home (modelled).` };
  return { ok: true, remote: false, line: `Ask ${employer} to work remotely. Approval reads your performance (${Math.round(job.performance || 50)}%) and standing; remote work removes the commute and lowers injury risk, and working from another country for more than about 6 months in a year can move your tax residence (modelled 183-day shape).` };
}
export function requestRemoteWork(S) {
  const q = remoteQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  const job = jobOf(S);
  if (q.remote) return { ok: false, msg: 'You already work remotely.' };
  const boss = job.bossId ? S.people?.[job.bossId] : null;
  const respect = boss?.rel?.respect ?? 55;
  const score = (Number(job.performance) || 50) * 0.6 + respect * 0.4;
  if (!chance(S, Math.min(0.9, Math.max(0.1, (score - 35) / 60)))) {
    recordJournal(S, `${job.employer} refused remote work for now; they want you where the team is (modelled).`, 'career');
    return { ok: false, msg: 'Remote work refused for now (modelled).' };
  }
  job.remote = true;
  recordJournal(S, `You now work remotely for ${job.employer} (modelled). Working from another country for more than about 6 months in a year can move your tax residence (modelled 183-day shape).`, 'career');
  return { ok: true, msg: 'Remote work approved (modelled).' };
}
export function endRemoteWork(S) {
  const job = jobOf(S);
  if (!job?.remote) return { ok: false, msg: 'You do not work remotely.' };
  job.remote = false;
  recordJournal(S, `You are back in the office at ${job.employer} (modelled).`, 'career');
  return { ok: true, msg: 'Back in the office (modelled).' };
}
export function abroadQuote(S, months) {
  const job = jobOf(S);
  const r = ensureRightsState(S);
  if (!job?.remote) return { ok: false, block: 'Working from abroad needs a remote job first (modelled).' };
  if (nowAt(S) < (r.abroadCooldownUntil || 0)) return { ok: false, block: `You were abroad recently. Another stint opens in ${plural(r.abroadCooldownUntil - nowAt(S), 'month')} (modelled).` };
  const tax = months > 6 ? Math.round(grossOf(S) * months * 0.15) : 0;
  return { ok: true, months, tax,
    line: months > 6
      ? `Working from another country for ${plural(months, 'month')} crosses the modelled 183-day line: tax residence can move, and settling the modelled tax bill costs ${money(S, tax)} (15% of gross pay for the stint), charged now. You also need the right to work where you land; a tourist stamp is not one (modelled).`
      : `Working from another country for ${plural(months, 'month')} stays under the modelled 183-day line, so tax residence does not move and no modelled tax bill is charged. You still need the right to work where you land; a tourist stamp is not one (modelled).` };
}
export function workFromAbroad(S, months) {
  const q = abroadQuote(S, months);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.tax) return { ok: false, msg: `Not enough cash for the ${money(S, q.tax)} modelled tax bill. Nothing is charged.` };
  const r = ensureRightsState(S);
  r.abroadCooldownUntil = nowAt(S) + 12;
  if (q.tax > 0) moneyEvent(S, -q.tax, { line: m => `You paid ${m} settling tax after working abroad for ${plural(months, 'month')}.`, label: 'Remote-work tax settlement', category: 'legal' });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 3);
  recordJournal(S, q.tax > 0
    ? `You worked from another country for ${plural(months, 'month')}, crossing the modelled 183-day line, and settled a ${money(S, q.tax)} tax bill (modelled).`
    : `You worked from another country for ${plural(months, 'month')}, under the modelled 183-day line, so tax residence did not move (modelled).`, 'career');
  return { ok: true, msg: q.tax > 0 ? `Abroad stint done; modelled tax bill ${money(S, q.tax)} settled.` : 'Abroad stint done; no modelled tax bill.' };
}

/* ---------------- wage theft / unpaid overtime ---------------- */
export function wageClaimQuote(S) {
  const arrears = S.career?.wageArrears;
  const amount = Math.max(0, Math.round(Number(arrears?.amount) || 0));
  if (amount <= 0) return { ok: false, block: 'No unpaid wages are on record. Late or short pay is recorded here when it happens (modelled).' };
  const rule = workplaceRule(S);
  const penalty = Math.round(amount * rule.wagePenalty);
  return { ok: true, amount, penalty, total: amount + penalty, employer: arrears.employer || 'your employer',
    line: `${arrears.employer || 'Your employer'} owes you ${money(S, amount)} in unpaid wages on record. Demanding payment asks for ${money(S, amount + penalty)} in all, the arrears plus a modelled ${Math.round(rule.wagePenalty * 100)}% late-pay penalty. If they refuse, the ${money(S, amount)} becomes a court claim with their money held back (modelled).` };
}
export function demandWages(S) {
  const q = wageClaimQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  const r = ensureRightsState(S);
  const rule = workplaceRule(S);
  const payChance = Math.min(0.95, (rule.union === 'none' ? 0.75 : 0.55) + (r.union ? 0.2 : 0));
  S.career.wageArrears = { amount: 0, months: 0, employer: q.employer, country: S.country };
  if (chance(S, payChance)) {
    walletMove(S, q.total, `Unpaid wages and late-pay penalty, ${q.employer}`, 'career');
    recordJournal(S, `${q.employer} paid the ${money(S, q.amount)} of unpaid wages plus a ${money(S, q.penalty)} modelled late-pay penalty, ${money(S, q.total)} in all.`, 'career');
    return { ok: true, msg: `Paid ${money(S, q.total)} in all (modelled penalty included).` };
  }
  const loss = recordCivilLoss(S, 'unpaid_wages', q.amount, q.employer, { frozenLocal: q.amount, defendantName: q.employer });
  if (loss) loss.evidence = { kind: 'payslips and arrears record', model: 'amount owed only; the modelled penalty is not part of the court claim' };
  recordJournal(S, `${q.employer} refused to pay the ${money(S, q.amount)} of unpaid wages. It is recorded as a court claim with their money held back; file it from the Courts tab (modelled).`, 'career');
  return { ok: true, msg: `Refused. The ${money(S, q.amount)} is now a court claim (modelled).` };
}
function rollOvertimeShortPay(S) {
  const job = jobOf(S);
  if (!job || job.workMode !== 'overtime' || onFamilyLeave(S)) return;
  if (!chance(S, 0.08)) return;
  const owed = computeOvertimePay(job, S.country);
  if (owed <= 0) return;
  walletMove(S, -owed, `Overtime pay withheld, ${job.employer}`, 'career');
  const arrears = S.career.wageArrears && S.career.wageArrears.employer === job.employer
    ? S.career.wageArrears : { amount: 0, months: 0, employer: job.employer, country: S.country };
  arrears.amount = Math.round(Number(arrears.amount) || 0) + owed;
  arrears.months = (Number(arrears.months) || 0) + 1;
  S.career.wageArrears = arrears;
  recordJournal(S, `${job.employer} short-paid your overtime by ${money(S, owed)} this month. It is on record as unpaid wages you can demand back with a modelled penalty.`, 'career');
}

/* ---------------- monthly tick ---------------- */
export function tickWorkplaceRightsMonthly(S) {
  if (S.gameOver || S.player?.alive === false) return;
  const r = ensureRightsState(S);
  const job = jobOf(S);
  /* Dues run with employment; the card prints this same formula. */
  if (r.union && job && !onFamilyLeave(S)) {
    const dues = unionDuesFor(S);
    if (dues > 0) walletMove(S, -dues, 'Union dues', 'career');
  }
  /* Injury recovery: salary still settles, the unreplaced share is
     deducted, so the month pays exactly the locked replacement. */
  if (r.injury && job && !onFamilyLeave(S)) {
    if (r.injury.deduction > 0) walletMove(S, -r.injury.deduction, `Workplace injury, unreplaced pay share, ${r.injury.employer}`, 'career');
    r.injury.monthsLeft -= 1;
    if (r.injury.monthsLeft <= 0) {
      recordJournal(S, `You are back at full duties at ${job.employer} after the workplace injury. Full pay resumes next month (modelled).`, 'career');
      r.injury = null;
    }
  } else if (r.injury && !job && !onFamilyLeave(S)) {
    r.injury = null;
  }
  /* Garden-leave pay while a paid non-compete runs. */
  const ncq = nonCompeteQuote(S);
  if (ncq.ok && ncq.gardenPay > 0 && ncq.yearsLeft > 0) {
    walletMove(S, ncq.gardenPay, `Garden-leave pay, ${ncq.employer}`, 'career');
  }
  if (job?.remote) S.player.vitals.stress = clamp(S.player.vitals.stress - 1);
  tickTribunal(S);
  rollOvertimeShortPay(S);
  rollInjury(S);
}

/* ---------------- standing for the card ---------------- */
export function workplaceRightsStanding(S) {
  const rule = workplaceRule(S);
  return {
    rule,
    union: unionQuote(S),
    strike: strikeQuote(S),
    injuryLine: injuryLine(S),
    tribunal: tribunalQuote(S),
    nonCompete: nonCompeteQuote(S),
    remote: remoteQuote(S),
    abroad3: abroadQuote(S, 3),
    abroad7: abroadQuote(S, 7),
    wages: wageClaimQuote(S),
  };
}
