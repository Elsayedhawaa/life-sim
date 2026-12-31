/* Weak32-C — digital life: ONE owner.
 *
 * Audit (2026-12-23, base weak31 fa3c47de): "data breach", "deepfake",
 * "loot box" and "self-exclusion" existed in ZERO files; "privacy"
 * was six thin mentions. A life could be scammed (weak26-C) but no
 * firm ever lost your data, no privacy right could be exercised, no
 * cloned voice ever rang your mother, a game never sold a random
 * box, and a gambler could buy treatment (weak25-B) but never bar
 * themselves from every operator at once.
 *
 * This module owns the record (S.digital) and every quote, so the
 * button, the charge and the journal cannot disagree: each action
 * charges exactly its quote function. Everything priced or dated
 * here is MODELLED and labelled so on screen: privacy-law start
 * years and response waits by country, breach notification and
 * compensation shapes, deepfake odds and losses, loot-box odds and
 * where they must be disclosed, self-exclusion schemes and terms.
 * The broad shapes are real (GDPR from 2018 in the EU/UK, Egypt's
 * and the Gulf's 2020s data laws, no general federal privacy right
 * in the USA, GAMSTOP-style multi-operator exclusion, voice-clone
 * scams from about 2020); no figure is a statute.
 *
 * Era gates are strict: no data breach before firms held your data
 * online (modelled 1995), no smartphone in-app purchase before
 * 2010, no loot box before 2012, no cloned-voice scam before 2020,
 * and no privacy request before the country's modelled law exists.
 * Losses are bounded shares of liquid money with era caps; nothing
 * here pays out more than was lost plus a capped modelled distress
 * sum, a loot-box item resells for nothing, and self-exclusion
 * pauses the weak25-B gambling standing spend instead of charging
 * it beside a blocked button (one record, no double-counting).
 */
import { ensureExtendedState, recordJournal, walletMove, nextId } from '../core/schema.js';
import { clamp, rand } from '../core/rng.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary, eraUsdCost } from '../data/economy.js';
import { adjustCreditScore } from './creditScoreScale.js';
import { adjustReputation } from './civicLife.js';
import { ensureConsumer, accountsFrozen, onlineShoppingAvailable } from './consumerRights.js';
import { dependenceOf, dependenceWord, noteHabitUse } from './habitDependence.js';
import { isInJail } from './jail.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
export const digitalAbsMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthWords = abs => {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[((abs - 1) % 12 + 12) % 12]} ${Math.floor((abs - 1) / 12)}`;
};
const entryMonthly = S => eraSalary(getCountry(S.country).annualSalaryTiers2026.entry, S.country, S.year) / 12;
const liquidOf = S => num(S.money?.cash) + num(S.money?.savings);

/* ---- Modelled tables (labelled modelled wherever printed) ---- */

/* Privacy rights by country: the year each right is modelled to
   exist, the response wait in months, and the law's plain name.
   null = that right is honestly not modelled here, and the button
   says so instead of selling a request that cannot exist. */
export const PRIVACY_LAW = {
  deu: { name: 'GDPR-style data law', access: 1978, erasure: 2018, portability: 2018, wait: 1, tier: 'strong' },
  fra: { name: 'GDPR-style data law', access: 1978, erasure: 2018, portability: 2018, wait: 1, tier: 'strong' },
  swe: { name: 'GDPR-style data law', access: 1973, erasure: 2018, portability: 2018, wait: 1, tier: 'strong' },
  nld: { name: 'GDPR-style data law', access: 1989, erasure: 2018, portability: 2018, wait: 1, tier: 'strong' },
  ita: { name: 'GDPR-style data law', access: 1996, erasure: 2018, portability: 2018, wait: 1, tier: 'strong' },
  gbr: { name: 'UK data-protection law', access: 1984, erasure: 2018, portability: 2018, wait: 1, tier: 'strong' },
  che: { name: 'Swiss data-protection law', access: 1993, erasure: 2023, portability: 2023, wait: 1, tier: 'strong' },
  bra: { name: 'LGPD-style data law', access: 2020, erasure: 2020, portability: 2020, wait: 1, tier: 'strong' },
  tur: { name: 'KVKK-style data law', access: 2016, erasure: 2016, portability: null, wait: 1, tier: 'mid' },
  egy: { name: 'Egyptian personal-data law', access: 2023, erasure: 2023, portability: 2023, wait: 2, tier: 'mid' },
  sau: { name: 'Saudi personal-data law', access: 2024, erasure: 2024, portability: 2024, wait: 2, tier: 'mid' },
  uae: { name: 'UAE personal-data law', access: 2022, erasure: 2022, portability: 2022, wait: 2, tier: 'mid' },
  jpn: { name: 'Japanese personal-information law', access: 2005, erasure: 2005, portability: null, wait: 2, tier: 'mid' },
  can: { name: 'Canadian privacy law', access: 2001, erasure: 2001, portability: null, wait: 1, tier: 'mid' },
  sgp: { name: 'Singapore data-protection law', access: 2014, erasure: null, portability: null, wait: 2, tier: 'mid' },
  aus: { name: 'Australian privacy law', access: 1988, erasure: null, portability: null, wait: 1, tier: 'mid' },
  ind: { name: 'Indian digital personal-data law', access: 2025, erasure: 2025, portability: null, wait: 2, tier: 'mid' },
  usa: { name: 'state privacy laws (no general federal right)', access: 2020, erasure: 2020, portability: 2020, wait: 2, tier: 'weak' },
};
export const privacyLawFor = country => PRIVACY_LAW[country] || null;
export const PRIVACY_KINDS = {
  access: { label: 'See my data', verb: 'access request' },
  erasure: { label: 'Erase my data', verb: 'erasure request' },
  portability: { label: 'Export my data', verb: 'portability request' },
};
/* The year a firm must tell you it lost your data (modelled).
   Before it, you find out late, or from the fraud itself. */
export const BREACH_NOTIFY_FROM = {
  usa: 2003, gbr: 2018, deu: 2018, fra: 2018, ita: 2018, nld: 2018, swe: 2018,
  che: 2023, bra: 2020, tur: 2016, can: 2018, aus: 2018, jpn: 2022, sgp: 2021,
  uae: 2022, egy: 2023, sau: 2024, ind: 2025,
};
export const BREACH_FROM = 1995;   /* firms holding your data online */
export const DEEPFAKE_FROM = 2020; /* cloned-voice / face scams */

/* Firms that can hold your data, derived from the life actually
   lived: no employer breach with no employer, no online-shop breach
   before online shopping reaches the country. */
export function digitalFirms(S) {
  const firms = [{ id: 'bank', label: 'your bank', holds: 'account, card and identity records', sensitive: true }];
  if ((S.inventory || []).some(i => i.category === 'phone') || S.year >= 2000)
    firms.push({ id: 'phone', label: 'your phone network', holds: 'number, billing and location records', sensitive: true });
  if (S.career?.employed && S.career.job)
    firms.push({ id: 'employer', label: 'your employer', holds: 'payroll, tax and identity records', sensitive: true });
  if (S.insurance?.health)
    firms.push({ id: 'health_insurer', label: 'your health insurer', holds: 'medical and claims records', sensitive: true });
  if (S.year >= 2004 && (S.player?.age ?? 0) >= 13)
    firms.push({ id: 'social', label: 'a social platform you use', holds: 'posts, contacts and viewing history', sensitive: false });
  if (onlineShoppingAvailable(S))
    firms.push({ id: 'online_shop', label: 'an online shop you use', holds: 'orders, address and saved card details', sensitive: true });
  if (S.year >= 2010)
    firms.push({ id: 'game_platform', label: 'a game platform you use', holds: 'account, purchases and saved card details', sensitive: false });
  return firms;
}
export const digitalFirm = (S, id) => digitalFirms(S).find(f => f.id === id) || null;

/* ---- The record, old-save safe ---- */
export function ensureDigital(S) {
  if (!S.digital || typeof S.digital !== 'object' || Array.isArray(S.digital))
    S.digital = {};
  const d = S.digital;
  for (const k of ['breaches', 'privacyRequests', 'deepfakes'])
    if (!Array.isArray(d[k])) d[k] = [];
  d.breaches = d.breaches.filter(b => b && typeof b === 'object' && b.id && b.firmId).slice(-20);
  d.privacyRequests = d.privacyRequests.filter(r => r && typeof r === 'object' && r.id && r.kind).slice(-30);
  d.deepfakes = d.deepfakes.filter(x => x && typeof x === 'object' && x.id && x.kind).slice(-20);
  if (!d.erasedFirms || typeof d.erasedFirms !== 'object' || Array.isArray(d.erasedFirms)) d.erasedFirms = {};
  if (d.familyCode && typeof d.familyCode !== 'object') d.familyCode = null;
  d.monitoringUntilAbs = round(num(d.monitoringUntilAbs));
  d.fraudJournalSaid = round(num(d.fraudJournalSaid));
  if (!d.iap || typeof d.iap !== 'object' || Array.isArray(d.iap)) d.iap = {};
  const iap = d.iap;
  if (!Array.isArray(iap.purchases)) iap.purchases = [];
  iap.purchases = iap.purchases.filter(p => p && typeof p === 'object' && p.id).slice(-60);
  iap.spendCapLocal = round(num(iap.spendCapLocal));
  iap.monthAbs = round(num(iap.monthAbs));
  iap.monthSpendLocal = round(num(iap.monthSpendLocal));
  iap.totalSpendLocal = round(num(iap.totalSpendLocal));
  iap.collection = round(num(iap.collection));
  if (!iap.childControls || typeof iap.childControls !== 'object') iap.childControls = { approval: false, capLocal: 0 };
  iap.childControls.approval = !!iap.childControls.approval;
  iap.childControls.capLocal = round(num(iap.childControls.capLocal));
  iap.childMonthAbs = round(num(iap.childMonthAbs));
  iap.childMonthSpendLocal = round(num(iap.childMonthSpendLocal));
  if (iap.pendingChild && (typeof iap.pendingChild !== 'object' || !num(iap.pendingChild.amountLocal))) iap.pendingChild = null;
  if (!d.gambling || typeof d.gambling !== 'object' || Array.isArray(d.gambling)) d.gambling = {};
  const g = d.gambling;
  g.excludedUntilAbs = round(num(g.excludedUntilAbs));
  g.enrolledAbs = g.enrolledAbs == null ? null : round(num(g.enrolledAbs));
  g.termMonths = round(num(g.termMonths));
  g.breaches = round(num(g.breaches));
  g.returnRequestedAbs = g.returnRequestedAbs == null ? null : round(num(g.returnRequestedAbs));
  g.depositLimitLocal = round(num(g.depositLimitLocal));
  g.pendingLimitLocal = round(num(g.pendingLimitLocal));
  g.pendingLimitFromAbs = round(num(g.pendingLimitFromAbs));
  g.monthAbs = round(num(g.monthAbs));
  g.monthSpendLocal = round(num(g.monthSpendLocal));
  g.returnedAbs = g.returnedAbs == null ? null : round(num(g.returnedAbs));
  return d;
}
export const monitoringActive = S => ensureDigital(S).monitoringUntilAbs >= digitalAbsMonth(S)
  || !!ensureConsumer(S).protection.credit_monitoring;

/* ================= Privacy rights ================= */
export function privacyRequestQuote(S, kind, firmId) {
  const d = ensureDigital(S);
  const law = privacyLawFor(S.country);
  const firm = digitalFirm(S, firmId);
  const spec = PRIVACY_KINDS[kind];
  const now = digitalAbsMonth(S);
  const q = { ok: false, kind, firm, law, chargeLocal: 0, dueAbs: now + (law?.wait || 1), lock: '' };
  if (!spec) q.lock = 'Choose access, erasure or portability first.';
  else if (!firm) q.lock = 'That firm does not hold your data in this life, so there is nothing to request from it.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 13) q.lock = 'An account of your own, and the rights over it, open at 13 (modelled).';
  else if (!law || law[kind] == null)
    q.lock = `No general ${kind} right is modelled in ${getCountry(S.country).name} under ${law ? law.name : 'its data law'} (modelled). The firm may still help if asked, but it does not have to, so no request is sold here.`;
  else if (S.year < law[kind])
    q.lock = `No ${kind} right exists here yet in ${S.year}: ${law.name} is modelled to grant it from ${law[kind]}. Before that, your data sits with the firm on its terms.`;
  else if (d.privacyRequests.some(r => r.status === 'open'))
    q.lock = 'A privacy request is already waiting for its answer. One at a time, so the wait stays honest.';
  else {
    const last = d.privacyRequests.filter(r => r.kind === kind && r.firmId === firmId && r.status !== 'open')
      .sort((a, b) => b.filedAbs - a.filedAbs)[0];
    if (last && now - last.filedAbs < 12)
      q.lock = `You already made ${kind==='portability'?'a':'an'} ${spec.verb} to ${firm.label} within the year. A repeat this soon is refused as manifestly excessive (modelled), so it is not sold again yet.`;
    else if (kind === 'erasure' && d.erasedFirms[firmId] && now - d.erasedFirms[firmId] < 24)
      q.lock = `${firm.label[0].toUpperCase()}${firm.label.slice(1)} already erased what it could. There is nothing left there to erase again yet (modelled).`;
  }
  /* Older access regimes charged a small fee; modern rights are
     free. The fee, where it exists, is the charge, exactly. */
  if (!q.lock && kind === 'access' && law && law.tier !== 'strong' && S.year < 2018)
    q.chargeLocal = round(eraUsdCost(10, S.country, S.year));
  if (!q.lock && q.chargeLocal > 0 && num(S.money?.cash) < q.chargeLocal)
    q.lock = `The access fee is ${formatMoney(q.chargeLocal, S.country)} (modelled) and needs that much cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  q.words = q.ok
    ? `${spec.label} at ${firm.label}: ${law.name} (modelled) gives you this right, the answer is due by ${monthWords(q.dueAbs)} (modelled ${law.wait} month${law.wait === 1 ? '' : 's'}), and it costs ${q.chargeLocal ? `${formatMoney(q.chargeLocal, S.country)} (modelled fee)` : 'nothing'}.`
    : q.lock;
  return q;
}
export function filePrivacyRequest(S, kind, firmId) {
  ensureExtendedState(S);
  const q = privacyRequestQuote(S, kind, firmId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = ensureDigital(S);
  if (q.chargeLocal > 0) walletMove(S, -q.chargeLocal, `Privacy ${kind} request fee`, 'bank');
  /* Outcome is decided at filing and stored, so the wait cannot be
     re-rolled by saving and reloading the month. A bank or employer
     cannot erase records the law makes it keep: that erasure is
     partial, and says so. */
  const partial = kind === 'erasure' && ['bank', 'employer', 'health_insurer'].includes(firmId);
  const refused = !partial && rand(S) < (q.law.tier === 'weak' ? 0.25 : 0.10);
  const req = {
    id: nextId(S, 'priv'), kind, firmId, firmLabel: q.firm.label, country: S.country,
    filedAbs: digitalAbsMonth(S), dueAbs: q.dueAbs, status: 'open',
    outcome: refused ? 'refused' : partial ? 'partial' : 'granted',
    chargeLocal: q.chargeLocal,
  };
  d.privacyRequests.push(req);
  const msg = `You filed ${kind==='erasure'||kind==='access'?'an':'a'} ${PRIVACY_KINDS[kind].verb} with ${q.firm.label} under ${q.law.name} (modelled)${q.chargeLocal ? ` and paid the ${formatMoney(q.chargeLocal, S.country)} fee (modelled)` : ' for free'}. The answer is due by ${monthWords(q.dueAbs)} (modelled); until then, nothing changes.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
function resolvePrivacyRequest(S, req) {
  req.status = req.outcome;
  const d = ensureDigital(S);
  if (req.outcome === 'refused') {
    recordJournal(S, `${req.firmLabel[0].toUpperCase()}${req.firmLabel.slice(1)} refused your ${PRIVACY_KINDS[req.kind].verb}: it said it could not verify your identity to its satisfaction (modelled). The right itself still exists; a fresh request can be filed next year, or sooner to a different firm.`, 'money');
    return;
  }
  if (req.kind === 'access') {
    const firm = digitalFirm(S, req.firmId);
    recordJournal(S, `${req.firmLabel[0].toUpperCase()}${req.firmLabel.slice(1)} answered your access request: it holds ${firm ? firm.holds : 'records about you'}${firm?.sensitive ? ', including identity records a thief could use' : ''} (modelled). Knowing what is held is what makes an erasure request worth filing.`, 'money');
  } else if (req.kind === 'erasure') {
    d.erasedFirms[req.firmId] = digitalAbsMonth(S);
    recordJournal(S, req.outcome === 'partial'
      ? `${req.firmLabel[0].toUpperCase()}${req.firmLabel.slice(1)} erased what it could and kept the rest: records the law makes it keep, like tax and account history, stay until their retention runs out (modelled). What was erased can no longer leak.`
      : `${req.firmLabel[0].toUpperCase()}${req.firmLabel.slice(1)} erased your data (modelled). What is not held cannot leak, so a breach there now exposes far less of you.`, 'money');
  } else {
    recordJournal(S, `${req.firmLabel[0].toUpperCase()}${req.firmLabel.slice(1)} sent your data export in a portable file (modelled). You can hand it to a rival firm instead of starting from nothing; the export itself is worth no money.`, 'money');
  }
}

/* ================= Data breach ================= */
/* One owner for a breach landing: the monthly tick rolls it, and
   this record is the only thing monitoring, fraud and compensation
   act on. The notification itself moves no money. */
export function recordDataBreach(S, firmId) {
  const d = ensureDigital(S);
  const firm = digitalFirm(S, firmId);
  if (!firm || S.year < BREACH_FROM) return null;
  const now = digitalAbsMonth(S);
  const notifyFrom = BREACH_NOTIFY_FROM[S.country] ?? 2018;
  const toldPromptly = S.year >= notifyFrom;
  const erased = !!(d.erasedFirms[firmId] && now - d.erasedFirms[firmId] < 24);
  const b = {
    id: nextId(S, 'breach'), firmId, firmLabel: firm.label, country: S.country,
    abs: now, status: 'open', toldPromptly, erased,
    exposed: erased ? 'your name and email only, because your erasure request had already removed the rest'
      : firm.holds,
    freeMonitoringMonths: toldPromptly && privacyLawFor(S.country)?.tier !== 'weak' ? 12 : 0,
    monitoringTaken: false, fraudAbs: null, fraudLossLocal: 0, fraudBlocked: false,
    compensation: null,
  };
  d.breaches.push(b);
  d.lastBreachAbs = now;
  recordJournal(S, toldPromptly
    ? `Data breach: ${firm.label} wrote to tell you its systems were broken into and ${b.exposed} were taken (modelled). ${b.freeMonitoringMonths ? `It offers ${b.freeMonitoringMonths} months of credit monitoring free (modelled). ` : ''}Freezing your accounts and watching for fraud attempts over the next months is the defence; the letter itself costs you nothing.`
    : `Data breach, learned late: ${firm.label} lost ${b.exposed} to intruders and no law here in ${S.year} made it tell you promptly (modelled), so word reached you months after the fact. Whatever was taken has had a head start.`, 'money');
  return b;
}
export function breachMonitoringQuote(S, breachId) {
  const d = ensureDigital(S);
  const b = d.breaches.find(x => x.id === breachId) || null;
  const q = { ok: false, breach: b, chargeLocal: 0, months: 12, lock: '' };
  if (!b) q.lock = 'That breach is no longer on record.';
  else if (b.monitoringTaken) q.lock = 'Monitoring from this breach is already running. Paying again buys nothing.';
  else if (monitoringActive(S)) q.lock = 'Credit monitoring is already active on your accounts, so this breach adds no second subscription to pay for.';
  else {
    q.chargeLocal = b.freeMonitoringMonths ? 0 : round(eraUsdCost(10, S.country, S.year)) * 12;
    if (q.chargeLocal > 0 && num(S.money?.cash) < q.chargeLocal)
      q.lock = `A year of monitoring bought yourself is ${formatMoney(q.chargeLocal, S.country)} (modelled) and needs that much cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}. Freezing your accounts costs nothing instead.`;
  }
  q.ok = !q.lock;
  return q;
}
export function takeBreachMonitoring(S, breachId) {
  ensureExtendedState(S);
  const q = breachMonitoringQuote(S, breachId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = ensureDigital(S);
  if (q.chargeLocal > 0) walletMove(S, -q.chargeLocal, 'Credit monitoring after a data breach', 'bank');
  q.breach.monitoringTaken = true;
  d.monitoringUntilAbs = Math.max(d.monitoringUntilAbs, digitalAbsMonth(S) + q.months);
  const msg = q.chargeLocal
    ? `You bought 12 months of credit monitoring for ${formatMoney(q.chargeLocal, S.country)} (modelled) after the breach at ${q.breach.firmLabel}. New credit in your name now pings you, and fraud attempts from the breach are stopped at the door.`
    : `You took the free 12 months of credit monitoring ${q.breach.firmLabel} offered after its breach (modelled). New credit in your name now pings you, and fraud attempts from the breach are stopped at the door.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
/* Compensation: a regulator complaint or small claim, once per
   breach, after a wait. It pays a share of a real fraud loss plus a
   capped modelled distress sum where the law is strong; with no
   loss and weak law there is honestly no claim to sell. */
export function breachCompensationQuote(S, breachId) {
  const d = ensureDigital(S);
  const b = d.breaches.find(x => x.id === breachId) || null;
  const law = privacyLawFor(S.country);
  const fee = round(eraUsdCost(25, S.country, S.year));
  const q = { ok: false, breach: b, chargeLocal: fee, payoutLocal: 0, waitMonths: law?.tier === 'strong' ? 3 : 6, lock: '' };
  if (!b) q.lock = 'That breach is no longer on record.';
  else if (b.compensation) q.lock = 'Compensation on this breach was already claimed once. One claim per breach.';
  else if (S.year < (BREACH_NOTIFY_FROM[S.country] ?? 2018) && !b.fraudLossLocal)
    q.lock = `No breach-notification or compensation route is modelled here in ${S.year} and the breach has cost you no money yet, so there is no claim to file. Freezing and monitoring are the defence that exists.`;
  else {
    const distress = law?.tier === 'strong' ? round(eraUsdCost(200, S.country, S.year))
      : law?.tier === 'mid' ? round(eraUsdCost(75, S.country, S.year)) : 0;
    q.payoutLocal = Math.min(round(eraUsdCost(1500, S.country, S.year)),
      round(b.fraudLossLocal * 0.8) + distress);
    if (q.payoutLocal <= fee)
      q.lock = `A claim here would return about ${formatMoney(q.payoutLocal, S.country)} against ${formatMoney(fee, S.country)} of paperwork (modelled), so it is not worth filing. A real fraud loss from the breach would change that.`;
    else if (num(S.money?.cash) < fee)
      q.lock = `The claim paperwork costs ${formatMoney(fee, S.country)} (modelled) and needs that much cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  }
  q.ok = !q.lock;
  return q;
}
export function claimBreachCompensation(S, breachId) {
  ensureExtendedState(S);
  const q = breachCompensationQuote(S, breachId);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -q.chargeLocal, 'Data-breach claim paperwork', 'bank');
  q.breach.compensation = {
    filedAbs: digitalAbsMonth(S), dueAbs: digitalAbsMonth(S) + q.waitMonths,
    payoutLocal: q.payoutLocal, feeLocal: q.chargeLocal, paid: false,
  };
  const msg = `You claimed compensation from ${q.breach.firmLabel} for its data breach: ${formatMoney(q.chargeLocal, S.country)} of paperwork now (modelled), about ${formatMoney(q.payoutLocal, S.country)} expected in ${q.waitMonths} months (modelled)${q.breach.fraudLossLocal ? ', most of it your fraud loss coming back' : ', for the distress and exposure'}. It is claimed once; the same breach cannot be claimed again.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
function breachFraudAttempt(S, b) {
  const now = digitalAbsMonth(S);
  if (accountsFrozen(S) || monitoringActive(S)) {
    if (!b.fraudBlocked) {
      b.fraudBlocked = true;
      recordJournal(S, `A fraud attempt using the data stolen from ${b.firmLabel} was stopped: ${accountsFrozen(S) ? 'your accounts are frozen' : 'your credit monitoring flagged it'} (modelled). The attempt cost you nothing, which is what the defence was for.`, 'money');
    }
    return;
  }
  const cap = round(eraUsdCost(2000, S.country, S.year));
  const amount = round(Math.min(entryMonthly(S) * (0.4 + rand(S) * 1.6),
    Math.max(round(eraUsdCost(20, S.country, S.year)), liquidOf(S) * 0.15), cap));
  if (amount <= 0) return;
  walletMove(S, -amount, 'Fraud using data stolen in a breach', 'bank');
  b.fraudAbs = now; b.fraudLossLocal = amount; b.status = 'fraud_hit';
  if (!b.erased) adjustCreditScore(S, -25);
  /* Breaches can be used against you more than three times in one
     life (journal census shard 2: x4); the money and credit hit
     still land every time, the journal line is capped at three
     sayings per life. */
  const d = ensureDigital(S);
  d.fraudJournalSaid += 1;
  if (d.fraudJournalSaid <= 3) recordJournal(S, `The stolen data was used: ${formatMoney(amount, S.country)} went to a fraudster working from the breach at ${b.firmLabel} (modelled)${b.erased ? '' : ', and your credit score took a hit for applications in your name'}. Freezing now stops a second attempt, and a compensation claim can bring most of the loss back.`, 'money');
}

/* ================= Deepfake / AI-clone impersonation ================= */
export function familyCodeQuote(S) {
  const d = ensureDigital(S);
  const q = { ok: false, chargeLocal: 0, lock: '' };
  if (S.gameOver) q.lock = 'This life is over.';
  else if (S.year < DEEPFAKE_FROM)
    q.lock = `No cloned voice can ring your family in ${S.year} (modelled from ${DEEPFAKE_FROM}), so a verification code defends against nothing yet.`;
  else if (d.familyCode) q.lock = 'Your family already has its verification code word. Setting a second one would only confuse the defence.';
  q.ok = !q.lock;
  return q;
}
export function setFamilyCode(S) {
  ensureExtendedState(S);
  const q = familyCodeQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  ensureDigital(S).familyCode = { setAbs: digitalAbsMonth(S) };
  const msg = 'You agreed a family verification code word (modelled): any call or message that sounds like family asking for urgent money must say the word first, and a cloned voice cannot. It costs nothing and is never written down here.';
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
/* One owner for a clone landing. With the code word set, the scam
   fails at the first question and costs nothing; without it, the
   loss is bounded and the takedown route opens. */
export function recordDeepfake(S, kind) {
  const d = ensureDigital(S);
  if (S.year < DEEPFAKE_FROM || !['voice_clone', 'fake_endorsement', 'video_call_boss'].includes(kind)) return null;
  const now = digitalAbsMonth(S);
  const x = {
    id: nextId(S, 'clone'), kind, abs: now, country: S.country,
    status: 'open', lossLocal: 0, reputationLost: 0,
    takedownDueAbs: null, warned: false, blockedByCode: false,
  };
  if (kind === 'voice_clone' && d.familyCode) {
    x.status = 'blocked'; x.blockedByCode = true;
    d.deepfakes.push(x); d.lastDeepfakeAbs = now;
    recordJournal(S, 'A cloned voice rang your family sounding exactly like you, asking for urgent money. It could not say the family code word, so nothing was sent (modelled). The code did the work it was agreed for.', 'family');
    return x;
  }
  if (kind === 'fake_endorsement') {
    x.reputationLost = Math.abs(adjustReputation(S, -6));
    recordJournal(S, `A fake video of you endorsing a get-rich scheme spread online (modelled). Your reputation took the hit for words you never said; reporting it for takedown can win some of that back, never more than was lost.`, 'money');
  } else {
    const cap = round(eraUsdCost(3000, S.country, S.year));
    const amount = round(Math.min(entryMonthly(S) * (0.5 + rand(S) * 2),
      Math.max(round(eraUsdCost(20, S.country, S.year)), liquidOf(S) * 0.20), cap));
    x.lossLocal = amount;
    if (amount > 0) walletMove(S, -amount, kind === 'voice_clone' ? 'Money sent to a cloned voice' : 'Money sent on a fake video call', 'bank');
    recordJournal(S, kind === 'voice_clone'
      ? `A cloned voice that sounded exactly like family rang asking for urgent money, and ${formatMoney(amount, S.country)} was sent before anyone checked (modelled). A family code word would have stopped it at the first question.`
      : `A fake video call that looked and sounded like your boss ordered an urgent payment, and ${formatMoney(amount, S.country)} went out before the real boss was asked (modelled).`, 'money');
  }
  d.deepfakes.push(x); d.lastDeepfakeAbs = now;
  return x;
}
export function deepfakeTakedownQuote(S, id) {
  const d = ensureDigital(S);
  const x = d.deepfakes.find(v => v.id === id) || null;
  const law = privacyLawFor(S.country);
  const q = { ok: false, incident: x, chargeLocal: 0, waitMonths: law?.tier === 'strong' ? 1 : 2, lock: '' };
  if (!x) q.lock = 'That impersonation is no longer on record.';
  else if (x.status === 'blocked') q.lock = 'The code word already stopped that clone. There is nothing to take down.';
  else if (x.takedownDueAbs != null) q.lock = 'A takedown report on this clone is already with the platform. One report per clone.';
  else if (x.status === 'resolved') q.lock = 'That clone was already taken down once.';
  q.ok = !q.lock;
  return q;
}
export function reportDeepfake(S, id) {
  ensureExtendedState(S);
  const q = deepfakeTakedownQuote(S, id);
  if (!q.ok) return { ok: false, msg: q.lock };
  q.incident.takedownDueAbs = digitalAbsMonth(S) + q.waitMonths;
  const msg = `You reported the clone to the platform for takedown (modelled). It answers in about ${q.waitMonths} month${q.waitMonths === 1 ? '' : 's'}; until then the fake stays up and warning your contacts is the other defence.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function warnContacts(S, id) {
  ensureExtendedState(S);
  const d = ensureDigital(S);
  const x = d.deepfakes.find(v => v.id === id) || null;
  if (!x) return { ok: false, msg: 'That impersonation is no longer on record.' };
  if (x.warned) return { ok: false, msg: 'Your contacts were already warned about this clone once.' };
  x.warned = true; d.warnedAbs = digitalAbsMonth(S);
  const msg = 'You warned family and contacts that a clone of you is asking for money, and that real requests from you never arrive as an urgent call (modelled). The next attempt meets people who are expecting it.';
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ================= In-game purchases / loot boxes ================= */
export const IAP_PRODUCTS = [
  { id: 'dlc_expansion', label: 'Game expansion (fixed content)', from: 2006, priceUsd: 20, random: false },
  { id: 'mobile_pack', label: 'Mobile game currency pack', from: 2010, priceUsd: 5, random: false },
  { id: 'gacha_pull', label: 'Gacha pull (random character)', from: 2010, priceUsd: 3, random: true, rarePct: 3, epicPct: 17 },
  { id: 'loot_box', label: 'Loot box (random items)', from: 2012, priceUsd: 3, random: true, rarePct: 5, epicPct: 20 },
  { id: 'battle_pass', label: 'Season battle pass', from: 2017, priceUsd: 10, random: false },
];
export const iapProduct = id => IAP_PRODUCTS.find(p => p.id === id) || null;
/* The year odds must be shown where you live (modelled); null =
   odds are honestly not disclosed here. */
export const ODDS_DISCLOSED_FROM = {
  jpn: 2012, nld: 2018, deu: 2021, fra: 2020, gbr: 2022, aus: 2024, usa: 2019,
  can: 2019, che: 2021, swe: 2020, ita: 2020, sgp: 2020, bra: 2023, ind: 2023,
  tur: 2022, egy: null, sau: null, uae: null,
};
export const oddsDisclosed = S => {
  const from = ODDS_DISCLOSED_FROM[S.country];
  return from != null && S.year >= from;
};
function iapMonth(S) {
  const d = ensureDigital(S), now = digitalAbsMonth(S);
  if (d.iap.monthAbs !== now) { d.iap.monthAbs = now; d.iap.monthSpendLocal = 0; }
  if (d.iap.childMonthAbs !== now) { d.iap.childMonthAbs = now; d.iap.childMonthSpendLocal = 0; }
  return d;
}
export function iapQuote(S, productId) {
  const d = iapMonth(S);
  const p = iapProduct(productId);
  const q = { ok: false, product: p, chargeLocal: 0, oddsWords: '', lock: '' };
  if (!p) q.lock = 'Choose a purchase first.';
  else {
    q.chargeLocal = Math.max(1, round(eraUsdCost(p.priceUsd, S.country, S.year)));
    if (p.random) q.oddsWords = oddsDisclosed(S)
      ? `Odds disclosed here (modelled): ${p.rarePct} in 100 for the rare item, ${p.epicPct} in 100 for an epic, the rest common.`
      : 'Odds are not disclosed where you live in this year (modelled), so the box sells a chance you cannot price.';
    if (S.gameOver) q.lock = 'This life is over.';
    else if ((S.player?.age ?? 0) < 13) q.lock = 'A store account of your own opens at 13 (modelled); before that, purchases are a parent\u2019s decision.';
    else if (S.year < p.from)
      q.lock = `${p.label} does not exist yet in ${S.year} (modelled from ${p.from}). ${p.from >= 2010 ? (S.year >= 2007 ? 'There is no smartphone store to buy it from.' : 'There is no store of that kind to buy it from yet.') : ''}`.trim();
    else if (p.random && S.country === 'sau')
      q.lock = 'Paid random rewards are not sold in Saudi Arabia in this model: a paid chance at a prize is treated as gambling-like and stays off the store (modelled). Fixed content is still sold.';
    else if (p.random && S.country === 'uae' && S.year < 2024)
      q.lock = 'Paid random rewards are not sold in the UAE before its licensed gaming era (modelled from 2024). Fixed content is still sold.';
    else if (d.iap.spendCapLocal > 0 && d.iap.monthSpendLocal + q.chargeLocal > d.iap.spendCapLocal)
      q.lock = `Your own monthly spend cap of ${formatMoney(d.iap.spendCapLocal, S.country)} (modelled) is reached: ${formatMoney(d.iap.monthSpendLocal, S.country)} already spent on games this month. The cap is doing its job; raise it deliberately or wait for next month.`;
    else if ((S.player?.age ?? 0) < 18 && d.iap.monthSpendLocal + q.chargeLocal > round(eraUsdCost(20, S.country, S.year)))
      q.lock = `A minor\u2019s store account is capped at ${formatMoney(round(eraUsdCost(20, S.country, S.year)), S.country)} a month here (modelled), and this would pass it.`;
    else if (num(S.money?.cash) < q.chargeLocal)
      q.lock = `${p.label} costs ${formatMoney(q.chargeLocal, S.country)} (modelled) and needs that much cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  }
  q.ok = !q.lock;
  return q;
}
export function buyIap(S, productId) {
  ensureExtendedState(S);
  const q = iapQuote(S, productId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = iapMonth(S), p = q.product;
  walletMove(S, -q.chargeLocal, `In-game purchase: ${p.label}`, 'lifestyle');
  let outcome = 'fixed content, exactly as described';
  if (p.random) {
    const roll = rand(S) * 100;
    outcome = roll < p.rarePct ? 'the rare item' : roll < p.rarePct + p.epicPct ? 'an epic item' : 'a common item';
    d.iap.collection += 1;
  }
  d.iap.monthSpendLocal += q.chargeLocal;
  d.iap.totalSpendLocal += q.chargeLocal;
  d.iap.purchases.push({ id: nextId(S, 'iap'), productId, amountLocal: q.chargeLocal, abs: digitalAbsMonth(S), outcome, child: false, refunded: false });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 1);
  const msg = p.random
    ? `You bought a ${p.label.toLowerCase()} for ${formatMoney(q.chargeLocal, S.country)} (modelled) and got ${outcome}. ${q.oddsWords} The item is cosmetic and resells for nothing; the money does not come back.`
    : `You bought the ${p.label.toLowerCase()} for ${formatMoney(q.chargeLocal, S.country)} (modelled): ${outcome}. It resells for nothing.`;
  recordJournal(S, msg, 'lifestyle');
  return { ok: true, msg };
}
export const SPEND_CAP_TIERS_USD = [0, 25, 100, 500];
export function setIapSpendCap(S, tierUsd) {
  ensureExtendedState(S);
  if (!SPEND_CAP_TIERS_USD.includes(Number(tierUsd))) return { ok: false, msg: 'Choose a spend-cap tier first.' };
  const d = iapMonth(S);
  d.iap.spendCapLocal = Number(tierUsd) ? Math.max(1, round(eraUsdCost(Number(tierUsd), S.country, S.year))) : 0;
  const msg = d.iap.spendCapLocal
    ? `Your game spend cap is set at ${formatMoney(d.iap.spendCapLocal, S.country)} a month (modelled). Purchases that would pass it are refused at the button, not after the money is gone.`
    : 'Your game spend cap is off (modelled). Nothing now stops a month of small purchases adding up.';
  recordJournal(S, msg, 'lifestyle');
  return { ok: true, msg };
}
/* Child account controls: the parent side. Approval means a child
   purchase waits for the parent's press; a cap means it can go
   through only inside the cap; neither means the stored card pays
   and the journal says so, with a refund route inside the month. */
export function minorChildren(S) {
  return (S.relations?.childIds || []).map(id => S.people?.[id])
    .filter(p => p && p.alive && p.age >= 6 && p.age < 18);
}
export function setChildControls(S, { approval = null, capUsd = null } = {}) {
  ensureExtendedState(S);
  const d = iapMonth(S);
  if (S.year < 2010) return { ok: false, msg: S.year >= 2007 ? `No smartphone store exists in ${S.year} (modelled from 2010), so there is no child account to control yet.` : `No store of that kind exists in ${S.year} (modelled from 2010), so there is no child account to control yet.` };
  if (!minorChildren(S).length) return { ok: false, msg: 'No child of yours aged 6 to 17 has a game account to control.' };
  if (approval != null) d.iap.childControls.approval = !!approval;
  if (capUsd != null) {
    if (![0, 10, 25].includes(Number(capUsd))) return { ok: false, msg: 'Choose a child cap tier first.' };
    d.iap.childControls.capLocal = Number(capUsd) ? Math.max(1, round(eraUsdCost(Number(capUsd), S.country, S.year))) : 0;
  }
  const c = d.iap.childControls;
  const msg = `Child account controls set (modelled): purchases ${c.approval ? 'wait for your approval' : 'do not wait for approval'}${c.capLocal ? `, capped at ${formatMoney(c.capLocal, S.country)} a month` : ', with no monthly cap'}.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
export function resolvePendingChildPurchase(S, approve) {
  ensureExtendedState(S);
  const d = iapMonth(S);
  const pend = d.iap.pendingChild;
  if (!pend) return { ok: false, msg: 'No child purchase is waiting for your decision.' };
  d.iap.pendingChild = null;
  if (!approve) {
    const msg = `You declined your child's game purchase of ${formatMoney(pend.amountLocal, S.country)} (modelled). Nothing was charged; the approval control did its job.`;
    recordJournal(S, msg, 'family');
    return { ok: true, msg };
  }
  if (num(S.money?.cash) < pend.amountLocal)
    return { ok: false, msg: `Approving needs ${formatMoney(pend.amountLocal, S.country)} in cash (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.` };
  walletMove(S, -pend.amountLocal, 'Child in-game purchase (approved)', 'lifestyle');
  d.iap.childMonthSpendLocal += pend.amountLocal;
  d.iap.totalSpendLocal += pend.amountLocal;
  d.iap.purchases.push({ id: nextId(S, 'iap'), productId: 'child_pack', amountLocal: pend.amountLocal, abs: digitalAbsMonth(S), outcome: 'a child game pack', child: true, refunded: false });
  const msg = `You approved your child's game purchase of ${formatMoney(pend.amountLocal, S.country)} (modelled), charged exactly as quoted.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
export function childRefundQuote(S, purchaseId) {
  const d = iapMonth(S);
  const p = d.iap.purchases.find(x => x.id === purchaseId) || null;
  const q = { ok: false, purchase: p, chargeLocal: 0, refundLocal: p ? round(p.amountLocal * 0.8) : 0, lock: '' };
  if (!p) q.lock = 'That purchase is no longer on record.';
  else if (!p.child) q.lock = 'A purchase you made yourself has no accidental-child refund on it (modelled).';
  else if (p.refunded) q.lock = 'That child purchase was already refunded once.';
  else if (digitalAbsMonth(S) - p.abs > 1) q.lock = 'The accidental-purchase refund window closed a month after the charge (modelled).';
  q.ok = !q.lock;
  return q;
}
export function claimChildRefund(S, purchaseId) {
  ensureExtendedState(S);
  const q = childRefundQuote(S, purchaseId);
  if (!q.ok) return { ok: false, msg: q.lock };
  q.purchase.refunded = true;
  walletMove(S, q.refundLocal, 'Refund: accidental child in-game purchase', 'lifestyle');
  const msg = `The store refunded ${formatMoney(q.refundLocal, S.country)} of the ${formatMoney(q.purchase.amountLocal, S.country)} your child spent (modelled 80% inside the window). The rest is gone; approval controls stop the next one.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
function tickChildPurchase(S) {
  const d = iapMonth(S);
  if (S.year < 2010 || (S.player?.age ?? 0) < 18 || !minorChildren(S).length) return;
  if (d.iap.pendingChild) return;
  if (rand(S) >= 0.08) return;
  const amount = Math.max(1, round(eraUsdCost(5 + rand(S) * 25, S.country, S.year)));
  const c = d.iap.childControls;
  if (c.approval) {
    d.iap.pendingChild = { amountLocal: amount, abs: digitalAbsMonth(S) };
    recordJournal(S, `Your child asked to buy a game pack for ${formatMoney(amount, S.country)} (modelled). It waits for your approval; nothing has been charged.`, 'family');
    return;
  }
  if (c.capLocal && d.iap.childMonthSpendLocal + amount > c.capLocal) {
    recordJournal(S, `Your child's game purchase of ${formatMoney(amount, S.country)} was refused by the child cap of ${formatMoney(c.capLocal, S.country)} a month you set (modelled). Nothing was charged.`, 'family');
    return;
  }
  if (num(S.money?.cash) < amount) return;
  walletMove(S, -amount, 'Child in-game purchase (no approval control)', 'lifestyle');
  d.iap.childMonthSpendLocal += amount;
  d.iap.totalSpendLocal += amount;
  d.iap.purchases.push({ id: nextId(S, 'iap'), productId: 'child_pack', amountLocal: amount, abs: digitalAbsMonth(S), outcome: 'a child game pack', child: true, refunded: false });
  recordJournal(S, `Your child bought a game pack for ${formatMoney(amount, S.country)} on the stored card (modelled), because no approval control was set. A refund of most of it can be claimed inside the month.`, 'family');
}

/* ================= Gambling self-exclusion ================= */
/* Multi-operator scheme by country (modelled): the year one
   enrolment bars every licensed operator, and whether the state
   lottery is inside it. null scheme = operator-by-operator only,
   said honestly. Saudi Arabia has no legal gambling to exclude
   from; the UAE scheme follows its licensed era. */
export const SELF_EXCLUSION = {
  gbr: { scheme: 'GAMSTOP-style multi-operator exclusion', from: 2018, lotteryIncluded: false },
  deu: { scheme: 'OASIS-style central exclusion register', from: 2021, lotteryIncluded: true },
  fra: { scheme: 'national self-exclusion register', from: 2020, lotteryIncluded: false },
  nld: { scheme: 'Cruks-style central exclusion register', from: 2021, lotteryIncluded: false },
  swe: { scheme: 'Spelpaus-style national exclusion', from: 2019, lotteryIncluded: true },
  ita: { scheme: 'national self-exclusion register', from: 2018, lotteryIncluded: false },
  che: { scheme: 'national exclusion list', from: 2019, lotteryIncluded: true },
  sgp: { scheme: 'national exclusion scheme', from: 2005, lotteryIncluded: true },
  aus: { scheme: 'BetStop-style national exclusion', from: 2023, lotteryIncluded: false },
  usa: { scheme: 'state self-exclusion lists', from: 2010, lotteryIncluded: false },
  can: { scheme: 'provincial self-exclusion programmes', from: 2010, lotteryIncluded: false },
  bra: { scheme: 'national self-exclusion register', from: 2024, lotteryIncluded: false },
  uae: { scheme: 'licensed-operator exclusion', from: 2024, lotteryIncluded: true },
  egy: { scheme: null, from: null, lotteryIncluded: false },
  tur: { scheme: null, from: null, lotteryIncluded: false },
  ind: { scheme: null, from: null, lotteryIncluded: false },
  jpn: { scheme: null, from: null, lotteryIncluded: false },
  sau: { scheme: null, from: null, lotteryIncluded: false },
};
export const EXCLUSION_TERMS = [6, 12, 60];
export const gamblingExcluded = S => ensureDigital(S).gambling.excludedUntilAbs >= digitalAbsMonth(S);
export function selfExclusionQuote(S, termMonths) {
  const d = ensureDigital(S);
  const spec = SELF_EXCLUSION[S.country] || { scheme: null, from: null };
  const q = { ok: false, chargeLocal: 0, termMonths: Number(termMonths), spec, untilAbs: digitalAbsMonth(S) + Number(termMonths), lock: '' };
  if (!EXCLUSION_TERMS.includes(Number(termMonths))) q.lock = 'Choose an exclusion term of 6, 12 or 60 months (modelled).';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) q.lock = 'Gambling accounts, and excluding yourself from them, open at 18.';
  else if (S.country === 'sau')
    q.lock = 'There is no legal gambling in Saudi Arabia to exclude yourself from (modelled). The ban already does the work an exclusion scheme does elsewhere.';
  else if (S.country === 'uae' && S.year < 2024)
    q.lock = 'No licensed gambling exists in the UAE yet in this year (modelled from 2024), so there is no operator to exclude yourself from.';
  else if (gamblingExcluded(S))
    q.lock = `You are already self-excluded until ${monthWords(d.gambling.excludedUntilAbs)} (modelled). It cannot be shortened or lifted early, including by you.`;
  q.ok = !q.lock;
  q.words = q.ok
    ? (spec.scheme && S.year >= spec.from
      ? `Enrol in the ${spec.scheme} (modelled) for ${termMonths} months, free: every licensed operator must refuse you${spec.lotteryIncluded ? ', state lottery included' : '; the state lottery sits outside it and stays open'}, and you cannot lift it early.`
      : `No multi-operator scheme is modelled in ${getCountry(S.country).name} in ${S.year}${spec.scheme ? ` (one is modelled from ${spec.from})` : ''}, so this enrols you operator by operator (modelled) for ${termMonths} months, free. It still binds: you cannot lift it early, and a bet placed anyway is forfeited.`)
    : q.lock;
  return q;
}
export function enrolSelfExclusion(S, termMonths) {
  ensureExtendedState(S);
  const q = selfExclusionQuote(S, termMonths);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = ensureDigital(S), now = digitalAbsMonth(S);
  d.gambling.excludedUntilAbs = q.untilAbs;
  d.gambling.enrolledAbs = now;
  d.gambling.termMonths = q.termMonths;
  d.gambling.returnRequestedAbs = null;
  const level = dependenceOf(S, 'gambling');
  const msg = `You self-excluded from gambling for ${q.termMonths} months, until ${monthWords(q.untilAbs)} (modelled), free. ${q.words.split(': ').slice(1).join(': ') || ''} Exclusion bars the door; it does not cure the pull${level > 0 ? `, which stands at ${dependenceWord(level)} and fades only with clean months` : ''}, and the standing spend on betting stops while the door is barred.`.replace(/\s+/g, ' ');
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}
/* The gate the activity button and press both read. */
export function gamblingGate(S, actId) {
  const d = ensureDigital(S), now = digitalAbsMonth(S);
  if (actId === 'gamble' && gamblingExcluded(S))
    return { ok: false, reason: `Self-excluded until ${monthWords(d.gambling.excludedUntilAbs)} (modelled). Licensed operators must refuse you, and you cannot lift it early.` };
  if (actId === 'lottery' && gamblingExcluded(S)
      && SELF_EXCLUSION[S.country]?.lotteryIncluded
      && S.year >= (SELF_EXCLUSION[S.country]?.from ?? Infinity))
    return { ok: false, reason: `Self-excluded until ${monthWords(d.gambling.excludedUntilAbs)} (modelled), and here the exclusion covers the state lottery too.` };
  if (actId === 'gamble' && d.gambling.depositLimitLocal > 0) {
    if (d.gambling.monthAbs !== now) { d.gambling.monthAbs = now; d.gambling.monthSpendLocal = 0; }
    if (d.gambling.monthSpendLocal >= d.gambling.depositLimitLocal)
      return { ok: false, reason: `Your deposit limit of ${formatMoney(d.gambling.depositLimitLocal, S.country)} a month (modelled) is reached. It resets next month; raising it takes a month to bite.` };
  }
  return { ok: true };
}
export function noteGamblingSpend(S, amountLocal) {
  const d = ensureDigital(S), now = digitalAbsMonth(S);
  if (d.gambling.monthAbs !== now) { d.gambling.monthAbs = now; d.gambling.monthSpendLocal = 0; }
  d.gambling.monthSpendLocal += round(num(amountLocal));
}
export const DEPOSIT_LIMIT_TIERS_USD = [0, 50, 200, 1000];
export function setDepositLimit(S, tierUsd) {
  ensureExtendedState(S);
  if (!DEPOSIT_LIMIT_TIERS_USD.includes(Number(tierUsd))) return { ok: false, msg: 'Choose a deposit-limit tier first.' };
  const d = ensureDigital(S), now = digitalAbsMonth(S);
  const next = Number(tierUsd) ? Math.max(1, round(eraUsdCost(Number(tierUsd), S.country, S.year))) : 0;
  const current = d.gambling.depositLimitLocal;
  /* Lowering bites now; raising (or removing) waits a cooling
     month, so a bad night cannot undo the tool in the same night. */
  if (current > 0 && (next === 0 || next > current)) {
    d.gambling.pendingLimitLocal = next;
    d.gambling.pendingLimitFromAbs = now + 1;
    const msg = `Raising your deposit limit waits a cooling month (modelled): ${next ? `the new limit of ${formatMoney(next, S.country)} a month` : 'removing the limit'} takes effect in ${monthWords(now + 1)}, and ${formatMoney(current, S.country)} a month binds until then.`;
    recordJournal(S, msg, 'health');
    return { ok: true, msg };
  }
  d.gambling.depositLimitLocal = next;
  d.gambling.pendingLimitLocal = 0; d.gambling.pendingLimitFromAbs = 0;
  const msg = next
    ? `Your gambling deposit limit is ${formatMoney(next, S.country)} a month (modelled), effective now. Lowering it is instant; raising it later will wait a cooling month.`
    : 'No deposit limit is set (modelled). The tool is there when you want it.';
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}
/* Breaching your own exclusion at an unlicensed site: the stake is
   forfeited win or lose, the exclusion extends, and the dependence
   record notes the use once — the same record weak25-B owns. */
export function breachExclusionQuote(S) {
  const d = ensureDigital(S);
  const gross = Number(S.career?.job?.monthlyGross) || 0;
  const stake = gross > 0 ? Math.max(1, Math.round(gross / 30)) : Math.max(1, round(eraUsdCost(40, S.country, S.year)));
  const q = { ok: false, chargeLocal: stake, lock: '' };
  if (!gamblingExcluded(S)) q.lock = 'You are not self-excluded, so there is no exclusion to breach. A normal bet is on the Life tab.';
  else if (num(S.money?.cash) < stake)
    q.lock = `Even an unlicensed site wants the stake of ${formatMoney(stake, S.country)} (modelled) in cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  return q;
}
export function breachSelfExclusion(S) {
  ensureExtendedState(S);
  const q = breachExclusionQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = ensureDigital(S);
  walletMove(S, -q.chargeLocal, 'Stake forfeited: bet placed while self-excluded', 'lifestyle');
  d.gambling.breaches += 1;
  d.gambling.excludedUntilAbs += 6;
  const note = noteHabitUse(S, 'gamble');
  const msg = `You bet ${formatMoney(q.chargeLocal, S.country)} at an unlicensed site while self-excluded, and the stake is forfeited win or lose (modelled): an excluded account keeps no winnings. Your exclusion now runs to ${monthWords(d.gambling.excludedUntilAbs)}.${note}`;
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}
/* Return after the term: ask, wait a cooling month, and come back
   under a deposit limit for the first stretch (modelled). */
export function returnFromExclusionQuote(S) {
  const d = ensureDigital(S), now = digitalAbsMonth(S);
  const q = { ok: false, chargeLocal: 0, lock: '', stage: '' };
  if (!d.gambling.enrolledAbs && !d.gambling.excludedUntilAbs) q.lock = 'You have never self-excluded, so there is no return to request.';
  else if (gamblingExcluded(S))
    q.lock = `Your exclusion runs to ${monthWords(d.gambling.excludedUntilAbs)} (modelled) and cannot be lifted early, including by you. The return request opens when the term ends.`;
  else if (d.gambling.returnRequestedAbs == null) { q.ok = true; q.stage = 'request'; }
  else if (now - d.gambling.returnRequestedAbs < 1) {
    q.lock = `Your return is in its cooling month (modelled): you asked in ${monthWords(d.gambling.returnRequestedAbs)}, and the door reopens in ${monthWords(d.gambling.returnRequestedAbs + 1)}, not on the night you asked.`;
  } else { q.ok = true; q.stage = 'complete'; }
  return q;
}
export function requestExclusionReturn(S) {
  ensureExtendedState(S);
  const q = returnFromExclusionQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = ensureDigital(S), now = digitalAbsMonth(S);
  if (q.stage === 'request') {
    d.gambling.returnRequestedAbs = now;
    const msg = `You asked to return from self-exclusion (modelled). A cooling month runs first: the door reopens in ${monthWords(now + 1)} if you still want it then, and a deposit limit will bind for the first stretch back.`;
    recordJournal(S, msg, 'health');
    return { ok: true, msg };
  }
  d.gambling.returnedAbs = now;
  d.gambling.enrolledAbs = null;
  d.gambling.returnRequestedAbs = null;
  d.gambling.excludedUntilAbs = 0;
  if (!d.gambling.depositLimitLocal)
    d.gambling.depositLimitLocal = Math.max(1, round(eraUsdCost(50, S.country, S.year)));
  const msg = `You returned from self-exclusion after the cooling month (modelled), under a deposit limit of ${formatMoney(d.gambling.depositLimitLocal, S.country)} a month. Excluding yourself again is open whenever you want the door barred.`;
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}

/* ================= Monthly tick ================= */
export function tickDigitalMonthly(S) {
  if (!S || S.gameOver || isInJail(S)) return;
  const d = ensureDigital(S);
  const now = digitalAbsMonth(S);
  /* Answers and payouts land on their due month, once. */
  for (const req of d.privacyRequests)
    if (req.status === 'open' && now >= req.dueAbs) resolvePrivacyRequest(S, req);
  for (const b of d.breaches) {
    if (b.compensation && !b.compensation.paid && now >= b.compensation.dueAbs) {
      b.compensation.paid = true;
      walletMove(S, b.compensation.payoutLocal, 'Data-breach compensation', 'bank');
      recordJournal(S, `${b.firmLabel[0].toUpperCase()}${b.firmLabel.slice(1)} paid ${formatMoney(b.compensation.payoutLocal, S.country)} in compensation for its data breach (modelled), after the ${formatMoney(b.compensation.feeLocal, S.country)} claim paperwork. The claim is settled and cannot be made again.`, 'money');
    }
    /* Fraud attempts ride the months after a breach, once landing. */
    if (!b.fraudAbs && now > b.abs && now - b.abs <= 6 && (S.player?.age ?? 0) >= 18) {
      const chance = (b.erased ? 0.06 : 0.18);
      if (rand(S) < chance) breachFraudAttempt(S, b);
    }
  }
  for (const x of d.deepfakes) {
    if (x.takedownDueAbs != null && x.status === 'open' && now >= x.takedownDueAbs) {
      x.status = 'resolved';
      let restored = 0;
      if (x.reputationLost > 0) restored = adjustReputation(S, Math.min(3, x.reputationLost));
      recordJournal(S, `The platform took the clone down (modelled).${restored > 0 ? ` Some of the reputation it cost came back (${restored} points), never more than the fake took.` : ' The fake is gone; any money it took stays gone.'}`, 'money');
    }
  }
  /* A pending deposit-limit raise bites after its cooling month. */
  if (d.gambling.pendingLimitFromAbs && now >= d.gambling.pendingLimitFromAbs) {
    d.gambling.depositLimitLocal = d.gambling.pendingLimitLocal;
    d.gambling.pendingLimitLocal = 0; d.gambling.pendingLimitFromAbs = 0;
    recordJournal(S, d.gambling.depositLimitLocal
      ? `Your raised deposit limit of ${formatMoney(d.gambling.depositLimitLocal, S.country)} a month now applies (modelled), after its cooling month.`
      : 'Your deposit limit is now removed (modelled), after its cooling month.', 'health');
  }
  tickChildPurchase(S);
  if ((S.player?.age ?? 0) < 18) return;
  /* A breach at a firm you use: rare, a long quiet spell after one,
     and likelier the more firms hold your data. Erasure at a firm
     takes it off the exposed list in practice. */
  if (S.year >= BREACH_FROM && (d.lastBreachAbs == null || now - d.lastBreachAbs >= 24)) {
    const firms = digitalFirms(S).filter(f => !(d.erasedFirms[f.id] && now - d.erasedFirms[f.id] < 24));
    if (firms.length && rand(S) < 0.0012 * firms.length) {
      recordDataBreach(S, firms[Math.floor(rand(S) * firms.length)].id);
    }
  }
  /* A clone attempt: rare, likelier with a public face, and a
     warned circle of contacts makes the next one harder. */
  if (S.year >= DEEPFAKE_FROM && (d.lastDeepfakeAbs == null || now - d.lastDeepfakeAbs >= 18)) {
    const followers = num(S.creatorChannel?.followers);
    let chance = 0.0012 + (followers >= 25000 ? 0.0012 : 0) + (S.career?.employed ? 0.0004 : 0);
    if (d.warnedAbs && now - d.warnedAbs < 12) chance /= 2;
    if (rand(S) < chance) {
      const kinds = followers >= 10000 || reputationHigh(S)
        ? ['voice_clone', 'fake_endorsement', 'video_call_boss']
        : ['voice_clone', 'video_call_boss'];
      recordDeepfake(S, kinds[Math.floor(rand(S) * kinds.length)]);
    }
  }
}
const reputationHigh = S => (Number(S.reputation) || 55) >= 75;

export function digitalSummary(S) {
  const d = iapMonth(S);
  const now = digitalAbsMonth(S);
  const law = privacyLawFor(S.country);
  return {
    law, firms: digitalFirms(S),
    openRequests: d.privacyRequests.filter(r => r.status === 'open'),
    pastRequests: d.privacyRequests.filter(r => r.status !== 'open').slice(-3),
    erasedFirms: d.erasedFirms,
    breaches: d.breaches.slice(-4),
    monitoringUntilAbs: d.monitoringUntilAbs,
    monitoring: monitoringActive(S),
    monitoringUntilWords: monthWords(d.monitoringUntilAbs),
    deepfakes: d.deepfakes.slice(-4),
    familyCode: !!d.familyCode,
    iap: d.iap, minorChildren: minorChildren(S),
    gambling: d.gambling, excluded: gamblingExcluded(S),
    excludedUntilWords: monthWords(d.gambling.excludedUntilAbs),
    scheme: SELF_EXCLUSION[S.country] || null,
    gamblingLevel: dependenceOf(S, 'gambling'),
    nowAbs: now,
  };
}

/* One dispatch for the panel buttons, so main.js wires one action. */
export function digitalAction(S, action, id, arg) {
  switch (action) {
    case 'privacy': return filePrivacyRequest(S, arg, id);
    case 'breach-monitoring': return takeBreachMonitoring(S, id);
    case 'breach-compensation': return claimBreachCompensation(S, id);
    case 'family-code': return setFamilyCode(S);
    case 'deepfake-report': return reportDeepfake(S, id);
    case 'deepfake-warn': return warnContacts(S, id);
    case 'iap-buy': return buyIap(S, id);
    case 'iap-cap': return setIapSpendCap(S, Number(arg));
    case 'child-approval': return setChildControls(S, { approval: arg === 'on' });
    case 'child-cap': return setChildControls(S, { capUsd: Number(arg) });
    case 'child-approve': return resolvePendingChildPurchase(S, true);
    case 'child-decline': return resolvePendingChildPurchase(S, false);
    case 'child-refund': return claimChildRefund(S, id);
    case 'exclude': return enrolSelfExclusion(S, Number(arg));
    case 'deposit-limit': return setDepositLimit(S, Number(arg));
    case 'breach-exclusion': return breachSelfExclusion(S);
    case 'exclusion-return': return requestExclusionReturn(S);
    default: return { ok: false, msg: 'Unknown digital-life action.' };
  }
}
