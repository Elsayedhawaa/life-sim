/* Weak28-D — personal debt relief / insolvency + travel disruption.
 *
 * Audit (base weak27 4a994eda): the only personal route was
 * applyCashShortfallRelief — one generic door in every country and
 * era that cleared negative cash for free, kept every loan/card/
 * asset untouched, and blocked credit seven years. No fee, no
 * eligibility, no asset sale, no income payment order, no job bar,
 * no repeat rule, no recent-debt guard, and Egypt/Gulf got the same
 * clean slate as the UK. Travel had weather rebooking fees but no
 * delay/cancellation compensation, no refund-vs-voucher choice, no
 * missed-connection care, and travel insurance existed only as card
 * perk text. This file is the one owner for both; the old relief
 * door stays for the insolvency scene, these routes sit beside it.
 * Every figure is MODELLED and labelled; quote = charge. */
import { recordJournal, walletMove, moveBalance, nextId } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { DEBT_RELIEF, ROUTE_NAMES, DRO_CAPS, RECENT_DEBT_MONTHS, flightRightsProfile } from '../data/debtReliefTravelData.js';

export { flightRightsProfile, ROUTE_NAMES };
const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const num = v => Math.max(0, Number(v) || 0);
const rentM = S => Math.max(1, eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest, S.country, S.year));
export function ensureDebtRelief(S) {
  /* No ensureExtendedState here: this runs inside the monthly
     settlement, and that call runs load-time journal repairs
     (normaliseJournalDashes) over lines written minutes earlier in
     the same settle. The shell below is all this owner needs. */
  S.debtRelief ??= {};
  const d = S.debtRelief;
  d.active ??= null; d.history ??= []; d.jobBarUntilAbs ??= 0;
  S.travelProtection ??= {};
  const t = S.travelProtection;
  t.policy ??= null; t.creditLocal ??= 0; t.pendingDisruption ??= null; t.history ??= [];
  return d;
}
const incomeLocal = S => Math.round(num(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal));
function essentialsLocal(S) {
  const b = getCountry(S.country).monthlyBasket2026;
  return Math.round(eraLocalCost(b.rentModest + b.foodAdult + b.utilities + b.transport, S.country, S.year));
}
const spareLocal = S => Math.max(0, incomeLocal(S) - essentialsLocal(S));

/* ---------- debt & asset inventory (one reader) ---------- */
export function debtInventory(S) {
  ensureDebtRelief(S);
  const now = absMonth(S);
  const conv = (amt, c) => Math.round(convertCurrency(num(amt), c || S.country, S.country, S.year));
  const overdraftLocal = Math.round(num(-(Number(S.money.cash) || 0)));
  const excluded = [], includedLoans = [], recentLoans = [];
  for (const l of S.money.loans || []) {
    const bal = conv(l.balance, l.country);
    if (!bal) continue;
    if (l.propertyId || l.secured || l.narrativeKind === 'student' || ['divorce_cost', 'child_support'].includes(l.purpose))
      excluded.push({ label: l.label, balanceLocal: bal, why: 'secured, student or family-court debt is not discharged by these routes (modelled)' });
    else if (Number(l.takenAbs) && now - Number(l.takenAbs) < RECENT_DEBT_MONTHS) recentLoans.push({ loan: l, balanceLocal: bal });
    else includedLoans.push({ loan: l, balanceLocal: bal });
  }
  const includedCards = [], recentCards = [];
  for (const c of S.creditCards || []) {
    const bal = conv(c.balance, c.country);
    if (!bal) continue;
    const opened = (Number(c.openedYear) || 0) * 12 + (Number(c.openedMonth) || 1);
    if (opened && now - opened < RECENT_DEBT_MONTHS) recentCards.push({ card: c, balanceLocal: bal });
    else includedCards.push({ card: c, balanceLocal: bal });
  }
  const includedLocal = overdraftLocal
    + includedLoans.reduce((a, x) => a + x.balanceLocal, 0)
    + includedCards.reduce((a, x) => a + x.balanceLocal, 0);
  const recentLocal = recentLoans.reduce((a, x) => a + x.balanceLocal, 0)
    + recentCards.reduce((a, x) => a + x.balanceLocal, 0);
  const savingsLocal = Math.round(num(S.money.savings));
  const carsLocal = (S.cars || []).reduce((a, c) => a + conv(c.valueLocal ?? c.nativeValue, c.country), 0);
  let homeEquityLocal = 0, otherEquityLocal = 0;
  for (const p of S.housing?.properties || []) {
    const eq = Math.max(0, conv(p.valueInPlayerMoney, S.country) - conv(p.installmentRemaining, S.country));
    if (p.id === S.housing.currentHomeId) homeEquityLocal += eq; else otherEquityLocal += eq;
  }
  const assetsLocal = savingsLocal + carsLocal + homeEquityLocal + otherEquityLocal;
  return { overdraftLocal, includedLoans, recentLoans, includedCards, recentCards,
    includedLocal, recentLocal, excluded, savingsLocal, carsLocal,
    homeEquityLocal, otherEquityLocal, assetsLocal,
    incomeLocal: incomeLocal(S), spareLocal: spareLocal(S), essentialsLocal: essentialsLocal(S) };
}

/* ---------- route quote ---------- */
export function debtReliefQuote(S, kind) {
  const d = ensureDebtRelief(S);
  const profile = DEBT_RELIEF[S.country] || DEBT_RELIEF.gbr;
  const route = profile[kind] || null;
  const inv = debtInventory(S);
  const rm = rentM(S);
  const name = ROUTE_NAMES[kind] || kind;
  const base = { kind, name, profile, inv, basis: 'modelled', thin: profile.thin || null };
  const no = why => ({ ...base, ok: false, why,
    words: `${name}: not open to you. ${why}${profile.thin ? ' ' + profile.thin : ''}` });
  if ((Number(S.player?.age) || 0) < 18) return no('Debt routes open at 18.');
  if (!route) return no(`There is no ${name.toLowerCase()} here.`);
  if (S.year < route.from) return no(`It does not exist here in ${S.year} (modelled; from about ${route.from}).`);
  if (d.active) return no(`Your ${ROUTE_NAMES[d.active.kind]} is still running; finish or fail it first.`);
  const last = [...d.history].reverse().find(h => h.kind === kind);
  if (last && absMonth(S) - last.startedAbs < route.repeatY * 12)
    return no(`You used this route in ${last.year}; the modelled repeat wait is ${route.repeatY} years.`);
  if (inv.includedLocal < rm * 2)
    return no(`Included unsecured debt is ${formatMoney(inv.includedLocal, S.country)}; these routes start around ${formatMoney(rm * 2, S.country)} (modelled). Paying or a collections plan is the honest door.`);
  const feeLocal = Math.round(rm * route.feeRent);
  const exemptLocal = rm * 2;
  /* Bankruptcy sells non-exempt, non-home assets at a modelled 85%
     for cars/other property; savings above the exempt buffer go in
     full. The home you live in is not sold here; its equity still
     counts against low-debt routes. */
  const assetSaleLocal = kind === 'bankruptcy'
    ? Math.min(inv.includedLocal, Math.max(0, inv.savingsLocal - exemptLocal)
      + Math.round((inv.carsLocal + inv.otherEquityLocal) * 0.85))
    : 0;
  const monthlyLocal = route.incomePct ? Math.round(inv.spareLocal * route.incomePct) : 0;
  let termMonths = route.incomeM, totalDueLocal = 0;
  if (kind === 'dmp') {
    if (monthlyLocal < 1) return no(`A plan needs spare income after essentials (modelled essentials ${formatMoney(inv.essentialsLocal, S.country)}/month); yours is ${formatMoney(inv.spareLocal, S.country)}. Interest cannot be frozen on a payment of nothing.`);
    termMonths = Math.ceil(inv.includedLocal / monthlyLocal);
    if (termMonths > route.incomeM)
      return no(`At ${formatMoney(monthlyLocal, S.country)}/month (modelled ${Math.round(route.incomePct * 100)}% of spare income) the debt needs ${termMonths} months, past the modelled ${route.incomeM}-month plan limit. A formal route or earning more is the honest answer.`);
    totalDueLocal = inv.includedLocal;
  } else if (kind === 'dro') {
    if (inv.includedLocal > rm * DRO_CAPS.debtRentMonths)
      return no(`Debt is ${formatMoney(inv.includedLocal, S.country)}, above the modelled low-debt cap of ${formatMoney(rm * DRO_CAPS.debtRentMonths, S.country)}.`);
    if (inv.assetsLocal > rm * DRO_CAPS.assetRentMonths)
      return no(`Assets are about ${formatMoney(inv.assetsLocal, S.country)}, above the modelled low-asset cap of ${formatMoney(rm * DRO_CAPS.assetRentMonths, S.country)}. Sell or pay first.`);
    if (inv.spareLocal > rm * DRO_CAPS.spareRentMonths)
      return no(`Spare income is ${formatMoney(inv.spareLocal, S.country)}/month, above the modelled low-income cap. A payment route fits you, not this order.`);
    termMonths = route.dischargeM; totalDueLocal = 0;
  } else {
    if (inv.savingsLocal + inv.carsLocal + inv.otherEquityLocal >= inv.includedLocal && kind === 'bankruptcy')
      return no('Your sellable assets cover the debt; bankruptcy is not a way to keep assets and drop debts. Sell or pay first.');
    if (kind === 'arrangement' && monthlyLocal < 1)
      return no('An arrangement needs spare income to pay creditors something each month (modelled); yours is nothing after essentials.');
    totalDueLocal = Math.min(Math.max(0, inv.includedLocal - assetSaleLocal), monthlyLocal * route.incomeM);
    if (kind === 'bankruptcy' && monthlyLocal < 1) totalDueLocal = 0;
  }
  const dischargedLocal = kind === 'dmp' ? 0
    : Math.max(0, inv.includedLocal - assetSaleLocal - totalDueLocal);
  const creditUntilYear = S.year + route.creditY;
  const jobBarWords = route.jobBarY
    ? ` While it runs and for ${route.jobBarY} year${route.jobBarY === 1 ? '' : 's'} (modelled) you are barred from company-director and regulated finance roles.` : '';
  const words = `${name}: ${formatMoney(inv.includedLocal, S.country)} of unsecured debt is included`
    + `${inv.recentLocal ? `; ${formatMoney(inv.recentLocal, S.country)} borrowed in the last ${RECENT_DEBT_MONTHS} months is NOT included and stays owed (no borrowing your way to a discharge)` : ''}`
    + `${inv.excluded.length ? `; secured/student/family-court debt stays as it is` : ''}. `
    + `Fee ${formatMoney(feeLocal, S.country)} (modelled), charged exactly as quoted. `
    + (kind === 'dmp'
      ? `Interest freezes (modelled), nothing is discharged: you repay all ${formatMoney(totalDueLocal, S.country)} at ${formatMoney(monthlyLocal, S.country)}/month over about ${termMonths} months.`
      : kind === 'dro'
        ? `No payments: after ${termMonths} months (modelled) the included debt is discharged.`
        : `${assetSaleLocal ? `Non-exempt assets are sold for about ${formatMoney(assetSaleLocal, S.country)} (modelled 85% for cars/other property; the home you live in is not sold). ` : ''}`
          + `${monthlyLocal && totalDueLocal ? `Income payment order: ${formatMoney(monthlyLocal, S.country)}/month (modelled ${Math.round(route.incomePct * 100)}% of spare income) for up to ${route.incomeM} months, ${formatMoney(totalDueLocal, S.country)} in all. ` : 'No income payment order on this income. '}`
          + `The remaining ${formatMoney(dischargedLocal, S.country)} is discharged${route.dischargeM ? ` (discharge after about ${route.dischargeM} months, modelled)` : ''}.`)
    + ` Credit record carries it about ${route.creditY} years, no new credit until ${creditUntilYear + 1} (modelled).${jobBarWords}`
    + `${profile.thin ? ' ' + profile.thin : ''}`;
  return { ...base, ok: true, route, feeLocal, assetSaleLocal, monthlyLocal, termMonths,
    totalDueLocal, dischargedLocal, includedLocal: inv.includedLocal, recentLocal: inv.recentLocal,
    creditUntilYear, dischargeMonths: route.dischargeM, words };
}
export const debtReliefRoutes = S => ['bankruptcy', 'arrangement', 'dmp', 'dro'].map(k => debtReliefQuote(S, k));

/* ---------- apply: quote is the charge, money settles exact ---------- */
export function applyDebtRelief(S, kind) {
  const q = debtReliefQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.words };
  const d = ensureDebtRelief(S);
  const inv = q.inv;
  if (q.feeLocal > 0) walletMove(S, -q.feeLocal, `${q.name} fee (modelled)`, 'bank');
  /* Asset sale (bankruptcy): savings above exempt, then cars, then
     other property, until the quoted proceeds are reached. Proceeds
     go to creditors, never to cash; any excess over the debt is
     returned to cash. */
  let proceedsLocal = 0;
  if (q.assetSaleLocal > 0) {
    const exemptLocal = rentM(S) * 2;
    const fromSavings = Math.min(q.assetSaleLocal, Math.max(0, inv.savingsLocal - exemptLocal));
    if (fromSavings > 0) { moveBalance(S, 'savings', -fromSavings, 'Bankruptcy asset sale: savings to creditors (modelled)', 'bank'); proceedsLocal += fromSavings; }
    if (proceedsLocal < q.assetSaleLocal && (S.cars || []).length) {
      const sold = [];
      S.cars = S.cars.filter(c => {
        if (proceedsLocal >= q.assetSaleLocal) return true;
        const p = Math.round(Math.round(convertCurrency(num(c.valueLocal ?? c.nativeValue), c.country || S.country, S.country, S.year)) * 0.85);
        proceedsLocal += p; sold.push(c.name || 'car'); return false;
      });
      if (sold.length) recordJournal(S, `Bankruptcy sale (modelled): ${sold.join(', ')} sold, proceeds to creditors.`, 'money');
    }
    if (proceedsLocal < q.assetSaleLocal) {
      const sold = [];
      S.housing.properties = (S.housing.properties || []).filter(p => {
        if (p.id === S.housing.currentHomeId || proceedsLocal >= q.assetSaleLocal) return true;
        const eq = Math.max(0, Math.round(convertCurrency(num(p.valueInPlayerMoney), S.country, S.country, S.year))
          - Math.round(convertCurrency(num(p.installmentRemaining), S.country, S.country, S.year)));
        proceedsLocal += Math.round(eq * 0.85); sold.push(p.name); return false;
      });
      if (sold.length) recordJournal(S, `Bankruptcy sale (modelled): ${sold.join(', ')} sold, proceeds to creditors. The home you live in was not sold.`, 'money');
    }
    if (proceedsLocal > q.includedLocal) {
      walletMove(S, proceedsLocal - q.includedLocal, 'Bankruptcy sale excess returned (modelled)', 'bank');
      proceedsLocal = q.includedLocal;
    }
  }
  /* Included debts: discharged routes remove them; a DMP folds them
     into one 0% plan loan (interest frozen, cards closed at zero). */
  const includedLoanIds = new Set(inv.includedLoans.map(x => x.loan.id));
  S.money.loans = (S.money.loans || []).filter(l => !includedLoanIds.has(l.id));
  for (const { card } of inv.includedCards) { card.balance = 0; if (kind === 'dmp') card.closedByDmp = true; }
  if (inv.overdraftLocal > 0) walletMove(S, inv.overdraftLocal, `${q.name}: overdraft included (modelled)`, 'bank');
  let planLoan = null;
  if (kind === 'dmp') {
    planLoan = { id: nextId(S, 'dmp'), label: 'Debt management plan (modelled, interest frozen)',
      balance: q.totalDueLocal, monthlyPayment: q.monthlyLocal, annualRate: 0,
      remainingMonths: q.termMonths, country: S.country, missedMonths: 0, purpose: 'debt_management_plan' };
    S.money.loans.push(planLoan);
  }
  S.money.bankruptUntilYear = Math.max(Number(S.money.bankruptUntilYear) || 0, q.creditUntilYear);
  const cap = kind === 'dmp' ? 500 : kind === 'arrangement' ? 450 : 410;
  S.money.creditScore = Math.min(Number(S.money.creditScore) || 600, cap);
  S.money.insolventMonths = 0;
  const rec = { id: nextId(S, 'reliefroute'), kind, country: S.country, year: S.year,
    startedAbs: absMonth(S), feeLocal: q.feeLocal, includedLocal: q.includedLocal,
    recentExcludedLocal: q.recentLocal, assetSaleLocal: proceedsLocal,
    totalDueLocal: q.totalDueLocal, dischargedLocal: Math.max(0, q.includedLocal - proceedsLocal - q.totalDueLocal),
    monthlyLocal: q.monthlyLocal, termMonths: q.termMonths,
    dischargeAbs: q.dischargeMonths ? absMonth(S) + q.dischargeMonths : 0,
    creditUntilYear: q.creditUntilYear, paidLocal: 0, status: 'active' };
  d.history.push(rec);
  d.active = (kind === 'dmp' || q.totalDueLocal > 0 || rec.dischargeAbs) ? rec : null;
  if (q.route.jobBarY) d.jobBarUntilAbs = Math.max(d.jobBarUntilAbs, absMonth(S) + q.route.jobBarY * 12);
  if ((S.country === 'sau' || S.country === 'uae') && kind !== 'dmp' && S.legal?.travelBanInCountry === S.country)
    recordJournal(S, 'The travel ban stays while the court settlement runs (modelled); it lifts at discharge if no other debt stands.', 'money');
  const msg = `${q.name} started: ${formatMoney(q.includedLocal, S.country)} included`
    + `${q.recentLocal ? `, ${formatMoney(q.recentLocal, S.country)} of recent borrowing stays owed` : ''}`
    + `, fee ${formatMoney(q.feeLocal, S.country)} (modelled)`
    + `${proceedsLocal ? `, assets sold for ${formatMoney(proceedsLocal, S.country)} to creditors` : ''}`
    + `${kind === 'dmp' ? `, interest frozen, repay ${formatMoney(q.totalDueLocal, S.country)} at ${formatMoney(q.monthlyLocal, S.country)}/month over about ${q.termMonths} months, nothing discharged`
      : q.totalDueLocal ? `, income order ${formatMoney(q.monthlyLocal, S.country)}/month up to ${formatMoney(q.totalDueLocal, S.country)} in all, ${formatMoney(rec.dischargedLocal, S.country)} discharged at the end`
      : `, ${formatMoney(rec.dischargedLocal, S.country)} discharged after about ${q.dischargeMonths} months`}`
    + `. No new credit until ${q.creditUntilYear + 1} (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, chargedLocal: q.feeLocal, record: rec, planLoan };
}
export function debtReliefJobBar(S) {
  const d = ensureDebtRelief(S);
  if (absMonth(S) < d.jobBarUntilAbs)
    return `Barred from company-director and regulated finance roles until ${Math.floor(d.jobBarUntilAbs / 12)} (modelled debt-relief bar).`;
  return '';
}
/* Monthly: income payment order pays exact, short months extend the
   term (never forgive silently); discharge/completion is journalled.
   DMP completion is read off its plan loan. */
export function tickDebtReliefMonth(S) {
  const d = ensureDebtRelief(S);
  const a = d.active;
  if (!a) return null;
  if (a.kind === 'dmp') {
    const loan = (S.money.loans || []).find(l => l.purpose === 'debt_management_plan');
    if (!loan || num(loan.balance) <= 0) {
      a.status = 'completed'; d.active = null;
      recordJournal(S, 'Debt management plan finished (modelled): every included debt was repaid, interest stayed frozen, and nothing was discharged. The credit record still carries it for its modelled years.', 'money');
      return { completed: true };
    }
    return null;
  }
  let paid = 0;
  if (a.totalDueLocal > a.paidLocal && a.monthlyLocal > 0) {
    paid = Math.min(a.monthlyLocal, a.totalDueLocal - a.paidLocal, Math.max(0, Math.round(Number(S.money.cash) || 0)));
    if (paid > 0) {
      walletMove(S, -paid, `${ROUTE_NAMES[a.kind]} income payment (modelled)`, 'bank');
      a.paidLocal += paid;
    }
  }
  const dueDone = a.paidLocal >= a.totalDueLocal;
  const timeDone = !a.dischargeAbs || absMonth(S) >= a.dischargeAbs;
  if (dueDone && timeDone) {
    a.status = 'discharged'; d.active = null;
    if (S.legal?.travelBanInCountry === S.country && !(S.money.loans || []).some(l => num(l.balance) > 0))
      S.legal.travelBanInCountry = null;
    recordJournal(S, `${ROUTE_NAMES[a.kind]} discharged (modelled): ${formatMoney(a.paidLocal, S.country)} was paid from income${a.assetSaleLocal ? `, ${formatMoney(a.assetSaleLocal, S.country)} came from asset sales` : ''}, and ${formatMoney(a.dischargedLocal, S.country)} of included debt is gone. Recent, secured, student and family-court debts were never part of it.`, 'money');
    return { discharged: true, paid };
  }
  return { paid };
}

/* ---------- travel disruption ---------- */
export function flightDisruptionQuote(S, opts = {}) {
  ensureDebtRelief(S);
  const country = opts.country || S.country;
  const rights = flightRightsProfile(country, S.year);
  const delayHours = num(opts.delayHours);
  const cancelled = !!opts.cancelled, denied = !!opts.deniedBoarding;
  const fareLocal = Math.round(num(opts.fareLocal));
  const distanceKm = num(opts.distanceKm) || 1200;
  let compEur = 0;
  if (!opts.extraordinary && (cancelled || denied || delayHours >= (rights.delayHours || 3))) {
    if (rights.kind === 'eu') compEur = distanceKm < 1500 ? rights.bandsEur[0] : distanceKm <= 3500 ? rights.bandsEur[1] : rights.bandsEur[2];
    else if (rights.kind === 'can') compEur = delayHours >= 9 || cancelled ? rights.bandsEur[2] : delayHours >= 6 ? rights.bandsEur[1] : rights.bandsEur[0];
  }
  const compensationLocal = compEur ? Math.round(convertCurrency(compEur, 'deu', S.country, S.year)) : 0;
  const overnight = !!opts.overnight || delayHours >= 8;
  const careLocal = rights.care && (overnight || delayHours >= 2 || cancelled)
    ? Math.round(rentM(S) * (overnight ? 0.18 : 0.03)) : 0; /* hotel night + meals, or meals alone (modelled) */
  const refundLocal = cancelled || denied ? fareLocal : 0;
  const voucherLocal = Math.round(refundLocal * 1.2);
  const words = `${rights.words} This flight (modelled): `
    + `${cancelled ? 'cancelled' : denied ? 'denied boarding' : `${delayHours}h delay`}`
    + `${opts.extraordinary ? ', extraordinary circumstances, so no fixed compensation' : compensationLocal ? `, compensation ${formatMoney(compensationLocal, S.country)}` : ', no fixed compensation due'}`
    + `${careLocal ? `; airline care (meals${overnight ? ' and a hotel night' : ''}) worth about ${formatMoney(careLocal, S.country)}, provided by the airline, not cash` : ''}`
    + `${refundLocal ? `; choose a ${formatMoney(refundLocal, S.country)} cash refund or a ${formatMoney(voucherLocal, S.country)} voucher (modelled 120%)` : ''}.`;
  return { ok: true, rights, country, delayHours, cancelled, deniedBoarding: denied,
    fareLocal, distanceKm, compensationLocal, careLocal, overnight,
    refundLocal, voucherLocal, basis: 'modelled', words };
}
export function settleFlightDisruption(S, opts = {}, choice = 'refund') {
  const q = flightDisruptionQuote(S, opts);
  const t = S.travelProtection;
  let cashLocal = q.compensationLocal;
  let voucherLocal = 0;
  if (q.refundLocal) {
    if (choice === 'voucher') voucherLocal = q.voucherLocal;
    else cashLocal += q.refundLocal;
  }
  const careReimburseLocal = opts.playerPaidCare ? Math.min(q.careLocal, Math.round(num(opts.carePaidLocal) || q.careLocal)) : 0;
  cashLocal += careReimburseLocal;
  if (cashLocal > 0) walletMove(S, cashLocal, 'Flight disruption compensation/refund (modelled)', 'lifestyle');
  if (voucherLocal > 0) t.creditLocal += voucherLocal;
  const rec = { year: S.year, month: S.month, country: q.country, compensationLocal: q.compensationLocal,
    refundLocal: choice === 'voucher' ? 0 : q.refundLocal, voucherLocal, careLocal: q.careLocal,
    careReimburseLocal, choice };
  t.history.push(rec);
  if (t.pendingDisruption) t.pendingDisruption = null;
  const msg = `Flight disruption settled (modelled): ${q.compensationLocal ? `${formatMoney(q.compensationLocal, S.country)} compensation` : 'no fixed compensation'}`
    + `${q.refundLocal ? (choice === 'voucher' ? `, ${formatMoney(voucherLocal, S.country)} travel voucher instead of the ${formatMoney(q.refundLocal, S.country)} refund` : `, ${formatMoney(q.refundLocal, S.country)} cash refund (not a voucher)`) : ''}`
    + `${q.careLocal ? `, airline care worth about ${formatMoney(q.careLocal, S.country)}${careReimburseLocal ? `, ${formatMoney(careReimburseLocal, S.country)} of it reimbursed in cash` : ''}` : ''}.`
    + `${cashLocal ? ` ${formatMoney(cashLocal, S.country)} landed in cash.` : ''}`;
  recordJournal(S, msg, 'lifestyle');
  return { ok: true, msg, cashLocal, voucherLocal, quote: q };
}

/* ---------- travel insurance ---------- */
const TIERS = {
  basic: { rate: 0.04, medicalRent: 60, baggageRent: 4, cancelPct: 0.8, excessRent: 0.2 },
  standard: { rate: 0.06, medicalRent: 200, baggageRent: 10, cancelPct: 1.0, excessRent: 0.15 },
  premium: { rate: 0.09, medicalRent: 600, baggageRent: 20, cancelPct: 1.0, excessRent: 0 }
};
export function travelInsuranceQuote(S, { tripCostLocal = 0, tier = 'standard', days = 7 } = {}) {
  ensureDebtRelief(S);
  const t = TIERS[tier] || TIERS.standard;
  const rm = rentM(S);
  const age = Number(S.player?.age) || 30;
  const ageFactor = age >= 70 ? 2.2 : age >= 60 ? 1.6 : age >= 50 ? 1.25 : 1;
  const dayFactor = 1 + Math.max(0, (Number(days) || 7) - 7) * 0.04;
  const premiumLocal = Math.max(1, Math.round(num(tripCostLocal) * t.rate * ageFactor * dayFactor));
  const caps = { medical: Math.round(rm * t.medicalRent), baggage: Math.round(rm * t.baggageRent),
    cancel: Math.round(num(tripCostLocal) * t.cancelPct) };
  const excessLocal = Math.round(rm * t.excessRent);
  return { ok: num(tripCostLocal) > 0, tier, tripCostLocal: Math.round(num(tripCostLocal)), days,
    premiumLocal, caps, excessLocal, basis: 'modelled',
    words: `Travel insurance, ${tier} (modelled): premium ${formatMoney(premiumLocal, S.country)} for a ${formatMoney(Math.round(num(tripCostLocal)), S.country)} trip${ageFactor > 1 ? `, age loading included` : ''}. Covers medical up to ${formatMoney(caps.medical, S.country)}, baggage up to ${formatMoney(caps.baggage, S.country)}, cancellation up to ${formatMoney(caps.cancel, S.country)}${excessLocal ? `, excess ${formatMoney(excessLocal, S.country)} per claim` : ', no excess'}. One claim per kind per policy. Medical claims for a condition already on your record when you buy are excluded as pre-existing, and claims close two months after cover ends.` };
}
export function buyTravelInsurance(S, opts = {}) {
  const q = travelInsuranceQuote(S, opts);
  if (!q.ok) return { ok: false, msg: 'Name a trip cost first; there is nothing to insure.' };
  if (S.money.cash < q.premiumLocal)
    return { ok: false, msg: `The premium is ${formatMoney(q.premiumLocal, S.country)} (modelled). You have ${formatMoney(Math.round(S.money.cash), S.country)}. Nothing was bought.` };
  walletMove(S, -q.premiumLocal, `Travel insurance premium, ${q.tier} (modelled)`, 'lifestyle');
  /* Weak29-C: conditions on the record at purchase are stamped as
     pre-existing, so a medical claim for one is refused by name
     instead of paid as if it began on the trip. */
  const preExisting = (S.medical?.conditions || []).map(c => ({ id: c.id, label: c.label || c.id }));
  S.travelProtection.policy = { tier: q.tier, premiumLocal: q.premiumLocal, caps: q.caps,
    excessLocal: q.excessLocal, tripCostLocal: q.tripCostLocal,
    boughtAbs: absMonth(S), expiresAbs: absMonth(S) + 3, claimsUsed: [],
    preExistingIds: preExisting.map(c => c.id) };
  const excludedWords = preExisting.length
    ? ` Medical claims for ${preExisting.map(c => String(c.label).toLowerCase()).join(' and ')}, already on your record, are excluded as pre-existing.`
    : '';
  const msg = `Bought ${q.tier} travel insurance for ${formatMoney(q.premiumLocal, S.country)} (modelled premium, exactly as quoted): medical to ${formatMoney(q.caps.medical, S.country)}, baggage to ${formatMoney(q.caps.baggage, S.country)}, cancellation to ${formatMoney(q.caps.cancel, S.country)}.${excludedWords}`;
  recordJournal(S, msg, 'lifestyle');
  return { ok: true, msg, chargedLocal: q.premiumLocal };
}
/* Weak29-C: the one claim quote. Cover runs three months; a loss
   inside that window can be claimed until two months after cover
   ends, and after that the claim is late, plainly. A loss before
   the policy started or after cover ended was never covered. A
   medical claim naming a condition stamped pre-existing at
   purchase is refused by name. Pure read: quoting settles nothing. */
export const TRAVEL_CLAIM_DEADLINE_MONTHS = 2;
export function travelInsuranceClaimQuote(S, kind, amountLocal, opts = {}) {
  ensureDebtRelief(S);
  const p = S.travelProtection.policy;
  if (!p) return { ok: false, payoutLocal: 0, msg: 'No travel insurance policy stands; there is nothing to claim on.' };
  if (!['medical', 'baggage', 'cancel'].includes(kind)) return { ok: false, payoutLocal: 0, msg: 'Claims are medical, baggage or cancellation.' };
  const lossAbs = opts.lossAbs == null ? absMonth(S) : Math.round(Number(opts.lossAbs));
  if (absMonth(S) > p.expiresAbs + TRAVEL_CLAIM_DEADLINE_MONTHS)
    return { ok: false, payoutLocal: 0, late: true,
      msg: `Claim refused: claims on this policy closed ${TRAVEL_CLAIM_DEADLINE_MONTHS} months after cover ended, so this claim is late (modelled).` };
  if (lossAbs < p.boughtAbs)
    return { ok: false, payoutLocal: 0, msg: 'Claim refused: that loss was before this policy started, so it was never covered (modelled).' };
  if (lossAbs > p.expiresAbs)
    return { ok: false, payoutLocal: 0, msg: 'Claim refused: that loss was after this policy ended, so it was never covered (modelled 3-month cover window).' };
  if (kind === 'medical' && opts.conditionId && (p.preExistingIds || []).includes(opts.conditionId)) {
    const cond = (S.medical?.conditions || []).find(c => c.id === opts.conditionId);
    return { ok: false, payoutLocal: 0, preExisting: true,
      msg: `Claim refused: ${String(cond?.label || opts.conditionId).toLowerCase()} was already on your record when you bought this policy, so medical claims for it are excluded as pre-existing (modelled).` };
  }
  if ((p.claimsUsed || []).includes(kind)) return { ok: false, payoutLocal: 0, msg: `The ${kind} claim on this policy was already used; one per kind (modelled).` };
  const loss = Math.round(num(amountLocal));
  if (!loss) return { ok: false, payoutLocal: 0, msg: 'Name the loss first.' };
  const payoutLocal = Math.max(0, Math.min(p.caps[kind], loss) - p.excessLocal);
  return { ok: true, kind, loss, cap: p.caps[kind], excessLocal: p.excessLocal,
    payoutLocal, basis: 'modelled',
    msg: `Travel insurance ${kind} claim (modelled): loss ${formatMoney(loss, S.country)}, cap ${formatMoney(p.caps[kind], S.country)}${p.excessLocal ? `, excess ${formatMoney(p.excessLocal, S.country)}` : ''}, paid ${formatMoney(payoutLocal, S.country)} exactly.` };
}
export function claimTravelInsurance(S, kind, amountLocal, opts = {}) {
  const q = travelInsuranceClaimQuote(S, kind, amountLocal, opts);
  if (!q.ok) return q;
  const p = S.travelProtection.policy;
  p.claimsUsed = p.claimsUsed || [];
  p.claimsUsed.push(kind);
  if (q.payoutLocal > 0) walletMove(S, q.payoutLocal, `Travel insurance ${kind} claim (modelled)`, 'lifestyle');
  recordJournal(S, q.msg, 'lifestyle');
  return { ok: true, msg: q.msg, payoutLocal: q.payoutLocal };
}

export function debtReliefTravelSummary(S) {
  const d = ensureDebtRelief(S);
  const plan = (S.tripPlans || []).find(p => p.status === 'planned');
  const tripCostLocal = plan ? Math.round(num(plan.costLocal)) : rentM(S) * 3;
  return { routes: debtReliefRoutes(S), active: d.active, jobBar: debtReliefJobBar(S),
    thin: (DEBT_RELIEF[S.country] || {}).thin || null,
    rights: flightRightsProfile(S.country, S.year),
    insurance: travelInsuranceQuote(S, { tripCostLocal }),
    policy: S.travelProtection.policy, creditLocal: S.travelProtection.creditLocal,
    pendingDisruption: S.travelProtection.pendingDisruption };
}
