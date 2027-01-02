/* Weak37-A household admin & moving: the paperwork side of a home.
   What already existed and is NOT rebuilt here: the energy tariff
   switch with cooldown and exit fee, broadband/mobile contracts with
   term/exit fee/out-of-contract price (weak29-B), and utility
   arrears with a payment plan and disconnection (weak16-C,
   utilityBills.js owns that record). This module owns the residuals:
   moving-house admin (removals/packing/storage, the change-of-address
   checklist and what stale records cost, mail redirection, final and
   first meter readings), switching broadband/mobile to a cheaper
   deal (saving decays, exit fees honoured, cooling-off revert),
   SIM-only and pay-as-you-go mobile, smart and prepayment meters,
   the water/sewerage share of the utilities bill, and the TV licence
   only where one is real. Every figure is modelled and labelled so;
   quote equals charge; no record (every old save) changes nothing —
   the basket factor is 1 and the monthly tick is a no-op until the
   player takes one of these on. */
import { recordJournal, walletMove } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, eraUsdCost } from '../data/economy.js';
import { SUBSCRIPTIONS, contractOf, contractExitFeeLocal, contractMonthlyLocal } from './leisureLife.js';
import { energyBaseMonthlyLocal, utilityArrearsLocal, payUtilityArrears } from './utilityBills.js';

export const ADDRESS_RECORDS = ['bank', 'employer', 'licence', 'passport'];
const RECORD_LABEL = { bank: 'bank', employer: 'employer', licence: 'driving licence', passport: 'passport/ID' };
const monthIndex = (S) => (Number(S?.year) || 0) * 12 + (Number(S?.month) || 1);
const homeless = (S) => ['homeless', 'street', 'none'].includes(String(S.housing?.mode || ''));

/* ---- Modelled country/era truth (broad shape, disclosed). ---- */
/* TV licence: only where a separate household licence/fee is real.
   France abolished its licence in 2022, Sweden's fee became a tax in
   2019, the Netherlands abolished it in 2000, Australia in 1974,
   Singapore in 2011. Turkey's TRT share rides inside the electricity
   bill, so there is no separate licence to buy. Egypt, Saudi, UAE,
   USA, Canada, Brazil and India have no household TV licence. */
export const TV_LICENCE = {
  gbr: { from: 1946, to: 9999, annualUsd2026: 210, label: 'TV licence' },
  deu: { from: 1960, to: 9999, annualUsd2026: 220, label: 'broadcasting contribution (Rundfunkbeitrag, per household)' },
  fra: { from: 1960, to: 2021, annualUsd2026: 160, label: 'TV licence (redevance audiovisuelle)' },
  ita: { from: 1960, to: 9999, annualUsd2026: 100, label: 'TV licence (canone, collected with the electricity bill)' },
  jpn: { from: 1960, to: 9999, annualUsd2026: 170, label: 'NHK receiving fee' },
  che: { from: 1960, to: 9999, annualUsd2026: 360, label: 'radio and TV fee (Serafe, per household)' },
  swe: { from: 1960, to: 2018, annualUsd2026: 300, label: 'TV fee (radiotjänst)' },
  nld: { from: 1960, to: 1999, annualUsd2026: 140, label: 'broadcasting contribution (omroepbijdrage)' },
  aus: { from: 1956, to: 1974, annualUsd2026: 60, label: 'TV licence' },
  sgp: { from: 1963, to: 2010, annualUsd2026: 80, label: 'TV licence' },
};
/* Smart-meter rollout reaching ordinary households (modelled). */
export const SMART_METER_FROM = { ita: 2001, swe: 2009, usa: 2009, can: 2010, nld: 2012,
  gbr: 2013, aus: 2013, jpn: 2014, fra: 2015, uae: 2015, tur: 2016, bra: 2016,
  egy: 2018, sgp: 2018, che: 2018, sau: 2020, deu: 2020, ind: 2021 };
/* Prepayment meters are a real household shape in these countries;
   elsewhere the honest answer is that there is no such meter to take. */
export const PREPAY_FROM = { gbr: 1960, bra: 2014, egy: 2015, ind: 2019 };
/* Water and sewerage: the modelled share of the basket utilities
   month that is water/sewerage, and from when a household water
   meter is an ordinary option. The share is already inside the
   utilities bill — it is named, never charged a second time. Saudi
   and UAE water rides in the combined utility bill. */
export const WATER_SHARE = { egy: 0.18, sau: 0.20, uae: 0.22, gbr: 0.28, usa: 0.24,
  deu: 0.26, can: 0.20, aus: 0.25, nld: 0.24, fra: 0.27, jpn: 0.23, ita: 0.20,
  sgp: 0.24, bra: 0.22, ind: 0.15, che: 0.25, swe: 0.22, tur: 0.21 };
export const WATER_METER_FROM = { deu: 1960, fra: 1960, nld: 1960, che: 1960, swe: 1960,
  usa: 1970, jpn: 1970, ita: 1980, aus: 1980, sgp: 1980, gbr: 1990, can: 1990,
  tur: 1995, bra: 2000, uae: 2005, egy: 2010, sau: 2015, ind: 2020 };

export function ensureHouseholdAdmin(S) {
  if (!S.householdAdmin || typeof S.householdAdmin !== 'object' || Array.isArray(S.householdAdmin))
    S.householdAdmin = {};
  const a = S.householdAdmin;
  if (!a.addressRecords || typeof a.addressRecords !== 'object' || Array.isArray(a.addressRecords))
    a.addressRecords = {};
  for (const k of Object.keys(a.addressRecords)) {
    const r = a.addressRecords[k];
    if (!ADDRESS_RECORDS.includes(k) || !r || typeof r !== 'object'
        || !Number.isFinite(Number(r.staleSinceMonthIndex))) delete a.addressRecords[k];
    else { r.staleSinceMonthIndex = Math.round(Number(r.staleSinceMonthIndex)); r.frictionDone = !!r.frictionDone; }
  }
  /* An expired redirect is the tick's to close (it restarts the
     stale-record grace); only a junk record heals here. */
  if (a.mailRedirect && !Number.isFinite(Number(a.mailRedirect.untilMonthIndex))) a.mailRedirect = null;
  if (a.storage && (!Number.isFinite(Number(a.storage.untilMonthIndex))
      || !(Number(a.storage.monthlyLocal) > 0))) a.storage = null;
  if (a.meter && (!['smart', 'prepay'].includes(a.meter.kind)
      || !Number.isFinite(Number(a.meter.sinceMonthIndex)))) a.meter = null;
  if (a.tvLicence && (!['licensed', 'declared-none', 'evading'].includes(a.tvLicence.status)
      || !Number.isFinite(Number(a.tvLicence.sinceMonthIndex)))) a.tvLicence = null;
  if (!a.switches || typeof a.switches !== 'object' || Array.isArray(a.switches)) a.switches = {};
  for (const k of Object.keys(a.switches)) {
    const r = a.switches[k];
    if (!['broadband', 'mobile'].includes(k) || !r || typeof r !== 'object'
        || !Number.isFinite(Number(r.lastSwitchMonthIndex))) delete a.switches[k];
    else r.count = Math.max(0, Math.round(Number(r.count) || 0));
  }
  if (a.waterMeter !== undefined) a.waterMeter = !!a.waterMeter;
  if (!Number.isFinite(Number(a.lastMoveMonthIndex))) a.lastMoveMonthIndex = 0;
  return a;
}
const adminOf = (S) => (S.householdAdmin && typeof S.householdAdmin === 'object'
  && !Array.isArray(S.householdAdmin)) ? S.householdAdmin : null;

/* The factor on the basket's utilities part from this module alone:
   1 with no record, so old saves and untouched households never move.
   Prepayment energy runs a modelled 3% over the standard price; a
   water meter helps a small household and costs a large one, because
   that is what metering does. Bounded by construction. */
export function householdAdminUtilitiesFactor(S) {
  const a = adminOf(S);
  if (!a || homeless(S)) return 1;
  let f = 1;
  if (a.meter?.kind === 'prepay' && a.meter.country === S.country) f *= 1.03;
  if (a.waterMeter && a.waterMeterCountry === S.country) {
    const adults = 1 + (S.relations?.spouseIds || []).length;
    f *= adults <= 1 ? 0.96 : adults >= 3 ? 1.03 : 1;
  }
  return f;
}
export function smartMeterActive(S) {
  const a = adminOf(S);
  return a?.meter?.kind === 'smart' && a.meter.country === S.country;
}
export function prepayActive(S) {
  const a = adminOf(S);
  return a?.meter?.kind === 'prepay' && a.meter.country === S.country;
}

/* ---- Moving house admin. The housing flows own the home itself;
   this is the removals, storage and paperwork around the move. ---- */
export function homeBedrooms(S) {
  const prop = (S.housing?.properties || []).find(p => p && p.id === S.housing?.currentHomeId);
  if (prop && Number(prop.rooms) > 0) return Math.max(1, Math.min(5, Math.round(Number(prop.rooms) - 1) || 1));
  if (S.housing?.mode === 'parents') return 1;
  return 2;
}
const SIZE_FACTOR = { 1: 0.35, 2: 0.55, 3: 0.8, 4: 1.1, 5: 1.4 };
const DISTANCE = { same: { label: 'across town', factor: 1 },
  city: { label: 'to another city', factor: 1.8 },
  abroad: { label: 'abroad', factor: 4 } };
export function removalsQuote(S, distance = 'same', packing = false, storageMonths = 0) {
  const d = DISTANCE[distance];
  if (!d) return { ok: false, lock: 'Unknown move distance.' };
  const bed = homeBedrooms(S);
  const rentStd = getCountry(S.country).monthlyBasket2026.rentStandard;
  const removalsLocal = Math.round(eraLocalCost(rentStd * SIZE_FACTOR[bed] * d.factor, S.country, S.year));
  const packingLocal = packing ? Math.round(removalsLocal * 0.4) : 0;
  const storageMonthlyLocal = Math.round(eraLocalCost(
    getCountry(S.country).monthlyBasket2026.rentModest * 0.12, S.country, S.year));
  const months = [0, 3, 6].includes(Number(storageMonths)) ? Number(storageMonths) : 0;
  const a = adminOf(S);
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) lock = 'Moving admin is in an adult name. From age 18.';
  else if (homeless(S)) lock = 'No home to move out of.';
  else if (a && monthIndex(S) - Number(a.lastMoveMonthIndex || 0) < 3 && Number(a.lastMoveMonthIndex) > 0)
    lock = 'You registered a move recently. The next move admin is in '
      + `${3 - (monthIndex(S) - Number(a.lastMoveMonthIndex))} months (modelled, so moves cannot be farmed).`;
  return { ok: !lock, distance, packing: !!packing, bedrooms: bed,
    removalsLocal, packingLocal, storageMonths: months, storageMonthlyLocal,
    totalLocal: removalsLocal + packingLocal, lock,
    words: `Removals ${d.label} for a ${bed}-bedroom home: ${formatMoney(removalsLocal, S.country)} (modelled)`
      + `${packing ? `, plus packing ${formatMoney(packingLocal, S.country)}` : ''}`
      + `${months ? `, plus storage ${formatMoney(storageMonthlyLocal, S.country)} a month for ${months} months` : ''}.`
      + ' Registering the move puts your bank, employer, driving licence and passport/ID address records on the checklist to update.' };
}
export function registerMove(S, distance = 'same', packing = false, storageMonths = 0) {
  const q = removalsQuote(S, distance, packing, storageMonths);
  if (!q.ok) return { ok: false, msg: q.lock };
  if ((Number(S.money?.cash) || 0) < q.totalLocal)
    return { ok: false, msg: `Need ${formatMoney(q.totalLocal, S.country)} in cash for the removals${q.packingLocal ? ' and packing' : ''}.` };
  walletMove(S, -q.totalLocal, `Removals${q.packingLocal ? ' and packing' : ''} (${DISTANCE[distance].label})`, 'life');
  const a = ensureHouseholdAdmin(S);
  const now = monthIndex(S);
  a.lastMoveMonthIndex = now;
  a.addressRecords = Object.fromEntries(ADDRESS_RECORDS.map(k =>
    [k, { staleSinceMonthIndex: now, frictionDone: false }]));
  /* The new home has its own meter: a smart or prepayment meter at
     the old address does not follow you (modelled). Arrears do. */
  const hadMeter = a.meter?.kind;
  a.meter = null; a.waterMeter = false; a.waterMeterCountry = null;
  a.storage = q.storageMonths ? { untilMonthIndex: now + q.storageMonths - 1,
    monthlyLocal: q.storageMonthlyLocal, country: S.country } : null;
  recordJournal(S, `You moved ${DISTANCE[distance].label} (modelled removals ${formatMoney(q.totalLocal, S.country)}${q.storageMonths ? `, storage ${formatMoney(q.storageMonthlyLocal, S.country)} a month for ${q.storageMonths} months` : ''}). Your bank, employer, driving licence and passport/ID still hold the old address — update each one, or set up mail redirection, before letters start going astray.${hadMeter ? ` The ${hadMeter === 'smart' ? 'smart' : 'prepayment'} meter stayed at the old home; the new home starts on a standard meter.` : ''}`, 'life');
  return { ok: true, chargedLocal: q.totalLocal,
    msg: `Move registered (modelled): removals${q.packingLocal ? ' and packing' : ''} ${formatMoney(q.totalLocal, S.country)} paid. Now update your bank, employer, driving licence and passport/ID address records, or redirect your mail.` };
}
export function staleAddressRecords(S) {
  const a = adminOf(S);
  if (!a?.addressRecords) return [];
  return ADDRESS_RECORDS.filter(k => a.addressRecords[k]);
}
export function updateAddressRecord(S, kind) {
  if (!ADDRESS_RECORDS.includes(kind)) return { ok: false, msg: 'Unknown address record.' };
  const a = ensureHouseholdAdmin(S);
  if (!a.addressRecords[kind])
    return { ok: false, msg: `Your ${RECORD_LABEL[kind]} already holds this address.` };
  delete a.addressRecords[kind];
  const left = staleAddressRecords(S);
  recordJournal(S, `You updated your address with your ${RECORD_LABEL[kind]}.${left.length ? ` Still holding the old address: ${left.map(k => RECORD_LABEL[k]).join(', ')}.` : ' Every record now holds the new address.'}`, 'life');
  return { ok: true, msg: `${RECORD_LABEL[kind][0].toUpperCase() + RECORD_LABEL[kind].slice(1)} address updated.${left.length ? ` Still to update: ${left.map(k => RECORD_LABEL[k]).join(', ')}.` : ' Every record now holds the new address.'}` };
}
/* Mail redirection: a term and a fee, quote equals charge. While it
   runs, stale records cause no friction — that is what it is for. */
export function mailRedirectQuote(S, months = 6) {
  const term = [3, 6, 12].includes(Number(months)) ? Number(months) : 6;
  const feeLocal = Math.round(eraLocalCost(
    getCountry(S.country).monthlyBasket2026.utilities * 0.12 * term, S.country, S.year));
  const a = adminOf(S);
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) lock = 'Mail redirection is in an adult name. From age 18.';
  else if (a?.mailRedirect && Number(a.mailRedirect.untilMonthIndex) >= monthIndex(S))
    lock = 'Mail redirection is already running.';
  return { ok: !lock, months: term, feeLocal, lock,
    words: `Redirect mail from the old address for ${term} months: ${formatMoney(feeLocal, S.country)} (modelled). While it runs, stale address records cause no missed-letter friction.` };
}
export function startMailRedirect(S, months = 6) {
  const q = mailRedirectQuote(S, months);
  if (!q.ok) return { ok: false, msg: q.lock };
  if ((Number(S.money?.cash) || 0) < q.feeLocal)
    return { ok: false, msg: `Need ${formatMoney(q.feeLocal, S.country)} in cash for mail redirection.` };
  walletMove(S, -q.feeLocal, `Mail redirection, ${q.months} months`, 'life');
  const a = ensureHouseholdAdmin(S);
  a.mailRedirect = { untilMonthIndex: monthIndex(S) + q.months - 1, country: S.country };
  recordJournal(S, `Mail from the old address is redirected for ${q.months} months (modelled fee ${formatMoney(q.feeLocal, S.country)}). Update the records themselves before it ends.`, 'life');
  return { ok: true, chargedLocal: q.feeLocal,
    msg: `Mail redirection started for ${q.months} months: ${formatMoney(q.feeLocal, S.country)} paid (modelled).` };
}
export function mailRedirectActive(S) {
  const a = adminOf(S);
  return !!a?.mailRedirect && Number(a.mailRedirect.untilMonthIndex) >= monthIndex(S);
}
/* Final meter reading at the old home: the utility account settles
   exact — arrears paid in full at the printed figure (utilityBills
   owns the record, so nothing is charged twice), or the account is
   confirmed square. First reading at the new home starts the new
   meter from a real figure instead of an estimate. */
export function finalMeterReadingQuote(S) {
  const arrearsLocal = utilityArrearsLocal(S);
  return { arrearsLocal,
    words: arrearsLocal > 0
      ? `Final meter reading: ${formatMoney(arrearsLocal, S.country)} of utility arrears settles the old account exact. Nothing is charged twice — this is the same arrears record the monthly plan collects.`
      : 'Final meter reading: the old utility account is square, so nothing settles and no credit is owed either way (modelled).' };
}
export function settleFinalMeterReading(S) {
  const q = finalMeterReadingQuote(S);
  if (q.arrearsLocal <= 0) {
    recordJournal(S, 'You gave a final meter reading at the old home and a first reading at the new one. The old utility account was square, so nothing settled.', 'money');
    return { ok: true, paidLocal: 0, msg: 'Final and first meter readings given. The old utility account was square, so nothing settled.' };
  }
  const paid = payUtilityArrears(S);
  if (!paid.ok) return { ok: false, msg: paid.msg };
  recordJournal(S, `You gave a final meter reading at the old home and a first reading at the new one. The old account settled exact at ${formatMoney(paid.paid, S.country)}.`, 'money');
  return { ok: true, paidLocal: paid.paid,
    msg: `Final meter reading settled exact: ${formatMoney(paid.paid, S.country)} of arrears paid, old account square.` };
}

/* ---- Switching broadband/mobile to a cheaper deal. The saving
   decays with each switch and a twelve-month cooldown bounds the
   farm; the existing contract's exit fee is honoured exact; a
   fourteen-day cooling-off (modelled as the switch month) reverts
   the switch and refunds the exit fee. ---- */
const DEAL_FACTORS = [0.85, 0.90, 0.95, 1.0];
export function switchDealQuote(S, kind) {
  if (!['broadband', 'mobile'].includes(kind)) return { ok: false, lock: 'Unknown contract.' };
  const def = SUBSCRIPTIONS[kind];
  const rec = S.leisureMemberships?.[kind];
  const a = adminOf(S);
  const count = a?.switches?.[kind]?.count || 0;
  const factor = DEAL_FACTORS[Math.min(count, DEAL_FACTORS.length - 1)];
  const dealMonthlyUsd = Math.round(def.monthlyUsd * factor * 100) / 100;
  const dealMonthlyLocal = Math.round(eraUsdCost(dealMonthlyUsd, S.country, S.year));
  const currentMonthlyLocal = rec ? contractMonthlyLocal(S, kind) : 0;
  const exitFeeLocal = rec ? contractExitFeeLocal(S, kind) : 0;
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if (!rec) lock = `No ${def.label.toLowerCase()} running to switch. Start one first.`;
  else if (a?.switches?.[kind] && monthIndex(S) - Number(a.switches[kind].lastSwitchMonthIndex) < 12)
    lock = `You switched ${def.label.toLowerCase()} recently. The next switch is in ${12 - (monthIndex(S) - Number(a.switches[kind].lastSwitchMonthIndex))} months (modelled cooldown, so deals cannot be farmed).`;
  else if (factor >= 1 && currentMonthlyLocal <= dealMonthlyLocal)
    lock = 'No cheaper deal is on offer — repeat switching has used up the modelled saving. Renewing or cancelling is the honest move.';
  return { ok: !lock, kind, label: def.label, factor, dealMonthlyUsd, dealMonthlyLocal,
    currentMonthlyLocal, savingMonthlyLocal: currentMonthlyLocal - dealMonthlyLocal,
    exitFeeLocal, termMonths: 12, lock,
    words: `Switch ${def.label.toLowerCase()} to a new deal: about ${formatMoney(dealMonthlyLocal, S.country)} a month (modelled, ${Math.round((1 - factor) * 100)}% under the standard price) on a fresh 12-month contract, ${currentMonthlyLocal - dealMonthlyLocal > 0 ? `saving about ${formatMoney(currentMonthlyLocal - dealMonthlyLocal, S.country)} a month against what you pay now` : 'no saving against what you pay now'}${exitFeeLocal > 0 ? `, and leaving the current contract early costs ${formatMoney(exitFeeLocal, S.country)}` : ', and leaving the current contract costs nothing'}. Fourteen days to change your mind (modelled as this month).` };
}
export function switchHouseholdContract(S, kind) {
  const q = switchDealQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.lock };
  if ((Number(S.money?.cash) || 0) < q.exitFeeLocal)
    return { ok: false, msg: `Need ${formatMoney(q.exitFeeLocal, S.country)} in cash for the exit fee to leave the current contract early.` };
  const rec = S.leisureMemberships[kind];
  const a = ensureHouseholdAdmin(S);
  const prev = { monthlyUsd: rec.monthlyUsd, contract: rec.contract ? { ...rec.contract } : null,
    plan: rec.plan || null };
  if (q.exitFeeLocal > 0) walletMove(S, -q.exitFeeLocal, `Early exit: ${q.label}`, 'lifestyle');
  const now = monthIndex(S);
  rec.monthlyUsd = q.dealMonthlyUsd; rec.plan = 'contract';
  rec.contract = { termMonths: 12, startMonthIndex: now, endsMonthIndex: now + 12,
    frozenUntilMonthIndex: 0, freezeUsed: false };
  const sw = a.switches[kind] || { count: 0 };
  sw.count += 1; sw.lastSwitchMonthIndex = now;
  sw.revert = { monthIndex: now, exitFeeLocal: q.exitFeeLocal, prev };
  a.switches[kind] = sw;
  recordJournal(S, `You switched ${q.label.toLowerCase()} to a new deal (modelled): about ${formatMoney(q.dealMonthlyLocal, S.country)} a month on a fresh 12-month contract${q.savingMonthlyLocal > 0 ? `, saving about ${formatMoney(q.savingMonthlyLocal, S.country)} a month` : ''}.${q.exitFeeLocal > 0 ? ` Leaving the old contract early cost ${formatMoney(q.exitFeeLocal, S.country)}.` : ''} Fourteen days to change your mind.`, 'money');
  return { ok: true, exitFeeLocal: q.exitFeeLocal,
    msg: `${q.label} switched (modelled): about ${formatMoney(q.dealMonthlyLocal, S.country)}/month on a fresh 12-month contract${q.savingMonthlyLocal > 0 ? `, saving about ${formatMoney(q.savingMonthlyLocal, S.country)} a month` : ''}.${q.exitFeeLocal > 0 ? ` Exit fee paid: ${formatMoney(q.exitFeeLocal, S.country)}.` : ''}` };
}
export function revertSwitch(S, kind) {
  const a = ensureHouseholdAdmin(S);
  const sw = a.switches[kind];
  const rec = S.leisureMemberships?.[kind];
  if (!sw?.revert || !rec || sw.revert.monthIndex !== monthIndex(S))
    return { ok: false, msg: 'The cooling-off window for that switch has closed (modelled as the switch month).' };
  rec.monthlyUsd = sw.revert.prev.monthlyUsd;
  if (sw.revert.prev.contract) rec.contract = sw.revert.prev.contract; else delete rec.contract;
  rec.plan = sw.revert.prev.plan;
  if (sw.revert.exitFeeLocal > 0)
    walletMove(S, sw.revert.exitFeeLocal, `Switch cancelled in cooling-off: exit fee refunded`, 'lifestyle');
  const refund = sw.revert.exitFeeLocal;
  sw.count = Math.max(0, sw.count - 1); delete sw.revert;
  /* A cancelled switch never happened: no cooldown stands. */
  sw.lastSwitchMonthIndex = 0;
  recordJournal(S, `You cancelled the ${SUBSCRIPTIONS[kind].label.toLowerCase()} switch inside the cooling-off window. The old contract stands${refund > 0 ? ` and the ${formatMoney(refund, S.country)} exit fee was refunded` : ''}.`, 'money');
  return { ok: true, refundedLocal: refund,
    msg: `Switch cancelled in cooling-off. The old contract stands${refund > 0 ? ` and the ${formatMoney(refund, S.country)} exit fee was refunded` : ''}.` };
}
/* SIM-only and pay-as-you-go: the handset is paid for or never was,
   so the plan alone is cheaper and rolling. Era-gated: no SIM-only
   deal before contract mobiles and the smartphone era, no pay-as-you-go
   before prepaid SIMs reached ordinary households (modelled). */
export function mobilePlanQuote(S, plan) {
  const def = SUBSCRIPTIONS.mobile;
  const from = def.from[S.country] ?? 9999;
  const planFrom = plan === 'sim-only' ? Math.max(2007, from) : from;
  const factor = plan === 'sim-only' ? 0.45 : 0.30;
  const monthlyUsd = Math.round(def.monthlyUsd * factor * 100) / 100;
  const monthlyLocal = Math.round(eraUsdCost(monthlyUsd, S.country, S.year));
  const rec = S.leisureMemberships?.mobile;
  const exitFeeLocal = rec ? contractExitFeeLocal(S, 'mobile') : 0;
  let lock = null;
  if (!['sim-only', 'payg'].includes(plan)) lock = 'Unknown mobile plan.';
  else if (S.gameOver) lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) lock = 'A mobile plan is in an adult name. From age 18.';
  else if (S.year < planFrom)
    lock = plan === 'sim-only'
      ? `No SIM-only deals here in ${S.year}. They reach ordinary households from about ${planFrom} (modelled).`
      : `No pay-as-you-go SIMs here in ${S.year}. They reach ordinary households from about ${planFrom} (modelled).`;
  else if (rec?.plan === plan) lock = plan === 'sim-only' ? 'You are already SIM-only.' : 'You are already pay-as-you-go.';
  return { ok: !lock, plan, monthlyUsd, monthlyLocal, exitFeeLocal, from: planFrom, lock,
    words: plan === 'sim-only'
      ? `SIM-only: about ${formatMoney(monthlyLocal, S.country)} a month (modelled), rolling, no handset in the price${exitFeeLocal > 0 ? `; leaving the handset contract early costs ${formatMoney(exitFeeLocal, S.country)}` : ''}.`
      : `Pay-as-you-go: about ${formatMoney(monthlyLocal, S.country)} a month of top-ups (modelled), no contract${exitFeeLocal > 0 ? `; leaving the handset contract early costs ${formatMoney(exitFeeLocal, S.country)}` : ''}.` };
}
export function setMobilePlan(S, plan) {
  const q = mobilePlanQuote(S, plan);
  if (!q.ok) return { ok: false, msg: q.lock };
  const rec = S.leisureMemberships?.mobile;
  const firstMonth = rec ? 0 : q.monthlyLocal;
  if ((Number(S.money?.cash) || 0) < q.exitFeeLocal + firstMonth)
    return { ok: false, msg: `Need ${formatMoney(q.exitFeeLocal + firstMonth, S.country)} in cash${q.exitFeeLocal ? ' for the exit fee' : ' for the first month'}.` };
  if (q.exitFeeLocal > 0) walletMove(S, -q.exitFeeLocal, 'Early exit: Mobile phone contract', 'lifestyle');
  if (firstMonth > 0) walletMove(S, -firstMonth, plan === 'sim-only' ? 'First month: SIM-only plan' : 'First top-up: pay-as-you-go', 'lifestyle');
  S.leisureMemberships = S.leisureMemberships || {};
  const now = monthIndex(S);
  S.leisureMemberships.mobile = { ...(rec || {}), monthlyUsd: q.monthlyUsd, plan,
    country: S.country, sinceYear: rec?.sinceYear ?? S.year, sinceMonth: rec?.sinceMonth ?? S.month,
    paidThrough: rec?.paidThrough ?? now };
  delete S.leisureMemberships.mobile.contract;
  const label = plan === 'sim-only' ? 'SIM-only plan' : 'Pay-as-you-go SIM';
  recordJournal(S, `You moved to a ${label.toLowerCase()} (modelled): about ${formatMoney(q.monthlyLocal, S.country)} a month, rolling, no handset contract.${q.exitFeeLocal > 0 ? ` Leaving the handset contract early cost ${formatMoney(q.exitFeeLocal, S.country)}.` : ''}`, 'money');
  return { ok: true, exitFeeLocal: q.exitFeeLocal,
    msg: `${label} started (modelled): about ${formatMoney(q.monthlyLocal, S.country)}/month, rolling.${q.exitFeeLocal > 0 ? ` Exit fee paid: ${formatMoney(q.exitFeeLocal, S.country)}.` : ''}` };
}

/* ---- Meters. ---- */
export function smartMeterQuote(S) {
  const from = SMART_METER_FROM[S.country] ?? 9999;
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) lock = 'The energy account is in an adult name. From age 18.';
  else if (homeless(S)) lock = 'No home, so no meter to replace.';
  else if (S.year < from) lock = `Smart meters have not reached ordinary households here in ${S.year}. Rollout from about ${from} (modelled).`;
  else if (smartMeterActive(S)) lock = 'You already have a smart meter.';
  else if (prepayActive(S) && utilityArrearsLocal(S) > 0)
    lock = `Clear the ${formatMoney(utilityArrearsLocal(S), S.country)} utility arrears first — a prepayment meter with debt on it is not swapped free (modelled).`;
  return { ok: !lock, from, feeLocal: 0, lock,
    words: `Smart meter: fitted free (modelled rollout). Bills come from actual readings, so an estimated-bill catch-up month costs about 30% less when one lands.` };
}
export function installSmartMeter(S) {
  const q = smartMeterQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const a = ensureHouseholdAdmin(S);
  a.meter = { kind: 'smart', country: S.country, sinceMonthIndex: monthIndex(S) };
  recordJournal(S, 'A smart meter was fitted free (modelled rollout). Bills now come from actual readings, not estimates.', 'money');
  return { ok: true, msg: 'Smart meter fitted free (modelled). Bills now come from actual readings, so estimated catch-up months cost about 30% less.' };
}
export function prepayQuote(S) {
  const from = PREPAY_FROM[S.country];
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) lock = 'The energy account is in an adult name. From age 18.';
  else if (homeless(S)) lock = 'No home, so no meter to convert.';
  else if (!from) lock = `Prepayment meters are not an ordinary household shape in ${getCountry(S.country).name} (modelled). The standard meter and payment plan stand.`;
  else if (S.year < from) lock = `Prepayment meters have not reached ordinary households here in ${S.year}. From about ${from} (modelled).`;
  else if (prepayActive(S)) lock = 'You are already on a prepayment meter.';
  return { ok: !lock, from: from || null, lock,
    words: 'Prepayment meter (modelled): energy runs about 3% over the standard price, money still owed for utilities is taken back at 25% of an ordinary utilities month, and a missed recovery month self-disconnects the supply until you top up. Convert back free once that money is paid off.' };
}
export function convertToPrepay(S) {
  const q = prepayQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const a = ensureHouseholdAdmin(S);
  a.meter = { kind: 'prepay', country: S.country, sinceMonthIndex: monthIndex(S) };
  const arrears = utilityArrearsLocal(S);
  recordJournal(S, `Your meter was converted to prepayment (modelled). Energy runs about 3% over the standard price${arrears > 0 ? ` and the ${formatMoney(arrears, S.country)} arrears recover at 25% of an ordinary utilities month` : ''}; a missed recovery month self-disconnects the supply.`, 'money');
  return { ok: true, msg: `Prepayment meter fitted (modelled): energy about 3% over standard${arrears > 0 ? `, arrears of ${formatMoney(arrears, S.country)} recovering monthly` : ''}.` };
}
/* One month's debt-recovery share, the figure the panel prints and
   the tick collects — one owner, quote equals charge. */
export function prepayRecoveryLocal(S) {
  const arrears = utilityArrearsLocal(S);
  if (!prepayActive(S) || arrears <= 0) return 0;
  return Math.min(arrears, Math.max(1, Math.round(energyBaseMonthlyLocal(S) * 0.25)));
}
export function topUpPrepay(S) {
  if (!prepayActive(S)) return { ok: false, msg: 'No prepayment meter running.' };
  const due = prepayRecoveryLocal(S);
  if (due <= 0) return { ok: false, msg: 'No arrears on the meter to top up against. Energy itself is in the monthly basket at the prepayment price (modelled).' };
  if ((Number(S.money?.cash) || 0) < due)
    return { ok: false, msg: `Need ${formatMoney(due, S.country)} in cash to top up.` };
  walletMove(S, -due, 'Prepayment meter top-up (arrears recovery)', 'money');
  const acct = S.utilityAccount;
  acct.arrearsLocal = Math.max(0, utilityArrearsLocal(S) - due);
  acct.arrearsCountry = S.country;
  const reconnected = acct.disconnected;
  if (acct.arrearsLocal <= 0) { acct.planMonthsLeft = 0; acct.missedMonths = 0; }
  acct.disconnected = false;
  recordJournal(S, `You topped up the prepayment meter by ${formatMoney(due, S.country)} (modelled): it cleared that much arrears${reconnected ? ' and reconnected the supply' : ''}. ${acct.arrearsLocal > 0 ? `${formatMoney(acct.arrearsLocal, S.country)} of arrears remains.` : 'The arrears are clear; convert back to a standard meter free when you like.'}`, 'money');
  return { ok: true, chargedLocal: due,
    msg: `Topped up ${formatMoney(due, S.country)} (modelled)${reconnected ? ', supply reconnected' : ''}. ${acct.arrearsLocal > 0 ? `${formatMoney(acct.arrearsLocal, S.country)} of arrears remains.` : 'Arrears clear.'}` };
}
export function convertFromPrepay(S) {
  if (!prepayActive(S)) return { ok: false, msg: 'No prepayment meter running.' };
  const arrears = utilityArrearsLocal(S);
  if (arrears > 0)
    return { ok: false, msg: `The supplier keeps the prepayment meter until the ${formatMoney(arrears, S.country)} arrears clear (modelled).` };
  const a = ensureHouseholdAdmin(S);
  a.meter = null;
  if (S.utilityAccount) S.utilityAccount.disconnected = false;
  recordJournal(S, 'Your meter was converted back to a standard credit meter, free, with the arrears clear (modelled).', 'money');
  return { ok: true, msg: 'Converted back to a standard meter, free (modelled). Energy is back at the standard price.' };
}

/* ---- Water and sewerage: named inside the utilities bill. ---- */
export function waterLine(S) {
  const share = WATER_SHARE[S.country] ?? 0.22;
  const base = energyBaseMonthlyLocal(S);
  const waterLocal = Math.round(base * share);
  const a = adminOf(S);
  const metered = !!a?.waterMeter && a.waterMeterCountry === S.country;
  const combined = ['sau', 'uae'].includes(S.country);
  return `Water and sewerage: about ${formatMoney(waterLocal, S.country)} of the ordinary utilities month (modelled ${Math.round(share * 100)}% share${combined ? ', inside the combined utility bill' : ''}), already inside the basket — never charged twice. ${metered ? 'You are on a water meter, so a small household pays less and a large one more (modelled).' : 'You are unmetered, so the charge does not follow how much you use (modelled).'}`;
}
export function waterMeterQuote(S) {
  const from = WATER_METER_FROM[S.country] ?? 9999;
  const a = adminOf(S);
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) lock = 'The water account is in an adult name. From age 18.';
  else if (homeless(S)) lock = 'No home, so no water meter to fit.';
  else if (S.year < from) lock = `Household water meters are not an ordinary option here in ${S.year}. From about ${from} (modelled).`;
  else if (a?.waterMeter && a.waterMeterCountry === S.country) lock = 'You already have a water meter.';
  return { ok: !lock, from, feeLocal: 0, lock,
    words: 'Water meter: fitted free (modelled). A one-adult household pays about 4% less on the utilities month; three or more adults pay about 3% more, because the charge follows use.' };
}
export function installWaterMeter(S) {
  const q = waterMeterQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const a = ensureHouseholdAdmin(S);
  a.waterMeter = true; a.waterMeterCountry = S.country;
  recordJournal(S, 'A water meter was fitted free (modelled). The water and sewerage charge now follows use.', 'money');
  return { ok: true, msg: 'Water meter fitted free (modelled). The charge now follows use.' };
}

/* ---- TV licence, only where real. ---- */
export function tvLicenceQuote(S) {
  const row = TV_LICENCE[S.country];
  const a = adminOf(S);
  const status = a?.tvLicence?.country === S.country ? a.tvLicence.status : null;
  const licensedUntil = status === 'licensed' ? Number(a.tvLicence.untilMonthIndex || 0) : 0;
  let lock = null, annualLocal = 0;
  if (!row) lock = S.country === 'tur'
    ? 'No separate TV licence to buy in Turkey: the TRT share rides inside the electricity bill (modelled).'
    : `There is no household TV licence in ${getCountry(S.country).name} (modelled). Nothing to buy, nothing to evade.`;
  else if (S.year < row.from) lock = `No ${row.label} here yet in ${S.year}. It starts in ${row.from} (modelled).`;
  else if (S.year > row.to) lock = row.to === 2021 && S.country === 'fra'
    ? 'France abolished the TV licence in 2022 (modelled). Nothing to buy.'
    : S.country === 'swe' ? 'Sweden replaced the TV fee with a tax in 2019 (modelled). Nothing to buy.'
    : `The ${row.label} was abolished here in ${row.to + 1} (modelled). Nothing to buy.`;
  else annualLocal = Math.round(eraUsdCost(row.annualUsd2026, S.country, S.year));
  if (!lock && S.gameOver) lock = 'This life is over.';
  if (!lock && (S.player?.age ?? 0) < 18) lock = 'A TV licence is in an adult name. From age 18.';
  if (!lock && homeless(S)) lock = 'No home, so no household licence.';
  if (!lock && status === 'licensed' && licensedUntil >= monthIndex(S))
    lock = 'Your licence is already running.';
  return { ok: !lock, label: row?.label || null, annualLocal, status, lock,
    words: row && annualLocal > 0
      ? `${row.label[0].toUpperCase() + row.label.slice(1)}: ${formatMoney(annualLocal, S.country)} a year (modelled) if the household watches live TV. Declare no live TV and pay nothing, honestly; watch without one and enforcement can fine about a year's licence (modelled, bounded).`
      : (lock || '') };
}
export function buyTvLicence(S) {
  const q = tvLicenceQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  if ((Number(S.money?.cash) || 0) < q.annualLocal)
    return { ok: false, msg: `Need ${formatMoney(q.annualLocal, S.country)} in cash for a year of the ${q.label}.` };
  walletMove(S, -q.annualLocal, `TV licence, one year (${q.label})`, 'life');
  const a = ensureHouseholdAdmin(S);
  a.tvLicence = { status: 'licensed', country: S.country,
    sinceMonthIndex: monthIndex(S), untilMonthIndex: monthIndex(S) + 11 };
  recordJournal(S, `You bought a year of the ${q.label} for ${formatMoney(q.annualLocal, S.country)} (modelled).`, 'life');
  return { ok: true, chargedLocal: q.annualLocal,
    msg: `${q.label[0].toUpperCase() + q.label.slice(1)} bought for a year: ${formatMoney(q.annualLocal, S.country)} paid (modelled).` };
}
export function declareNoLiveTv(S) {
  const q = tvLicenceQuote(S);
  if (!TV_LICENCE[S.country] || q.annualLocal <= 0) return { ok: false, msg: q.lock };
  const a = ensureHouseholdAdmin(S);
  a.tvLicence = { status: 'declared-none', country: S.country, sinceMonthIndex: monthIndex(S) };
  recordJournal(S, `You declared the household watches no live TV, so no ${q.label} is due (modelled). If that changes, buy one.`, 'life');
  return { ok: true, msg: `Declared: no live TV, so no ${q.label} due (modelled).` };
}
export function evadeTvLicence(S) {
  const q = tvLicenceQuote(S);
  if (!TV_LICENCE[S.country] || q.annualLocal <= 0) return { ok: false, msg: q.lock };
  const a = ensureHouseholdAdmin(S);
  a.tvLicence = { status: 'evading', country: S.country, sinceMonthIndex: monthIndex(S) };
  recordJournal(S, `The household watches live TV without a ${q.label}. Enforcement letters go to this address; a fine of about a year's licence can land (modelled, bounded).`, 'life');
  return { ok: true, msg: `Watching without a ${q.label}. Enforcement can fine about ${formatMoney(q.annualLocal, S.country)} (modelled, bounded).` };
}

/* ---- Monthly tick. No record, no-op. Returns cash taken so the
   settlement books it once. Stale-record friction lands once per
   record per move, after a three-month grace, and never while mail
   redirection runs. Storage charges its quoted month. Prepayment
   recovery replaces the arrears plan (utilityBills skips its own
   collection while prepay is active, so arrears are never collected
   twice); a missed recovery self-disconnects. TV evasion is caught
   deterministically after six months with a bounded fine. ---- */
const FRICTION = {
  bank: (S) => ({ feeLocal: Math.round(energyBaseMonthlyLocal(S) * 0.1),
    text: 'Bank letters kept going to the old address and one was returned. The bank charged a returned-mail fee and froze paper statements until you update the address (modelled).' }),
  employer: () => ({ feeLocal: 0, stress: 2,
    text: 'Your employer still holds the old address: payslips and tax letters went there, and payroll needed a chase to put right (modelled).' }),
  licence: (S) => ({ feeLocal: Math.round(energyBaseMonthlyLocal(S) * 0.2),
    text: 'Your driving licence still shows the old address. Updating it late drew a bounded fine (modelled); the record itself still needs updating.' }),
  passport: () => ({ feeLocal: 0, stress: 2,
    text: 'Your passport/ID record still holds the old address, so official letters missed you and a renewal would be delayed (modelled).' }),
};
export function tickHouseholdAdminMonthly(S, canPay) {
  const a = adminOf(S);
  if (!a) return 0;
  ensureHouseholdAdmin(S);
  let taken = 0;
  /* The settlement's canPay reads a balance this tick has not yet
     been booked against, so each later check nets off what this
     tick already took — the month cannot overcommit. */
  const canPayNet = (amt) => canPay(amt + taken);
  const now = monthIndex(S);
  /* Storage: the quoted month, until the term ends. */
  if (a.storage && a.storage.country === S.country && now <= Number(a.storage.untilMonthIndex)) {
    const due = Math.round(a.storage.monthlyLocal);
    if (canPayNet(due)) { taken += due; }
    else {
      a.storage = null;
      recordJournal(S, 'The storage month could not be paid, so the storage contract ended and the unit had to be emptied (modelled).', 'money');
    }
    if (a.storage && now === Number(a.storage.untilMonthIndex)) {
      a.storage = null;
      recordJournal(S, 'Your storage term ended. The unit is emptied and no further storage month is charged (modelled).', 'money');
    }
  } else if (a.storage && now > Number(a.storage.untilMonthIndex)) a.storage = null;
  /* Mail redirection expiry restarts the stale-record grace. */
  if (a.mailRedirect && now > Number(a.mailRedirect.untilMonthIndex)) {
    a.mailRedirect = null;
    for (const k of staleAddressRecords(S)) a.addressRecords[k].staleSinceMonthIndex = now;
    if (staleAddressRecords(S).length)
      recordJournal(S, `Mail redirection ended and ${staleAddressRecords(S).map(k => RECORD_LABEL[k]).join(', ')} still hold the old address. Update them before letters go astray (modelled).`, 'life');
  }
  /* Stale-record friction, once per record, after three months. */
  if (!mailRedirectActive(S)) {
    for (const k of staleAddressRecords(S)) {
      const r = a.addressRecords[k];
      if (r.frictionDone || now - r.staleSinceMonthIndex < 3) continue;
      r.frictionDone = true;
      const f = FRICTION[k](S);
      let paidText = '';
      if (f.feeLocal > 0 && canPayNet(f.feeLocal)) { taken += f.feeLocal; paidText = ` It cost ${formatMoney(f.feeLocal, S.country)}.`; }
      else if (f.feeLocal > 0) paidText = ` The ${formatMoney(f.feeLocal, S.country)} fee could not be paid this month, so it was waived rather than added to a debt (modelled).`;
      if (f.stress && S.player?.vitals) S.player.vitals.stress = Math.min(100, (S.player.vitals.stress || 0) + f.stress);
      recordJournal(S, f.text + paidText, 'life');
    }
  }
  /* Prepayment debt recovery; a missed month self-disconnects. */
  if (prepayActive(S)) {
    const due = prepayRecoveryLocal(S);
    const acct = S.utilityAccount;
    if (due > 0 && acct) {
      if (canPayNet(due)) {
        taken += due;
        acct.arrearsLocal = Math.max(0, utilityArrearsLocal(S) - due);
        acct.arrearsCountry = S.country;
        if (acct.arrearsLocal <= 0) {
          acct.planMonthsLeft = 0; acct.missedMonths = 0; acct.disconnected = false;
          recordJournal(S, 'The last prepayment recovery cleared the utility arrears. Convert back to a standard meter free when you like (modelled).', 'money');
        }
      } else if (!acct.disconnected) {
        acct.disconnected = true;
        if (S.player?.vitals) S.player.vitals.stress = Math.min(100, (S.player.vitals.stress || 0) + 4);
        recordJournal(S, `The prepayment meter ran out and the supply self-disconnected: this month's ${formatMoney(due, S.country)} arrears recovery could not be paid (modelled). Top up to reconnect.`, 'money');
      }
    }
  }
  /* TV licence: expiry is named once; evasion is caught after six
     months with a fine bounded at a year's licence. */
  const tv = a.tvLicence;
  if (tv && tv.country === S.country) {
    if (tv.status === 'licensed' && now > Number(tv.untilMonthIndex || 0)) {
      a.tvLicence = null;
      recordJournal(S, 'Your TV licence year ended. Buy another year, or declare no live TV (modelled).', 'life');
    } else if (tv.status === 'evading' && now - Number(tv.sinceMonthIndex) >= 6) {
      const q = tvLicenceQuote(S);
      const fine = q.annualLocal;
      a.tvLicence = null;
      let paidText = '';
      if (fine > 0 && canPayNet(fine)) { taken += fine; paidText = ` The fine was ${formatMoney(fine, S.country)}.`; }
      else if (fine > 0) paidText = ` The ${formatMoney(fine, S.country)} fine could not be paid this month, so it was waived rather than added to a debt (modelled).`;
      if (S.player?.vitals) S.player.vitals.stress = Math.min(100, (S.player.vitals.stress || 0) + 3);
      recordJournal(S, `TV licence enforcement caught up with the household after six months without one (modelled, bounded).${paidText} Buy a licence or declare no live TV.`, 'life');
    }
  }
  return taken;
}

/* Panel rows for the Finance statement: text plus buttons, each
   figure the same one its action charges. */
export function householdAdminPanel(S) {
  const rows = [];
  if ((S.player?.age ?? 0) < 18 || homeless(S)) return rows;
  const a = adminOf(S);
  const stale = staleAddressRecords(S);
  if (stale.length) {
    rows.push({ text: `Change of address: ${stale.map(k => RECORD_LABEL[k]).join(', ')} still hold the old address.${mailRedirectActive(S) ? ' Mail redirection is covering the gap for now.' : ' Update each one within three months or letters go astray (modelled).'}`,
      buttons: stale.map(k => ({ action: 'ha-update-record', kind: k, label: `Update ${RECORD_LABEL[k]}` })) });
  }
  const move = removalsQuote(S, 'same', false, 0);
  rows.push({ text: move.words, buttons: [
    { action: 'ha-move', kind: 'same', label: `Register move across town · ${formatMoney(move.totalLocal, S.country)}`, disabled: !move.ok, title: move.lock || '' },
    { action: 'ha-move', kind: 'city', label: `Register move to another city · ${formatMoney(removalsQuote(S, 'city').totalLocal, S.country)}`, disabled: !move.ok, title: move.lock || '' },
    { action: 'ha-move-pack', kind: 'same', label: `Move across town with packing · ${formatMoney(removalsQuote(S, 'same', true).totalLocal, S.country)}`, disabled: !move.ok, title: move.lock || '' },
    { action: 'ha-move-store', kind: 'same', label: `Move across town + 3 months storage · ${formatMoney(move.totalLocal, S.country)} + ${formatMoney(move.storageMonthlyLocal, S.country)}/mo`, disabled: !move.ok, title: move.lock || '' },
  ] });
  const redirect = mailRedirectQuote(S, 6);
  const final = finalMeterReadingQuote(S);
  rows.push({ text: `${redirect.words} ${final.words}`, buttons: [
    { action: 'ha-redirect', kind: '6', label: `Redirect mail 6 months · ${formatMoney(redirect.feeLocal, S.country)}`, disabled: !redirect.ok, title: redirect.lock || '' },
    { action: 'ha-final-meter', kind: '', label: final.arrearsLocal > 0 ? `Final meter reading · settle ${formatMoney(final.arrearsLocal, S.country)}` : 'Final and first meter readings · free' },
  ] });
  for (const kind of ['broadband', 'mobile']) {
    if (!S.leisureMemberships?.[kind]) continue;
    const q = switchDealQuote(S, kind);
    const sw = a?.switches?.[kind];
    const buttons = [{ action: 'ha-switch', kind,
      label: q.ok ? `Switch ${q.label.toLowerCase()} · about ${formatMoney(q.dealMonthlyLocal, S.country)}/mo${q.exitFeeLocal > 0 ? `, exit fee ${formatMoney(q.exitFeeLocal, S.country)}` : ''}` : `Switch ${q.label.toLowerCase()}`,
      disabled: !q.ok, title: q.lock || '' }];
    if (sw?.revert && sw.revert.monthIndex === monthIndex(S))
      buttons.push({ action: 'ha-revert-switch', kind, label: 'Cancel switch (cooling-off)' });
    rows.push({ text: q.words, buttons });
  }
  const sim = mobilePlanQuote(S, 'sim-only');
  const payg = mobilePlanQuote(S, 'payg');
  rows.push({ text: `${sim.words} ${payg.words}`, buttons: [
    { action: 'ha-mobile-plan', kind: 'sim-only', label: `SIM-only · about ${formatMoney(sim.monthlyLocal, S.country)}/mo`, disabled: !sim.ok, title: sim.lock || '' },
    { action: 'ha-mobile-plan', kind: 'payg', label: `Pay-as-you-go · about ${formatMoney(payg.monthlyLocal, S.country)}/mo`, disabled: !payg.ok, title: payg.lock || '' },
  ] });
  const smart = smartMeterQuote(S);
  const prepay = prepayQuote(S);
  const meterButtons = [
    { action: 'ha-smart-meter', kind: '', label: smartMeterActive(S) ? 'Smart meter fitted' : 'Fit smart meter · free', disabled: !smart.ok, title: smart.lock || '' },
    { action: 'ha-prepay', kind: '', label: prepayActive(S) ? 'Prepayment meter fitted' : 'Convert to prepayment meter', disabled: !prepay.ok, title: prepay.lock || '' },
  ];
  if (prepayActive(S)) {
    const due = prepayRecoveryLocal(S);
    meterButtons.push({ action: 'ha-topup', kind: '', label: due > 0 ? `Top up · ${formatMoney(due, S.country)}` : 'Top up', disabled: due <= 0, title: due <= 0 ? 'No arrears on the meter.' : '' });
    meterButtons.push({ action: 'ha-prepay-exit', kind: '', label: 'Convert back to standard meter · free' });
  }
  rows.push({ text: `${smartMeterActive(S) ? 'Smart meter fitted (modelled): bills from actual readings, estimated catch-up months about 30% less.' : smart.words} ${prepayActive(S) ? `Prepayment meter (modelled): energy about 3% over standard, arrears recovering at ${formatMoney(prepayRecoveryLocal(S), S.country)} a month; a missed month self-disconnects.` : prepay.words}`,
    buttons: meterButtons });
  const water = waterMeterQuote(S);
  rows.push({ text: `${waterLine(S)} ${water.words}`, buttons: [
    { action: 'ha-water-meter', kind: '', label: 'Fit water meter · free', disabled: !water.ok, title: water.lock || '' },
  ] });
  const tv = tvLicenceQuote(S);
  rows.push({ text: tv.words, buttons: tv.annualLocal > 0 ? [
    { action: 'ha-tv-buy', kind: '', label: `Buy a year · ${formatMoney(tv.annualLocal, S.country)}`, disabled: !tv.ok, title: tv.lock || '' },
    { action: 'ha-tv-declare', kind: '', label: 'Declare no live TV' },
    { action: 'ha-tv-evade', kind: '', label: 'Watch without a licence' },
  ] : [] });
  return rows;
}
