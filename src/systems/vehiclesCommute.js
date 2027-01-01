/* Weak34-B — vehicles beyond the car + commute schemes: ONE owner.
 *
 * Audit (2026-12-24, base weak33 2f050913): "motorcycle" appeared in
 * 4 places, "company car" in 7, and "season ticket", "cycle to
 * work", "classic car", "benefit in kind" and "agreed value" in
 * none. What already existed and is not duplicated: car ownership,
 * insurance tiers, registration and driving points (economyEngine,
 * transportMobility, drivingEnforcement), the commute choice and
 * its minutes (commute.js — this module adds modes to it, it does
 * not replace it), the monthly transport pass (transportMobility —
 * the season ticket and employer pass replace the same basket part,
 * never stack on it), and pay tax (computeMonthlyNetPay — benefit
 * in kind, the cash alternative and salary sacrifice settle through
 * that one payslip calculation, in the salary block of the monthly
 * settlement, so the quoted net and the paid net are one number).
 *
 * This module owns the record (S.vehiclesCommute) and every quote,
 * so the button, the charge and the journal cannot disagree: each
 * action moves exactly its quote. Everything priced here is
 * MODELLED and labelled so wherever it is printed: licence ages and
 * categories follow the real shape per country and era, but fees,
 * prices, benefit-in-kind rates, scheme start years and risk odds
 * are game anchors, not statutes or market claims.
 *
 * Nothing here is a printer. A motorcycle costs gear, training
 * months and a test before it moves, then fuel, maintenance and
 * insurance every month, and it can hurt you. A classic car is a
 * collectible, not a daily car: storage and agreed-value insurance
 * bleed monthly, the value path is skewed so most owners lose after
 * costs, restoration overruns, and the sale spread takes its cut.
 * A company car is taxed as a benefit in kind and goes back when
 * the job goes. A season-ticket loan is interest-free but the
 * balance falls due when you leave. Cycle-to-work saves exactly
 * the tax on the sacrificed pay and no more. Schemes cannot stack
 * on the same journey: one employer-funded way to work at a time.
 * Rolls are hashes of seed, record and month — no draw from the
 * life's random stream. */
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, countryNameInSentence, getCountry } from '../data/countries.js';
import { eraLocalCost, eraSalary, eraUsdCost, computeMonthlyNetPay } from '../data/economy.js';
import { transportPassMonthly, transportPassActive } from './transportMobility.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const vcMonthIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const hash01 = key => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return (h % 100000) / 100000;
};
const jobOf = S => (S.career?.employed && S.career?.job && typeof S.career.job === 'object') ? S.career.job : null;
const monthlyGrossOf = S => round(num(jobOf(S)?.monthlyGross));

/* ---- Modelled country table (labelled modelled wherever printed) ----
   motoAges: [small, middle, full] licence ages in the modern shape.
   middleFrom: the year the middle category (A2 and its kin) exists;
   before it there are two categories and the full licence opens
   earlier (motoFullEarlyAge). winter: months when riding is the
   hard season there, and how hard (0-1); the label is the local
   reason. bik / bikEv: benefit-in-kind rate a year on the list
   price, petrol and electric; bikSocial: social insurance also
   falls on the benefit. seasonFrom / cycleFrom / transitFrom: the
   modelled year that employer scheme reaches ordinary staff there;
   0 means it never does in this model. transitShare: the share of
   the pass the employer carries. cycleCapUsd: the scheme price cap
   in 2026 US dollars (0 = uncapped in the model). */
export const VC_PROFILES = {
  egy: { motoAges: [18, 18, 18], middleFrom: 0, motoFullEarlyAge: 18, winter: { months: [], severity: 0, label: 'winter' },
    bik: 0.10, bikEv: 0.10, bikSocial: false, seasonFrom: 0, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 0, transitShare: 0,
    note: 'No employer season-ticket loan, cycle scheme or transit pass is modelled here; the motorcycle is the working vehicle, and it still needs its licence, gear and insurance.' },
  sau: { motoAges: [18, 18, 18], middleFrom: 0, motoFullEarlyAge: 18, winter: { months: [6, 7, 8], severity: 0.5, label: 'summer heat' },
    bik: 0.10, bikEv: 0.10, bikSocial: false, seasonFrom: 0, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 0, transitShare: 0,
    note: 'With no personal income tax modelled here, a company car carries no benefit-in-kind tax; employer commute schemes are not modelled.' },
  uae: { motoAges: [17, 17, 17], middleFrom: 0, motoFullEarlyAge: 17, winter: { months: [6, 7, 8], severity: 0.5, label: 'summer heat' },
    bik: 0.10, bikEv: 0.10, bikSocial: false, seasonFrom: 0, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 0, transitShare: 0,
    note: 'With no personal income tax modelled here, a company car carries no benefit-in-kind tax; employer commute schemes are not modelled.' },
  gbr: { motoAges: [17, 19, 24], middleFrom: 2013, motoFullEarlyAge: 21, winter: { months: [11, 12, 1, 2], severity: 0.7, label: 'winter' },
    bik: 0.25, bikEv: 0.02, bikSocial: false, seasonFrom: 1970, cycleFrom: 1999, cycleCapUsd: 0, transitFrom: 0, transitShare: 0,
    note: 'The interest-free season-ticket loan and cycle-to-work salary sacrifice are real British schemes; their figures here are modelled, and an electric company car is taxed far below a petrol one.' },
  usa: { motoAges: [16, 0, 18], middleFrom: 0, motoFullEarlyAge: 18, winter: { months: [12, 1, 2], severity: 0.8, label: 'winter' },
    bik: 0.20, bikEv: 0.12, bikSocial: true, seasonFrom: 1993, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 1993, transitShare: 0.6,
    note: 'The employer transit benefit is modelled from 1993; there is no national cycle-to-work salary sacrifice, so none is offered.' },
  deu: { motoAges: [16, 18, 24], middleFrom: 2013, motoFullEarlyAge: 18, winter: { months: [11, 12, 1, 2], severity: 0.9, label: 'winter' },
    bik: 0.12, bikEv: 0.06, bikSocial: true, seasonFrom: 1990, cycleFrom: 2012, cycleCapUsd: 0, transitFrom: 1994, transitShare: 0.7,
    note: 'The company car is taxed on a modelled share of list price each year, half that for an electric car; the employer job ticket and bike leasing are modelled shapes of real schemes.' },
  can: { motoAges: [16, 0, 18], middleFrom: 0, motoFullEarlyAge: 18, winter: { months: [11, 12, 1, 2, 3], severity: 1, label: 'winter' },
    bik: 0.24, bikEv: 0.16, bikSocial: true, seasonFrom: 2006, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 2006, transitShare: 0.5,
    note: 'Winter riding here is modelled as the hardest season of any country in the game; employer transit help is modelled, a cycle salary sacrifice is not.' },
  aus: { motoAges: [17, 0, 19], middleFrom: 0, motoFullEarlyAge: 19, winter: { months: [6, 7], severity: 0.3, label: 'winter' },
    bik: 0.20, bikEv: 0.10, bikSocial: false, seasonFrom: 2000, cycleFrom: 2015, cycleCapUsd: 0, transitFrom: 2000, transitShare: 0.5,
    note: 'Salary packaging a car or a bicycle is modelled here; the fringe-benefit tax lands on the employee in the modelled figures.' },
  nld: { motoAges: [18, 20, 24], middleFrom: 2013, motoFullEarlyAge: 21, winter: { months: [11, 12, 1, 2], severity: 0.7, label: 'winter' },
    bik: 0.22, bikEv: 0.17, bikSocial: false, seasonFrom: 1995, cycleFrom: 1995, cycleCapUsd: 0, transitFrom: 1995, transitShare: 0.8,
    note: 'The Dutch addition for private use of a company car is modelled high, electric only a little lower; employer travel schemes are modelled generous.' },
  fra: { motoAges: [16, 18, 20], middleFrom: 2013, motoFullEarlyAge: 18, winter: { months: [12, 1, 2], severity: 0.6, label: 'winter' },
    bik: 0.12, bikEv: 0.06, bikSocial: true, seasonFrom: 1982, cycleFrom: 2019, cycleCapUsd: 0, transitFrom: 1982, transitShare: 0.5,
    note: 'The employer carrying half the travel pass is modelled from 1982; the cycle allowance is a modelled recent arrival.' },
  jpn: { motoAges: [16, 18, 18], middleFrom: 1960, motoFullEarlyAge: 18, winter: { months: [12, 1, 2], severity: 0.6, label: 'winter' },
    bik: 0.15, bikEv: 0.10, bikSocial: true, seasonFrom: 1960, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 1960, transitShare: 1,
    note: 'The employer commuting allowance is modelled as the old, full shape: the firm carries the pass, and there is no cycle salary sacrifice.' },
  ita: { motoAges: [16, 18, 24], middleFrom: 2013, motoFullEarlyAge: 21, winter: { months: [12, 1, 2], severity: 0.5, label: 'winter' },
    bik: 0.18, bikEv: 0.10, bikSocial: true, seasonFrom: 2000, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 2000, transitShare: 0.5,
    note: 'Employer travel help is modelled from 2000; no cycle salary sacrifice is modelled.' },
  sgp: { motoAges: [18, 19, 21], middleFrom: 1960, motoFullEarlyAge: 21, winter: { months: [11, 12, 1], severity: 0.4, label: 'monsoon rain' },
    bik: 0.15, bikEv: 0.10, bikSocial: false, seasonFrom: 2000, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 2000, transitShare: 0.5,
    note: 'Three motorcycle licence classes are modelled from the start, each a year apart; the hard season is monsoon rain, not cold.' },
  bra: { motoAges: [18, 0, 18], middleFrom: 0, motoFullEarlyAge: 18, winter: { months: [1, 2], severity: 0.4, label: 'summer rain' },
    bik: 0.15, bikEv: 0.12, bikSocial: true, seasonFrom: 1985, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 1985, transitShare: 0.85,
    note: 'The employer transport voucher is modelled from 1985 with the firm carrying most of the pass; the motorcycle is a working vehicle with real accident risk.' },
  ind: { motoAges: [16, 18, 18], middleFrom: 1960, motoFullEarlyAge: 18, winter: { months: [6, 7, 8], severity: 0.6, label: 'monsoon rain' },
    bik: 0.15, bikEv: 0.10, bikSocial: false, seasonFrom: 2000, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 2000, transitShare: 0.5,
    note: 'A small geared motorcycle licence at 16 and the full licence at 18 are modelled; monsoon months are the hard riding season.' },
  che: { motoAges: [16, 18, 25], middleFrom: 2021, motoFullEarlyAge: 18, winter: { months: [11, 12, 1, 2], severity: 0.9, label: 'winter' },
    bik: 0.108, bikEv: 0.108, bikSocial: true, seasonFrom: 1990, cycleFrom: 2015, cycleCapUsd: 0, transitFrom: 1990, transitShare: 0.6,
    note: 'The private-use share of a company car is modelled the same for electric and petrol here; the general travel pass through the employer is modelled.' },
  swe: { motoAges: [16, 18, 24], middleFrom: 2013, motoFullEarlyAge: 21, winter: { months: [11, 12, 1, 2, 3], severity: 1, label: 'winter' },
    bik: 0.20, bikEv: 0.12, bikSocial: false, seasonFrom: 2000, cycleFrom: 2018, cycleCapUsd: 0, transitFrom: 2000, transitShare: 0.6,
    note: 'Winter is modelled long and hard for riding; employer bike benefit and travel pass are modelled recent shapes.' },
  tur: { motoAges: [16, 18, 24], middleFrom: 2016, motoFullEarlyAge: 18, winter: { months: [12, 1, 2], severity: 0.6, label: 'winter' },
    bik: 0.15, bikEv: 0.10, bikSocial: true, seasonFrom: 2000, cycleFrom: 0, cycleCapUsd: 0, transitFrom: 2000, transitShare: 0.5,
    note: 'Employer travel help is modelled from 2000; no cycle salary sacrifice is modelled.' },
};
export const vcProfile = country => VC_PROFILES[country] || VC_PROFILES.usa;

/* The record. Old saves carry none of it: every reader normalizes
   through here and an absent record reads as no licence, no
   motorcycle, no classic, no company car and no scheme — never as
   invented vehicles. Rows of the wrong shape are dropped, numbers
   are clamped, and nothing is backdated. */
export function vcRecordOf(S) {
  if (!S.vehiclesCommute || typeof S.vehiclesCommute !== 'object' || Array.isArray(S.vehiclesCommute))
    S.vehiclesCommute = {};
  const r = S.vehiclesCommute;
  for (const k of ['motoLicence', 'motoTraining', 'motorcycle', 'classic', 'companyCar',
    'seasonLoan', 'seasonTicket', 'cycleScheme', 'transitPass'])
    if (!r[k] || typeof r[k] !== 'object' || Array.isArray(r[k])) r[k] = null;
  if (!Array.isArray(r.motoAccidents)) r.motoAccidents = [];
  r.motoAccidents = r.motoAccidents.filter(a => a && typeof a === 'object').slice(-12);
  for (const k of ['seq', 'companyCooldownUntilIdx', 'seasonCooldownUntilIdx',
    'cycleCooldownUntilIdx', 'classicCooldownUntilIdx', 'ridingMonths'])
    if (!Number.isFinite(Number(r[k]))) r[k] = 0;
  const m = r.motorcycle;
  if (m && !(num(m.valueLocal) > 0 && m.name)) r.motorcycle = null;
  const c = r.classic;
  if (c && !(num(c.marketValueLocal) > 0 && c.name)) r.classic = null;
  if (c && c.restoration && (typeof c.restoration !== 'object' || Array.isArray(c.restoration))) c.restoration = null;
  const sl = r.seasonLoan;
  if (sl && !(num(sl.balanceLocal) > 0 && sl.employer)) r.seasonLoan = null;
  const cy = r.cycleScheme;
  if (cy && !(num(cy.bikePriceLocal) > 0 && cy.employer)) r.cycleScheme = null;
  const cc = r.companyCar;
  if (cc && !cc.employer) r.companyCar = null;
  return r;
}
const nextVcId = (S, kind) => { const r = vcRecordOf(S); r.seq += 1; return `${kind}_${r.seq}`; };
const banned = S => (Number(S.drivingRecord?.banUntilIdx) || 0) > vcMonthIdx(S) || !!S.drivingRecord?.retestRequired;

/* ---- 1. Motorcycle: licence, training, gear, running, risk ---- */
export const MOTO_CATS = {
  A1: { label: 'small motorcycle (up to 125cc)', cc: 125, bikeName: '125cc commuter motorcycle',
    priceUsd: 3200, trainingUsd: 500, trainingMonths: 1, passBase: 0.78, fuelUsd: 45, maintUsd: 35 },
  A2: { label: 'middle motorcycle (up to 35kW)', cc: 500, bikeName: '500cc middleweight motorcycle',
    priceUsd: 7500, trainingUsd: 800, trainingMonths: 2, passBase: 0.72, fuelUsd: 65, maintUsd: 55 },
  A: { label: 'full motorcycle (any size)', cc: 900, bikeName: '900cc touring motorcycle',
    priceUsd: 14000, trainingUsd: 1100, trainingMonths: 3, passBase: 0.68, fuelUsd: 90, maintUsd: 80 },
};
const CAT_ORDER = ['A1', 'A2', 'A'];
export function motoCatExists(S, cat) {
  const p = vcProfile(S.country);
  if (cat === 'A2') return p.middleFrom > 0 && S.year >= p.middleFrom;
  return CAT_ORDER.includes(cat);
}
export function motoCatAge(S, cat) {
  const p = vcProfile(S.country);
  if (cat === 'A1') return p.motoAges[0];
  if (cat === 'A2') return p.motoAges[1] || p.motoAges[2];
  /* Before the middle category exists the full licence opens at the
     earlier age; the staged ages are the modern shape. */
  return (p.middleFrom > 0 && S.year < p.middleFrom) ? p.motoFullEarlyAge : p.motoAges[2];
}
export function motoLicenceHeld(S) {
  const lic = vcRecordOf(S).motoLicence;
  if (!lic || lic.country !== S.country || banned(S)) return null;
  if ((Number(lic.expiresYear) || 0) <= S.year) return null;
  return lic;
}
const catCovers = (held, want) => CAT_ORDER.indexOf(held) >= CAT_ORDER.indexOf(want);
export function motoTrainingQuote(S, cat = 'A1') {
  const r = vcRecordOf(S);
  const p = vcProfile(S.country);
  if (!CAT_ORDER.includes(cat)) return { ok: false, msg: 'Choose a licence category first: small, middle or full motorcycle.' };
  if (!motoCatExists(S, cat))
    return { ok: false, msg: p.middleFrom > 0
      ? `There is no middle motorcycle category in ${countryNameInSentence(S.country)} in ${S.year}; the modelled category arrives in ${p.middleFrom}. Until then the choice is the small licence or the full one.`
      : `There is no middle motorcycle category in ${countryNameInSentence(S.country)} in this model; the choice is the small licence or the full one.` };
  const ageMin = motoCatAge(S, cat);
  if ((Number(S.player?.age) || 0) < ageMin)
    return { ok: false, msg: `The ${MOTO_CATS[cat].label} licence opens at ${ageMin} in ${countryNameInSentence(S.country)} (modelled ages). You are ${S.player.age}, so no training can start yet.` };
  if (banned(S)) return { ok: false, msg: 'You are banned from driving, or owe a retest after a ban, so no motorcycle training can start until that is served.' };
  const held = motoLicenceHeld(S);
  if (held && catCovers(held.cat, cat))
    return { ok: false, msg: `You already hold the ${MOTO_CATS[held.cat].label} licence here, valid to ${held.expiresYear}. It covers this category, so there is nothing to train for.` };
  if (r.motoTraining)
    return { ok: false, msg: `You are already training for the ${MOTO_CATS[r.motoTraining.cat].label} licence, with ${plural(r.motoTraining.monthsLeft, 'month', 'months')} of training left. Finish that first.` };
  const spec = MOTO_CATS[cat];
  const training = Math.max(1, round(eraUsdCost(spec.trainingUsd, S.country, S.year)));
  const test = Math.max(1, round(eraUsdCost(180, S.country, S.year)));
  return { ok: true, cat, training, test, months: spec.trainingMonths, ageMin,
    sentence: `Training for the ${spec.label} licence in ${countryNameInSentence(S.country)} costs ${money(S, training)} for ${plural(spec.trainingMonths, 'month', 'months')} of lessons, then a ${money(S, test)} test you can fail (modelled figures). No licence arrives before the training months are done, and the category opens at age ${ageMin}.` };
}
export function startMotoTraining(S, cat = 'A1') {
  const q = motoTrainingQuote(S, cat);
  if (!q.ok) return q;
  if (num(S.money?.cash) < q.training)
    return { ok: false, msg: `Training costs ${money(S, q.training)} and you hold ${money(S, num(S.money?.cash))}. Save the fee first; no part-payment is modelled.` };
  const r = vcRecordOf(S);
  walletMove(S, -q.training, `Motorcycle training, ${MOTO_CATS[cat].label}`, 'money');
  r.motoTraining = { cat, monthsLeft: q.months, testFeeLocal: q.test, startedIdx: vcMonthIdx(S), readyIdx: 0, attempts: 0 };
  const msg = `You paid ${money(S, q.training)} and started training for the ${MOTO_CATS[cat].label} licence. Training takes ${plural(q.months, 'month', 'months')}; the ${money(S, q.test)} test follows, and it can be failed (modelled figures).`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function motoTestQuote(S) {
  const r = vcRecordOf(S);
  const t = r.motoTraining;
  if (!t) return { ok: false, msg: 'You are not in motorcycle training, so there is no test to sit. Start the training first.' };
  if (t.monthsLeft > 0)
    return { ok: false, msg: `Training comes first: ${plural(t.monthsLeft, 'month', 'months')} of lessons remain before the ${MOTO_CATS[t.cat].label} test. Skill is not instant here.` };
  if (t.retakeFromIdx && vcMonthIdx(S) < t.retakeFromIdx)
    return { ok: false, msg: `After a failed test you wait a month before sitting it again. The next test can be sat from month ${t.retakeFromIdx % 12 || 12} of ${Math.floor((t.retakeFromIdx - 1) / 12)}.` };
  return { ok: true, cat: t.cat, fee: t.testFeeLocal,
    sentence: `The ${MOTO_CATS[t.cat].label} test costs ${money(S, t.testFeeLocal)} a sitting (modelled figure). Passing is likely after the training, never certain, and a fail costs the fee again next month.` };
}
export function takeMotoTest(S) {
  const q = motoTestQuote(S);
  if (!q.ok) return q;
  if (num(S.money?.cash) < q.fee)
    return { ok: false, msg: `The test costs ${money(S, q.fee)} and you hold ${money(S, num(S.money?.cash))}. Save the fee first.` };
  const r = vcRecordOf(S);
  const t = r.motoTraining;
  walletMove(S, -q.fee, `Motorcycle test, ${MOTO_CATS[t.cat].label}`, 'money');
  t.attempts += 1;
  const passChance = Math.min(0.92, MOTO_CATS[t.cat].passBase + (t.attempts - 1) * 0.08);
  const passed = hash01(`${S.seed}|moto-test|${t.cat}|${t.startedIdx}|${t.attempts}`) < passChance;
  if (!passed) {
    t.retakeFromIdx = vcMonthIdx(S) + 1;
    const msg = `You failed the ${MOTO_CATS[t.cat].label} test and the ${money(S, q.fee)} fee is spent (modelled). More practice, then sit it again next month at the same fee.`;
    recordJournal(S, msg, 'life');
    return { ok: true, passed: false, msg };
  }
  const years = 10;
  r.motoLicence = { cat: t.cat, country: S.country, issuedIdx: vcMonthIdx(S), expiresYear: S.year + years };
  r.motoTraining = null;
  const msg = `You passed the ${MOTO_CATS[t.cat].label} test. The licence is yours in ${countryNameInSentence(S.country)}, valid to ${S.year + years}, after ${plural(t.attempts, 'sitting', 'sittings')} and the training months before them.`;
  recordJournal(S, msg, 'life');
  return { ok: true, passed: true, msg };
}

/* Monthly running quote: the same figures the tick charges. Gear is
   bought with the bike and replaced in the maintenance line; the
   insurance line carries a young-rider and recent-accident loading
   the way the car premium does, modelled and bounded. */
export function motoMonthlyQuote(S, bike = vcRecordOf(S).motorcycle) {
  if (!bike) return null;
  const spec = MOTO_CATS[bike.cat] || MOTO_CATS.A1;
  const ageYears = Math.max(0, (vcMonthIdx(S) - (Number(bike.boughtIdx) || vcMonthIdx(S))) / 12);
  const maint = Math.max(1, round(eraUsdCost(spec.maintUsd, S.country, S.year) * (1 + ageYears * 0.06)
    * (bike.condition < 50 ? 1.5 : bike.condition < 75 ? 1.2 : 1)));
  const fuel = bike.winterStored ? 0 : Math.max(1, round(eraUsdCost(spec.fuelUsd, S.country, S.year)));
  let loading = 1;
  const age = Number(S.player?.age) || 30;
  if (age < 21) loading *= 1.9; else if (age < 25) loading *= 1.5; else if (age < 30) loading *= 1.2;
  const recent = vcRecordOf(S).motoAccidents.some(a => vcMonthIdx(S) - (Number(a.idx) || 0) <= 36 && a.insured);
  if (recent) loading *= 1.25;
  const premium = Math.max(1, round(num(bike.valueLocal) * 0.06 / 12 * loading));
  const insurance = bike.winterStored ? Math.max(1, round(premium * 0.3)) : premium;
  return { fuel, maint, insurance, total: fuel + maint + insurance, loading: Math.round(loading * 100) / 100 };
}
export function motoBuyQuote(S, cat = 'A1') {
  const r = vcRecordOf(S);
  if (!CAT_ORDER.includes(cat)) return { ok: false, msg: 'Choose a motorcycle category first.' };
  if (r.motorcycle)
    return { ok: false, msg: `You already own the ${r.motorcycle.name}. Sell it before buying another; one motorcycle at a time is modelled.` };
  const held = motoLicenceHeld(S);
  if (!held)
    return { ok: false, msg: `You hold no motorcycle licence here, so no dealer sale is modelled. Train and pass the test first; the licence is the gate, not the money.` };
  if (!catCovers(held.cat, cat))
    return { ok: false, msg: `Your ${MOTO_CATS[held.cat].label} licence does not cover a ${MOTO_CATS[cat].label}. Train for the higher category first.` };
  const spec = MOTO_CATS[cat];
  const price = Math.max(1, round(eraUsdCost(spec.priceUsd, S.country, S.year)));
  const gear = Math.max(1, round(eraUsdCost(650, S.country, S.year)));
  const registration = Math.max(1, round(price * 0.02));
  const firstInsurance = Math.max(1, round(price * 0.06 / 12));
  const total = price + gear + registration + firstInsurance;
  return { ok: true, cat, price, gear, registration, firstInsurance, total, name: spec.bikeName,
    sentence: `The ${spec.bikeName} costs ${money(S, price)}, with ${money(S, gear)} of helmet and protective gear, ${money(S, registration)} of registration and ${money(S, firstInsurance)} for the first month of insurance: ${money(S, total)} in all (modelled figures). Gear is not optional in this model; it is part of riding.` };
}
export function buyMotorcycle(S, cat = 'A1') {
  const q = motoBuyQuote(S, cat);
  if (!q.ok) return q;
  if (num(S.money?.cash) < q.total)
    return { ok: false, msg: `The motorcycle, gear, registration and first insurance come to ${money(S, q.total)} and you hold ${money(S, num(S.money?.cash))}. Nothing was bought.` };
  const r = vcRecordOf(S);
  walletMove(S, -q.total, `Bought ${q.name}, gear, registration and first insurance`, 'money');
  r.motorcycle = { id: nextVcId(S, 'moto'), name: q.name, cat, cc: MOTO_CATS[cat].cc,
    country: S.country, boughtIdx: vcMonthIdx(S), priceLocal: q.price, valueLocal: q.price,
    condition: 92, gearLocal: q.gear, winterStored: false, pillion: false, repairOwed: 0,
    totalCostsLocal: q.total };
  const monthly = motoMonthlyQuote(S);
  const msg = `You bought the ${q.name} for ${money(S, q.total)} in all, gear and first insurance included (modelled figures). Running it costs about ${money(S, monthly.total)} a month in fuel, maintenance and insurance, charged monthly.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function motoSellQuote(S) {
  const r = vcRecordOf(S);
  const bike = r.motorcycle;
  if (!bike) return { ok: false, msg: 'You own no motorcycle to sell.' };
  const heldMonths = Math.max(0, vcMonthIdx(S) - (Number(bike.boughtIdx) || vcMonthIdx(S)));
  const spread = heldMonths < 6 ? 0.85 : 0.92;
  const proceeds = Math.max(1, round(num(bike.valueLocal) * spread));
  return { ok: true, proceeds, spread, heldMonths,
    sentence: `Selling the ${bike.name} brings ${money(S, proceeds)}: its ${money(S, bike.valueLocal)} value less the dealer's spread${heldMonths < 6 ? ', wider inside the first 6 months' : ''} (modelled figures). The gear stays with you and brings nothing back.` };
}
export function sellMotorcycle(S) {
  const q = motoSellQuote(S);
  if (!q.ok) return q;
  const r = vcRecordOf(S);
  const name = r.motorcycle.name;
  walletMove(S, q.proceeds, `Sold ${name}`, 'money');
  r.motorcycle = null;
  if (S.career?.job?.commute?.mode === 'motorcycle') S.career.job.commute = null;
  const msg = `You sold the ${name} for ${money(S, q.proceeds)} after the dealer's spread (modelled figure). The gear in the cupboard is worth nothing to a buyer.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function toggleMotoWinter(S) {
  const r = vcRecordOf(S);
  const bike = r.motorcycle;
  if (!bike) return { ok: false, msg: 'You own no motorcycle to store.' };
  bike.winterStored = !bike.winterStored;
  if (bike.winterStored && S.career?.job?.commute?.mode === 'motorcycle') S.career.job.commute = null;
  const q = motoMonthlyQuote(S);
  const msg = bike.winterStored
    ? `The ${bike.name} is laid up for the hard season: no fuel, insurance down to ${money(S, q.insurance)} a month, and no riding risk while it stands (modelled figures).`
    : `The ${bike.name} is back on the road at about ${money(S, q.total)} a month in fuel, maintenance and insurance (modelled figures).`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
const partnerOf = S => (S.relations?.spouseIds || []).map(id => S.people?.[id]).find(p => p && p.alive) || null;
export function toggleMotoPillion(S) {
  const r = vcRecordOf(S);
  const bike = r.motorcycle;
  if (!bike) return { ok: false, msg: 'You own no motorcycle to carry anyone on.' };
  if (bike.cat === 'A1' && S.year < 1990)
    return { ok: false, msg: 'A small motorcycle carrying a passenger is not modelled in this era; the machine and the licence shape say no.' };
  const partner = partnerOf(S);
  if (!bike.pillion && !partner)
    return { ok: false, msg: 'There is no partner in your life to ride pillion. The seat stays empty until there is.' };
  bike.pillion = !bike.pillion;
  const msg = bike.pillion
    ? `${partner.name || 'Your partner'} rides pillion on the ${bike.name} now, helmet included in the gear you bought. It is company on the road, and a second person at risk in any accident.`
    : `You ride the ${bike.name} alone again; the pillion seat stays empty.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg };
}
export function canCommuteMotorcycle(S) {
  const bike = vcRecordOf(S).motorcycle;
  return !!(bike && !bike.winterStored && bike.country === S.country && motoLicenceHeld(S)
    && catCovers(motoLicenceHeld(S).cat, bike.cat));
}
/* Accident risk, bounded and named: a monthly chance that rises for
   the young, the new rider, the hard season and a pillion, and
   falls with riding months. It never exceeds 2% a month. */
export function motoAccidentChance(S) {
  const r = vcRecordOf(S);
  const bike = r.motorcycle;
  if (!bike || bike.winterStored) return 0;
  let p = 0.004;
  const age = Number(S.player?.age) || 30;
  if (age < 25) p *= 1.6; else if (age > 65) p *= 1.3;
  if (r.ridingMonths < 12) p *= 1.5; else if (r.ridingMonths > 60) p *= 0.7;
  const w = vcProfile(S.country).winter;
  if (w.months.includes(S.month)) p *= 1 + w.severity * 0.8;
  if (bike.pillion) p *= 1.15;
  if (bike.condition < 50) p *= 1.3;
  return Math.min(0.02, Math.round(p * 100000) / 100000);
}

/* ---- 2. Classic / collector car: a collectible, not a daily car ---- */
export const CLASSIC_CATALOG = [
  { id: 'saloon50', name: 'grand saloon', madeYear: 1958, priceUsd: 110000 },
  { id: 'roadster60', name: 'open-top roadster', madeYear: 1967, priceUsd: 85000 },
  { id: 'coupe70', name: 'grand coupe', madeYear: 1974, priceUsd: 62000 },
  { id: 'hatch80', name: 'hot hatch', madeYear: 1986, priceUsd: 38000 },
  { id: 'sport90', name: 'sports coupe', madeYear: 1994, priceUsd: 74000 },
];
export const CLASSIC_MIN_AGE = 25;
export function classicAvailable(S, row) {
  return S.year - row.madeYear >= CLASSIC_MIN_AGE;
}
const classicCondition = (S, row) => 55 + Math.floor(hash01(`${S.seed}|classic-cond|${row.id}|${S.year}`) * 31);
export function classicStorageMonthly(S, storage) {
  if (storage === 'home') return 0;
  return Math.max(1, round(eraUsdCost(220, S.country, S.year)));
}
export function classicInsuranceMonthly(S, agreedValueLocal) {
  return Math.max(1, round(num(agreedValueLocal) * 0.009 / 12));
}
function homeStorageSpace(S) {
  if (['villa', 'duplex'].includes(String(S.housing?.currentShape || ''))) return true;
  return (S.housing?.properties || []).some(p => p && (p.country || S.country) === S.country
    && !p.rentedOut && (Number(p.parkingM2) || 0) >= 12);
}
export function classicBuyQuote(S, id, storage = 'rented') {
  const r = vcRecordOf(S);
  const row = CLASSIC_CATALOG.find(c => c.id === id);
  if (!row) return { ok: false, msg: 'Choose a classic car from the list first.' };
  if (r.classic)
    return { ok: false, msg: `You already keep the ${r.classic.name}. One collectible at a time is modelled; sell it before buying another.` };
  if (vcMonthIdx(S) < r.classicCooldownUntilIdx)
    return { ok: false, msg: 'You sold a classic recently. The modelled market makes you wait before buying the next one, so flipping collectibles is not a trade here.' };
  if (!classicAvailable(S, row))
    return { ok: false, msg: S.year < row.madeYear
      ? `A ${row.madeYear} ${row.name} has not been built yet in ${S.year}. A classic here is at least ${CLASSIC_MIN_AGE} years old (modelled line), so this one cannot be a classic until ${row.madeYear + CLASSIC_MIN_AGE}.`
      : `A ${row.madeYear} ${row.name} is ${plural(S.year - row.madeYear, 'year', 'years')} old in ${S.year}. A classic here is at least ${CLASSIC_MIN_AGE} years old (modelled line), so this one is just a used car until ${row.madeYear + CLASSIC_MIN_AGE}.` };
  if (storage === 'home' && !homeStorageSpace(S))
    return { ok: false, msg: 'Home storage needs a garage or parking ground of your own, which this home does not have. Rent storage, or buy a home with parking first.' };
  const condition = classicCondition(S, row);
  const price = Math.max(1, round(eraUsdCost(row.priceUsd, S.country, S.year) * (0.8 + condition / 250)));
  const premium = Math.max(1, round(price * 0.05));
  const storageMonthly = classicStorageMonthly(S, storage);
  const insuranceMonthly = classicInsuranceMonthly(S, price);
  const total = price + premium + storageMonthly + insuranceMonthly;
  return { ok: true, id, name: `${row.madeYear} ${row.name}`, madeYear: row.madeYear, condition,
    price, premium, storage, storageMonthly, insuranceMonthly, agreedValue: price, total,
    sentence: `The ${row.madeYear} ${row.name}, condition ${condition} of 100, costs ${money(S, price)} plus a ${money(S, premium)} buyer's premium, ${storage === 'home' ? 'stored at home for nothing' : `${money(S, storageMonthly)} a month of rented storage`} and ${money(S, insuranceMonthly)} a month of agreed-value insurance on an agreed value of ${money(S, price)}: ${money(S, total)} to start (modelled figures). It is a collectible, not a daily car: it cannot take you to work, and most owners lose money after storage and insurance.` };
}
export function buyClassic(S, id, storage = 'rented') {
  const q = classicBuyQuote(S, id, storage);
  if (!q.ok) return q;
  if (num(S.money?.cash) < q.total)
    return { ok: false, msg: `Buying the classic comes to ${money(S, q.total)} in all and you hold ${money(S, num(S.money?.cash))}. Nothing was bought.` };
  const r = vcRecordOf(S);
  walletMove(S, -q.total, `Bought classic car, ${q.name}, premium, storage and agreed-value insurance`, 'money');
  r.classic = { id: nextVcId(S, 'classic'), catalogId: id, name: q.name, madeYear: q.madeYear,
    country: S.country, boughtIdx: vcMonthIdx(S), priceLocal: q.price,
    marketValueLocal: q.price, agreedValueLocal: q.agreedValue, condition: q.condition,
    storage: q.storage, restoration: null, totalCostsLocal: q.total, lastChargedIdx: vcMonthIdx(S) };
  const msg = `You bought the ${q.name} for ${money(S, q.total)} in all (modelled figures). It sits in ${q.storage === 'home' ? 'your own garage' : 'rented storage'} under agreed-value insurance at ${money(S, q.agreedValue)}, named in your estate at its market value, and it is not a car you commute in.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
/* The value path, skewed on purpose: most months drift down a
   little, a rare month jumps. Expected value after storage,
   insurance, premium and sale spread is negative; the test proves
   it over seeds rather than trusting this comment. */
export function classicMonthlyReturn(seed, id, idx) {
  const h = hash01(`${seed}|classic-value|${id}|${idx}`);
  if (h > 0.98) return 0.05 + (h - 0.98) / 0.02 * 0.15;
  return 0.0008 + (h - 0.5) * 0.055;
}
export function classicHoldOutcome(seed, months, startLocal, monthlyCostLocal) {
  let value = startLocal;
  for (let i = 0; i < months; i++) value *= 1 + classicMonthlyReturn(seed, 'ev-check', 24000 + i);
  const sale = value * 0.90;
  return sale - startLocal * 1.05 - monthlyCostLocal * months;
}
export function classicRestoreQuote(S) {
  const c = vcRecordOf(S).classic;
  if (!c) return { ok: false, msg: 'You keep no classic car to restore.' };
  if (c.restoration)
    return { ok: false, msg: `The ${c.name} is already in restoration, with ${plural(c.restoration.monthsLeft, 'month', 'months')} of work left.` };
  if (c.condition >= 95)
    return { ok: false, msg: `The ${c.name} is already at condition ${c.condition} of 100. There is nothing a restoration would honestly add.` };
  const share = 0.18 + (95 - c.condition) / 100 * 0.35;
  const quote = Math.max(1, round(num(c.marketValueLocal) * share));
  const months = Math.max(3, Math.min(9, Math.round(quote / Math.max(1, num(c.marketValueLocal)) * 24)));
  const monthly = Math.floor(quote / months);
  const last = quote - monthly * (months - 1);
  return { ok: true, quote, months, monthly, last,
    sentence: `Restoring the ${c.name} is quoted at ${money(S, quote)} over ${plural(months, 'month', 'months')}, ${money(S, monthly)} a month and ${money(S, last)} in the last month (modelled figures). Old cars hide rust: the final bill can overrun the quote, and the value it adds is modelled below the spend.` };
}
export function startClassicRestoration(S) {
  const q = classicRestoreQuote(S);
  if (!q.ok) return q;
  const c = vcRecordOf(S).classic;
  c.restoration = { quoteLocal: q.quote, months: q.months, monthsLeft: q.months,
    monthlyLocal: q.monthly, lastLocal: q.last, paidLocal: 0, startedIdx: vcMonthIdx(S), lastPaidIdx: 0 };
  const msg = `The ${c.name} went into restoration at a quoted ${money(S, q.quote)} over ${plural(q.months, 'month', 'months')} (modelled figures). Storage and agreed-value insurance keep running while it is in the workshop, and it cannot be sold mid-restoration.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function classicSellQuote(S) {
  const c = vcRecordOf(S).classic;
  if (!c) return { ok: false, msg: 'You keep no classic car to sell.' };
  if (c.restoration)
    return { ok: false, msg: `The ${c.name} is mid-restoration with ${plural(c.restoration.monthsLeft, 'month', 'months')} of work left. Finish it before any sale.` };
  const proceeds = Math.max(1, round(num(c.marketValueLocal) * 0.90));
  const heldMonths = Math.max(0, vcMonthIdx(S) - (Number(c.boughtIdx) || vcMonthIdx(S)));
  return { ok: true, proceeds, heldMonths,
    sentence: `Selling the ${c.name} brings ${money(S, proceeds)}: its ${money(S, c.marketValueLocal)} market value less the sale spread, after ${plural(heldMonths, 'month', 'months')} of storage and agreed-value insurance (modelled figures). The agreed value insured it; it never promised a buyer would pay it.` };
}
export function sellClassic(S) {
  const q = classicSellQuote(S);
  if (!q.ok) return q;
  const r = vcRecordOf(S);
  const name = r.classic.name;
  walletMove(S, q.proceeds, `Sold classic car, ${name}`, 'money');
  r.classic = null;
  r.classicCooldownUntilIdx = vcMonthIdx(S) + 6;
  const msg = `You sold the ${name} for ${money(S, q.proceeds)} after the sale spread (modelled figure). Another classic cannot be bought for 6 months, so collectibles cannot be flipped here.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* ---- 3. Company car: grade offer, benefit in kind, cash alternative ---- */
export function companyCarGrade(S) {
  const job = jobOf(S);
  if (!job) return null;
  const tiers = getCountry(S.country).annualSalaryTiers2026;
  const seniorMonthly = eraSalary(tiers.senior / 12, S.country, S.year);
  const leadMonthly = eraSalary(tiers.lead / 12, S.country, S.year);
  const execMonthly = eraSalary(tiers.exec / 12, S.country, S.year);
  const words = `${job.title || ''} ${job.track || ''}`.toLowerCase();
  const titled = /\b(senior|lead|manager|director|head|principal|partner|chief|executive|consultant)\b/.test(words);
  const gross = monthlyGrossOf(S);
  if (gross >= execMonthly) return 'exec';
  if (gross >= leadMonthly) return 'lead';
  if (gross >= seniorMonthly || (titled && gross >= seniorMonthly * 0.8)) return 'senior';
  return null;
}
const GRADE_LIST_USD = { senior: 42000, lead: 58000, exec: 85000 };
export function bikRateFor(S, fuel) {
  const p = vcProfile(S.country);
  if (fuel !== 'ev') return p.bik;
  /* The electric advantage is era-shaped where it is real: before
     electric company cars exist there is no rate to quote. */
  if (S.year < 2012) return null;
  if (S.country === 'gbr') return S.year < 2020 ? 0.09 : S.year < 2021 ? 0.0 : S.year < 2022 ? 0.01 : 0.02;
  return p.bikEv;
}
function taxOn(S, gross, opts = {}) {
  const pay = computeMonthlyNetPay(Math.max(0, gross), S.country, S.year,
    opts.isCitizen !== false, opts.household || null);
  return pay;
}
export function bikTaxMonthly(S, grossForTax, bikTaxableMonthly, opts = {}) {
  if (!(bikTaxableMonthly > 0)) return 0;
  const base = taxOn(S, grossForTax, opts);
  const withBik = taxOn(S, grossForTax + bikTaxableMonthly, opts);
  let tax = withBik.incomeTax - base.incomeTax;
  if (vcProfile(S.country).bikSocial) tax += withBik.socialSecurity - base.socialSecurity;
  return Math.max(0, round(tax));
}
export function companyCarOffer(S) {
  const r = vcRecordOf(S);
  const job = jobOf(S);
  if (!job) return { ok: false, msg: 'You have no employer, so there is no company car and no cash alternative. Both come with a job at a grade that carries one.' };
  if (r.companyCar && r.companyCar.employer === job.employer)
    return { ok: false, msg: r.companyCar.choice === 'cash'
      ? `You already take the cash alternative from ${job.employer} instead of a company car. End that choice before taking the car.`
      : `You already have the company car from ${job.employer}. It goes back when the job goes.` };
  if (vcMonthIdx(S) < r.companyCooldownUntilIdx)
    return { ok: false, msg: 'You ended a company-car choice recently. The modelled employer makes you wait before choosing again, so the car and the cash cannot be swapped month by month.' };
  const grade = companyCarGrade(S);
  if (!grade)
    return { ok: false, msg: `A company car at ${job.employer} comes with a senior grade or above (modelled grade line). This job does not carry one yet, and no cash alternative is offered either.` };
  if (hash01(`company-car-offer|${job.employer}`) < 0.25)
    return { ok: false, msg: `${job.employer} pays cash only at your grade (modelled employer shape): no company car and no cash alternative come with this job.` };
  const scheme = activeScheme(S);
  if (scheme)
    return { ok: false, msg: `You already use the ${scheme} through ${job.employer}. One employer-funded way to work at a time is modelled, so end that before taking a company car or its cash alternative.` };
  const listPetrol = Math.max(1, round(eraUsdCost(GRADE_LIST_USD[grade], S.country, S.year)));
  const listEv = Math.max(1, round(listPetrol * 1.15));
  const cashAlt = Math.max(1, round(listPetrol * 0.0125));
  return { ok: true, grade, employer: job.employer, listPetrol, listEv, cashAlt,
    evAvailable: bikRateFor(S, 'ev') != null };
}
export function companyCarQuote(S, choice = 'petrol', { privateUse = true, fuelBenefit = false } = {}) {
  const offer = companyCarOffer(S);
  if (!offer.ok) return offer;
  const gross = monthlyGrossOf(S);
  const baseNet = round(taxOn(S, gross).net);
  if (choice === 'cash') {
    const cashNet = round(taxOn(S, gross + offer.cashAlt).net);
    return { ok: true, choice, ...offer, gross, baseNet, netMonthly: cashNet, netGain: cashNet - baseNet,
      sentence: `The cash alternative from ${offer.employer} is ${money(S, offer.cashAlt)} a month added to gross pay and taxed like pay: take-home rises from ${money(S, baseNet)} to ${money(S, cashNet)}, a gain of ${money(S, cashNet - baseNet)} a month at your current pay (modelled figures). It ends when the job ends, exactly as the car would.` };
  }
  const fuel = choice === 'ev' ? 'ev' : 'petrol';
  const rate = bikRateFor(S, fuel);
  if (rate == null)
    return { ok: false, msg: `An electric company car is not modelled in ${S.year}; the modelled electric benefit-in-kind rates start in 2012. The petrol car or the cash alternative are the choices in this era.` };
  const list = fuel === 'ev' ? offer.listEv : offer.listPetrol;
  const bikTaxable = privateUse ? round(list * rate / 12) : 0;
  const fuelTaxable = privateUse && fuelBenefit
    ? Math.max(1, round(eraUsdCost(2400, S.country, S.year) / 12)) : 0;
  const bikTax = bikTaxMonthly(S, gross, bikTaxable + fuelTaxable);
  const cashNet = round(taxOn(S, gross + offer.cashAlt).net);
  return { ok: true, choice: fuel, ...offer, list, rate, privateUse, fuelBenefit,
    bikTaxableMonthly: bikTaxable, fuelTaxableMonthly: fuelTaxable, bikTax,
    gross, baseNet, netMonthly: baseNet - bikTax, cashNetMonthly: cashNet,
    sentence: privateUse
      ? `The ${fuel === 'ev' ? 'electric' : 'petrol'} company car from ${offer.employer} lists at ${money(S, list)}. Private use is a benefit in kind taxed on ${money(S, bikTaxable)} a month (${Math.round(rate * 1000) / 10}% of list price a year, modelled rate)${fuelBenefit ? `, plus ${money(S, fuelTaxable)} a month for employer-paid private fuel` : ''}: take-home falls from ${money(S, baseNet)} to ${money(S, baseNet - bikTax)}, ${money(S, bikTax)} of benefit-in-kind tax a month at your current pay. The cash alternative instead pays ${money(S, cashNet)} take-home. The car, its insurance and its repairs are the employer's; the car goes back when the job goes.`
      : `The ${fuel === 'ev' ? 'electric' : 'petrol'} company car from ${offer.employer} lists at ${money(S, list)} with no private use: no benefit in kind, no benefit-in-kind tax, and no commuting in it either — it is a work tool that stays at work (modelled rule). The cash alternative instead pays ${money(S, cashNet)} take-home against ${money(S, baseNet)} now.` };
}
export function acceptCompanyCar(S, choice = 'petrol', opts = {}) {
  const q = companyCarQuote(S, choice, opts);
  if (!q.ok) return q;
  const r = vcRecordOf(S);
  if (choice === 'cash') {
    r.companyCar = { employer: q.employer, choice: 'cash', cashAltMonthly: q.cashAlt,
      grade: q.grade, sinceIdx: vcMonthIdx(S), country: S.country };
    const msg = `You took the cash alternative from ${q.employer}: ${money(S, q.cashAlt)} a month on gross pay, taxed like pay, worth ${money(S, q.netGain)} a month of take-home at your current pay (modelled figures). It is settled in pay every month and ends with the job.`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg };
  }
  r.companyCar = { employer: q.employer, choice: 'car', fuel: q.choice, listPriceLocal: q.list,
    bikRate: q.rate, privateUse: q.privateUse, fuelBenefit: q.fuelBenefit,
    cashAltMonthly: q.cashAlt, grade: q.grade, sinceIdx: vcMonthIdx(S), country: S.country };
  const msg = q.privateUse
    ? `You took the ${q.choice === 'ev' ? 'electric' : 'petrol'} company car from ${q.employer}, list price ${money(S, q.list)}. Benefit-in-kind tax of ${money(S, q.bikTax)} a month at your current pay is settled in pay${q.fuelBenefit ? ', private fuel included in the benefit' : ''}; the car goes back when the job goes (modelled figures).`
    : `You took the ${q.choice === 'ev' ? 'electric' : 'petrol'} company car from ${q.employer} with no private use: no benefit-in-kind tax, and no commuting in it (modelled rule). It goes back when the job goes.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function toggleCompanyFuelBenefit(S) {
  const r = vcRecordOf(S);
  const cc = r.companyCar;
  if (!cc || cc.choice !== 'car' || !cc.privateUse)
    return { ok: false, msg: 'Private fuel from the employer only exists beside a company car you may use privately.' };
  cc.fuelBenefit = !cc.fuelBenefit;
  const msg = cc.fuelBenefit
    ? 'Your employer now pays for private fuel too. It is a second benefit in kind, taxed in pay every month (modelled figure).'
    : 'You pay for your own private fuel again, and the fuel benefit in kind leaves your pay (modelled figure).';
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function endCompanyCarChoice(S) {
  const r = vcRecordOf(S);
  const cc = r.companyCar;
  if (!cc) return { ok: false, msg: 'You have no company car or cash alternative to end.' };
  const was = cc.choice === 'cash' ? 'cash alternative' : 'company car';
  r.companyCar = null;
  r.companyCooldownUntilIdx = vcMonthIdx(S) + 12;
  if (S.career?.job?.commute?.mode === 'company_car') S.career.job.commute = null;
  const msg = `You gave up the ${was} from ${cc.employer}. The choice cannot be remade for 12 months, so the car and the cash cannot be swapped month by month (modelled rule).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function companyCarActive(S) {
  const cc = vcRecordOf(S).companyCar;
  const job = jobOf(S);
  return !!(cc && cc.choice === 'car' && job && cc.employer === job.employer && cc.country === S.country);
}
export function canCommuteCompanyCar(S) {
  const cc = vcRecordOf(S).companyCar;
  return !!(companyCarActive(S) && cc.privateUse && !banned(S)
    && S.drivingLicence?.valid && (Number(S.drivingLicence.expiresYear) || 0) > S.year
    && (S.drivingLicence.country || S.homeCountry || S.country) === S.country);
}

/* ---- 4. Commute schemes: season-ticket loan, cycle-to-work, employer pass ---- */
export function activeScheme(S) {
  const r = vcRecordOf(S);
  if (r.seasonLoan || r.seasonTicket) return 'season ticket';
  if (r.cycleScheme && !r.cycleScheme.owned) return 'cycle-to-work scheme';
  if (r.transitPass) return 'employer transit pass';
  if (r.companyCar) return r.companyCar.choice === 'cash' ? 'company-car cash alternative' : 'company car';
  return null;
}
function schemeGate(S, kind) {
  const p = vcProfile(S.country);
  const job = jobOf(S);
  if (!job) return { ok: false, msg: 'Employer commute schemes come with a job. You have no employer to run one.' };
  const from = kind === 'season' ? p.seasonFrom : kind === 'cycle' ? p.cycleFrom : p.transitFrom;
  const name = kind === 'season' ? 'interest-free season-ticket loan'
    : kind === 'cycle' ? 'cycle-to-work salary sacrifice' : 'employer transit pass';
  if (!from)
    return { ok: false, msg: `No ${name} is modelled in ${countryNameInSentence(S.country)}. The monthly pass and pay-per-ride are the choices here.` };
  if (S.year < from)
    return { ok: false, msg: `The ${name} does not reach ordinary staff in ${countryNameInSentence(S.country)} in ${S.year}; the modelled start is ${from}.` };
  const active = activeScheme(S);
  if (active)
    return { ok: false, msg: `You already use the ${active}. One employer-funded way to work at a time is modelled, so schemes cannot stack a second saving on the same journey.` };
  return { ok: true, job, from };
}
export function seasonTicketPrice(S) {
  return Math.max(1, round(transportPassMonthly(S) * 10.5));
}
export function seasonLoanQuote(S) {
  const gate = schemeGate(S, 'season');
  if (!gate.ok) return gate;
  const r = vcRecordOf(S);
  if (vcMonthIdx(S) < r.seasonCooldownUntilIdx)
    return { ok: false, msg: 'Your last season ticket is still running. A new loan waits until it ends, so tickets cannot be stacked.' };
  const total = seasonTicketPrice(S);
  const monthly = Math.floor(total / 12);
  const last = total - monthly * 11;
  return { ok: true, total, monthly, last, months: 12, employer: gate.job.employer,
    sentence: `${gate.job.employer} lends you ${money(S, total)} interest-free for a 12-month season ticket, repaid from pay at ${money(S, monthly)} a month and ${money(S, last)} in the last month: ${money(S, total)} in all, no interest (modelled figures). The ticket replaces the monthly pass and the basket's transport part while it runs. Leave the job and the whole remaining balance falls due at once.` };
}
export function takeSeasonLoan(S) {
  const q = seasonLoanQuote(S);
  if (!q.ok) return q;
  const r = vcRecordOf(S);
  r.seasonLoan = { employer: q.employer, totalLocal: q.total, balanceLocal: q.total,
    monthlyLocal: q.monthly, lastLocal: q.last, months: 12, paidCount: 0,
    startedIdx: vcMonthIdx(S), lastDeductIdx: 0, country: S.country };
  r.seasonTicket = { startedIdx: vcMonthIdx(S), expiresIdx: vcMonthIdx(S) + 12, country: S.country };
  if (transportPassActive(S)) S.transportMode = 'ride';
  const msg = `You took the interest-free season-ticket loan from ${q.employer}: ${money(S, q.total)} for a 12-month ticket, ${money(S, q.monthly)} a month from pay and ${money(S, q.last)} in the last month (modelled figures). The monthly pass is given up while the ticket runs, so the journey is never charged twice.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function seasonTicketActive(S) {
  const t = vcRecordOf(S).seasonTicket;
  return !!(t && t.country === S.country && vcMonthIdx(S) < (Number(t.expiresIdx) || 0));
}
export const CYCLE_BIKE_USD = 1200;
export function cycleSchemeQuote(S) {
  const gate = schemeGate(S, 'cycle');
  if (!gate.ok) return gate;
  const r = vcRecordOf(S);
  if (vcMonthIdx(S) < r.cycleCooldownUntilIdx)
    return { ok: false, msg: 'Your last cycle-to-work scheme ended recently. The modelled employer makes you wait before the next one, so bicycles cannot be harvested for the tax saving.' };
  const gross = monthlyGrossOf(S);
  const price = Math.max(1, round(eraUsdCost(CYCLE_BIKE_USD, S.country, S.year)));
  const monthly = Math.floor(price / 12);
  const last = price - monthly * 11;
  if (gross <= 0 || monthly > gross * 0.25)
    return { ok: false, msg: `The salary sacrifice of ${money(S, monthly)} a month is more than a quarter of your gross pay, so the modelled scheme refuses it. A cheaper bicycle or higher pay is the way in.` };
  const savingMonthly = round(taxOn(S, gross).incomeTax + taxOn(S, gross).socialSecurity
    - taxOn(S, gross - monthly).incomeTax - taxOn(S, gross - monthly).socialSecurity);
  const ownershipFee = Math.max(1, round(price * 0.03));
  return { ok: true, price, monthly, last, months: 12, savingMonthly, ownershipFee,
    employer: gate.job.employer,
    sentence: `Cycle-to-work through ${gate.job.employer}: a ${money(S, price)} bicycle hired by salary sacrifice of ${money(S, monthly)} a month for 12 months, ${money(S, last)} in the last month, taken from gross pay before tax. At your current pay the tax and social saving is ${money(S, savingMonthly)} a month, exactly the tax on the sacrificed pay and no more (modelled figures). After the last sacrifice a ${money(S, ownershipFee)} ownership fee makes the bicycle yours. Leave early and the remaining balance falls due at once.` };
}
export function takeCycleScheme(S) {
  const q = cycleSchemeQuote(S);
  if (!q.ok) return q;
  const r = vcRecordOf(S);
  r.cycleScheme = { employer: q.employer, bikePriceLocal: q.price, monthlyLocal: q.monthly,
    lastLocal: q.last, months: 12, paidCount: 0, sacrificedLocal: 0, taxSavingLocal: 0,
    ownershipFeeLocal: q.ownershipFee, owned: false, startedIdx: vcMonthIdx(S),
    lastDeductIdx: 0, country: S.country, valueLocal: q.price };
  const msg = `You joined cycle-to-work through ${q.employer}: ${money(S, q.monthly)} a month of salary sacrifice for 12 months hires the ${money(S, q.price)} bicycle, saving ${money(S, q.savingMonthly)} a month of tax at your current pay (modelled figures). It is the employer's bicycle until the ownership fee is paid.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function canCommuteCycle(S) {
  const cy = vcRecordOf(S).cycleScheme;
  return !!(cy && cy.country === S.country && (cy.owned
    || (jobOf(S) && cy.employer === jobOf(S).employer)));
}
export function transitPassQuote(S) {
  const gate = schemeGate(S, 'transit');
  if (!gate.ok) return gate;
  const p = vcProfile(S.country);
  const value = transportPassMonthly(S);
  const playerShare = Math.max(0, round(value * (1 - p.transitShare)));
  return { ok: true, value, playerShare, share: p.transitShare, employer: gate.job.employer,
    sentence: `${gate.job.employer} carries ${Math.round(p.transitShare * 100)}% of your ${money(S, value)} monthly transit pass (modelled share); your share is ${money(S, playerShare)} a month, charged monthly, and the pass replaces the basket's transport part so the journey is never charged twice. It ends when the job ends.` };
}
export function takeTransitPass(S) {
  const q = transitPassQuote(S);
  if (!q.ok) return q;
  const r = vcRecordOf(S);
  r.transitPass = { employer: q.employer, valueLocal: q.value, playerShareLocal: q.playerShare,
    share: q.share, sinceIdx: vcMonthIdx(S), lastChargedIdx: 0, country: S.country };
  if (transportPassActive(S)) S.transportMode = 'ride';
  const msg = `You took the employer transit pass from ${q.employer}: the firm carries ${Math.round(q.share * 100)}% of the ${money(S, q.value)} pass and your ${money(S, q.playerShare)} share is charged monthly (modelled figures). The monthly pass of your own is given up, so the journey is never charged twice.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function endTransitPass(S) {
  const r = vcRecordOf(S);
  if (!r.transitPass) return { ok: false, msg: 'You hold no employer transit pass to end.' };
  const employer = r.transitPass.employer;
  r.transitPass = null;
  const msg = `You gave up the employer transit pass from ${employer}. Your own monthly pass or pay-per-ride carries the journey from here.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function employerTransitActive(S) {
  const t = vcRecordOf(S).transitPass;
  const job = jobOf(S);
  return !!(t && job && t.employer === job.employer && t.country === S.country);
}
/* The basket's transport part is replaced, never doubled: a season
   ticket, an employer pass, a company car used privately, or a
   motorcycle commute each replace it, the way a usable car and the
   monthly pass already do. */
export function vcReplacesBasketTransport(S) {
  if (seasonTicketActive(S) || employerTransitActive(S)) return true;
  const cc = vcRecordOf(S).companyCar;
  if (companyCarActive(S) && cc.privateUse) return true;
  if (S.career?.employed && S.career?.job?.commute?.mode === 'motorcycle' && canCommuteMotorcycle(S)) return true;
  if (S.career?.employed && S.career?.job?.commute?.mode === 'cycle' && canCommuteCycle(S)) return true;
  return false;
}

/* ---- Pay settlement: one plan, quoted and charged identically ----
   The salary block of the monthly settlement asks for this plan on
   the month's actual gross, taxes grossForTax through the one
   payslip calculation, then subtracts bikTax and seasonDeduction
   from take-home. Cycle sacrifice leaves gross before tax, the
   cash alternative joins gross before tax, benefit in kind is
   taxed but never paid as cash, and the season loan is repaid
   after tax. applyPayPlan stamps the records so a month can never
   deduct twice. */
export function vcPayPlan(S, gross, opts = {}) {
  const r = vcRecordOf(S);
  const job = jobOf(S);
  const now = vcMonthIdx(S);
  const plan = { grossBase: round(gross), cycleSacrifice: 0, cycleTaxSaving: 0,
    cashAlt: 0, grossForTax: round(gross), bikTaxableMonthly: 0, bikTax: 0,
    seasonDeduction: 0, ownershipFee: 0, labels: [] };
  if (!job) return plan;
  const cy = r.cycleScheme;
  if (cy && !cy.owned && cy.employer === job.employer && cy.lastDeductIdx !== now
      && cy.paidCount < cy.months) {
    plan.cycleSacrifice = cy.paidCount === cy.months - 1 ? cy.lastLocal : cy.monthlyLocal;
    plan.cycleSacrifice = Math.min(plan.cycleSacrifice, Math.max(0, plan.grossBase));
    const before = taxOn(S, plan.grossBase, opts);
    const after = taxOn(S, plan.grossBase - plan.cycleSacrifice, opts);
    plan.cycleTaxSaving = Math.max(0, round(before.incomeTax + before.socialSecurity
      - after.incomeTax - after.socialSecurity));
    if (cy.paidCount === cy.months - 1) plan.ownershipFee = cy.ownershipFeeLocal;
    plan.labels.push(`Cycle-to-work salary sacrifice ${money(S, plan.cycleSacrifice)}, saving ${money(S, plan.cycleTaxSaving)} of tax (modelled)`);
  }
  const cc = r.companyCar;
  if (cc && cc.employer === job.employer && cc.country === S.country) {
    if (cc.choice === 'cash') {
      plan.cashAlt = cc.cashAltMonthly;
      plan.labels.push(`Company-car cash alternative ${money(S, plan.cashAlt)} on gross pay (modelled)`);
    } else if (cc.privateUse) {
      plan.bikTaxableMonthly = round(num(cc.listPriceLocal) * num(cc.bikRate) / 12)
        + (cc.fuelBenefit ? Math.max(1, round(eraUsdCost(2400, S.country, S.year) / 12)) : 0);
    }
  }
  plan.grossForTax = Math.max(0, plan.grossBase - plan.cycleSacrifice + plan.cashAlt);
  plan.bikTax = bikTaxMonthly(S, plan.grossForTax, plan.bikTaxableMonthly, opts);
  if (plan.bikTax > 0)
    plan.labels.push(`Benefit-in-kind tax on the company car ${money(S, plan.bikTax)} (modelled rate)`);
  const sl = r.seasonLoan;
  if (sl && sl.employer === job.employer && sl.lastDeductIdx !== now && sl.balanceLocal > 0) {
    const due = sl.paidCount === sl.months - 1 ? sl.lastLocal : sl.monthlyLocal;
    plan.seasonDeduction = Math.min(due, sl.balanceLocal);
    plan.labels.push(`Season-ticket loan repayment ${money(S, plan.seasonDeduction)}, interest-free (modelled)`);
  }
  return plan;
}
export function applyVcPayPlan(S, plan) {
  const r = vcRecordOf(S);
  const now = vcMonthIdx(S);
  const cy = r.cycleScheme;
  if (plan.cycleSacrifice > 0 && cy && !cy.owned && cy.lastDeductIdx !== now) {
    cy.lastDeductIdx = now;
    cy.paidCount += 1;
    cy.sacrificedLocal = round(cy.sacrificedLocal + plan.cycleSacrifice);
    cy.taxSavingLocal = round(cy.taxSavingLocal + plan.cycleTaxSaving);
    if (cy.paidCount >= cy.months) {
      cy.owned = true;
      r.cycleCooldownUntilIdx = now + 12;
      recordJournal(S, `The last cycle-to-work sacrifice landed: ${money(S, cy.sacrificedLocal)} of gross pay sacrificed over 12 months, ${money(S, cy.taxSavingLocal)} of tax saved in all, and the ${money(S, plan.ownershipFee)} ownership fee in this pay makes the bicycle yours (modelled figures).`, 'money');
    }
  }
  const sl = r.seasonLoan;
  if (plan.seasonDeduction > 0 && sl && sl.lastDeductIdx !== now) {
    sl.lastDeductIdx = now;
    sl.paidCount += 1;
    sl.balanceLocal = Math.max(0, round(sl.balanceLocal - plan.seasonDeduction));
    if (sl.balanceLocal <= 0) {
      r.seasonLoan = null;
      recordJournal(S, `The season-ticket loan is repaid in full, interest-free as promised (modelled scheme). The ticket runs to its end and nothing more is owed.`, 'money');
    }
  }
  return plan;
}

/* ---- Monthly tick ---- */
export function tickVehiclesCommute(S) {
  if (!S || (Number(S.player?.age) || 0) < 14) return;
  const r = vcRecordOf(S);
  const now = vcMonthIdx(S);
  const job = jobOf(S);

  /* Training months pass; the test waits for the player. */
  const t = r.motoTraining;
  if (t && t.monthsLeft > 0 && t.lastTickIdx !== now) {
    t.lastTickIdx = now;
    t.monthsLeft -= 1;
    if (t.monthsLeft <= 0)
      recordJournal(S, `Motorcycle training for the ${MOTO_CATS[t.cat].label} licence is done. The test is waiting on the Cars screen, at ${money(S, t.testFeeLocal)} a sitting (modelled figure).`, 'life');
  }

  /* Motorcycle running costs, wear, value and bounded accident risk. */
  const bike = r.motorcycle;
  if (bike && bike.lastChargedIdx !== now) {
    bike.lastChargedIdx = now;
    const q = motoMonthlyQuote(S, bike);
    if (q.total > 0) {
      walletMove(S, -q.total, `Motorcycle fuel, maintenance and insurance, ${bike.name}`, 'money');
      bike.totalCostsLocal = round(num(bike.totalCostsLocal) + q.total);
    }
    if (!bike.winterStored) {
      r.ridingMonths += 1;
      bike.condition = Math.max(20, Math.round((bike.condition - 0.4) * 10) / 10);
      bike.valueLocal = Math.max(1, round(bike.valueLocal * 0.994));
      const p = motoAccidentChance(S);
      if (hash01(`${S.seed}|moto-accident|${bike.id}|${now}`) < p) {
        const sevRoll = hash01(`${S.seed}|moto-severity|${bike.id}|${now}`);
        const severity = sevRoll > 0.85 ? 'serious' : sevRoll > 0.45 ? 'moderate' : 'minor';
        const repair = Math.max(1, round(bike.valueLocal * (severity === 'serious' ? 0.3 : severity === 'moderate' ? 0.15 : 0.06)));
        const excess = Math.max(1, round(repair * 0.15));
        walletMove(S, -excess, `Motorcycle accident excess, ${bike.name}`, 'money');
        bike.condition = Math.max(15, bike.condition - (severity === 'serious' ? 25 : severity === 'moderate' ? 12 : 5));
        bike.valueLocal = Math.max(1, round(bike.valueLocal * (severity === 'serious' ? 0.8 : 0.92)));
        const healthHit = severity === 'serious' ? 10 : severity === 'moderate' ? 5 : 2;
        if (S.player?.vitals) {
          S.player.vitals.health = Math.max(1, (Number(S.player.vitals.health) || 70) - healthHit);
          S.player.vitals.stress = Math.min(100, (Number(S.player.vitals.stress) || 30) + 4);
        }
        const partner = bike.pillion ? partnerOf(S) : null;
        if (partner?.vitals)
          partner.vitals.health = Math.max(1, (Number(partner.vitals.health) || 70) - Math.ceil(healthHit / 2));
        r.motoAccidents.push({ idx: now, severity, repairLocal: repair, excessLocal: excess, insured: true, pillion: !!bike.pillion });
        recordJournal(S, `You came off the ${bike.name} in a ${severity} accident${partner ? ` with ${partner.name || 'your partner'} riding pillion` : ''}. Repairs came to ${money(S, repair)}; insurance carried all but your ${money(S, excess)} excess, and your health took the rest (modelled figures). The gear you bought with the bike is why it was not worse.`, 'health');
      } else if (bike.pillion && partnerOf(S) && S.player?.vitals) {
        S.player.vitals.happiness = Math.min(88, (Number(S.player.vitals.happiness) || 65) + 1);
      }
      if (S.month === 12)
        recordJournal(S, `A year on the ${bike.name}: about ${money(S, q.total)} a month in fuel, maintenance and insurance, ${plural(r.ridingMonths, 'riding month', 'riding months')} of experience in all, and the bike is worth about ${money(S, bike.valueLocal)} (modelled figures).`, 'money');
    }
  }

  /* Classic: storage, agreed-value insurance, value path, restoration. */
  const c = r.classic;
  if (c && c.lastChargedIdx !== now) {
    c.lastChargedIdx = now;
    const storage = classicStorageMonthly(S, c.storage);
    const insurance = classicInsuranceMonthly(S, c.agreedValueLocal);
    if (storage + insurance > 0) {
      walletMove(S, -(storage + insurance),
        `Classic car storage and agreed-value insurance, ${c.name}`, 'money');
      c.totalCostsLocal = round(num(c.totalCostsLocal) + storage + insurance);
    }
    c.marketValueLocal = Math.max(1, round(c.marketValueLocal * (1 + classicMonthlyReturn(S.seed, c.id, now))));
    if (S.month === 1) {
      c.agreedValueLocal = c.marketValueLocal;
      recordJournal(S, `The agreed value on the ${c.name} was re-set to its ${money(S, c.agreedValueLocal)} market value for the year ahead (modelled figure). Agreed value insures the car; it never promises a buyer.`, 'money');
    }
    const rest = c.restoration;
    if (rest && rest.lastPaidIdx !== now) {
      rest.lastPaidIdx = now;
      const due = rest.monthsLeft === 1 ? rest.lastLocal : rest.monthlyLocal;
      walletMove(S, -due, `Classic car restoration instalment, ${c.name}`, 'money');
      rest.paidLocal = round(rest.paidLocal + due);
      c.totalCostsLocal = round(num(c.totalCostsLocal) + due);
      rest.monthsLeft -= 1;
      if (rest.monthsLeft <= 0) {
        const overRoll = hash01(`${S.seed}|classic-overrun|${c.id}|${rest.startedIdx}`);
        const overrun = overRoll < 0.4
          ? Math.max(1, round(rest.quoteLocal * (0.10 + overRoll / 0.4 * 0.30))) : 0;
        if (overrun > 0) {
          walletMove(S, -overrun, `Classic car restoration overrun, ${c.name}`, 'money');
          c.totalCostsLocal = round(num(c.totalCostsLocal) + overrun);
        }
        const spent = rest.paidLocal + overrun;
        const uplift = round(spent * 0.6);
        c.marketValueLocal = Math.max(1, round(c.marketValueLocal + uplift));
        c.condition = Math.min(98, c.condition + 25);
        c.restoration = null;
        recordJournal(S, overrun > 0
          ? `Restoration of the ${c.name} finished at ${money(S, spent)} against the ${money(S, rest.quoteLocal)} quote: hidden rust added a ${money(S, overrun)} overrun, charged in full (modelled figures). The car is worth about ${money(S, c.marketValueLocal)} now, less than the spend added, as restorations usually are.`
          : `Restoration of the ${c.name} finished on its ${money(S, rest.quoteLocal)} quote with no overrun (modelled figures). The car is worth about ${money(S, c.marketValueLocal)} now, less than the spend added, as restorations usually are.`, 'money');
      }
    }
    if (S.month === 12)
      recordJournal(S, `A year keeping the ${c.name}: ${money(S, storage + insurance)} a month in storage and agreed-value insurance, market value about ${money(S, c.marketValueLocal)} against ${money(S, c.priceLocal)} paid (modelled figures).`, 'money');
  }

  /* Company car and cash alternative go back with the job. */
  const cc = r.companyCar;
  if (cc && (!job || cc.employer !== job.employer)) {
    r.companyCar = null;
    if (S.career?.job?.commute?.mode === 'company_car') S.career.job.commute = null;
    recordJournal(S, cc.choice === 'cash'
      ? `The cash alternative from ${cc.employer} ended with the job. Nothing is owed either way; it was pay, and the pay has stopped.`
      : `The company car went back to ${cc.employer} with the job, keys, insurance and all. It was never yours, which was the point and the catch.`, 'career');
  }

  /* Season loan: leaving makes the balance due; the ticket runs on. */
  const sl = r.seasonLoan;
  if (sl && (!job || sl.employer !== job.employer)) {
    const due = sl.balanceLocal;
    walletMove(S, -due, `Season-ticket loan balance due on leaving ${sl.employer}`, 'money');
    r.seasonLoan = null;
    r.seasonCooldownUntilIdx = r.seasonTicket ? r.seasonTicket.expiresIdx : now;
    recordJournal(S, `Leaving ${sl.employer} made the season-ticket loan balance fall due at once: ${money(S, due)} charged in full, interest-free to the end (modelled scheme). The ticket itself runs to its expiry; you have paid for it now.`, 'money');
  }
  if (r.seasonTicket && now >= r.seasonTicket.expiresIdx) {
    r.seasonTicket = null;
    recordJournal(S, 'Your season ticket expired. The monthly pass or pay-per-ride carries the journey from here, or a new loan where your employer offers one.', 'money');
  }

  /* Cycle scheme: leaving makes the balance due and transfers ownership. */
  const cy = r.cycleScheme;
  if (cy && !cy.owned && (!job || cy.employer !== job.employer)) {
    const remaining = Math.max(0, round(cy.bikePriceLocal - cy.sacrificedLocal));
    const due = remaining + cy.ownershipFeeLocal;
    walletMove(S, -due, `Cycle-to-work balance and ownership fee on leaving ${cy.employer}`, 'money');
    cy.sacrificedLocal = round(cy.sacrificedLocal + remaining);
    cy.owned = true;
    r.cycleCooldownUntilIdx = now + 12;
    recordJournal(S, `Leaving ${cy.employer} made the cycle-to-work balance fall due: ${money(S, remaining)} of remaining hire plus the ${money(S, cy.ownershipFeeLocal)} ownership fee, ${money(S, due)} charged in full (modelled figures). The bicycle is yours; the tax saving stays only on the pay you actually sacrificed.`, 'money');
  }
  if (cy && cy.owned) cy.valueLocal = Math.max(1, round(num(cy.valueLocal) * 0.995));

  /* Employer transit pass: your share monthly, ends with the job. */
  const tp = r.transitPass;
  if (tp) {
    if (!job || tp.employer !== job.employer) {
      r.transitPass = null;
      recordJournal(S, `The employer transit pass from ${tp.employer} ended with the job. Your own monthly pass or pay-per-ride carries the journey from here.`, 'career');
    } else if (tp.lastChargedIdx !== now) {
      tp.lastChargedIdx = now;
      const value = transportPassMonthly(S);
      const share = Math.max(0, round(value * (1 - num(tp.share))));
      tp.valueLocal = value;
      tp.playerShareLocal = share;
      if (share > 0) walletMove(S, -share, `Your share of the employer transit pass, ${tp.employer}`, 'money');
    }
  }
}

/* ---- The Cars-screen panel ---- */
export function renderVehiclesCommuteHtml(S) {
  const r = vcRecordOf(S);
  const p = vcProfile(S.country);
  const line = t => `<div class="muted ui-mb-2">${t}</div>`;
  const buttons = [];
  let html = line(esc(`Motorcycles, classic cars, company cars and commute schemes in ${countryNameInSentence(S.country)} (modelled figures). ${p.note}`));

  /* Motorcycle */
  const held = motoLicenceHeld(S);
  const bike = r.motorcycle;
  if (bike) {
    const q = motoMonthlyQuote(S, bike);
    const w = p.winter;
    html += line(esc(`Your ${bike.name}: worth about ${money(S, bike.valueLocal)}, condition ${Math.round(bike.condition)} of 100, ${plural(r.ridingMonths, 'riding month', 'riding months')} of experience. Running it is ${money(S, q.total)} a month — fuel ${money(S, q.fuel)}, maintenance ${money(S, q.maint)}, insurance ${money(S, q.insurance)}${q.loading > 1 ? ` (premium loaded x${q.loading} for age or a recent accident)` : ''} (modelled figures).${bike.winterStored ? ' It is laid up for the hard season: no fuel and no riding risk.' : w.months.includes(S.month) ? ` This is the ${w.label} season here, when accident risk runs highest.` : ''}${bike.pillion ? ' Your partner rides pillion.' : ''} Monthly accident risk right now is about ${(motoAccidentChance(S) * 100).toFixed(1)}% (modelled, bounded).`));
    const sell = motoSellQuote(S);
    buttons.push(`<button class="btn btn-sm" data-action="vc-moto-sell">Sell the motorcycle · ${esc(money(S, sell.proceeds))}</button>`);
    buttons.push(`<button class="btn btn-sm" data-action="vc-moto-winter">${bike.winterStored ? 'Put the motorcycle back on the road' : 'Lay the motorcycle up for the hard season'}</button>`);
    buttons.push(`<button class="btn btn-sm" data-action="vc-moto-pillion">${bike.pillion ? 'Ride alone again' : 'Carry your partner pillion'}</button>`);
  } else if (held) {
    html += line(esc(`You hold the ${MOTO_CATS[held.cat].label} licence, valid to ${held.expiresYear}.`));
    for (const cat of CAT_ORDER) {
      if (!catCovers(held.cat, cat)) continue;
      const q = motoBuyQuote(S, cat);
      if (q.ok) {
        html += line(esc(q.sentence));
        buttons.push(`<button class="btn btn-sm btn-primary" data-action="vc-moto-buy" data-cat="${cat}" ${num(S.money?.cash) >= q.total ? '' : 'disabled'}>Buy the ${esc(q.name)} · ${esc(money(S, q.total))} in all</button>`);
      }
    }
  }
  if (!bike) {
    const test = motoTestQuote(S);
    if (r.motoTraining && test.ok) {
      html += line(esc(test.sentence));
      buttons.push(`<button class="btn btn-sm btn-primary" data-action="vc-moto-test">Sit the motorcycle test · ${esc(money(S, test.fee))}</button>`);
    } else if (r.motoTraining) html += line(esc(test.msg));
    else {
      for (const cat of CAT_ORDER) {
        if (held && catCovers(held.cat, cat)) continue;
        const q = motoTrainingQuote(S, cat);
        if (q.ok) {
          html += line(esc(q.sentence));
          buttons.push(`<button class="btn btn-sm" data-action="vc-moto-train" data-cat="${cat}" ${num(S.money?.cash) >= q.training ? '' : 'disabled'}>Train for the ${esc(MOTO_CATS[cat].label)} licence · ${esc(money(S, q.training))}</button>`);
        } else if (cat === 'A1' || (cat === 'A' && !held)) html += line(esc(q.msg));
      }
    }
  }

  /* Classic car */
  const c = r.classic;
  if (c) {
    const storage = classicStorageMonthly(S, c.storage);
    const insurance = classicInsuranceMonthly(S, c.agreedValueLocal);
    html += line(esc(`Your classic car: the ${c.name}, condition ${Math.round(c.condition)} of 100, market value about ${money(S, c.marketValueLocal)} against ${money(S, c.priceLocal)} paid, agreed-value insurance at ${money(S, c.agreedValueLocal)}. Keeping it is ${money(S, storage + insurance)} a month — ${c.storage === 'home' ? 'stored at home' : `rented storage ${money(S, storage)}`}, agreed-value insurance ${money(S, insurance)} (modelled figures). It is named in your estate at market value and cannot take you to work.${c.restoration ? ` Restoration has ${plural(c.restoration.monthsLeft, 'month', 'months')} left.` : ''}`));
    const rest = classicRestoreQuote(S);
    if (rest.ok) {
      html += line(esc(rest.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="vc-classic-restore">Restore the classic · quoted ${esc(money(S, rest.quote))}</button>`);
    }
    const sell = classicSellQuote(S);
    if (sell.ok) {
      html += line(esc(sell.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="vc-classic-sell">Sell the classic car · ${esc(money(S, sell.proceeds))}</button>`);
    } else html += line(esc(sell.msg));
  } else {
    for (const row of CLASSIC_CATALOG) {
      if (!classicAvailable(S, row)) continue;
      const q = classicBuyQuote(S, row.id, 'rented');
      if (!q.ok) { html += line(esc(q.msg)); break; }
      html += line(esc(q.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="vc-classic-buy" data-id="${row.id}" data-storage="rented" ${num(S.money?.cash) >= q.total ? '' : 'disabled'}>Buy the ${esc(q.name)} · ${esc(money(S, q.total))} to start</button>`);
      const home = classicBuyQuote(S, row.id, 'home');
      if (home.ok)
        buttons.push(`<button class="btn btn-sm" data-action="vc-classic-buy" data-id="${row.id}" data-storage="home" ${num(S.money?.cash) >= home.total ? '' : 'disabled'}>Buy and store at home · ${esc(money(S, home.total))} to start</button>`);
    }
    if (!CLASSIC_CATALOG.some(row => classicAvailable(S, row)))
      html += line(esc(`No car is ${CLASSIC_MIN_AGE} years old yet in ${S.year} in this model, so there is no classic car to buy. The first modelled classic arrives in ${1958 + CLASSIC_MIN_AGE}.`));
  }

  /* Company car */
  const cc = r.companyCar;
  if (cc) {
    if (cc.choice === 'cash') {
      html += line(esc(`You take the cash alternative from ${cc.employer}: ${money(S, cc.cashAltMonthly)} a month on gross pay, taxed like pay and settled in pay (modelled figures). It ends with the job.`));
    } else {
      const plan = vcPayPlan(S, monthlyGrossOf(S));
      html += line(esc(`Your ${cc.fuel === 'ev' ? 'electric' : 'petrol'} company car from ${cc.employer} lists at ${money(S, cc.listPriceLocal)}.${cc.privateUse ? ` Private use is a benefit in kind: ${money(S, plan.bikTax)} of benefit-in-kind tax a month at your current pay${cc.fuelBenefit ? ', private fuel included' : ''}, settled in pay (modelled rate).` : ' No private use: no benefit-in-kind tax, and no commuting in it.'} The car goes back when the job goes.`));
      if (cc.privateUse)
        buttons.push(`<button class="btn btn-sm" data-action="vc-company-fuel">${cc.fuelBenefit ? 'Pay for your own private fuel' : 'Employer pays private fuel (taxed benefit)'}</button>`);
    }
    buttons.push(`<button class="btn btn-sm" data-action="vc-company-end">Give up the ${cc.choice === 'cash' ? 'cash alternative' : 'company car'}</button>`);
  } else {
    const petrol = companyCarQuote(S, 'petrol');
    if (petrol.ok) {
      html += line(esc(petrol.sentence));
      buttons.push(`<button class="btn btn-sm btn-primary" data-action="vc-company-accept" data-kind="petrol">Take the petrol company car</button>`);
      const ev = companyCarQuote(S, 'ev');
      if (ev.ok) {
        html += line(esc(ev.sentence));
        buttons.push(`<button class="btn btn-sm btn-primary" data-action="vc-company-accept" data-kind="ev">Take the electric company car</button>`);
      } else html += line(esc(ev.msg));
      const noPrivate = companyCarQuote(S, 'petrol', { privateUse: false });
      if (noPrivate.ok) {
        html += line(esc(noPrivate.sentence));
        buttons.push(`<button class="btn btn-sm" data-action="vc-company-accept" data-kind="petrol-noprivate">Take the car with no private use</button>`);
      }
      const cash = companyCarQuote(S, 'cash');
      if (cash.ok) {
        html += line(esc(cash.sentence));
        buttons.push(`<button class="btn btn-sm" data-action="vc-company-accept" data-kind="cash">Take the cash alternative · ${esc(money(S, cash.cashAlt))}/mo gross</button>`);
      }
    } else html += line(esc(petrol.msg));
  }

  /* Commute schemes */
  if (r.seasonLoan || r.seasonTicket) {
    html += line(esc(r.seasonLoan
      ? `Season ticket through ${r.seasonLoan.employer}: ${money(S, r.seasonLoan.balanceLocal)} of the interest-free loan still owed, ${money(S, r.seasonLoan.monthlyLocal)} a month from pay (modelled figures). Leaving makes the balance fall due at once.`
      : 'Your season ticket runs to its expiry with nothing owed on it. It replaces the monthly pass and the basket transport part.'));
  }
  if (r.cycleScheme) {
    const cy = r.cycleScheme;
    html += line(esc(cy.owned
      ? `The cycle-to-work bicycle is yours, worth about ${money(S, cy.valueLocal)}. ${money(S, cy.taxSavingLocal)} of tax was saved over the scheme in all (modelled figures).`
      : `Cycle-to-work through ${cy.employer}: ${plural(cy.paidCount, 'sacrifice', 'sacrifices')} of 12 made, ${money(S, cy.sacrificedLocal)} of gross pay sacrificed and ${money(S, cy.taxSavingLocal)} of tax saved so far (modelled figures). The bicycle is the employer's until the ownership fee.`));
  }
  if (r.transitPass) {
    html += line(esc(`Employer transit pass from ${r.transitPass.employer}: the firm carries ${Math.round(r.transitPass.share * 100)}% of the ${money(S, r.transitPass.valueLocal)} pass, your share ${money(S, r.transitPass.playerShareLocal)} a month (modelled figures). It ends with the job.`));
    buttons.push(`<button class="btn btn-sm" data-action="vc-transit-end">Give up the employer transit pass</button>`);
  }
  if (!activeScheme(S)) {
    const season = seasonLoanQuote(S);
    if (season.ok) {
      html += line(esc(season.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="vc-season-take">Take the season-ticket loan · ${esc(money(S, season.total))} interest-free</button>`);
    } else html += line(esc(season.msg));
    const cycle = cycleSchemeQuote(S);
    if (cycle.ok) {
      html += line(esc(cycle.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="vc-cycle-take">Join cycle-to-work · ${esc(money(S, cycle.monthly))}/mo sacrifice</button>`);
    } else html += line(esc(cycle.msg));
    const transit = transitPassQuote(S);
    if (transit.ok) {
      html += line(esc(transit.sentence));
      buttons.push(`<button class="btn btn-sm" data-action="vc-transit-take">Take the employer transit pass · your share ${esc(money(S, transit.playerShare))}/mo</button>`);
    } else html += line(esc(transit.msg));
  }

  if (buttons.length)
    html += `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${buttons.join('')}</div>`;
  return html;
}
