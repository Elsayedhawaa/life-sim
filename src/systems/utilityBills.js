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
  /* Weak29-B: a junk tariff record heals to the standard price. */
  if (a.tariff && (!['fixed', 'variable'].includes(a.tariff.kind)
      || !Number.isFinite(Number(a.tariff.sinceMonthIndex)))) delete a.tariff;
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
  /* Weak37-A: a smart meter bills from actual readings, so an
     estimated catch-up month is about 30% smaller (modelled). Plain
     state read — householdAdmin.js imports this module, not reverse. */
  const smart = S.householdAdmin?.meter?.kind === 'smart'
    && S.householdAdmin.meter.country === S.country;
  const mult = (kind === 'cooling' ? 0.8 : 1) * (smart ? 0.7 : 1);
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
  /* Weak37-A: while a prepayment meter is active its debt recovery
     (householdAdmin tick) collects the arrears; the plan here stands
     down so the same arrears are never collected twice. */
  if (S.householdAdmin?.meter?.kind === 'prepay'
      && S.householdAdmin.meter.country === S.country) return 0;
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

/* ---- Weak29-B energy tariff choice. The living basket already
   charges the household's real utilities month; a tariff deal is a
   modelled factor on that utilities part only, never a second bill
   and never a saving bigger than the bill itself. No record (every
   old save) is the standard variable price at factor 1, so nothing
   moves until the player switches. Fixed: 5% under standard for a
   12-month term, shielded from price-rise years, exit fee if left
   early. Variable deal: 8% under standard in an ordinary year, but
   a modelled price-rise year pushes it over standard — capped where
   a price cap applies in that country and era (modelled shape).
   Switching has a six-month cooldown, so deals cannot be farmed. */
export const ENERGY_TARIFFS = {
  fixed: { label: 'Fixed energy tariff', factor: 0.95, termMonths: 12 },
  variable: { label: 'Variable energy tariff', factor: 0.92, termMonths: 0 },
};
const tariffMonthIndex = (S) => (Number(S?.year) || 0) * 12 + (Number(S?.month) || 1);
/* Modelled price-rise years (oil shocks, the 2022 energy shock):
   broad era shape, disclosed as modelled, same for every country
   except where a cap applies below. */
export const ENERGY_RISE_YEARS = [1974, 1979, 1980, 1990, 2008, 2022, 2023];
/* Modelled price-cap shape: the UK cap from 2019, France's regulated
   tariff throughout, Spain's cap in the 2022 shock is not in the 18
   countries. A cap limits the variable rise, it does not remove it. */
export function energyPriceCapApplies(S) {
  if (S.country === 'fra') return true;
  if (S.country === 'gbr' && S.year >= 2019) return true;
  if (S.country === 'deu' && (S.year === 2023)) return true;
  return false;
}
export function energyTariffOf(S) {
  const t = S?.utilityAccount?.tariff;
  return t && ENERGY_TARIFFS[t.kind] ? t : null;
}
/* The factor the basket's utilities part is multiplied by. */
export function energyTariffFactor(S) {
  const t = energyTariffOf(S);
  if (!t) return 1;
  /* A tariff is with a supplier in one country; moving country
     ends it rather than carrying the deal abroad. */
  if (t.country && t.country !== S.country) return 1;
  if (t.kind === 'fixed')
    return tariffMonthIndex(S) < Number(t.endsMonthIndex || 0) ? ENERGY_TARIFFS.fixed.factor : 1;
  if (ENERGY_RISE_YEARS.includes(S.year))
    return energyPriceCapApplies(S) ? 1.03 : 1.10;
  return ENERGY_TARIFFS.variable.factor;
}
export function energyTariffLine(S) {
  const t = energyTariffOf(S);
  const rise = ENERGY_RISE_YEARS.includes(S.year);
  if (t && t.country && t.country !== S.country)
    return 'Energy: standard variable price (modelled). Your old tariff ended when you moved country; switch here for a new deal.';
  if (!t) return `Energy: standard variable price (modelled). A fixed deal is 5% under it for 12 months; a variable deal is 8% under it in an ordinary year and over it in a price-rise year${rise ? ` — ${S.year} is a modelled price-rise year` : ''}.`;
  if (t.kind === 'fixed') {
    const left = Math.max(0, Number(t.endsMonthIndex || 0) - tariffMonthIndex(S));
    return left > 0
      ? `Energy: fixed tariff (modelled), 5% under the standard price for ${left} more month${left === 1 ? '' : 's'}, shielded from price rises. Leaving early costs ${formatMoney(energyTariffExitFeeLocal(S), S.country)}.`
      : 'Energy: your fixed tariff has ended, so you are back on the standard variable price (modelled). Switch again for a new deal.';
  }
  return rise
    ? `Energy: variable tariff (modelled). ${S.year} is a price-rise year, so it runs ${energyPriceCapApplies(S) ? '3% over the standard price — a price cap here limits the rise (modelled)' : '10% over the standard price (modelled)'}.`
    : 'Energy: variable tariff (modelled), 8% under the standard price this year. A price-rise year can push it over the standard price.';
}
/* The household's ordinary utilities month in local money — the
   real bill a saving is measured against (same basis as the extra
   quote above: the country's basket utilities, half at parents'). */
export function energyBaseMonthlyLocal(S) {
  if (['homeless', 'street', 'none'].includes(String(S.housing?.mode || ''))) return 0;
  const basket = getCountry(S.country).monthlyBasket2026.utilities || 0;
  const share = S.housing?.mode === 'parents' ? 0.5 : 1;
  return Math.max(0, Math.round(eraLocalCost(basket * share, S.country, S.year)));
}
/* Leaving a fixed deal early: half of one ordinary utilities month,
   modelled and capped by construction at that half month. The one
   figure the panel prints and the switch charges. */
export function energyTariffExitFeeLocal(S) {
  const t = energyTariffOf(S);
  if (!t || t.kind !== 'fixed') return 0;
  /* Weak37-E: a tariff ended by moving country (the factor and
     the line above both read it so) cannot still charge an exit
     fee in the new country, priced off the new country's bill. */
  if (t.country && t.country !== S.country) return 0;
  if (tariffMonthIndex(S) >= Number(t.endsMonthIndex || 0)) return 0;
  return Math.round(energyBaseMonthlyLocal(S) * 0.5);
}
export function energyTariffQuote(S, kind) {
  const def = ENERGY_TARIFFS[kind];
  if (!def) return { ok: false, kind, lock: 'Unknown energy tariff.' };
  const base = energyBaseMonthlyLocal(S);
  const factor = kind === 'fixed' ? def.factor
    : ENERGY_RISE_YEARS.includes(S.year) ? (energyPriceCapApplies(S) ? 1.03 : 1.10) : def.factor;
  const monthlyLocal = Math.round(base * factor);
  const currentLocal = Math.round(base * energyTariffFactor(S));
  const t = energyTariffOf(S);
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) lock = 'The energy account is in an adult name. From age 18.';
  else if (base <= 0) lock = 'No home, so no energy bill to put on a tariff.';
  else if (t && t.kind === kind && energyTariffFactor(S) !== 1) lock = 'You are already on this tariff.';
  else if (t && (!t.country || t.country === S.country) && tariffMonthIndex(S) - Number(t.sinceMonthIndex || 0) < 6)
    lock = `You switched recently. The next switch is in ${6 - (tariffMonthIndex(S) - Number(t.sinceMonthIndex || 0))} months (modelled cooldown, so deals cannot be farmed).`;
  return { ok: !lock, kind, label: def.label, baseMonthlyLocal: base, monthlyLocal,
    savingMonthlyLocal: currentLocal - monthlyLocal, exitFeeLocal: energyTariffExitFeeLocal(S),
    termMonths: def.termMonths, lock };
}
export function switchEnergyTariff(S, kind) {
  const q = energyTariffQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.lock };
  if ((Number(S.money?.cash) || 0) < q.exitFeeLocal)
    return { ok: false, msg: `Need ${formatMoney(q.exitFeeLocal, S.country)} in cash for the exit fee to leave your fixed tariff early.` };
  if (q.exitFeeLocal > 0)
    walletMove(S, -q.exitFeeLocal, 'Energy tariff exit fee', 'money');
  const a = ensureUtilityAccount(S);
  const now = tariffMonthIndex(S);
  a.tariff = { kind, country: S.country, sinceMonthIndex: now,
    endsMonthIndex: kind === 'fixed' ? now + ENERGY_TARIFFS.fixed.termMonths : 0 };
  const savingText = q.savingMonthlyLocal > 0
    ? `about ${formatMoney(q.savingMonthlyLocal, S.country)} a month under what you pay now`
    : q.savingMonthlyLocal < 0
      ? `about ${formatMoney(-q.savingMonthlyLocal, S.country)} a month over what you pay now`
      : 'the same as what you pay now';
  recordJournal(S, `You switched to a ${kind} energy tariff (modelled): about ${formatMoney(q.monthlyLocal, S.country)} a month on an ordinary utilities month, ${savingText}.${q.exitFeeLocal > 0 ? ` Leaving the old fixed deal early cost ${formatMoney(q.exitFeeLocal, S.country)}.` : ''}`, 'money');
  return { ok: true, exitFeeLocal: q.exitFeeLocal,
    msg: `${q.label} started (modelled): about ${formatMoney(q.monthlyLocal, S.country)}/month on an ordinary utilities month, ${savingText}.${q.exitFeeLocal > 0 ? ` Exit fee paid: ${formatMoney(q.exitFeeLocal, S.country)}.` : ''}` };
}
