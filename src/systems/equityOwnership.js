/* Weak33-D — equity pay and ownership forms: ONE owner.
 *
 * Audit (2026-12-23, base weak32 bf3f03d4): "stock option",
 * "employee ownership", "social enterprise" and "charity trustee"
 * each appeared in ZERO files under src/ and tests/. The RSU
 * substring hits were false (Baccalauréat, hoursUsed and the like).
 * What already existed and is not duplicated: creator/IP royalties
 * (weak28-A), business exits and franchise (businessExits — the
 * franchise royalty is a different thing), giving and the family
 * foundation (weak25-D), market investments and capital-gains tax
 * (weak15/29 — sales here settle through taxDepth's own allowance
 * and loss-carry record, never a second one).
 *
 * This module owns the record (S.equityOwnership) and every quote,
 * so the button, the charge and the journal cannot disagree: each
 * action moves exactly its quote. Everything priced here is
 * MODELLED and labelled so wherever it is printed: grant size as a
 * share of salary, the share-price path, liquidity odds, tax rates
 * on vesting and exercise, employer match, employee-trust relief,
 * founding costs and dividend caps, per country and era. No figure
 * is a statute or a market claim.
 *
 * Equity is risky, not a printer: most grants are a modest share
 * of one year's salary, nothing vests inside the cliff, leaving
 * forfeits everything unvested, private shares cannot be sold
 * until a modelled IPO, acquisition or buyback, the price path can
 * fall to near zero and a startup can fold under the grant.
 * Exercise costs real cash plus tax on the spread before a single
 * share can be sold. A share plan locks the employer's match away
 * for years and cannot be joined and left for the match. Selling
 * a business to its employees pays mostly in deferred instalments
 * that can default. A social enterprise locks its assets away
 * from its founder, a charity trustee is unpaid, and a cooperative
 * share pays a capped dividend and comes back at par, no more.
 * Rolls are hashes of seed, employer and month — no draw from the
 * life's random stream. */
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, countryNameInSentence, getCountry } from '../data/countries.js';
import { eraSalary } from '../data/economy.js';
import { businessValuation } from '../data/businessValuation.js';
import { capitalGainsQuote, settleCapitalGain } from './taxDepth.js';
import { adjustReputation } from './civicLife.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const round2 = v => Math.round((Number(v) || 0) * 100) / 100;
const money = (S, v) => formatMoney(round(v), S.country);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const equityMonthIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const hash01 = key => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return (h % 100000) / 100000;
};

/* ---- Modelled country table (labelled modelled wherever printed) ----
   optionsFrom / rsuFrom: the modelled year broad employee grants of
   that kind reach ordinary staff there; before it the card says so
   and offers nothing. vestMonths / cliffMonths: the standard grant
   shape (four years, one-year cliff, with country variants).
   incomeTax: modelled marginal rate on a vesting or exercise
   spread. planFrom / planName / matchRate / capPct / lockYears: the
   employee share plan — match per unit contributed, monthly cap as
   a share of gross pay, years the match stays locked. eotFrom /
   eotName / eotRelief: selling to an employee trust, and the share
   of the capital-gains tax the modelled relief wipes out. cicFrom /
   cicName: the social-enterprise form. coopFrom / coopCap: the
   cooperative share and its capped yearly dividend rate. */
export const EQUITY_PROFILES = {
  egy: { optionsFrom: 2015, rsuFrom: 2020, vestMonths: 48, cliffMonths: 12, incomeTax: 0.20,
    planFrom: 1998, planName: 'employee share ownership plan', matchRate: 0.25, capPct: 0.05, lockYears: 3,
    eotFrom: 2020, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2019, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.05,
    note: 'Broad startup options are a recent, modelled arrival here; most Egyptian employers pay cash only.' },
  sau: { optionsFrom: 2018, rsuFrom: 2021, vestMonths: 48, cliffMonths: 12, incomeTax: 0,
    planFrom: 2005, planName: 'employee share plan', matchRate: 0.25, capPct: 0.05, lockYears: 3,
    eotFrom: 2022, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2018, cicName: 'social enterprise (modelled form)', coopFrom: 1962, coopCap: 0.05,
    note: 'No personal income tax is modelled here, so vesting and exercise spreads land untaxed; the risk is the shares, not the tax.' },
  uae: { optionsFrom: 2017, rsuFrom: 2019, vestMonths: 48, cliffMonths: 12, incomeTax: 0,
    planFrom: 2008, planName: 'employee share plan', matchRate: 0.25, capPct: 0.05, lockYears: 3,
    eotFrom: 2021, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2018, cicName: 'social enterprise (modelled form)', coopFrom: 1976, coopCap: 0.05,
    note: 'No personal income tax is modelled here, so vesting and exercise spreads land untaxed; the risk is the shares, not the tax.' },
  gbr: { optionsFrom: 1984, rsuFrom: 2005, vestMonths: 48, cliffMonths: 12, incomeTax: 0.40,
    planFrom: 1980, planName: 'Save As You Earn / Share Incentive Plan (modelled)', matchRate: 0.50, capPct: 0.10, lockYears: 5,
    eotFrom: 2014, eotName: 'Employee Ownership Trust', eotRelief: 1.00,
    cicFrom: 2005, cicName: 'Community Interest Company', coopFrom: 1960, coopCap: 0.05,
    note: 'The Employee Ownership Trust and the Community Interest Company are real British forms; their figures here are modelled.' },
  usa: { optionsFrom: 1980, rsuFrom: 2004, vestMonths: 48, cliffMonths: 12, incomeTax: 0.32,
    planFrom: 1974, planName: 'employee stock purchase plan (modelled)', matchRate: 0.15, capPct: 0.10, lockYears: 2,
    eotFrom: 1974, eotName: 'Employee Stock Ownership Plan', eotRelief: 0.30,
    cicFrom: 2010, cicName: 'benefit corporation', coopFrom: 1960, coopCap: 0.08,
    note: 'Options came first here and restricted stock units took over at listed firms after the modelled 2004 accounting change.' },
  deu: { optionsFrom: 1998, rsuFrom: 2005, vestMonths: 48, cliffMonths: 12, incomeTax: 0.42,
    planFrom: 1984, planName: 'employee share plan (Belegschaftsaktien, modelled)', matchRate: 0.30, capPct: 0.05, lockYears: 4,
    eotFrom: 2016, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0.10,
    cicFrom: 2008, cicName: 'non-profit company (gGmbH shape, modelled)', coopFrom: 1960, coopCap: 0.04,
    note: 'German employee equity arrived late and stays modelled small beside the cash wage.' },
  can: { optionsFrom: 1985, rsuFrom: 2005, vestMonths: 48, cliffMonths: 12, incomeTax: 0.40,
    planFrom: 1985, planName: 'employee share purchase plan (modelled)', matchRate: 0.25, capPct: 0.10, lockYears: 2,
    eotFrom: 2024, eotName: 'Employee Ownership Trust', eotRelief: 0.50,
    cicFrom: 2012, cicName: 'community contribution company (modelled form)', coopFrom: 1960, coopCap: 0.06,
    note: 'The Canadian Employee Ownership Trust is new; its relief here is modelled, not a statute.' },
  aus: { optionsFrom: 1990, rsuFrom: 2009, vestMonths: 48, cliffMonths: 12, incomeTax: 0.37,
    planFrom: 1995, planName: 'employee share scheme (modelled)', matchRate: 0.25, capPct: 0.10, lockYears: 3,
    eotFrom: 2018, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0.10,
    cicFrom: 2010, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.05,
    note: 'Employee share schemes here are modelled with a three-year lock on the match.' },
  nld: { optionsFrom: 1990, rsuFrom: 2005, vestMonths: 48, cliffMonths: 12, incomeTax: 0.45,
    planFrom: 1995, planName: 'employee share plan (modelled)', matchRate: 0.25, capPct: 0.05, lockYears: 3,
    eotFrom: 2018, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0.10,
    cicFrom: 2015, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.04,
    note: 'Dutch employee equity is taxed hard at vesting in the modelled figures, which is why cash still rules.' },
  fra: { optionsFrom: 1997, rsuFrom: 2005, vestMonths: 36, cliffMonths: 12, incomeTax: 0.41,
    planFrom: 1967, planName: 'employee shareholding plan (actionnariat salarié, modelled)', matchRate: 0.50, capPct: 0.10, lockYears: 5,
    eotFrom: 2014, eotName: 'employee buyout (modelled shape)', eotRelief: 0.20,
    cicFrom: 2014, cicName: 'social and solidarity enterprise (ESUS shape, modelled)', coopFrom: 1960, coopCap: 0.04,
    note: 'France modelled here vests over three years and locks the share plan for five.' },
  jpn: { optionsFrom: 1997, rsuFrom: 2016, vestMonths: 36, cliffMonths: 12, incomeTax: 0.40,
    planFrom: 1968, planName: 'employee stock ownership association (modelled)', matchRate: 0.10, capPct: 0.05, lockYears: 3,
    eotFrom: 2020, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2008, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.03,
    note: 'Restricted stock reached ordinary Japanese staff late in the modelled figures; the share association is the older road.' },
  ita: { optionsFrom: 1998, rsuFrom: 2010, vestMonths: 48, cliffMonths: 12, incomeTax: 0.40,
    planFrom: 1990, planName: 'employee share plan (modelled)', matchRate: 0.20, capPct: 0.05, lockYears: 3,
    eotFrom: 2016, eotName: 'workers buyout (modelled shape)', eotRelief: 0.20,
    cicFrom: 2006, cicName: 'social enterprise (impresa sociale shape, modelled)', coopFrom: 1960, coopCap: 0.04,
    note: 'The workers buyout here is the modelled road when an owner retires with no buyer.' },
  sgp: { optionsFrom: 1995, rsuFrom: 2005, vestMonths: 36, cliffMonths: 12, incomeTax: 0.18,
    planFrom: 2000, planName: 'employee share plan (modelled)', matchRate: 0.20, capPct: 0.10, lockYears: 2,
    eotFrom: 2020, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2015, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.05,
    note: 'Vesting here is modelled over three years and the vesting tax is light; the shares can still fall.' },
  bra: { optionsFrom: 2005, rsuFrom: 2012, vestMonths: 48, cliffMonths: 12, incomeTax: 0.275,
    planFrom: 2000, planName: 'employee share plan (modelled)', matchRate: 0.20, capPct: 0.05, lockYears: 3,
    eotFrom: 2018, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2015, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.06,
    note: 'Broad employee equity is a modelled recent arrival outside the big listed firms.' },
  ind: { optionsFrom: 1999, rsuFrom: 2010, vestMonths: 48, cliffMonths: 12, incomeTax: 0.30,
    planFrom: 2000, planName: 'employee stock option plan (modelled)', matchRate: 0.20, capPct: 0.05, lockYears: 3,
    eotFrom: 2020, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2013, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.05,
    note: 'The one-year cliff is the modelled floor here: nothing vests before it, whatever the offer letter promised.' },
  che: { optionsFrom: 1995, rsuFrom: 2005, vestMonths: 48, cliffMonths: 12, incomeTax: 0.30,
    planFrom: 1990, planName: 'employee share plan (modelled)', matchRate: 0.30, capPct: 0.10, lockYears: 3,
    eotFrom: 2018, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0.10,
    cicFrom: 2012, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.04,
    note: 'Swiss grants are modelled generous and taxed at vesting all the same.' },
  swe: { optionsFrom: 1995, rsuFrom: 2010, vestMonths: 48, cliffMonths: 12, incomeTax: 0.45,
    planFrom: 1990, planName: 'employee share plan (modelled)', matchRate: 0.25, capPct: 0.05, lockYears: 3,
    eotFrom: 2018, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0.10,
    cicFrom: 2010, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.04,
    note: 'Swedish vesting tax is modelled heavy, so a grant is worth less than its headline here.' },
  tur: { optionsFrom: 2010, rsuFrom: 2015, vestMonths: 48, cliffMonths: 12, incomeTax: 0.35,
    planFrom: 2005, planName: 'employee share plan (modelled)', matchRate: 0.15, capPct: 0.05, lockYears: 3,
    eotFrom: 2020, eotName: 'employee trust (modelled; no named scheme)', eotRelief: 0,
    cicFrom: 2015, cicName: 'social enterprise (modelled form)', coopFrom: 1960, coopCap: 0.05,
    note: 'Employee equity here is modelled young and small; the cash wage carries the life.' },
};
export const equityProfile = country => EQUITY_PROFILES[country] || EQUITY_PROFILES.usa;

/* The record. Old saves carry none of it: every reader normalizes
   through here and an absent record reads as no grant, no plan and
   no ownership form — never as invented shares. */
export function equityRecordOf(S) {
  if (!S.equityOwnership || typeof S.equityOwnership !== 'object' || Array.isArray(S.equityOwnership))
    S.equityOwnership = {};
  const r = S.equityOwnership;
  for (const k of ['grants', 'eotSales'])
    if (!Array.isArray(r[k])) r[k] = [];
  r.grants = r.grants.filter(g => g && typeof g === 'object' && g.id && g.employer);
  r.eotSales = r.eotSales.filter(e => e && typeof e === 'object' && e.id);
  for (const k of ['sharePlan', 'social', 'trustee', 'cooperative'])
    if (r[k] && (typeof r[k] !== 'object' || Array.isArray(r[k]))) r[k] = null;
  if (!Number.isFinite(r.seq)) r.seq = r.grants.length + r.eotSales.length;
  if (!Number.isFinite(r.valueLocal)) r.valueLocal = 0;
  if (!Number.isFinite(r.sharePlanCooldownUntilIdx)) r.sharePlanCooldownUntilIdx = 0;
  if (!Number.isFinite(r.coopCooldownUntilIdx)) r.coopCooldownUntilIdx = 0;
  return r;
}
const nextEqId = (S, kind) => { const r = equityRecordOf(S); r.seq += 1; return `${kind}_${r.seq}`; };
const entryMonthlyLocal = S =>
  Math.max(1, round(eraSalary(getCountry(S.country).annualSalaryTiers2026.entry / 12, S.country, S.year)));
const jobOf = S => (S.career?.employed && S.career?.job && typeof S.career.job === 'object') ? S.career.job : null;
const monthlyGrossOf = S => round(num(jobOf(S)?.monthlyGross));

/* What kind of employer this is, read off the job record the game
   already keeps. Tech and product work splits by a hash of the
   employer name into startup (private, options, illiquid) and
   listed (restricted stock units once the era has them, sellable).
   Finance pays in shares too. Everything else pays cash, and the
   card says so instead of inventing a grant. */
const TECH_TRACKS = ['software', 'product', 'fintech_product', 'edtech_curriculum', 'ecommerce_growth', 'semiconductor_vlsi', 'robotics_automation', 'ai', 'data'];
const FINANCE_TRACKS = ['finance', 'banking', 'investment', 'accounting', 'insurance', 'islamic_finance'];
const SHARE_TRACKS = ['pharma', 'biotech_genomics', 'engineering', 'telecom', 'bpo', 'consulting', 'marketing', 'media', 'automotive_ev', 'aerospace_sat', 'energy', 'oil_gas', 'emerging_renewables'];
export function employerKindOf(S) {
  const job = jobOf(S);
  if (!job) return null;
  const track = String(job.track || '').toLowerCase();
  const words = `${job.employer || ''} ${job.title || ''} ${track}`.toLowerCase();
  if (TECH_TRACKS.includes(track) || /software|startup|fintech|edtech|e-?commerce|biotech|semiconductor|artificial intelligence|\bai\b|data scien/.test(words))
    return hash01(`employer-kind|${job.employer}`) < 0.45 ? 'startup' : 'listed_tech';
  if (FINANCE_TRACKS.includes(track) || /bank|insurance|investment|asset management/.test(words)) return 'finance';
  if (SHARE_TRACKS.includes(track) || /pharma|telecom|consulting|engineering/.test(words)) return 'large_employer';
  return 'cash_only';
}

/* ---- 1. Employee equity: stock options and restricted stock units ---- */
export function vestedSharesAt(grant, atIdx) {
  const months = Math.max(0, atIdx - (Number(grant.grantIdx) || 0));
  if (months < grant.cliffMonths) return 0;
  return Math.min(grant.totalShares, Math.floor(grant.totalShares * Math.min(months, grant.vestMonths) / grant.vestMonths));
}
export function grantQuote(S) {
  const p = equityProfile(S.country);
  const job = jobOf(S);
  if ((Number(S.player?.age) || 0) < 18)
    return { ok: false, msg: 'Employee equity is for an adult in a job. Nothing was granted.' };
  if (!job)
    return { ok: false, msg: 'You have no employer, so there is no grant to take. A grant comes with a job at a firm that pays in shares.' };
  const kind = employerKindOf(S);
  if (kind === 'cash_only')
    return { ok: false, msg: `${job.employer} pays cash only (modelled): no stock options and no restricted stock units come with this job, whatever the year.` };
  const r = equityRecordOf(S);
  const now = equityMonthIdx(S);
  const last = r.grants.filter(g => g.employer === job.employer)
    .reduce((m, g) => Math.max(m, Number(g.grantIdx) || 0), 0);
  if (last && now - last < 12)
    return { ok: false, msg: `${job.employer} granted you equity inside the last 12 months (modelled refresh cycle). The next grant is not due yet; the one you hold keeps vesting.` };
  const annual = monthlyGrossOf(S) * 12;
  if (!(annual > 0))
    return { ok: false, msg: 'Your job record carries no wage, so no grant can be sized against it. Nothing was granted.' };
  /* Options at a startup, restricted stock units at a listed firm
     once the era has them, options before that. */
  let grantKind;
  if (kind === 'startup') grantKind = 'options';
  else if (S.year >= p.rsuFrom) grantKind = 'rsu';
  else grantKind = 'options';
  if (grantKind === 'options' && S.year < p.optionsFrom)
    return { ok: false, msg: `Broad stock options do not reach ordinary staff in ${countryNameInSentence(S.country)} in ${S.year}; the modelled start is ${p.optionsFrom}. This job pays cash until then.` };
  if (grantKind === 'rsu' && S.year < p.rsuFrom)
    return { ok: false, msg: `Restricted stock units do not reach ordinary staff in ${countryNameInSentence(S.country)} in ${S.year}; the modelled start is ${p.rsuFrom}.` };
  const shareOfSalary = grantKind === 'options'
    ? (kind === 'startup' ? 0.40 : 0.25)
    : (kind === 'listed_tech' ? 0.20 : 0.15);
  const grantValue = round(annual * shareOfSalary);
  const sharePrice = Math.max(1, round2(monthlyGrossOf(S) / 200));
  const totalShares = Math.max(1, Math.floor(grantValue / sharePrice));
  const liquid = kind !== 'startup';
  const sentence = grantKind === 'options'
    ? `${job.employer} offers you stock options over ${plural(totalShares, 'share', 'shares')} at a strike price of ${money(S, sharePrice)} a share (modelled grant, about ${Math.round(shareOfSalary * 100)}% of one year of your salary at today's price). Nothing vests for the first ${plural(p.cliffMonths, 'month', 'months')}, then the grant vests over ${plural(p.vestMonths, 'month', 'months')} in all. Exercising costs the strike price plus modelled ${Math.round(p.incomeTax * 100)}% tax on any gain over it, in cash, before you can sell. ${liquid ? 'The shares trade, so vested shares can be sold.' : 'The firm is private: you cannot sell until a modelled listing, takeover or buyback, and the price can fall to near zero before any of them.'} Leaving forfeits every unvested option.`
    : `${job.employer} offers you ${plural(totalShares, 'restricted stock unit', 'restricted stock units')} worth about ${money(S, totalShares * sharePrice)} at today's modelled price of ${money(S, sharePrice)} a share (about ${Math.round(shareOfSalary * 100)}% of one year of your salary). Nothing vests for the first ${plural(p.cliffMonths, 'month', 'months')}, then the grant vests over ${plural(p.vestMonths, 'month', 'months')} in all. Each vesting is taxed as pay at a modelled ${Math.round(p.incomeTax * 100)}% here, charged in cash the month it lands. The shares trade, so vested shares can be sold; the price can still fall. Leaving forfeits every unvested unit.`;
  return { ok: true, kind: grantKind, employerKind: kind, employer: job.employer, track: job.track || null,
    totalShares, sharePrice, grantValue: totalShares * sharePrice, shareOfSalary,
    vestMonths: p.vestMonths, cliffMonths: p.cliffMonths, liquid, incomeTax: p.incomeTax, sentence };
}
export function acceptGrant(S) {
  const q = grantQuote(S);
  if (!q.ok) return q;
  const r = equityRecordOf(S);
  const grant = {
    id: nextEqId(S, 'grant'), kind: q.kind, employer: q.employer, employerKind: q.employerKind,
    track: q.track, country: S.country, grantIdx: equityMonthIdx(S),
    totalShares: q.totalShares, strikePrice: q.sharePrice, currentPrice: q.sharePrice,
    vestMonths: q.vestMonths, cliffMonths: q.cliffMonths,
    vestedShares: 0, exercisedShares: 0, holdingsShares: 0, soldShares: 0,
    forfeitedShares: 0, expiredShares: 0, basisLocal: 0, taxPaidLocal: 0,
    liquid: q.liquid, liquidityKind: q.liquid ? 'listed' : null, liquidityUntilIdx: 0,
    status: 'vesting', leftIdx: 0, exerciseByIdx: 0, cliffNotice: false, fullNotice: false,
  };
  r.grants.push(grant);
  const msg = `${q.sentence} You took the grant. It is paper, not money: nothing is yours until it vests, and the price on the day you can sell is the only price that counts.`;
  recordJournal(S, msg, 'life');
  refreshEquityValue(S);
  return { ok: true, msg, grant };
}
const grantOf = (S, id) => equityRecordOf(S).grants.find(g => g.id === id) || null;
export function concentrationWarning(S) {
  const r = equityRecordOf(S);
  const equityValue = r.grants.reduce((n, g) =>
    n + (num(g.holdingsShares) + Math.max(0, num(g.vestedShares) - num(g.exercisedShares))) * num(g.currentPrice), 0);
  const liquid = num(S.money?.cash) + num(S.money?.savings);
  if (equityValue <= 0 || equityValue / (liquid + equityValue) <= 0.25) return null;
  const pct = Math.round(equityValue / (liquid + equityValue) * 100);
  return `About ${pct}% of your liquid wealth sits in your employer's shares (modelled). If the firm fails, the job and the savings go together; selling some vested shares when you can is the plain defence.`;
}
export function exerciseQuote(S, grantId, shares = null) {
  const g = grantOf(S, grantId);
  if (!g) return { ok: false, msg: 'No such grant stands on your record.' };
  if (g.kind !== 'options')
    return { ok: false, msg: 'Restricted stock units need no exercise: vested units are already shares, taxed when they landed.' };
  if (g.status === 'failed')
    return { ok: false, msg: `${g.employer} has folded and its options are worth nothing. There is nothing to exercise.` };
  const available = Math.max(0, num(g.vestedShares) - num(g.exercisedShares));
  const n = shares == null ? available : Math.min(available, Math.max(0, Math.floor(Number(shares) || 0)));
  if (!(n > 0))
    return { ok: false, msg: `No vested option from ${g.employer} is waiting to be exercised. Unvested options cannot be exercised, and leaving would forfeit them.` };
  if (g.exerciseByIdx && equityMonthIdx(S) > g.exerciseByIdx)
    return { ok: false, msg: `The exercise window on your ${g.employer} options has closed. Unexercised vested options expire; that is the modelled rule you were told at the grant.` };
  if (g.currentPrice <= g.strikePrice)
    return { ok: false, msg: `Your ${g.employer} options are underwater: the modelled share price is ${money(S, g.currentPrice)} against a strike price of ${money(S, g.strikePrice)}. Exercising now would pay more than the shares are worth, so nothing was charged.` };
  const p = equityProfile(g.country || S.country);
  const strikeCost = round(n * g.strikePrice);
  const spread = round(n * (g.currentPrice - g.strikePrice));
  const tax = round(spread * p.incomeTax);
  const total = strikeCost + tax;
  const sentence = `Exercising ${plural(n, 'option', 'options')} at ${g.employer} costs ${money(S, strikeCost)} of strike price plus ${money(S, tax)} of modelled ${Math.round(p.incomeTax * 100)}% tax on the ${money(S, spread)} gain over the strike: ${money(S, total)} in cash, exactly. ${g.liquid ? 'The shares can then be sold.' : 'The shares still cannot be sold until a modelled listing, takeover or buyback, so this cash is locked in a private firm.'}`;
  return { ok: true, shares: n, strikeCost, spread, tax, total, sentence };
}
export function exerciseOptions(S, grantId, shares = null) {
  const q = exerciseQuote(S, grantId, shares);
  if (!q.ok) return q;
  if (num(S.money?.cash) < q.total)
    return { ok: false, msg: `Exercising costs ${money(S, q.total)} in cash and you hold ${money(S, Math.floor(num(S.money?.cash)))}. Nothing was charged.` };
  const g = grantOf(S, grantId);
  walletMove(S, -q.total, `Exercised ${g.employer} stock options (strike price and tax)`, 'money');
  g.exercisedShares += q.shares;
  g.holdingsShares += q.shares;
  g.basisLocal = round(g.basisLocal + q.strikeCost + q.spread);
  g.taxPaidLocal = round(g.taxPaidLocal + q.tax);
  const msg = `${q.sentence} You paid ${money(S, q.total)} and now hold ${plural(g.holdingsShares, 'share', 'shares')} in ${g.employer}.`;
  recordJournal(S, msg, 'money');
  refreshEquityValue(S);
  return { ok: true, msg, paid: q.total, tax: q.tax, shares: q.shares };
}
export function sellSharesQuote(S, grantId, shares = null) {
  const g = grantOf(S, grantId);
  if (!g) return { ok: false, msg: 'No such grant stands on your record.' };
  if (!(num(g.holdingsShares) > 0))
    return { ok: false, msg: `You hold no vested shares in ${g.employer} to sell. Unvested equity is not yours to sell.` };
  if (!g.liquid)
    return { ok: false, msg: `Your ${plural(g.holdingsShares, 'share', 'shares')} in ${g.employer} cannot be sold: the firm is private and no modelled listing, takeover or buyback has happened. Paper wealth is not money until someone will buy it.` };
  if (g.liquidityUntilIdx && equityMonthIdx(S) > g.liquidityUntilIdx)
    return { ok: false, msg: `The buyback window at ${g.employer} has closed, so your shares are locked in a private firm again until the next modelled listing, takeover or buyback.` };
  const n = shares == null ? g.holdingsShares
    : Math.min(g.holdingsShares, Math.max(0, Math.floor(Number(shares) || 0)));
  if (!(n > 0)) return { ok: false, msg: 'Choose at least 1 share to sell.' };
  const gross = round(n * g.currentPrice);
  const basisRemoved = n === g.holdingsShares ? round(g.basisLocal)
    : round(g.basisLocal * n / g.holdingsShares);
  const gain = gross - basisRemoved;
  const cgt = capitalGainsQuote(S, { country: S.country, gainLocal: gain });
  const net = gross - cgt.taxLocal;
  const sentence = `Selling ${plural(n, 'share', 'shares')} in ${g.employer} at the modelled price of ${money(S, g.currentPrice)} a share brings ${money(S, gross)}. ${cgt.words} You receive ${money(S, net)}, exactly.`;
  return { ok: true, shares: n, gross, basisRemoved, gain, tax: cgt.taxLocal, net, sentence };
}
export function sellShares(S, grantId, shares = null) {
  const q = sellSharesQuote(S, grantId, shares);
  if (!q.ok) return q;
  const g = grantOf(S, grantId);
  settleCapitalGain(S, { country: S.country, gainLocal: q.gain });
  walletMove(S, q.net, `Sold ${g.employer} shares, after capital gains tax`, 'money');
  g.holdingsShares -= q.shares;
  g.soldShares += q.shares;
  g.basisLocal = Math.max(0, round(g.basisLocal - q.basisRemoved));
  g.taxPaidLocal = round(g.taxPaidLocal + q.tax);
  if (g.holdingsShares === 0) g.basisLocal = 0;
  const msg = `${q.sentence} The money is in your account.`;
  recordJournal(S, msg, 'money');
  refreshEquityValue(S);
  return { ok: true, msg, gross: q.gross, tax: q.tax, net: q.net, shares: q.shares };
}
/* Leaving an employer, however it happens: unvested equity is
   forfeited in plain words, vested options get a modelled
   three-month exercise window, vested shares stay yours. */
export function settleLeavingEmployer(S, employer) {
  const r = equityRecordOf(S);
  const now = equityMonthIdx(S);
  const lines = [];
  for (const g of r.grants.filter(x => x.employer === employer && !x.leftIdx && x.status !== 'failed')) {
    g.leftIdx = now;
    const unvested = Math.max(0, g.totalShares - num(g.vestedShares) - num(g.forfeitedShares));
    if (unvested > 0) {
      g.forfeitedShares += unvested;
      lines.push(`Leaving ${employer} forfeits ${plural(unvested, 'unvested share', 'unvested shares')} of your ${g.kind === 'options' ? 'stock options' : 'restricted stock units'}: they were never yours, and no money changes hands for them.`);
    }
    const exercisable = g.kind === 'options' ? Math.max(0, num(g.vestedShares) - num(g.exercisedShares)) : 0;
    if (exercisable > 0) {
      g.exerciseByIdx = now + 3;
      lines.push(`Your ${plural(exercisable, 'vested option', 'vested options')} at ${employer} can still be exercised for 3 months, at the strike price plus tax in cash; after that they expire worthless (modelled window).`);
    }
    if (g.holdingsShares > 0)
      lines.push(`The ${plural(g.holdingsShares, 'vested share', 'vested shares')} you already hold in ${employer} stay yours${g.liquid ? ' and can be sold' : ', locked in a private firm until a modelled listing, takeover or buyback'}.`);
    if (g.status === 'vesting') g.status = 'left';
  }
  if (r.sharePlan && r.sharePlan.employer === employer && !r.sharePlan.frozen) {
    r.sharePlan.frozen = true;
    lines.push(`Your ${equityProfile(S.country).planName} at ${employer} stops taking contributions now that you have left. The balance stays locked on its own terms; withdrawing early still forfeits the employer's match (modelled).`);
  }
  for (const line of lines) recordJournal(S, line, 'life');
  refreshEquityValue(S);
  return lines;
}

/* ---- 2. Employee share plan ---- */
export function sharePlanQuote(S, monthly = null) {
  const p = equityProfile(S.country);
  const job = jobOf(S);
  if (!job)
    return { ok: false, msg: 'You have no employer, so there is no employee share plan to join.' };
  if (S.year < p.planFrom)
    return { ok: false, msg: `No ${p.planName} is modelled in ${countryNameInSentence(S.country)} in ${S.year}; it starts in ${p.planFrom}.` };
  const r = equityRecordOf(S);
  if (r.sharePlan && !r.sharePlan.closed)
    return { ok: false, msg: `You already pay into the ${p.planName} at ${r.sharePlan.employer}. One plan at a time; withdraw from it before joining another.` };
  if (equityMonthIdx(S) < r.sharePlanCooldownUntilIdx)
    return { ok: false, msg: 'You left a share plan inside the last 12 months. Joining again waits out the modelled year, so the employer match cannot be farmed by joining and leaving.' };
  const gross = monthlyGrossOf(S);
  const cap = Math.floor(gross * p.capPct);
  if (!(cap > 0))
    return { ok: false, msg: 'Your job record carries no wage, so no contribution cap can be set. Nothing was joined.' };
  const amount = monthly == null ? Math.max(1, Math.floor(cap / 2))
    : Math.min(cap, Math.max(0, Math.floor(Number(monthly) || 0)));
  if (!(amount > 0)) return { ok: false, msg: 'Choose a monthly contribution above nothing.' };
  const match = round(amount * p.matchRate);
  const sentence = `The ${p.planName} at ${job.employer} takes ${money(S, amount)} a month from your pay (modelled cap ${money(S, cap)}, ${Math.round(p.capPct * 100)}% of gross pay) and the employer adds ${money(S, match)} a month beside it. The employer's money stays locked for ${plural(p.lockYears, 'year', 'years')}: withdraw before then and the match is forfeited, and gains are taxed at a modelled ${Math.round(p.incomeTax * 100)}% on the way out. The balance rides the share price and can fall below what you paid in.`;
  return { ok: true, monthly: amount, cap, match, matchRate: p.matchRate, lockYears: p.lockYears, sentence };
}
export function joinSharePlan(S, monthly = null) {
  const q = sharePlanQuote(S, monthly);
  if (!q.ok) return q;
  const r = equityRecordOf(S);
  r.sharePlan = {
    employer: jobOf(S).employer, monthly: q.monthly, matchRate: q.matchRate,
    balance: 0, contributed: 0, matched: 0, gains: 0,
    joinedIdx: equityMonthIdx(S), lockUntilIdx: equityMonthIdx(S) + q.lockYears * 12,
    lastContributionIdx: 0, frozen: false, closed: false,
  };
  const msg = `${q.sentence} You joined. The first contribution leaves with next month's pay.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg, monthly: q.monthly, match: q.match };
}
export function sharePlanWithdrawQuote(S) {
  const r = equityRecordOf(S);
  const plan = r.sharePlan;
  if (!plan || plan.closed)
    return { ok: false, msg: 'You pay into no employee share plan, so there is nothing to withdraw.' };
  const p = equityProfile(S.country);
  const locked = equityMonthIdx(S) < plan.lockUntilIdx;
  const forfeited = locked ? Math.min(round(plan.balance), round(plan.matched)) : 0;
  const gross = Math.max(0, round(plan.balance) - forfeited);
  const taxable = Math.max(0, round(plan.gains) + (locked ? 0 : round(plan.matched)));
  const tax = Math.min(gross, round(taxable * p.incomeTax));
  const net = gross - tax;
  const sentence = locked
    ? `Withdrawing from the share plan now, inside its ${plural(p.lockYears, 'year', 'years')} lock, forfeits the employer's ${money(S, forfeited)} of match. The balance of ${money(S, round(plan.balance))} pays ${money(S, gross)} before ${money(S, tax)} of modelled ${Math.round(p.incomeTax * 100)}% tax on the gains, so you receive ${money(S, net)}, exactly.`
    : `Withdrawing from the share plan after its lock pays the whole balance of ${money(S, round(plan.balance))} before ${money(S, tax)} of modelled ${Math.round(p.incomeTax * 100)}% tax on the match and gains, so you receive ${money(S, net)}, exactly.`;
  return { ok: true, balance: round(plan.balance), forfeited, gross, taxable, tax, net, locked, sentence };
}
export function withdrawSharePlan(S) {
  const q = sharePlanWithdrawQuote(S);
  if (!q.ok) return q;
  const r = equityRecordOf(S);
  if (q.net > 0) walletMove(S, q.net, 'Employee share plan withdrawal, after tax', 'money');
  r.sharePlan = null;
  r.sharePlanCooldownUntilIdx = equityMonthIdx(S) + 12;
  const msg = `${q.sentence} The plan is closed, and joining another waits 12 months (modelled, so the match cannot be farmed).`;
  recordJournal(S, msg, 'money');
  refreshEquityValue(S);
  return { ok: true, msg, net: q.net, tax: q.tax, forfeited: q.forfeited };
}

/* ---- 3. Employee ownership: sell your business to its employees ---- */
export function eotQuote(S, bizId = null, { stayManager = false } = {}) {
  const p = equityProfile(S.country);
  if ((Number(S.player?.age) || 0) < 18)
    return { ok: false, msg: 'Selling a business to its employees is for an adult owner. Nothing was sold.' };
  if (S.year < p.eotFrom)
    return { ok: false, msg: `No ${p.eotName} route is modelled in ${countryNameInSentence(S.country)} in ${S.year}; it starts in ${p.eotFrom}. A trade sale or a manager buyout is the road before then.` };
  const businesses = (S.career?.businesses || []).filter(b => b && !b.dead);
  const biz = bizId ? businesses.find(b => b.id === bizId) : businesses[0];
  if (!biz)
    return { ok: false, msg: 'You own no business to sell to its employees.' };
  const price = Math.max(0, round(businessValuation(biz, S)));
  if (!(price > 0))
    return { ok: false, msg: `No value is recorded for ${biz.name}, so no employee-trust price can be set. Nothing was sold.` };
  const upfront = round(price * 0.20);
  const deferred = price - upfront;
  const months = 60;
  const instalment = Math.floor(deferred / months);
  const lastInstalment = deferred - instalment * (months - 1);
  const basis = Math.max(0, round(num(biz.capitalInvested)));
  const gain = price - basis;
  const cgt = capitalGainsQuote(S, { country: S.country, gainLocal: gain });
  const relief = round(cgt.taxLocal * p.eotRelief);
  const tax = cgt.taxLocal - relief;
  const netUpfront = upfront - tax;
  const managerMonthly = stayManager ? Math.max(1, round(price * 0.004)) : 0;
  const sentence = `Selling ${biz.name} to its employees through the ${p.eotName} prices it at ${money(S, price)} (modelled valuation, the same figure a trade buyer reads). You receive ${money(S, upfront)} upfront and the other ${money(S, deferred)} in ${plural(months, 'monthly instalment', 'monthly instalments')} of ${money(S, instalment)}, the last one ${money(S, lastInstalment)}, which sum to the price exactly. ${cgt.words}${relief > 0 ? ` The modelled employee-ownership relief wipes out ${money(S, relief)} of that tax, leaving ${money(S, tax)} to pay from the upfront money, so ${money(S, netUpfront)} lands in your account.` : ` No employee-ownership tax relief is modelled here, so ${money(S, tax)} of tax comes off the upfront money and ${money(S, netUpfront)} lands in your account.`} The instalments are only as good as the business: if it fails, the rest can default and never arrive.${stayManager ? ` You stay on as manager at a modelled ${money(S, managerMonthly)} a month before tax while the instalments run; the business is no longer yours to sell or close.` : ' You walk away; the business is the employees\' from completion.'}`;
  return { ok: true, bizId: biz.id, bizName: biz.name, price, upfront, deferred, months,
    instalment, lastInstalment, basis, gain, cgtTax: cgt.taxLocal, relief, tax, netUpfront,
    stayManager: !!stayManager, managerMonthly, sentence };
}
export function sellToEmployeeTrust(S, bizId = null, opts = {}) {
  const q = eotQuote(S, bizId, opts);
  if (!q.ok) return q;
  const r = equityRecordOf(S);
  const biz = (S.career.businesses || []).find(b => b.id === q.bizId);
  const lossMaking = (Number(biz?.lastPL?.net) || 0) < 0;
  S.career.businesses = S.career.businesses.filter(b => b.id !== q.bizId);
  S.career.business = S.career.businesses[0] || null;
  settleCapitalGain(S, { country: S.country, gainLocal: q.gain });
  if (q.netUpfront !== 0)
    walletMove(S, q.netUpfront, `Sold ${q.bizName} to its employees, upfront money after tax`, 'money');
  const sale = {
    id: nextEqId(S, 'eot'), bizId: q.bizId, bizName: q.bizName, country: S.country,
    price: q.price, upfront: q.upfront, deferred: q.deferred, months: q.months,
    instalment: q.instalment, lastInstalment: q.lastInstalment,
    paidCount: 0, paidTotal: q.upfront, remaining: q.deferred,
    tax: q.tax, relief: q.relief, stayManager: q.stayManager, managerMonthly: q.managerMonthly,
    managerPaidTotal: 0, status: 'paying', missed: 0, defaulted: false, recovered: 0,
    riskRate: lossMaking ? 0.008 : 0.003, soldIdx: equityMonthIdx(S), lastPaidIdx: equityMonthIdx(S),
  };
  r.eotSales.push(sale);
  const msg = `${q.sentence} The sale completed: ${q.bizName} belongs to its employees now, and ${money(S, q.deferred)} is still owed to you over ${plural(q.months, 'month', 'months')}.`;
  recordJournal(S, msg, 'money');
  refreshEquityValue(S);
  return { ok: true, msg, sale, netUpfront: q.netUpfront, price: q.price };
}
/* The default the quote promised: the trust cannot pay, a modelled
   recovery lands once, and the rest is gone in plain words. */
export function settleEotDefault(S, saleId) {
  const r = equityRecordOf(S);
  const sale = r.eotSales.find(e => e.id === saleId);
  if (!sale || sale.status !== 'paying')
    return { ok: false, msg: 'No employee-trust instalments are still being paid on that sale.' };
  const recovered = round(sale.remaining * 0.30);
  const lost = sale.remaining - recovered;
  if (recovered > 0)
    walletMove(S, recovered, `Employee-trust default recovery, ${sale.bizName}`, 'money');
  sale.recovered = recovered;
  sale.paidTotal = round(sale.paidTotal + recovered);
  sale.remaining = 0;
  sale.status = 'defaulted';
  sale.defaulted = true;
  const msg = `The employee trust at ${sale.bizName} cannot keep paying: the business has failed under its new owners. A modelled recovery of ${money(S, recovered)} lands once, and the other ${money(S, lost)} still owed to you will never arrive. Deferred money was always only as good as the business behind it.`;
  recordJournal(S, msg, 'money');
  refreshEquityValue(S);
  return { ok: true, msg, recovered, lost };
}

/* ---- 4. Social enterprise, charity trustee, cooperative ---- */
export function socialEnterpriseQuote(S) {
  const p = equityProfile(S.country);
  if ((Number(S.player?.age) || 0) < 18)
    return { ok: false, msg: 'Founding a social enterprise is for an adult. Nothing was founded.' };
  if (S.year < p.cicFrom)
    return { ok: false, msg: `No ${p.cicName} form is modelled in ${countryNameInSentence(S.country)} in ${S.year}; it starts in ${p.cicFrom}.` };
  const r = equityRecordOf(S);
  if (r.social)
    return { ok: false, msg: `You already run ${r.social.name}, your ${p.cicName}. One at a time; its assets stay locked to its purpose.` };
  const cost = Math.max(1, round(entryMonthlyLocal(S) * 1.5));
  const sentence = `Founding a ${p.cicName} costs ${money(S, cost)} in modelled fees and first costs, exactly. Its assets are locked: what the enterprise owns belongs to its community purpose for good, and you can never sell it, strip it or take its reserves back. Surplus is mostly reinvested; a capped modelled payout may reach you in a good year, taxed as income, and running it takes about 8 hours a month of your time, unpaid.`;
  return { ok: true, cost, formName: p.cicName, sentence };
}
export function foundSocialEnterprise(S, name = null) {
  const q = socialEnterpriseQuote(S);
  if (!q.ok) return q;
  if (num(S.money?.cash) < q.cost)
    return { ok: false, msg: `Founding costs ${money(S, q.cost)} in cash and you hold ${money(S, Math.floor(num(S.money?.cash)))}. Nothing was founded.` };
  const r = equityRecordOf(S);
  walletMove(S, -q.cost, `Founded a ${q.formName}`, 'money');
  r.social = {
    name: String(name || 'Community Works').slice(0, 60), formName: q.formName,
    foundedIdx: equityMonthIdx(S), foundingCost: q.cost, reserves: 0,
    totalPayoutLocal: 0, lastYearIdx: equityMonthIdx(S),
  };
  const msg = `${q.sentence} You founded ${r.social.name}. The asset lock is real from today: this one can never be sold for your gain.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg, cost: q.cost };
}
export function trusteeQuote(S) {
  const r = equityRecordOf(S);
  if ((Number(S.player?.age) || 0) < 18)
    return { ok: false, msg: 'A charity trustee must be an adult. Nothing was joined.' };
  if (r.trustee)
    return { ok: false, msg: `You are already a trustee of ${r.trustee.charityName}. Resign from that board before joining another.` };
  if (r.social)
    return { ok: false, msg: `The charity board refused you: you run ${r.social.name}, a social enterprise that could seek this charity's money, and that conflict of interest bars the seat (modelled). A trustee must be able to say no to their own interests.` };
  const sentence = `A charity trustee seat is unpaid, always: about 6 hours a month of meetings and papers, no salary, no fee, and expenses only. You hold the charity's money for its purpose, not yours; a serious breach of that duty can leave you personally liable for the loss (modelled), and the board can remove you. Standing well on a board may lift your name a little, bounded and slow.`;
  return { ok: true, hoursMonthly: 6, sentence };
}
export function becomeTrustee(S, charityName = null) {
  const q = trusteeQuote(S);
  if (!q.ok) return q;
  const r = equityRecordOf(S);
  r.trustee = {
    charityName: String(charityName || 'the Community Trust').slice(0, 60),
    sinceIdx: equityMonthIdx(S), hoursMonthly: q.hoursMonthly, lastYearIdx: equityMonthIdx(S),
  };
  const msg = `${q.sentence} You joined the board of ${r.trustee.charityName} as a trustee.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function resignTrustee(S) {
  const r = equityRecordOf(S);
  if (!r.trustee) return { ok: false, msg: 'You sit on no charity board, so there is nothing to resign from.' };
  const name = r.trustee.charityName;
  r.trustee = null;
  const msg = `You resigned as a trustee of ${name}. The seat was unpaid to the end; nothing is owed either way.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
/* The breach the quote promised: personal liability only where the
   duty was broken, named exact, and the seat is gone. */
export function settleTrusteeBreach(S) {
  const r = equityRecordOf(S);
  if (!r.trustee) return { ok: false, msg: 'You sit on no charity board, so no trustee breach stands.' };
  const liability = Math.max(1, round(entryMonthlyLocal(S) * 2));
  const name = r.trustee.charityName;
  walletMove(S, -liability, `Trustee breach liability, ${name}`, 'money');
  r.trustee = null;
  adjustReputation(S, -5);
  const msg = `You approved charity spending at ${name} without the checks a trustee owes, and money was lost. The loss is yours personally: ${money(S, liability)} of modelled liability, and the board removed you. An honest trustee who keeps the duty owes nothing; the liability follows the breach, not the seat.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, liability };
}
export function cooperativeQuote(S) {
  const p = equityProfile(S.country);
  if ((Number(S.player?.age) || 0) < 18)
    return { ok: false, msg: 'A cooperative membership share is for an adult. Nothing was joined.' };
  if (S.year < p.coopFrom)
    return { ok: false, msg: `No cooperative membership is modelled in ${countryNameInSentence(S.country)} in ${S.year}; it starts in ${p.coopFrom}.` };
  const r = equityRecordOf(S);
  if (r.cooperative)
    return { ok: false, msg: `You already hold a membership share in ${r.cooperative.name}. One member, one vote, one share in this model.` };
  if (equityMonthIdx(S) < r.coopCooldownUntilIdx)
    return { ok: false, msg: 'You left a cooperative inside the last 12 months. Joining again waits out the modelled year.' };
  const share = Math.max(1, round(entryMonthlyLocal(S) * 0.5));
  const sentence = `A cooperative membership share costs ${money(S, share)}, exactly, and buys one vote, the same vote every member holds however much they put in. The yearly dividend is capped at a modelled ${Math.round(p.coopCap * 100)}% of the share and may be nothing in a lean year, taxed as income when it lands. The share comes back at par, ${money(S, share)}, after a 12-month lock: it never grows into a fortune.`;
  return { ok: true, share, capRate: p.coopCap, sentence };
}
export function joinCooperative(S, name = null) {
  const q = cooperativeQuote(S);
  if (!q.ok) return q;
  if (num(S.money?.cash) < q.share)
    return { ok: false, msg: `The membership share costs ${money(S, q.share)} in cash and you hold ${money(S, Math.floor(num(S.money?.cash)))}. Nothing was joined.` };
  const r = equityRecordOf(S);
  walletMove(S, -q.share, 'Cooperative membership share', 'money');
  r.cooperative = {
    name: String(name || 'the Community Cooperative').slice(0, 60),
    share: q.share, capRate: q.capRate, joinedIdx: equityMonthIdx(S),
    dividendsPaidLocal: 0, lastDividendYear: S.year,
  };
  const msg = `${q.sentence} You joined ${r.cooperative.name} as a member-owner.`;
  recordJournal(S, msg, 'life');
  refreshEquityValue(S);
  return { ok: true, msg, share: q.share };
}
export function leaveCooperative(S) {
  const r = equityRecordOf(S);
  const coop = r.cooperative;
  if (!coop) return { ok: false, msg: 'You hold no cooperative membership share to hand back.' };
  if (equityMonthIdx(S) - coop.joinedIdx < 12)
    return { ok: false, msg: `Your cooperative share is locked for its first 12 months (modelled). It comes back at par, ${money(S, coop.share)}, after that; nothing was paid.` };
  walletMove(S, coop.share, 'Cooperative membership share returned at par', 'money');
  const name = coop.name;
  r.cooperative = null;
  r.coopCooldownUntilIdx = equityMonthIdx(S) + 12;
  const msg = `You left ${name} and your membership share came back at par: ${money(S, coop.share)}, exactly what you put in. A cooperative share is a vote and a capped dividend, never a speculation.`;
  recordJournal(S, msg, 'money');
  refreshEquityValue(S);
  return { ok: true, msg, returned: coop.share };
}

/* The stored value the estate and net worth read: vested shares
   held (private ones at a modelled half for illiquidity), the
   share-plan balance, employee-trust money still owed and the
   cooperative share at par. Unvested equity and unexercised
   options count for nothing here: they are not yet yours. */
export function refreshEquityValue(S) {
  const r = equityRecordOf(S);
  let value = 0;
  for (const g of r.grants)
    value += num(g.holdingsShares) * num(g.currentPrice) * (g.liquid ? 1 : 0.5);
  if (r.sharePlan && !r.sharePlan.closed) value += Math.max(0, num(r.sharePlan.balance));
  for (const e of r.eotSales) if (e.status === 'paying') value += num(e.remaining);
  if (r.cooperative) value += num(r.cooperative.share);
  r.valueLocal = round(value);
  return r.valueLocal;
}

/* ---- Monthly tick: vesting, price path, liquidity, plan, trust ---- */
export function tickEquityOwnership(S) {
  if ((Number(S.player?.age) || 0) < 18) return;
  const r = equityRecordOf(S);
  const now = equityMonthIdx(S);
  const job = jobOf(S);
  /* Leaving is read off the job record, however it happened. */
  const employers = new Set([
    ...r.grants.filter(g => !g.leftIdx && g.status !== 'failed').map(g => g.employer),
    ...(r.sharePlan && !r.sharePlan.frozen && !r.sharePlan.closed ? [r.sharePlan.employer] : []),
  ]);
  for (const employer of employers)
    if (!job || job.employer !== employer) settleLeavingEmployer(S, employer);

  for (const g of r.grants) {
    if (g.status === 'failed') continue;
    const p = equityProfile(g.country || S.country);
    /* Price path: a hash walk that can fall hard. A private startup
       can also fold under the grant. */
    if (g.employerKind === 'startup' && !g.liquid
        && hash01(`${S.seed}|equity-fail|${g.id}|${now}`) < 0.004) {
      g.currentPrice = round2(Math.max(0.01, g.strikePrice * 0.02));
      const unvested = Math.max(0, g.totalShares - num(g.vestedShares) - num(g.forfeitedShares));
      g.forfeitedShares += unvested;
      g.status = 'failed';
      recordJournal(S, `${g.employer} has folded. Its shares are worth near nothing${unvested > 0 ? `, ${plural(unvested, 'unvested share', 'unvested shares')} of your grant died with it,` : ''} and any shares you already hold are paper in a dead firm (modelled). Equity in one small firm was always this risk.`, 'money');
      continue;
    }
    const vol = g.employerKind === 'startup' ? 0.11 : 0.06;
    const drift = (hash01(`${S.seed}|equity-price|${g.id}|${now}`) - 0.52) * vol;
    g.currentPrice = round2(Math.max(0.01, g.currentPrice * (1 + drift)));
    /* Liquidity: only an event makes private shares sellable. */
    if (!g.liquid && now - g.grantIdx >= 24
        && hash01(`${S.seed}|equity-liquidity|${g.id}|${now}`) < 0.006) {
      const pick = hash01(`${S.seed}|equity-liquidity-kind|${g.id}|${now}`);
      g.liquidityKind = pick < 0.4 ? 'ipo' : pick < 0.8 ? 'acquisition' : 'buyback';
      g.liquid = true;
      g.liquidityUntilIdx = g.liquidityKind === 'buyback' ? now + 6 : 0;
      const jump = 0.5 + hash01(`${S.seed}|equity-liquidity-price|${g.id}|${now}`) * 2.5;
      g.currentPrice = round2(Math.max(0.01, g.strikePrice * jump));
      const kindWords = g.liquidityKind === 'ipo' ? 'has listed on a stock market'
        : g.liquidityKind === 'acquisition' ? 'has been taken over'
        : 'is buying back employee shares for 6 months';
      recordJournal(S, `${g.employer} ${kindWords} (modelled event). Your shares are priced at ${money(S, g.currentPrice)} a share against a strike price of ${money(S, g.strikePrice)}, and vested shares can be sold${g.liquidityKind === 'buyback' ? ' inside the buyback window' : ''} on the Finance screen.`, 'money');
    }
    if (g.liquidityUntilIdx && now > g.liquidityUntilIdx && g.liquidityKind === 'buyback') {
      g.liquid = false;
      g.liquidityKind = null;
      g.liquidityUntilIdx = 0;
      recordJournal(S, `The buyback window at ${g.employer} has closed. Your remaining shares are locked in a private firm again until the next modelled listing, takeover or buyback.`, 'money');
    }
    /* Vesting. */
    if (!g.leftIdx) {
      const vested = vestedSharesAt(g, now);
      const delta = vested - num(g.vestedShares);
      if (delta > 0) {
        g.vestedShares = vested;
        if (g.kind === 'rsu') {
          const value = round(delta * g.currentPrice);
          const tax = round(value * p.incomeTax);
          if (tax > 0) walletMove(S, -tax, `Tax on vested ${g.employer} restricted stock units`, 'money');
          g.holdingsShares += delta;
          g.basisLocal = round(g.basisLocal + value);
          g.taxPaidLocal = round(g.taxPaidLocal + tax);
          if (!g.cliffNotice || vested >= g.totalShares)
            recordJournal(S, `${plural(delta, 'restricted stock unit', 'restricted stock units')} at ${g.employer} vested, worth ${money(S, value)} at the modelled price. Tax of ${money(S, tax)} was charged in cash as pay, and you now hold ${plural(g.holdingsShares, 'share', 'shares')} that can be sold.`, 'money');
        } else if (!g.cliffNotice || vested >= g.totalShares) {
          recordJournal(S, `${plural(delta, 'stock option', 'stock options')} at ${g.employer} vested; ${g.vestedShares} of ${g.totalShares} are vested in all. Exercising costs the strike price plus tax in cash, and ${g.liquid ? 'the shares can then be sold' : 'the shares still cannot be sold until a modelled listing, takeover or buyback'}.`, 'life');
        }
        if (now - g.grantIdx >= g.cliffMonths) g.cliffNotice = true;
        if (vested >= g.totalShares && !g.fullNotice) {
          g.fullNotice = true;
          g.status = 'fully_vested';
        }
      }
    }
    /* Expiry: the leaving window, then ten years from the grant. */
    const expiryIdx = g.exerciseByIdx || g.grantIdx + 120;
    if (g.kind === 'options' && now > expiryIdx) {
      const expiring = Math.max(0, num(g.vestedShares) - num(g.exercisedShares));
      if (expiring > 0) {
        g.expiredShares += expiring;
        g.vestedShares -= expiring;
        recordJournal(S, `${plural(expiring, 'vested option', 'vested options')} at ${g.employer} expired unexercised and are worth nothing. An option you never pay to exercise was only ever a right, not a share.`, 'money');
      }
      g.exerciseByIdx = 0;
    }
  }

  /* Share plan: contribution and match land together, the balance
     rides a modelled price path, conservation kept in the record:
     balance is contributed plus matched plus gains, always. */
  const plan = r.sharePlan;
  if (plan && !plan.closed && !plan.frozen && job && job.employer === plan.employer
      && plan.lastContributionIdx !== now) {
    plan.lastContributionIdx = now;
    const gain = round(plan.balance * (hash01(`${S.seed}|shareplan|${plan.employer}|${now}`) - 0.52) * 0.04);
    plan.balance = Math.max(0, round(plan.balance + gain));
    plan.gains = round(plan.gains + gain);
    const match = round(plan.monthly * plan.matchRate);
    walletMove(S, -plan.monthly, 'Employee share plan contribution', 'money');
    plan.balance = round(plan.balance + plan.monthly + match);
    plan.contributed = round(plan.contributed + plan.monthly);
    plan.matched = round(plan.matched + match);
    if (S.month === 12)
      recordJournal(S, `Your employee share plan at ${plan.employer} stands at ${money(S, plan.balance)}: ${money(S, plan.contributed)} paid in by you, ${money(S, plan.matched)} added by the employer and ${money(S, plan.gains)} of modelled gains or losses. The employer's money stays locked until its term ends.`, 'money');
  }

  /* Employee-trust instalments and the manager salary, exact. */
  for (const sale of r.eotSales) {
    if (sale.status !== 'paying' || sale.lastPaidIdx === now) continue;
    if (hash01(`${S.seed}|eot-default|${sale.id}|${now}`) < sale.riskRate) {
      settleEotDefault(S, sale.id);
      continue;
    }
    sale.lastPaidIdx = now;
    const amount = sale.paidCount === sale.months - 1 ? sale.lastInstalment : sale.instalment;
    if (amount > 0) walletMove(S, amount, `Employee-trust instalment, ${sale.bizName}`, 'money');
    sale.paidCount += 1;
    sale.paidTotal = round(sale.paidTotal + amount);
    sale.remaining = Math.max(0, round(sale.remaining - amount));
    if (sale.stayManager && sale.managerMonthly > 0) {
      const tax = round(sale.managerMonthly * equityProfile(sale.country || S.country).incomeTax);
      walletMove(S, sale.managerMonthly - tax, `Manager salary at ${sale.bizName}, after tax`, 'money');
      sale.managerPaidTotal = round(sale.managerPaidTotal + sale.managerMonthly - tax);
    }
    if (sale.paidCount >= sale.months) {
      sale.status = 'paid';
      sale.remaining = 0;
      recordJournal(S, `The last employee-trust instalment from ${sale.bizName} landed. The ${money(S, sale.price)} price is paid in full: upfront money and instalments together, exactly. The business belongs to its employees, and nothing more is owed.`, 'money');
    } else if (S.month === 12) {
      recordJournal(S, `The employee trust at ${sale.bizName} has paid ${money(S, sale.paidTotal)} of the ${money(S, sale.price)} price so far; ${money(S, sale.remaining)} is still owed in instalments, and it stays only as good as the business.`, 'money');
    }
  }

  /* Social enterprise: a modelled surplus or loss into locked
     reserves, a capped taxed payout in December, bounded standing. */
  if (r.social && S.month === 12 && r.social.lastYearIdx !== now) {
    r.social.lastYearIdx = now;
    const p = equityProfile(S.country);
    const surplus = round(entryMonthlyLocal(S) * (hash01(`${S.seed}|social|${now}`) - 0.35) * 6);
    r.social.reserves = Math.max(0, round(r.social.reserves + surplus));
    const payoutGross = Math.min(round(r.social.reserves * 0.10), round(entryMonthlyLocal(S) * 0.5));
    const tax = round(payoutGross * p.incomeTax);
    const payout = payoutGross - tax;
    if (payout > 0) {
      walletMove(S, payout, `Capped payout from ${r.social.name}, after tax`, 'money');
      r.social.reserves = Math.max(0, r.social.reserves - payoutGross);
      r.social.totalPayoutLocal = round(r.social.totalPayoutLocal + payout);
    }
    adjustReputation(S, 1);
    recordJournal(S, `${r.social.name} closed its year with ${money(S, r.social.reserves)} of locked reserves (modelled). ${payout > 0 ? `A capped payout of ${money(S, payout)} reached you after ${money(S, tax)} of tax; the rest stays locked to the purpose and can never be taken back.` : 'No payout reached you this year; the reserves stay locked to the purpose and can never be taken back.'}`, 'money');
  }
  /* Trustee: unpaid, bounded standing once a year, rare breach. */
  if (r.trustee) {
    if (hash01(`${S.seed}|trustee-breach|${now}`) < 0.0015) {
      settleTrusteeBreach(S);
    } else if (S.month === 12 && r.trustee.lastYearIdx !== now) {
      r.trustee.lastYearIdx = now;
      adjustReputation(S, 1);
      recordJournal(S, `A year on the board of ${r.trustee.charityName}: unpaid, about 6 hours a month, and the charity's money stayed the charity's.`, 'life');
    }
  }
  /* Cooperative: capped dividend in December, may be nothing. */
  if (r.cooperative && S.month === 12 && r.cooperative.lastDividendYear !== S.year) {
    r.cooperative.lastDividendYear = S.year;
    const p = equityProfile(S.country);
    const ratio = hash01(`${S.seed}|coop-dividend|${now}`);
    const gross = Math.floor(r.cooperative.share * r.cooperative.capRate * ratio);
    const tax = round(gross * p.incomeTax);
    const net = gross - tax;
    if (net > 0) {
      walletMove(S, net, `Cooperative dividend from ${r.cooperative.name}, after tax`, 'money');
      r.cooperative.dividendsPaidLocal = round(r.cooperative.dividendsPaidLocal + net);
    }
    recordJournal(S, net > 0
      ? `${r.cooperative.name} paid a member dividend of ${money(S, net)} after ${money(S, tax)} of tax (modelled, capped at ${Math.round(r.cooperative.capRate * 100)}% of your share). Your vote stays one vote, the same as every member.`
      : `${r.cooperative.name} paid no member dividend this year (modelled lean year; the cap is ${Math.round(r.cooperative.capRate * 100)}% of your share, never a promise). Your share still comes back at par after its lock.`, 'money');
  }
  refreshEquityValue(S);
}

/* ---- The Finance-screen panel ---- */
export function renderEquityOwnershipHtml(S) {
  const r = equityRecordOf(S);
  const p = equityProfile(S.country);
  const line = t => `<div class="muted ui-mb-2">${t}</div>`;
  const buttons = [];
  let html = line(esc(`Equity pay and ownership forms in ${countryNameInSentence(S.country)} (modelled figures). ${p.note} Equity is risky, not a printer: most grants are modest, nothing vests inside the cliff, leaving forfeits the unvested part, and private shares cannot be sold until a modelled listing, takeover or buyback.`));
  const gq = grantQuote(S);
  if (gq.ok) {
    html += line(esc(gq.sentence));
    buttons.push(`<button class="btn btn-sm btn-primary" data-action="equity-grant">Take the ${gq.kind === 'options' ? 'stock options' : 'restricted stock units'} from ${esc(gq.employer)}</button>`);
  } else html += line(esc(gq.msg));
  for (const g of r.grants) {
    html += line(esc(`${g.employer}: ${g.kind === 'options' ? 'stock options' : 'restricted stock units'}, ${g.vestedShares} of ${g.totalShares} vested, ${plural(g.holdingsShares, 'share', 'shares')} held, modelled price ${money(S, g.currentPrice)} a share against ${money(S, g.strikePrice)} at the grant. ${g.status === 'failed' ? 'The firm has folded and the grant is worth near nothing.' : g.liquid ? 'Vested shares can be sold.' : 'Private firm: shares cannot be sold until a modelled listing, takeover or buyback.'}${g.forfeitedShares ? ` ${plural(g.forfeitedShares, 'unvested share was', 'unvested shares were')} forfeited.` : ''}`));
    const ex = exerciseQuote(S, g.id);
    if (ex.ok) buttons.push(`<button class="btn btn-sm" data-action="equity-exercise" data-id="${esc(g.id)}">Exercise ${plural(ex.shares, 'option', 'options')} · ${esc(money(S, ex.total))} cash</button>`);
    const sell = sellSharesQuote(S, g.id);
    if (sell.ok) buttons.push(`<button class="btn btn-sm" data-action="equity-sell" data-id="${esc(g.id)}">Sell ${plural(sell.shares, 'share', 'shares')} · ${esc(money(S, sell.net))} after tax</button>`);
    else if (g.holdingsShares > 0) html += line(esc(sell.msg));
  }
  const warn = concentrationWarning(S);
  if (warn) html += line(`<strong>${esc(warn)}</strong>`);
  const plan = r.sharePlan;
  if (plan && !plan.closed) {
    const wq = sharePlanWithdrawQuote(S);
    html += line(esc(`Employee share plan at ${plan.employer}: balance ${money(S, plan.balance)}, ${money(S, plan.contributed)} paid in by you, ${money(S, plan.matched)} added by the employer, ${money(S, plan.gains)} of modelled gains or losses.${plan.frozen ? ' Contributions stopped when you left.' : ` ${money(S, plan.monthly)} leaves your pay monthly.`}`));
    if (wq.ok) {
      html += line(esc(wq.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="equity-plan-withdraw">Withdraw from the share plan · ${esc(money(S, wq.net))}</button>`);
    }
  } else {
    const pq = sharePlanQuote(S);
    if (pq.ok) {
      html += line(esc(pq.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="equity-plan-join">Join the share plan · ${esc(money(S, pq.monthly))}/mo</button>`);
    } else html += line(esc(pq.msg));
  }
  for (const sale of r.eotSales)
    html += line(esc(`${sale.bizName} was sold to its employees for ${money(S, sale.price)}: ${money(S, sale.paidTotal)} received so far${sale.status === 'paying' ? `, ${money(S, sale.remaining)} still owed in instalments, only as good as the business` : sale.status === 'defaulted' ? ', and the rest defaulted and will never arrive' : ', paid in full'}.${sale.stayManager && sale.status === 'paying' ? ` You stay on as manager at a modelled ${money(S, sale.managerMonthly)} a month before tax.` : ''}`));
  const eq = eotQuote(S);
  if (eq.ok) {
    html += line(esc(eq.sentence));
    buttons.push(`<button class="btn btn-sm" data-action="equity-eot-sell" data-id="${esc(eq.bizId)}">Sell ${esc(eq.bizName)} to its employees</button>`);
    const eqStay = eotQuote(S, eq.bizId, { stayManager: true });
    if (eqStay.ok) buttons.push(`<button class="btn btn-sm" data-action="equity-eot-stay" data-id="${esc(eq.bizId)}">Sell and stay as manager · ${esc(money(S, eqStay.managerMonthly))}/mo</button>`);
  } else if ((S.career?.businesses || []).some(b => b && !b.dead)) html += line(esc(eq.msg));
  if (r.social) {
    html += line(esc(`${r.social.name}, your ${r.social.formName}: ${money(S, r.social.reserves)} of locked reserves. The assets belong to the purpose for good and can never be sold or taken back; a capped taxed payout may reach you in December, and running it takes about 8 unpaid hours a month.`));
  } else {
    const sq = socialEnterpriseQuote(S);
    if (sq.ok) {
      html += line(esc(sq.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="equity-social-found" ${num(S.money?.cash) >= sq.cost ? '' : 'disabled'}>Found a ${esc(sq.formName)} · ${esc(money(S, sq.cost))}</button>`);
    } else html += line(esc(sq.msg));
  }
  if (r.trustee) {
    html += line(esc(`You are a trustee of ${r.trustee.charityName}: unpaid, about 6 hours a month, holding the charity's money for its purpose. A serious breach can leave you personally liable (modelled).`));
    buttons.push(`<button class="btn btn-sm" data-action="equity-trustee-resign">Resign as trustee</button>`);
  } else {
    const tq = trusteeQuote(S);
    html += line(esc(tq.ok ? tq.sentence : tq.msg));
    if (tq.ok) buttons.push(`<button class="btn btn-sm" data-action="equity-trustee-join">Become a charity trustee · unpaid</button>`);
  }
  if (r.cooperative) {
    html += line(esc(`${r.cooperative.name}: membership share ${money(S, r.cooperative.share)} at par, one member one vote, dividend capped at a modelled ${Math.round(r.cooperative.capRate * 100)}% of the share and taxed when it lands. Dividends received so far: ${money(S, r.cooperative.dividendsPaidLocal)}.`));
    buttons.push(`<button class="btn btn-sm" data-action="equity-coop-leave">Leave the cooperative · ${esc(money(S, r.cooperative.share))} back at par</button>`);
  } else {
    const cq = cooperativeQuote(S);
    if (cq.ok) {
      html += line(esc(cq.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="equity-coop-join" ${num(S.money?.cash) >= cq.share ? '' : 'disabled'}>Join a cooperative · ${esc(money(S, cq.share))} share</button>`);
    } else html += line(esc(cq.msg));
  }
  if (buttons.length)
    html += `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${buttons.join('')}</div>`;
  return html;
}
