/* Weak37-D — DEATH ADMINISTRATION & BEREAVEMENT: residuals only.
 *
 * Verified owners already standing, read not rebuilt: funeral
 * wishes, prepaid plan, grave plot, arranging a spouse's or parent's
 * funeral and bereavement leave (funeralWishes, weak26-D); probate
 * route, contest, missing heir and dormant assets for the PLAYER'S
 * own estate (estateSettlementDepth, weak31-D); the bereavement
 * payment for a widowed player (benefitsSupport, weak36-B); estate
 * shares and the probate payment of a dead relative's estate
 * (estateShares / soulEngine). Grep before this slice: burial plot,
 * headstone, coroner, inquest, post-mortem and letters of
 * administration matched zero files.
 *
 * This module owns what happens around a kin death that nobody
 * owned: registering the death and buying certificate copies, a
 * coroner-style referral where the recorded cause makes it real
 * (the funeral cannot precede the release), telling the offices
 * (one service where the era has one, by hand where it does not),
 * letters of administration where there is no will against probate
 * where there is, executor duties and a professional executor's
 * fee, accounts frozen until the grant, the burial plot's lease
 * term, a headstone with upkeep, ashes choices, exhumation locks,
 * funeral-cost help where it stands, a survivor pension claim with
 * a wait and a backdating cap, and a bounded anniversary. Every
 * fee is quoted by the function that charges it, deducted once
 * from the player's cash as the named payer; the estate shares
 * themselves stay with their existing owner and are never paid a
 * second time here. All figures are modelled and labelled so. */
import { ensureExtendedState, recordJournal, walletMove } from '../core/schema.js';
import { countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraUsdCost, convertCurrency } from '../data/economy.js';
import { deathAdminRules, MANUAL_NOTIFY_OFFICES } from '../data/deathAdminData.js';
import { ensureFuneralWishes, BEREAVEMENT_LEAVE_DAYS } from './funeralWishes.js';
import { esc } from '../core/htmlEscape.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const money = (S, v) => formatMoney(round(v), S.country);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const nameOf = p => p?.fullName || p?.firstName || 'They';
const usd = (S, v) => round(eraUsdCost(v, S.country, S.year));

export function ensureDeathAdmin(S) {
  if (!S.deathAdmin || typeof S.deathAdmin !== 'object' || Array.isArray(S.deathAdmin))
    S.deathAdmin = { cases: {}, survivor: null, remembrance: {}, anniversarySeen: {} };
  const d = S.deathAdmin;
  if (!d.cases || typeof d.cases !== 'object' || Array.isArray(d.cases)) d.cases = {};
  for (const [id, c] of Object.entries(d.cases))
    if (!c || typeof c !== 'object' || Array.isArray(c)) delete d.cases[id];
  if (d.survivor != null && (typeof d.survivor !== 'object' || Array.isArray(d.survivor))) d.survivor = null;
  if (!d.remembrance || typeof d.remembrance !== 'object' || Array.isArray(d.remembrance)) d.remembrance = {};
  if (!d.anniversarySeen || typeof d.anniversarySeen !== 'object' || Array.isArray(d.anniversarySeen)) d.anniversarySeen = {};
  return d;
}

/* Kin whose death the player administers: spouse or partner, parent,
   child, sibling. Read from the relations record and the role, so a
   widowed spouse whose list was cleared still stands. */
export function deathAdminKin(S) {
  const rel = S.relations || {};
  const wanted = new Map();
  const add = (id, relation) => { if (id && !wanted.has(id)) wanted.set(id, relation); };
  for (const id of rel.widowedSpouseIds || []) add(id, 'spouse');
  for (const id of rel.spouseIds || []) add(id, 'spouse');
  add(rel.partnerId, 'partner');
  add(rel.fatherId, 'father'); add(rel.motherId, 'mother');
  for (const id of rel.childIds || []) add(id, 'child');
  for (const id of rel.siblingIds || []) add(id, 'sibling');
  for (const p of Object.values(S.people || {})) {
    if (!p || p.alive || !p.deathYear) continue;
    if (['spouse', 'partner', 'father', 'mother', 'child', 'sibling'].includes(p.role))
      add(p.id, p.role);
  }
  return [...wanted.entries()]
    .map(([id, relation]) => ({ person: S.people?.[id], relation }))
    .filter(x => x.person && !x.person.alive && x.person.deathYear)
    .sort((a, b) => ((b.person.deathYear * 12 + (b.person.deathMonth || 1))
      - (a.person.deathYear * 12 + (a.person.deathMonth || 1))));
}
const kinOf = (S, personId) => deathAdminKin(S).find(x => x.person.id === personId) || null;
const deathAbs = p => (Number(p.deathYear) || 0) * 12 + (Number(p.deathMonth) || 1);

/* A referral stands only where the recorded cause makes it real: an
   accident, or no cause recorded at all. A diagnosed illness and
   old age are certified by the doctor who attended, and no coroner
   is invented for them. */
export function referralFor(S, person) {
  const rules = deathAdminRules(S.country);
  const cause = String(person?.deathCause || '').trim().toLowerCase();
  const needed = !cause || cause.includes('accident');
  if (!needed) return { needed: false, reason: '', inquest: false, postMortem: false, releaseAbs: deathAbs(person) };
  const inquest = !!rules?.inquest;
  return {
    needed: true,
    reason: cause.includes('accident')
      ? 'the death followed an accident'
      : 'no cause of death is recorded',
    inquest,
    postMortem: !!rules?.postMortem,
    /* The body is released after the post-mortem; an inquest opens
       later and does not hold the funeral once released. Modelled
       in whole months, the game's grain. */
    releaseAbs: deathAbs(person) + 1,
  };
}

function adultLock(S, what) {
  if (S.gameOver) return 'This life is over.';
  if ((S.player?.age ?? 0) < 18) return `${what} is done by an adult relative until you are 18.`;
  return '';
}
function caseLock(S, personId) {
  const lock = adultLock(S, 'Death administration');
  if (lock) return lock;
  if (!kinOf(S, personId)) return 'That death is not a spouse, partner, parent, child or sibling on your record.';
  return '';
}
const getCase = (S, personId) => ensureDeathAdmin(S).cases[personId] || null;

/* ---- Open the case: frozen accounts named exact ---- */
export function openDeathCaseQuote(S, personId) {
  const kin = kinOf(S, personId);
  const rules = deathAdminRules(S.country);
  const q = { ok: false, person: kin?.person || null, relation: kin?.relation || null, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!rules) q.lock = `Death administration is not modelled in ${countryNameInSentence(S.country)}.`;
  else if (getCase(S, personId)) q.lock = `The administration of ${nameOf(kin.person)}'s death is already open and recorded. It is not opened twice.`;
  q.ok = !q.lock;
  if (q.ok) {
    q.referral = referralFor(S, kin.person);
    q.frozenLocal = round(num(kin.person.career?.savingsLocal) + num(kin.person.savingsLocal));
    q.hasWill = !!(kin.person.willPlan?.draftedYear || kin.person.willPlan?.primaryHeirId);
  }
  return q;
}
export function openDeathCase(S, personId) {
  ensureExtendedState(S);
  const q = openDeathCaseQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const rules = deathAdminRules(S.country);
  const d = ensureDeathAdmin(S);
  d.cases[personId] = {
    personId, relation: q.relation, country: S.country, openedAbs: absMonth(S),
    registeredAbs: null, certCopies: 0, certFeePaid: 0,
    referral: q.referral.needed ? { ...q.referral, name: rules.referralName } : null,
    notifiedAbs: null, notifiedHow: null, grant: null,
    frozenLocal: q.frozenLocal, hasWill: q.hasWill,
    headstone: null, ashes: null, plotLease: null, funeralHelp: null,
    exhumedAbs: null, feesPaidTotal: 0,
  };
  syncPlotLease(S, personId);
  const name = nameOf(q.person);
  const parts = [`Administration opened for ${name}, your ${q.relation}.`];
  if (q.referral.needed)
    parts.push(`Because ${q.referral.reason}, the death is referred to ${rules.referralName} (modelled)${q.referral.postMortem ? ' and a post-mortem examination is held' : ''}${q.referral.inquest ? ', and an inquest will be opened' : ''}. The funeral cannot be held until the body is released, about a month after the death.`);
  else
    parts.push(`The recorded cause needs no referral: the attending doctor certifies the death, and no coroner is involved (modelled).`);
  parts.push(q.frozenLocal > 0
    ? `${name}'s recorded savings of ${money(S, q.frozenLocal)} are frozen from the death until the grant is issued; the estate settlement pays the shares then, and nothing is paid twice.`
    : `No savings stand recorded in ${name}'s name, so no account is frozen; the estate settlement still pays any shares from its own record.`);
  parts.push(q.hasWill
    ? `A will stands recorded, so the road is ${rules.grantWill} (modelled).`
    : `No will stands recorded, so the road is ${rules.grantNoWill} (modelled).`);
  const msg = parts.join(' ');
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* The burial plot's lease follows the arrangement record: stamped
   from the arrangement's own year, so a case opened after the
   funeral reads the same term. */
function syncPlotLease(S, personId) {
  const c = getCase(S, personId);
  if (!c || c.plotLease || c.exhumedAbs) return;
  const arr = ensureFuneralWishes(S).arrangements[personId];
  if (!arr || arr.kind !== 'burial') return;
  const rules = deathAdminRules(arr.country || S.country);
  if (!rules) return;
  c.plotLease = {
    years: rules.plotLeaseYears, words: rules.plotWords,
    fromYear: arr.year, expiresYear: rules.plotLeaseYears ? arr.year + rules.plotLeaseYears : null,
    renewals: 0, expired: false,
  };
}

/* ---- Register the death, buy certificate copies ---- */
export const CERT_COPY_CHOICES = [1, 3, 5];
export function registerDeathQuote(S, personId, copies = 3) {
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  const n = CERT_COPY_CHOICES.includes(copies) ? copies : 3;
  const fee = rules ? usd(S, rules.certCopyUsd) * n : 0;
  const q = { ok: false, copies: n, fee, perCopy: rules ? usd(S, rules.certCopyUsd) : 0, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first, so the referral and the frozen accounts are named.';
  else if (c.registeredAbs) q.lock = `This death is already registered, with ${plural(c.certCopies, 'certificate copy').replace('copys', 'copies')} bought for ${money(S, c.certFeePaid)}. It is not registered or charged twice.`;
  else if (c.referral && absMonth(S) < c.referral.releaseAbs)
    q.lock = `${c.referral.name[0].toUpperCase()}${c.referral.name.slice(1)} still holds the case (modelled): registration waits for the release, and an interim certificate covers the funeral and the bank meanwhile.`;
  else if (num(S.money?.cash) < fee)
    q.lock = `${plural(n, 'certificate copy').replace('copys', 'copies')} cost ${money(S, fee)} (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function registerDeath(S, personId, copies = 3) {
  ensureExtendedState(S);
  const q = registerDeathQuote(S, personId, copies);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  const person = S.people[personId];
  if (q.fee > 0) walletMove(S, -q.fee, `Death certificate copies for ${nameOf(person)}`, 'family');
  c.registeredAbs = absMonth(S); c.certCopies = q.copies; c.certFeePaid = q.fee;
  c.feesPaidTotal += q.fee;
  const msg = q.fee > 0
    ? `Death registered at ${rules.registrar} (modelled, within the ${plural(rules.registerDays, 'day')} the rules allow). You bought ${q.copies} certified ${q.copies === 1 ? 'copy' : 'copies'} of the death certificate for ${money(S, q.fee)} in all, paid from your cash as the person administering the estate; banks, the pension office and the grant application each ask for one.`
    : `Death registered at ${rules.registrar} (modelled, within the ${plural(rules.registerDays, 'day')} the rules allow). Certificate copies are free here, and you took ${q.copies} for the bank, the pension office and the grant application.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Tell the offices ---- */
export function notifyOfficesQuote(S, personId) {
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  const service = rules?.tellOnceFrom && S.year >= rules.tellOnceFrom ? rules.tellOnceName : null;
  const q = { ok: false, service, offices: MANUAL_NOTIFY_OFFICES, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first.';
  else if (!c.registeredAbs) q.lock = 'Register the death first: the offices are told from the registration.';
  else if (c.notifiedAbs) q.lock = `The offices were already told (${c.notifiedHow}). They are not told twice.`;
  q.ok = !q.lock;
  return q;
}
export function notifyOffices(S, personId) {
  ensureExtendedState(S);
  const q = notifyOfficesQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  c.notifiedAbs = absMonth(S);
  c.notifiedHow = q.service ? `through ${q.service}` : 'office by office, by hand';
  const msg = q.service
    ? `One notification through ${q.service} (modelled, standing here since ${rules.tellOnceFrom}) told the tax office, the pension office and the other state offices of the death. It was free, and the bank still asks for its own certificate copy.`
    : `No single notification service stands in ${countryNameInSentence(S.country)} in ${S.year} (modelled${rules.tellOnceFrom ? `; one arrives around ${rules.tellOnceFrom}` : ''}), so you told each office yourself: ${MANUAL_NOTIFY_OFFICES.join(', ')}. It was free, and it took the letters and calls it took.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- The grant: probate with a will, letters without ---- */
export const EXECUTOR_DUTIES = [
  'gather the assets and the debts into one list',
  'pay the funeral and administration costs from the estate',
  'pay any tax the estate owes',
  'distribute what remains to the heirs the law or the will names',
  'keep records the heirs can inspect',
];
export function grantQuote(S, personId, executor = 'family') {
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  const prof = executor === 'professional';
  const grantFee = rules ? usd(S, rules.grantFeeUsd) : 0;
  const executorFee = prof && c && rules ? round(c.frozenLocal * rules.executorFeePct / 100) : 0;
  const q = { ok: false, executor: prof ? 'professional' : 'family', grantFee, executorFee,
    total: grantFee + executorFee, waitMonths: rules?.grantWaitMonths || 0,
    grantName: c ? (c.hasWill ? rules.grantWill : rules.grantNoWill) : '', duties: EXECUTOR_DUTIES, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first.';
  else if (!c.registeredAbs) q.lock = 'Register the death first: the grant application carries a certificate copy.';
  else if (c.grant) q.lock = `The application for ${c.grant.name} is already in, ${money(S, c.grant.feePaid + c.grant.executorFeePaid)} paid. It is not applied or charged twice.`;
  else if (prof && !(rules.executorFeePct > 0))
    q.lock = `A professional executor is not modelled in ${countryNameInSentence(S.country)}: the family administers the estate under ${rules.grantNoWill} (modelled), and no executor fee stands to pay.`;
  else if (prof && c.frozenLocal <= 0)
    q.lock = 'A professional executor charges a share of the recorded estate (modelled), and no savings stand recorded here to charge it against. The family road is free.';
  else if (num(S.money?.cash) < q.total)
    q.lock = `Applying for ${q.grantName} costs ${money(S, q.total)} in all (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function applyForGrant(S, personId, executor = 'family') {
  ensureExtendedState(S);
  const q = grantQuote(S, personId, executor);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  const person = S.people[personId];
  if (q.total > 0) walletMove(S, -q.total, `Application for ${q.grantName} (${nameOf(person)})`, 'family');
  c.grant = {
    kind: c.hasWill ? 'will' : 'no-will', name: q.grantName, executor: q.executor,
    feePaid: q.grantFee, executorFeePaid: q.executorFee,
    appliedAbs: absMonth(S), readyAbs: absMonth(S) + q.waitMonths, issuedAbs: null,
  };
  c.feesPaidTotal += q.total;
  const msg = `Application made for ${q.grantName} (modelled): ${money(S, q.grantFee)} court and registry fee${q.executorFee > 0 ? ` and ${money(S, q.executorFee)} for a professional executor, ${deathAdminRules(S.country).executorFeePct}% of the recorded savings` : ', with you administering as family executor for no fee'}, paid from your cash once. The executor's duties are to ${EXECUTOR_DUTIES.join('; ')}. The grant is expected in about ${plural(q.waitMonths, 'month')}; until it issues, the recorded savings of ${money(S, c.frozenLocal)} stay frozen, and the estate settlement pays the shares from its own record when it does.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Headstone, ashes, plot lease, exhumation ---- */
export const HEADSTONE_TIERS = [
  { id: 'simple', label: 'Simple', mult: 0.6 },
  { id: 'standard', label: 'Standard', mult: 1 },
  { id: 'grand', label: 'Grand', mult: 1.8 },
];
const arrangementOf = (S, personId) => ensureFuneralWishes(S).arrangements[personId] || null;
export function headstoneQuote(S, personId, tierId = 'standard') {
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  const tier = HEADSTONE_TIERS.find(t => t.id === tierId) || HEADSTONE_TIERS[1];
  const price = rules ? round(usd(S, rules.headstoneUsd) * tier.mult) : 0;
  const arr = arrangementOf(S, personId);
  const q = { ok: false, tier: tier.id, tierLabel: tier.label, price, upkeepYearly: round(price * 0.02), lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first.';
  else if (rules.headstoneLock) q.lock = rules.headstoneLock;
  else if (!arr || arr.kind !== 'burial')
    q.lock = 'A headstone stands over a burial you arranged. No burial arrangement by you stands recorded for this death.';
  else if (c.headstone) q.lock = `A ${c.headstone.tier} headstone already stands, bought for ${money(S, c.headstone.pricePaid)}. It is not bought twice.`;
  else if (c.exhumedAbs) q.lock = 'The remains were exhumed and moved; no headstone stands to buy over this plot.';
  else if (absMonth(S) < (arr.year * 12 + arr.month) + 6)
    q.lock = 'The ground must settle before a stone is set (modelled, about 6 months after the burial), or the stone leans as the earth sinks.';
  else if (num(S.money?.cash) < price)
    q.lock = `A ${tier.label.toLowerCase()} headstone here is ${money(S, price)} (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function buyHeadstone(S, personId, tierId = 'standard') {
  ensureExtendedState(S);
  const q = headstoneQuote(S, personId, tierId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  const person = S.people[personId];
  walletMove(S, -q.price, `Headstone for ${nameOf(person)}`, 'family');
  c.headstone = { tier: q.tier, pricePaid: q.price, upkeepYearly: q.upkeepYearly, lastUpkeepYear: S.year, boughtYear: S.year };
  c.feesPaidTotal += q.price;
  syncPlotLease(S, personId);
  const msg = `A ${q.tierLabel.toLowerCase()} headstone now stands over ${nameOf(person)}'s grave, ${money(S, q.price)} paid from your cash at modelled prices. Keeping it clean and lettered is about ${money(S, q.upkeepYearly)} a year (modelled), charged each December${c.plotLease?.years ? `, and the plot itself is ${c.plotLease.words}` : ''}.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

export const ASHES_CHOICES = [
  { id: 'garden', label: 'Scatter in the memorial garden', usd: 120 },
  { id: 'urn', label: 'Keep the urn at home', usd: 180 },
  { id: 'inter', label: 'Inter the ashes in a plot', usd: 650 },
  { id: 'sea', label: 'Scatter at sea', usd: 300 },
];
export function ashesQuote(S, personId, choiceId) {
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  const choice = ASHES_CHOICES.find(x => x.id === choiceId) || null;
  const arr = arrangementOf(S, personId);
  const q = { ok: false, choice, fee: choice ? usd(S, choice.usd) : 0, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first.';
  else if (!choice) q.lock = 'Choose where the ashes rest first.';
  else if (rules.ashesLock) q.lock = rules.ashesLock;
  else if (!arr || arr.kind !== 'cremation')
    q.lock = 'Ashes follow a cremation you arranged. No cremation arrangement by you stands recorded for this death.';
  else if (c.ashes) q.lock = `The ashes already rest: ${c.ashes.label.toLowerCase()}, ${money(S, c.ashes.feePaid)} paid. They are not placed twice.`;
  else if (num(S.money?.cash) < q.fee)
    q.lock = `${choice.label} costs ${money(S, q.fee)} (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function placeAshes(S, personId, choiceId) {
  ensureExtendedState(S);
  const q = ashesQuote(S, personId, choiceId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  const person = S.people[personId];
  if (q.fee > 0) walletMove(S, -q.fee, `Ashes of ${nameOf(person)}: ${q.choice.label.toLowerCase()}`, 'family');
  c.ashes = { choice: q.choice.id, label: q.choice.label, feePaid: q.fee, year: S.year };
  c.feesPaidTotal += q.fee;
  const msg = `${nameOf(person)}'s ashes rest as you chose: ${q.choice.label.toLowerCase()}, ${money(S, q.fee)} paid from your cash at modelled prices, recorded so the family knows where to come.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

export function plotRenewalQuote(S, personId) {
  const c = getCase(S, personId);
  if (c) syncPlotLease(S, personId);
  const lease = c?.plotLease || null;
  const fee = lease?.years ? usd(S, 600) : 0;
  const q = { ok: false, fee, years: lease?.years || null, expiresYear: lease?.expiresYear || null, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first.';
  else if (!lease) q.lock = 'No burial plot lease stands recorded for this death.';
  else if (!lease.years) q.lock = `This plot is ${lease.words} (modelled): there is no term to renew and no renewal fee to pay.`;
  else if (S.year < lease.expiresYear - 1)
    q.lock = `The plot lease runs to ${lease.expiresYear} (modelled ${plural(lease.years, 'year')}). Renewal opens in its last year; paying early buys nothing.`;
  else if (num(S.money?.cash) < fee)
    q.lock = `Renewing the plot for another ${plural(lease.years, 'year')} is ${money(S, fee)} (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function renewPlot(S, personId) {
  ensureExtendedState(S);
  const q = plotRenewalQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  const person = S.people[personId];
  walletMove(S, -q.fee, `Grave plot renewed for ${nameOf(person)}`, 'family');
  c.plotLease.expiresYear += q.years;
  c.plotLease.renewals += 1;
  c.plotLease.expired = false;
  c.feesPaidTotal += q.fee;
  const msg = `The grave plot for ${nameOf(person)} is renewed for another ${plural(q.years, 'year')}, to ${c.plotLease.expiresYear}, for ${money(S, q.fee)} paid from your cash (modelled). Without renewal the cemetery may reuse the grave when the term ends.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

export function exhumationQuote(S, personId) {
  const c = getCase(S, personId);
  if (c) syncPlotLease(S, personId);
  const arr = arrangementOf(S, personId);
  const fee = usd(S, 2500);
  const q = { ok: false, fee, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first.';
  else if (!arr || arr.kind !== 'burial')
    q.lock = 'Exhumation moves buried remains. No burial arrangement by you stands recorded for this death.';
  else if (c.exhumedAbs) q.lock = 'The remains were already exhumed and moved. It is not done twice.';
  else if (!c.grant?.issuedAbs)
    q.lock = 'Exhumation needs a licence and the authority of the grant (modelled): finish the administration first, so who may ask is settled.';
  else if (absMonth(S) < (arr.year * 12 + arr.month) + 12)
    q.lock = 'A grave is not opened in its first year (modelled licence practice), save by a court order this record does not hold.';
  else if (num(S.money?.cash) < fee)
    q.lock = `Exhumation and reburial under licence cost ${money(S, fee)} (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function exhume(S, personId) {
  ensureExtendedState(S);
  const q = exhumationQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  const person = S.people[personId];
  walletMove(S, -q.fee, `Exhumation and reburial of ${nameOf(person)}`, 'family');
  c.exhumedAbs = absMonth(S);
  c.headstone = null;
  c.plotLease = null;
  c.feesPaidTotal += q.fee;
  const msg = `Under licence, ${nameOf(person)}'s remains were exhumed and reburied where the family chose, ${money(S, q.fee)} paid from your cash at modelled prices. The old plot is given up and its upkeep ends.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Funeral-cost help where it stands ---- */
export function funeralHelpQuote(S, personId) {
  const c = getCase(S, personId);
  const rules = deathAdminRules(S.country);
  const help = rules?.funeralHelp || null;
  const arr = arrangementOf(S, personId);
  const liquid = round(num(S.money?.cash) + num(S.money?.savings));
  const meansCap = usd(S, 15000);
  const amount = help && arr ? Math.min(round(arr.totalLocal * help.sharePct / 100), usd(S, help.capUsd)) : 0;
  const q = { ok: false, amount, help, lock: '' };
  const lock = caseLock(S, personId);
  if (lock) q.lock = lock;
  else if (!c) q.lock = 'Open the administration first.';
  else if (!help)
    q.lock = `No funeral-cost help stands in ${countryNameInSentence(S.country)} (modelled): the funeral is the family's cost, and the bereavement payment is the separate road for a widowed spouse.`;
  else if (S.year < help.from)
    q.lock = `${help.name} does not stand in ${S.year} (modelled): it arrives around ${help.from}, so this funeral is the family's cost.`;
  else if (!arr) q.lock = 'Funeral-cost help follows a funeral you arranged and paid for. None stands recorded for this death.';
  else if (c.funeralHelp) q.lock = `Funeral-cost help of ${money(S, c.funeralHelp.amount)} was already paid for this funeral. It is not paid twice.`;
  else if (absMonth(S) - deathAbs(S.people[personId]) > 12)
    q.lock = 'Funeral-cost help is claimed within 12 months of the death (modelled window). That window has closed.';
  else if (liquid > meansCap)
    q.lock = `${help.name} is means-tested (modelled): it stands where liquid savings are under ${money(S, meansCap)}, and yours are ${money(S, liquid)}.`;
  q.ok = !q.lock;
  return q;
}
export function claimFuneralHelp(S, personId) {
  ensureExtendedState(S);
  const q = funeralHelpQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = getCase(S, personId);
  walletMove(S, q.amount, `${q.help.name} towards the funeral`, 'family');
  c.funeralHelp = { amount: q.amount, year: S.year, month: S.month };
  const msg = `${q.help.name} paid ${money(S, q.amount)} towards the funeral you arranged (modelled ${q.help.sharePct}% of its cost, capped), into your cash once. It does not repay the whole funeral, and it is not paid again.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Survivor pension: wait, backdating cap, remarriage stop ---- */
export function survivorPensionQuote(S, personId) {
  const kin = kinOf(S, personId);
  const rules = deathAdminRules(S.country);
  const scheme = rules?.survivor || null;
  const p = kin?.person || null;
  const baseNative = p ? round(num(p.career?.monthlyPension) || num(p.career?.monthlyIncomeNative)) : 0;
  const fromCountry = p?.residenceCountry || S.country;
  const base = baseNative > 0 ? round(convertCurrency(baseNative, fromCountry, S.country, S.year)) : 0;
  const monthly = scheme && base > 0 ? round(base * scheme.sharePct / 100) : 0;
  const monthsSince = p ? Math.max(0, absMonth(S) - deathAbs(p)) : 0;
  const backdatedMonths = scheme ? Math.min(monthsSince, scheme.backdateMonths) : 0;
  const d = ensureDeathAdmin(S);
  const q = { ok: false, scheme, base, monthly, backdatedMonths,
    arrears: monthly * backdatedMonths, waitMonths: scheme?.waitMonths || 0, lock: '' };
  const lock = adultLock(S, 'A survivor pension claim');
  if (lock) q.lock = lock;
  else if (!kin || !['spouse', 'partner'].includes(kin.relation))
    q.lock = 'A survivor pension follows the death of a spouse or partner on your record.';
  else if (!scheme)
    q.lock = `No survivor pension stands in ${countryNameInSentence(S.country)} (modelled): the bereavement payment is the road here, and no pension share is invented beside it.`;
  else if (S.year < scheme.from)
    q.lock = `The ${scheme.name} does not stand in ${S.year} (modelled): it arrives around ${scheme.from}.`;
  else if (d.survivor?.personId === personId)
    q.lock = `The ${scheme.name} for ${nameOf(p)} is already claimed and recorded. It is not claimed twice.`;
  else if (d.survivor && !d.survivor.stoppedAbs)
    q.lock = 'A survivor pension already stands on your record. One claim at a time.';
  else if ((S.player?.age ?? 0) < scheme.minAge)
    q.lock = `The ${scheme.name} is paid from age ${scheme.minAge} here (modelled). You are ${S.player.age}; the bereavement payment is the road until then, and backdating is capped when you do claim.`;
  else if (base <= 0)
    q.lock = `The ${scheme.name} is a share of ${nameOf(p)}'s recorded pension or income (modelled ${scheme.sharePct}%), and none stands recorded, so there is no figure to take a share of and none is invented.`;
  q.ok = !q.lock;
  return q;
}
export function claimSurvivorPension(S, personId) {
  ensureExtendedState(S);
  const q = survivorPensionQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = ensureDeathAdmin(S);
  const person = S.people[personId];
  const kids = (S.relations?.childIds || []).map(id => S.people?.[id])
    .filter(x => x?.alive && (x.age ?? 99) < 18).length;
  d.survivor = {
    personId, deceasedName: nameOf(person), schemeName: q.scheme.name,
    monthlyLocal: q.monthly, arrearsLocal: q.arrears, arrearsPaid: false,
    claimedAbs: absMonth(S), readyAbs: absMonth(S) + q.waitMonths,
    lastPaidAbs: null, paidTotal: 0, stoppedAbs: null, country: S.country,
  };
  const msg = `${q.scheme.name[0].toUpperCase()}${q.scheme.name.slice(1)} claimed (modelled): ${q.scheme.sharePct}% of ${nameOf(person)}'s recorded ${money(S, q.base)} a month is ${money(S, q.monthly)} a month. A decision takes about ${plural(q.waitMonths, 'month')}; payment is backdated ${plural(q.backdatedMonths, 'month')} (the modelled cap is ${plural(q.scheme.backdateMonths, 'month')}), so ${money(S, q.arrears)} of arrears rides with the first payment. It stops if you remarry${kids ? `, and it stands beside the bereavement payment's higher rate while your ${plural(kids, 'dependent child').replace('childs', 'children')} ${kids === 1 ? 'is' : 'are'} young, each paying its own share and neither paying twice` : ''}.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Remembrance: bounded, once a year, no spam ---- */
export function remembranceQuote(S, personId) {
  const kin = kinOf(S, personId);
  const fee = usd(S, 25);
  const d = ensureDeathAdmin(S);
  const q = { ok: false, fee, lock: '' };
  if (S.gameOver) q.lock = 'This life is over.';
  else if (!kin) q.lock = 'Remembrance is for a spouse, partner, parent, child or sibling who has died.';
  else if (d.remembrance[personId] === S.year)
    q.lock = `You already marked ${nameOf(kin.person)}'s memory this year. Once a year is the record's grain.`;
  else if (num(S.money?.cash) < fee)
    q.lock = `Flowers and the trip to the grave are ${money(S, fee)} (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function rememberKin(S, personId) {
  ensureExtendedState(S);
  const q = remembranceQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const d = ensureDeathAdmin(S);
  const person = S.people[personId];
  if (q.fee > 0) walletMove(S, -q.fee, `Remembrance of ${nameOf(person)}`, 'family');
  d.remembrance[personId] = S.year;
  if (S.player?.vitals) {
    S.player.vitals.happiness = Math.min(100, (S.player.vitals.happiness || 0) + 2);
    S.player.vitals.stress = Math.max(0, (S.player.vitals.stress || 0) - 2);
  }
  const msg = `You visited ${nameOf(person)}'s resting place with flowers, ${money(S, q.fee)} at modelled prices, and stood a while. Grief does not end, but it has a place to go.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Prepaid plan portability residual ---- */
export function planTransferQuote(S) {
  const w = ensureFuneralWishes(S);
  const plan = w.plan?.active ? w.plan : null;
  const fee = usd(S, 150);
  const q = { ok: false, fee, plan, lock: '' };
  const lock = adultLock(S, 'A funeral plan transfer');
  if (lock) q.lock = lock;
  else if (!plan) q.lock = 'No prepaid funeral plan stands to transfer.';
  else if ((plan.country || S.country) === S.country)
    q.lock = `Your prepaid plan already stands in ${countryNameInSentence(S.country)}. There is nothing to transfer.`;
  else if (num(S.money?.cash) < fee)
    q.lock = `Transferring the plan to a funeral director here is ${money(S, fee)} (modelled). You hold ${money(S, S.money?.cash)} in cash.`;
  q.ok = !q.lock;
  return q;
}
export function transferPrepaidPlan(S) {
  ensureExtendedState(S);
  const q = planTransferQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = ensureFuneralWishes(S);
  const from = w.plan.country;
  walletMove(S, -q.fee, 'Prepaid funeral plan transferred', 'family');
  w.plan.country = S.country;
  const msg = `Your prepaid funeral plan moved from ${countryNameInSentence(from)} to a funeral director in ${countryNameInSentence(S.country)} for ${money(S, q.fee)} (modelled). The locked share of the price stands as it was; only the director holding it changed.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Monthly tick: grant issue, survivor pay, upkeep, anniversary ---- */
export function tickDeathAdminMonthly(S) {
  const d = ensureDeathAdmin(S);
  const now = absMonth(S);
  for (const c of Object.values(d.cases)) {
    syncPlotLease(S, c.personId);
    const person = S.people?.[c.personId];
    if (c.grant && !c.grant.issuedAbs && now >= c.grant.readyAbs) {
      c.grant.issuedAbs = now;
      recordJournal(S, `${c.grant.name[0].toUpperCase()}${c.grant.name.slice(1)} issued for ${nameOf(person)}'s estate (modelled). The frozen recorded savings of ${money(S, c.frozenLocal)} are released to the estate settlement, which pays the shares from its own record; this administration takes no second share.`, 'family');
    }
    if (c.headstone && S.month === 12 && (c.headstone.lastUpkeepYear ?? 0) < S.year && !c.plotLease?.expired) {
      c.headstone.lastUpkeepYear = S.year;
      if (c.headstone.upkeepYearly > 0 && !S.gameOver) {
        walletMove(S, -c.headstone.upkeepYearly, `Headstone upkeep for ${nameOf(person)}`, 'family');
        recordJournal(S, `Headstone upkeep of ${money(S, c.headstone.upkeepYearly)} was paid for the year (modelled), so ${nameOf(person)}'s stone stays clean and lettered.`, 'family');
      }
    }
    if (c.plotLease?.years && !c.plotLease.expired && S.year > c.plotLease.expiresYear) {
      c.plotLease.expired = true;
      recordJournal(S, `The grave plot lease for ${nameOf(person)} ended in ${c.plotLease.expiresYear} without renewal (modelled ${plural(c.plotLease.years, 'year')} term). The cemetery may now reuse the grave and move the remains to an ossuary; renewing in the last year would have kept it.`, 'family');
    }
  }
  const sv = d.survivor;
  if (sv && !sv.stoppedAbs && !S.gameOver) {
    const remarried = (S.relations?.spouseIds || [])
      .some(id => id !== sv.personId && S.people?.[id]?.alive);
    if (remarried) {
      sv.stoppedAbs = now;
      recordJournal(S, `The ${sv.schemeName} stops on your remarriage (modelled). ${money(S, sv.paidTotal)} was paid in all; nothing already paid is taken back.`, 'family');
    } else if (now >= sv.readyAbs && (sv.lastPaidAbs ?? 0) < now) {
      const arrears = sv.arrearsPaid ? 0 : sv.arrearsLocal;
      const pay = sv.monthlyLocal + arrears;
      walletMove(S, pay, `${sv.schemeName[0].toUpperCase()}${sv.schemeName.slice(1)}${arrears ? ' with backdated arrears' : ''}`, 'family');
      sv.arrearsPaid = true;
      sv.lastPaidAbs = now;
      sv.paidTotal += pay;
      if (arrears > 0)
        recordJournal(S, `The ${sv.schemeName} began: ${money(S, sv.monthlyLocal)} a month, with ${money(S, arrears)} of backdated arrears in the first payment, ${money(S, pay)} in all (modelled).`, 'family');
    }
  }
  /* Anniversary: once a year per close death, in the death month,
     from the first anniversary, bounded to a line and a small
     vitals move. Never in the death year itself. The line and the
     vitals move wind down after the third anniversary: the family
     still marks the day in its own way, but the journal does not
     repeat the same sentence for decades (weak37-on-main landing
     fix 2027-01-02, w386 repeat cap). */
  if (!S.gameOver) {
    let marked = 0;
    for (const { person, relation } of deathAdminKin(S)) {
      if (!['spouse', 'partner', 'father', 'mother', 'child'].includes(relation)) continue;
      if ((person.deathMonth || 1) !== S.month || S.year <= person.deathYear) continue;
      if (S.year - person.deathYear > 3) continue;
      if (d.anniversarySeen[person.id] === S.year) continue;
      d.anniversarySeen[person.id] = S.year;
      if (marked >= 2) continue;
      marked += 1;
      const years = S.year - person.deathYear;
      if (S.player?.vitals) {
        S.player.vitals.happiness = Math.max(0, (S.player.vitals.happiness || 0) - 2);
        S.player.vitals.stress = Math.min(100, (S.player.vitals.stress || 0) + 2);
      }
      recordJournal(S, `${plural(years, 'year')} since ${nameOf(person)}, your ${relation}, died. The day is quieter than the others, and the family marks it in its own way.`, 'family');
    }
  }
}

export function deathAdminSummary(S) {
  const d = ensureDeathAdmin(S);
  return {
    kin: deathAdminKin(S).map(({ person, relation }) => {
      const c = d.cases[person.id] || null;
      if (c) syncPlotLease(S, person.id);
      return { person, relation, case: c, arrangement: arrangementOf(S, person.id) };
    }),
    survivor: d.survivor,
    leaveDays: BEREAVEMENT_LEAVE_DAYS[S.country] ?? 3,
    rules: deathAdminRules(S.country),
  };
}

/* ---- Panel ---- */
export function renderDeathAdminHtml(S) {
  if ((S.player?.age ?? 0) < 18) return '';
  const sum = deathAdminSummary(S);
  const rules = sum.rules;
  if (!rules) return '';
  const m = v => esc(money(S, v));
  const btn = (sub, label, id = '', arg = '', q = null) =>
    `<button class="btn btn-sm" data-action="death-admin" data-sub="${sub}" data-id="${esc(id)}" data-arg="${esc(arg)}" ${q && !q.ok ? 'disabled' : ''}>${esc(label)}</button>${q && !q.ok ? `<span class="muted">${esc(q.lock)}</span>` : ''}`;
  const rows = sum.kin.slice(0, 6).map(({ person, relation, case: c, arrangement }) => {
    const id = person.id;
    const head = `<div class="item-row-main"><strong>${esc(nameOf(person))}, your ${esc(relation)}</strong>
      <span>Died ${person.deathYear}${person.deathCause ? `, ${esc(person.deathCause)}` : ', no cause recorded'}. Bereavement leave here is ${plural(sum.leaveDays, 'day')} (modelled), claimed on the funeral card.</span></div>`;
    if (!c) {
      const q = openDeathCaseQuote(S, id);
      return `<div class="item-row">${head}<div class="ui-cluster">${btn('open', 'Open the administration · free', id, '', q)}</div></div>`;
    }
    const lines = [];
    if (c.referral)
      lines.push(`Referred to ${esc(c.referral.name)} because ${esc(c.referral.reason)} (modelled)${c.referral.postMortem ? '; a post-mortem examination is held' : ''}${c.referral.inquest ? '; an inquest will be opened' : ''}. ${absMonth(S) < c.referral.releaseAbs ? 'The funeral cannot be held until the body is released, about a month after the death.' : 'The body is released, so the funeral may be held.'}`);
    lines.push(c.registeredAbs
      ? `Death registered at ${esc(rules.registrar)}; ${c.certCopies} certified ${c.certCopies === 1 ? 'copy' : 'copies'} bought for ${m(c.certFeePaid)}.`
      : `Death not yet registered at ${esc(rules.registrar)} (modelled, within ${plural(rules.registerDays, 'day')}).`);
    lines.push(c.notifiedAbs
      ? `Offices told ${esc(c.notifiedHow)}.`
      : rules.tellOnceFrom && S.year >= rules.tellOnceFrom
        ? `One notification through ${esc(rules.tellOnceName)} tells the state offices (modelled, since ${rules.tellOnceFrom}).`
        : `No single notification service stands here in ${S.year} (modelled${rules.tellOnceFrom ? `; one arrives around ${rules.tellOnceFrom}` : ''}); each office is told by hand: ${MANUAL_NOTIFY_OFFICES.join(', ')}.`);
    lines.push(c.grant
      ? `${esc(c.grant.name)} applied for (${c.grant.executor === 'professional' ? 'professional executor' : 'you as family executor'}), ${m(c.grant.feePaid + c.grant.executorFeePaid)} paid. ${c.grant.issuedAbs ? 'Issued; the frozen savings are released to the estate settlement.' : `Expected in about ${plural(Math.max(0, c.grant.readyAbs - absMonth(S)), 'month')}; the recorded savings of ${m(c.frozenLocal)} stay frozen until then.`}`
      : `${c.hasWill ? 'A will stands recorded' : 'No will stands recorded'}, so the road is ${esc(c.hasWill ? rules.grantWill : rules.grantNoWill)} (modelled). The recorded savings of ${m(c.frozenLocal)} are frozen until the grant issues; the estate settlement pays the shares then, never twice.`);
    if (c.plotLease)
      lines.push(`Burial plot: ${esc(c.plotLease.words)} (modelled)${c.plotLease.expiresYear ? `, to ${c.plotLease.expiresYear}${c.plotLease.expired ? ' — expired without renewal, the cemetery may reuse the grave' : ''}` : ''}.`);
    if (c.headstone) lines.push(`A ${esc(c.headstone.tier)} headstone stands, bought for ${m(c.headstone.pricePaid)}, upkeep about ${m(c.headstone.upkeepYearly)} a year (modelled).`);
    else if (rules.headstoneLock && arrangement?.kind === 'burial') lines.push(esc(rules.headstoneLock));
    if (c.ashes) lines.push(`Ashes: ${esc(c.ashes.label.toLowerCase())}, ${m(c.ashes.feePaid)} paid.`);
    if (c.funeralHelp) lines.push(`Funeral-cost help of ${m(c.funeralHelp.amount)} was paid towards the funeral.`);
    if (c.feesPaidTotal > 0) lines.push(`Administration costs paid by you so far: ${m(c.feesPaidTotal)}, each charged once at its quoted price.`);
    const actions = [];
    if (!c.registeredAbs) {
      for (const n of CERT_COPY_CHOICES) {
        const q = registerDeathQuote(S, id, n);
        actions.push(btn('register', `Register the death, ${n} certificate ${n === 1 ? 'copy' : 'copies'} · ${m(q.fee)}`, id, String(n), q));
      }
    }
    if (c.registeredAbs && !c.notifiedAbs) {
      const q = notifyOfficesQuote(S, id);
      actions.push(btn('notify', q.service ? `Tell the offices through ${q.service} · free` : 'Tell each office yourself · free', id, '', q));
    }
    if (c.registeredAbs && !c.grant) {
      const qf = grantQuote(S, id, 'family');
      actions.push(btn('grant', `Apply for ${qf.grantName}, family executor · ${m(qf.total)}`, id, 'family', qf));
      const qp = grantQuote(S, id, 'professional');
      actions.push(btn('grant', `Apply with a professional executor · ${m(qp.total)}`, id, 'professional', qp));
    }
    if (arrangement?.kind === 'burial' && !c.headstone && !rules.headstoneLock) {
      const q = headstoneQuote(S, id, 'standard');
      actions.push(btn('headstone', `Standard headstone · ${m(q.price)}`, id, 'standard', q));
    }
    if (arrangement?.kind === 'cremation' && !c.ashes && !rules.ashesLock) {
      for (const choice of ASHES_CHOICES) {
        const q = ashesQuote(S, id, choice.id);
        actions.push(btn('ashes', `${choice.label} · ${m(q.fee)}`, id, choice.id, q));
      }
    }
    if (c.plotLease?.years && !c.exhumedAbs) {
      const q = plotRenewalQuote(S, id);
      actions.push(btn('renew-plot', `Renew the plot to ${q.expiresYear + (q.years || 0)} · ${m(q.fee)}`, id, '', q));
    }
    if (arrangement?.kind === 'burial' && !c.exhumedAbs) {
      const q = exhumationQuote(S, id);
      actions.push(btn('exhume', `Exhume and rebury under licence · ${m(q.fee)}`, id, '', q));
    }
    if (arrangement && !c.funeralHelp && rules.funeralHelp) {
      const q = funeralHelpQuote(S, id);
      actions.push(btn('funeral-help', `Claim ${rules.funeralHelp.name} · ${m(q.amount)}`, id, '', q));
    }
    if (['spouse', 'partner'].includes(relation)) {
      const q = survivorPensionQuote(S, id);
      if (!sum.survivor || sum.survivor.personId !== id)
        actions.push(btn('survivor', rules.survivor ? `Claim the ${rules.survivor.name} · ${m(q.monthly)} a month` : 'Claim a survivor pension', id, '', q));
    }
    const rq = remembranceQuote(S, id);
    actions.push(btn('remember', `Visit and remember · ${m(rq.fee)}`, id, '', rq));
    return `<div class="item-row">${head}<span>${lines.join(' ')}</span><div class="ui-cluster">${actions.join('')}</div></div>`;
  }).join('');
  const sv = sum.survivor;
  const svLine = sv
    ? `<div class="muted ui-mb-2">Survivor pension: the ${esc(sv.schemeName)} for ${esc(sv.deceasedName)} stands at ${m(sv.monthlyLocal)} a month (modelled)${sv.stoppedAbs ? ', stopped on remarriage' : absMonth(S) < sv.readyAbs ? `, decision due in about ${plural(sv.readyAbs - absMonth(S), 'month')}` : ''}. ${m(sv.paidTotal)} paid in all.</div>`
    : '';
  const tq = planTransferQuote(S);
  const planLine = tq.plan && (tq.plan.country || S.country) !== S.country
    ? `<div class="muted ui-mb-2">Your prepaid funeral plan still stands in ${esc(countryNameInSentence(tq.plan.country))}. ${btn('plan-transfer', `Transfer it here · ${m(tq.fee)}`, '', '', tq)}</div>`
    : '';
  return `<details class="card tap-section" data-panel="fin-death-admin">
    <summary><span>Death Administration &amp; Bereavement</span>
      <span class="hud-pill">${sum.kin.length ? `${plural(sum.kin.length, 'death')} on the record` : 'No close death recorded'}</span></summary>
    <div class="muted ui-mb-2">Registering a death, certificate copies, a coroner-style referral where the cause makes it real, telling the offices, ${esc(rules.grantNoWill)} where there is no will against ${esc(rules.grantWill)} where there is, frozen accounts, the plot's lease, a headstone, ashes, funeral-cost help and a survivor pension. Every figure is modelled, quoted before it is charged, and charged once to you as the person administering; the estate shares stay with the estate settlement and are never paid twice.</div>
    ${svLine}${planLine}
    ${rows || '<div class="muted ui-mb-2">No spouse, partner, parent, child or sibling death stands on your record. When one does, its administration opens here.</div>'}
  </details>`;
}

export function deathAdminAction(S, sub, personId, arg) {
  switch (sub) {
    case 'open': return openDeathCase(S, personId);
    case 'register': return registerDeath(S, personId, Number(arg) || 3);
    case 'notify': return notifyOffices(S, personId);
    case 'grant': return applyForGrant(S, personId, arg);
    case 'headstone': return buyHeadstone(S, personId, arg || 'standard');
    case 'ashes': return placeAshes(S, personId, arg);
    case 'renew-plot': return renewPlot(S, personId);
    case 'exhume': return exhume(S, personId);
    case 'funeral-help': return claimFuneralHelp(S, personId);
    case 'survivor': return claimSurvivorPension(S, personId);
    case 'remember': return rememberKin(S, personId);
    case 'plan-transfer': return transferPrepaidPlan(S);
    default: return { ok: false, msg: 'That administration step is not on the record.' };
  }
}
