/* Weak31-A — Islamic & ethical finance.

   What was missing: the basis file named which employers run an
   Islamic operation, a sovereign sukuk and a screened fund sat in the
   market catalogue, and the Gam'iya circle already ran — but no
   murabaha or diminishing musharaka home finance, no takaful, and no
   profit-share savings existed anywhere. A player who would not take
   an interest mortgage had only cash or the builder's Aqsat.

   One owner for the quotes, wired into the records that already exist
   so nothing is billed twice:
   - Murabaha / musharaka book through finalizePropertyPurchase as a
     plan on the deed (nativeMonthlyInstallment / monthsLeft /
     bankLoan.islamic), so the ONE property-instalment settlement,
     bankLoanApproval, net worth (installmentMarkupShare) and early
     repayment all read them. No second debt record.
   - Family takaful is an alternative to life cover (never both),
     stored beside it and read by the same death payout. Motor and
     home takaful ride the existing car tier / per-home cover record
     with a contribution loading, so compulsory-cover law, claim
     shares and excesses stay the ones already modelled.
   - Profit-share savings is its own balance (S.money.islamic),
     counted in net worth and zakat, profit credited monthly.
   - Sukuk / screened fund stay market assets (completeLifeSystems);
     this file only widens where they are offered and names them.

   Every figure is MODELLED and labelled modelled where printed.
   No money printer: murabaha profit is priced off the conventional
   mortgage rate for this borrower plus a modelled spread, so its
   total sits above the conventional total it is compared with;
   musharaka rent is the same rate plus spread on the bank's falling
   share; takaful contributions carry a modelled wakala loading over
   the conventional premium and the December surplus returns only a
   modelled share of a claim-free year, so expected net cost stays
   above the conventional premium; profit-share savings expects the
   savings rate less a modelled spread and can pay nothing in a bad
   month. Late murabaha/musharaka money goes to charity, never into
   the debt, so arrears cannot compound. */
import { recordJournal, walletMove, recordLedgerEntry } from '../core/schema.js';
import { hashSeed } from '../core/rng.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraDepositRates, eraLocalCost, convertCurrency } from '../data/economy.js';
import { islamicWindowFrom, islamicWindowOpen } from '../data/islamicBankingBasis.js';
import { mortgageRateFor, monthlyMortgagePayment } from './worldEvents.js';
import { lifeInsuranceQuote, unmanagedSeriousCondition, familyBeneficiary, LIFE_TIERS } from './insuranceCompletion.js';

export const MURABAHA_SPREAD = 0.004; /* modelled profit-rate spread over the conventional mortgage rate */
export const MUSHARAKA_SPREAD = 0.003; /* modelled rent-rate spread over the conventional mortgage rate */
export const TAKAFUL_LOADING = 1.10; /* modelled wakala fee over the conventional premium */
export const TAKAFUL_SURPLUS_MAX = 0.10; /* modelled: at most a tenth of a claim-free year's contributions back */
export const HALAL_SAVINGS_SPREAD = 0.85; /* modelled: expected profit is the savings rate times this */
const periodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 0);
const pct = r => `${(r * 100).toFixed(1)}%`;

/* The honest lock sentence, one owner: panel, refusals and plan
   market all print this shape. */
export function islamicLockWords(S, countryId = S?.country) {
  const from = islamicWindowFrom(countryId);
  const name = getCountry(countryId).name;
  if (from == null)
    return `No retail Islamic bank window is modelled in ${name}, so murabaha, takaful and profit-share savings are not sold here. The Gam'iya-style circle and the screened market funds are the ethical routes this market has.`;
  if (!islamicWindowOpen(countryId, S?.year))
    return `Islamic banking has not reached ${name} yet in ${S?.year}: the first retail window is modelled from ${from}. Nothing is sold before then.`;
  return '';
}
export function islamicOpen(S, countryId = S?.country) {
  return islamicWindowOpen(countryId, S?.year);
}

/* Old-save repair: the record starts empty, never invented; a
   malformed balance heals to a shell, a real balance is kept exact. */
export function ensureIslamicFinance(S) {
  if (!S.money || typeof S.money !== 'object') return null;
  if (!S.money.islamic || typeof S.money.islamic !== 'object' || Array.isArray(S.money.islamic))
    S.money.islamic = { savingsBalance: 0, savingsProfitTotal: 0, savingsOpenedIdx: null, savingsLastProfitIdx: null, charityPaidTotal: 0 };
  const r = S.money.islamic;
  for (const k of ['savingsBalance', 'savingsProfitTotal', 'charityPaidTotal'])
    r[k] = Number.isFinite(Number(r[k])) ? Math.max(0, Math.round(Number(r[k]) * 100) / 100) : 0;
  if (!Number.isFinite(Number(r.savingsOpenedIdx))) r.savingsOpenedIdx = r.savingsBalance > 0 ? periodOf(S) : null;
  if (!Number.isFinite(Number(r.savingsLastProfitIdx))) r.savingsLastProfitIdx = null;
  if (S.insurance && S.insurance.takafulFamily != null
      && (typeof S.insurance.takafulFamily !== 'object' || !LIFE_TIERS[S.insurance.takafulFamily.tier]
        || !Number.isFinite(Number(S.insurance.takafulFamily.monthlyContribution))))
    S.insurance.takafulFamily = null;
  return r;
}
export function islamicSavingsBalance(S) {
  return Math.max(0, Number(S?.money?.islamic?.savingsBalance) || 0);
}

/* ------------------------------------------------------------------ *
   Home finance quotes. cashPriceNative is the home's cash price in
   the home country's money; downNative is paid at signing. The
   conventional comparison is the same down payment and term at this
   borrower's mortgage rate (mortgageRateFor), named every time. */
export function islamicHomeQuote(S, { kind = 'murabaha', country = S.country, cashPriceNative = 0, downNative = 0, years = 15 } = {}) {
  const months = Math.max(12, Math.round(years) * 12);
  const financedNative = Math.max(0, Math.round(cashPriceNative) - Math.round(downNative));
  const convRate = mortgageRateFor(S, country);
  const convMonthlyNative = monthlyMortgagePayment(financedNative, years, convRate);
  const convTotalNative = Math.round(downNative) + convMonthlyNative * months;
  const base = { kind, country, years, months, cashPriceNative: Math.round(cashPriceNative),
    downNative: Math.round(downNative), financedNative, convRate, convMonthlyNative, convTotalNative, modelled: true };
  if (!islamicOpen(S, country))
    return { ...base, ok: false, words: islamicLockWords(S, country) };
  if (!(financedNative > 0))
    return { ...base, ok: false, words: 'There is nothing to finance: the down payment already covers the cash price.' };
  if (kind === 'musharaka') {
    const rentRate = convRate + MUSHARAKA_SPREAD;
    const buyoutNative = Math.ceil(financedNative / months);
    let share = financedNative, totalRentNative = 0, firstMonthlyNative = 0, lastMonthlyNative = 0;
    for (let m = 0; m < months && share > 0; m++) {
      const rent = Math.round(share * rentRate / 12);
      const due = Math.min(buyoutNative, share) + rent;
      if (m === 0) firstMonthlyNative = due;
      lastMonthlyNative = due;
      totalRentNative += rent;
      share -= Math.min(buyoutNative, share);
    }
    const totalNative = Math.round(downNative) + financedNative + totalRentNative;
    const words = `Diminishing musharaka (modelled): you and the bank own the home together. Your ${formatMoney(Math.round(downNative), country)} down payment is your first share; the bank's share is ${formatMoney(financedNative, country)}. Each month you buy ${formatMoney(buyoutNative, country)} of the bank's share and pay rent on what the bank still owns at ${pct(rentRate)} a year, so the payment falls from ${formatMoney(firstMonthlyNative, country)} to ${formatMoney(lastMonthlyNative, country)} over ${years} years. Total paid ${formatMoney(totalNative, country)} if every payment is on time, against a cash price of ${formatMoney(Math.round(cashPriceNative), country)}. The same home on a conventional mortgage at ${pct(convRate)} a year would cost ${formatMoney(convMonthlyNative, country)} a month and ${formatMoney(convTotalNative, country)} in all. A late payment goes to charity, not to the bank, and never grows the bank's share.`;
    return { ...base, ok: true, rentRate, buyoutNative, firstMonthlyNative, lastMonthlyNative,
      monthlyNative: firstMonthlyNative, totalRentNative, totalNative,
      markupShare: totalNative - Math.round(downNative) > 0
        ? Math.min(0.9, Math.max(0, totalRentNative / (totalNative - Math.round(downNative)))) : 0, words };
  }
  const profitRate = convRate + MURABAHA_SPREAD;
  const monthlyNative = monthlyMortgagePayment(financedNative, years, profitRate);
  const totalNative = Math.round(downNative) + monthlyNative * months;
  const salePriceNative = totalNative;
  const profitNative = totalNative - Math.round(cashPriceNative);
  const words = `Murabaha (modelled): the bank buys the home for its cash price of ${formatMoney(Math.round(cashPriceNative), country)} and sells it to you for a fixed ${formatMoney(salePriceNative, country)} — the cash price plus ${formatMoney(profitNative, country)} of profit at ${pct(profitRate)} a year. You pay ${formatMoney(Math.round(downNative), country)} down and then ${formatMoney(monthlyNative, country)} a month for ${years} years; the total never changes. The same home on a conventional mortgage at ${pct(convRate)} a year would cost ${formatMoney(convMonthlyNative, country)} a month and ${formatMoney(convTotalNative, country)} in all, so murabaha costs ${formatMoney(Math.abs(totalNative - convTotalNative), country)} ${totalNative >= convTotalNative ? 'more' : 'less'} in all. A late payment goes to charity, not to the bank, and never grows the price. Settling early earns a modelled rebate of the profit not yet due.`;
  return { ...base, ok: true, profitRate, monthlyNative, totalNative, salePriceNative, profitNative,
    markupShare: monthlyNative * months > 0
      ? Math.min(0.9, Math.max(0, (monthlyNative * months - financedNative) / (monthlyNative * months))) : 0, words };
}

/* The plan record finalizePropertyPurchase books on the deed. */
export function islamicHomePlan(S, quote, approval) {
  const label = quote.kind === 'musharaka'
    ? `${quote.years}-year diminishing musharaka (modelled)`
    : `${quote.years}-year murabaha (modelled)`;
  return {
    months: quote.months,
    nativeRemaining: quote.totalNative - quote.downNative,
    nativeMonthlyInst: quote.monthlyNative,
    planKind: label,
    annualRate: null, /* no interest rate exists to print; the profit/rent rate is on the islamic record */
    approval,
    bankKind: quote.kind,
    lender: 'Islamic bank',
    markupShare: quote.markupShare,
    islamic: quote.kind === 'musharaka'
      ? { kind: 'musharaka', cashPriceNative: quote.cashPriceNative, bankShareNative: quote.financedNative,
          buyoutNative: quote.buyoutNative, rentRateAnnual: quote.rentRate,
          totalNative: quote.totalNative, charityDueNative: 0, modelled: true }
      : { kind: 'murabaha', cashPriceNative: quote.cashPriceNative, salePriceNative: quote.salePriceNative,
          profitNative: quote.profitNative, profitRateAnnual: quote.profitRate,
          charityDueNative: 0, modelled: true }
  };
}

/* What this month's instalment on an Islamic deed actually is.
   Murabaha is fixed; musharaka falls as the bank's share falls.
   Pure read: the settlement and any quote print the same figure. */
export function islamicInstalmentDueNative(prop) {
  const isl = prop?.bankLoan?.islamic;
  if (!isl) return Math.min(Number(prop?.nativeMonthlyInstallment) || 0, Math.max(0, Number(prop?.nativeInstallmentRemaining) || 0));
  if (isl.kind === 'musharaka') {
    const share = Math.max(0, Number(isl.bankShareNative) || 0);
    if (!(share > 0)) return 0;
    return Math.min(Number(isl.buyoutNative) || 0, share) + Math.round(share * (Number(isl.rentRateAnnual) || 0) / 12);
  }
  return Math.min(Number(prop.nativeMonthlyInstallment) || 0, Math.max(0, Number(prop.nativeInstallmentRemaining) || 0));
}

/* ------------------------------------------------------------------ *
   Profit-share (mudaraba) savings. Expected profit is the era
   savings rate less the modelled spread; the month's actual profit
   is a deterministic share of that expectation and can be nothing.
   It is not guaranteed and it is not interest, and the words say so
   every time. Early withdrawal inside three months pays a modelled
   0.5% fee, so deposit-profit-withdraw cannot farm a month. */
export function halalSavingsQuote(S, amountLocal = 0) {
  const rec = ensureIslamicFinance(S);
  const balance = rec ? rec.savingsBalance : 0;
  const expectedRate = eraDepositRates(S.country, S.year).savings * HALAL_SAVINGS_SPREAD;
  const amount = Math.floor(Number(amountLocal) || 0);
  const words = `Profit-share savings (modelled): your money is invested with the bank and you share the profit. Expected profit is about ${pct(expectedRate)} a year on the balance, paid monthly, but it is not guaranteed and it is not interest — a bad month can pay nothing. Taking money out inside three months of putting it in costs a modelled 0.5% fee.`;
  if (!islamicOpen(S)) return { ok: false, balance, expectedRate, amount, words: islamicLockWords(S) };
  if ((Number(S.player?.age) || 0) < 18)
    return { ok: false, balance, expectedRate, amount, words: 'Profit-share savings open at 18. Until then your parents hold what is yours.' };
  return { ok: true, balance, expectedRate, amount, words };
}
export function depositHalalSavings(S, amountLocal) {
  const q = halalSavingsQuote(S, amountLocal);
  if (!q.ok) return { ok: false, msg: q.words };
  const amt = q.amount;
  if (!(amt > 0)) return { ok: false, msg: 'Put in an amount more than nothing.' };
  if ((Number(S.money.cash) || 0) < amt)
    return { ok: false, msg: `You hold ${formatMoney(Math.max(0, Math.floor(S.money.cash)), S.country)} in cash; that deposit needs ${formatMoney(amt, S.country)}. Nothing moved.` };
  const rec = ensureIslamicFinance(S);
  walletMove(S, -amt, 'Deposited into profit-share savings (modelled)', 'bank');
  rec.savingsBalance = Math.round((rec.savingsBalance + amt) * 100) / 100;
  recordLedgerEntry(S, amt, 'Deposited into profit-share savings (modelled)', 'bank', 'islamicSavings', rec.savingsBalance);
  if (rec.savingsOpenedIdx == null || rec.savingsBalance <= amt) rec.savingsOpenedIdx = periodOf(S);
  rec.savingsLastDepositIdx = periodOf(S);
  recordJournal(S, `Put ${formatMoney(amt, S.country)} into profit-share savings (modelled). Expected profit is about ${pct(q.expectedRate)} a year, paid monthly, not guaranteed and not interest.`, 'money');
  return { ok: true, msg: `Deposited ${formatMoney(amt, S.country)} into profit-share savings. Balance ${formatMoney(rec.savingsBalance, S.country)}.` };
}
export function halalSavingsWithdrawQuote(S, amountLocal = null) {
  const rec = ensureIslamicFinance(S);
  const balance = rec ? rec.savingsBalance : 0;
  const amt = amountLocal == null ? balance : Math.round((Number(amountLocal) || 0) * 100) / 100;
  const heldMonths = rec?.savingsLastDepositIdx != null ? periodOf(S) - rec.savingsLastDepositIdx : 99;
  const fee = heldMonths < 3 ? Math.round(amt * 0.005 * 100) / 100 : 0;
  return { ok: amt > 0 && amt <= balance, balance, amount: amt, fee, net: Math.round((amt - fee) * 100) / 100, heldMonths,
    words: fee > 0
      ? `Taking out ${formatMoney(amt, S.country)} inside three months costs a modelled ${formatMoney(fee, S.country)} fee, so ${formatMoney(amt - fee, S.country)} reaches your cash.`
      : `Taking out ${formatMoney(amt, S.country)} costs no fee; the whole amount reaches your cash.` };
}
export function withdrawHalalSavings(S, amountLocal = null) {
  const q = halalSavingsWithdrawQuote(S, amountLocal);
  if (!(q.amount > 0)) return { ok: false, msg: 'There is nothing in profit-share savings to take out.' };
  if (!q.ok) return { ok: false, msg: `Profit-share savings hold ${formatMoney(q.balance, S.country)}; that withdrawal is more. Nothing moved.` };
  const rec = ensureIslamicFinance(S);
  rec.savingsBalance = Math.round((rec.savingsBalance - q.amount) * 100) / 100;
  recordLedgerEntry(S, -q.amount, `Withdrew from profit-share savings${q.fee > 0 ? ` (${formatMoney(q.fee, S.country)} modelled early fee)` : ''}`, 'bank', 'islamicSavings', rec.savingsBalance);
  walletMove(S, q.net, `Withdrew from profit-share savings${q.fee > 0 ? ` after a ${formatMoney(q.fee, S.country)} modelled early fee` : ''}`, 'bank');
  if (rec.savingsBalance <= 0) { rec.savingsOpenedIdx = null; rec.savingsLastDepositIdx = null; }
  recordJournal(S, `Took ${formatMoney(q.net, S.country)} out of profit-share savings${q.fee > 0 ? `, after a modelled ${formatMoney(q.fee, S.country)} early fee` : ''}. ${formatMoney(rec.savingsBalance, S.country)} stays invested.`, 'money');
  return { ok: true, msg: `Withdrew ${formatMoney(q.net, S.country)}. Balance ${formatMoney(rec.savingsBalance, S.country)}.` };
}

/* ------------------------------------------------------------------ *
   Takaful. Contributions go into a shared pool; the operator takes
   a modelled wakala fee (the loading over the conventional premium);
   a claim-free year returns a modelled surplus share in December.
   Family takaful mirrors life cover's sum and waiting window and
   cannot be held beside it, so the same death is never paid twice. */
export function takafulFamilyPolicy(S) {
  const p = S?.insurance?.takafulFamily;
  return p && typeof p === 'object' && LIFE_TIERS[p.tier] ? p : null;
}
export function takafulFamilyQuote(S, tierKey = 'standard') {
  const life = lifeInsuranceQuote(S, tierKey);
  if (!life) return null;
  const monthlyContribution = Math.max(1, Math.round(life.monthlyPremium * TAKAFUL_LOADING));
  const words = `Family takaful (modelled): members pay contributions into one pool that pays the family of a member who dies. ${formatMoney(life.sumAssured, S.country)} of cover for ${formatMoney(monthlyContribution, S.country)} a month. The operator's modelled wakala fee is inside that figure; a claim-free year returns a modelled surplus share of up to ${Math.round(TAKAFUL_SURPLUS_MAX * 100)}% of the year's contributions each December. The first three months return contributions only. It cannot be held beside life insurance, so the same death is never paid twice.`;
  if (!islamicOpen(S)) return { ok: false, ...life, monthlyContribution, words: islamicLockWords(S) };
  return { ok: true, ...life, monthlyContribution, words };
}
export function setTakafulFamily(S, tierKey) {
  S.insurance = S.insurance || {};
  const age = Number(S.player?.age) || 0;
  const current = takafulFamilyPolicy(S);
  if (tierKey === 'none' || tierKey === null) {
    if (!current) return { ok: false, msg: 'You hold no family takaful to cancel.' };
    let note = '';
    if (current.sinceIdx === periodOf(S) && Number(current.paidThroughIdx || 0) < periodOf(S)) {
      walletMove(S, -current.monthlyContribution, 'Family takaful contribution for the month cover was held', 'money');
      current.paidThroughIdx = periodOf(S);
      note = ` The contribution for the month cover was held, ${formatMoney(current.monthlyContribution, S.country)}, is charged now.`;
    }
    S.insurance.takafulFamily = null;
    recordJournal(S, `Cancelled family takaful (modelled). No payout stands behind your family from the pool now.${note}`, 'money');
    return { ok: true, msg: `Family takaful: off.${note}` };
  }
  const quote = takafulFamilyQuote(S, tierKey);
  if (!quote) return { ok: false, msg: 'Unknown takaful level.' };
  if (!quote.ok) return { ok: false, msg: quote.words };
  if (age < 18) return { ok: false, msg: 'Family takaful is for an adult. Your parents hold what is yours until you are 18.' };
  if (S.insurance.life)
    return { ok: false, msg: 'You already hold life insurance. Cancel it first: family takaful and life cover cannot both pay for the same death.' };
  if (current?.tier === tierKey)
    return { ok: false, msg: `You already hold family takaful: ${formatMoney(current.sumAssured, S.country)} of cover for ${formatMoney(current.monthlyContribution, S.country)} a month (modelled).` };
  if (age > 70) return { ok: false, msg: `New family takaful is not sold past 70 in this modelled market; you are ${age}. Cover bought earlier runs to 80.` };
  const serious = unmanagedSeriousCondition(S);
  if (serious) return { ok: false, msg: `The takaful operator declined: ${String(serious.label || serious.id).toLowerCase()} is recorded and not under treatment, so new family cover is not sold against it (modelled underwriting). Treatment first, then apply again.` };
  if ((Number(S.money.cash) || 0) < quote.monthlyContribution)
    return { ok: false, msg: `Family takaful costs ${formatMoney(quote.monthlyContribution, S.country)} a month (modelled). You hold ${formatMoney(Math.max(0, Math.floor(S.money.cash)), S.country)} in cash.` };
  S.insurance.takafulFamily = { tier: tierKey, label: 'Family takaful', sumAssured: quote.sumAssured,
    monthlyContribution: quote.monthlyContribution, sinceIdx: periodOf(S),
    paidThroughIdx: current?.paidThroughIdx || 0,
    contributionsPaid: current?.contributionsPaid || 0,
    contributionsThisYear: current?.contributionsThisYear || 0,
    contributionsYear: S.year, modelled: true };
  const ben = familyBeneficiary(S);
  const benWords = ben ? ` It pays ${ben.fullName || ben.firstName} if you die.`
    : ' No living spouse or child is recorded, so with no beneficiary it would fall into your estate.';
  const msg = `Family takaful (modelled): ${formatMoney(quote.sumAssured, S.country)} of cover for ${formatMoney(quote.monthlyContribution, S.country)} a month into the pool.${benWords} The first three months return contributions only; the full sum stands after that. Cover runs to age 80.`;
  recordJournal(S, `Joined family takaful (modelled): ${formatMoney(quote.sumAssured, S.country)} of cover for ${formatMoney(quote.monthlyContribution, S.country)} a month.${benWords}`, 'money');
  return { ok: true, msg };
}

/* Motor / home takaful quotes: the conventional premium for the same
   cover, plus the modelled wakala loading. The setters live with the
   cover owners (economyEngine car tier, propertyLandlord home cover)
   so compulsory-cover law and claim records stay single. */
export function takafulContributionFor(baseMonthly) {
  return Math.max(0, Math.round((Number(baseMonthly) || 0) * TAKAFUL_LOADING));
}
export function takafulMotorWords(S, baseMonthly) {
  const contribution = takafulContributionFor(baseMonthly);
  return `Motor takaful (modelled): comprehensive cover through a shared pool for ${formatMoney(contribution, S.country)} a month, against ${formatMoney(Math.round(baseMonthly), S.country)} for conventional comprehensive cover. The operator's modelled wakala fee is inside the contribution. A crash claim leaves you the same modelled 15% share of the repair bill as comprehensive cover, and a claim-free year returns a modelled surplus share of up to ${Math.round(TAKAFUL_SURPLUS_MAX * 100)}% of the year's contributions each December.`;
}
export function takafulHomeWords(S, baseMonthly) {
  const contribution = takafulContributionFor(baseMonthly);
  return `Home takaful (modelled): full home cover through a shared pool for ${formatMoney(contribution, S.country)} a month, against ${formatMoney(Math.round(baseMonthly), S.country)} for conventional full cover. The operator's modelled wakala fee is inside the contribution. A repair claim pays the same modelled share after the same excess as full cover, and a claim-free year returns a modelled surplus share of up to ${Math.round(TAKAFUL_SURPLUS_MAX * 100)}% of the year's contributions each December.`;
}

/* December surplus for one pool: a deterministic modelled share of
   the year's contributions, nothing after a claim year, nothing for
   a part year under six contributions. Pure: quote and settlement
   read the same figure. */
export function takafulSurplusFor(S, kind, contributionsThisYear, claimedThisYear) {
  const paid = Math.max(0, Math.round(Number(contributionsThisYear) || 0));
  if (!(paid > 0) || claimedThisYear) return 0;
  const share = (hashSeed(`takaful-surplus|${kind}|${S.country}|${S.year}`) % 1000) / 1000 * TAKAFUL_SURPLUS_MAX;
  return Math.round(paid * share);
}

/* ------------------------------------------------------------------ *
   The monthly Islamic tick, called once inside the ONE household
   settlement (settleRecurringHouseholdItems): profit-share profit
   credited to the balance, and December takaful surplus credited to
   cash through the summary. Contributions themselves bill with the
   other premiums in that settlement and the per-home charge loop,
   so no product is charged in two places. Returns the cash delta. */
export function tickIslamicFinanceMonth(S, summary) {
  const rec = ensureIslamicFinance(S);
  if (!rec) return 0;
  let d = 0;
  const nowIdx = periodOf(S);
  if (rec.savingsBalance > 0 && rec.savingsOpenedIdx != null && rec.savingsOpenedIdx < nowIdx
      && rec.savingsLastProfitIdx !== nowIdx) {
    rec.savingsLastProfitIdx = nowIdx;
    const expectedRate = eraDepositRates(S.country, S.year).savings * HALAL_SAVINGS_SPREAD;
    /* Deterministic month factor 0 to 2 of expectation, mean 1: the
       expected figure printed is the mean, and a bad month pays near
       nothing. Expected profit stays under the savings rate by the
       modelled spread. */
    const factor = (hashSeed(`halal-profit|${S.country}|${S.year}|${S.month}`) % 1000) / 1000 * 2;
    const profit = Math.round(rec.savingsBalance * expectedRate / 12 * factor * 100) / 100;
    if (profit > 0) {
      rec.savingsBalance = Math.round((rec.savingsBalance + profit) * 100) / 100;
      rec.savingsProfitTotal = Math.round((rec.savingsProfitTotal + profit) * 100) / 100;
      recordLedgerEntry(S, profit, 'Profit-share savings profit (modelled, not guaranteed)', 'bank', 'islamicSavings', rec.savingsBalance);
    } else {
      recordJournal(S, 'Profit-share savings paid nothing this month (modelled): the pool made no profit to share. That is the risk the expected figure warned about; your balance is unchanged.', 'money');
    }
  }
  /* Charity owed on a settled Islamic deed is collected here, once
     cash covers it, as its own named line. While instalments still
     run, the property settlement collects it beside a paid month. */
  for (const prop of S.housing?.properties || []) {
    const isl = prop?.bankLoan?.islamic;
    if (!isl || !(Number(isl.charityDueNative) > 0) || (Number(prop.nativeInstallmentRemaining) || 0) > 0) continue;
    const charityLocal = Math.round(convertCurrency(isl.charityDueNative, prop.country || S.country, S.country, S.year));
    if ((Number(S.money.cash) || 0) + d < charityLocal) continue;
    summary.living += charityLocal;
    d -= charityLocal;
    rec.charityPaidTotal += charityLocal;
    isl.charityDueNative = 0;
    recordJournal(S, `Paid ${formatMoney(charityLocal, S.country)} of late-payment charity on ${prop.name} (modelled). It went to charity, not to the Islamic bank.`, 'money');
  }
  if (S.month === 12) {
    const pools = [];
    const fam = takafulFamilyPolicy(S);
    if (fam && fam.contributionsYear === S.year)
      pools.push({ kind: 'family', label: 'Family takaful surplus', paid: fam.contributionsThisYear, claimed: false, rec: fam });
    const motor = S.insurance?.takafulMotor;
    if (motor && motor.contributionsYear === S.year) {
      const claimed = (S.carCrashes || []).some(c => c.insured && c.year === S.year);
      pools.push({ kind: 'motor', label: 'Motor takaful surplus', paid: motor.contributionsThisYear, claimed, rec: motor });
    }
    for (const prop of S.housing?.properties || []) {
      for (const home of (prop.units?.length ? prop.units : [prop])) {
        const ins = home?.insurance;
        if (!ins?.takaful || ins.contributionsYear !== S.year) continue;
        const claimed = (ins.claims || []).some(c => c.year === S.year && (Number(c.paidLocal) || 0) > 0);
        pools.push({ kind: `home:${home.id}`, label: `Home takaful surplus, ${home.name || 'your home'}`, paid: ins.contributionsThisYear, claimed, rec: ins });
      }
    }
    for (const pool of pools) {
      const monthsPaid = pool.rec.monthlyContribution > 0
        ? Math.round((Number(pool.paid) || 0) / pool.rec.monthlyContribution) : 12;
      const surplus = monthsPaid >= 6 ? takafulSurplusFor(S, pool.kind, pool.paid, pool.claimed) : 0;
      if (surplus > 0) {
        summary.income += surplus;
        if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: `${pool.label} (modelled)`, amount: surplus });
        d += surplus;
        recordJournal(S, `${pool.label}: the pool returned ${formatMoney(surplus, S.country)} of your ${formatMoney(Math.round(pool.paid), S.country)} of contributions this year (modelled surplus share after a claim-free year).`, 'money');
      } else if (pool.claimed) {
        recordJournal(S, `${pool.label}: no surplus this year (modelled). A claim was paid from the pool, so nothing is returned.`, 'money');
      }
      pool.rec.contributionsThisYear = 0;
      pool.rec.contributionsYear = S.year + 1;
    }
  }
  return d;
}

/* Country move: stored Islamic balances are the old country's money
   and convert once, like the Gam'iya record beside them. */
export function convertIslamicOnMove(S, fromCountry, toCountry) {
  const rec = S.money?.islamic;
  if (rec && typeof rec === 'object') {
    for (const k of ['savingsBalance', 'savingsProfitTotal', 'charityPaidTotal'])
      if (Number(rec[k]) > 0) rec[k] = Math.round(convertCurrency(rec[k], fromCountry, toCountry, S.year) * 100) / 100;
  }
  const fam = S.insurance?.takafulFamily;
  if (fam && typeof fam === 'object') {
    for (const k of ['sumAssured', 'monthlyContribution', 'contributionsPaid', 'contributionsThisYear'])
      if (Number(fam[k]) > 0) fam[k] = Math.round(convertCurrency(fam[k], fromCountry, toCountry, S.year));
  }
  const motor = S.insurance?.takafulMotor;
  if (motor && typeof motor === 'object' && Number(motor.contributionsThisYear) > 0)
    motor.contributionsThisYear = Math.round(convertCurrency(motor.contributionsThisYear, fromCountry, toCountry, S.year));
}

/* A starter amount for the panel buttons, era-true like the other
   finance cards: two months of the standard rent basket. */
export function halalSavingsStarterLocal(S) {
  return Math.max(1, Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard * 2, S.country, S.year)));
}
