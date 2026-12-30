/* Weak28-A — intellectual property & royalties: ONE owner.
 *
 * Audit (2026-12-23, base weak27 4a994eda): patent, copyright and
 * trademark appeared in ZERO files. "Royalty" existed only as the
 * franchise brand royalty (businessBranches/businessExits, 5% of an
 * outlet's takings — a different thing, untouched here). Creator
 * income existed as the 2006+ sponsorship channel (completeLifeSystems
 * + economyEngine): audience-priced, capped, decaying — kept, not
 * duplicated; its one residual was that sponsorship landed gross with
 * no tax taken, fixed in the settlement beside this slice. No book,
 * song, artwork or program could be made, owned, licensed, copied,
 * defended, sold or inherited. A life could be famous and own
 * nothing it had created.
 *
 * This module owns the record (S.ip) and every quote, so the button,
 * the charge and the journal cannot disagree: each action moves
 * exactly its quote. Everything priced here is MODELLED and labelled
 * so on screen: creation costs, royalty size and decay, registration
 * and filing fees, waits, grant and court odds, piracy, legal-aid
 * shares and catalogue value, per country and era. No figure is a
 * statute or a market claim.
 *
 * No printer: a work's royalty is a skewed draw (most works earn
 * little), decays every month toward nothing, the whole catalogue is
 * capped against the local entry wage, creation has a cooldown and a
 * real cost, a licence is a fixed fee for a fixed term priced off a
 * decaying royalty, an advance is recouped out of royalties before
 * another unit lands, and selling the catalogue pays a buyer's
 * discount on the same value the estate reads. Money settles in the
 * monthly tick, taxed through the same profit-tax path a sole
 * trader's profit uses.
 */
import { ensureExtendedState, recordJournal, walletMove, nextId } from '../core/schema.js';
import { clamp, rand } from '../core/rng.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary, convertCurrency, computeMonthlyNetPay } from '../data/economy.js';
import { hobbySkillOf } from './leisureLife.js';
import { adjustReputation } from './civicLife.js';
import { isInJail } from './jail.js';
import { getLiveBusinesses } from '../core/businessRecord.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
export const ipAbsMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthWords = abs => `${MONTH_NAMES[((abs - 1) % 12 + 12) % 12]} ${Math.floor((abs - 1) / 12)}`;
const money = (S, v, country = S.country) => formatMoney(round(v), country);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ---- Modelled country tables (labelled modelled wherever printed) ----
   strength: how far a right actually protects you there (court speed,
   enforcement, collecting societies). piracy: how much copying eats.
   legalAid: share of a civil lawyer's fee the state carries for a
   low-income claimant (the criminal court-appointed lawyer already
   existed; civil legal aid did not). patentWait: months to a grant
   decision. register: 'formal' where a copyright register/deposit is
   the ordinary road, 'automatic' where the right is automatic and the
   paid step is dated evidence (notary/collecting society deposit). */
export const IP_COUNTRY = {
  usa: { strength: 0.90, piracy: 0.25, legalAid: 0.00, patentWait: 24, register: 'formal' },
  gbr: { strength: 0.88, piracy: 0.22, legalAid: 0.35, patentWait: 30, register: 'automatic' },
  deu: { strength: 0.90, piracy: 0.20, legalAid: 0.60, patentWait: 30, register: 'automatic' },
  fra: { strength: 0.85, piracy: 0.28, legalAid: 0.55, patentWait: 30, register: 'automatic' },
  nld: { strength: 0.88, piracy: 0.22, legalAid: 0.60, patentWait: 30, register: 'automatic' },
  che: { strength: 0.90, piracy: 0.18, legalAid: 0.40, patentWait: 30, register: 'automatic' },
  swe: { strength: 0.88, piracy: 0.20, legalAid: 0.55, patentWait: 30, register: 'automatic' },
  can: { strength: 0.87, piracy: 0.24, legalAid: 0.30, patentWait: 30, register: 'formal' },
  aus: { strength: 0.86, piracy: 0.24, legalAid: 0.35, patentWait: 30, register: 'automatic' },
  jpn: { strength: 0.85, piracy: 0.22, legalAid: 0.30, patentWait: 24, register: 'formal' },
  sgp: { strength: 0.87, piracy: 0.25, legalAid: 0.25, patentWait: 24, register: 'automatic' },
  ita: { strength: 0.72, piracy: 0.40, legalAid: 0.45, patentWait: 36, register: 'formal' },
  tur: { strength: 0.55, piracy: 0.55, legalAid: 0.35, patentWait: 36, register: 'formal' },
  bra: { strength: 0.55, piracy: 0.55, legalAid: 0.40, patentWait: 42, register: 'formal' },
  ind: { strength: 0.50, piracy: 0.60, legalAid: 0.40, patentWait: 42, register: 'formal' },
  egy: { strength: 0.42, piracy: 0.68, legalAid: 0.20, patentWait: 36, register: 'formal' },
  sau: { strength: 0.55, piracy: 0.50, legalAid: 0.00, patentWait: 36, register: 'formal' },
  uae: { strength: 0.62, piracy: 0.45, legalAid: 0.00, patentWait: 36, register: 'formal' },
};
export const ipCountryOf = country => IP_COUNTRY[country] || { strength: 0.6, piracy: 0.4, legalAid: 0.3, patentWait: 30, register: 'formal' };

/* Work kinds. halfLife: months for the royalty to halve (modelled).
   costShare: production cost as a share of one entry monthly wage.
   from: first year the kind can be owned and sold this way. */
export const IP_WORK_KINDS = {
  book:     { label: 'book',     from: 1960, cooldown: 12, halfLife: 42, costShare: 0.60, cheapFrom: 2008, cheapShare: 0.30 },
  music:    { label: 'album',    from: 1960, cooldown: 6,  halfLife: 30, costShare: 0.40, cheapFrom: 2000, cheapShare: 0.20 },
  art:      { label: 'artwork',  from: 1960, cooldown: 6,  halfLife: 72, costShare: 0.35, cheapFrom: 9999, cheapShare: 0.35 },
  software: { label: 'program',  from: 1980, cooldown: 9,  halfLife: 20, costShare: 0.30, cheapFrom: 2008, cheapShare: 0.15 },
};
export const IP_CATALOGUE_CAP_ENTRY = 2.5;   /* modelled: whole catalogue, entry wages a month */
export const IP_LICENCE_TERM_MONTHS = 24;
export const IP_PATENT_TERM_MONTHS = 240;    /* twenty years, the ordinary shape */
export const IP_TRADEMARK_TERM_MONTHS = 120; /* ten years, renewable */

export function ensureIp(S) {
  if (!S.ip || typeof S.ip !== 'object' || Array.isArray(S.ip))
    S.ip = { works: [], patents: [], trademarks: [], licences: [], claims: [] };
  for (const k of ['works', 'patents', 'trademarks', 'licences', 'claims'])
    if (!Array.isArray(S.ip[k])) S.ip[k] = [];
  return S.ip;
}

export function entryMonthlyLocal(S, country = S.country) {
  return Math.max(1, eraSalary(getCountry(country).annualSalaryTiers2026.entry, country, S.year) / 12);
}
/* Cash below zero is said as it is (batch34 wording): nobody holds
   a negative amount. */
const cashWords = S => (Number(S.money.cash) || 0) < 0
  ? `your cash is below zero by ${money(S, -(Number(S.money.cash) || 0))}`
  : `you hold ${money(S, S.money.cash)}`;
const aOrAn = w => /^[aeiou]/i.test(w) ? 'an' : 'a';

const inPlayerMoney = (S, amount, country) =>
  round(convertCurrency(num(amount), country || S.country, S.country, S.year));

/* Era reach: how far a work travels in its year (modelled). Print and
   radio before the internet, self-publishing and streaming after. */
export function ipEraReach(kind, year) {
  if (kind === 'software') return year < 1995 ? 0.5 : year < 2008 ? 0.8 : 1.15;
  if (kind === 'music') return year < 1985 ? 0.7 : year < 2000 ? 0.9 : year < 2008 ? 0.8 : 1.1;
  if (kind === 'book') return year < 1995 ? 0.8 : year < 2008 ? 0.9 : 1.05;
  return year < 2000 ? 0.8 : 1;
}

function skillFor(S, kind) {
  const creativity = num(S.skills?.creativity) || 40;
  const smarts = num(S.player?.vitals?.smarts) || 50;
  if (kind === 'music') return clamp(hobbySkillOf(S, 'music') * 0.7 + creativity * 0.3);
  if (kind === 'art') return clamp(hobbySkillOf(S, 'art') * 0.7 + creativity * 0.3);
  if (kind === 'software') return clamp(smarts * 0.7 + creativity * 0.3);
  return clamp(smarts * 0.5 + creativity * 0.5);
}

const liveWorks = S => ensureIp(S).works.filter(w => w && !w.sold);
const workById = (S, id) => ensureIp(S).works.find(w => w.id === id) || null;
const activeLicences = (S, refId) => ensureIp(S).licences.filter(l =>
  l.refId === refId && l.status === 'active' && ipAbsMonth(S) < l.endsMonthIndex);

/* A work's royalty this month, in the money of the country it was made
   in: the opening figure decayed by age, cut while pirates copy it,
   stopped while an exclusive licence holds it. */
export function workRoyaltyLocal(S, work) {
  if (!work || work.sold) return 0;
  if (activeLicences(S, work.id).some(l => l.exclusive)) return 0;
  const spec = IP_WORK_KINDS[work.kind] || IP_WORK_KINDS.book;
  const ageMonths = Math.max(0, ipAbsMonth(S) - num(work.createdMonthIndex));
  const decay = Math.pow(0.5, ageMonths / spec.halfLife);
  const piracyCut = work.piracyUntilMonthIndex && ipAbsMonth(S) < work.piracyUntilMonthIndex ? 0.65 : 1;
  return round(num(work.baseMonthlyLocal) * decay * piracyCut);
}

/* What the catalogue is worth today, in the player's money: the
   royalties still to come as they decay, licences still to run,
   granted patents and live trademarks. This is the one figure the
   sale quote discounts and the estate reads (through the stored
   valueLocal lines netWorthLines sums). */
export function ipCatalogueValueLocal(S) {
  const ip = ensureIp(S);
  let total = 0;
  for (const w of liveWorks(S)) {
    const spec = IP_WORK_KINDS[w.kind] || IP_WORK_KINDS.book;
    const monthly = workRoyaltyLocal(S, w);
    /* Integral of a decaying royalty, capped so a slow artwork is not
       valued as if it paid at today's rate for a decade. */
    const young = ipAbsMonth(S) - num(w.createdMonthIndex) < 12 ? 0.5 : 1;
    const pv = Math.min(monthly * spec.halfLife * 1.44, monthly * 36) * young;
    total += inPlayerMoney(S, pv, w.country);
  }
  for (const l of ip.licences) {
    if (l.status !== 'active') continue;
    const monthsLeft = Math.max(0, l.endsMonthIndex - ipAbsMonth(S));
    total += inPlayerMoney(S, num(l.monthlyFeeLocal) * monthsLeft * 0.9, l.country);
  }
  for (const p of ip.patents) {
    if (p.status !== 'granted') continue;
    const licensed = activeLicences(S, p.id).length > 0;
    const monthly = licensed ? 0 : patentLicenceMonthlyLocal(S, p);
    const monthsLeft = Math.max(0, num(p.expiresMonthIndex) - ipAbsMonth(S));
    total += inPlayerMoney(S, Math.min(monthly * 36, monthly * monthsLeft) * 0.6, p.country);
  }
  for (const t of ip.trademarks) {
    if (t.status !== 'granted') continue;
    total += inPlayerMoney(S, num(t.valueLocal), t.country);
  }
  return round(total);
}

/* Keep the stored per-record values netWorthLines reads in step, so
   the estate and the finance tab never price the catalogue twice. */
function refreshIpValues(S) {
  const ip = ensureIp(S);
  for (const w of ip.works) {
    if (w.sold) { w.valueLocal = 0; continue; }
    const spec = IP_WORK_KINDS[w.kind] || IP_WORK_KINDS.book;
    const monthly = workRoyaltyLocal(S, w);
    const young = ipAbsMonth(S) - num(w.createdMonthIndex) < 12 ? 0.5 : 1;
    w.valueLocal = inPlayerMoney(S, Math.min(monthly * spec.halfLife * 1.44, monthly * 36) * young, w.country);
  }
  for (const p of ip.patents) {
    p.valueLocal = p.status === 'granted' && !activeLicences(S, p.id).length
      ? inPlayerMoney(S, patentLicenceMonthlyLocal(S, p) * 36 * 0.6, p.country) : 0;
  }
  /* Licences carry their remaining fees on the work/patent line's
     neighbour: one stored line for all live licences. */
  ip.licenceValueLocal = ip.licences.filter(l => l.status === 'active')
    .reduce((n, l) => n + inPlayerMoney(S, num(l.monthlyFeeLocal) * Math.max(0, l.endsMonthIndex - ipAbsMonth(S)) * 0.9, l.country), 0);
  return ip;
}

export function ipSummary(S) {
  const ip = refreshIpValues(S);
  const royalty = liveWorks(S).reduce((n, w) => n + inPlayerMoney(S, workRoyaltyLocal(S, w), w.country), 0);
  const licence = ip.licences.filter(l => l.status === 'active')
    .reduce((n, l) => n + inPlayerMoney(S, l.monthlyFeeLocal, l.country), 0);
  return {
    works: liveWorks(S).length, royaltyLocal: royalty, licenceLocal: licence,
    valueLocal: ipCatalogueValueLocal(S),
    patents: ip.patents.filter(p => p.status === 'granted').length,
    trademarks: ip.trademarks.filter(t => t.status === 'granted').length,
    openClaims: ip.claims.filter(c => c.status === 'open').length,
  };
}

/* ---- Making a work ---- */
export function createWorkQuote(S, kind, opts = {}) {
  const spec = IP_WORK_KINDS[kind];
  if (!spec) return { ok: false, lock: 'That kind of work is not on the list.' };
  if ((S.player?.age ?? 0) < 16) return { ok: false, lock: 'Your own work opens at 16; before that it is schoolwork, and the school keeps it.' };
  if (isInJail(S)) return { ok: false, lock: 'Not available while you are inside.' };
  if (S.year < spec.from)
    return { ok: false, lock: `Not in ${S.year}: a ${spec.label} you can own and license this way starts in ${spec.from} (modelled). Before that there is no market here that pays its maker a royalty.` };
  const ip = ensureIp(S);
  const last = ip.works.filter(w => w.kind === kind).sort((a, b) => b.createdMonthIndex - a.createdMonthIndex)[0];
  if (last && ipAbsMonth(S) - last.createdMonthIndex < spec.cooldown)
    return { ok: false, lock: `Your last ${spec.label} is still new. The next one can start in ${monthWords(last.createdMonthIndex + spec.cooldown)} (modelled: a ${spec.label} takes ${plural(spec.cooldown, 'month', 'months')} of real work).` };
  const share = S.year >= spec.cheapFrom ? spec.cheapShare : spec.costShare;
  let fee = round(entryMonthlyLocal(S) * share);
  if (opts.shortcut) fee = round(fee / 2);
  if (S.money.cash < fee)
    return { ok: false, lock: `Making ${aOrAn(spec.label)} ${spec.label} costs ${money(S, fee)} (modelled) and ${cashWords(S)}. Nothing is charged.` };
  return {
    ok: true, kind, feeLocal: fee, shortcut: !!opts.shortcut,
    words: `Make ${aOrAn(spec.label)} ${spec.label} for ${money(S, fee)} (modelled production cost)${opts.shortcut ? ', using other people\u2019s material without clearing it: cheaper now, and the owner can claim later' : ''}. Most works earn little; a good one pays a royalty that fades month by month.`,
  };
}

export function createWork(S, kind, opts = {}) {
  ensureExtendedState(S);
  const q = createWorkQuote(S, kind, opts);
  if (!q.ok) return { ok: false, msg: q.lock };
  const spec = IP_WORK_KINDS[kind];
  walletMove(S, -q.feeLocal, `Making ${aOrAn(spec.label)} ${spec.label}`, 'career');
  const skill = skillFor(S, kind);
  const quality = clamp(round(skill * 0.75 + (num(S.reputation) || 55) * 0.1 + rand(S) * 30 - 15));
  /* Skewed market: the square of a draw, so the median work earns a
     quarter of its quality share and a rare one earns the lot. */
  const market = Math.pow(rand(S), 2);
  const repFactor = 0.6 + (num(S.reputation) || 55) / 125;
  const followers = num(S.creatorChannel?.followers);
  const audience = S.year >= 2006 && followers >= 1000
    ? Math.min(1.8, 1 + Math.log10(followers / 1000) * 0.4) : 1;
  const entry = entryMonthlyLocal(S);
  const base = Math.min(round(entry * 1.2),
    round(entry * Math.pow(quality / 100, 3) * 0.35 * market * ipEraReach(kind, S.year) * repFactor * audience));
  const work = {
    id: nextId(S, 'work'), kind, country: S.country,
    title: opts.title || `Your ${spec.label} of ${S.year}`,
    createdMonthIndex: ipAbsMonth(S), quality, baseMonthlyLocal: base,
    registered: false, uncleared: !!opts.shortcut, sold: false,
    advanceBalanceLocal: 0, valueLocal: 0,
  };
  /* A strong work draws a publisher/label advance, recouped out of
     royalties before another unit lands (modelled). */
  let advanceNote = '';
  if (quality >= 70 && market >= 0.5 && base > 0) {
    const advance = base * 2;
    work.advanceBalanceLocal = advance;
    walletMove(S, advance, `Publisher advance for ${work.title}`, 'career');
    advanceNote = ` A publisher paid a ${money(S, advance)} advance (modelled), recouped out of royalties before you see another unit.`;
  }
  ensureIp(S).works.push(work);
  S.player.vitals.stress = clamp((S.player.vitals.stress || 0) + 4);
  refreshIpValues(S);
  const royaltyNow = workRoyaltyLocal(S, work);
  recordJournal(S, `You finished ${work.title}. It opens at ${money(S, royaltyNow)} a month in royalties (modelled), fading month by month${work.uncleared ? '; some of it is other people\u2019s material, uncleared' : ''}.${advanceNote}`, 'career');
  return {
    ok: true, work, feeLocal: q.feeLocal, royaltyLocal: royaltyNow,
    msg: `${work.title} is out: ${money(S, royaltyNow)}/month in royalties to start (modelled), fading as it ages. Making it cost ${money(S, q.feeLocal)} as quoted.${advanceNote}`,
  };
}

/* ---- Registration / dated evidence ---- */
export function registerWorkQuote(S, workId) {
  const work = workById(S, workId);
  if (!work || work.sold) return { ok: false, lock: 'That work is not yours to register.' };
  if (work.registered) return { ok: false, lock: `${work.title} is already registered. The record stands; registering twice buys nothing.` };
  const prof = ipCountryOf(S.country);
  const fee = round(entryMonthlyLocal(S) * (prof.register === 'formal' ? 0.04 : 0.06));
  if (S.money.cash < fee)
    return { ok: false, lock: `Registering ${work.title} costs ${money(S, fee)} (modelled) and ${cashWords(S)}. Nothing is charged.` };
  return {
    ok: true, work, feeLocal: fee, formal: prof.register === 'formal',
    words: prof.register === 'formal'
      ? `Register ${work.title} for ${money(S, fee)} (modelled): the dated record is what a court and a licensee ask for first here.`
      : `Deposit dated evidence of ${work.title} for ${money(S, fee)} (modelled): the right itself is automatic here, and the dated deposit is what proves the work was yours first.`,
  };
}

export function registerWork(S, workId) {
  ensureExtendedState(S);
  const q = registerWorkQuote(S, workId);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -q.feeLocal, `Registering ${q.work.title}`, 'career');
  q.work.registered = true;
  q.work.registeredMonthIndex = ipAbsMonth(S);
  q.work.registeredCountry = S.country;
  recordJournal(S, q.formal
    ? `You registered ${q.work.title} for ${money(S, q.feeLocal)} (modelled). The dated record stands behind any claim or licence.`
    : `You deposited dated evidence of ${q.work.title} for ${money(S, q.feeLocal)} (modelled). The right was automatic; now the date is provable.`, 'career');
  return { ok: true, feeLocal: q.feeLocal, msg: `${q.work.title} is on record for ${money(S, q.feeLocal)} as quoted. A claim or licence now starts from proof, not memory.` };
}

/* ---- Licensing a work or a granted patent ---- */
function patentLicenceMonthlyLocal(S, patent) {
  const entry = entryMonthlyLocal(S, patent.country);
  return round(entry * Math.pow(num(patent.quality) / 100, 2) * 0.3);
}

export function licenceQuote(S, refId, opts = {}) {
  const ip = ensureIp(S);
  const work = workById(S, refId);
  const patent = ip.patents.find(p => p.id === refId && p.status === 'granted') || null;
  const ref = work && !work.sold ? work : patent;
  if (!ref) return { ok: false, lock: 'There is nothing of yours there to license.' };
  const exclusive = !!opts.exclusive;
  const live = activeLicences(S, refId);
  if (live.some(l => l.exclusive))
    return { ok: false, lock: `${ref.title} is already under an exclusive licence until ${monthWords(live.find(l => l.exclusive).endsMonthIndex)}. Nobody else can take it until then.` };
  if (exclusive && live.length)
    return { ok: false, lock: `${ref.title} already has a licence running. An exclusive deal has to wait until ${monthWords(Math.max(...live.map(l => l.endsMonthIndex)))}.` };
  if (!exclusive && live.length >= 2)
    return { ok: false, lock: `${ref.title} already carries two licences (modelled limit). A third buyer would pay for an audience the first two already reach.` };
  const monthlyNow = work ? workRoyaltyLocal(S, work) : patentLicenceMonthlyLocal(S, patent);
  if (monthlyNow <= 0)
    return { ok: false, lock: `${ref.title} earns nothing now, so nobody will pay to license it. A licence is priced off money the work already makes.` };
  /* Priced off today's royalty, fixed for the term: the buyer takes
     the decay risk, which is why the fee is under today's royalty
     non-exclusive and over it exclusive (your own sales stop). */
  const factor = exclusive ? 1.5 : 0.75 / (live.length + 1);
  const monthlyFee = Math.max(1, round(monthlyNow * factor));
  const signing = monthlyFee;
  return {
    ok: true, ref, exclusive, monthlyFeeLocal: monthlyFee, signingLocal: signing,
    termMonths: IP_LICENCE_TERM_MONTHS, country: ref.country,
    words: `License ${ref.title} ${exclusive ? 'exclusively' : 'non-exclusively'} for ${plural(IP_LICENCE_TERM_MONTHS, 'month', 'months')}: ${money(S, signing, ref.country)} on signing and ${money(S, monthlyFee, ref.country)} a month fixed (modelled)${exclusive ? ', and your own royalty from it stops while the licence runs' : ''}. The fee does not fade with the work; the term does end.`,
  };
}

export function signLicence(S, refId, opts = {}) {
  ensureExtendedState(S);
  const q = licenceQuote(S, refId, opts);
  if (!q.ok) return { ok: false, msg: q.lock };
  const licence = {
    id: nextId(S, 'licence'), refId, refTitle: q.ref.title, country: q.country,
    exclusive: q.exclusive, monthlyFeeLocal: q.monthlyFeeLocal,
    startedMonthIndex: ipAbsMonth(S), endsMonthIndex: ipAbsMonth(S) + q.termMonths,
    status: 'active',
  };
  ensureIp(S).licences.push(licence);
  const signingInPlayerMoney = inPlayerMoney(S, q.signingLocal, q.country);
  walletMove(S, signingInPlayerMoney, `Licence signing for ${q.ref.title}`, 'career');
  refreshIpValues(S);
  recordJournal(S, `You licensed ${q.ref.title} ${q.exclusive ? 'exclusively' : 'non-exclusively'} for ${plural(q.termMonths, 'month', 'months')}: ${money(S, q.signingLocal, q.country)} on signing and ${money(S, q.monthlyFeeLocal, q.country)} a month fixed (modelled)${q.exclusive ? '; your own royalty from it stops while the licence runs' : ''}.`, 'career');
  return {
    ok: true, licence, signingLocal: signingInPlayerMoney, monthlyFeeLocal: q.monthlyFeeLocal,
    msg: `${q.ref.title} licensed ${q.exclusive ? 'exclusively' : 'non-exclusively'}: ${money(S, q.signingLocal, q.country)} landed on signing and ${money(S, q.monthlyFeeLocal, q.country)}/month follows for ${plural(q.termMonths, 'month', 'months')} (modelled).`,
  };
}

/* ---- Patents ---- */
export function patentQuote(S) {
  if ((S.player?.age ?? 0) < 18) return { ok: false, lock: 'A patent filing opens at 18; before that an adult has to file for you, and none has.' };
  if (isInJail(S)) return { ok: false, lock: 'Not available while you are inside.' };
  const prof = ipCountryOf(S.country);
  const fee = round(entryMonthlyLocal(S) * 1.2 * (1.3 - prof.strength * 0.5));
  const pending = ensureIp(S).patents.find(p => p.status === 'pending');
  if (pending)
    return { ok: false, lock: `Your last filing is still being examined until ${monthWords(pending.decisionMonthIndex)} (modelled wait). One examination at a time.` };
  if (S.money.cash < fee)
    return { ok: false, lock: `Filing a patent costs ${money(S, fee)} (modelled filing and attorney) and ${cashWords(S)}. Nothing is charged.` };
  return {
    ok: true, feeLocal: fee, waitMonths: prof.patentWait,
    words: `File a patent for ${money(S, fee)} (modelled filing and attorney). Examination takes about ${plural(prof.patentWait, 'month', 'months')} here; most filings are refused or narrowed, and the fee is gone either way. A granted patent runs twenty years with a yearly renewal fee, and earns only if someone licenses it.`,
  };
}

export function filePatent(S, opts = {}) {
  ensureExtendedState(S);
  const q = patentQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -q.feeLocal, 'Patent filing', 'career');
  const skill = clamp(num(S.player?.vitals?.smarts) * 0.7 + (num(S.skills?.creativity) || 40) * 0.3);
  const quality = clamp(round(skill * 0.75 + rand(S) * 30 - 15));
  const patent = {
    id: nextId(S, 'patent'), title: opts.title || `Your invention of ${S.year}`,
    country: S.country, filedMonthIndex: ipAbsMonth(S),
    decisionMonthIndex: ipAbsMonth(S) + q.waitMonths, quality,
    status: 'pending', feeLocal: q.feeLocal, valueLocal: 0,
  };
  ensureIp(S).patents.push(patent);
  recordJournal(S, `You filed a patent on ${patent.title} for ${money(S, q.feeLocal)} (modelled). The examiners answer around ${monthWords(patent.decisionMonthIndex)}; the fee is spent whatever they say.`, 'career');
  return {
    ok: true, patent, feeLocal: q.feeLocal,
    msg: `Patent filed on ${patent.title} for ${money(S, q.feeLocal)} as quoted. Examination runs about ${plural(q.waitMonths, 'month', 'months')} (modelled); a refusal keeps the fee.`,
  };
}

/* ---- Trademark for a business name ---- */
export function trademarkQuote(S, businessId) {
  const biz = getLiveBusinesses(S).find(b => b.id === businessId) || getLiveBusinesses(S)[0] || null;
  if (!biz) return { ok: false, lock: 'A trademark protects a business name, and you have no live business to name.' };
  const ip = ensureIp(S);
  const existing = ip.trademarks.find(t => t.businessId === biz.id && ['pending', 'granted'].includes(t.status));
  if (existing)
    return { ok: false, lock: existing.status === 'granted'
      ? `The name ${biz.name} is already a registered trademark until ${monthWords(existing.expiresMonthIndex)}.`
      : `The name ${biz.name} is already filed and waiting on the register until ${monthWords(existing.decisionMonthIndex)} (modelled wait).` };
  const fee = round(entryMonthlyLocal(S) * 0.5);
  if (S.money.cash < fee)
    return { ok: false, lock: `Filing the trademark for ${biz.name} costs ${money(S, fee)} (modelled) and ${cashWords(S)}. Nothing is charged.` };
  const wait = 6 + round((1 - ipCountryOf(S.country).strength) * 12);
  return {
    ok: true, biz, feeLocal: fee, waitMonths: wait,
    words: `File ${biz.name} as a trademark for ${money(S, fee)} (modelled). The register answers in about ${plural(wait, 'month', 'months')}; a granted mark runs ten years, renewable, and is what lets you stop a rival trading on your name. Without it, a copycat costs you customers and you have no claim.`,
  };
}

export function fileTrademark(S, businessId) {
  ensureExtendedState(S);
  const q = trademarkQuote(S, businessId);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -q.feeLocal, `Trademark filing for ${q.biz.name}`, 'career');
  const mark = {
    id: nextId(S, 'trademark'), businessId: q.biz.id, title: q.biz.name,
    country: S.country, filedMonthIndex: ipAbsMonth(S),
    decisionMonthIndex: ipAbsMonth(S) + q.waitMonths, status: 'pending',
    feeLocal: q.feeLocal, valueLocal: 0,
  };
  ensureIp(S).trademarks.push(mark);
  recordJournal(S, `You filed ${q.biz.name} as a trademark for ${money(S, q.feeLocal)} (modelled). The register answers around ${monthWords(mark.decisionMonthIndex)}.`, 'career');
  return {
    ok: true, trademark: mark, feeLocal: q.feeLocal,
    msg: `${q.biz.name} filed as a trademark for ${money(S, q.feeLocal)} as quoted. The register answers in about ${plural(q.waitMonths, 'month', 'months')} (modelled).`,
  };
}

export function renewTrademarkQuote(S, trademarkId) {
  const mark = ensureIp(S).trademarks.find(t => t.id === trademarkId) || null;
  if (!mark || mark.status !== 'granted') return { ok: false, lock: 'That trademark is not live to renew.' };
  if (mark.expiresMonthIndex - ipAbsMonth(S) > 12)
    return { ok: false, lock: `${mark.title} runs until ${monthWords(mark.expiresMonthIndex)}. Renewal opens in its last year.` };
  const fee = round(entryMonthlyLocal(S, mark.country) * 0.3);
  if (S.money.cash < inPlayerMoney(S, fee, mark.country))
    return { ok: false, lock: `Renewing ${mark.title} costs ${money(S, fee, mark.country)} (modelled) and you cannot cover it. Nothing is charged.` };
  return { ok: true, mark, feeLocal: fee, words: `Renew ${mark.title} for ten more years for ${money(S, fee, mark.country)} (modelled).` };
}

export function renewTrademark(S, trademarkId) {
  ensureExtendedState(S);
  const q = renewTrademarkQuote(S, trademarkId);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -inPlayerMoney(S, q.feeLocal, q.mark.country), `Trademark renewal for ${q.mark.title}`, 'career');
  q.mark.expiresMonthIndex += IP_TRADEMARK_TERM_MONTHS;
  recordJournal(S, `You renewed the trademark ${q.mark.title} for ${money(S, q.feeLocal, q.mark.country)} (modelled); it now runs until ${monthWords(q.mark.expiresMonthIndex)}.`, 'career');
  return { ok: true, feeLocal: q.feeLocal, msg: `${q.mark.title} renewed for ten years for ${money(S, q.feeLocal, q.mark.country)} as quoted.` };
}

/* ---- Infringement, both ways ---- */
function legalAidShare(S) {
  const prof = ipCountryOf(S.country);
  if (!prof.legalAid) return 0;
  const income = num(S.career?.job?.monthlyGross) + num(S.creatorChannel?.monthlyIncomeLocal);
  const lowIncome = income < entryMonthlyLocal(S) * 1.5 && S.money.cash < entryMonthlyLocal(S) * 6;
  return lowIncome ? prof.legalAid : 0;
}

export function claimQuote(S, claimId, action) {
  const claim = ensureIp(S).claims.find(c => c.id === claimId && c.status === 'open') || null;
  if (!claim) return { ok: false, lock: 'That claim is not open.' };
  const aid = legalAidShare(S);
  if (action === 'ignore') {
    return {
      ok: true, claim, feeLocal: 0,
      words: claim.direction === 'against-you'
        ? `Ignore the claim over ${claim.refTitle}: nothing is charged now, and if it is still open in ${monthWords(claim.judgmentMonthIndex)} the court takes ${money(S, claim.demandLocal, claim.country)} plus costs (modelled).`
        : `Let the copying of ${claim.refTitle} go: nothing is charged, and the royalty stays cut while the copies sell (modelled).`,
    };
  }
  if (action === 'settle') {
    if (claim.direction === 'against-you') {
      const fee = inPlayerMoney(S, claim.demandLocal, claim.country);
      if (S.money.cash < fee)
        return { ok: false, lock: `Settling costs ${money(S, claim.demandLocal, claim.country)} (modelled damages) and ${cashWords(S)}. Nothing is charged.` };
      return { ok: true, claim, feeLocal: fee, words: `Settle the claim over ${claim.refTitle} for ${money(S, claim.demandLocal, claim.country)} (modelled damages). It ends there; the uncleared material comes out of the work.` };
    }
    const fee = round(entryMonthlyLocal(S) * 0.08 * (1 - aid));
    if (S.money.cash < fee)
      return { ok: false, lock: `A demand letter costs ${money(S, fee)} (modelled) and ${cashWords(S)}. Nothing is charged.` };
    return {
      ok: true, claim, feeLocal: fee, aidShare: aid,
      words: `Send a demand letter over ${claim.refTitle} for ${money(S, fee)} (modelled${aid ? `, legal aid carrying ${round(aid * 100)}% of the lawyer\u2019s fee` : ''}). The copier may pay ${money(S, claim.demandLocal, claim.country)} in damages or stop; if they refuse, court is the next step.`,
    };
  }
  if (action === 'sue') {
    const grossFee = round(entryMonthlyLocal(S) * 0.8);
    const fee = round(grossFee * (1 - aid));
    if (S.money.cash < fee)
      return { ok: false, lock: `Going to court costs ${money(S, fee)} in lawyer\u2019s fees (modelled${aid ? ' after legal aid' : ''}) and ${cashWords(S)}. Nothing is charged.` };
    const winChance = claimWinChance(S, claim);
    return {
      ok: true, claim, feeLocal: fee, aidShare: aid, winChance,
      words: claim.direction === 'against-you'
        ? `Fight the claim over ${claim.refTitle} in court for ${money(S, fee)} (modelled lawyer${aid ? `, legal aid carrying ${round(aid * 100)}%` : ''}). You win about ${round(winChance * 100)}% of these (modelled); losing costs the damages and more.`
        : `Sue over ${claim.refTitle} for ${money(S, fee)} (modelled lawyer${aid ? `, legal aid carrying ${round(aid * 100)}%` : ''}). You win about ${round(winChance * 100)}% of these here (modelled${claim.registered ? ', and the registered record is why it is that high' : '; an unregistered work starts from weaker proof'}); winning pays ${money(S, claim.demandLocal * 2, claim.country)} in damages.`,
    };
  }
  return { ok: false, lock: 'That answer to a claim is not on the list.' };
}

export function claimWinChance(S, claim) {
  const prof = ipCountryOf(claim.country || S.country);
  if (claim.direction === 'against-you') return 0.3;
  return Math.min(0.92, 0.3 + prof.strength * 0.4 + (claim.registered ? 0.2 : 0));
}

export function answerClaim(S, claimId, action) {
  ensureExtendedState(S);
  const q = claimQuote(S, claimId, action);
  if (!q.ok) return { ok: false, msg: q.lock };
  const claim = q.claim;
  if (action === 'ignore') {
    claim.ignored = true;
    recordJournal(S, claim.direction === 'against-you'
      ? `You left the claim over ${claim.refTitle} unanswered. If it is still open in ${monthWords(claim.judgmentMonthIndex)}, the court takes ${money(S, claim.demandLocal, claim.country)} plus costs (modelled).`
      : `You let the copying of ${claim.refTitle} go. The royalty stays cut while the copies sell (modelled).`, 'legal');
    return { ok: true, msg: q.words };
  }
  walletMove(S, -q.feeLocal, action === 'sue' ? `Lawyer: claim over ${claim.refTitle}` : `Claim over ${claim.refTitle}`, 'legal');
  if (action === 'settle' && claim.direction === 'against-you') {
    claim.status = 'settled';
    const work = workById(S, claim.refId);
    if (work) work.uncleared = false;
    recordJournal(S, `You settled the claim over ${claim.refTitle} for ${money(S, claim.demandLocal, claim.country)} (modelled damages). The uncleared material comes out of the work.`, 'legal');
    return { ok: true, feeLocal: q.feeLocal, msg: `Settled for ${money(S, claim.demandLocal, claim.country)} as quoted. The claim over ${claim.refTitle} is closed.` };
  }
  if (action === 'settle') {
    /* Demand letter: the copier pays or stops, or refuses. */
    const prof = ipCountryOf(claim.country);
    if (rand(S) < 0.3 + prof.strength * 0.4 + (claim.registered ? 0.15 : 0)) {
      claim.status = 'settled';
      const work = workById(S, claim.refId);
      if (work) work.piracyUntilMonthIndex = null;
      const paid = inPlayerMoney(S, claim.demandLocal, claim.country);
      walletMove(S, paid, `Damages for copying ${claim.refTitle}`, 'legal');
      recordJournal(S, `The demand letter worked: the copier of ${claim.refTitle} paid ${money(S, claim.demandLocal, claim.country)} in damages (modelled) and the copies came down.`, 'legal');
      return { ok: true, feeLocal: q.feeLocal, paidLocal: paid, msg: `The copier paid ${money(S, claim.demandLocal, claim.country)} in damages (modelled) and stopped. The letter cost ${money(S, q.feeLocal)} as quoted.` };
    }
    claim.demandRefused = true;
    recordJournal(S, `The copier of ${claim.refTitle} refused the demand letter. The copies stay up and the royalty stays cut; court is the next step.`, 'legal');
    return { ok: true, feeLocal: q.feeLocal, msg: `The copier refused. The letter cost ${money(S, q.feeLocal)} as quoted; court is the next step, or the copying runs on.` };
  }
  /* Sue: the court answers in a few months, in the tick. */
  claim.status = 'in-court';
  claim.courtMonthIndex = ipAbsMonth(S) + (claim.direction === 'against-you' ? 4 : 6);
  claim.lawyerFeeLocal = q.feeLocal;
  recordJournal(S, `You took the claim over ${claim.refTitle} to court for ${money(S, q.feeLocal)} in lawyer\u2019s fees (modelled${q.aidShare ? `, legal aid carrying ${round(q.aidShare * 100)}%` : ''}). The court answers around ${monthWords(claim.courtMonthIndex)}.`, 'legal');
  return { ok: true, feeLocal: q.feeLocal, msg: `In court over ${claim.refTitle}: ${money(S, q.feeLocal)} in lawyer\u2019s fees as quoted, an answer around ${monthWords(claim.courtMonthIndex)} (modelled).` };
}

/* ---- Selling the catalogue ---- */
export function sellCatalogueQuote(S) {
  const value = ipCatalogueValueLocal(S);
  if (value <= 0 || (!liveWorks(S).length && !ensureIp(S).patents.some(p => p.status === 'granted')))
    return { ok: false, lock: 'There is no catalogue to sell. A work, a granted patent or a licence is what a buyer pays for.' };
  const price = round(value * 0.6);
  const tax = round(computeMonthlyNetPay(price / 12, S.country, S.year, true, null, { profitTax: true }).incomeTax * 12);
  const monthly = ipSummary(S).royaltyLocal + ipSummary(S).licenceLocal;
  return {
    ok: true, valueLocal: value, priceLocal: price, taxLocal: tax, netLocal: price - tax,
    words: `Sell the whole catalogue for ${money(S, price)} (modelled: a buyer pays 60% of its ${money(S, value)} value, because the royalties fade and the risk becomes theirs). Tax of ${money(S, tax)} comes off, leaving ${money(S, price - tax)}. Keeping it pays about ${money(S, monthly)} a month now, fading; selling ends every royalty and licence at once.`,
  };
}

export function sellCatalogue(S) {
  ensureExtendedState(S);
  const q = sellCatalogueQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const ip = ensureIp(S);
  for (const w of ip.works) if (!w.sold) { w.sold = true; w.valueLocal = 0; }
  for (const l of ip.licences) if (l.status === 'active') l.status = 'sold';
  for (const p of ip.patents) if (p.status === 'granted') { p.status = 'sold'; p.valueLocal = 0; }
  ip.licenceValueLocal = 0;
  walletMove(S, q.netLocal, 'Sale of your catalogue of works', 'career');
  recordJournal(S, `You sold your whole catalogue for ${money(S, q.priceLocal)} (modelled buyer\u2019s price); tax of ${money(S, q.taxLocal)} came off and ${money(S, q.netLocal)} landed. Every royalty and licence from it now belongs to the buyer.`, 'career');
  return { ok: true, priceLocal: q.priceLocal, taxLocal: q.taxLocal, netLocal: q.netLocal, msg: `Catalogue sold: ${money(S, q.netLocal)} landed after ${money(S, q.taxLocal)} tax, as quoted. The royalties are the buyer\u2019s now.` };
}

export function ipEstateSentence(S) {
  const value = ipCatalogueValueLocal(S);
  if (value <= 0) return '';
  const sum = ipSummary(S);
  return `Your catalogue (${plural(sum.works, 'work', 'works')}${sum.patents ? `, ${plural(sum.patents, 'granted patent', 'granted patents')}` : ''}${sum.trademarks ? `, ${plural(sum.trademarks, 'trademark', 'trademarks')}` : ''}) is part of the estate at ${money(S, value)} (modelled), divided by the same inheritance law as the rest; whoever inherits it inherits the royalties as they fade.`;
}

/* ---- The monthly tick ---- */
export function tickIpMonthly(S) {
  if (!S || S.gameOver) return null;
  const ip = ensureIp(S);
  const now = ipAbsMonth(S);
  if (ip.lastTickMonthIndex === now) return null;
  ip.lastTickMonthIndex = now;
  const out = { grossLocal: 0, taxLocal: 0, netLocal: 0, royaltyLocal: 0, licenceLocal: 0, words: '' };

  /* Patent and trademark decisions fall due. */
  for (const p of ip.patents) {
    if (p.status === 'pending' && now >= p.decisionMonthIndex) {
      const grantChance = Math.min(0.8, 0.3 + num(p.quality) / 200);
      if (rand(S) < grantChance) {
        p.status = 'granted';
        p.grantedMonthIndex = now;
        p.expiresMonthIndex = p.filedMonthIndex + IP_PATENT_TERM_MONTHS;
        p.nextRenewalMonthIndex = now + 12;
        recordJournal(S, `The patent on ${p.title} was granted (modelled examination). It runs until ${monthWords(p.expiresMonthIndex)} with a yearly renewal fee, and earns only if someone licenses it.`, 'career');
      } else {
        p.status = 'refused';
        recordJournal(S, `The patent on ${p.title} was refused (modelled examination: not new enough, the examiners said). The ${money(S, p.feeLocal, p.country)} filing fee is gone.`, 'career');
      }
    }
    if (p.status === 'granted' && now >= num(p.expiresMonthIndex)) {
      p.status = 'expired'; p.valueLocal = 0;
      recordJournal(S, `The patent on ${p.title} reached the end of its twenty years and expired. Anyone may use the invention now.`, 'career');
    } else if (p.status === 'granted' && p.nextRenewalMonthIndex && now >= p.nextRenewalMonthIndex) {
      const years = Math.max(1, round((now - num(p.grantedMonthIndex)) / 12));
      const fee = round(entryMonthlyLocal(S, p.country) * 0.08 * (1 + years * 0.1));
      const feePlayer = inPlayerMoney(S, fee, p.country);
      if (S.money.cash >= feePlayer) {
        walletMove(S, -feePlayer, `Patent renewal for ${p.title}`, 'career');
        p.nextRenewalMonthIndex = now + 12;
        recordJournal(S, `You paid the yearly patent renewal for ${p.title}: ${money(S, fee, p.country)} (modelled, rising as the patent ages).`, 'career');
      } else {
        p.status = 'lapsed'; p.valueLocal = 0;
        recordJournal(S, `The patent on ${p.title} lapsed: the ${money(S, fee, p.country)} renewal fee (modelled) was not paid, and a lapsed patent protects nothing.`, 'career');
      }
    }
  }
  for (const t of ip.trademarks) {
    if (t.status === 'pending' && now >= t.decisionMonthIndex) {
      if (rand(S) < 0.85) {
        t.status = 'granted';
        t.expiresMonthIndex = now + IP_TRADEMARK_TERM_MONTHS;
        const biz = getLiveBusinesses(S).find(b => b.id === t.businessId);
        t.valueLocal = Math.min(round(entryMonthlyLocal(S, t.country) * 6),
          round(num(biz?.monthlyRev) * 0.3));
        recordJournal(S, `${t.title} is now a registered trademark until ${monthWords(t.expiresMonthIndex)} (modelled register). A rival trading on the name can be stopped, and made to pay.`, 'career');
      } else {
        t.status = 'refused';
        recordJournal(S, `The trademark ${t.title} was refused (modelled register: too close to a name already held). The ${money(S, t.feeLocal, t.country)} fee is gone; the business trades on without the mark.`, 'career');
      }
    }
    if (t.status === 'granted' && now >= num(t.expiresMonthIndex)) {
      t.status = 'expired'; t.valueLocal = 0;
      recordJournal(S, `The trademark ${t.title} expired unrenewed. The name is open to a rival again.`, 'career');
    }
  }

  /* Licences run out. */
  for (const l of ip.licences) {
    if (l.status === 'active' && now >= l.endsMonthIndex) {
      l.status = 'ended';
      recordJournal(S, `The licence on ${l.refTitle} ran out after ${plural(IP_LICENCE_TERM_MONTHS, 'month', 'months')}. The ${money(S, l.monthlyFeeLocal, l.country)} a month stops; the work is yours to license again.`, 'career');
    }
  }

  /* Court answers and ignored judgments. */
  for (const c of ip.claims) {
    if (c.status === 'in-court' && now >= c.courtMonthIndex) {
      const won = rand(S) < claimWinChance(S, c);
      c.status = won ? 'won' : 'lost';
      if (c.direction === 'against-you') {
        if (won) {
          const work = workById(S, c.refId);
          if (work) work.uncleared = false;
          recordJournal(S, `The court threw out the claim over ${c.refTitle} (modelled). The lawyer\u2019s fee stands paid and the matter is closed.`, 'legal');
        } else {
          const due = inPlayerMoney(S, round(c.demandLocal * 1.5), c.country);
          walletMove(S, -due, `Court damages over ${c.refTitle}`, 'legal');
          adjustReputation(S, -4);
          const work = workById(S, c.refId);
          if (work) work.uncleared = false;
          recordJournal(S, `You lost the claim over ${c.refTitle}: ${money(S, round(c.demandLocal * 1.5), c.country)} in damages and costs (modelled), and your name took the hit.`, 'legal');
        }
      } else if (won) {
        const work = workById(S, c.refId);
        if (work) work.piracyUntilMonthIndex = null;
        const paid = inPlayerMoney(S, c.demandLocal * 2, c.country);
        walletMove(S, paid, `Court damages for copying ${c.refTitle}`, 'legal');
        recordJournal(S, `You won over ${c.refTitle}: the copier paid ${money(S, c.demandLocal * 2, c.country)} in damages (modelled) and the copies came down.`, 'legal');
      } else {
        const costs = round(num(c.lawyerFeeLocal) * 0.5);
        if (costs > 0) walletMove(S, -costs, `Court costs over ${c.refTitle}`, 'legal');
        recordJournal(S, `You lost over ${c.refTitle} (modelled court): ${money(S, costs)} of the other side\u2019s costs are yours, and the copying runs on.`, 'legal');
      }
    }
    if (c.status === 'open' && c.direction === 'against-you' && now >= c.judgmentMonthIndex) {
      c.status = 'judgment';
      const due = inPlayerMoney(S, round(c.demandLocal * 1.5), c.country);
      walletMove(S, -due, `Court judgment over ${c.refTitle}`, 'legal');
      adjustReputation(S, -5);
      const work = workById(S, c.refId);
      if (work) work.uncleared = false;
      recordJournal(S, `The unanswered claim over ${c.refTitle} became a judgment: the court took ${money(S, round(c.demandLocal * 1.5), c.country)} (modelled damages and costs) and your name took the hit.`, 'legal');
    }
    if (c.status === 'open' && c.direction === 'for-you') {
      const work = workById(S, c.refId);
      if (work && work.piracyUntilMonthIndex && now >= work.piracyUntilMonthIndex) {
        c.status = 'expired';
        work.piracyUntilMonthIndex = null;
        recordJournal(S, `The copies of ${c.refTitle} faded from the stalls on their own. The royalty is whole again; the claim is closed unpaid.`, 'legal');
      }
    }
  }

  /* New copying, both ways. Bounded rolls, once a month, only where
     money or uncleared material gives them something to bite on. */
  for (const w of liveWorks(S)) {
    const royalty = workRoyaltyLocal(S, w);
    const prof = ipCountryOf(w.country);
    const openFor = ip.claims.some(c => c.refId === w.id && c.direction === 'for-you' && ['open', 'in-court'].includes(c.status));
    if (royalty > entryMonthlyLocal(S, w.country) * 0.05 && !openFor
        && rand(S) < 0.02 * prof.piracy * (w.registered ? 0.6 : 1)) {
      const claim = {
        id: nextId(S, 'claim'), direction: 'for-you', refId: w.id, refTitle: w.title,
        country: w.country, registered: !!w.registered, status: 'open',
        demandLocal: Math.max(1, royalty * 4), openedMonthIndex: now,
      };
      ip.claims.push(claim);
      w.piracyUntilMonthIndex = now + 12;
      recordJournal(S, `Copies of ${w.title} are selling without paying you (modelled piracy here). The royalty is cut while they sell; a demand letter, court, or letting it go are the answers.`, 'legal');
    }
    const openAgainst = ip.claims.some(c => c.refId === w.id && c.direction === 'against-you' && ['open', 'in-court'].includes(c.status));
    if (w.uncleared && royalty > 0 && !openAgainst && rand(S) < 0.02) {
      const claim = {
        id: nextId(S, 'claim'), direction: 'against-you', refId: w.id, refTitle: w.title,
        country: w.country, registered: !!w.registered, status: 'open',
        demandLocal: Math.max(1, royalty * 6), openedMonthIndex: now,
        judgmentMonthIndex: now + 6,
      };
      ip.claims.push(claim);
      recordJournal(S, `The owner of material inside ${w.title} has claimed: ${money(S, claim.demandLocal, w.country)} in damages (modelled), or court. Leaving it unanswered becomes a judgment in ${monthWords(claim.judgmentMonthIndex)}.`, 'legal');
    }
  }
  /* A rival trades on an unprotected business name. */
  for (const biz of getLiveBusinesses(S)) {
    if (num(biz.monthlyRev) <= 0) continue;
    const mark = ip.trademarks.find(t => t.businessId === biz.id && t.status === 'granted');
    if (!mark && rand(S) < 0.004) {
      adjustReputation(S, -2);
      recordJournal(S, `A rival opened trading on a name close to ${biz.name}. With no trademark there is no claim to make; some customers went to the wrong door and your name took a small hit (modelled).`, 'career');
    } else if (mark && rand(S) < 0.004) {
      const demand = Math.max(1, round(num(biz.monthlyRev) * 0.2));
      ip.claims.push({
        id: nextId(S, 'claim'), direction: 'for-you', refId: mark.id, refTitle: mark.title,
        country: mark.country, registered: true, status: 'open',
        demandLocal: demand, openedMonthIndex: now,
      });
      recordJournal(S, `A rival is trading on your trademark ${mark.title}. The mark is registered, so there is a claim: ${money(S, demand, mark.country)} in damages (modelled), by letter or by court.`, 'legal');
    }
  }

  /* Royalties and licence fees settle, taxed, capped as a catalogue. */
  let royaltyGross = 0;
  for (const w of liveWorks(S)) {
    let due = workRoyaltyLocal(S, w);
    if (due > 0 && num(w.advanceBalanceLocal) > 0) {
      const recouped = Math.min(due, num(w.advanceBalanceLocal));
      w.advanceBalanceLocal -= recouped;
      due -= recouped;
      if (w.advanceBalanceLocal <= 0)
        recordJournal(S, `The advance on ${w.title} is recouped. Royalties from it land in your account again.`, 'career');
    }
    royaltyGross += inPlayerMoney(S, due, w.country);
  }
  const licenceGross = ip.licences.filter(l => l.status === 'active')
    .reduce((n, l) => n + inPlayerMoney(S, l.monthlyFeeLocal, l.country), 0);
  const cap = round(entryMonthlyLocal(S) * IP_CATALOGUE_CAP_ENTRY);
  const gross = Math.min(cap, royaltyGross + licenceGross);
  out.royaltyLocal = Math.min(cap, royaltyGross);
  out.licenceLocal = Math.max(0, gross - out.royaltyLocal);
  out.grossLocal = gross;
  if (gross > 0) {
    out.taxLocal = round(computeMonthlyNetPay(gross, S.country, S.year, true, null, { profitTax: true }).incomeTax);
    out.netLocal = gross - out.taxLocal;
    walletMove(S, out.netLocal, 'Royalties and licence fees, after tax', 'career');
    out.words = `Royalties and licence fees paid ${money(S, gross)} gross this month (modelled); tax of ${money(S, out.taxLocal)} came off and ${money(S, out.netLocal)} landed.`;
    if (S.month === 1)
      recordJournal(S, `Your catalogue paid ${money(S, gross)} gross this month (modelled), ${money(S, out.netLocal)} after tax. Royalties fade as works age; new work is what refills them.`, 'career');
  }
  refreshIpValues(S);
  return out;
}

/* ---- Screen ---- */
export function renderIpHtml(S, esc) {
  if ((S.player?.age ?? 0) < 16) return '';
  const ip = ensureIp(S);
  const sum = ipSummary(S);
  const btn = (kind, id, label, disabled) =>
    `<button type="button" class="btn btn-sm" data-action="ip" data-kind="${kind}" data-id="${esc(id || '')}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const createBtns = Object.entries(IP_WORK_KINDS).map(([kind, spec]) => {
    const q = createWorkQuote(S, kind);
    const label = q.ok
      ? `Make ${aOrAn(spec.label)} ${spec.label} · ${esc(money(S, q.feeLocal))} (modelled)`
      : `Make ${aOrAn(spec.label)} ${spec.label}`;
    return `<div>${btn('create', kind, label, !q.ok)}${q.ok ? '' : `<p class="muted ui-mb-2">${esc(q.lock)}</p>`}</div>`;
  }).join('');
  const workRows = liveWorks(S).map(w => {
    const royalty = workRoyaltyLocal(S, w);
    const reg = registerWorkQuote(S, w.id);
    const lic = licenceQuote(S, w.id);
    const licEx = licenceQuote(S, w.id, { exclusive: true });
    return `<div class="ui-mb-2"><p class="muted ui-mb-2">${esc(w.title)} (${esc(IP_WORK_KINDS[w.kind]?.label || w.kind)}, ${Math.floor(num(w.createdMonthIndex) / 12)}): ${esc(money(S, royalty, w.country))}/month in royalties, fading (modelled)${w.registered ? ', on record' : ', not registered'}${w.uncleared ? ', uncleared material inside' : ''}${num(w.advanceBalanceLocal) > 0 ? `, advance still recouping (${esc(money(S, w.advanceBalanceLocal, w.country))} to go)` : ''}.</p>
      <div class="ui-cluster">${reg.ok ? btn('register', w.id, `Register · ${esc(money(S, reg.feeLocal))} (modelled)`) : ''}
      ${lic.ok ? btn('licence', w.id, `License · ${esc(money(S, lic.monthlyFeeLocal, lic.country))}/mo for ${IP_LICENCE_TERM_MONTHS} months (modelled)`) : ''}
      ${licEx.ok ? btn('licence-exclusive', w.id, `License exclusively · ${esc(money(S, licEx.monthlyFeeLocal, licEx.country))}/mo (modelled)`) : ''}</div></div>`;
  }).join('');
  const patentQ = patentQuote(S);
  const patentRows = ip.patents.filter(p => ['pending', 'granted'].includes(p.status)).map(p => {
    const lic = p.status === 'granted' ? licenceQuote(S, p.id) : null;
    return `<p class="muted ui-mb-2">${esc(p.title)}: ${p.status === 'pending'
      ? `being examined, an answer around ${esc(monthWords(p.decisionMonthIndex))} (modelled)`
      : `granted until ${esc(monthWords(p.expiresMonthIndex))}, yearly renewal fee; earns only if licensed`}.
      ${lic && lic.ok ? btn('licence', p.id, `License patent · ${esc(money(S, lic.monthlyFeeLocal, lic.country))}/mo (modelled)`) : ''}</p>`;
  }).join('');
  const biz = getLiveBusinesses(S)[0] || null;
  const markQ = biz ? trademarkQuote(S, biz.id) : null;
  const markRows = ip.trademarks.filter(t => ['pending', 'granted'].includes(t.status)).map(t => {
    const ren = t.status === 'granted' ? renewTrademarkQuote(S, t.id) : null;
    return `<p class="muted ui-mb-2">Trademark ${esc(t.title)}: ${t.status === 'pending'
      ? `filed, an answer around ${esc(monthWords(t.decisionMonthIndex))} (modelled)`
      : `registered until ${esc(monthWords(t.expiresMonthIndex))}`}.
      ${ren && ren.ok ? btn('trademark-renew', t.id, `Renew 10 years · ${esc(money(S, ren.feeLocal, t.country))} (modelled)`) : ''}</p>`;
  }).join('');
  const claimRows = ip.claims.filter(c => c.status === 'open').map(c => {
    const settle = claimQuote(S, c.id, 'settle');
    const sue = claimQuote(S, c.id, 'sue');
    return `<div class="ui-mb-2"><p class="muted ui-mb-2">${c.direction === 'against-you'
      ? `Claim against you over ${esc(c.refTitle)}: ${esc(money(S, c.demandLocal, c.country))} demanded (modelled). Unanswered, it becomes a judgment in ${esc(monthWords(c.judgmentMonthIndex))}.`
      : `Copying claim over ${esc(c.refTitle)}: ${esc(money(S, c.demandLocal, c.country))} in damages to claim (modelled)${c.demandRefused ? '; the demand letter was refused' : ''}.`}</p>
      <div class="ui-cluster">${settle.ok ? btn('claim-settle', c.id, c.direction === 'against-you' ? `Settle · ${esc(money(S, c.demandLocal, c.country))}` : `Demand letter · ${esc(money(S, settle.feeLocal))} (modelled)`) : ''}
      ${sue.ok ? btn('claim-sue', c.id, `Court · ${esc(money(S, sue.feeLocal))} lawyer (modelled)`) : ''}
      ${btn('claim-ignore', c.id, 'Let it go')}</div></div>`;
  }).join('');
  const sellQ = sellCatalogueQuote(S);
  return `
    <details class="card card-elevated tap-section" data-panel="work-rights"${claimRows ? ' open' : ''}>
      <summary><span>Your work &amp; rights</span>
        <span class="hud-pill mono">${sum.works} ${sum.works === 1 ? 'work' : 'works'}${sum.royaltyLocal + sum.licenceLocal > 0 ? ` · ${esc(money(S, sum.royaltyLocal + sum.licenceLocal))}/mo` : ''} · tap to open</span>
      </summary>
      <p class="muted ui-mb-2">Make a book, album, artwork or program and own it: royalties fade month by month, a licence pays a fixed fee for a fixed term, registration is the dated proof a court asks for, and copies can be claimed against. Most works earn little (modelled).${sum.valueLocal > 0 ? ` The catalogue is worth ${esc(money(S, sum.valueLocal))} (modelled) and sits in your estate like a home or a car.` : ''}</p>
      <div class="ui-cluster" style="margin-bottom:8px">${createBtns}</div>
      ${workRows}
      ${patentRows}
      <div class="ui-cluster" style="margin-bottom:8px">
        ${patentQ.ok ? btn('patent', '', `File a patent · ${esc(money(S, patentQ.feeLocal))} (modelled)`) : ''}
        ${markQ && markQ.ok ? btn('trademark', biz.id, `Trademark ${esc(biz.name)} · ${esc(money(S, markQ.feeLocal))} (modelled)`) : ''}
        ${sellQ.ok ? btn('sell-catalogue', '', `Sell catalogue · ${esc(money(S, sellQ.netLocal))} after tax (modelled)`) : ''}
      </div>
      ${patentQ.ok ? `<p class="muted ui-mb-2">${esc(patentQ.words)}</p>` : ''}
      ${markRows}
      ${claimRows}
      ${sellQ.ok ? `<p class="muted ui-mb-2">${esc(sellQ.words)}</p>` : ''}
    </details>`;
}

export function ipAction(S, kind, id) {
  switch (kind) {
    case 'create': return createWork(S, id);
    case 'register': return registerWork(S, id);
    case 'licence': return signLicence(S, id);
    case 'licence-exclusive': return signLicence(S, id, { exclusive: true });
    case 'patent': return filePatent(S);
    case 'trademark': return fileTrademark(S, id);
    case 'trademark-renew': return renewTrademark(S, id);
    case 'claim-settle': return answerClaim(S, id, 'settle');
    case 'claim-sue': return answerClaim(S, id, 'sue');
    case 'claim-ignore': return answerClaim(S, id, 'ignore');
    case 'sell-catalogue': return sellCatalogue(S);
    default: return { ok: false, msg: 'That action is not on the list.' };
  }
}
