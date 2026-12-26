/* Weak16-C public services: utility bills as a record, not a card
   that evaporates. The monthly basket already charges ordinary
   utilities; an event bill is the EXTRA over that month (a spike
   month, a cooling month), priced off the country's own basket
   utilities in era money (modelled), never a flat US-dollar figure
   pasted onto every country. Paying charges exactly the quoted
   figure; paying part or complaining does not delete the rest — it
   becomes arrears on S.utilityAccount with a two-month plan the
   settlement collects, and two missed plan months disconnect the
   supply until the arrears clear. An old save has no account, which
   reads as no arrears: nothing is invented for months before this
   record existed. */
import { recordJournal, walletMove } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';

export function ensureUtilityAccount(S) {
  if (!S.utilityAccount || typeof S.utilityAccount !== 'object' || Array.isArray(S.utilityAccount))
    S.utilityAccount = { arrearsLocal: 0, arrearsCountry: S.country, planMonthsLeft: 0, missedMonths: 0, disconnected: false };
  const a = S.utilityAccount;
  if (!Number.isFinite(Number(a.arrearsLocal)) || a.arrearsLocal < 0) a.arrearsLocal = 0;
  if (!a.arrearsCountry) a.arrearsCountry = S.country;
  if (!Number.isFinite(Number(a.planMonthsLeft)) || a.planMonthsLeft < 0) a.planMonthsLeft = 0;
  if (!Number.isFinite(Number(a.missedMonths)) || a.missedMonths < 0) a.missedMonths = 0;
  a.disconnected = !!a.disconnected && a.arrearsLocal > 0;
  return a;
}

/* The extra over an ordinary month, modelled: a spike month costs
   one extra ordinary utilities month (so the month roughly doubles);
   a cooling month costs 0.8 of one. A household at the parents' pays
   half the basket utilities, so its extra is half too. */
export function utilityExtraQuote(S, kind = 'spike') {
  if (['homeless', 'street', 'none'].includes(String(S.housing?.mode || ''))) return 0;
  const basket = getCountry(S.country).monthlyBasket2026.utilities || 0;
  const share = S.housing?.mode === 'parents' ? 0.5 : 1;
  const mult = kind === 'cooling' ? 0.8 : 1;
  return Math.max(0, Math.round(eraLocalCost(basket * share * mult, S.country, S.year)));
}

export function utilityArrearsLocal(S) {
  const a = S.utilityAccount;
  if (!a || !(Number(a.arrearsLocal) > 0)) return 0;
  return a.arrearsCountry === S.country ? Math.round(a.arrearsLocal)
    : Math.round(convertCurrency(a.arrearsLocal, a.arrearsCountry, S.country, S.year));
}

/* Put an unpaid remainder on the account with a two-month plan. */
export function deferUtilityBill(S, amountLocal, label = 'electricity bill') {
  const amt = Math.round(Number(amountLocal) || 0);
  if (amt <= 0) return 0;
  const a = ensureUtilityAccount(S);
  const existing = utilityArrearsLocal(S);
  a.arrearsLocal = existing + amt;
  a.arrearsCountry = S.country;
  a.planMonthsLeft = Math.max(a.planMonthsLeft || 0, 2);
  recordJournal(S, `${formatMoney(amt, S.country)} of the ${label} went onto a payment plan: ${formatMoney(a.arrearsLocal, S.country)} of utility arrears to clear over the next two months, or the supply can be cut.`, 'money');
  return amt;
}

/* Pay arrears down now (reconnection). Quote equals charge: the
   caller prints utilityArrearsLocal(S) and this takes exactly it. */
export function payUtilityArrears(S) {
  const due = utilityArrearsLocal(S);
  if (due <= 0) return { ok: true, paid: 0 };
  if ((Number(S.money?.cash) || 0) < due)
    return { ok: false, paid: 0, msg: `Need ${formatMoney(due, S.country)} in cash to clear the utility arrears.` };
  walletMove(S, -due, 'Utility arrears paid in full', 'money');
  const a = ensureUtilityAccount(S);
  const wasCut = a.disconnected;
  a.arrearsLocal = 0; a.planMonthsLeft = 0; a.missedMonths = 0; a.disconnected = false;
  recordJournal(S, wasCut
    ? `You paid the ${formatMoney(due, S.country)} utility arrears in full and the supply was reconnected.`
    : `You paid the ${formatMoney(due, S.country)} utility arrears in full.`, 'money');
  return { ok: true, paid: due };
}

/* Settlement step: collect this month's plan share when the household
   can pay it. Returns the amount taken (the settlement books it).
   Two missed months in a row disconnect; clearing reconnects. */
export function tickUtilityArrearsMonthly(S, canPay) {
  const a = S.utilityAccount;
  if (!a || !(Number(a.arrearsLocal) > 0)) return 0;
  ensureUtilityAccount(S);
  const dueTotal = utilityArrearsLocal(S);
  const share = a.planMonthsLeft > 0 ? Math.ceil(dueTotal / a.planMonthsLeft) : dueTotal;
  if (canPay(share)) {
    a.arrearsLocal = Math.max(0, dueTotal - share);
    a.arrearsCountry = S.country;
    a.planMonthsLeft = Math.max(0, (a.planMonthsLeft || 0) - 1);
    a.missedMonths = 0;
    if (a.arrearsLocal <= 0) {
      const wasCut = a.disconnected;
      a.disconnected = false; a.planMonthsLeft = 0;
      recordJournal(S, wasCut
        ? 'The last utility arrears payment cleared and the supply was reconnected.'
        : 'The last utility arrears payment cleared. The account is square again.', 'money');
    }
    return share;
  }
  a.missedMonths = (a.missedMonths || 0) + 1;
  if (a.missedMonths >= 2 && !a.disconnected) {
    a.disconnected = true;
    S.player.vitals.stress = Math.min(100, (S.player.vitals.stress || 0) + 6);
    recordJournal(S, `The utility arrears of ${formatMoney(dueTotal, S.country)} went unpaid for two months, so the supply was disconnected. Pay the arrears in full to reconnect.`, 'money');
  } else if (!a.disconnected) {
    recordJournal(S, `This month's utility arrears share of ${formatMoney(share, S.country)} could not be paid. One more missed month and the supply can be cut.`, 'money');
  }
  return 0;
}
