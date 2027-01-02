/* Weak27-C — housing distress: ONE owner.
 *
 * Audit (2026-12-23, base weak26 88719ebd): mortgage arrears had no
 * cure and no forbearance — one paid month wiped the missed count,
 * three misses auctioned the home instantly at a flat unlabelled
 * 70% in every country and era, and the foreclosed owner was placed
 * in a standard-rent leased apartment however broke he was. Rent
 * arrears ended the lease at three months with the country's court
 * named only in the warning; there was no arrears plan, no social
 * housing queue, and homelessness was a mode other systems read but
 * almost nothing set — no shelter route existed. A negative-equity
 * sale simply refused ("payoff exceeds offer") with no shortfall
 * route, unlike the migration sale. Shared ownership / staircasing
 * existed in zero files. Every figure here is MODELLED and labelled
 * so on screen; each action charges exactly its quote function. */
import { ensureExtendedState, recordJournal, walletMove, nextId } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, eraLocalHouseCost, convertCurrency } from '../data/economy.js';
import { evictionLawFor } from '../data/propertyLandlordData.js';
import { housingDistressProfile } from '../data/housingDistressData.js';
import { getHousingFor } from '../data/institutions.js';
import { shapeForKind } from '../data/propertyShape.js';
import { closePlayerLease } from './playerTenancy.js';
import { adjustCreditScore } from './creditScoreScale.js';
import { finalizePropertyPurchase, closingCostsQuote } from './economyEngine.js';
import { homeSaleQuote } from './propertyLandlord.js';

export { housingDistressProfile };
const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const num = v => Math.max(0, Number(v) || 0);
export function ensureHousingDistress(S) {
  ensureExtendedState(S);
  /* Weak36-E: a string distress record threw when the social
     wait was written onto it; it loads as no distress record. */
  if (!S.housingDistress || typeof S.housingDistress !== 'object'
      || Array.isArray(S.housingDistress)) S.housingDistress = {};
  const d = S.housingDistress;
  d.socialWait ??= null; d.shelterUntil ??= 0; d.shelterMonthlyLocal ??= 0;
  d.lastForbearanceAbs ??= 0; d.rentPlans ??= 0;
  return d;
}
const modestRent = S => eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest, S.country, S.year);
const incomeLocal = S => Math.round(num(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal));
export const isHomeless = S => ['homeless', 'street', 'none'].includes(String(S.housing?.mode || ''));

/* ---------- mortgage arrears: cure and forbearance ---------- */
export function mortgageArrearsQuote(S, propId) {
  ensureHousingDistress(S);
  const prop = (S.housing.properties || []).find(p => p.id === propId) || null;
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const missed = Math.max(0, Math.round(Number(prop.missedMonths) || 0));
  const instalmentLocal = Math.round(convertCurrency(num(prop.nativeMonthlyInstallment), prop.country || S.country, S.country, S.year));
  const arrearsLocal = missed * instalmentLocal;
  const profile = housingDistressProfile(prop.country || S.country, S.year);
  /* At two misses the lender has filed: a modelled court cost joins
     the cure figure, quoted before it is charged. */
  const courtLocal = missed >= 2 ? Math.round(instalmentLocal * 0.5) : 0;
  return { ok: missed > 0, prop, missed, instalmentLocal, arrearsLocal, courtLocal,
    totalLocal: arrearsLocal + courtLocal, foreclosureMonths: profile.foreclosureMonths,
    auctionPct: profile.auctionPct, basis: 'modelled',
    words: missed ? `${missed} missed instalment${missed === 1 ? '' : 's'} on ${prop.name}: ${formatMoney(arrearsLocal, S.country)} of arrears${courtLocal ? ` plus ${formatMoney(courtLocal, S.country)} modelled court costs` : ''}, ${formatMoney(arrearsLocal + courtLocal, S.country)} in all (modelled). Paying it stops the foreclosure; the modelled court process here runs about ${profile.foreclosureMonths} months and an auction recovers about ${Math.round(profile.auctionPct * 100)}% of value (modelled).` : `No instalment is missed on ${prop.name}.` };
}
export function cureMortgageArrears(S, propId) {
  const q = mortgageArrearsQuote(S, propId);
  if (!q.ok) return { ok: false, msg: q.words || q.msg };
  if (S.money.cash < q.totalLocal) return { ok: false, msg: `Curing the arrears on ${q.prop.name} costs ${formatMoney(q.totalLocal, S.country)} (modelled). You have ${formatMoney(Math.round(S.money.cash), S.country)}. Nothing was paid.` };
  walletMove(S, -q.totalLocal, `Mortgage arrears cured: ${q.prop.name}`, 'housing');
  const nativePaid = Math.min(num(q.prop.nativeInstallmentRemaining), q.missed * num(q.prop.nativeMonthlyInstallment));
  q.prop.nativeInstallmentRemaining = Math.max(0, num(q.prop.nativeInstallmentRemaining) - nativePaid);
  q.prop.installmentRemaining = Math.round(convertCurrency(q.prop.nativeInstallmentRemaining, q.prop.country || S.country, S.country, S.year));
  q.prop.monthsLeft = Math.max(q.prop.nativeInstallmentRemaining > 0 ? 1 : 0, (Number(q.prop.monthsLeft) || 0) - q.missed);
  q.prop.missedMonths = 0;
  adjustCreditScore(S, 6);
  const msg = `You cured the arrears on ${q.prop.name}: ${formatMoney(q.arrearsLocal, S.country)} of missed instalments${q.courtLocal ? ` and ${formatMoney(q.courtLocal, S.country)} modelled court costs` : ''}, ${formatMoney(q.totalLocal, S.country)} in all. The foreclosure stops and the missed count is clear.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.totalLocal };
}
export function mortgageForbearanceQuote(S, propId) {
  const d = ensureHousingDistress(S);
  const prop = (S.housing.properties || []).find(p => p.id === propId) || null;
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const missed = Math.max(0, Math.round(Number(prop.missedMonths) || 0));
  const profile = housingDistressProfile(prop.country || S.country, S.year);
  const holidayMonths = Math.max(2, Math.min(6, Math.round(profile.foreclosureMonths / 2)));
  const feeLocal = Math.max(1, Math.round(num(prop.installmentRemaining) * 0.01));
  const cooled = absMonth(S) - (Number(d.lastForbearanceAbs) || 0) >= 24 || !d.lastForbearanceAbs;
  return { ok: missed >= 1 && cooled, prop, missed, holidayMonths, feeLocal, basis: 'modelled',
    words: missed < 1 ? `The lender grants forbearance only once a payment is missed; ${prop.name} is up to date.`
      : !cooled ? 'The lender granted forbearance within the last two years and will not grant another yet (modelled).'
      : `Forbearance on ${prop.name}: ${holidayMonths} months with no instalment due, the term runs that much longer, for a ${formatMoney(feeLocal, S.country)} modelled fee added to what you owe. The ${missed} missed instalment${missed === 1 ? '' : 's'} stay missed until cured.` };
}
export function agreeMortgageForbearance(S, propId) {
  const q = mortgageForbearanceQuote(S, propId);
  if (!q.ok) return { ok: false, msg: q.words || q.msg };
  const d = ensureHousingDistress(S);
  const feeNative = Math.round(convertCurrency(q.feeLocal, S.country, q.prop.country || S.country, S.year));
  q.prop.nativeInstallmentRemaining = num(q.prop.nativeInstallmentRemaining) + feeNative;
  q.prop.installmentRemaining = Math.round(convertCurrency(q.prop.nativeInstallmentRemaining, q.prop.country || S.country, S.country, S.year));
  q.prop.paymentHolidayUntil = absMonth(S) + q.holidayMonths - 1;
  d.lastForbearanceAbs = absMonth(S);
  const msg = `The lender agreed forbearance on ${q.prop.name}: no instalment due for ${q.holidayMonths} months (modelled), the term runs longer, and the ${formatMoney(q.feeLocal, S.country)} modelled fee was added to what you owe. Nothing left your cash today.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0, feeLocal: q.feeLocal };
}

/* ---------- rent arrears: court stage and a payment plan ---------- */
export function rentCourtQuote(S) {
  ensureHousingDistress(S);
  const lease = S.housing?.playerLease;
  const arrearsLocal = lease?.status === 'active' ? Math.round(num(lease.rentArrears)) : 0;
  const missed = Math.max(0, Math.round(Number(S.money.missedRentMonths) || 0));
  const law = evictionLawFor(S.country, S.year);
  const courtCostLocal = Math.round(num(S.housing?.monthlyRent) * law.costRentMonths);
  const planMonths = Math.max(6, Math.min(12, law.courtMonths + 3));
  return { ok: arrearsLocal > 0, arrearsLocal, missed, court: law.court, courtMonths: law.courtMonths,
    noticeMonths: law.noticeMonths, courtCostLocal, planMonths, basis: 'modelled',
    words: arrearsLocal > 0
      ? `${formatMoney(arrearsLocal, S.country)} of rent is unpaid (${missed} missed month${missed === 1 ? '' : 's'}). Your landlord can take it to ${law.court}: modelled ${law.noticeMonths} month${law.noticeMonths === 1 ? '' : 's'} notice, about ${law.courtMonths} months in court, about ${formatMoney(courtCostLocal, S.country)} of modelled court costs. A payment plan spreads the arrears over ${planMonths} months at 0% (modelled) and the landlord withdraws the case while you keep to it.`
      : 'No rent is unpaid on your lease.' };
}
export function agreeRentArrearsPlan(S) {
  const q = rentCourtQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  const lease = S.housing.playerLease;
  const d = ensureHousingDistress(S);
  S.money.loans.push({ id: nextId(S, 'rentplan'), label: 'Rent arrears payment plan', balance: q.arrearsLocal,
    monthlyPayment: Math.max(1, Math.ceil(q.arrearsLocal / q.planMonths)), annualRate: 0,
    remainingMonths: q.planMonths, country: S.country, missedMonths: 0 });
  lease.rentArrears = 0; S.money.missedRentMonths = 0; d.rentPlans += 1;
  const msg = `You agreed a rent arrears plan: the ${formatMoney(q.arrearsLocal, S.country)} unpaid rent is now a 0% plan over ${q.planMonths} months (modelled), ${formatMoney(Math.max(1, Math.ceil(q.arrearsLocal / q.planMonths)), S.country)} a month. The landlord withdraws the court case while you keep to it; the debt did not vanish.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0, balanceLocal: q.arrearsLocal };
}

/* ---------- negative equity: the shortfall is a loan, named first ---------- */
export function negativeEquityQuote(S, prop) {
  if (!prop) return { ok: false, msg: 'That home is not yours.' };
  const q = homeSaleQuote(S, prop);
  const shortfallLocal = Math.max(0, -q.netProceeds);
  const profile = housingDistressProfile(prop.country || S.country, S.year);
  const months = 24, annualRate = 0.12;
  return { ...q, ok: shortfallLocal > 0, shortfallLocal, months, annualRate,
    monthlyLocal: shortfallLocal ? Math.max(1, Math.ceil(shortfallLocal / months)) : 0,
    auctionPct: profile.auctionPct, basis: 'modelled',
    words: shortfallLocal > 0
      ? `${prop.name} is in negative equity: selling nets ${formatMoney(q.netProceeds, S.country)} after the modelled 2.5% fee and ${formatMoney(q.debtPayoff, S.country)} of debt repaid. The ${formatMoney(shortfallLocal, S.country)} shortfall does not vanish with the deed; it becomes a modelled loan at ${Math.round(annualRate * 100)}%/yr over ${months} months, about ${formatMoney(Math.max(1, Math.ceil(shortfallLocal / months)), S.country)} a month.`
      : `${prop.name} is not in negative equity: selling nets about ${formatMoney(q.netProceeds, S.country)}.` };
}

/* ---------- social housing waitlist ---------- */
export function socialHousingQuote(S) {
  const d = ensureHousingDistress(S);
  const profile = housingDistressProfile(S.country, S.year);
  const rentLocal = Math.max(1, Math.round(modestRent(S) * profile.socialRentPct));
  const priority = isHomeless(S) || (Number(S.housing?.evictionCount) || 0) > 0 || rentCourtQuote(S).arrearsLocal > 0;
  const children = (S.relations?.childIds || []).some(id => S.people?.[id]?.alive && (Number(S.people[id].age) || 99) < 18);
  let waitMonths = profile.socialWaitMonths;
  if (priority) waitMonths = Math.round(waitMonths * 0.5);
  if (children) waitMonths = Math.round(waitMonths * 0.75);
  waitMonths = Math.max(3, waitMonths);
  const incomeCapLocal = Math.round(modestRent(S) * 4);
  const eligible = (Number(S.player?.age) || 0) >= 18 && profile.socialAvailable
    && (incomeLocal(S) <= incomeCapLocal || priority);
  const wait = d.socialWait && d.socialWait.country === S.country ? d.socialWait : null;
  const ready = !!wait && absMonth(S) >= wait.readyAbs;
  return { ok: eligible, profile, name: profile.socialName, rentLocal, depositLocal: rentLocal,
    totalLocal: rentLocal * 2, waitMonths, priority, incomeCapLocal, wait, ready, basis: 'modelled',
    words: !profile.socialAvailable ? `There is no ${profile.socialName} route here in ${S.year} (modelled).`
      : !eligible ? `${profile.socialName} is for lower incomes here: modelled cap about ${formatMoney(incomeCapLocal, S.country)} a month, and your income is above it (modelled).`
      : ready ? `Your ${profile.socialName} offer is ready: ${formatMoney(rentLocal, S.country)} a month rent (modelled), ${formatMoney(rentLocal * 2, S.country)} to move in (one month deposit, refundable, plus the first month).`
      : wait ? `You are on the ${profile.socialName} list; the modelled wait runs to about month ${wait.readyAbs - absMonth(S)} from now. Rent when offered: about ${formatMoney(rentLocal, S.country)} a month (modelled).`
      : `Join the ${profile.socialName} list: modelled wait about ${waitMonths} months${priority ? ' (priority: homeless, evicted or in arrears)' : ''}${children ? ', shorter with children at home' : ''}. Rent when offered about ${formatMoney(rentLocal, S.country)} a month (modelled). Joining costs nothing.` };
}
export function applySocialHousing(S) {
  const q = socialHousingQuote(S);
  if (q.wait) return { ok: false, msg: q.words };
  if (!q.ok) return { ok: false, msg: q.words };
  const d = ensureHousingDistress(S);
  d.socialWait = { country: S.country, appliedAbs: absMonth(S), readyAbs: absMonth(S) + q.waitMonths, name: q.name };
  const msg = `You joined the ${q.name} list. The modelled wait is about ${q.waitMonths} months; rent when offered is about ${formatMoney(q.rentLocal, S.country)} a month (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0 };
}
export function acceptSocialHousing(S) {
  const q = socialHousingQuote(S);
  if (!q.ready) return { ok: false, msg: q.words };
  if (S.money.cash < q.totalLocal) return { ok: false, msg: `Moving into ${q.name} costs ${formatMoney(q.totalLocal, S.country)} (modelled deposit plus first month). You have ${formatMoney(Math.round(S.money.cash), S.country)}. The offer stays open.` };
  const d = ensureHousingDistress(S);
  closePlayerLease(S);
  walletMove(S, -q.totalLocal, `Social housing move-in: ${q.name}`, 'housing');
  const homeName = `${q.name[0].toUpperCase()}${q.name.slice(1)} flat`;
  S.housing.playerLease = { id: nextId(S, 'lease'), homeId: 'social_' + absMonth(S), name: homeName,
    country: S.country, deposit: q.depositLocal, status: 'active', startedAt: absMonth(S), landlord: q.name, social: true };
  S.housing.mode = 'rent'; S.housing.currentHomeId = S.housing.playerLease.homeId;
  S.housing.currentHomeName = homeName; S.housing.monthlyRent = q.rentLocal;
  S.housing.rentIndexedYear = S.year; S.housing.rentCountry = S.country;
  d.socialWait = null; d.shelterUntil = 0;
  const msg = `You moved into ${homeName} at ${formatMoney(q.rentLocal, S.country)} a month (modelled), paying ${formatMoney(q.totalLocal, S.country)} to move in (deposit plus first month).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.totalLocal };
}

/* ---------- shelter / homelessness ---------- */
export function shelterQuote(S) {
  ensureHousingDistress(S);
  const profile = housingDistressProfile(S.country, S.year);
  const monthlyLocal = Math.max(0, Math.round(modestRent(S) * profile.shelterPct));
  return { ok: isHomeless(S) || rentCourtQuote(S).arrearsLocal > 0, profile, name: profile.shelterName,
    monthlyLocal, basis: 'modelled',
    words: `${profile.shelterName} here charges about ${formatMoney(monthlyLocal, S.country)} a month (modelled) for a bed, washing and a locker. It is not a lease: no deposit, no address of your own, and the bed is renewed month by month while you can pay.` };
}
export function enterShelter(S) {
  const q = shelterQuote(S);
  if (!q.ok) return { ok: false, msg: 'The shelter takes people with no home or rent arrears they cannot clear; you have a home to go to.' };
  if (S.money.cash < q.monthlyLocal) return { ok: false, msg: `${q.name} charges ${formatMoney(q.monthlyLocal, S.country)} for the month (modelled). You have ${formatMoney(Math.round(S.money.cash), S.country)}.` };
  const d = ensureHousingDistress(S);
  closePlayerLease(S);
  if (q.monthlyLocal > 0) walletMove(S, -q.monthlyLocal, `Shelter bed: ${q.name}`, 'housing');
  S.housing.mode = 'homeless'; S.housing.currentHomeId = null; S.housing.currentHomeUnitId = null;
  S.housing.currentHomeName = `${q.name[0].toUpperCase()}${q.name.slice(1)}`;
  S.housing.monthlyRent = 0;
  d.shelterUntil = absMonth(S) + 1; d.shelterMonthlyLocal = q.monthlyLocal; d.shelterName = q.name;
  const msg = `You took a bed in ${q.name} for ${formatMoney(q.monthlyLocal, S.country)} this month (modelled). It renews month by month while you can pay; a social housing application still runs from here.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.monthlyLocal };
}

/* ---------- shared ownership and staircasing ---------- */
export function sharedOwnershipQuote(S, catalogId, sharePct = 25) {
  ensureHousingDistress(S);
  const profile = housingDistressProfile(S.country, S.year);
  const item = getHousingFor(S.country, S.year).find(h => h.id === catalogId) || null;
  if (!item) return { ok: false, msg: 'That home is not on the list here.' };
  const share = Math.max(10, Math.min(75, Math.round(Number(sharePct) || 25)));
  const fullNative = Math.round(eraLocalHouseCost(item.price2026, S.country, S.year));
  const shareNative = Math.round(fullNative * share / 100);
  const closingNative = closingCostsQuote(S, fullNative, S.country).native; /* finalize charges closing on the full deed value; quote that figure */
  const assocRentLocal = Math.round(fullNative * (1 - share / 100) * profile.sharedRentPct / 12);
  return { ok: profile.sharedAvailable, item, sharePct: share, fullNative, shareNative, closingNative,
    totalLocal: shareNative + closingNative, assocRentLocal, profile, basis: 'modelled',
    words: !profile.sharedAvailable
      ? `Shared ownership does not exist here in ${S.year} (modelled${profile.sharedFrom ? `; it starts around ${profile.sharedFrom}` : ''}).`
      : `Buy ${share}% of ${item.name} for ${formatMoney(shareNative, S.country)} plus ${formatMoney(closingNative, S.country)} modelled closing costs, and rent the other ${100 - share}% from the housing association at about ${formatMoney(assocRentLocal, S.country)} a month (modelled ${(profile.sharedRentPct * 100).toFixed(2)}%/yr of the unowned share). You can staircase up in 10% steps; at 100% the rent stops.` };
}
export function buySharedOwnership(S, catalogId, sharePct = 25) {
  const q = sharedOwnershipQuote(S, catalogId, sharePct);
  if (!q.ok) return { ok: false, msg: q.words || q.msg };
  const res = finalizePropertyPurchase(S, {
    catalogId: q.item.id, name: q.item.name, country: S.country, city: q.item.city,
    district: q.item.district, tier: q.item.tier, rooms: q.item.rooms,
    shape: shapeForKind(q.item.kind), areaM2: q.item.areaM2,
    nativeValue: q.fullNative, nativeMonthlyRent: 0,
    downInPlayerLocal: q.shareNative, happinessBoost: 4
  }, null, { moveIn: true });
  if (!res.ok) return res;
  res.prop.sharedOwnership = { sharePct: q.sharePct, assocRentMonthlyLocal: q.assocRentLocal,
    rentPct: q.profile.sharedRentPct, sinceAbs: absMonth(S) };
  const msg = `You bought ${q.sharePct}% of ${q.item.name} under shared ownership for ${formatMoney(q.shareNative, S.country)} plus closing costs, and rent the rest at about ${formatMoney(q.assocRentLocal, S.country)} a month (modelled). Staircase up in 10% steps when you can.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, prop: res.prop, chargedLocal: q.totalLocal };
}
export function staircaseQuote(S, propId, tranchePct = 10) {
  ensureHousingDistress(S);
  const prop = (S.housing.properties || []).find(p => p.id === propId) || null;
  if (!prop?.sharedOwnership) return { ok: false, msg: 'That home is not shared ownership.' };
  const share = Math.max(0, Math.min(100, Number(prop.sharedOwnership.sharePct) || 0));
  const tranche = Math.max(1, Math.min(100 - share, Math.round(Number(tranchePct) || 10)));
  const valueLocal = Math.max(0, Math.round(Number(prop.valueInPlayerMoney) || 0));
  const priceLocal = Math.round(valueLocal * tranche / 100);
  const closingLocal = Math.round(priceLocal * 0.01);
  const newShare = share + tranche;
  const assocRentLocal = Math.round(valueLocal * (1 - newShare / 100) * (Number(prop.sharedOwnership.rentPct) || 0) / 12);
  return { ok: share < 100, prop, sharePct: share, tranchePct: tranche, newSharePct: newShare,
    priceLocal, closingLocal, totalLocal: priceLocal + closingLocal, assocRentLocal, basis: 'modelled',
    words: share >= 100 ? `You already own 100% of ${prop.name}; there is nothing to staircase.`
      : `Staircase ${prop.name} from ${share}% to ${newShare}%: ${formatMoney(priceLocal, S.country)} for the share at today's value plus ${formatMoney(closingLocal, S.country)} modelled costs, ${formatMoney(priceLocal + closingLocal, S.country)} in all. Association rent falls to about ${formatMoney(assocRentLocal, S.country)} a month (modelled)${newShare >= 100 ? ' — nothing, you own it outright' : ''}.` };
}
export function staircaseSharedOwnership(S, propId, tranchePct = 10) {
  const q = staircaseQuote(S, propId, tranchePct);
  if (!q.ok) return { ok: false, msg: q.words || q.msg };
  if (S.money.cash < q.totalLocal) return { ok: false, msg: `Staircasing costs ${formatMoney(q.totalLocal, S.country)} (modelled). You have ${formatMoney(Math.round(S.money.cash), S.country)}. Nothing was bought.` };
  walletMove(S, -q.totalLocal, `Staircasing ${q.prop.name} to ${q.newSharePct}%`, 'housing');
  q.prop.sharedOwnership.sharePct = q.newSharePct;
  q.prop.sharedOwnership.assocRentMonthlyLocal = q.assocRentLocal;
  const msg = `You staircased ${q.prop.name} to ${q.newSharePct}% for ${formatMoney(q.totalLocal, S.country)} in all (modelled costs included). Association rent is now about ${formatMoney(q.assocRentLocal, S.country)} a month${q.newSharePct >= 100 ? '; you own it outright' : ''}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.totalLocal };
}

export function housingDistressSummary(S) {
  const d = ensureHousingDistress(S);
  return { social: socialHousingQuote(S), shelter: shelterQuote(S), rentCourt: rentCourtQuote(S),
    homeless: isHomeless(S), shelterUntil: d.shelterUntil,
    arrearsProps: (S.housing.properties || []).filter(p => (Number(p.missedMonths) || 0) > 0)
      .map(p => mortgageArrearsQuote(S, p.id)),
    sharedProps: (S.housing.properties || []).filter(p => p.sharedOwnership)
      .map(p => staircaseQuote(S, p.id)) };
}
