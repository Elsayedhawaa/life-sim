/* Weak34-A — divorce financial settlement depth.
 *
 * Extends, never duplicates, the existing engines: divorceModel
 * still sells/keeps marital assets, splits investments, gold and
 * business equity (companyMarital/companyDivorceShares) and prices
 * child support from the per-country table; marriageFamilyEngine
 * still settles deferred mahr, qa'ima, iddah and khula before the
 * asset settlement; coParenting still prices nights and enforces
 * child-support arrears. This module adds what was missing:
 *  - a chosen pension route (sharing / offsetting / attachment)
 *    where the country and era allow it, and an honest sentence
 *    where they do not (Egypt, Saudi Arabia, UAE: deferred mahr
 *    instead), with exact conservation in every route;
 *  - spousal maintenance from recorded needs and means, term or
 *    joint lives, varied when incomes move, ending on remarriage
 *    or death, with arrears, enforcement and a capitalisation
 *    lump sum priced exactly;
 *  - a consent order that records the agreement for a quoted fee,
 *    a plain warning while claims stay open without one, and a
 *    clean-break order that closes claims in plain words;
 *  - cohabitant separation with no invented pension or maintenance
 *    claim, while child support still runs through coParenting.
 * Interactions are explicit: child support is a separate order and
 * is never counted in adult needs; a prenup is honoured; deferred
 * mahr is paid once and credited against maintenance, never
 * doubled; business shares already transferred are excluded from
 * the maintenance calculation; maintenance ends at the payer's
 * death unless it was secured, when the estate keeps paying.
 * Anti-farm: only pension growth since the marriage baseline is
 * divisible, a short marriage earns little or no maintenance, and
 * remarrying the same person starts a new baseline, so a
 * divorce-remarry loop cannot print pension or maintenance money.
 * Every figure is modelled and labelled so in the copy. */
import { nextId, recordJournal, walletMove, moveBalance } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { esc } from '../core/htmlEscape.js';
import {
  DIVORCE_SETTLEMENT_RULES, divorceSettlementRule, pensionModesFor,
  ensureDivorceSettlementRecord,
} from '../data/divorceSettlementData.js';
import { coparentRule } from './coParenting.js';
import { childSupportQuote } from '../data/childSupportTables.js';
import { divorceShareQuote } from './companyDivorceShares.js';

export { DIVORCE_SETTLEMENT_RULES, divorceSettlementRule, pensionModesFor, ensureDivorceSettlementRecord };

const nowOf = S => S.year * 12 + (S.month || 1);
const money = (S, n) => formatMoney(Math.round(n), S.country);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const playerIncomeOf = S =>
  Math.max(0, Math.round(S.career?.retired ? S.career.monthlyPension || 0 : S.career?.job?.monthlyGross || 0));
export const exIncomeOf = (S, ex) => Math.max(0, Math.round(convertCurrency(
  Number(ex?.career?.monthlyIncomeNative) || 0, ex?.residenceCountry || S.country, S.country, S.year)));

/* How long the marriage lasted, from the couple record's own stage
   history first, then the asset baseline year. Unknown stays
   unknown (null) and the quote says so instead of inventing. */
export function marriageMonthsFor(S, couple) {
  const hist = (couple?.stageHistory || []).filter(h => h && h.stage === 'married' && h.year);
  const start = hist.length ? hist[hist.length - 1]
    : couple?.stage === 'married' && couple.stageSince?.year ? couple.stageSince : null;
  if (start) return Math.max(0, nowOf(S) - (start.year * 12 + (start.month || 1)));
  const base = couple?.assetBaseline;
  if (base?.year) return Math.max(0, (S.year - base.year) * 12);
  return null;
}

/* Adult monthly needs in the player's money: modest rent, one
   adult's food, utilities, transport and phone, era-scaled (modelled). Children's costs are child
   support's business and are deliberately not in this figure. */
export function adultNeedsMonthly(S) {
  const b = getCountry(S.country).monthlyBasket2026;
  return Math.round(eraLocalCost(b.rentModest + b.foodAdult + b.utilities + b.transport + b.phoneInternet, S.country, S.year));
}

/* The pension quote: only growth since the marriage baseline is
   divisible, half of it is the former spouse's share, and the
   three routes move exactly that amount in different shapes. */
export function pensionSettlementQuote(S, spouse, couple, opts = {}) {
  const lawCountry = opts.lawCountry || couple?.country || S.country;
  const rule = divorceSettlementRule(lawCountry);
  const modes = pensionModesFor(lawCountry, S.year);
  const pot = Math.max(0, Math.round(Number(S.career?.market?.pension?.pot) || 0));
  const baseline = couple?.assetBaseline;
  const baselinePot = baseline
    ? Math.round(convertCurrency(baseline.pensionPot || 0, baseline.country || S.country, S.country, S.year)) : 0;
  const divisible = opts.prenup ? 0 : Math.max(0, pot - baselinePot);
  const transfer = Math.round(divisible / 2);
  let mode = opts.pensionMode || (modes.includes('sharing') ? 'sharing' : modes[0] || 'none');
  let refused = null;
  if (opts.prenup) mode = 'prenup';
  else if (!modes.length) {
    if (opts.pensionMode && opts.pensionMode !== 'none')
      refused = `Pension ${opts.pensionMode} is not available in ${countryNameInSentence(lawCountry)} in ${S.year} (modelled), so no pension route was applied.`;
    mode = 'none';
  } else if (!modes.includes(mode)) {
    refused = `Pension ${mode} is not available in ${countryNameInSentence(lawCountry)} in ${S.year} (modelled${rule.sharingFrom && mode === 'sharing' ? `; sharing starts in ${rule.sharingFrom}` : ''}), so ${modes[0]} was applied instead.`;
    mode = modes[0];
  }
  if (opts.cleanBreak && mode === 'attachment') {
    const instead = modes.includes('sharing') ? 'sharing' : 'offsetting';
    refused = `Attachment keeps a claim on the pension open, so it cannot sit inside a clean break (modelled); ${instead} was applied instead.`;
    mode = instead;
  }
  const attachmentMonthly = mode === 'attachment' && transfer > 0 ? Math.ceil(transfer / 240) : 0;
  const name = spouse?.firstName || 'your former spouse';
  let words;
  if (mode === 'prenup')
    words = `Your signed prenup is honoured (modelled): the pension pot of ${money(S, pot)} stays yours and no pension share is paid to ${name}.`;
  else if (mode === 'none')
    words = `${rule.pensionNote} Your recorded pension pot of ${money(S, pot)} is not divided.`;
  else if (transfer <= 0)
    words = `Pension ${mode} is available in ${countryNameInSentence(lawCountry)} in ${S.year} (modelled), but the pot grew by ${money(S, divisible)} during the marriage, so there is nothing to divide and ${name} receives no pension share.`;
  else if (mode === 'sharing')
    words = `Pension sharing (modelled): half the ${money(S, divisible)} the pot grew during the marriage, ${money(S, transfer)}, moves into a pension pot in ${name}'s own name, and your pot falls from ${money(S, pot)} to ${money(S, pot - transfer)}. Nothing is created or lost in the transfer.`;
  else if (mode === 'offsetting')
    words = `Pension offsetting (modelled): you keep the whole pension pot of ${money(S, pot)}, and ${name} receives ${money(S, transfer)} of extra capital instead, exactly half the ${money(S, divisible)} the pot grew during the marriage.`;
  else
    words = `Pension attachment (modelled): you keep the pot of ${money(S, pot)} for now, and ${name} is attached to ${money(S, transfer)} of it, paid at ${money(S, attachmentMonthly)} a month once your pension is in payment until the ${money(S, transfer)} is paid in full.`;
  if (refused) words = `${refused} ${words}`;
  return { mode, modes, lawCountry, pot, baselinePot, divisible, transfer,
    offsetCapital: mode === 'offsetting' ? transfer : 0,
    attachmentMonthly, refused, words, modelled: true };
}

/* The maintenance quote: needs and means from recorded incomes.
   monthly = the smallest of the adult needs gap, 35% of the
   payer's income and 40% of the income difference (modelled),
   halved after a marriage under 2 years, credited with deferred
   mahr already paid so the same money is never counted twice. */
export function maintenanceQuote(S, spouse, opts = {}) {
  const lawCountry = opts.lawCountry || S.country;
  const rule = divorceSettlementRule(lawCountry);
  const playerIncome = Math.max(0, Math.round(opts.playerIncome ?? playerIncomeOf(S)));
  const spouseIncome = Math.max(0, Math.round(opts.spouseIncome ?? exIncomeOf(S, spouse)));
  const payer = playerIncome >= spouseIncome ? 'player' : 'spouse';
  const recipient = payer === 'player' ? 'spouse' : 'player';
  const payerIncome = Math.max(playerIncome, spouseIncome);
  const recipientIncome = Math.min(playerIncome, spouseIncome);
  const needs = adultNeedsMonthly(S);
  const mm = opts.marriageMonths == null ? null : Math.max(0, Math.round(opts.marriageMonths));
  const kids = Math.max(0, Math.round(opts.minorChildren || 0));
  const name = spouse?.firstName || 'your former spouse';
  const base = { kind: rule.maintenance, lawCountry, payer, recipient, playerIncome,
    spouseIncome, payerIncome, recipientIncome, needsMonthly: needs,
    marriageMonths: mm, minorChildren: kids, modelled: true };
  const zero = (reason, words) => ({ ...base, monthly: 0, termMonths: 0, jointLives: false,
    capitalLump: 0, mahrCreditMonthly: 0, reason, words });
  if (opts.prenup)
    return zero('prenup', `Your signed prenup is honoured (modelled): no spousal maintenance is paid either way, and child support, if any, is a separate order that the prenup does not touch.`);
  if (opts.khula)
    return zero('khula', `Khula waives the wife's financial claims (modelled): no spousal maintenance follows it, and the deferred mahr is waived with it, not paid twice.`);
  if (opts.cleanBreak && rule.maintenance !== 'capital')
    return zero('clean_break', `A clean break (modelled): no spousal maintenance is paid, and neither side can claim maintenance from the other later.`);
  if (rule.maintenance === 'iddah')
    return zero('iddah', `${rule.maintenanceNote} The deferred mahr and iddah maintenance are settled once at the divorce itself, so no monthly maintenance order is added on top of them.`);
  if (mm != null && mm < 24 && kids === 0)
    return zero('short_marriage', `A marriage of ${plural(mm, 'month', 'months')} with no minor children earns no spousal maintenance here (modelled): each side leaves with what the asset settlement gave them.`);
  const needsGap = Math.max(0, needs - recipientIncome);
  let monthly = Math.min(needsGap, Math.round(payerIncome * 0.35),
    Math.round((payerIncome - recipientIncome) * 0.40));
  if (mm != null && mm < 24) monthly = Math.round(monthly / 2);
  if (monthly <= 0)
    return zero('no_needs_gap', `No spousal maintenance (modelled): on recorded incomes of ${money(S, playerIncome)} and ${money(S, spouseIncome)} a month against adult needs of about ${money(S, needs)} a month, there is no needs gap for maintenance to fill. Child support, if any, is separate.`);
  let term = mm == null ? 36 : mm < 60 ? Math.ceil(mm / 2) : mm < 120 ? 48 : mm < 240 ? 84 : 120;
  if (kids > 0 && mm != null && mm >= 60 && opts.youngestChildAge != null)
    term = Math.max(term, Math.min(120, Math.max(0, (18 - opts.youngestChildAge) * 12)));
  const cap = lawCountry === 'nld' && S.year < 2020 ? 144 : rule.termCapMonths;
  const recipientAge = recipient === 'player' ? S.player?.age : spouse?.age;
  const jointLives = !!(rule.jointLives && mm != null && mm >= 240 &&
    ((recipientAge ?? 0) >= 50 || kids > 0 || recipientIncome < needs / 2));
  if (!jointLives && cap > 0) term = Math.min(term, cap); /* capital kind prices over the modelled term, then pays once */
  const deferred = Math.max(0, Math.round(opts.deferredMahrPaid || 0));
  const creditSpan = jointLives ? 120 : Math.max(1, term);
  const mahrCreditMonthly = deferred > 0 ? Math.min(monthly, Math.round(deferred / creditSpan)) : 0;
  monthly -= mahrCreditMonthly;
  if (monthly <= 0)
    return zero('mahr_credited', `The deferred mahr of ${money(S, deferred)} already paid covers the maintenance need (modelled credit of ${money(S, mahrCreditMonthly)} a month), so no monthly maintenance is added on top of it.`);
  const capitalLump = Math.round(monthly * (jointLives ? 120 : term) * 0.85);
  const who = payer === 'player' ? `You pay ${name}` : `${name} pays you`;
  const termWords = jointLives
    ? 'for joint lives, until the recipient remarries or either side dies'
    : `for ${plural(term, 'month', 'months')}, ending sooner if the recipient remarries or either side dies`;
  const words = rule.maintenance === 'capital'
    ? `${rule.maintenanceNote} On recorded incomes of ${money(S, playerIncome)} and ${money(S, spouseIncome)} a month, the capital is priced at ${money(S, capitalLump)} (modelled: ${money(S, monthly)} a month of need over ${plural(term, 'month', 'months')}, discounted to 85%), paid once by ${payer === 'player' ? 'you' : name} and closing the claim.`
    : `Spousal maintenance (modelled): ${who} ${money(S, monthly)} a month ${termWords}. It is the smallest of the adult needs gap (${money(S, needsGap)} against needs of about ${money(S, needs)}), 35% of the payer's income and 40% of the income difference, on recorded incomes of ${money(S, playerIncome)} and ${money(S, spouseIncome)} a month${mahrCreditMonthly ? `, after a ${money(S, mahrCreditMonthly)} monthly credit for deferred mahr already paid` : ''}. Children's costs are child support's business and are not counted again here. A lump sum of ${money(S, capitalLump)} would capitalise it instead (modelled, 85% of the remaining term).`;
  return { ...base, monthly, termMonths: jointLives ? null : term, jointLives,
    capitalLump, mahrCreditMonthly, reason: 'needs_means', words };
}

export function consentOrderFee(S, lawCountry) {
  const b = getCountry(lawCountry || S.country).monthlyBasket2026;
  return Math.max(1, Math.round(convertCurrency(
    eraLocalCost(b.rentModest * 0.25, lawCountry || S.country, S.year),
    lawCountry || S.country, S.country, S.year)));
}

/* Business shares already transferred at divorce are the former
   spouse's capital; maintenance must not price them again. */
export function excludedBusinessShareValue(S, spouseId) {
  return (S.career?.businesses || []).reduce((n, b) => {
    const q = divorceShareQuote(S, b, spouseId);
    return n + (q ? q.amount : 0);
  }, 0);
}

/* Build the whole settlement plan at divorce. divorceModel calls
   this before the spouse award so offsetting capital and capital
   maintenance land inside the one award, then applyPensionRoute
   moves the pension itself. Conservation is exact per route. */
export function buildSettlementPlan(S, spouse, couple, opts = {}) {
  const lawCountry = opts.lawCountry || couple?.country || S.country;
  const rule = divorceSettlementRule(lawCountry);
  const marriageMonths = opts.marriageMonths ?? marriageMonthsFor(S, couple);
  const pension = pensionSettlementQuote(S, spouse, couple,
    { ...opts, lawCountry });
  const maint = maintenanceQuote(S, spouse, { ...opts, lawCountry, marriageMonths });
  const consentOrder = !!opts.consentOrder;
  const cleanBreak = !!opts.cleanBreak && rule.cleanBreak;
  const fee = consentOrder ? consentOrderFee(S, lawCountry) : 0;
  const capitalDue = maint.kind === 'capital' && maint.capitalLump > 0
    ? maint.capitalLump : 0;
  const words = [pension.words, maint.words];
  if (opts.cleanBreak && !rule.cleanBreak)
    words.push(`A clean-break order is not modelled in ${countryNameInSentence(lawCountry)} (modelled), so claims close only as the ${rule.consentLabel} records them.`);
  if (consentOrder)
    words.push(`The agreement is recorded as a ${rule.consentLabel} for a court fee of ${money(S, fee)} (modelled), so the pension route and maintenance terms above are the settled record.`);
  else
    words.push(`No ${rule.consentLabel} records this agreement (modelled): financial claims stay open, and either side could ask a court to revisit them later.`);
  if (cleanBreak)
    words.push(`Clean break (modelled): once this settlement is paid, neither side can claim maintenance or a further share of the other's pension or capital. Child support is separate and is not closed by it.`);
  return {
    lawCountry, marriageMonths, pension, maintenanceQuote: maint,
    offsetCapital: pension.offsetCapital,
    capitalDue, capitalRecipient: maint.recipient,
    consentOrder, consentFee: fee, cleanBreak,
    claimsOpen: !consentOrder && !cleanBreak,
    excludedBusinessShareValue: excludedBusinessShareValue(S, spouse?.id),
    securedMaintenance: !!opts.securedMaintenance,
    words,
  };
}

/* Move the pension itself (sharing) or record the attachment.
   Offsetting capital is paid by the caller inside the award. */
export function applyPensionRoute(S, spouse, plan) {
  const p = plan.pension;
  if (p.mode === 'sharing' && p.transfer > 0) {
    const pen = S.career.market.pension;
    pen.pot = Math.max(0, Math.round(pen.pot) - p.transfer);
    spouse.divorcePension = {
      balance: (spouse.divorcePension?.balance || 0) + p.transfer, country: S.country,
    };
  }
  return {
    legacy: false, modelled: true, lawCountry: plan.lawCountry,
    marriageMonths: plan.marriageMonths,
    pensionMode: p.mode, pensionTransfer: p.transfer,
    pensionDivisible: p.divisible, offsetCapital: p.offsetCapital,
    attachment: p.mode === 'attachment' && p.transfer > 0 ? {
      monthly: p.attachmentMonthly, remaining: p.transfer, paidTotal: 0,
      recipient: 'spouse', active: true,
    } : null,
    maintenance: {
      kind: plan.maintenanceQuote.kind,
      payer: plan.maintenanceQuote.payer, recipient: plan.maintenanceQuote.recipient,
      monthly: plan.capitalDue > 0 ? 0 : plan.maintenanceQuote.monthly,
      termMonths: plan.maintenanceQuote.termMonths,
      jointLives: plan.maintenanceQuote.jointLives,
      monthsPaid: 0, arrears: 0, arrearsMonths: 0, paidTotal: 0,
      capitalLump: plan.maintenanceQuote.capitalLump,
      capitalArrears: 0, mahrCreditMonthly: plan.maintenanceQuote.mahrCreditMonthly,
      reason: plan.maintenanceQuote.reason,
      pricedIncomes: { player: plan.maintenanceQuote.playerIncome, ex: plan.maintenanceQuote.spouseIncome },
      marriageMonths: plan.marriageMonths,
      minorChildren: plan.maintenanceQuote.minorChildren,
      secured: !!plan.securedMaintenance,
      active: plan.maintenanceQuote.monthly > 0 && plan.capitalDue === 0,
      endedAt: null, endReason: null,
    },
    consentOrder: plan.consentOrder, consentFee: plan.consentFee,
    consentLabel: divorceSettlementRule(plan.lawCountry).consentLabel,
    cleanBreak: plan.cleanBreak, claimsOpen: plan.claimsOpen,
    claimsClosedAt: plan.cleanBreak ? { year: S.year, month: S.month } : null,
    excludedBusinessShareValue: excludedBusinessShareValue(S, spouse?.id),
    words: plan.words,
  };
}

function payFromPlayer(S, amount, label) {
  const pull = Math.min(Math.max(0, amount - S.money.cash), Math.max(0, S.money.savings));
  if (pull) { moveBalance(S, 'savings', -pull, label, 'bank'); walletMove(S, pull, label, 'bank'); }
  walletMove(S, -amount, label, 'family');
}
const playerLiquid = S => Math.max(0, (S.money.cash || 0) + (S.money.savings || 0));
function creditEx(S, ex, amount) {
  if (!ex || amount <= 0) return;
  ex.career ??= {};
  ex.career.savingsLocal = (Number(ex.career.savingsLocal) || 0) +
    convertCurrency(amount, S.country, ex.residenceCountry || S.country, S.year);
}
function debitExSavings(S, ex, amount) {
  if (!ex || amount <= 0) return 0;
  ex.career ??= {};
  const held = Math.round(convertCurrency(Math.max(0, Number(ex.career.savingsLocal) || 0),
    ex.residenceCountry || S.country, S.country, S.year));
  const take = Math.min(amount, held);
  if (take > 0) ex.career.savingsLocal = Math.max(0,
    (Number(ex.career.savingsLocal) || 0) -
    convertCurrency(take, S.country, ex.residenceCountry || S.country, S.year));
  return take;
}
const orderOf = (S, orderId) =>
  (S.marriage?.divorceOrders || []).find(o => o.id === orderId) || null;
const recipientRemarried = (S, order, m) => {
  if (m.recipient === 'player')
    return (S.relations?.spouseIds || []).some(id => id !== order.spouseId);
  const ex = S.people[order.spouseId];
  return ex?.maritalStatus === 'married' &&
    ((ex.spouseIds || []).some(id => id !== 'player') || (ex.spouseId && ex.spouseId !== 'player'));
};

function endMaintenance(S, order, reason, words) {
  const m = order.settlement.maintenance;
  m.active = false; m.endedAt = { year: S.year, month: S.month }; m.endReason = reason;
  if (words) recordJournal(S, words, 'family');
}

/* Monthly tick, called beside child support in the household
   settlement so quote and charge share one ledger. Returns the
   player's outgoing/incoming for the month, exactly. */
export function settleSpousalMaintenanceMonth(S, available) {
  ensureDivorceSettlementRecord(S);
  let outgoing = 0, incoming = 0;
  for (const order of S.marriage?.divorceOrders || []) {
    const st = order.settlement;
    const ex = S.people[order.spouseId];
    /* Attachment: paid from pension in payment, exact remainder. */
    const att = st?.attachment;
    if (att && att.active && att.remaining > 0) {
      if (ex && !ex.alive) {
        att.active = false;
        recordJournal(S, `Pension attachment for ${ex.firstName} ended when ${ex.gender === 'f' ? 'she' : 'he'} died (modelled): the ${money(S, att.remaining)} still attached is not paid to the estate.`, 'family');
        att.remaining = 0;
      } else if ((S.career?.monthlyPension || 0) > 0 || S.career?.retired) {
        const pay = Math.min(att.monthly, att.remaining,
          Math.max(0, (Number(available) || 0) - outgoing));
        if (pay > 0) {
          outgoing += pay; att.remaining -= pay; att.paidTotal += pay;
          creditEx(S, ex, pay);
          if (att.remaining <= 0) {
            att.active = false;
            recordJournal(S, `Pension attachment for ${ex?.firstName || 'your former spouse'} is paid in full (modelled): ${money(S, att.paidTotal)} in all, and the claim on your pension is closed.`, 'family');
          }
        }
      }
    }
    const m = st?.maintenance;
    if (!m || !m.active) continue;
    const name = ex?.firstName || 'your former spouse';
    /* Ends: remarriage, death, term. Secured maintenance survives
       the payer's death against the estate; unsecured does not. */
    if (recipientRemarried(S, order, m)) {
      endMaintenance(S, order, 'recipient_remarried',
        `Spousal maintenance ${m.recipient === 'player' ? 'paid to you' : `paid to ${name}`} ended on remarriage (modelled). ${m.arrears > 0 ? `Arrears of ${money(S, m.arrears)} already owed stay owed.` : 'Nothing further is due.'} Child support is separate and unchanged.`);
      continue;
    }
    if (ex && !ex.alive && m.recipient === 'spouse') {
      endMaintenance(S, order, 'recipient_died',
        `Spousal maintenance paid to ${name} ended when ${ex.gender === 'f' ? 'she' : 'he'} died (modelled). No further monthly maintenance is paid.`);
      continue;
    }
    if (ex && !ex.alive && m.payer === 'spouse' && !m.secured) {
      endMaintenance(S, order, 'payer_died',
        `Spousal maintenance from ${name} ended when ${ex.gender === 'f' ? 'she' : 'he'} died (modelled): it was not secured against the estate, so the estate does not keep paying it.`);
      continue;
    }
    if (!m.jointLives && m.termMonths != null && m.monthsPaid >= m.termMonths) {
      endMaintenance(S, order, 'term_ended',
        `Spousal maintenance ${m.payer === 'player' ? `to ${name}` : 'to you'} reached the end of its ${plural(m.termMonths, 'month', 'months')} term (modelled) and stops. ${m.arrears > 0 ? `Arrears of ${money(S, m.arrears)} already owed stay owed.` : 'Nothing further is due.'}`);
      continue;
    }
    /* Variation: a recorded income moving by a fifth or more
       re-prices the order from this month, up or down. */
    const pInc = playerIncomeOf(S), eInc = exIncomeOf(S, ex);
    const priced = m.pricedIncomes || { player: pInc, ex: eInc };
    const moved = (now, was) => was > 0 ? Math.abs(now - was) / was >= 0.2 : now > 0;
    if (moved(pInc, priced.player) || moved(eInc, priced.ex)) {
      const q = maintenanceQuote(S, ex, {
        lawCountry: st.lawCountry || order.country, playerIncome: pInc,
        spouseIncome: eInc, marriageMonths: m.marriageMonths,
        minorChildren: m.minorChildren,
      });
      if (q.payer === m.payer && q.monthly !== m.monthly) {
        recordJournal(S, `Spousal maintenance varied (modelled): recorded incomes moved from ${money(S, priced.player)} and ${money(S, priced.ex)} to ${money(S, pInc)} and ${money(S, eInc)} a month, so maintenance ${m.payer === 'player' ? `to ${name}` : 'to you'} moves from ${money(S, m.monthly)} to ${money(S, q.monthly)} a month. Arrears already owed are unchanged.`, 'family');
        m.monthly = q.monthly;
      }
      m.pricedIncomes = { player: pInc, ex: eInc };
      if (m.monthly <= 0 && m.arrears <= 0) {
        endMaintenance(S, order, 'varied_to_zero',
          `Spousal maintenance is now ${money(S, 0)} a month on current incomes (modelled), so the order stops unless a court varies it again.`);
        continue;
      }
    }
    const due = m.monthly + Math.max(0, m.arrears || 0) + Math.max(0, m.capitalArrears || 0);
    let paid = 0;
    if (m.payer === 'player') {
      paid = Math.min(due, Math.max(0, (Number(available) || 0) - outgoing));
      outgoing += paid; creditEx(S, ex, paid);
    } else {
      const exCountry = ex?.residenceCountry || S.country;
      const savings = Math.round(convertCurrency(Math.max(0, Number(ex?.career?.savingsLocal) || 0), exCountry, S.country, S.year));
      const income = ex && ex.alive ? eInc : 0;
      const garnish = Math.round(coparentRule(order.country || S.country).garnishCap * income);
      const funds = m.secured && ex && !ex.alive
        ? savings + Math.round(convertCurrency(Math.max(0, ex.divorcePension?.balance || 0), ex.divorcePension?.country || S.country, S.country, S.year))
        : savings + income;
      paid = Math.min(due, funds);
      if (m.arrearsMonths >= 3 && paid < Math.min(due, garnish)) paid = Math.min(due, garnish, funds);
      const fromSavings = debitExSavings(S, ex, paid);
      if (paid > fromSavings && m.secured && ex && !ex.alive && ex.divorcePension?.balance > 0) {
        const rest = paid - fromSavings;
        ex.divorcePension.balance = Math.max(0, ex.divorcePension.balance -
          convertCurrency(rest, S.country, ex.divorcePension.country || S.country, S.year));
      }
      incoming += paid;
    }
    m.paidTotal += paid; m.monthsPaid += 1;
    const left = due - paid;
    m.capitalArrears = 0; m.arrears = left;
    if (left > 0) {
      m.arrearsMonths = (m.arrearsMonths || 0) + 1;
      if (m.arrearsMonths === 3 || (m.arrearsMonths > 3 && m.arrearsMonths % 6 === 0)) {
        const fee = Math.round(left * 0.02);
        m.arrears += fee; m.enforcementFeeTotal = (m.enforcementFeeTotal || 0) + fee;
        recordJournal(S, `Spousal maintenance arrears of ${money(S, left)} have stood for ${plural(m.arrearsMonths, 'month', 'months')}, so enforcement begins (modelled): a fee of ${money(S, fee)} is added to the arrears, and wages can be attached up to the modelled cap until the arrears clear.`, 'family');
      }
    } else m.arrearsMonths = 0;
  }
  return { outgoing, incoming };
}

/* Record the agreement after the divorce: quoted fee = charge. */
export function consentOrderQuote(S, orderId) {
  const order = orderOf(S, orderId);
  if (!order) return { ok: false, words: 'No divorce settlement is on record for that order.' };
  const st = order.settlement || {};
  const lawCountry = st.lawCountry || order.country || S.country;
  const label = divorceSettlementRule(lawCountry).consentLabel;
  if (st.consentOrder)
    return { ok: false, fee: 0, words: `This agreement is already recorded as a ${label} (modelled), so no second fee is charged.` };
  const fee = consentOrderFee(S, lawCountry);
  return { ok: true, fee, label,
    words: `Record this agreement as a ${label} for a court fee of ${money(S, fee)} (modelled): the pension route and maintenance terms become the settled record. Without it, financial claims stay open and either side could ask a court to revisit them later.` };
}
export function applyConsentOrder(S, orderId) {
  ensureDivorceSettlementRecord(S);
  const order = orderOf(S, orderId);
  const q = consentOrderQuote(S, orderId);
  if (!q.ok) return { ok: false, msg: q.words };
  if (playerLiquid(S) < q.fee)
    return { ok: false, msg: `Recording the ${q.label} costs ${money(S, q.fee)} (modelled) and you hold ${money(S, playerLiquid(S))} in cash and savings together, so nothing was charged and claims stay open.` };
  payFromPlayer(S, q.fee, `Consent order court fee (modelled)`);
  const st = order.settlement;
  st.consentOrder = true; st.consentFee = q.fee; st.consentLabel = q.label;
  st.claimsOpen = !st.cleanBreak;
  st.consentAt = { year: S.year, month: S.month };
  const msg = `The divorce agreement with ${S.people[order.spouseId]?.firstName || 'your former spouse'} is recorded as a ${q.label} (modelled): ${money(S, q.fee)} court fee paid, and the pension route and maintenance terms are now the settled record. Child support can still be reviewed as the children's needs change.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, fee: q.fee };
}

/* Capitalise the remaining maintenance into one exact lump sum. */
export function capitalisationQuote(S, orderId) {
  const order = orderOf(S, orderId);
  const m = order?.settlement?.maintenance;
  if (!order || !m || !m.active || m.monthly <= 0)
    return { ok: false, words: 'No active monthly spousal maintenance is on record to capitalise.' };
  const remaining = m.jointLives ? 120 : Math.max(0, (m.termMonths || 0) - m.monthsPaid);
  const lump = Math.round(m.monthly * remaining * 0.85) + Math.max(0, m.arrears || 0);
  const name = S.people[order.spouseId]?.firstName || 'your former spouse';
  return { ok: true, lump, remainingMonths: remaining,
    words: `Capitalise spousal maintenance (modelled): ${m.payer === 'player' ? `you pay ${name}` : `${name} pays you`} ${money(S, lump)} once, which is 85% of ${money(S, m.monthly)} a month over the ${m.jointLives ? 'modelled 120 months priced for joint lives' : `remaining ${plural(remaining, 'month', 'months')}`}${m.arrears > 0 ? ` plus arrears of ${money(S, m.arrears)}` : ''}. Monthly maintenance then ends for good.` };
}
export function capitaliseMaintenance(S, orderId) {
  ensureDivorceSettlementRecord(S);
  const order = orderOf(S, orderId);
  const q = capitalisationQuote(S, orderId);
  if (!q.ok) return { ok: false, msg: q.words };
  const m = order.settlement.maintenance;
  const ex = S.people[order.spouseId];
  const name = ex?.firstName || 'your former spouse';
  if (m.payer === 'player') {
    if (playerLiquid(S) < q.lump)
      return { ok: false, msg: `Capitalising maintenance needs ${money(S, q.lump)} in cash and savings together (modelled) and you hold ${money(S, playerLiquid(S))}, so nothing was charged and monthly maintenance continues. No loan is raised for it.` };
    payFromPlayer(S, q.lump, `Capitalised spousal maintenance to ${name} (modelled)`);
    creditEx(S, ex, q.lump);
  } else {
    const taken = debitExSavings(S, ex, q.lump);
    if (taken < q.lump) {
      if (taken > 0) creditEx(S, ex, taken);
      return { ok: false, msg: `${name} does not hold ${money(S, q.lump)} in savings to capitalise maintenance (modelled), so nothing was paid and monthly maintenance continues.` };
    }
    walletMove(S, q.lump, `Capitalised spousal maintenance from ${name} (modelled)`, 'family');
  }
  m.paidTotal += q.lump; m.arrears = 0; m.capitalArrears = 0;
  endMaintenance(S, order, 'capitalised', null);
  const msg = `Spousal maintenance with ${name} is capitalised (modelled): ${money(S, q.lump)} paid once, and monthly maintenance ends for good. Child support is separate and unchanged.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, lump: q.lump };
}

/* Clean break after the divorce: only once maintenance is ended
   or capitalised and no attachment claim is still open. */
export function cleanBreakQuote(S, orderId) {
  const order = orderOf(S, orderId);
  if (!order) return { ok: false, words: 'No divorce settlement is on record for that order.' };
  const st = order.settlement || {};
  const lawCountry = st.lawCountry || order.country || S.country;
  if (!divorceSettlementRule(lawCountry).cleanBreak)
    return { ok: false, words: `A clean-break order is not modelled in ${countryNameInSentence(lawCountry)} (modelled): claims close only as the recorded agreement says.` };
  if (st.cleanBreak) return { ok: false, words: 'This settlement is already a clean break (modelled): financial claims are closed.' };
  if (st.maintenance?.active && st.maintenance.monthly > 0)
    return { ok: false, words: 'Monthly spousal maintenance is still running (modelled), so there is no clean break yet: capitalise it or let its term end first.' };
  if (st.attachment?.active && st.attachment.remaining > 0)
    return { ok: false, words: `A pension attachment of ${money(S, st.attachment.remaining)} is still open (modelled), so there is no clean break until it is paid in full.` };
  return { ok: true, words: 'Make this a clean break (modelled): neither side can claim maintenance or a further share of the other\'s pension or capital later. Child support is separate and is not closed by it.' };
}
export function applyCleanBreak(S, orderId) {
  ensureDivorceSettlementRecord(S);
  const order = orderOf(S, orderId);
  const q = cleanBreakQuote(S, orderId);
  if (!q.ok) return { ok: false, msg: q.words };
  const st = order.settlement;
  st.cleanBreak = true; st.claimsOpen = false;
  st.claimsClosedAt = { year: S.year, month: S.month };
  const msg = `Clean break with ${S.people[order.spouseId]?.firstName || 'your former spouse'} (modelled): financial claims between you are closed, and neither side can claim maintenance or a further share of the other's pension or capital later. Child support remains separate.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* Manual variation, same re-pricing the tick applies. */
export function varyMaintenance(S, orderId) {
  ensureDivorceSettlementRecord(S);
  const order = orderOf(S, orderId);
  const m = order?.settlement?.maintenance;
  if (!order || !m || !m.active)
    return { ok: false, msg: 'No active spousal maintenance order is on record to vary.' };
  const ex = S.people[order.spouseId];
  const q = maintenanceQuote(S, ex, {
    lawCountry: order.settlement.lawCountry || order.country,
    marriageMonths: m.marriageMonths, minorChildren: m.minorChildren,
  });
  if (q.payer !== m.payer)
    return { ok: false, msg: 'Incomes have crossed so far that the payer would change (modelled): a court must settle arrears before the order can flip, so the current order stands.' };
  const old = m.monthly;
  m.monthly = q.monthly;
  m.pricedIncomes = { player: q.playerIncome, ex: q.spouseIncome };
  const msg = `Spousal maintenance varied on current recorded incomes (modelled): from ${money(S, old)} to ${money(S, q.monthly)} a month. Arrears already owed are unchanged, and child support is separate.`;
  recordJournal(S, msg, 'family');
  if (m.monthly <= 0 && m.arrears <= 0) endMaintenance(S, order, 'varied_to_zero', null);
  return { ok: true, msg, monthly: q.monthly };
}

/* Cohabitant separation: no marriage, no pension sharing and no
   spousal maintenance claim is invented; children still get child
   support through the same coParenting order shape. */
export function cohabitantSeparationQuote(S, partnerId) {
  const partner = S.people[partnerId];
  if (!partner) return { ok: false, words: 'No partner is on record to separate from.' };
  const kids = (S.relations.childIds || []).map(id => S.people[id])
    .filter(ch => ch?.alive && ch.age < 18 &&
      (!(ch.parentIds || []).length || ch.parentIds.includes(partnerId)));
  const pInc = playerIncomeOf(S), eInc = exIncomeOf(S, partner);
  const payer = pInc >= eInc ? 'player' : 'spouse';
  const support = childSupportQuote({ country: S.country, year: S.year,
    children: kids.length, custody: 'shared',
    payerIncome: payer === 'player' ? pInc : eInc,
    recipientIncome: payer === 'player' ? eInc : pInc });
  return { ok: true, children: kids, monthlySupport: support.monthly, payer,
    words: `Separating from ${partner.firstName} without a marriage (modelled): there is no pension sharing, no spousal maintenance and no share of each other's capital, because cohabitation alone creates none of those claims here. What each of you owns stays yours.${kids.length ? ` Child support is different: ${money(S, support.monthly)} a month from the ${payer === 'player' ? 'you' : partner.firstName} side for ${plural(kids.length, 'child', 'children')}, through the same co-parenting order as after a divorce.` : ' There are no minor children together, so no child support order follows.'}` };
}
export function applyCohabitantSeparation(S, partnerId) {
  ensureDivorceSettlementRecord(S);
  const partner = S.people[partnerId];
  if (!partner || S.relations.partnerId !== partnerId)
    return { ok: false, msg: 'That person is not your recorded partner, so there is no cohabitation to end.' };
  const q = cohabitantSeparationQuote(S, partnerId);
  partner.relationLabel = 'Ex-partner'; partner.role = 'ex_partner';
  partner.householdWith = partner.id;
  S.relations.partnerId = null;
  let order = null;
  if (q.children.length) {
    order = { id: nextId(S, 'divorce'), spouseId: partnerId, cohabitant: true,
      year: S.year, month: S.month, country: S.country, legalFees: 0,
      spouseAward: 0, soldAssets: [], keptAssets: [], financialTransfers: [],
      custody: 'shared', childIds: q.children.map(c => c.id), payer: q.payer,
      monthlySupport: q.monthlySupport, arrears: 0, contested: false,
      schedule: { playerNightsPer14: 7, pricedByNights: false, how: 'cohabitant-separation' },
      settlement: { legacy: false, modelled: true, pensionMode: 'none',
        pensionTransfer: 0, offsetCapital: 0, attachment: null,
        maintenance: null, consentOrder: false, consentFee: 0,
        cleanBreak: false, claimsOpen: false, claimsClosedAt: null,
        words: [q.words] } };
    S.marriage.divorceOrders.push(order);
    for (const ch of q.children) {
      ch.custody = { orderId: order.id, arrangement: 'shared', otherParentId: partnerId, playerNightsPer14: 7 };
    }
  }
  S.marriage.cohabitantSeparations.push({ partnerId, year: S.year, month: S.month,
    childIds: q.children.map(c => c.id), orderId: order?.id || null, modelled: true });
  recordJournal(S, q.words, 'family');
  return { ok: true, msg: q.words, order };
}

/* The panel inside the family agreement card: the settlement
   sentences, the open-claims warning, and the reachable buttons. */
export function renderDivorceSettlementHtml(S, order) {
  const st = order?.settlement;
  if (!st) return '';
  const ex = S.people[order.spouseId];
  const name = ex?.firstName || 'your former spouse';
  const lines = [];
  if (st.legacy) {
    lines.push(`This divorce was settled before pension routes, spousal maintenance and consent orders were recorded (modelled), so no agreement is on record and financial claims were never recorded closed.`);
  } else {
    for (const w of st.words || []) lines.push(w);
    const m = st.maintenance;
    if (m?.active && m.monthly > 0)
      lines.push(`Spousal maintenance now: ${m.payer === 'player' ? `you pay ${name}` : `${name} pays you`} ${money(S, m.monthly)} a month${m.jointLives ? ' for joint lives' : `, ${plural(Math.max(0, (m.termMonths || 0) - m.monthsPaid), 'month', 'months')} left`}${m.arrears > 0 ? `, with arrears of ${money(S, m.arrears)}` : ''} (modelled).`);
    if (st.attachment?.active && st.attachment.remaining > 0)
      lines.push(`Pension attachment: ${money(S, st.attachment.remaining)} still to pay ${name} at ${money(S, st.attachment.monthly)} a month once your pension is in payment (modelled).`);
    if (st.claimsOpen && !st.consentOrder)
      lines.push(`Financial claims stay open without a ${st.consentLabel || 'consent order'} (modelled): either side could ask a court to revisit this settlement later.`);
    if (st.cleanBreak)
      lines.push(`Clean break (modelled): financial claims are closed; child support remains separate.`);
  }
  const consent = consentOrderQuote(S, order.id);
  const cap = capitalisationQuote(S, order.id);
  const clean = cleanBreakQuote(S, order.id);
  const buttons = [];
  if (consent.ok)
    buttons.push(`<button class="btn btn-sm" data-action="divorce-settlement" data-id="${esc(order.id)}" data-kind="consent">Record ${esc(consent.label)} · ${esc(money(S, consent.fee))} court fee (modelled)</button>`);
  if (cap.ok)
    buttons.push(`<button class="btn btn-sm" data-action="divorce-settlement" data-id="${esc(order.id)}" data-kind="capitalise">Capitalise maintenance · ${esc(money(S, cap.lump))} once (modelled)</button>`);
  if (st.maintenance?.active)
    buttons.push(`<button class="btn btn-sm" data-action="divorce-settlement" data-id="${esc(order.id)}" data-kind="vary">Vary maintenance on current incomes</button>`);
  if (clean.ok)
    buttons.push(`<button class="btn btn-sm" data-action="divorce-settlement" data-id="${esc(order.id)}" data-kind="clean-break">Clean break: close financial claims</button>`);
  return `<div class="settle-note">${lines.map(w => esc(w)).join(' ')}</div>${
    buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}`;
}

export function divorceSettlementAction(S, orderId, kind) {
  if (kind === 'consent') return applyConsentOrder(S, orderId);
  if (kind === 'capitalise') return capitaliseMaintenance(S, orderId);
  if (kind === 'clean-break') return applyCleanBreak(S, orderId);
  if (kind === 'vary') return varyMaintenance(S, orderId);
  return { ok: false, msg: 'Unknown settlement action.' };
}
