/* Weak36-A — mortgage lifecycle depth: ONE owner.
 *
 * Audit (2026-12-24, base weak35 85d8a362, grep-verified): remortgage,
 * product transfer, further advance, overpayment allowance, porting
 * and bridging existed in zero files; the only route was early
 * repayment of principal with no early-repayment charge (ERC), and
 * weak7-e's mortgage-refinance-route probe measured that absence.
 * A mortgage was signed at one rate and then nothing could ever
 * change: no fixed period ending, no reversion rate, no switch.
 *
 * Everything here rides the ONE deed record that already exists:
 * prop.nativeInstallmentRemaining / nativeMonthlyInstallment /
 * monthsLeft / installmentMarkupShare, settled by the one property-
 * instalment block in economyEngine, read by net worth
 * (propertyDebtPrincipalLocal), the sale quote and foreclosure.
 * The product terms live on prop.bankLoan.product beside the lender
 * record finalizePropertyPurchase already stamps; principalNative on
 * that record is the exact balance, and every quote restates the
 * deed fields from an exact month-by-month simulation of that
 * balance, so quote = charge and balance + fees + interest conserve.
 * No parallel debt record is created: a further advance and a
 * bridging loan grow or become that same deed debt, never a second
 * loan beside it. Equity release (retirementMoney) stays its own
 * rolled-up record and is counted in every loan-to-value cap here;
 * murabaha/musharaka (islamicFinance) and developer Aqsat keep their
 * fixed-price contracts and get honest lock sentences, not a
 * remortgage dressed over them; arrears cure/forbearance stays with
 * housingDistress and blocks new borrowing here until cured.
 *
 * Every figure is MODELLED and labelled modelled where printed.
 * No money printer: a switch always charges its fees (and the ERC
 * inside a fixed/tracker period), new-product rates floor at this
 * borrower's mortgageRateFor less a modelled 0.3 points, cash lands
 * only as a further advance or bridging loan bounded by equity,
 * loan-to-value caps and the bank's own affordability check
 * (bankLoanApproval, the one approval owner), and offset savings
 * stop earning savings interest on the linked part, so the gain is
 * the rate gap and never both sides at once. */
import { ensureExtendedState, recordJournal, walletMove, propertyDebtPrincipalLocal } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { convertCurrency, eraLocalCost } from '../data/economy.js';
import { getBanksFor } from '../data/institutions.js';
import { mortgageRateFor, monthlyMortgagePayment, eraLoanRates, eraPolicyRate } from './worldEvents.js';
import { bankLoanApproval } from './economyEngine.js';

const num = v => Math.max(0, Number(v) || 0);
const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const pct = r => `${(Number(r) * 100).toFixed(1)}%`;
const money = (S, n) => formatMoney(Math.round(n), S.country);
const plural = (n, word) => { const v = Number.isFinite(Number(n)) ? Math.max(0, Math.round(Number(n))) : 0; return `${v} ${word}${v === 1 ? '' : 's'}`; };

/* Per-market product reality, modelled. fixedFrom/trackerFrom/
   offsetFrom/portingFrom/bridgingFrom/ioFrom are the modelled first
   year the product is sold there (null = not sold in this market);
   ioTo is the last modelled year for interest-only. ercPct is the
   modelled early-repayment charge at the start of a fixed/tracker
   period, falling in yearly steps to nothing at its end. */
export const MORTGAGE_MARKETS = {
  egy: { fixedFrom: null, trackerFrom: null, offsetFrom: null, portingFrom: null, bridgingFrom: null, ioFrom: null, ercPct: 0.02, variableName: 'a variable rate linked to the central bank corridor (modelled)' },
  sau: { fixedFrom: 2005, fixedMaxMonths: 60, trackerFrom: null, offsetFrom: null, portingFrom: null, bridgingFrom: null, ioFrom: null, ercPct: 0.01, variableName: 'a variable rate linked to SAIBOR (modelled)' },
  uae: { fixedFrom: 2005, fixedMaxMonths: 60, trackerFrom: null, offsetFrom: 2005, portingFrom: null, bridgingFrom: 2005, ioFrom: 2005, ercPct: 0.01, variableName: 'a variable rate linked to EIBOR (modelled)' },
  gbr: { fixedFrom: 1985, fixedMaxMonths: 120, trackerFrom: 1995, offsetFrom: 1997, portingFrom: 1990, bridgingFrom: 1960, ioFrom: 1960, ercPct: 0.03, variableName: "the lender's standard variable rate (modelled)" },
  usa: { fixedFrom: 1960, fixedMaxMonths: 360, trackerFrom: 1982, offsetFrom: null, portingFrom: null, bridgingFrom: 1960, ioFrom: 1960, ercPct: 0, variableName: 'an adjustable rate (modelled)' },
  deu: { fixedFrom: 1960, fixedMaxMonths: 180, trackerFrom: null, offsetFrom: null, portingFrom: null, bridgingFrom: 1960, ioFrom: 1960, ercPct: 0.05, variableName: 'a variable rate (modelled)' },
  can: { fixedFrom: 1960, fixedMaxMonths: 60, trackerFrom: null, offsetFrom: 2000, portingFrom: 1990, bridgingFrom: 1960, ioFrom: null, ercPct: 0.02, variableName: 'a variable rate linked to prime (modelled)' },
  aus: { fixedFrom: 1960, fixedMaxMonths: 60, trackerFrom: null, offsetFrom: 1995, portingFrom: 2000, bridgingFrom: 1960, ioFrom: 1990, ercPct: 0.02, variableName: 'a variable rate (modelled)' },
  nld: { fixedFrom: 1960, fixedMaxMonths: 360, trackerFrom: null, offsetFrom: null, portingFrom: 1990, bridgingFrom: 1960, ioFrom: 1960, ioTo: 2012, ercPct: 0.02, variableName: 'a variable rate (modelled)' },
  fra: { fixedFrom: 1960, fixedMaxMonths: 300, trackerFrom: null, offsetFrom: null, portingFrom: 1990, bridgingFrom: 1960, ioFrom: null, ercPct: 0.03, variableName: 'a capped variable rate (modelled)' },
  jpn: { fixedFrom: 1960, fixedMaxMonths: 420, trackerFrom: null, offsetFrom: null, portingFrom: null, bridgingFrom: null, ioFrom: null, ercPct: 0.01, variableName: 'a variable rate (modelled)' },
  ita: { fixedFrom: 1960, fixedMaxMonths: 300, trackerFrom: null, offsetFrom: null, portingFrom: 2007, bridgingFrom: null, ioFrom: null, ercPct: 0.01, surrogaFreeFrom: 2007, variableName: 'a variable rate linked to Euribor (modelled)' },
  sgp: { fixedFrom: 1960, fixedMaxMonths: 60, trackerFrom: null, offsetFrom: 2010, portingFrom: null, bridgingFrom: 2000, ioFrom: null, ercPct: 0.015, variableName: 'a floating rate linked to SORA (modelled)' },
  bra: { fixedFrom: 2020, fixedMaxMonths: 360, trackerFrom: null, offsetFrom: null, portingFrom: 2013, bridgingFrom: null, ioFrom: null, ercPct: 0.01, variableName: 'a TR-indexed variable rate (modelled)' },
  ind: { fixedFrom: null, trackerFrom: null, offsetFrom: 2005, portingFrom: null, bridgingFrom: null, ioFrom: null, ercPct: 0.02, variableName: 'a repo-linked variable rate (modelled)' },
  che: { fixedFrom: 1960, fixedMaxMonths: 180, trackerFrom: 2020, offsetFrom: null, portingFrom: null, bridgingFrom: 1960, ioFrom: 1960, ioMaxLtv: 0.65, ercPct: 0.03, variableName: 'a SARON-linked variable rate (modelled)' },
  swe: { fixedFrom: 1960, fixedMaxMonths: 120, trackerFrom: null, offsetFrom: null, portingFrom: null, bridgingFrom: 1990, ioFrom: 1960, ioTo: 2015, ercPct: 0.02, variableName: 'a three-month variable rate (modelled)' },
  tur: { fixedFrom: 1960, fixedMaxMonths: 180, trackerFrom: null, offsetFrom: null, portingFrom: null, bridgingFrom: null, ioFrom: null, ercPct: 0.02, variableName: 'a variable rate (modelled)' },
};
export function mortgageMarket(countryId) {
  return MORTGAGE_MARKETS[countryId] || MORTGAGE_MARKETS.gbr;
}
const countryName = id => getCountry(id)?.name || id;

/* The honest lock sentence for a product this market or era does
   not sell, one owner so panel and refusals print the same words. */
export function mortgageLockWords(S, prop, what) {
  const cid = prop?.country || S.country;
  const m = mortgageMarket(cid);
  const name = countryName(cid);
  if (cid === 'egy' && S.year < 2001)
    return `Egypt has no bank mortgage market before the 2001 mortgage law (modelled), so ${what} does not exist here in ${S.year}.`;
  const from = { fixed: m.fixedFrom, tracker: m.trackerFrom, offset: m.offsetFrom,
    porting: m.portingFrom, bridging: m.bridgingFrom, interestOnly: m.ioFrom }[what];
  const label = { fixed: 'A fixed-rate mortgage', tracker: 'A tracker mortgage',
    offset: 'An offset mortgage', porting: 'Porting a mortgage to a new home',
    bridging: 'A bridging loan', interestOnly: 'An interest-only mortgage' }[what] || what;
  if (what === 'interestOnly' && m.ioTo && S.year > m.ioTo)
    return `${label} is no longer sold to owner-occupiers in ${name} in ${S.year} (modelled amortisation rules from ${m.ioTo + 1}); the loan must repay capital as it goes.`;
  if (from == null)
    return `${label} is not sold in ${name} (modelled): mortgages here are ${m.variableName}, and moving lender or home means a new loan, not this product.`;
  if (S.year < from)
    return `${label} does not exist yet in ${name} in ${S.year} (modelled from ${from}); mortgages here are ${m.variableName} for now.`;
  return '';
}
const productOpen = (S, prop, what) => !mortgageLockWords(S, prop, what);

/* ---------------- the one record, healed for old saves ---------------- */
export function findMortgageProp(S, propId) {
  for (const prop of S?.housing?.properties || []) {
    if (!prop) continue;
    if (prop.id === propId) return prop;
    for (const unit of prop.units || []) if (unit && unit.id === propId) return unit;
  }
  return null;
}
const allProps = S => (S?.housing?.properties || []).flatMap(p => [p, ...(p?.units || [])]).filter(Boolean);

/* Why this deed cannot take lifecycle products, or '' when it can.
   A partial legacy record with no kind and no rate carries no
   product terms we can read, so it is left on the old early-
   repayment path until the player signs a product here. */
export function mortgageKindLock(S, prop) {
  if (!prop) return 'That home is not yours.';
  const loan = prop.bankLoan;
  if (loan?.islamic)
    return `${prop.name} is on a ${loan.islamic.kind === 'musharaka' ? 'diminishing musharaka' : 'murabaha'} contract: the price is fixed at signing, so there is no rate to switch, no remortgage and no early-repayment charge; settling early earns the modelled rebate of profit not yet due instead.`;
  if (loan?.kind === 'developer')
    return `${prop.name} is on the builder's instalment plan, not a bank mortgage, so there is no product to transfer, no remortgage and no further advance; the instalments can only be paid or settled early.`;
  if (loan?.kind === 'construction')
    return `${prop.name} is on a construction loan while it is built; mortgage products, remortgaging and porting open when the home is finished and the loan becomes a mortgage.`;
  if (!(num(prop.monthsLeft) > 0) && !(num(prop.nativeInstallmentRemaining) > 0) && loan?.kind !== 'bridging')
    return `${prop.name} has no mortgage left on it.`;
  return '';
}

/* Exact month-by-month simulation of the one balance. monthlyNative
   null computes the annuity (repayment) or the interest (interest-
   only); a stated monthly is kept and the term shortens or the
   final month carries the balloon, so the total is always the sum
   of the payments the settlement will actually take. */
export function simulateMortgage({ principalNative, rateAnnual, months, repaymentType = 'repayment', offsetNative = 0, monthlyNative = null }) {
  let balance = Math.max(0, Math.round(principalNative || 0));
  const maxMonths = Math.max(1, Math.round(months || 1));
  const rate = Math.max(0, Number(rateAnnual) || 0);
  const offset = Math.max(0, Math.round(offsetNative || 0));
  let monthly = monthlyNative == null
    ? (repaymentType === 'interestOnly'
      ? Math.round(Math.max(0, balance - offset) * rate / 12)
      : monthlyMortgagePayment(balance, maxMonths / 12, rate))
    : Math.max(0, Math.round(monthlyNative));
  if (balance > 0 && monthly <= 0 && repaymentType !== 'interestOnly') monthly = 1;
  let total = 0, interestTotal = 0, monthsActual = 0;
  for (let m = 1; m <= maxMonths && balance > 0; m++) {
    const interest = Math.round(Math.max(0, balance - offset) * rate / 12);
    let due;
    if (m === maxMonths || balance + interest <= monthly) due = balance + interest;
    else if (repaymentType === 'interestOnly') due = interest;
    else due = monthly;
    total += due; interestTotal += interest; monthsActual = m;
    balance = Math.max(0, balance - (due - interest));
  }
  return { monthlyNative: monthly, totalNative: total, interestNative: interestTotal, monthsActual };
}

/* Restate the deed fields from the product balance: the one place
   lifecycle code writes them, so billing, net worth and the sale
   quote can never read a second figure. */
export function restateMortgage(S, prop) {
  const p = prop?.bankLoan?.product;
  if (!p) return null;
  const sim = simulateMortgage({ principalNative: p.principalNative, rateAnnual: p.rateAnnual,
    months: Math.max(1, Math.round(num(prop.monthsLeft)) || p.termMonthsLeft || 1),
    repaymentType: p.repaymentType, offsetNative: p.offsetNative || 0,
    monthlyNative: p.monthlyNative });
  p.monthlyNative = sim.monthlyNative;
  p.termMonthsLeft = sim.monthsActual;
  prop.nativeMonthlyInstallment = sim.monthlyNative;
  prop.nativeInstallmentRemaining = sim.totalNative;
  prop.installmentRemaining = Math.round(convertCurrency(sim.totalNative, prop.country || S.country, S.country, S.year));
  prop.monthsLeft = p.principalNative > 0 ? sim.monthsActual : 0;
  prop.installmentMarkupShare = sim.totalNative > 0
    ? Math.min(0.9, Math.max(0, (sim.totalNative - p.principalNative) / sim.totalNative)) : 0;
  prop.bankLoan.annualRate = p.rateAnnual;
  prop.bankLoan.monthlyNative = sim.monthlyNative;
  prop.bankLoan.titleHeld = p.principalNative > 0;
  return sim;
}

const svrRate = (S, cid) => Number((eraLoanRates(cid, S.year).mortgageRate + 0.01).toFixed(4));
const principalLocalOf = (S, prop) => Math.round(convertCurrency(
  prop.bankLoan?.product?.principalNative ?? 0, prop.country || S.country, S.country, S.year));
const valueLocalOf = prop => Math.max(0, Math.round(Number(prop?.valueInPlayerMoney) || 0));
const ltvOf = (S, prop) => valueLocalOf(prop) > 0 ? principalLocalOf(S, prop) / valueLocalOf(prop) : 1;

/* Heal or create the product record on a mortgage deed. String and
   partial bankLoan shapes from old saves load safe: a string is the
   lender's name, missing numbers are derived from the deed fields,
   and nothing is invented beyond the modelled product the deed's
   own rate and term already imply. */
export function ensureMortgageProduct(S, prop) {
  ensureExtendedState(S);
  if (!prop) return null;
  if (typeof prop.bankLoan === 'string')
    prop.bankLoan = { kind: 'mortgage', lender: /^(mortgage|bank loan|loan)$/i.test(prop.bankLoan.trim()) ? 'Bank' : (prop.bankLoan || 'Bank') };
  if (!prop.bankLoan || typeof prop.bankLoan !== 'object') return null;
  if (mortgageKindLock(S, prop)) return null;
  if (prop.bankLoan.kind !== 'mortgage' && prop.bankLoan.kind !== 'bridging') return null;
  const cid = prop.country || S.country;
  const existing = prop.bankLoan.product;
  if (existing && typeof existing === 'object' && Number.isFinite(Number(existing.principalNative))) {
    existing.principalNative = Math.max(0, Math.round(Number(existing.principalNative)));
    existing.rateAnnual = Math.max(0, Number(existing.rateAnnual) || 0);
    existing.offsetNative = Math.max(0, Math.round(Number(existing.offsetNative) || 0));
    existing.overpaidThisYearNative = Math.max(0, Math.round(Number(existing.overpaidThisYearNative) || 0));
    return existing;
  }
  const monthsLeft = Math.max(1, Math.round(num(prop.monthsLeft)) || 12);
  const totalNative = Math.round(num(prop.nativeInstallmentRemaining))
    || Math.round(num(prop.nativeMonthlyInstallment) * monthsLeft);
  const share = Math.min(0.9, Math.max(0, Number(prop.installmentMarkupShare) || 0));
  const principalNative = Math.max(0, Math.round(totalNative * (1 - share)));
  let rate = Number(prop.bankLoan.annualRate);
  if (!Number.isFinite(rate) || rate <= 0) rate = mortgageRateFor(S, cid);
  const m = mortgageMarket(cid);
  const type = prop.bankLoan.kind === 'bridging' ? 'bridging'
    : (m.fixedFrom != null && S.year >= m.fixedFrom ? 'fixed' : 'variable');
  prop.bankLoan.product = {
    type, rateAnnual: rate, margin: null,
    productMonthsLeft: type === 'fixed' ? monthsLeft : 0,
    productMonthsTotal: type === 'fixed' ? monthsLeft : 0,
    reversionRateAnnual: svrRate(S, cid),
    repaymentType: 'repayment', principalNative,
    monthlyNative: Math.round(num(prop.nativeMonthlyInstallment)) || null,
    termMonthsLeft: monthsLeft, offsetNative: 0, offsetLinked: false,
    overpaidThisYearNative: 0, allowanceYearStartAbs: absMonth(S),
    ercPctStart: m.ercPct, startedAbs: absMonth(S), basis: 'modelled',
  };
  restateMortgage(S, prop);
  return prop.bankLoan.product;
}

/* Stamp the default product on a newly signed bank mortgage, in the
   one purchase core: long fixed where that is the market (USA,
   France, Germany), a short fixed then reversion where that is the
   market (UK, Canada), variable where fixed does not exist (Egypt,
   India, the Gulf). The rate is the rate the purchase already
   priced; only the product clock and reversion are new. */
export function stampNewMortgageProduct(S, prop) {
  if (!prop?.bankLoan || prop.bankLoan.kind !== 'mortgage' || prop.bankLoan.product) return null;
  const cid = prop.country || S.country;
  const m = mortgageMarket(cid);
  const months = Math.max(1, Math.round(num(prop.monthsLeft)) || 180);
  const totalNative = Math.round(num(prop.nativeInstallmentRemaining));
  const share = Math.min(0.9, Math.max(0, Number(prop.installmentMarkupShare) || 0));
  const longFixed = ['usa', 'fra', 'deu', 'nld', 'jpn', 'tur', 'che'].includes(cid);
  const fixedOpen = m.fixedFrom != null && S.year >= m.fixedFrom;
  const type = fixedOpen ? 'fixed' : 'variable';
  const productMonths = type === 'fixed'
    ? Math.min(months, longFixed ? (m.fixedMaxMonths || months) : Math.min(24, m.fixedMaxMonths || 24))
    : 0;
  prop.bankLoan.product = {
    type, rateAnnual: Math.max(0, Number(prop.bankLoan.annualRate) || mortgageRateFor(S, cid)),
    margin: null, productMonthsLeft: productMonths, productMonthsTotal: productMonths,
    reversionRateAnnual: svrRate(S, cid), repaymentType: 'repayment',
    principalNative: Math.max(0, Math.round(totalNative * (1 - share))),
    monthlyNative: Math.round(num(prop.nativeMonthlyInstallment)) || null,
    termMonthsLeft: months, offsetNative: 0, offsetLinked: false,
    overpaidThisYearNative: 0, allowanceYearStartAbs: absMonth(S),
    ercPctStart: m.ercPct, startedAbs: absMonth(S), basis: 'modelled',
  };
  return prop.bankLoan.product;
}

/* ---------------- ERC, allowance, product words ---------------- */
/* Modelled ERC rate today: the starting charge falling in yearly
   steps across the fixed/tracker period, nothing on variable or
   bridging, nothing where the market caps it at zero (USA). */
export function ercPctNow(S, prop) {
  const p = prop?.bankLoan?.product;
  if (!p || !(p.productMonthsLeft > 0)) return 0;
  if (p.type !== 'fixed' && p.type !== 'tracker') return 0;
  const yearsTotal = Math.max(1, Math.ceil((p.productMonthsTotal || p.productMonthsLeft) / 12));
  const yearsLeft = Math.max(1, Math.ceil(p.productMonthsLeft / 12));
  return Number(((Number(p.ercPctStart) || 0) * yearsLeft / yearsTotal).toFixed(4));
}
export function overpayAllowanceNative(S, prop) {
  const p = prop?.bankLoan?.product;
  if (!p) return 0;
  return Math.max(0, Math.floor(p.principalNative * 0.10) - (p.overpaidThisYearNative || 0));
}
const toLocal = (S, prop, native) => Math.round(convertCurrency(native, prop.country || S.country, S.country, S.year));
const toNative = (S, prop, local) => Math.round(convertCurrency(local, S.country, prop.country || S.country, S.year));
const feeLocal = (S, prop, usd2026) => Math.max(1, toLocal(S, prop, eraLocalCost(usd2026, prop.country || S.country, S.year)));

export function mortgageProductWords(S, prop) {
  const lock = mortgageKindLock(S, prop);
  if (lock) return lock;
  const p = ensureMortgageProduct(S, prop);
  if (!p) return `${prop.name} has no bank mortgage product on it.`;
  const cid = prop.country || S.country;
  const m = mortgageMarket(cid);
  const lender = prop.bankLoan.lender || 'Bank';
  const principalLocal = principalLocalOf(S, prop);
  const monthlyLocal = toLocal(S, prop, prop.nativeMonthlyInstallment);
  const head = p.type === 'bridging'
    ? `${lender} bridging loan on ${prop.name}: ${money(S, principalLocal)} owed at ${pct(p.rateAnnual)} a year (modelled), interest of ${money(S, monthlyLocal)} a month, and the whole ${money(S, principalLocal)} is due in ${plural(Math.max(1, prop.monthsLeft), 'month')}. Your named exit is ${p.exitPlan === 'sale' ? `selling ${prop.name}` : 'remortgaging onto a normal mortgage'}; if the exit fails the home is at risk.`
    : p.type === 'fixed'
      ? `${lender} mortgage on ${prop.name}: ${money(S, principalLocal)} owed, fixed at ${pct(p.rateAnnual)} a year for ${plural(p.productMonthsLeft, 'more month')} (modelled), then it reverts to ${m.variableName} at about ${pct(p.reversionRateAnnual)} a year on today's modelled rate.`
      : p.type === 'tracker'
        ? `${lender} mortgage on ${prop.name}: ${money(S, principalLocal)} owed, tracking the policy rate plus ${pct(p.margin || 0)} for ${plural(p.productMonthsLeft, 'more month')} (modelled), ${pct(p.rateAnnual)} a year today, then it reverts to ${m.variableName} at about ${pct(p.reversionRateAnnual)} a year on today's modelled rate.`
        : `${lender} mortgage on ${prop.name}: ${money(S, principalLocal)} owed on ${m.variableName}, ${pct(p.rateAnnual)} a year today (modelled); the rate moves with the market and the payment is recalculated when it does.`;
  const repay = p.repaymentType === 'interestOnly' && p.type !== 'bridging'
    ? ` It is interest-only: ${money(S, monthlyLocal)} a month pays interest only and the whole ${money(S, principalLocal)} is still due at the end in ${plural(prop.monthsLeft, 'month')}; your named repayment vehicle is ${p.vehicle || 'none'}, and if it falls short the home must be sold.`
    : ` The payment is ${money(S, monthlyLocal)} a month with ${plural(prop.monthsLeft, 'month')} left.`;
  const allowanceLocal = toLocal(S, prop, overpayAllowanceNative(S, prop));
  const erc = ercPctNow(S, prop);
  const over = ` You may overpay ${money(S, allowanceLocal)} more this product year with no charge (modelled 10% of the balance a year)${erc > 0 ? `; overpaying or leaving beyond that inside the product period costs a modelled early-repayment charge of ${pct(erc)} of the excess` : '; there is no early-repayment charge on this product'}.`;
  const offset = p.offsetLinked
    ? ` Offset savings of ${money(S, toLocal(S, prop, p.offsetNative))} are linked: interest is charged on the balance less that amount, and the linked savings earn no savings interest while linked (modelled).`
    : '';
  return head + repay + over + offset;
}

/* ---------------- monthly settlement hooks ---------------- */
/* What this month's instalment on a product deed actually is: the
   quoted monthly, the interest only on an interest-only or bridging
   loan, and the whole balance plus interest in the final month.
   Pure read; the settlement charges exactly this. */
export function mortgageDueNative(S, prop) {
  const p = prop?.bankLoan?.product;
  if (!p) return Math.min(num(prop?.nativeMonthlyInstallment), num(prop?.nativeInstallmentRemaining));
  const interest = Math.round(Math.max(0, p.principalNative - (p.offsetNative || 0)) * p.rateAnnual / 12);
  if (num(prop.monthsLeft) <= 1) return p.principalNative + interest;
  if (p.repaymentType === 'interestOnly') return interest;
  return Math.min(p.monthlyNative || num(prop.nativeMonthlyInstallment), p.principalNative + interest);
}

/* After a paid instalment: principal falls by the payment less the
   month's interest, the product clock runs, a fixed/tracker period
   ending reverts to the named variable rate, a tracker/variable
   rate moves only with its named index, and the deed is restated.
   Rate changes happen nowhere else. */
export function mortgageAfterPayment(S, prop, dueNative) {
  const p = prop?.bankLoan?.product;
  if (!p) return;
  const cid = prop.country || S.country;
  const interest = Math.round(Math.max(0, p.principalNative - (p.offsetNative || 0)) * p.rateAnnual / 12);
  p.principalNative = Math.max(0, p.principalNative - Math.max(0, Math.round(dueNative) - interest));
  p.totalInterestPaidNative = (p.totalInterestPaidNative || 0) + interest;
  if (absMonth(S) - (p.allowanceYearStartAbs || 0) >= 12) {
    p.allowanceYearStartAbs = absMonth(S);
    p.overpaidThisYearNative = 0;
  }
  if (p.offsetLinked && cid === S.country)
    p.offsetNative = Math.min(Math.max(0, Math.round(Number(S.money.savings) || 0)), p.principalNative);
  if (p.principalNative <= 0) { restateMortgage(S, prop); return; }
  const monthsLeft = Math.max(1, Math.round(num(prop.monthsLeft)) || 1);
  if (p.type === 'bridging') {
    p.productMonthsLeft = Math.max(0, (p.productMonthsLeft || 0) - 1);
    if (p.productMonthsLeft === 3)
      recordJournal(S, `The bridging loan on ${prop.name} is due in 3 months: ${money(S, principalLocalOf(S, prop))} plus interest, exit by ${p.exitPlan === 'sale' ? `selling ${prop.name}` : 'remortgaging'} (modelled). Arrange the exit now; a missed balloon payment puts the home at risk.`, 'money');
    restateMortgage(S, prop);
    return;
  }
  if ((p.type === 'fixed' || p.type === 'tracker') && p.productMonthsLeft > 0) {
    p.productMonthsLeft -= 1;
    if (p.productMonthsLeft === 0) {
      const oldRate = p.rateAnnual;
      p.type = 'variable';
      p.rateAnnual = svrRate(S, cid);
      p.margin = null;
      p.monthlyNative = p.repaymentType === 'interestOnly' ? null
        : monthlyMortgagePayment(p.principalNative, monthsLeft / 12, p.rateAnnual);
      recordJournal(S, `The ${oldRate ? `${pct(oldRate)} ` : ''}product period on ${prop.name} ended and the mortgage reverted to ${mortgageMarket(cid).variableName} at ${pct(p.rateAnnual)} a year (modelled). The payment is now ${money(S, toLocal(S, prop, simulateMortgage({ principalNative: p.principalNative, rateAnnual: p.rateAnnual, months: monthsLeft, repaymentType: p.repaymentType, offsetNative: p.offsetNative || 0, monthlyNative: p.monthlyNative }).monthlyNative))} a month; a product transfer or remortgage can fix it again.`, 'money');
      restateMortgage(S, prop);
      return;
    }
  }
  if (p.type === 'tracker' || p.type === 'variable') {
    const newRate = p.type === 'tracker'
      ? Number(Math.max(0.005, eraPolicyRate(cid, S.year) + (Number(p.margin) || 0)).toFixed(4))
      : svrRate(S, cid);
    if (Math.abs(newRate - p.rateAnnual) >= 0.0001) {
      const oldRate = p.rateAnnual;
      p.rateAnnual = newRate;
      p.monthlyNative = p.repaymentType === 'interestOnly' ? null
        : monthlyMortgagePayment(p.principalNative, monthsLeft / 12, p.rateAnnual);
      if (Math.abs(newRate - oldRate) >= 0.001)
        recordJournal(S, `The ${p.type === 'tracker' ? 'tracker' : 'variable'} rate on ${prop.name} moved from ${pct(oldRate)} to ${pct(newRate)} a year (modelled ${p.type === 'tracker' ? 'policy rate plus your margin' : 'standard variable rate'}), and the payment was recalculated over the ${plural(monthsLeft, 'month')} left.`, 'money');
    }
  }
  restateMortgage(S, prop);
}

/* A missed instalment on a product deed: the late fee is capitalised
   into the one balance (named by the settlement's own ledger line),
   the product clock still runs, and the deed is restated. */
export function mortgageAfterMiss(S, prop, feeNative) {
  const p = prop?.bankLoan?.product;
  if (!p) return;
  p.principalNative += Math.max(0, Math.round(feeNative || 0));
  if ((p.type === 'fixed' || p.type === 'tracker' || p.type === 'bridging') && p.productMonthsLeft > 0)
    p.productMonthsLeft -= 1;
  restateMortgage(S, prop);
}

/* Savings linked to an offset mortgage earn no savings interest:
   the settlement subtracts this from the savings it pays interest
   on, so offset gain is the rate gap, never both sides. */
export function offsetLinkedLocal(S) {
  return allProps(S).reduce((n, prop) => {
    const p = prop?.bankLoan?.product;
    return n + (p?.offsetLinked && (prop.country || S.country) === S.country ? num(p.offsetNative) : 0);
  }, 0);
}

/* ---------------- switching: product transfer and remortgage ---------------- */
/* The terms a new product would carry on this balance today.
   Modelled pricing: fixed a modelled 0.2 points under this
   borrower's mortgage rate, tracker 0.1 under as policy plus
   margin, variable at the standard variable rate; over 80%
   loan-to-value adds a modelled 0.3 points. The floor keeps a
   switch loop from ever pricing below the borrower's own rate
   less 0.3 points, and fees plus ERC make the loop cost money. */
export function newProductTerms(S, prop, type = 'fixed', productMonths = 24) {
  const cid = prop.country || S.country;
  const m = mortgageMarket(cid);
  const base = mortgageRateFor(S, cid);
  const ltv = ltvOf(S, prop);
  const ltvAdd = ltv > 0.8 ? 0.003 : 0;
  const months = type === 'variable' ? 0
    : Math.max(12, Math.min(Math.round(productMonths) || 24, m.fixedMaxMonths || 360, Math.max(12, num(prop.monthsLeft))));
  let rate, margin = null;
  if (type === 'fixed') rate = Math.max(0.005, base - 0.002 + ltvAdd);
  else if (type === 'tracker') { margin = Number((base - 0.001 + ltvAdd - eraPolicyRate(cid, S.year)).toFixed(4)); rate = Math.max(0.005, eraPolicyRate(cid, S.year) + margin); }
  else rate = svrRate(S, cid) + ltvAdd;
  return { type, productMonths: months, rateAnnual: Number(rate.toFixed(4)), margin,
    reversionRateAnnual: svrRate(S, cid), ltv, ltvAdd, basis: 'modelled' };
}

function switchQuote(S, propId, { route, type = 'fixed', productMonths = 24 } = {}) {
  const prop = findMortgageProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const lock = mortgageKindLock(S, prop);
  if (lock) return { ok: false, msg: lock };
  const p = ensureMortgageProduct(S, prop);
  if (!p) return { ok: false, msg: `${prop.name} has no bank mortgage to switch.` };
  if (p.type === 'bridging' && route === 'transfer')
    return { ok: false, msg: `The bridging loan on ${prop.name} has no product to transfer; remortgaging it onto a normal mortgage is its named exit and needs the full affordability check.` };
  const typeLock = type === 'variable' ? '' : mortgageLockWords(S, prop, type);
  if (typeLock) return { ok: false, msg: typeLock };
  const cid = prop.country || S.country;
  const terms = newProductTerms(S, prop, type, productMonths);
  /* A bridging exit remortgages onto a fresh modelled 15-year
     repayment term; a normal switch keeps the term left. */
  const monthsLeft = p.type === 'bridging' ? 180 : Math.max(1, Math.round(num(prop.monthsLeft)));
  const sim = simulateMortgage({ principalNative: p.principalNative, rateAnnual: terms.rateAnnual,
    months: monthsLeft, repaymentType: p.type === 'bridging' ? 'repayment' : p.repaymentType, offsetNative: p.offsetNative || 0 });
  const oldMonthlyLocal = toLocal(S, prop, prop.nativeMonthlyInstallment);
  const newMonthlyLocal = toLocal(S, prop, sim.monthlyNative);
  const principalLocal = principalLocalOf(S, prop);
  const ercLocal = Math.round(principalLocal * ercPctNow(S, prop));
  const surrogaFree = route === 'remortgage' && mortgageMarket(cid).surrogaFreeFrom && S.year >= mortgageMarket(cid).surrogaFreeFrom;
  const fees = surrogaFree ? { arrangementLocal: 0, valuationLocal: 0, legalLocal: 0 }
    : route === 'transfer'
      ? { arrangementLocal: feeLocal(S, prop, 250), valuationLocal: 0, legalLocal: 0 }
      : { arrangementLocal: feeLocal(S, prop, 999), valuationLocal: feeLocal(S, prop, 350), legalLocal: feeLocal(S, prop, 600) };
  const feesLocal = fees.arrangementLocal + fees.valuationLocal + fees.legalLocal;
  const totalLocal = feesLocal + ercLocal;
  const banks = getBanksFor(cid, S.year);
  const newLender = route === 'remortgage'
    ? (banks.find(b => b.name !== prop.bankLoan.lender && b.shortName !== prop.bankLoan.lender)?.name || null)
    : (prop.bankLoan.lender || 'Bank');
  const missed = Math.max(0, Math.round(Number(prop.missedMonths) || 0));
  const base = { prop, product: p, route, terms, sim, oldMonthlyLocal, newMonthlyLocal, monthsLeft,
    principalLocal, ercLocal, ...fees, feesLocal, totalLocal, newLender, basis: 'modelled' };
  if (route === 'remortgage' && !newLender)
    return { ...base, ok: false, msg: `No other lender is modelled in ${countryName(cid)} in ${S.year} to remortgage to; a product transfer with ${prop.bankLoan.lender || 'your lender'} is the switch this market has.` };
  if (missed > 0)
    return { ...base, ok: false, msg: `${prop.name} has ${plural(missed, 'missed instalment')} on it; ${route === 'transfer' ? 'your lender will not transfer the product' : 'a new lender will not take the loan'} until the arrears are cured. Nothing was charged.` };
  if (route === 'remortgage' && terms.ltv > 0.9)
    return { ...base, ok: false, msg: `The balance on ${prop.name} is ${money(S, principalLocal)} against a value of ${money(S, valueLocalOf(prop))}, over the modelled 90% loan-to-value cap a new lender accepts; a product transfer with your own lender, overpaying, or waiting for the balance to fall are the routes. Nothing was charged.` };
  if (route === 'transfer' && terms.ltv > 0.95)
    return { ...base, ok: false, msg: `The balance on ${prop.name} is over the modelled 95% loan-to-value cap even your own lender transfers at; overpaying or waiting for the balance to fall comes first. Nothing was charged.` };
  let approval = null;
  if (route === 'remortgage') {
    approval = bankLoanApproval(S, { monthlyLocal: newMonthlyLocal, amountLocal: principalLocal, replaceMonthlyLocal: oldMonthlyLocal });
    if (!approval.ok)
      return { ...base, ok: false, approval, msg: `${newLender} refused the remortgage on affordability and credit: ${approval.msg} Nothing was charged and your current mortgage stands.` };
  }
  const productWords = type === 'fixed'
    ? `fixed at ${pct(terms.rateAnnual)} a year for ${plural(terms.productMonths, 'month')}, then reverting to ${mortgageMarket(cid).variableName} at about ${pct(terms.reversionRateAnnual)} a year on today's modelled rate`
    : type === 'tracker'
      ? `tracking the policy rate plus ${pct(terms.margin)} for ${plural(terms.productMonths, 'month')}, ${pct(terms.rateAnnual)} a year today, then reverting to ${mortgageMarket(cid).variableName} at about ${pct(terms.reversionRateAnnual)} a year on today's modelled rate`
      : `on ${mortgageMarket(cid).variableName} at ${pct(terms.rateAnnual)} a year today, moving with the market`;
  const words = route === 'transfer'
    ? `Product transfer on ${prop.name} with ${newLender}, same balance of ${money(S, principalLocal)} and same term: ${productWords} (modelled). The payment becomes ${money(S, newMonthlyLocal)} a month, against ${money(S, oldMonthlyLocal)} now. No valuation and no affordability re-check, because you borrow no more (modelled); the modelled transfer fee is ${money(S, feesLocal)}${ercLocal ? ` and leaving the current product early costs a modelled early-repayment charge of ${money(S, ercLocal)}` : ' and there is no early-repayment charge'}, ${money(S, totalLocal)} in all, paid in cash now. The balance does not change.`
    : `Remortgage ${prop.name} from ${prop.bankLoan.lender || 'your lender'} to ${newLender}: the same balance of ${money(S, principalLocal)} moves${p.type === 'bridging' ? ` off the bridging loan onto a fresh modelled 15-year repayment term` : ''}, ${productWords} (modelled). The payment becomes ${money(S, newMonthlyLocal)} a month, against ${money(S, oldMonthlyLocal)} now. ${newLender} re-checked affordability and credit (credit score ${approval.creditScore}, income ${money(S, approval.incomeLocal)} a month) and valued the home. ${surrogaFree ? 'The modelled surroga rules here make the switch free of lender fees' : `Modelled fees are ${money(S, fees.arrangementLocal)} arrangement, ${money(S, fees.valuationLocal)} valuation and ${money(S, fees.legalLocal)} legal`}${ercLocal ? `, and leaving the current product early costs a modelled early-repayment charge of ${money(S, ercLocal)}` : ', with no early-repayment charge'}, ${money(S, totalLocal)} in all, paid in cash now. The balance does not change and no cash lands.`;
  return { ...base, ok: true, approval, words };
}
export const productTransferQuote = (S, propId, type = 'fixed', productMonths = 24) =>
  switchQuote(S, propId, { route: 'transfer', type, productMonths });
export const remortgageQuote = (S, propId, type = 'fixed', productMonths = 24) =>
  switchQuote(S, propId, { route: 'remortgage', type, productMonths });

function applySwitch(S, propId, opts) {
  const q = switchQuote(S, propId, opts);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  if (num(S.money.cash) < q.totalLocal)
    return { ok: false, msg: `Switching ${q.prop.name} costs ${money(S, q.totalLocal)} in cash now (modelled fees${q.ercLocal ? ' and early-repayment charge' : ''}) and you hold ${money(S, num(S.money.cash))}. Nothing was charged and your current mortgage stands.` };
  const p = q.product;
  if (q.feesLocal > 0) walletMove(S, -q.feesLocal,
    q.route === 'transfer' ? `Product transfer fee, ${q.prop.name} (modelled)` : `Remortgage fees to ${q.newLender}, ${q.prop.name} (modelled)`, 'housing');
  if (q.ercLocal > 0) walletMove(S, -q.ercLocal, `Early-repayment charge, ${q.prop.name} (modelled)`, 'housing');
  p.type = q.terms.type;
  p.rateAnnual = q.terms.rateAnnual;
  p.margin = q.terms.margin;
  p.productMonthsLeft = q.terms.productMonths;
  p.productMonthsTotal = q.terms.productMonths;
  p.reversionRateAnnual = q.terms.reversionRateAnnual;
  p.ercPctStart = mortgageMarket(q.prop.country || S.country).ercPct;
  p.monthlyNative = q.sim.monthlyNative;
  p.startedAbs = absMonth(S);
  p.overpaidThisYearNative = 0;
  p.allowanceYearStartAbs = absMonth(S);
  if (q.prop.bankLoan.kind === 'bridging') {
    q.prop.bankLoan.kind = 'mortgage';
    p.repaymentType = 'repayment';
    p.exitPlan = null;
    q.prop.monthsLeft = q.monthsLeft;
  }
  if (q.route === 'remortgage') q.prop.bankLoan.lender = q.newLender;
  restateMortgage(S, q.prop);
  const msg = q.route === 'transfer'
    ? `You transferred ${q.prop.name} to a ${q.terms.type} product with ${q.newLender} at ${pct(q.terms.rateAnnual)} a year (modelled), ${money(S, q.newMonthlyLocal)} a month against ${money(S, q.oldMonthlyLocal)} before, for ${money(S, q.totalLocal)} in cash. The balance stayed ${money(S, q.principalLocal)}.`
    : `You remortgaged ${q.prop.name} to ${q.newLender} on a ${q.terms.type} product at ${pct(q.terms.rateAnnual)} a year (modelled), ${money(S, q.newMonthlyLocal)} a month against ${money(S, q.oldMonthlyLocal)} before, for ${money(S, q.totalLocal)} in cash. The balance stayed ${money(S, q.principalLocal)} and no cash landed.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.totalLocal, quote: q };
}
export const applyProductTransfer = (S, propId, type = 'fixed', productMonths = 24) =>
  applySwitch(S, propId, { route: 'transfer', type, productMonths });
export const applyRemortgage = (S, propId, type = 'fixed', productMonths = 24) =>
  applySwitch(S, propId, { route: 'remortgage', type, productMonths });

/* ---------------- overpayment with allowance and ERC ---------------- */
export function overpayQuote(S, propId, amountLocal = null) {
  const prop = findMortgageProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const lock = mortgageKindLock(S, prop);
  if (lock) return { ok: false, msg: lock };
  const p = ensureMortgageProduct(S, prop);
  if (!p) return { ok: false, msg: `${prop.name} has no bank mortgage to overpay.` };
  const principalLocal = principalLocalOf(S, prop);
  const cash = Math.max(0, Math.round(num(S.money.cash)));
  let amount = amountLocal == null ? Math.min(principalLocal, cash) : Math.round(Number(amountLocal) || 0);
  const allowanceLocal = toLocal(S, prop, overpayAllowanceNative(S, prop));
  const ercFor = amt => Math.round(Math.max(0, amt - allowanceLocal) * ercPctNow(S, prop));
  if (amountLocal == null && amount + ercFor(amount) > cash)
    amount = Math.max(0, cash - ercFor(amount));
  const ercLocal = ercFor(amount);
  const base = { prop, product: p, amountLocal: amount, allowanceLocal, ercLocal,
    totalLocal: amount + ercLocal, principalLocal, basis: 'modelled' };
  if (!(amount > 0)) return { ...base, ok: false, msg: 'Put in an amount of principal to overpay, more than nothing. Nothing was paid.' };
  if (amount > principalLocal)
    return { ...base, ok: false, msg: `The principal still owed on ${prop.name} is ${money(S, principalLocal)}; overpaying more than that would overpay the bank. Nothing was paid.` };
  if (amount + ercLocal > cash)
    return { ...base, ok: false, msg: `Overpaying ${money(S, amount)} of principal on ${prop.name} costs ${money(S, amount + ercLocal)} in cash${ercLocal ? ` with the modelled early-repayment charge of ${money(S, ercLocal)} on the part over the ${money(S, allowanceLocal)} allowance left this product year` : ''}, and you hold ${money(S, cash)}. Nothing was paid.` };
  const amountNative = Math.min(p.principalNative, toNative(S, prop, amount));
  const simAfter = simulateMortgage({ principalNative: p.principalNative - amountNative,
    rateAnnual: p.rateAnnual, months: Math.max(1, Math.round(num(prop.monthsLeft))),
    repaymentType: p.repaymentType, offsetNative: p.offsetNative || 0, monthlyNative: p.monthlyNative });
  const words = amount >= principalLocal
    ? `Redeem ${prop.name} in full: ${money(S, amount)} of principal${ercLocal ? ` plus a modelled early-repayment charge of ${money(S, ercLocal)} on the part over the ${money(S, allowanceLocal)} allowance left this product year` : ' with no early-repayment charge'}, ${money(S, amount + ercLocal)} in cash in all. The loan ends and the title is yours.`
    : `Overpay ${money(S, amount)} of principal on ${prop.name}: ${ercLocal ? `${money(S, allowanceLocal)} is inside the allowance left this product year (modelled 10% of the balance a year) and the excess carries a modelled early-repayment charge of ${money(S, ercLocal)}, ${money(S, amount + ercLocal)} in cash in all` : `inside the ${money(S, allowanceLocal)} allowance left this product year (modelled 10% of the balance a year), so no early-repayment charge`}. The payment stays ${money(S, toLocal(S, prop, prop.nativeMonthlyInstallment))} a month and the term shortens to ${plural(simAfter.monthsActual, 'month')}; principal left ${money(S, principalLocal - amount)}.`;
  return { ...base, ok: true, amountNative, simAfter, words };
}
export function applyOverpay(S, propId, amountLocal = null) {
  const q = overpayQuote(S, propId, amountLocal);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  const prop = q.prop, p = q.product;
  walletMove(S, -q.amountLocal, `Mortgage overpayment of principal, ${prop.name}`, 'housing');
  if (q.ercLocal > 0) walletMove(S, -q.ercLocal, `Early-repayment charge on overpayment, ${prop.name} (modelled)`, 'housing');
  p.principalNative = Math.max(0, p.principalNative - q.amountNative);
  p.overpaidThisYearNative = (p.overpaidThisYearNative || 0) + q.amountNative;
  const cleared = p.principalNative <= 0;
  if (cleared) {
    prop.nativeInstallmentRemaining = 0; prop.installmentRemaining = 0;
    prop.nativeMonthlyInstallment = 0; prop.monthsLeft = 0; prop.installmentMarkupShare = 0;
    prop.bankLoan = null;
  } else restateMortgage(S, prop);
  const msg = cleared
    ? `You redeemed ${prop.name} in full for ${money(S, q.totalLocal)} in cash${q.ercLocal ? `, including the modelled early-repayment charge of ${money(S, q.ercLocal)}` : ''}. The loan is cleared and the title is yours.`
    : `You overpaid ${money(S, q.amountLocal)} of principal on ${prop.name}${q.ercLocal ? ` plus a modelled early-repayment charge of ${money(S, q.ercLocal)}` : ' inside the allowance, with no charge'}. Principal left ${money(S, principalLocalOf(S, prop))}; the payment stays ${money(S, toLocal(S, prop, prop.nativeMonthlyInstallment))} a month and the term is now ${plural(prop.monthsLeft, 'month')}.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, paid: q.amountLocal, ercLocal: q.ercLocal, chargedLocal: q.totalLocal,
    principalLeft: cleared ? 0 : principalLocalOf(S, prop),
    instalmentsLeft: Math.round(num(prop.installmentRemaining)), cleared, quote: q };
}

/* ---------------- further advance ---------------- */
export function furtherAdvanceQuote(S, propId, amountLocal = null, purpose = '') {
  const prop = findMortgageProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const lock = mortgageKindLock(S, prop);
  if (lock) return { ok: false, msg: lock };
  const p = ensureMortgageProduct(S, prop);
  if (!p) return { ok: false, msg: `${prop.name} has no bank mortgage to advance further on.` };
  if (p.type === 'bridging')
    return { ok: false, msg: `A bridging loan on ${prop.name} is not advanced further; it is repaid from its named exit.` };
  const cid = prop.country || S.country;
  const principalLocal = principalLocalOf(S, prop);
  const equityReleaseLocal = Math.max(0, Math.round(Number(prop.equityRelease?.balance) || 0));
  const headroomLocal = Math.max(0, Math.floor(valueLocalOf(prop) * 0.85) - principalLocal - equityReleaseLocal);
  const amount = amountLocal == null
    ? Math.min(headroomLocal, Math.round(valueLocalOf(prop) * 0.10))
    : Math.round(Number(amountLocal) || 0);
  const fee = feeLocal(S, prop, 350);
  const advanceRate = mortgageRateFor(S, cid);
  const newPrincipalLocal = principalLocal + amount;
  const blendedRate = newPrincipalLocal > 0
    ? Number(((principalLocal * p.rateAnnual + amount * advanceRate) / newPrincipalLocal).toFixed(4)) : p.rateAnnual;
  const monthsLeft = Math.max(1, Math.round(num(prop.monthsLeft)));
  const sim = simulateMortgage({ principalNative: p.principalNative + toNative(S, prop, amount),
    rateAnnual: blendedRate, months: monthsLeft, repaymentType: p.repaymentType, offsetNative: p.offsetNative || 0 });
  const oldMonthlyLocal = toLocal(S, prop, prop.nativeMonthlyInstallment);
  const newMonthlyLocal = toLocal(S, prop, sim.monthlyNative);
  const base = { prop, product: p, amountLocal: amount, feeLocal: fee, headroomLocal,
    principalLocal, newPrincipalLocal, advanceRate, blendedRate, sim,
    oldMonthlyLocal, newMonthlyLocal, purpose: String(purpose || ''), basis: 'modelled' };
  const missed = Math.max(0, Math.round(Number(prop.missedMonths) || 0));
  if (missed > 0)
    return { ...base, ok: false, msg: `${prop.name} has ${plural(missed, 'missed instalment')} on it; the lender will not advance further until the arrears are cured. Nothing was borrowed.` };
  if (!(amount > 0) || amount > headroomLocal)
    return { ...base, ok: false, msg: `A further advance on ${prop.name} can be at most ${money(S, headroomLocal)} (modelled 85% loan-to-value cap against a value of ${money(S, valueLocalOf(prop))}, balance ${money(S, principalLocal)}${equityReleaseLocal ? ` and equity-release debt of ${money(S, equityReleaseLocal)}` : ''}). Nothing was borrowed.` };
  const approval = bankLoanApproval(S, { monthlyLocal: Math.max(1, newMonthlyLocal - oldMonthlyLocal), amountLocal: amount });
  if (!approval.ok)
    return { ...base, ok: false, approval, msg: `The lender refused the further advance on affordability and credit: ${approval.msg} Nothing was borrowed.` };
  const words = `Further advance on ${prop.name}${purpose ? ` for ${purpose}` : ''}: borrow ${money(S, amount)} more at ${pct(advanceRate)} a year (modelled), taking the balance from ${money(S, principalLocal)} to ${money(S, newPrincipalLocal)} inside the modelled 85% loan-to-value cap. The whole loan is restated at a blended ${pct(blendedRate)} a year (modelled) over the ${plural(monthsLeft, 'month')} left, so the payment becomes ${money(S, newMonthlyLocal)} a month against ${money(S, oldMonthlyLocal)} now. Affordability and credit were re-checked (credit score ${approval.creditScore}). A modelled fee of ${money(S, fee)} is paid in cash now and ${money(S, amount)} lands in cash.`;
  return { ...base, ok: true, approval, words };
}
export function applyFurtherAdvance(S, propId, amountLocal = null, purpose = '') {
  const q = furtherAdvanceQuote(S, propId, amountLocal, purpose);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  if (num(S.money.cash) < q.feeLocal)
    return { ok: false, msg: `The modelled further-advance fee on ${q.prop.name} is ${money(S, q.feeLocal)} in cash and you hold ${money(S, num(S.money.cash))}. Nothing was borrowed.` };
  const p = q.product;
  walletMove(S, -q.feeLocal, `Further advance fee, ${q.prop.name} (modelled)`, 'housing');
  walletMove(S, q.amountLocal, `Further advance on ${q.prop.name}${q.purpose ? ` for ${q.purpose}` : ''}`, 'housing');
  p.principalNative += toNative(S, q.prop, q.amountLocal);
  p.rateAnnual = q.blendedRate;
  if (p.type === 'tracker') p.margin = Number((q.blendedRate - eraPolicyRate(q.prop.country || S.country, S.year)).toFixed(4));
  p.monthlyNative = q.sim.monthlyNative;
  restateMortgage(S, q.prop);
  const msg = `You took a further advance of ${money(S, q.amountLocal)} on ${q.prop.name}${q.purpose ? ` for ${q.purpose}` : ''} for a modelled fee of ${money(S, q.feeLocal)}. The balance is now ${money(S, principalLocalOf(S, q.prop))} at a blended ${pct(q.blendedRate)} a year (modelled), ${money(S, q.newMonthlyLocal)} a month.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.feeLocal, landedLocal: q.amountLocal, quote: q };
}

/* ---------------- porting on a move ---------------- */
export function portingQuote(S, propId, targetId) {
  const prop = findMortgageProp(S, propId);
  const target = findMortgageProp(S, targetId);
  if (!prop || !target) return { ok: false, msg: 'Both homes must be yours to port a mortgage between them.' };
  const lock = mortgageKindLock(S, prop);
  if (lock) return { ok: false, msg: lock };
  const portLock = mortgageLockWords(S, prop, 'porting');
  if (portLock) return { ok: false, msg: portLock };
  const p = ensureMortgageProduct(S, prop);
  if (!p) return { ok: false, msg: `${prop.name} has no bank mortgage to port.` };
  if (target.id === prop.id) return { ok: false, msg: 'Porting moves the mortgage to a different home.' };
  if ((target.country || S.country) !== (prop.country || S.country))
    return { ok: false, msg: `A mortgage ports only to a home in the same country (modelled); ${target.name} is in ${countryName(target.country || S.country)} and the loan is in ${countryName(prop.country || S.country)}.` };
  if (num(target.monthsLeft) > 0 || num(target.nativeInstallmentRemaining) > 0 || num(target.equityRelease?.balance) > 0)
    return { ok: false, msg: `${target.name} already carries debt; a ported mortgage needs a clear title to land on (modelled).` };
  const principalLocal = principalLocalOf(S, prop);
  const maxOnTarget = Math.floor(valueLocalOf(target) * 0.9);
  const partialLocal = Math.max(0, principalLocal - maxOnTarget);
  const fee = feeLocal(S, prop, 300);
  const ercWaivedLocal = Math.round(principalLocal * ercPctNow(S, prop));
  const monthlyLocal = toLocal(S, prop, prop.nativeMonthlyInstallment);
  const base = { prop, target, product: p, principalLocal, partialLocal, feeLocal: fee,
    ercWaivedLocal, totalLocal: fee + partialLocal, monthlyLocal, basis: 'modelled' };
  const missed = Math.max(0, Math.round(Number(prop.missedMonths) || 0));
  if (missed > 0)
    return { ...base, ok: false, msg: `${prop.name} has ${plural(missed, 'missed instalment')} on it; the lender will not port the mortgage until the arrears are cured. Nothing was charged.` };
  const approval = bankLoanApproval(S, { monthlyLocal, amountLocal: principalLocal - partialLocal, replaceMonthlyLocal: monthlyLocal });
  if (!approval.ok)
    return { ...base, ok: false, approval, msg: `The lender refused to port the mortgage on affordability and credit: ${approval.msg} Nothing was charged.` };
  const words = `Port the ${money(S, principalLocal)} mortgage from ${prop.name} to ${target.name}: the same ${p.type} product at ${pct(p.rateAnnual)} a year and the same ${money(S, monthlyLocal)} a month move with you (modelled), so no early-repayment charge is due${ercWaivedLocal ? `, saving the modelled ${money(S, ercWaivedLocal)} charge leaving the product would have cost` : ''}. Affordability and credit were re-checked (credit score ${approval.creditScore}). ${partialLocal ? `${target.name} is worth ${money(S, valueLocalOf(target))}, so ${money(S, partialLocal)} of principal must be repaid at the move to stay inside the modelled 90% loan-to-value cap. ` : ''}A modelled porting fee of ${money(S, fee)} is paid in cash now, ${money(S, fee + partialLocal)} in all, and ${prop.name} is left with a clear title.`;
  return { ...base, ok: true, approval, words };
}
export function applyPorting(S, propId, targetId) {
  const q = portingQuote(S, propId, targetId);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  if (num(S.money.cash) < q.totalLocal)
    return { ok: false, msg: `Porting the mortgage to ${q.target.name} costs ${money(S, q.totalLocal)} in cash now (modelled) and you hold ${money(S, num(S.money.cash))}. Nothing was charged.` };
  const { prop, target, product: p } = q;
  walletMove(S, -q.feeLocal, `Mortgage porting fee, ${prop.name} to ${target.name} (modelled)`, 'housing');
  if (q.partialLocal > 0) {
    walletMove(S, -q.partialLocal, `Principal repaid at the move to port to ${target.name}`, 'housing');
    p.principalNative = Math.max(0, p.principalNative - toNative(S, prop, q.partialLocal));
    p.monthlyNative = null;
  }
  target.bankLoan = prop.bankLoan;
  target.monthsLeft = prop.monthsLeft;
  target.missedMonths = 0;
  prop.bankLoan = null;
  prop.nativeInstallmentRemaining = 0; prop.installmentRemaining = 0;
  prop.nativeMonthlyInstallment = 0; prop.monthsLeft = 0; prop.installmentMarkupShare = 0;
  restateMortgage(S, target);
  const msg = `You ported the mortgage from ${prop.name} to ${target.name} for ${money(S, q.totalLocal)} in cash (modelled)${q.ercWaivedLocal ? `, with no early-repayment charge where leaving would have cost a modelled ${money(S, q.ercWaivedLocal)}` : ''}. The balance on ${target.name} is ${money(S, principalLocalOf(S, target))} at ${pct(p.rateAnnual)} a year; ${prop.name} has a clear title.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.totalLocal, quote: q };
}

/* ---------------- term extension and shortening ---------------- */
export function termChangeQuote(S, propId, deltaMonths) {
  const prop = findMortgageProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const lock = mortgageKindLock(S, prop);
  if (lock) return { ok: false, msg: lock };
  const p = ensureMortgageProduct(S, prop);
  if (!p) return { ok: false, msg: `${prop.name} has no bank mortgage to change the term of.` };
  if (p.type === 'bridging')
    return { ok: false, msg: `A bridging loan on ${prop.name} has a fixed exit date; extending it is a new loan, not a term change.` };
  const monthsLeft = Math.max(1, Math.round(num(prop.monthsLeft)));
  const newMonths = monthsLeft + Math.round(Number(deltaMonths) || 0);
  const fee = feeLocal(S, prop, 100);
  const simOld = simulateMortgage({ principalNative: p.principalNative, rateAnnual: p.rateAnnual,
    months: monthsLeft, repaymentType: p.repaymentType, offsetNative: p.offsetNative || 0, monthlyNative: p.monthlyNative });
  const simNew = simulateMortgage({ principalNative: p.principalNative, rateAnnual: p.rateAnnual,
    months: Math.max(1, newMonths), repaymentType: p.repaymentType, offsetNative: p.offsetNative || 0 });
  const base = { prop, product: p, monthsLeft, newMonths, feeLocal: fee, simOld, simNew,
    oldMonthlyLocal: toLocal(S, prop, simOld.monthlyNative),
    newMonthlyLocal: toLocal(S, prop, simNew.monthlyNative),
    interestDeltaLocal: toLocal(S, prop, simNew.interestNative - simOld.interestNative), basis: 'modelled' };
  if (newMonths < 12 || newMonths > 480)
    return { ...base, ok: false, msg: `The term on ${prop.name} must stay between 1 year and 40 years (modelled); ${plural(monthsLeft, 'month')} are left, so that change does not fit. Nothing was charged.` };
  const age = Number(S.player?.age) || 0;
  if (deltaMonths > 0 && age + newMonths / 12 > 75)
    return { ...base, ok: false, msg: `The lender will not extend ${prop.name} past age 75 (modelled); at ${age} the longest term left is ${plural(Math.max(0, Math.floor((75 - age) * 12)), 'month')}. Nothing was charged.` };
  let approval = null;
  if (base.newMonthlyLocal > base.oldMonthlyLocal) {
    approval = bankLoanApproval(S, { monthlyLocal: base.newMonthlyLocal, amountLocal: principalLocalOf(S, prop), replaceMonthlyLocal: base.oldMonthlyLocal });
    if (!approval.ok)
      return { ...base, ok: false, approval, msg: `The lender refused the shorter term on affordability and credit: ${approval.msg} Nothing was charged.` };
  }
  const words = deltaMonths > 0
    ? `Extend ${prop.name} from ${plural(monthsLeft, 'month')} to ${plural(newMonths, 'month')} left: the payment falls from ${money(S, base.oldMonthlyLocal)} to ${money(S, base.newMonthlyLocal)} a month, and total interest rises by ${money(S, base.interestDeltaLocal)} over the longer term (modelled, at today's ${pct(p.rateAnnual)} rate). A modelled fee of ${money(S, fee)} is paid in cash now. The balance does not change.`
    : `Shorten ${prop.name} from ${plural(monthsLeft, 'month')} to ${plural(newMonths, 'month')} left: the payment rises from ${money(S, base.oldMonthlyLocal)} to ${money(S, base.newMonthlyLocal)} a month, and total interest falls by ${money(S, Math.abs(base.interestDeltaLocal))} over the shorter term (modelled, at today's ${pct(p.rateAnnual)} rate). Affordability and credit were re-checked. A modelled fee of ${money(S, fee)} is paid in cash now. The balance does not change.`;
  return { ...base, ok: true, approval, words };
}
export function applyTermChange(S, propId, deltaMonths) {
  const q = termChangeQuote(S, propId, deltaMonths);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  if (num(S.money.cash) < q.feeLocal)
    return { ok: false, msg: `The modelled term-change fee on ${q.prop.name} is ${money(S, q.feeLocal)} in cash and you hold ${money(S, num(S.money.cash))}. Nothing was charged.` };
  walletMove(S, -q.feeLocal, `Mortgage term change fee, ${q.prop.name} (modelled)`, 'housing');
  q.prop.monthsLeft = q.newMonths;
  q.product.monthlyNative = q.simNew.monthlyNative;
  restateMortgage(S, q.prop);
  const msg = `The term on ${q.prop.name} is now ${plural(q.prop.monthsLeft, 'month')} left at ${money(S, q.newMonthlyLocal)} a month (modelled fee ${money(S, q.feeLocal)} paid). Total interest ${q.interestDeltaLocal >= 0 ? `rises by ${money(S, q.interestDeltaLocal)}` : `falls by ${money(S, Math.abs(q.interestDeltaLocal))}`} at today's rate.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.feeLocal, quote: q };
}

/* ---------------- interest-only and repayment switch ---------------- */
export function repaymentTypeQuote(S, propId, toType, vehicle = '') {
  const prop = findMortgageProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const lock = mortgageKindLock(S, prop);
  if (lock) return { ok: false, msg: lock };
  const p = ensureMortgageProduct(S, prop);
  if (!p) return { ok: false, msg: `${prop.name} has no bank mortgage to switch.` };
  if (p.type === 'bridging')
    return { ok: false, msg: `A bridging loan on ${prop.name} is interest-only to its exit date already.` };
  if (toType === p.repaymentType)
    return { ok: false, msg: `${prop.name} is already ${toType === 'interestOnly' ? 'interest-only' : 'repayment'}.` };
  const fee = feeLocal(S, prop, 100);
  const monthsLeft = Math.max(1, Math.round(num(prop.monthsLeft)));
  const sim = simulateMortgage({ principalNative: p.principalNative, rateAnnual: p.rateAnnual,
    months: monthsLeft, repaymentType: toType, offsetNative: p.offsetNative || 0 });
  const principalLocal = principalLocalOf(S, prop);
  const base = { prop, product: p, toType, vehicle: String(vehicle || ''), feeLocal: fee, sim,
    principalLocal, oldMonthlyLocal: toLocal(S, prop, prop.nativeMonthlyInstallment),
    newMonthlyLocal: toLocal(S, prop, sim.monthlyNative), basis: 'modelled' };
  if (toType === 'interestOnly') {
    const ioLock = mortgageLockWords(S, prop, 'interestOnly');
    if (ioLock) return { ...base, ok: false, msg: ioLock };
    const maxLtv = mortgageMarket(prop.country || S.country).ioMaxLtv || 0.75;
    if (ltvOf(S, prop) > maxLtv)
      return { ...base, ok: false, msg: `Interest-only on ${prop.name} needs the balance inside a modelled ${Math.round(maxLtv * 100)}% loan-to-value cap; it stands at ${money(S, principalLocal)} against a value of ${money(S, valueLocalOf(prop))}. Nothing was charged.` };
    if (!['savings', 'investments', 'sale'].includes(base.vehicle))
      return { ...base, ok: false, msg: `The lender needs a named repayment vehicle for interest-only on ${prop.name}: savings, investments, or selling the home at the end (modelled). Name one and the warning stands in the quote. Nothing was charged.` };
    const vehicleLocal = base.vehicle === 'savings' ? Math.round(num(S.money.savings))
      : base.vehicle === 'investments' ? (S.investments || []).reduce((n, i) => n + num(i.valueLocal), 0)
      : valueLocalOf(prop);
    const words = `Switch ${prop.name} to interest-only: the payment falls from ${money(S, base.oldMonthlyLocal)} to ${money(S, base.newMonthlyLocal)} a month, but that pays interest only and the whole ${money(S, principalLocal)} is still due at the end in ${plural(monthsLeft, 'month')} (modelled). Your named repayment vehicle is ${base.vehicle === 'sale' ? 'selling the home' : base.vehicle}, standing at ${money(S, vehicleLocal)} today; if it does not cover ${money(S, principalLocal)} at the end, the home must be sold and any shortfall is still owed. A modelled fee of ${money(S, fee)} is paid in cash now.`;
    return { ...base, ok: true, vehicleLocal, words };
  }
  const approval = bankLoanApproval(S, { monthlyLocal: base.newMonthlyLocal, amountLocal: principalLocal, replaceMonthlyLocal: base.oldMonthlyLocal });
  if (!approval.ok)
    return { ...base, ok: false, approval, msg: `The lender refused the switch back to repayment on affordability and credit: ${approval.msg} Nothing was charged.` };
  const words = `Switch ${prop.name} back to repayment: the payment rises from ${money(S, base.oldMonthlyLocal)} to ${money(S, base.newMonthlyLocal)} a month and the balance of ${money(S, principalLocal)} is cleared over the ${plural(monthsLeft, 'month')} left (modelled). Affordability and credit were re-checked. A modelled fee of ${money(S, fee)} is paid in cash now.`;
  return { ...base, ok: true, approval, words };
}
export function applyRepaymentType(S, propId, toType, vehicle = '') {
  const q = repaymentTypeQuote(S, propId, toType, vehicle);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  if (num(S.money.cash) < q.feeLocal)
    return { ok: false, msg: `The modelled switch fee on ${q.prop.name} is ${money(S, q.feeLocal)} in cash and you hold ${money(S, num(S.money.cash))}. Nothing was charged.` };
  walletMove(S, -q.feeLocal, `Mortgage repayment-type switch fee, ${q.prop.name} (modelled)`, 'housing');
  q.product.repaymentType = toType;
  q.product.vehicle = toType === 'interestOnly' ? q.vehicle : null;
  q.product.monthlyNative = q.sim.monthlyNative;
  restateMortgage(S, q.prop);
  const msg = toType === 'interestOnly'
    ? `${q.prop.name} is interest-only now: ${money(S, q.newMonthlyLocal)} a month of interest, and the whole ${money(S, q.principalLocal)} due at the end in ${plural(q.prop.monthsLeft, 'month')}, to be repaid from ${q.vehicle === 'sale' ? 'selling the home' : q.vehicle} (modelled fee ${money(S, q.feeLocal)} paid). If the vehicle falls short, the home must be sold.`
    : `${q.prop.name} is repayment again: ${money(S, q.newMonthlyLocal)} a month clears the ${money(S, q.principalLocal)} balance over ${plural(q.prop.monthsLeft, 'month')} (modelled fee ${money(S, q.feeLocal)} paid).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.feeLocal, quote: q };
}

/* ---------------- offset savings ---------------- */
export function offsetQuote(S, propId, link = true) {
  const prop = findMortgageProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const lock = mortgageKindLock(S, prop);
  if (lock) return { ok: false, msg: lock };
  const p = ensureMortgageProduct(S, prop);
  if (!p) return { ok: false, msg: `${prop.name} has no bank mortgage to offset against.` };
  if (!link) {
    if (!p.offsetLinked) return { ok: false, msg: `No savings are linked to ${prop.name}.` };
    return { ok: true, prop, product: p, link: false, basis: 'modelled',
      words: `Unlink the offset savings from ${prop.name}: interest is charged on the whole balance again and the savings earn savings interest again (modelled). No fee.` };
  }
  const offsetLock = mortgageLockWords(S, prop, 'offset');
  if (offsetLock) return { ok: false, msg: offsetLock };
  if ((prop.country || S.country) !== S.country)
    return { ok: false, msg: `Offset savings must sit in the same country and money as the mortgage (modelled); ${prop.name} is in ${countryName(prop.country || S.country)} and your savings are in ${countryName(S.country)}.` };
  const savings = Math.max(0, Math.round(num(S.money.savings)));
  const linkedLocal = Math.min(savings, principalLocalOf(S, prop));
  if (!(linkedLocal > 0))
    return { ok: false, msg: `You hold no savings to link against ${prop.name}; offset needs savings in the bank first. Nothing was charged.` };
  const monthlySavingLocal = Math.round(linkedLocal * p.rateAnnual / 12);
  return { ok: true, prop, product: p, link: true, linkedLocal, monthlySavingLocal, basis: 'modelled',
    words: `Link ${money(S, linkedLocal)} of savings against ${prop.name}: interest is charged on the balance less that amount, saving about ${money(S, monthlySavingLocal)} a month at today's ${pct(p.rateAnnual)} rate, and the payment stays the same so the term shortens (modelled). The linked savings stay yours and can be withdrawn, but they earn no savings interest while linked, so the gain is the gap between the mortgage rate and the savings rate. No fee.` };
}
export function applyOffset(S, propId, link = true) {
  const q = offsetQuote(S, propId, link);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  const p = q.product;
  p.offsetLinked = !!link;
  p.offsetNative = link ? Math.min(Math.max(0, Math.round(num(S.money.savings))), p.principalNative) : 0;
  restateMortgage(S, q.prop);
  const msg = link
    ? `Offset savings of ${money(S, q.linkedLocal)} are linked to ${q.prop.name}: interest runs on the balance less that amount, the term is now ${plural(q.prop.monthsLeft, 'month')}, and the linked savings earn no savings interest while linked (modelled).`
    : `The offset savings are unlinked from ${q.prop.name}: interest runs on the whole balance again and the savings earn savings interest again (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, chargedLocal: 0, quote: q };
}

/* ---------------- bridging loan, bounded ---------------- */
export function bridgingQuote(S, propId, amountLocal = null, exitPlan = '') {
  const prop = findMortgageProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const bridgeLock = mortgageLockWords(S, prop, 'bridging');
  if (bridgeLock) return { ok: false, msg: bridgeLock };
  if (num(prop.monthsLeft) > 0 || num(prop.nativeInstallmentRemaining) > 0 || num(prop.equityRelease?.balance) > 0)
    return { ok: false, msg: `${prop.name} already carries debt; bridging here is first-charge only (modelled), so it needs a clear title. A further advance on the existing mortgage is the route on a mortgaged home.` };
  if (!['sale', 'remortgage'].includes(exitPlan))
    return { ok: false, msg: `A bridging loan needs a named exit before it is signed (modelled): selling ${prop.name}, or remortgaging onto a normal mortgage. Name the exit and the cost stands in the quote. Nothing was borrowed.` };
  const cid = prop.country || S.country;
  const valueLocal = valueLocalOf(prop);
  const maxLocal = Math.floor(valueLocal * 0.7);
  const amount = amountLocal == null ? Math.min(maxLocal, Math.round(valueLocal * 0.25)) : Math.round(Number(amountLocal) || 0);
  const rate = Number((mortgageRateFor(S, cid) + 0.06).toFixed(4));
  const arrangementLocal = Math.round(amount * 0.02);
  const legalLocal = feeLocal(S, prop, 800);
  const feesLocal = arrangementLocal + legalLocal;
  const monthlyInterestLocal = Math.round(amount * rate / 12);
  const banks = getBanksFor(cid, S.year);
  const lender = banks[0]?.name || null;
  const base = { prop, amountLocal: amount, maxLocal, rateAnnual: rate, arrangementLocal,
    legalLocal, feesLocal, cashLandedLocal: amount - feesLocal, monthlyInterestLocal,
    termMonths: 12, exitPlan, lender, basis: 'modelled' };
  if (!lender)
    return { ...base, ok: false, msg: `No lender is modelled in ${countryName(cid)} in ${S.year} to bridge with.` };
  if (!(amount > 0) || amount > maxLocal)
    return { ...base, ok: false, msg: `A bridging loan on ${prop.name} can be at most ${money(S, maxLocal)} (modelled 70% loan-to-value cap against a value of ${money(S, valueLocal)}). Nothing was borrowed.` };
  let approval = null;
  if (exitPlan === 'remortgage') {
    approval = bankLoanApproval(S, { monthlyLocal: monthlyInterestLocal, amountLocal: amount });
    if (!approval.ok)
      return { ...base, ok: false, approval, msg: `The bridging lender refused on affordability and credit for a remortgage exit: ${approval.msg} Nothing was borrowed.` };
  }
  const words = `Bridging loan on ${prop.name} from ${lender}: borrow ${money(S, amount)} for 12 months at ${pct(rate)} a year (modelled, 6 points over the mortgage rate), interest of ${money(S, monthlyInterestLocal)} a month, and the whole ${money(S, amount)} due at the end. Modelled fees are ${money(S, arrangementLocal)} arrangement (2%) and ${money(S, legalLocal)} legal, taken from the advance, so ${money(S, amount - feesLocal)} lands in cash. Your named exit is ${exitPlan === 'sale' ? `selling ${prop.name}` : 'remortgaging onto a normal mortgage, affordability re-checked then'}; if the exit fails, missed balloon payments put the home at risk of auction. This is expensive short-term money, bounded at a modelled 70% of the home's value.`;
  return { ...base, ok: true, approval, words };
}
export function applyBridging(S, propId, amountLocal = null, exitPlan = '') {
  const q = bridgingQuote(S, propId, amountLocal, exitPlan);
  if (!q.ok) return { ok: false, msg: q.msg || q.words };
  const prop = q.prop;
  const amountNative = toNative(S, prop, q.amountLocal);
  prop.bankLoan = { kind: 'bridging', lender: q.lender, annualRate: q.rateAnnual,
    months: q.termMonths, monthlyNative: null, titleHeld: true,
    approvedYear: S.year, approvedMonth: S.month,
    product: { type: 'bridging', rateAnnual: q.rateAnnual, margin: null,
      productMonthsLeft: q.termMonths, productMonthsTotal: q.termMonths,
      reversionRateAnnual: svrRate(S, prop.country || S.country),
      repaymentType: 'interestOnly', principalNative: amountNative, monthlyNative: null,
      termMonthsLeft: q.termMonths, offsetNative: 0, offsetLinked: false,
      overpaidThisYearNative: 0, allowanceYearStartAbs: absMonth(S),
      ercPctStart: 0, startedAbs: absMonth(S), exitPlan: q.exitPlan, basis: 'modelled' } };
  prop.monthsLeft = q.termMonths;
  prop.missedMonths = 0;
  restateMortgage(S, prop);
  walletMove(S, q.cashLandedLocal,
    `Bridging loan on ${prop.name} from ${q.lender}, after ${money(S, q.feesLocal)} modelled fees`, 'housing');
  const msg = `You took a bridging loan of ${money(S, q.amountLocal)} on ${prop.name} from ${q.lender} at ${pct(q.rateAnnual)} a year (modelled): ${money(S, q.cashLandedLocal)} landed after ${money(S, q.feesLocal)} modelled fees, interest of ${money(S, q.monthlyInterestLocal)} a month, and the whole ${money(S, q.amountLocal)} due in 12 months, exit by ${q.exitPlan === 'sale' ? `selling ${prop.name}` : 'remortgaging'}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, landedLocal: q.cashLandedLocal, chargedLocal: q.feesLocal, quote: q };
}

/* ---------------- action dispatch and panel ---------------- */
export function mortgageLifecycleAction(S, kind, propId, arg = '') {
  const [a, b] = String(arg || '').split(':');
  switch (kind) {
    case 'transfer': return applyProductTransfer(S, propId, a || 'fixed', Number(b) || 24);
    case 'remortgage': return applyRemortgage(S, propId, a || 'fixed', Number(b) || 24);
    case 'overpay': return applyOverpay(S, propId, a ? Number(a) : null);
    case 'advance': return applyFurtherAdvance(S, propId, a ? Number(a) : null);
    case 'port': return applyPorting(S, propId, a);
    case 'term': return applyTermChange(S, propId, Number(a) || 0);
    case 'io': return applyRepaymentType(S, propId, 'interestOnly', a || 'sale');
    case 'repayment': return applyRepaymentType(S, propId, 'repayment');
    case 'offset': return applyOffset(S, propId, a !== 'off');
    case 'bridging': return applyBridging(S, propId, null, a || 'sale');
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}

/* Home-tab panel: one block per home with a mortgage product (or a
   clear title a bridging loan could land on), each fact once, every
   button carrying its exact quoted cash figure. Locks print as the
   sentence, not a dead button. */
export function renderMortgageHtml(S, esc) {
  if (!S?.housing?.properties?.length || (Number(S.player?.age) || 0) < 18) return '';
  const blocks = [];
  for (const prop of allProps(S)) {
    if (!prop || prop.ruralCabin || prop.units?.length) continue;
    const hasDebt = num(prop.monthsLeft) > 0 || num(prop.nativeInstallmentRemaining) > 0;
    const loan = prop.bankLoan && typeof prop.bankLoan === 'object' ? prop.bankLoan : null;
    if (!hasDebt && !(valueLocalOf(prop) > 0)) continue;
    if (hasDebt && loan?.kind !== 'mortgage' && loan?.kind !== 'bridging') continue;
    const btn = (kind, label, arg = '') =>
      `<button class="btn btn-sm" data-action="mortgage-life" data-kind="${kind}" data-id="${esc(prop.id)}"${arg ? ` data-arg="${esc(arg)}"` : ''}>${esc(label)}</button>`;
    const lines = [];
    const buttons = [];
    if (!hasDebt) {
      const q = bridgingQuote(S, prop.id, null, 'sale');
      if (q.ok) {
        lines.push(`<p>${esc(q.words)}</p>`);
        buttons.push(btn('bridging', `Bridging loan · borrow ${money(S, q.amountLocal)}, ${money(S, q.cashLandedLocal)} lands (modelled)`, 'sale'));
        const q2 = bridgingQuote(S, prop.id, null, 'remortgage');
        if (q2.ok) buttons.push(btn('bridging', `Bridging loan, remortgage exit · borrow ${money(S, q2.amountLocal)} (modelled)`, 'remortgage'));
      }
      if (!blocks.length && !lines.length) continue;
      if (lines.length) blocks.push(`<div class="ui-mb-2"><strong>${esc(prop.name)}</strong>${lines.join('')}<div class="ui-cluster">${buttons.join('')}</div></div>`);
      continue;
    }
    lines.push(`<p>${esc(mortgageProductWords(S, prop))}</p>`);
    const p = ensureMortgageProduct(S, prop);
    if (!p) continue;
    const show = (q, kind, label, arg) => {
      if (q.ok) { lines.push(`<p>${esc(q.words)}</p>`); buttons.push(btn(kind, label, arg)); }
      else if (q.msg) lines.push(`<p class="muted">${esc(q.msg)}</p>`);
    };
    if (p.type !== 'bridging') {
      const tq = productTransferQuote(S, prop.id, 'fixed', 24);
      show(tq, 'transfer', `Product transfer, fixed 2 years · ${money(S, tq.totalLocal || 0)} cash (modelled)`, 'fixed:24');
      const rq = remortgageQuote(S, prop.id, 'fixed', 24);
      show(rq, 'remortgage', `Remortgage, fixed 2 years · ${money(S, rq.totalLocal || 0)} cash (modelled)`, 'fixed:24');
      const allowanceLocal = toLocal(S, prop, overpayAllowanceNative(S, prop));
      const overAmt = Math.min(allowanceLocal, Math.max(0, Math.round(num(S.money.cash))));
      if (overAmt > 0) {
        const oq = overpayQuote(S, prop.id, overAmt);
        show(oq, 'overpay', `Overpay ${money(S, overAmt)} inside the allowance · no charge`, String(overAmt));
      }
      const aq = furtherAdvanceQuote(S, prop.id);
      show(aq, 'advance', `Further advance · borrow ${money(S, aq.amountLocal || 0)} (modelled)`);
      for (const target of allProps(S)) {
        if (target.id === prop.id || target.units?.length) continue;
        if (num(target.monthsLeft) > 0 || num(target.nativeInstallmentRemaining) > 0) continue;
        const pq = portingQuote(S, prop.id, target.id);
        if (pq.ok) show(pq, 'port', `Port mortgage to ${target.name} · ${money(S, pq.totalLocal)} cash (modelled)`, target.id);
      }
      const ext = termChangeQuote(S, prop.id, 60);
      if (ext.ok) show(ext, 'term', `Extend term 5 years · ${money(S, ext.newMonthlyLocal)} a month (modelled)`, '60');
      const shr = termChangeQuote(S, prop.id, -60);
      if (shr.ok) show(shr, 'term', `Shorten term 5 years · ${money(S, shr.newMonthlyLocal)} a month (modelled)`, '-60');
      if (p.repaymentType === 'repayment') {
        const iq = repaymentTypeQuote(S, prop.id, 'interestOnly', 'sale');
        show(iq, 'io', `Switch to interest-only · ${money(S, iq.newMonthlyLocal || 0)} a month, balance due at the end (modelled)`, 'sale');
      } else {
        const rq2 = repaymentTypeQuote(S, prop.id, 'repayment');
        show(rq2, 'repayment', `Switch back to repayment · ${money(S, rq2.newMonthlyLocal || 0)} a month (modelled)`);
      }
      const oq2 = offsetQuote(S, prop.id, !p.offsetLinked);
      show(oq2, 'offset', p.offsetLinked ? 'Unlink offset savings' : `Link offset savings · ${money(S, oq2.linkedLocal || 0)} (modelled)`, p.offsetLinked ? 'off' : 'on');
    } else {
      const rq = remortgageQuote(S, prop.id, 'fixed', 24);
      show(rq, 'remortgage', `Remortgage exit, fixed 2 years · ${money(S, rq.totalLocal || 0)} cash (modelled)`, 'fixed:24');
      const oq = overpayQuote(S, prop.id, null);
      if (oq.ok) show(oq, 'overpay', `Repay bridging loan · ${money(S, oq.totalLocal)} cash`);
    }
    blocks.push(`<div class="ui-mb-2"><strong>${esc(prop.name)}</strong>${lines.join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`);
  }
  if (!blocks.length) return '';
  return `<div class="card"><div class="section-head"><h3>Mortgage products</h3><span class="muted">Modelled figures, named before you commit</span></div>${blocks.join('')}</div>`;
}
