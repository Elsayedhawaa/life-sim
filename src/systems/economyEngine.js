import { egyptHouseholdFor } from '../data/economy.js';
import { carResaleLocal } from './carResale.js';
import { engineCcForCar } from '../data/carEngineCc.js';
import { comprehensivePremiumFor, serviceCostPerYear } from '../data/egyptCarCosts.js';
import { repairQuoteFor, repairQuoteForYear, repairBandFor } from '../data/egyptRepairCosts.js';
import { registrationRenewalFor, renewalLinesInEra } from '../data/egyptCarFees.js';
import { plateFor } from '../core/carPlate.js';
import { creditScore } from './familyName.js';
import { stampRecordCountry, householdAmount, recordAmount } from './recordCountry.js';
import { recordRepaidLoan } from './deedRecords.js';
import{reviewPersonalReceivables}from'./personalReceivables.js';
import { hasFortune, payFamilyAllowanceYear, familyPaysCarUpkeep, familyAllowanceMonthly } from './familyFortune.js';
import {closePlayerLease,reconcilePlayerLease,recordPlayerRentDue,tickPlayerRentalDamage} from './playerTenancy.js';
import { repairExitDebtLabels } from './businessLoans.js';
import { listPhrase } from '../core/listPhrase.js';
import{settleCompanyTrusts}from'./companyTrust.js';
import{settleNpcCompanyHoldings}from './companyEstate.js';
import{childFoodEquivalent,residentAdultChildren}from './custodyCosts.js';
import { setPropertyValueLocal } from './propertyValue.js';
import { setLandValueLocal } from '../data/megaRealEstate.js';
import{flyingDutyStatus}from './dutyEligibility.js';
import{settleUSRetirement}from './usRetirement.js';
import { returnToWorkPartTime } from './parentRetirement.js';
import {RURAL_CABIN} from '../data/ruralCabin.js';
import {shapeForKind} from '../data/propertyShape.js';
import {settleChildSupportMonth} from './divorceModel.js';
import { monthlyUniversityTuition,settleFamilyUniversityMonth,settleChildCourses } from './educationFunding.js';
/* ============================================================================
   World Life 2.0 — Household Economy, Banking, Gold, Real Estate & Cars Engine
   Exact monthly accounting, progressive taxes, inflation-linked CDs, physical
   21K gold hedging, off-plan developer Aqsat, mortgages, and real debt laws.
   ========================================================================== */

import { clamp, rand, chance } from '../core/rng.js';
import { nextId, recordJournal, recordJournalCapped, seedJournalCapFromJournal, walletMove, moveBalance, recordLedgerEntry, runSettlementLedger, settlementCashNet, queueScene, FAMILY_TIERS, ensureExtendedState } from '../core/schema.js';
import { householdSeason } from '../data/seasonCalendar.js';
import { applyOldRentTenancy } from '../data/egyOldRent.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import {
  eraLocalCost,
  eraUsdCost,
  priceFactor,
  usdRate,
  eraSalary,
  convertCurrency,
  goldPricePerGram,
  eraDepositRates,
  computeMonthlyNetPay,
  computeOvertimePay,
  inflationRate,
  statutoryMinMonthlyGross,
  jobLegalFloorGross,
  eraLocalHouseCost,
  housePriceFactor,
  hasHousePriceSeries,
} from '../data/economy.js';
import { getHousingFor, getCarsForYear, getBanksFor } from '../data/institutions.js';
import { SHOP_MEGA_CATALOG, CARS_MEGA_CATALOG, CAR_INSURANCE_TIERS, CAR_CLASSES, carInsuranceLaw, carInsuranceLawSentence, fuelPriceUsd2026PerLitre, shopAvailableIn } from '../data/megaCarsAndShop.js';
import { GULF_SPONSOR_ARCHETYPES } from '../data/visasAndMarriage.js';
import { emitFact, rememberDeed } from './soulEngine.js';
import { closeBusiness, migrateBusinesses, applyWorkloadMonth } from './businessEngine.js';
/* v2.14 — the folded monthly P&L (manager + decisions + franchise +
   reinvest boost + harvest) lives in businessMonthly.js so the base
   computeBusinessMonth stays untouched for the worker verify scripts. */
import { computeBusinessMonthFull } from './businessMonthly.js';
import { ensureConstruction, isConstructionCompany, tickCompanyMonth } from './companyConstruction.js';
import { checkFundingAfterMonth } from './businessGrowth.js';
/* v2.15 W3 — social energy: the monthly settlement refills the budget. */
import { refillSocialEnergy } from './socialEnergy.js'; /* v2.15 W3 */
import { tickManagerMonth } from './businessManager.js';
import { monthlyStaffTick, applyUnpaidWagesMorale } from './businessStaff.js';
/* v2.11 merge: remote-business repeat-rate tick (W4) + premises ticks (W3). */
import { tickRemoteBusinesses } from './businessLegacy.js';
import { tickBusinessPremisesMonth, applyPremisesYearlyDecay } from './businessPremises.js';
/* v2.15 W1 — landlord: the named tenant pays the rent (or doesn't),
   and the monthly tick runs condition, lease, eviction and damage. */
import { tickLandlordMonth, landlordRentForMonth, rentNetOfManagement, findTenant, endTenancy, effectiveMonthlyRentNative, computeMarketState, rentLineCurrencyNote, migrateBuildingUnits, syncBuildingTotals, allLettableHomes, propertyChargesForMonth, normalizePropertyInsurance, HOME_COVER, clearLivedInMarks, saleStatePhrase } from './propertyLandlord.js';
/* v2.15 W4 — era world events: house prices, salary, business revenue and
   the rate shift on savings, loans and mortgages. */
import { worldEventEffects, eraLoanRates, monthlyMortgagePayment, payMultiplierFor, payPercentFor, crisisExposureNote } from './worldEvents.js';
/* v2.15 W2 — career market: the pension pot accrues in the settlement. */
import { accruePensionMonth, pensionSlipFor } from './careerMarket.js';
import { adjustCreditScore } from './creditScoreScale.js';

const LIFESTYLE_MULTS = {
  frugal: 0.74,
  comfortable: 1.00,
  generous: 1.45,
  lavish: 2.25
};

/* v2.45.x — live preview for the Lifestyle Standard row. His bug: clicking
   Frugal/Lavish "did nothing" because the statement shows the last SETTLED
   month, which only moves after the next advance. This mirrors the lifestyle-
   sensitive part of the monthly settlement basket (section 11 below) so the
   row can say what the clicked standard costs NOW. Cars, tuition and other
   add-ons are excluded: they do not scale with the standard. */
export function livingBasketParts(S, mode) {
  const cObj = getCountry(S.country);
  const mult = LIFESTYLE_MULTS[mode] || 1.0;
  const coResidentSpouses = (S.relations?.spouseIds || [])
    .map(id => S.people?.[id])
    .filter(sp => sp && sp.alive && sp.relationshipProgress?.stage !== 'separated' && sp.residenceCountry === S.country); /* mirrors the settlement's coResidentSpouses exactly */
  const parentsFree = S.housing?.mode === 'parents' && (S.player?.age ?? 0) < 24 && coResidentSpouses.length === 0;
  const adults = 1 + coResidentSpouses.length + residentAdultChildren(S).length;
  const food2026 = parentsFree ? 0 : cObj.monthlyBasket2026.foodAdult * adults + cObj.monthlyBasket2026.foodChild * childFoodEquivalent(S);
  const util2026 = parentsFree ? 0 : (S.housing?.mode === 'parents' ? cObj.monthlyBasket2026.utilities * 0.5 : cObj.monthlyBasket2026.utilities);
  const trans2026 = (S.cars || []).length > 0 ? 0 : cObj.monthlyBasket2026.transport;
  const phone2026 = cObj.monthlyBasket2026.phoneInternet;
  /* v670 - THE FLAT BASKET IS STILL THE ONE THE SCREEN ALREADY PRINTS. The four parts are
     split out of that same figure and scaled back onto it, so adding them up returns the
     number this household pays today, to the pound. Splitting the basket must not change
     what the basket costs. */
  const flat = Math.round(eraLocalCost((food2026 + util2026 + trans2026 + phone2026) * mult, S.country, S.year));
  const rawFood = food2026 * mult, rawUtil = util2026 * mult, rawTrans = trans2026 * mult, rawPhone = phone2026 * mult;
  const rawSum = rawFood + rawUtil + rawTrans + rawPhone;
  const scale = rawSum > 0 ? flat / rawSum : 0;
  const schoolAgeChildren = (S.relations?.childIds || [])
    .map(id => S.people?.[id])
    .filter(ch => ch && ch.alive && ch.age >= 4 && ch.age <= 17 && ch.residenceCountry === S.country).length;
  return { flat, food: rawFood * scale, utilities: rawUtil * scale, transport: rawTrans * scale, phone: rawPhone * scale, schoolAgeChildren, parentsFree };
}

/* The year's shape over those parts, with every cause named. The lines always add up to
   the month's difference from the flat basket, and the twelve months add up to twelve
   flat months, so nothing is created and nothing goes missing. */
export function livingBasketBreakdown(S, mode) {
  const parts = livingBasketParts(S, mode);
  const season = householdSeason(S, parts);
  return { parts, flat: season.flat, total: season.month, delta: season.delta, lines: season.lines, factors: season.factors };
}

/* Kept as the number it always was: the Lifestyle row prints this. It is read off the same
   breakdown the statement uses, so the row and the statement cannot disagree. */
export function livingBasketPreview(S, mode) {
  return livingBasketBreakdown(S, mode).total;
}


export function isCitizenOrPermanentInCurrentCountry(S) {
  // D9: this answers the TAX question (citizen/PR tax treatment), not the
  // WORK question — canLegallyWorkInCurrentCountry() in careerEducationEngine
  // answers that one, and the two deliberately differ (a work-visa holder
  // can work but is taxed as a non-resident). They share the same residency
  // record; they are not two answers to one question.
  return S.legal.citizenships.includes(S.country) || S.legal.residency.kind === 'permanent_resident';
}

/* Work-authorisation gate for PAY: salary (and business profit) is paid only
   while the player holds a status that allows work. Undocumented / grace
   players earn only the informal hustle income the visa tick pays. */
export function canLegallyEarnSalary(S) {
  const kind = S.legal.residency.kind;
  if (S.legal.citizenships.includes(S.country)) return true;
  return ['permanent_resident', 'work_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'student_visa'].includes(kind);
}

export function hasValidResidenceForBanking(S) {
  // Opening NEW credit/accounts needs a valid residence; an existing account
  // keeps working (it is the player's own money). Grace/undocumented fail.
  const kind = S.legal.residency.kind;
  if (S.legal.citizenships.includes(S.country)) return true;
  return ['permanent_resident', 'work_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'student_visa'].includes(kind);
}

/* ONE purchase choke-point: every buy function in the game routes its money
   through here (cash / card / BNPL / loan-down-payment). Behaviour (prices,
   gates, messages) stays in the caller; the money movement is here, once. */
export function purchase(S, amountLocal, label, method = 'cash', opts = {}) {
  const amt = Math.round(Number(amountLocal) || 0);
  if (!Number.isSafeInteger(amt)||amt<=0) return { ok: false, msg: 'Invalid finite amount.' };
  if (method === 'cash') {
    if (S.money.cash < amt) return { ok: false, msg: `Need ${formatMoney(amt, S.country)} in cash.` };
    walletMove(S, -amt, label, opts.category || 'general');
    return { ok: true, paid: amt };
  }
  if (method === 'card') {
    const card = opts.card;
    if (!card||(S.creditCards||[]).every(c=>c!==card)) return { ok: false, msg: 'Choose a card from your actual wallet.' };
    if ((card.limit - card.balance) < amt) return { ok: false, msg: 'Not enough room left on the card.' };
    card.balance = Math.round(card.balance + amt);
    recordLedgerEntry(S, amt, `${label} (card: ${card.name})`, opts.category || 'lifestyle', 'card', card.balance);
    const cb = Math.round(amt * (card.cashbackRate || 0.01));
    if (cb > 0) walletMove(S, cb, `Card cashback on ${label}`, 'bank');
    return { ok: true, paid: 0, cardCharged: amt };
  }
  if (method === 'bnpl') {
    const bnpl = opts.bnpl; // { providerName, markup, months }
    if (!bnpl) return { ok: false, msg: 'No BNPL provider.' };
    if(!Number.isFinite(bnpl.markup??1)||(bnpl.markup??1)<1||!Number.isInteger(bnpl.months??4)||(bnpl.months??4)<2||(bnpl.months??4)>60)return{ok:false,msg:'Invalid installment terms.'};
    const totalFinanced = Math.round(amt * (bnpl.markup || 1.0));
    const firstSplit = Math.round(totalFinanced / (bnpl.months || 4));
    if (S.money.cash < firstSplit) return { ok: false, msg: `Need first split (${formatMoney(firstSplit, S.country)}).` };
    walletMove(S, -firstSplit, `First ${bnpl.providerName} split: ${label}`, opts.category || 'lifestyle');
    const plan = {
      id: nextId(S, 'bnpl'),
      country: S.country,
      label: `${bnpl.providerName}: ${label}`,
      monthlyPay: firstSplit,
      monthsLeft: (bnpl.months || 4) - 1,
      balanceRemaining: totalFinanced - firstSplit,
      missedMonths: 0
    };
    S.bnplPlans.push(plan);
    recordLedgerEntry(S, totalFinanced, `${label} (BNPL ${bnpl.providerName}, ${bnpl.months || 4} splits)`, opts.category || 'lifestyle', 'bnpl', plan.balanceRemaining);
    return { ok: true, paid: firstSplit, plan };
  }
  return { ok: false, msg: `Unknown payment method: ${method}` };
}

/* Turkish lira redenomination (REAL, sourced: Law No. 5083, 1 new lira =
   1,000,000 old lira from 1 Jan 2005; see liraDenominationFactor in
   data/economy.js). The game quotes pre-2005 Turkish money in old lira, so
   every stored lira amount must change unit exactly twice in a long life:
   x1,000,000 once for saves written before this model existed
   (migrateTurLiraOldUnits, load-time), and /1,000,000 once when the life
   crosses into 2005 (redenominateTurkishLiraAt2005, year-cross) — the same
   conversion real accounts underwent. Only lira-denominated containers
   move: the player's wallet/career only while resident in Turkey, and
   Turkish properties, loans and NPC careers wherever the player lives.
   Ledger history and journal lines written before the crossing keep their
   old-lira numbers — they describe the past in the past's unit, disclosed
   in the crossing journal line. */
export function scaleStoredTurkishLira(S, f) {
  if (!S || !S.money) return;
  const r = x => Math.max(0, Math.round((Number(x) || 0) * f));
  const inTur = S.country === 'tur';
  if (inTur) {
    S.money.cash = r(S.money.cash);
    S.money.savings = r(S.money.savings);
    S.money.remittanceMonthlyLocal = r(S.money.remittanceMonthlyLocal);
    S.housing.monthlyRent = r(S.housing.monthlyRent);
    for (const key of ['statePensionMonthly', 'privateDrawdownMonthly', 'monthlyPension']) if (Number.isFinite(S.career[key])) S.career[key] = r(S.career[key]);
    if (S.career.job && Number.isFinite(S.career.job.monthlyGross)) S.career.job.monthlyGross = r(S.career.job.monthlyGross);
    if (S.career.unemployment && Number.isFinite(S.career.unemployment.monthlyBenefit)) S.career.unemployment.monthlyBenefit = r(S.career.unemployment.monthlyBenefit);
    const pension = S.career.market?.pension;
    if (pension) {
      for (const key of ['pot', 'employeeTotal', 'employerTotal', 'growthTotal']) pension[key] = r(pension[key]);
      if (pension.paidOut) for (const key of ['pot', 'monthlyTopUp', 'remaining']) pension.paidOut[key] = r(pension.paidOut[key]);
      for (const row of pension.history || []) for (const key of ['employee', 'employer', 'growth', 'pot']) if (Number.isFinite(row[key])) row[key] = r(row[key]);
    }
    for (const car of S.cars || []) { car.valueLocal = r(car.valueLocal); car.monthlyUpkeep = r(car.monthlyUpkeep); }
    for (const plan of S.bnplPlans || []) { plan.balanceRemaining = r(plan.balanceRemaining); plan.monthlyPay = r(plan.monthlyPay); }
    for (const couple of S.marriage?.couples || []) for (const key of ['mahrPrompt', 'mahrPromptPaid', 'mahrDeferred', 'mahrDeferredPaid', 'qaimaValueLocal']) if (Number.isFinite(couple.money?.[key])) couple.money[key] = r(couple.money[key]);
    for (const contract of S.marriage?.contracts || []) for (const key of ['mahrPrompt', 'mahrPromptPaid', 'mahrDeferred', 'mahrDeferredPaid', 'qaimaValueLocal']) if (Number.isFinite(contract[key])) contract[key] = r(contract[key]);
  }
  for (const car of S.cars || []) if ((car.country || S.country) === 'tur' && Number.isFinite(Number(car.nativeValue))) car.nativeValue = r(car.nativeValue);
  for (const loan of S.money.loans || []) if (loan.country === 'tur' || (inTur && !loan.country)) {
    loan.balance = r(loan.balance); loan.monthlyPayment = r(loan.monthlyPayment);
  }
  for (const cd of S.money.certificates || []) if ((cd.country || S.country) === 'tur') cd.principal = r(cd.principal);
  for (const prop of S.housing?.properties || []) if ((prop.country || S.country) === 'tur') {
    /* Batch41 playtest: only the building record changed unit. Its
       flats kept old-lira values and rents, the lease kept an
       old-lira rent, and (for a player in Turkey) the deposit,
       open damage and room things kept old-lira player-money
       figures, so a flat sold or a sofa resold after 2005 paid a
       million times too much. Every stored lira figure on the
       home and its flats changes unit together. */
    const scaleHome = h => {
      h.nativeValue = r(h.nativeValue);
      h.nativeMonthlyRent = r(h.nativeMonthlyRent);
      h.nativeInstallmentRemaining = r(h.nativeInstallmentRemaining);
      h.nativeMonthlyInstallment = r(h.nativeMonthlyInstallment);
      h.outdoorAnnualNative = r(h.outdoorAnnualNative);
      const L = h.landlord;
      if (L?.lease) {
        if (Number.isFinite(L.lease.rentNative)) L.lease.rentNative = r(L.lease.rentNative);
        if (Number.isFinite(L.lease.signedRentNative)) L.lease.signedRentNative = r(L.lease.signedRentNative);
        if (inTur && Number.isFinite(L.lease.signedRentLocal)) L.lease.signedRentLocal = r(L.lease.signedRentLocal);
      }
      if (inTur) {
        if (L?.deposit) for (const key of ['amountLocal', 'rentAtSigningLocal', 'returnedLocal', 'keptLocal'])
          if (Number.isFinite(L.deposit[key])) L.deposit[key] = r(L.deposit[key]);
        for (const d of L?.damage || []) if (Number.isFinite(d.costLocal)) d.costLocal = r(d.costLocal);
        for (const room of Object.values(h.roomItems || {}))
          for (const rec of Object.values(room?.slots || {}))
            if (Number.isFinite(rec.priceLocal)) rec.priceLocal = r(rec.priceLocal);
        if (Number.isFinite(h.gehazInvestedLocal)) h.gehazInvestedLocal = r(h.gehazInvestedLocal);
      }
    };
    scaleHome(prop);
    for (const u of prop.units || []) scaleHome(u);
    /* v675 - ONE WRITER. This was a bare conversion of nativeValue: no house-price index, no improvements. */
    setPropertyValueLocal(S, prop);
    prop.installmentRemaining = Math.round(convertCurrency(prop.nativeInstallmentRemaining || 0, prop.country || S.country, S.country, S.year));
    for (const u of prop.units || []) {
      setPropertyValueLocal(S, u);
      u.installmentRemaining = Math.round(convertCurrency(u.nativeInstallmentRemaining || 0, u.country || prop.country || S.country, S.country, S.year));
    }
  }
  if (inTur) for (const st of S.housing?.staff || [])
    if (Number.isFinite(st.monthlyCostLocal)) st.monthlyCostLocal = r(st.monthlyCostLocal);
  for (const p of Object.values(S.people || {})) {
    if (!p) continue;
    /* A recorded home/car keeps the unit it was bought in; a Turkish one
       changes unit with every other lira amount, wherever its owner lives.
       Left out, a 2001 home price was inherited in 2029 as billions of new
       lira (batch21 playtest). */
    for (const a of [p.assets?.home, p.assets?.car])
      if (a && (a.country || p.residenceCountry || S.country) === 'tur' && Number.isFinite(a.price)) a.price = r(a.price);
    for (const b of p.ownedBusinesses || [])
      if ((b.figuresCurrency || b.country || S.country) === 'tur') { b.debtLocal = r(b.debtLocal); b.retainedCash = r(b.retainedCash); }
    if (!p.career || (p.residenceCountry || S.country) !== 'tur') continue;
    p.career.monthlyIncomeNative = r(p.career.monthlyIncomeNative);
    p.career.savingsLocal = r(p.career.savingsLocal);
    /* Holdings income is lira too. Left in old lira it kept crediting the
       parent's savings in old lira every year after 2005, and a middle-class
       Turkish mother left a 37-billion-lira estate (batch21 playtest). */
    if (Number.isFinite(p.career.holdingsIncomeLocal)) p.career.holdingsIncomeLocal = r(p.career.holdingsIncomeLocal);
    /* Batch41 playtest: a mother who lost her post in 2003 kept the
       old-lira pay in formerJob while her current pay (nothing)
       changed unit at 2005, so being rehired in 2006 restored
       751,350,098 TRY a month. The remembered post is lira too. */
    if (p.career.formerJob && Number.isFinite(p.career.formerJob.income))
      p.career.formerJob.income = r(p.career.formerJob.income);
    if (Number.isFinite(p.estateDebtLocal)) p.estateDebtLocal = r(p.estateDebtLocal);
    if (Number.isFinite(p.career.previousIncomeLocal)) p.career.previousIncomeLocal = r(p.career.previousIncomeLocal);
  }
  if (inTur) {
    /* The family fortune, trust and education reserve are lira containers
       like the wallet; unscaled, an ultra-rich Turkish life held
       quadrillions by old age (batch21 playtest). */
    const f = S.familyFortune;
    if (f) for (const key of ['netWorthLocal', 'fundLocal', 'otherLocal', 'companyLocal', 'yearlyInflowLocal', 'baseInflowLocal', 'yearDividend', 'yearGifts', 'yearEducation', 'yearUpkeep', 'dividendsPaid'])
      if (Number.isFinite(f[key])) f[key] = r(f[key]);
    for (const t of [f?.trust, S.familyTrust]) if (t) {
      if (Number.isFinite(t.fundedLocal)) t.fundedLocal = r(t.fundedLocal);
      if (Number.isFinite(t.totalLocal)) t.totalLocal = r(t.totalLocal);
      if (Number.isFinite(t.releasedTotal)) t.releasedTotal = r(t.releasedTotal);
    }
    for (const inv of S.investments || []) if (Number.isFinite(inv.valueLocal)) inv.valueLocal = r(inv.valueLocal);
    for (const cc of S.creditCards || []) { cc.limit = r(cc.limit); cc.balance = r(cc.balance); }
    for (const b of S.career?.businesses || [])
      if ((b.figuresCurrency || b.country || S.country) === 'tur') { b.debtLocal = r(b.debtLocal); b.retainedCash = r(b.retainedCash); }
  }
  const reserve = S.education?.familyReserve;
  if (reserve && (reserve.country || S.country) === 'tur' && Number.isFinite(reserve.local)) reserve.local = r(reserve.local);
}

/* Load-time migration: saves written before this model stored pre-2005
   Turkish money in near-zero new-lira terms (a 1980 salary rounded to 0).
   Multiply those stored values into old lira once, matching the unit the
   era functions now quote. Saves at/after 2005 stored new-lira values that
   remain valid, so they are untouched. */
export function migrateTurLiraOldUnits(S) {
  if (!S || !S.money) return;
  S.migrations = S.migrations || {};
  if (S.migrations.v323TurLira) return;
  S.migrations.v323TurLira = true;
  if (S.year >= 2005) return;
  const touchesTur = S.country === 'tur'
    || (S.housing?.properties || []).some(p => (p.country || S.country) === 'tur')
    || Object.values(S.people || {}).some(p => p && (p.residenceCountry || S.country) === 'tur');
  if (!touchesTur) return;
  scaleStoredTurkishLira(S, 1000000);
  recordJournal(S, 'Turkish lira: money in Turkey before 2005 is now counted in the old lira of the time (in 2005, 1 new lira replaced 1,000,000 old lira). Your saved Turkish money was changed to old lira; nothing was gained or lost.', 'money');
}

/* Year-cross: a life that reaches 2005 redenominates every stored lira
   amount once — the real conversion every Turkish account underwent. */
export function redenominateTurkishLiraAt2005(S, prevYear) {
  if (!S || !S.money) return;
  if (!(prevYear < 2005 && S.year >= 2005)) return;
  S.migrations = S.migrations || {};
  if (S.migrations.turLiraRedenominated) return; /* a life crosses 2005 once */
  S.migrations.turLiraRedenominated = true;
  const touchesTur = S.country === 'tur'
    || (S.housing?.properties || []).some(p => (p.country || S.country) === 'tur')
    || Object.values(S.people || {}).some(p => p && (p.residenceCountry || S.country) === 'tur');
  if (!touchesTur) return;
  scaleStoredTurkishLira(S, 1 / 1000000);
  recordJournal(S, 'Turkey dropped six zeros from the lira (Law No. 5083): 1,000,000 old lira is now 1 new lira. Every Turkish balance, wage, rent and mortgage in your life was divided by a million, exactly as real accounts were. The value is unchanged, only the unit. Older money lines still read in old lira.', 'money');
}

/* One import-duty rule for cars (was 1.65 in buyVehicle, 1.75 in the
   showroom, for the same rule). Non-EV luxury imports pay 1.75x in Egypt. */
export function carImportDutyMult(S, isLuxuryNonEv) {
  return (S.country === 'egy' && isLuxuryNonEv) ? 1.75 : 1.0;
}

/* v325 — the household's car cover tier. Legacy saves only have the binary
   S.insurance.auto flag: map it once (on = comprehensive, the tier the old
   "Full Auto Insurance" button described; off = none) and mirror the old
   boolean so legacy readers (crash events, event gates) keep working. */
export function getAutoInsuranceTier(S) {
  const t = S.insurance?.autoTier;
  if (t && CAR_INSURANCE_TIERS[t]) return t;
  return S.insurance?.auto ? 'compreh' : 'none';
}

export function setAutoInsuranceTier(S, tier) {
  ensureExtendedState(S);
  if (!CAR_INSURANCE_TIERS[tier]) return { ok: false, msg: 'Unknown cover tier.' };
  if (S.player.age < 18) return { ok: false, msg: 'Adults 18+ only.' };
  S.insurance.autoTier = tier;
  S.insurance.auto = tier !== 'none'; /* legacy mirror, see getAutoInsuranceTier */
  const t = CAR_INSURANCE_TIERS[tier];
  const law = carInsuranceLaw(S.country, S.year);
  const warn = tier === 'none' && law.mandatory && (S.cars || []).length > 0
    ? ` Warning: driving uninsured is illegal in ${countryNameInSentence(S.country)} since ${law.from}, checkpoints can fine you.` : '';
  recordJournal(S, `Car insurance set to: ${t.label}.${warn}`, 'money');
  return { ok: true, msg: `Car insurance: ${t.label}.${warn}` };
}

/* v325 — monthly premium across the household's cars: annual premium is the
   tier multiplier (CAR_INSURANCE_TIERS, share of the car's CURRENT value) x
   a class risk factor. GAME DESIGN, disclosed: class risk normalises the
   catalogue's per-class insurance rate at mid-size (0.035), so economy cars
   pay ~0.86x and luxury ~1.37x of the tier rate; the era/local scaling comes
   free because valueLocal is already era- and country-true. */
/* v399 - driver loadings on the premium. TUNING (my multipliers, direction
   anchored, no exact figures claimed): young drivers really do pay more for
   the same cover in every market the game models, and a recent at-fault claim
   really does load the next years' premium. Under 21 x1.9, 21-24 x1.5,
   25-29 x1.2; one insured crash in the last 36 months x1.25 (one loading,
   not stacked per crash). The crash record (S.carCrashes, v325) is the
   source of truth for the claim; a crash while uninsured is not a claim. */
export function autoInsuranceDriverFactor(S) {
  let f = 1;
  const age = S.player?.age || 30;
  if (age < 21) f *= 1.9; else if (age < 25) f *= 1.5; else if (age < 30) f *= 1.2;
  const now = (S.year || 0) * 12 + (S.month || 0);
  const recentClaim = (S.carCrashes || []).some(c => c.insured && now - (c.year * 12 + c.month) <= 36);
  if (recentClaim) f *= 1.25;
  return f;
}
export function monthlyAutoInsurancePremium(S) {
  const t = CAR_INSURANCE_TIERS[getAutoInsuranceTier(S)];
  if (!t || !t.mult) return 0;
  const driver = autoInsuranceDriverFactor(S);
  let total = 0;
  for (const car of S.cars || []) {
    if (car.storedAbroad) continue; /* stored abroad: not driven, no premium */
    const classAdj = (CAR_CLASSES[car.class]?.insurance || 0.035) / 0.035;
    total += Math.round((Number(car.valueLocal) || 0) * t.mult * classAdj * driver / 12);
  }
  return total;
}

/* Phase A: the insurance quote for a car the player does not own yet, so
   cover can be chosen before the first car is bought. Same tier rate,
   class risk and driver loading the monthly premium charges. */
export function carInsuranceQuoteMonthly(S, priceLocal, carClass, tierKey) {
  const t = CAR_INSURANCE_TIERS[tierKey];
  if (!t || !t.mult) return 0;
  const classAdj = (CAR_CLASSES[carClass]?.insurance || 0.035) / 0.035;
  return Math.round((Number(priceLocal) || 0) * 0.88 * t.mult * classAdj * autoInsuranceDriverFactor(S) / 12);
}

/* v326 — the car's own catalogue row (mega showroom) when it has one. */
export function carCatalogRow(car) {
  return car?.catalogId ? CARS_MEGA_CATALOG.find(c => c.id === car.catalogId) || null : null;
}

/* v326 — per-model annual depreciation: the catalogue's depreciationPct
   (real spread 10-20%/yr across the 1,111 rows). Cars from older
   catalogues carry no figure and keep the old flat 11% (disclosed
   fallback). */
export function carDepreciationPct(car) {
  const pct = Number(carCatalogRow(car)?.depreciationPct);
  return pct > 0 ? pct : 11;
}

/* v326 — monthly fuel cost from the car's own mpg. GAME DESIGN anchors,
   all disclosed: 12,000 km driven per year; mpg is the catalogue's US
   figure converted to km/L; pre-catalogue cars without an mpg figure use
   28 mpg (typical mid-2010s fleet average); EVs pay 35% of an equivalent
   30-mpg petrol car's cost (home-charging electricity vs petrol per km —
   game rule). Pump price: FUEL_PRICE_USD_2026_PER_LITRE (approximate
   late-2025 anchors) deflated by US CPI only and converted at the year's
   exchange rate — petrol is a globally traded commodity, so the local
   cost-of-living basket discount (eraUsdCost) would under-price it
   severalfold (checked against 2010 Egypt: real 92-octane ~1.85 EGP/L;
   this path gives ~1.6 EGP/L, the basket path ~0.27). Disclosed
   simplification: no oil-price shocks, pump price tracks US CPI. */
export function monthlyCarFuelCost(S, car) {
  const row = carCatalogRow(car);
  const kmPerMonth = 12000 / 12;
  const priceL = fuelPriceUsd2026PerLitre(S.country) * priceFactor('usa', S.year) * usdRate(S.country, S.year);
  if (row?.ev) return Math.max(1, Math.round(kmPerMonth / (30 * 1.609344 / 3.785411784) * priceL * 0.35));
  const mpg = Number(row?.mpg) > 0 ? Number(row.mpg) : 28;
  const kmPerL = mpg * 1.609344 / 3.785411784;
  return Math.max(1, Math.round(kmPerMonth / kmPerL * priceL));
}


/* Phase 4 foreign car law. A licence belongs to a country: an old save
   with no country on it was issued at home. Modelled registration/tax
   rates by country group, said plainly, not sourced fees. */
export function licenceCountryOf(S) {
  return S.drivingLicence?.country || S.homeCountry || S.country;
}
export function licenceValidIn(S, country = S.country) {
  const lic = S.drivingLicence || {};
  return !!(lic.valid && lic.expiresYear > S.year && licenceCountryOf(S) === country);
}
export function carRegistrationQuote(S, fullPrice) {
  const pct = { egy: 0.03, sau: 0.01, uae: 0.01, gbr: 0.02, usa: 0.04, deu: 0.02 }[S.country] ?? 0.025;
  const foreign = !(S.legal.citizenships || []).includes(S.country);
  /* Phase A: registration and tax are charged to citizens too. They were
     a foreigner-only surcharge, so a citizen's quote and charge both
     pretended registering a car was free. Modelled rates, as before. */
  return { pct, foreign,
    feeLocal: Math.max(1, Math.round(fullPrice * pct)) };
}
export function autoLoanTerms(S) {
  const byCountry = { egy: { downPct: 0.25, months: 48, markup: 1.24 },
    sau: { downPct: 0.20, months: 60, markup: 1.18 }, uae: { downPct: 0.20, months: 60, markup: 1.16 },
    usa: { downPct: 0.10, months: 60, markup: 1.14 }, gbr: { downPct: 0.15, months: 60, markup: 1.15 },
    deu: { downPct: 0.20, months: 60, markup: 1.12 } };
  const t = { ...(byCountry[S.country] || { downPct: 0.20, months: 60, markup: 1.18 }) };
  if (creditScore(S) >= 740) t.markup = Math.max(1.05, t.markup - 0.04);
  else if (creditScore(S) < 620) t.markup += 0.05;
  return t;
}
export function foreignerOwnershipBlock(S, country, dev = null) {
  const citizen = (S.legal.citizenships || []).includes(country);
  if (citizen) return '';
  if (country === 'sau' && S.legal.residency?.kind !== 'golden_visa')
    return 'Saudi homes outside the approved zones are for citizens and Premium Residency holders. Nothing was bought.';
  if (country === 'uae' && dev && dev.freehold === false)
    return 'Foreign buyers in the UAE can buy in freehold areas only. This place is not freehold. Nothing was bought.';
  if (country === 'egy') {
    const owned = (S.housing.properties || []).filter(x => (x.country || S.country) === 'egy').length;
    if (owned >= 2) return 'Foreign buyers in Egypt may own two homes at most. Nothing was bought.';
  }
  return '';
}
export function closingCostsQuote(S, nativePrice, country) {
  const citizen = (S.legal.citizenships || []).includes(country);
  const pct = { egy: 0.025, sau: 0.05, uae: 0.04, gbr: 0.03, usa: 0.02, deu: 0.065 }[country] ?? 0.03;
  /* Phase A: closing costs (notary, transfer tax, registration) are paid
     by citizens too, and every quote that names a first payment includes
     them, so the button never enables for a player who cannot pay. */
  return { pct, citizen, native: Math.round(nativePrice * pct) };
}

/* ONE car-purchase core (D2): both catalogues price the car their own way,
   then finish here — licence gate, cash/loan, record, happiness, journal. */
export function finalizeCarPurchase(S, car, opts = {}) {
  const hasChauffeur = S.housing.staff.some(s => s.roleKey === 'driver');
  if (!hasValidResidenceForBanking(S)) {
    return { ok: false, msg: 'You cannot register a car here without valid residence. Regularise your status first.' };
  }
  if (!licenceValidIn(S) && !hasChauffeur) {
    const lic = S.drivingLicence || {};
    return { ok: false, msg: lic.valid && lic.expiresYear > S.year
      ? `Your licence from ${getCountry(licenceCountryOf(S)).name} does not cover driving here. Convert it first, or hire a chauffeur.`
      : 'Pass your driving test here first, or hire a chauffeur.' };
  }
  /* v325 — where third-party cover is compulsory the sale needs a policy
     first (CAR_INSURANCE_LAW, real statutes per country). */
  const insLawSale = carInsuranceLaw(S.country, S.year);
  if (insLawSale.mandatory && getAutoInsuranceTier(S) === 'none') {
    return { ok: false, msg: `${carInsuranceLawSentence(S.country)} Choose a cover tier on this tab or the Finance tab first.` }; /* v399: cover buttons now sit on the cars tab too */
  }
  const fullPrice = Math.round(car.fullPrice || 0);
  const monthlyUpkeep = Math.round(car.monthlyUpkeep || 0);
  const reg = carRegistrationQuote(S, fullPrice);
  if (opts.useAutoLoan) {
    if (S.year <= S.money.bankruptUntilYear) return { ok: false, msg: 'The bank will not lend while the debt-relief block stands.' };
    const terms = autoLoanTerms(S);
    const down = Math.round(fullPrice * terms.downPct);
    const principal = fullPrice - down;
    const monthlyLoan = Math.round((principal * terms.markup) / terms.months);
    const approval = bankLoanApproval(S, { monthlyLocal: monthlyLoan, amountLocal: principal });
    if (!approval.ok) return { ok: false, msg: approval.msg, approval };
    const paid = purchase(S, down + reg.feeLocal,
      `${Math.round(terms.downPct * 100)}% down payment: ${car.name}${reg.feeLocal ? ', registration and tax' : ''}`,
      'cash', { category: 'lifestyle' });
    if (!paid.ok) return { ok: false, msg: `Need ${formatMoney(down + reg.feeLocal, S.country)} in cash for the down payment${reg.feeLocal ? ' and registration' : ''}.` };
    S.money.loans.push({
      id: nextId(S, 'carloan'),
      label: `Auto Loan: ${car.name}`,
      balance: Math.round(principal * terms.markup),
      monthlyPayment: monthlyLoan,
      annualRate: 0.129,
      flatMarkup: terms.markup,
      remainingMonths: terms.months,
      country: S.country,
      assetKind: 'car',
      missedMonths: 0
    });
  } else {
    const paid = purchase(S, fullPrice + reg.feeLocal,
      `Purchased ${car.name}${reg.feeLocal ? ', registration and tax' : ''}`, 'cash', { category: 'lifestyle' });
    if (!paid.ok) return { ok: false, msg: `Need ${formatMoney(fullPrice + reg.feeLocal, S.country)} cash${reg.feeLocal ? ', including registration and tax' : ''}.` };
  }
  /* v493: the car's id is issued first so the plate can be filed from it. Every car therefore carries the plate its
     own id issues, which is the same rule the backfill in ensureExtendedState uses for saves written before plates. */
  const carId = nextId(S, 'car');
  const owned = {
    id: carId,
    catalogId: car.catalogId,
    name: car.name,
    tier: car.tier,
    class: car.class,
    body: car.body,
    colorHex: car.colorHex,
    colorName: car.colorName,
    trimLabel: car.trimLabel,
    mods: [],
    boughtYear: S.year,
    /* v394 OWNERSHIP LEDGER: what the player paid, and what running the car has cost the player since (family-covered bills are not counted). */
    ledger: { price: fullPrice, fuel: 0, upkeep: 0, months: 0 },
    /* v399: a used car enters at its true condition (the v394 breakdown odds
       key off it) and its value is the price paid, already depreciated - the
       0.88 drive-off-the-lot haircut is a NEW car rule. */
    valueLocal: Math.round(opts.usedValue > 0 ? opts.usedValue : fullPrice * 0.88),
    /* Phase A: the same value in the car's own country's money. A sale
       converts this figure once; valueLocal is never converted again. */
    nativeValue: Math.round(convertCurrency(opts.usedValue > 0 ? opts.usedValue : fullPrice * 0.88, S.country, car.country || S.country, S.year)),
    monthlyUpkeep,
    /* v493: the plate is issued once, at first registration, and stored on the car. It travels with the car when it
       is sold on, so the same plate does not land on a second car. */
    country: car.country || S.country,
    title: { country: car.country || S.country, owner: 'player',
      registeredYear: S.year, registeredMonth: S.month,
      registrationTaxPaidLocal: reg.feeLocal },
    registration: { totalPaid: reg.feeLocal, renewals: 0, paidYear: S.year },
    plate: opts.plate || plateFor(car.country || S.country, carId),
    condition: Number.isFinite(opts.usedCondition) ? clamp(opts.usedCondition, 20, 100) : 100
  };
  // Link a financed car to its loan so a 3rd missed payment repossesses
  // THIS car (not a generic bankruptcy seizure of every luxury car).
  const carLoan = S.money.loans.find(l => l.assetKind === 'car' && !l.carId && l.label === `Auto Loan: ${car.name}`);
  if (carLoan) carLoan.carId = owned.id;
  /* v321 GAME DESIGN: the same household diminishing returns as pets —
     the first car lifts happiness in full, the second half, every further
     car a quarter (at least 1). A game call, not a study. */
  const nthCar = S.cars.length;
  const carDim = nthCar === 0 ? 1 : nthCar === 1 ? 0.5 : 0.25;
  const carHapBoost = Math.max(1, Math.round((car.happinessBoost ?? 4) * carDim));
  S.cars.push(owned);
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + carHapBoost);
  if (car.tier === 'luxury' || car.tier === 'executive' || ['lux', 'exec', 'sport', 'hyper'].includes(car.class)) {
    emitFact(S, 'LUXURY_PURCHASE', { itemName: owned.name });
  }
  recordJournal(S, `Picked up the keys to a ${owned.name} (${formatMoney(fullPrice, S.country)}${reg.feeLocal ? `, plus ${formatMoney(reg.feeLocal, S.country)} registration and tax` : ''}). The title is in your name in ${getCountry(owned.country).name}.`, 'lifestyle');
  return { ok: true, msg: `Bought ${owned.name}!${carDim < 1 ? ` A smaller lift than your first. The garage already had ${nthCar === 1 ? 'a car' : nthCar + ' cars'}.` : ''}`, car: owned };
}

/* ONE property-purchase core (D1): both catalogues price the home their own
   way, then finish here — down payment / cash, record, move-in, journal.
   `spec` carries the already-priced fields; `plan` is null (cash) or
   { months, nativeRemaining, nativeMonthlyInst, planKind }. */
/* Bank approval for a mortgage or construction loan, in plain numbers.
   Income is pay, spouse pay, creator income and rent coming in, in the
   player's money. The bank lends only if the new payment plus payments
   already owed stay at or under 40% of that income (modelled, the same
   line a tenant is held to), the credit score is 560 or more, residence
   is valid for banking, and there is no debt-relief block. */
export function bankLoanApproval(S, { monthlyLocal = 0, amountLocal = 0 } = {}) {
  const incomeLocal = Math.round(
    (Number(S.career?.job?.monthlyGross) || 0)
    + (S.relations?.spouseIds || []).reduce((n, id) => n + (Number(S.people?.[id]?.career?.monthlyIncomeNative) || 0), 0)
    + (Number(S.creatorChannel?.monthlyIncomeLocal) || 0)
    + (S.housing?.properties || []).reduce((n, pr) => n + (pr.rentedOut
      ? Math.round(convertCurrency(Number(pr.nativeMonthlyRent) || 0, pr.country || S.country, S.country, S.year)) : 0), 0));
  const alreadyLocal = Math.round(
    (S.money.loans || []).reduce((n, l) => n + (Number(l.monthlyPayment) || 0), 0)
    + (S.housing?.properties || []).reduce((n, pr) => n + (pr.monthsLeft > 0
      ? Math.round(convertCurrency(Number(pr.nativeMonthlyInstallment) || 0, pr.country || S.country, S.country, S.year)) : 0), 0));
  const score = creditScore(S);
  const maxMonthlyLocal = Math.max(0, Math.floor(incomeLocal * 0.4) - alreadyLocal);
  const base = { incomeLocal, alreadyLocal, creditScore: score, maxMonthlyLocal,
    monthlyLocal: Math.round(monthlyLocal), amountLocal: Math.round(amountLocal) };
  if (S.player.age < 18) return { ...base, ok: false, msg: 'The bank does not lend to under-18s.' };
  if (!hasValidResidenceForBanking(S)) return { ...base, ok: false, msg: 'The bank needs a valid residence status first. Regularise your visa, then ask again.' };
  if (S.year <= S.money.bankruptUntilYear) return { ...base, ok: false, msg: `The bank will not lend until ${S.money.bankruptUntilYear}, while the debt-relief block stands.` };
  if (score < 560) return { ...base, ok: false, msg: `The bank said no: credit score ${score} is under 560. Pay debts on time and ask again.` };
  if (!(monthlyLocal > 0) || monthlyLocal > maxMonthlyLocal) {
    return { ...base, ok: false, msg: `The bank said no: ${formatMoney(Math.round(monthlyLocal), S.country)} a month is too much on income of ${formatMoney(incomeLocal, S.country)} a month${alreadyLocal ? ` with ${formatMoney(alreadyLocal, S.country)} a month already owed` : ''}. The most the bank allows is ${formatMoney(maxMonthlyLocal, S.country)} a month. Pay more down, borrow less, or take more years.` };
  }
  return { ...base, ok: true, msg: `The bank approved it: ${formatMoney(Math.round(monthlyLocal), S.country)} a month on income of ${formatMoney(incomeLocal, S.country)} a month, credit score ${score}.` };
}

export function finalizePropertyPurchase(S, spec, plan, opts = {}) {
  /* Phase A: one gate for every house path. A catalogue cash buy had no
     age or residence check while a compound buy and a car both did, and a
     builder/developer plan never met the bank. A family gift is exempt:
     it is not a purchase and signs no debt. Existing plans in old saves
     are untouched; this judges only a new signature. */
  if (!opts.gift) {
    if ((S.player?.age ?? 0) < 18) return { ok: false, msg: 'Must be 18+ to sign property contracts. Nothing was bought.' };
    const citizenThere = (S.legal?.citizenships || []).includes(spec.country);
    if (!citizenThere && !hasValidResidenceForBanking(S)) {
      return { ok: false, msg: 'You cannot buy a home without valid residence. Regularise your status first. Nothing was bought.' };
    }
    if (plan && Number(plan.months) > 0) {
      const monthlyLocal = Math.round(convertCurrency(Number(plan.nativeMonthlyInst) || 0, spec.country, S.country, S.year));
      const approval = bankLoanApproval(S, { monthlyLocal,
        amountLocal: Math.round(convertCurrency(Number(plan.nativeRemaining) || 0, spec.country, S.country, S.year)) });
      if (!approval.ok) return { ok: false, msg: approval.msg, approval };
      plan = { ...plan, approval };
    }
  }
  const closing = opts.gift ? { native: 0 }
    : closingCostsQuote(S, Math.round(spec.nativeValue || 0), spec.country);
  const closingInPlayer = Math.round(convertCurrency(closing.native, spec.country, S.country, S.year));
  const downInPlayer = Math.round(spec.downInPlayerLocal || 0) + closingInPlayer;
  if (plan) {
    if (S.year <= S.money.bankruptUntilYear) {
      return { ok: false, msg: 'The bank will not lend while the debt-relief block stands. Nothing was signed.' };
    }
  }
  /* opts.gift: the family hands over a finished asset (the caller journals it and moved the value out of the estate): no player payment. */
  const paid = opts.gift ? { ok: true } : purchase(S, downInPlayer, plan ? `Down payment on ${spec.name}` : `Purchased ${spec.name} outright`, 'cash', { category: 'housing' });
  if (!paid.ok) return paid;
  const prop = {
    id: nextId(S, 'prop'),
    catalogId: spec.catalogId,
    name: spec.name,
    shape: spec.shape || 'apartment',
    finishing: spec.finishing || null,
    furnishedRooms: {},
    upgrades: [],
    country: spec.country,
    city: spec.city,
    tier: spec.tier,
    rooms: spec.rooms,
    areaM2: spec.areaM2,
    gardenM2:spec.gardenM2,poolM2:spec.poolM2,terraceM2:spec.terraceM2,courtyardM2:spec.courtyardM2,parkingM2:spec.parkingM2,footprintM2:spec.footprintM2,plotM2:spec.plotM2,outdoorAnnualNative:spec.outdoorAnnualNative||0,
    unitId: spec.unitId || null,
    styleId: spec.styleId || null,
    hasGarden: spec.hasGarden === true,
    hasPool: spec.hasPool === true,
    nativeValue: spec.nativeValue,
    closingCostsNative: closing.native,
    valueInPlayerMoney: Math.round(convertCurrency(spec.nativeValue, spec.country, S.country, S.year)),
    valueYear: S.year, /* v518 - the year this home's money is in, so its value follows the house-price curve from here */
    purchaseYear: opts.gift ? null : S.year, purchaseMonth: opts.gift ? null : S.month, /* stamped once at purchase; revaluation moves valueYear, never this */
    boughtYear: opts.gift ? null : S.year, boughtMonth: opts.gift ? null : S.month,
    nativeMonthlyRent: spec.nativeMonthlyRent || 0,
    rentedOut: !(opts.moveIn !== false && spec.country === S.country),
    nativeInstallmentRemaining: plan ? plan.nativeRemaining : 0,
    installmentRemaining: plan ? Math.round(convertCurrency(plan.nativeRemaining, spec.country, S.country, S.year)) : 0,
    nativeMonthlyInstallment: plan ? plan.nativeMonthlyInst : 0,
    installmentMarkupShare: plan && plan.markupShare > 0 ? plan.markupShare : 0,
    monthsLeft: plan ? plan.months : 0,
    missedMonths: 0,
    /* The bank record: who lent, at what rate, on what approval, and the
       title held until the last payment. Billing reads the instalment
       fields above, one record, never billed twice. */
    bankLoan: plan ? { kind: plan.bankKind || 'mortgage', lender: plan.lender || 'Bank',
      annualRate: plan.annualRate ?? null, months: plan.months,
      monthlyNative: plan.nativeMonthlyInst, titleHeld: true,
      approvedYear: S.year, approvedMonth: S.month,
      incomeAtApprovalLocal: plan.approval?.incomeLocal ?? null,
      creditAtApproval: plan.approval?.creditScore ?? null } : null
  };
  S.housing.properties.push(prop);
  /* Buying does not end a lease you signed: with a lease running you
     move in when it ends (Move in is the explicit act). */
  const leaseRunning = S.housing.playerLease?.status === 'active'
    || (S.housing.mode === 'rent' && Number(S.housing.monthlyRent) > 0);
  const moveNow = opts.moveIn !== false && spec.country === S.country && !leaseRunning;
  prop.rentedOut = !(moveNow || (opts.moveIn !== false && spec.country === S.country));
  if (moveNow) {
    closePlayerLease(S);
    clearLivedInMarks(S); S.housing.currentHomeUnitId = null;
    S.housing.mode = 'owned';
    S.housing.currentHomeId = prop.id;
    S.housing.currentHomeName = prop.name;
    S.housing.currentShape = prop.shape || 'apartment';
    S.housing.monthlyRent = 0;
  }
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + (spec.happinessBoost || 4));
  if (spec.tier === 'upscale' || spec.shape === 'villa' || spec.shape === 'mansion' || spec.shape === 'penthouse') {
    emitFact(S, 'LUXURY_PURCHASE', { itemName: prop.name });
  }
  if (opts.gift) return { ok: true, msg: `Received ${prop.name}.`, prop };
  if (plan) {
    recordJournal(S, `Signed a ${plan.planKind} on ${prop.name}: ${formatMoney(downInPlayer, S.country)} down, ${formatMoney(Math.round(convertCurrency(plan.nativeMonthlyInst, spec.country, S.country, S.year)), S.country)}/mo for ${plan.months} months. The bank holds the title until the last payment. Miss payments and there is a late fee, your credit score falls, and after three missed payments the bank can take and auction the home.`, 'milestone');
    return { ok: true, msg: `Signed ${plan.planKind} for ${prop.name}!${closingInPlayer ? ` Closing costs were ${formatMoney(closingInPlayer, S.country)}.` : ''}${leaseRunning && spec.country === S.country ? ' Your lease still runs; move in when it ends.' : ''}`, prop };
  }
  recordJournal(S, `Purchased ${prop.name} outright for ${formatMoney(downInPlayer, S.country)}${closingInPlayer ? `, including ${formatMoney(closingInPlayer, S.country)} modelled closing costs` : ''}.`, 'milestone');
  return { ok: true, msg: `Bought ${prop.name}!${closingInPlayer ? ` Closing costs were ${formatMoney(closingInPlayer, S.country)}.` : ''}${leaseRunning && spec.country === S.country ? ' Your lease still runs; move in when it ends.' : ''}`, prop };
}


/* P4 item 9 - one owner for the words on a home's value, read by the tick and by the property card. It names house prices, because
   the market is also the rent cycle, and a card saying "strong housing market (+7% real)" beside a panel saying "Market Falling"
   reads as a contradiction when both numbers are right. */
export function housingMarketLabel(realGain) {
  const g = Number(realGain) || 0;
  return g <= -0.08 ? 'house prices falling' : g < -0.01 ? 'house prices soft' : g < 0.03 ? 'house prices steady' : g < 0.10 ? 'house prices strong' : 'house prices booming';
}

/* The year-on-year move a home's value takes, from the one series that country uses. */
export function housePriceGrowth(countryId, year) {
  if (hasHousePriceSeries(countryId)) {
    return housePriceFactor(countryId, year) / Math.max(1e-9, housePriceFactor(countryId, year - 1)) - 1;
  }
  const now = computeMarketState({ year }, countryId).priceIndex;
  const before = computeMarketState({ year: year - 1 }, countryId).priceIndex;
  return now / Math.max(1e-9, before) - 1;
}

/* Revalue properties & cars annually with local inflation / depreciation */
export function tickAssetsAnnually(S) {
  /* v2.11 W3: commercial premises condition decays −5/yr like cars. */
  for (const biz of (S.career?.businesses || [])) applyPremisesYearlyDecay(S, biz);
  for (const prop of S.housing.properties) {
    const pCountry = prop.country || S.country;
    const inf = inflationRate(pCountry, S.year) / 100;
    /* v2.45: owned homes ride the BIS house-price curve, not CPI — a Tokyo
       flat really did LOSE nominal value through the 1990s, and a 1989 UK
       home 4.9x'ed by 2026. Rents (below) stay CPI-indexed. */
    /* era-c1 0057 - ONE SERIES PER COUNTRY, USED EVERYWHERE. A country with a public house-price series moves on it. A
       country without one (Egypt, Saudi Arabia) moved on consumer prices while the landlord panel's own market line read
       the market cycle, so one screen carried two stories about the same house: the card showed a 12.15% gain on a home
       while the market line said house prices were strong. The market cycle is the series the rest of the country's
       behaviour already reads, so it wins here too.
       THE EGYPTIAN PATH IS A PROXY AND NOT A MEASUREMENT. Neither the market cycle nor the consumer price path was found
       in a source for Egypt, so nothing about Egyptian value growth is measured; it is the one series the game already
       uses for that country, chosen so that no two screens can disagree. Do not read it as sourced. */
    const hInf = housePriceGrowth(pCountry, S.year);
    /* The card's "market" line states what the value really did: the index against inflation. The old hash-drawn cycle (-14%..+7%)
       moved the price in the tick and in nothing else, so it is no longer drawn here. */
    const realGain = (1 + hInf) / (1 + inf) - 1;
    /* P4 item 9 - THE LABEL NAMES HOUSE PRICES. It said "strong housing market" on the property card while the landlord panel said
       "Market Falling (×0.88)" about the rent cycle: one word for two numbers, read as a contradiction. This one is about the home's
       value, so it says so. */
    const label = housingMarketLabel(realGain);
    prop.lastMarketChange={year:S.year,realChange:Math.round(realGain*1000)/1000,label};
    const oldValue = Math.round(Number(prop.valueInPlayerMoney) || 0);
    const fxBefore = convertCurrency(1, pCountry, S.country, S.year - 1), fxNow = convertCurrency(1, pCountry, S.country, S.year);
    const fxMove = pCountry === S.country || !fxBefore ? 0 : fxNow / fxBefore - 1;
    if(prop.ruralCabin){const ratio=eraLocalCost(10000,pCountry,S.year)/eraLocalCost(10000,pCountry,S.year-1);prop.annualTaxNative=Math.round((prop.annualTaxNative||0)*ratio);prop.annualInsuranceNative=Math.round((prop.annualInsuranceNative||0)*ratio);}
    setPropertyValueLocal(S, prop);
    /* A move of a home's value is said when it is news, in the shape the rent lines use: old figure, new figure,
       percentage, reason. Said every year it was the same sentence for as long as the home was owned (seventeen
       times in one Canadian life), and the property card already carries the current value and the year's market
       line. So: the first revaluation is said, then only a meaningful move — a quarter up or a fifth down since
       the value last said, or a single year of a tenth either way — at most once in three years and three times
       for one home's name in a life. The value itself still moves every year; only the saying is rationed. */
    const newValue = Math.round(Number(prop.valueInPlayerMoney) || 0);
    if (oldValue > 0 && newValue !== oldValue) {
      const capKey = `property_value:${prop.name}`;
      const saidBefore = seedJournalCapFromJournal(S, capKey, `${prop.name} is now worth about `);
      /* An old save has the lines but no baseline: measure from this year, so the
         next saying needs a real move from here and cannot burst on load. */
      if (!prop.valueJournal && saidBefore > 0) prop.valueJournal = { year: S.year, value: oldValue };
      const last = prop.valueJournal;
      const meaningful = !last || (S.year - last.year >= 3
        && (newValue / last.value - 1 >= 0.25 || newValue / last.value - 1 <= -0.20
          || Math.abs(newValue / oldValue - 1) >= 0.10));
      if (!meaningful) continue;
      const pct = x => `${x >= 0 ? '+' : '-'}${Math.abs(x * 100).toFixed(1)}%`;
      /* Batch29: the line read "Egypt house prices rose 0.0% in 2026"
         beside a value up 14.1%. The reason read the market cycle while
         the value itself rides housePriceFactor (propertyValue.js), two
         series for one move. The reason now reads the series the value
         moved on, and a flat year says flat. No figure changes. */
      const vInf = housePriceFactor(pCountry, S.year) / Math.max(1e-9, housePriceFactor(pCountry, S.year - 1)) - 1;
      const reasons = [Math.abs(vInf * 100) < 0.05
        ? `${getCountry(pCountry).name} house prices were flat in ${S.year}`
        : `${getCountry(pCountry).name} house prices ${vInf > 0 ? 'rose' : 'fell'} ${Math.abs(vInf * 100).toFixed(1)}% in ${S.year}`];
      if (Math.abs(fxMove) >= 0.0005) reasons.push(`the exchange rate moved ${pct(fxMove)}`);
      recordJournalCapped(S, capKey, [`${prop.name} is now worth about ${aboutMoney(newValue, S.country)}, ${newValue > oldValue ? 'up' : 'down'} from about ${aboutMoney(oldValue, S.country)} (${pct(newValue / oldValue - 1)}): ${reasons.join(', ')}.`], 'money', 3);
      prop.valueJournal = { year: S.year, value: newValue };
    }
  }

  /* Residential rent is indexed once in January by household settlement. */

  for (const car of S.cars) {
    car.condition = clamp((car.condition ?? 95) - 5, 20, 100);
    const inf = Math.max(0, inflationRate(car.country || S.country, S.year) / 100);
    /* v326 — per-model depreciation: the catalogue's depreciationPct
       replaces the old flat 11% (carDepreciationPct keeps 11% as the
       fallback for pre-catalogue cars). Same nominal high-inflation
       offset as before. */
    /* Phase A: depreciation moves the native value (the car's own
       country's money and inflation); valueLocal is re-expressed from
       it once, so a stored car never gains a second conversion. */
    const nativeBefore = car.nativeValue == null
      ? Math.round(convertCurrency(Number(car.valueLocal) || 0, S.country, car.country || S.country, S.year))
      : Number(car.nativeValue) || 0;
    car.nativeValue = Math.max(
      Math.round(eraLocalCost(800, car.country || S.country, S.year)),
      Math.round(nativeBefore * (1 - carDepreciationPct(car) / 100 + inf * 0.65))
    );
    car.valueLocal = Math.round(convertCurrency(car.nativeValue, car.country || S.country, S.country, S.year));
  }
}

/* Missed-payment chain, shared by every debt in the one monthly loop:
   miss 1 -> late fee (capitalised into the balance + ledger line) + credit
   score hit; miss 2 -> warning scene; miss 3 -> repossession / foreclosure
   / collections of THAT asset. `canPay` counts cash + savings + the month's
   projected net, so the savings overdraft buffer still covers a tight month. */
function debtCanPay(S, netDelta, amount) {
  return (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) + netDelta >= amount;
}

function debtMissedWarning(S,key,title,text){queueScene(S,buildDebtWarningScene(S,{key:key+'_'+S.year+'_'+S.month,title,text}));}
export function buildDebtWarningScene(S,q){
 if(!q?.key||!q?.title||!q?.text)return null;
 return{key:q.key,category:'money',title:q.title,text:q.text,debtWarningSnapshot:q,choices:[{label:'Acknowledge warning · no payment',effect:st=>{st.money.debtWarningAcknowledgments??=[];if(!st.money.debtWarningAcknowledgments.includes(q.key))st.money.debtWarningAcknowledgments.push(q.key);}}]};
}
export function restoreDebtWarningScene(S,saved){
 const q=saved?.debtWarningSnapshot||(saved?.key?.startsWith('missed_')?{key:saved.key,title:saved.title,text:saved.text}:null);
 return q?buildDebtWarningScene(S,q):null;
}

/* v2.20 I3 — business-debt repayment. The settlement never had one:
   debtLocal only ever grew (miss 1 -> fee, miss 2 -> warning, miss 3
   -> closure), misses reset to 0 on any covered losing month while the
   debt still stood ("14,294 owed, 0 missed months"), and debtLocal was
   NEVER reduced. Two paths now pay it down, both inside the
   settlement's projection accounting (netDelta, never a direct
   walletMove here):
   - a profitable month pays its old debt from its own profit first;
   - a covered losing month pays from cash left after covering the
     loss, at most half of it, so the household keeps a buffer.
   Savings are never touched. When the debt reaches 0 the miss count
   and the debt clock reset with it — and only then. */
function repayBusinessDebtFromMonth(S, biz, summary, netDelta, maxRepay) {
  const debt = Math.round(Number(biz.debtLocal) || 0);
  if (debt <= 0) return { repaid: 0, netDelta };
  /* v223 0178 — THE REPAY IS HOUSEHOLD MONEY, THE DEBT IS BOOK MONEY. maxRepay arrives in the household's currency
     (the profitable branch sends toHome(its book profit); the covered-loss branch sends half the household cash
     left after the loss) while debtLocal is kept in the business's own book money. The old line repaid
     min(book debt, household cap), took that many BOOK units off the household's netDelta and printed the
     remaining BOOK debt under the household's currency, so a GBP shop on an Egyptian household had its debt
     fall by pounds the cash never moved (50,000 EGP erased 50,000 GBP of debt). The cap now bites in book
     units, the household side moves by the converted figure, and the line prints household money first with
     the book figure and the rate in brackets. `repaid` stays in book units: pl.debtRepaid is book money. */
  const bookCur = biz.figuresCurrency || biz.country || S.country;
  const fxRate = bookCur === S.country ? 1 : convertCurrency(1, bookCur, S.country, S.year);
  const toHome = v => bookCur === S.country ? v : Math.round(convertCurrency(v, bookCur, S.country, S.year));
  const curCode = (c) => { try { return getCountry(c).currency; } catch (_) { return String(c || '').toUpperCase(); } };
  const capBook = bookCur === S.country ? Math.round(Number(maxRepay) || 0) : Math.floor(Math.max(0, Math.round(Number(maxRepay) || 0)) / fxRate);
  const repay = Math.max(0, Math.min(debt, capBook));
  if (repay <= 0) return { repaid: 0, netDelta };
  const repayHome = toHome(repay);
  biz.debtLocal = debt - repay;
  netDelta -= repayHome;
  summary.debt += repayHome;
  const owedText = bookCur === S.country ? formatMoney(biz.debtLocal, S.country) : `${formatMoney(toHome(biz.debtLocal), S.country)} (${formatMoney(biz.debtLocal, bookCur)} at ${fxRate.toFixed(4)} ${curCode(S.country)} to the ${curCode(bookCur)})`;
  recordLedgerEntry(S, -repayHome, `Repaid business debt, ${biz.name} (${owedText} still owed)`, 'debt', 'loan', toHome(biz.debtLocal));
  if (biz.debtLocal <= 0) {
    biz.debtLocal = 0;
    biz.misses = 0;
    biz.debtSinceYear = null;
    biz.debtSinceMonth = null;
    recordJournal(S, `${biz.name} is clear of business debt. The last of it is paid off.`, 'money');
  }
  return { repaid: repay, netDelta };
}

/* v2.20 I3 — "Repay debt" button (the card's debt line): pay down a
   business's business debt from cash right now. Amount defaults to the
   whole debt; a smaller amount pays that much. Moves cash at once (a
   UI action, outside the settlement), reduces debtLocal, and clears
   the miss count and debt clock when the debt reaches 0. NOTE FOR THE
   COORDINATOR: wire one main.js branch — data-action="biz-repay-debt"
   -> repayBusinessDebt(S, findBusiness(S, btn.dataset.biz)) — this
   file only provides the function. */
export function repayBusinessDebt(S, bizRef, amount) {
  if (!S || !S.career) return { ok: false, msg: 'No business found.' };
  migrateBusinesses(S);
  const biz = (bizRef && typeof bizRef === 'object')
    ? bizRef
    : (S.career.businesses || []).find(b => b && b.id === bizRef);
  if (!biz) return { ok: false, msg: 'No business found.' };
  /* v223 0179 - THE CASH IS HOUSEHOLD MONEY, THE DEBT IS BOOK MONEY. debtLocal is kept in the shop's own
     money (v577), while the cash a player hands over is household money. The old line took min(book debt,
     household cash) BOOK units out of the wallet and printed the remaining BOOK debt under the household's
     currency, so a GBP shop on an Egyptian household had 50,000 EGP of cash erase 50,000 GBP of debt. The
     cap now bites in book units, the wallet moves by the converted figure, and every line prints household
     money first with the book figure and the rate in brackets (0178's convention). `repaid` stays in book
     units, like pl.debtRepaid. */
  const debt = Math.round(Number(biz.debtLocal) || 0);
  if (debt <= 0) return { ok: false, msg: `${biz.name} owes no business debt.` };
  const bookCur = biz.figuresCurrency || biz.country || S.country;
  const fxRate = bookCur === S.country ? 1 : convertCurrency(1, bookCur, S.country, S.year);
  const toHome = v => bookCur === S.country ? v : Math.round(convertCurrency(v, bookCur, S.country, S.year));
  const curCode = (c) => { try { return getCountry(c).currency; } catch (_) { return String(c || '').toUpperCase(); } };
  const homeText = (v) => bookCur === S.country
    ? formatMoney(v, S.country)
    : `${formatMoney(toHome(v), S.country)} (${formatMoney(v, bookCur)} at ${fxRate.toFixed(4)} ${curCode(S.country)} to the ${curCode(bookCur)})`;
  const cash = Math.max(0, Math.round(Number(S.money?.cash) || 0));
  const wantHome = amount == null ? cash : Math.max(0, Math.round(Number(amount) || 0));
  const maxRepayHome = Math.min(cash, wantHome);
  const capBook = bookCur === S.country ? maxRepayHome : Math.floor(maxRepayHome / fxRate);
  const repayBook = Math.max(0, Math.min(debt, capBook));
  const repayHome = toHome(repayBook);
  if (repayBook <= 0) {
    return { ok: false, msg: `Repaying ${biz.name}'s debt needs cash. You have ${formatMoney(cash, S.country)} in cash against ${homeText(debt)} owed.` };
  }
  walletMove(S, -repayHome, `Repaid business debt, ${biz.name}`, 'business');
  biz.debtLocal = debt - repayBook;
  const owedText = bookCur === S.country ? formatMoney(biz.debtLocal, S.country) : `${formatMoney(toHome(biz.debtLocal), S.country)} (${formatMoney(biz.debtLocal, bookCur)} at ${fxRate.toFixed(4)} ${curCode(S.country)} to the ${curCode(bookCur)})`;
  recordLedgerEntry(S, -repayHome, `Repaid business debt, ${biz.name} (${owedText} still owed)`, 'debt', 'loan', toHome(biz.debtLocal));
  if (biz.debtLocal <= 0) {
    biz.debtLocal = 0;
    biz.misses = 0;
    biz.debtSinceYear = null;
    biz.debtSinceMonth = null;
    recordJournal(S, `Paid off the last of ${biz.name}'s business debt (${homeText(repayBook)}). It owes nothing now.`, 'money');
    return { ok: true, repaid: repayBook, remaining: 0, msg: `Paid off ${biz.name}'s business debt in full (${homeText(repayBook)}).` };
  }
  recordJournal(S, `Repaid ${homeText(repayBook)} of ${biz.name}'s business debt, ${owedText} still owed.`, 'money');
  return { ok: true, repaid: repayBook, remaining: biz.debtLocal, msg: `Repaid ${homeText(repayBook)} of ${biz.name}'s business debt, ${owedText} still owed.` };
}


/* v841 - THE OWNER PUTS HIS OWN MONEY INTO THE SHOP, SO IT CAN BUY STOCK. Parent ruling, 7 Dec 2026. A shop's shelf is
   bought out of shopOwnMoney, which is capitalInvested plus retainedEarnings, and nothing in the game could add to it after
   the launch: a player with 12,857,503 in his pocket watched his 750 square metre shop run dry in month two because the
   model would not let him hand it a penny. Measured before this existed: the 750 opens about 4,200,000 short of a month's
   goods and loses 2,472,942 of month-two trade and 368,229 of profit for it; with that money in the shop's own capital the
   same months book 6,162,491 of takings and +55,286 in month two instead of 3,689,549 and -312,943.
   THE MONEY IS HOUSEHOLD MONEY MOVING INTO BOOK MONEY, the same convention as repayBusinessDebt: the wallet moves by what he
   hands over, capitalInvested moves by the converted figure, and every line prints household money first.
   THE EDGES: no amount at or below zero, never more than the cash he holds, one transfer per press (the amount comes from the
   button he pressed, so nothing repeats on its own), and the journal records it so the month statement explains the jump in
   the shop's own money. NOTE FOR THE COORDINATOR: wire one main.js branch — data-action="biz-fund" -> fundBusinessFromOwner(S,
   findBusiness(S, btn.dataset.biz), Number(btn.dataset.value) || 0). */
export function fundBusinessFromOwner(S, bizRef, amount) {
  if (!S || !S.career) return { ok: false, msg: 'No business found.' };
  migrateBusinesses(S);
  const biz = (bizRef && typeof bizRef === 'object')
    ? bizRef
    : (S.career.businesses || []).find(b => b && b.id === bizRef);
  if (!biz) return { ok: false, msg: 'No business found.' };
  const bookCur = biz.figuresCurrency || biz.country || S.country;
  const fxRate = bookCur === S.country ? 1 : convertCurrency(1, bookCur, S.country, S.year);
  const toBook = v => bookCur === S.country ? Math.round(v) : Math.round(v / fxRate);
  const cash = Math.max(0, Math.round(Number(S.money?.cash) || 0));
  const wantHome = Math.round(Number(amount) || 0);
  if (!(wantHome > 0)) return { ok: false, msg: `Put in an amount of money, and it has to be more than nothing. ${biz.name} takes its shelf out of its own money, not out of the till.` };
  if (wantHome > cash) return { ok: false, msg: `That is more than you hold: you have ${formatMoney(cash, S.country)} in cash, and you asked to put in ${formatMoney(wantHome, S.country)}.` };
  const addBook = Math.max(1, toBook(wantHome));
  walletMove(S, -wantHome, `Put into ${biz.name}`, 'business');
  biz.capitalInvested = Math.round((Number(biz.capitalInvested) || 0) + addBook);
  const own = Math.round((Number(biz.capitalInvested) || 0) + (Number(biz.retainedEarnings) || 0));
  recordJournal(S, `You put ${formatMoney(wantHome, S.country)} of your own money into ${biz.name} so it can buy stock. Its own money is now ${formatMoney(own, bookCur)}.`, 'money');
  return { ok: true, added: addBook, shopOwnMoney: own, msg: `Put ${formatMoney(wantHome, S.country)} into ${biz.name}. Its own money is now ${formatMoney(own, bookCur)}.` };
}


/* The recurring household items that used to be a SECOND monthly pass in
   tickMegaSystemsMonthly (D3) — staff, gamiya, insurance, pets, BNPL,
   cards, Nafis top-up, creator/clinic/syndicate income, solar savings.
   They now run inside the ONE settlement, before summary.net is computed,
   so lastMonthSummary is written once and its buckets sum to the net.
   Returns the net cash delta (added to netDelta by the caller). */
function settleRecurringHouseholdItems(S, summary, netDeltaAtEntry) {
  // Projection only — like sections 1-14 above, this function NEVER moves
  // cash itself. It adjusts summary + the returned delta; the per-bucket
  // walletMoves at the end of settleHouseholdMonth apply everything once.
  // (The old mega tick walletMoved immediately AND mutated the summary
  // afterwards — that double accounting is exactly what D3 removes.)
  let d = 0;
  const avail = () => (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) + netDeltaAtEntry + d;

  /* UAE Nafis private-sector Emirati salary top-up (2021+) */
  if (S.country === 'uae' && S.year >= 2021 && S.legal.citizenships.includes('uae') && S.career.employed && S.career.job) {
    const hasDeg = S.education.degrees.length > 0;
    const childCount = S.relations.childIds.filter(id => S.people[id]?.alive && S.people[id]?.age < 21).length;
    const nafisTopUp = eraSalary((hasDeg ? 6000 : 4000) + childCount * 800, 'uae', S.year);
    summary.income += nafisTopUp;
    if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'UAE Nafis salary top-up', amount: nafisTopUp });
    d += nafisTopUp;
  }

  /* Household staff wages. Staff belong to a named home: when that
     home is sold or pulled down, the job ends and the wage stops. */
  if (S.housing.staff.length > 0) {
    const homeIds = new Set((S.housing.properties || []).flatMap(pr => [pr.id, ...(pr.units || []).map(u => u.id)]));
    /* Batch40 playtest: the wage stopped with no word. Name the role
       that ended and why, once, when the home goes. */
    for (const st of S.housing.staff) {
      if (st.homeId && !homeIds.has(st.homeId))
        recordJournal(S, `The ${st.name} role${st.personName ? ' (' + st.personName + ')' : ''} at ${st.homeName || 'your old home'} ended: that home is no longer yours, so the ${formatMoney(Number(st.monthlyCostLocal) || 0, S.country)} a month wage stops.`, 'money');
    }
    S.housing.staff = S.housing.staff.filter(st => !st.homeId || homeIds.has(st.homeId));
  }
  if (S.housing.staff.length > 0) {
    const staffBill = S.housing.staff.reduce((sum, st) => sum + (st.monthlyCostLocal || 0), 0);
    summary.housing += staffBill;
    d -= staffBill;
    for (const st of S.housing.staff) {
      const home=(S.housing.properties||[]).find(pr=>pr.id===st.homeId)||(S.housing.properties||[]).flatMap(pr=>pr.units||[]).find(u=>u.id===st.homeId);
      const here=!st.homeId||st.homeId===S.housing.currentHomeId||st.homeId===S.housing.currentHomeUnitId;
      if(st.roleKey==='cleaner'||st.roleKey==='maid'){if(home)home.conditionPct=Math.min(100,(home.conditionPct??100)+0.4);if(here)S.player.vitals.stress=clamp(S.player.vitals.stress-1);}
      if(st.roleKey==='cook'||st.roleKey==='chef'){if(here){S.player.vitals.health=clamp(S.player.vitals.health+0.4);S.player.vitals.happiness=clamp(S.player.vitals.happiness+0.6);S.player.vitals.stress=clamp(S.player.vitals.stress-1);}}
      if(st.roleKey==='gardener'){if(home)home.conditionPct=Math.min(100,(home.conditionPct??100)+0.2);if(here)S.player.vitals.happiness=clamp(S.player.vitals.happiness+0.4);}
      if(st.roleKey==='assistant'||st.roleKey==='personal_assistant'){if(here)S.player.vitals.stress=clamp(S.player.vitals.stress-2);}
      if((st.roleKey==='guard'||st.roleKey==='security')&&here)S.player.vitals.stress=clamp(S.player.vitals.stress-0.5);
    }
  }

  /* Solar rooftop savings — v2.9: resolve through resolveCurrentHome so a
     rented home is found too (was: owned-properties lookup, silent miss). */
  const curProp = resolveCurrentHome(S);
  /* Rooftop solar belongs to the building, so living in one flat of it
     still saves the same money as living in the whole building did. */
  const solarHome = curProp && Array.isArray(curProp.upgrades) && curProp.upgrades.includes('solar') ? curProp
    : (S.housing.properties || []).find(pr => pr && (pr.units || []).some(u => u && u.id === curProp?.id)
        && Array.isArray(pr.upgrades) && pr.upgrades.includes('solar'));
  if (solarHome) {
    const solarSave = eraLocalCost(getCountry(S.country).monthlyBasket2026.utilities * 0.4, S.country, S.year);
    summary.income += solarSave;
    if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'Solar panels, money saved on electricity', amount: solarSave });
    d += solarSave;
  }

  /* Gam'iya (ROSCA) monthly contribution & lump-sum payout */
  if (S.gamiya && S.gamiya.active) {
    const gm = S.gamiya;
    gm.currentMonth += 1;
    if (gm.currentMonth === gm.slotMonth && !gm.receivedPot) {
      gm.receivedPot = true;
      summary.income += gm.potTotal;
      if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: `Gam'iya payout, ${gm.name}`, amount: gm.potTotal });
      d += gm.potTotal;
      S.money.lastGamiyaPayout={amount:gm.potTotal,country:S.country,at:S.year*12+S.month,name:gm.name,narrated:false};
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 8);
      recordJournal(S, `Payout day! Collected your full ${formatMoney(gm.potTotal, S.country)} lump sum from the ${gm.name}.`, 'milestone');
    }
    gm.paidTotal??=gm.monthlyContribution;gm.arrears??=0;gm.contributionHistory??=[];
    const sharePaid=avail()>=gm.monthlyContribution?gm.monthlyContribution:0;
    gm.contributionHistory.push({year:S.year,month:S.month,due:gm.monthlyContribution,paid:sharePaid});
    if (sharePaid>0) {
      gm.paidTotal+=sharePaid;
      summary.living += sharePaid;
      d -= sharePaid;
    } else {
      adjustCreditScore(S, -22);
      for (const fid of [...S.relations.friendIds, ...S.relations.siblingIds].slice(0, 3)) {
        const fp = S.people[fid];
        if (fp && fp.alive) rememberDeed(S, fp, 'broke_promise', `Missed monthly share in ${gm.name}.`, { trust: -15, respect: -14, resentment: 18 });
      }
      gm.arrears+=gm.monthlyContribution;
      recordJournal(S, `Missed your monthly ${gm.name} share, word spread quickly through the circle, hurting your reputation!`, 'relationship');
    }
    if (gm.currentMonth >= gm.totalMonths) {
      if(gm.arrears>0)S.money.loans.push({id:nextId(S,'circledebt'),label:'Unpaid savings circle shares',balance:gm.arrears,monthlyPayment:Math.ceil(gm.arrears/12),annualRate:0,remainingMonths:12,country:S.country,missedMonths:0});
      S.money.gamiyaHistory??=[];S.money.gamiyaHistory.push({...gm,endedYear:S.year,endedMonth:S.month});
      S.gamiya = null;
      if(!gm.arrears)adjustCreditScore(S, 12);
    }
  }

  /* Nursery / childcare bill for working parents (source anchors and
     conditions disclosed above childcareMonthlyCost) */
  const ccBill = childcareMonthlyCost(S);
  if (ccBill.total > 0) {
    summary.living += ccBill.total;
    d -= ccBill.total;
    S.money._childcareSettle = { amount: ccBill.total, kids: ccBill.kids };
  } else {
    S.money._childcareSettle = null;
  }

  /* Creator channel income, home-clinic fees, syndicate pension */
  if (S.creatorChannel && S.creatorChannel.monthlyIncomeLocal > 0) {
    summary.income += S.creatorChannel.monthlyIncomeLocal;
    if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'Creator channel income', amount: S.creatorChannel.monthlyIncomeLocal });
    d += S.creatorChannel.monthlyIncomeLocal;
  }
  /* v2.9: resolve through resolveCurrentHome so a rented home is found too
     (was: owned-properties lookup, silent miss for every renter). */
  const livedProp = resolveCurrentHome(S);
  if (livedProp && Array.isArray(livedProp.remodeledRooms) && livedProp.remodeledRooms.includes('private_clinic') &&
      S.education.degrees.some(dg => ['medicine', 'dentistry', 'pharmacy', 'law', 'engineering', 'architecture'].includes(dg))) {
    const clinicIncome = eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 36, S.country, S.year);
    summary.income += clinicIncome;
    if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'Private clinic income', amount: clinicIncome });
    d += clinicIncome;
  }
  if (S.country === 'egy' && S.syndicate?.registered && S.career.retired) {
    const synPen = eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * 0.45, S.country, S.year);
    summary.income += synPen;
    if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'Syndicate pension', amount: synPen });
    d += synPen;
  }

  /* Monthly insurance premiums & pet care */
  const cBasket = getCountry(S.country).monthlyBasket2026;
  let insTotal = 0;
  if (S.insurance?.health) insTotal += eraLocalCost(cBasket.foodAdult * 0.22, S.country, S.year);
  /* Batch13: once the player owns a home, home cover is per home
     (prop.insurance, charged in the settlement below) and this old
     flat line stops, so the same cover is never paid for twice. It
     remains only for a player who owns no home (contents cover). */
  if (S.insurance?.home && !(S.housing.properties || []).length) insTotal += eraLocalCost(cBasket.utilities * 0.28, S.country, S.year);
  if (insTotal > 0 && avail() >= insTotal) {
    summary.living += insTotal;
    d -= insTotal;
  }
  /* v325 — car insurance now bills per car from the cover tier and the
     car's real value (replacing the old flat basket share that charged the
     same for a Fiat and a Ferrari). Own bucket + own recap line, matching
     v324's service-charge pattern. GAME DESIGN, disclosed: if the month's
     cash can't cover the premium it is skipped (policy lapses that month)
     — the same forgiving pattern the health/home lines above use. */
  const autoInsMonth = monthlyAutoInsurancePremium(S);
  if (autoInsMonth > 0 && avail() >= autoInsMonth) {
    summary.autoIns += autoInsMonth;
    d -= autoInsMonth;
  }
  /* v325 — driving uninsured where third-party cover is compulsory carries
     a monthly checkpoint risk. GAME DESIGN, disclosed: 4% per month, fine
     era-scaled from the law row's 2026 USD anchor; a household chauffeur
     does not exempt the player here (the car is still uninsured — game
     call, keeps the rule readable). */
  const insLaw = carInsuranceLaw(S.country, S.year);
  /* v389a design call: at most one uninsured-driving checkpoint fine per calendar year (was a 4% monthly roll, 25+ per life). */
  if (insLaw.mandatory && (S.cars || []).length > 0 && getAutoInsuranceTier(S) === 'none' && S.lastUninsuredFineYear !== S.year && chance(S, 0.04)) {
    S.lastUninsuredFineYear = S.year;
    const fine = Math.max(1, Math.round(eraUsdCost(insLaw.fineUsd2026, S.country, S.year)));
    d -= fine;
    summary.autoIns += fine;
    S.autoInsFined = true;
    recordJournalCapped(S, 'uninsured_fine', [`Traffic checkpoint: fined ${formatMoney(fine, S.country)} for driving uninsured. ${carInsuranceLawSentence(S.country)}`, `Stopped at a checkpoint again, uninsured. Fined ${formatMoney(fine, S.country)}.`, `Another uninsured-driving fine: ${formatMoney(fine, S.country)}. The car is still not covered.`], 'money', 3);
  }
  /* Driving your own car with no valid licence carries the same kind of
     checkpoint risk. A chauffeur driving you is not you driving. The
     licence record itself (which country issued it) is Phase 4's to
     build; this only reads the valid/expiry record that exists. */
  const hasChauffeur = (S.housing.staff || []).some(s => s.roleKey === 'driver');
  const licenceValid = !!(S.drivingLicence?.valid && (S.drivingLicence.expiresYear == null || S.drivingLicence.expiresYear > S.year));
  if (!licenceValid && !hasChauffeur && (S.cars || []).some(c => !c.storedAbroad) && S.player.age >= 18 && S.lastUnlicensedFineYear !== S.year && chance(S, 0.04)) {
    S.lastUnlicensedFineYear = S.year;
    const fine = Math.max(1, Math.round(eraUsdCost(250, S.country, S.year)));
    d -= fine;
    summary.autoIns += fine;
    S.autoInsFined = true;
    recordJournalCapped(S, 'unlicensed_fine', [`Traffic checkpoint: fined ${formatMoney(fine, S.country)} for driving with no valid licence. The next step is the licence test: book it, pay the test fee, and pass the road test before driving again.`, `Stopped again with no valid licence. Fined ${formatMoney(fine, S.country)}. The car stays yours; driving it is the offence.`], 'money', 3);
  }
  if (S.pets && S.pets.length > 0) {
    const petCost = S.pets.reduce((sum, pt) => sum + Math.round(convertCurrency(pt.upkeepUsd || 25, 'usa', S.country, S.year)), 0);
    if (avail() >= petCost) {
      summary.living += petCost;
      d -= petCost;
    }
    if (S.month === 6) {
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + Math.min(6, S.pets.length * 2));
      S.player.vitals.stress = clamp(S.player.vitals.stress - 3);
    }
  }

  /* BNPL splits — same missed-payment chain as every other debt (D14) */
  const activeBnpl = [];
  for (const plan of S.bnplPlans) {
    if (plan.balanceRemaining == null) plan.balanceRemaining = Math.round(plan.monthlyPay * plan.monthsLeft);
    if (plan.missedMonths == null) plan.missedMonths = 0;
    if(plan.balanceRemaining<=0)continue;
    /* The plan's balance is its own country's money; household cash pays the converted amount. */
    const planCountry = stampRecordCountry(S, plan);
    const splitDue=Math.min(plan.balanceRemaining,plan.monthlyPay);
    const splitHousehold = householdAmount(S, splitDue, planCountry);
    if (avail() >= splitHousehold) {
      summary.debt += splitHousehold;
      d -= splitHousehold;
      plan.balanceRemaining = Math.max(0, plan.balanceRemaining - splitDue);
      plan.monthsLeft -= 1;
      plan.missedMonths = 0;
      if(plan.balanceRemaining>0){plan.monthsLeft=Math.max(1,plan.monthsLeft);activeBnpl.push(plan);}
    } else {
      plan.missedMonths += 1;
      const fee = Math.max(10, Math.round(plan.monthlyPay * 0.10));
      plan.balanceRemaining = Math.round(plan.balanceRemaining + fee);
      recordLedgerEntry(S, householdAmount(S, fee, planCountry), `Late fee on ${plan.label} (miss ${plan.missedMonths})`, 'debt', 'bnpl', householdAmount(S, plan.balanceRemaining, planCountry));
      adjustCreditScore(S, -12);
      if (plan.missedMonths === 2) {
        debtMissedWarning(S, `missed_bnpl_${plan.id}`, `Second Missed BNPL Split, ${plan.label}`,
          `You have missed two ${plan.label} splits. One more and the plan is cancelled and the balance sent to collections as a loan.`);
      } else if (plan.missedMonths >= 3) {
        S.money.loans.push({ id: nextId(S, 'loan'), label: `Cancelled BNPL balance: ${plan.label}`, balance: plan.balanceRemaining, monthlyPayment: Math.max(10, Math.round(plan.balanceRemaining / 12)), annualRate: 0.24, remainingMonths: 12, country: planCountry, missedMonths: 0 });
        recordJournal(S, `${plan.label} was cancelled after 3 missed splits. The remaining ${formatMoney(plan.balanceRemaining, planCountry)} became a collections loan.`, 'money');
        continue;
      }
      activeBnpl.push(plan);
    }
  }
  S.bnplPlans = activeBnpl;

  /* Credit cards — interest is now a ledger line (was a silent balance
     mutation); a missed minimum runs the same fee/score/warning/limit-cut
     chain as every other debt. */
  for (const cc of S.creditCards) {
    if (cc.balance > 0) {
      const cardCountry = stampRecordCountry(S, cc);
      const interest = Math.round(cc.balance * ((cc.apr || 0.24) / 12));
      if (interest > 0) {
        cc.balance += interest;
        recordLedgerEntry(S, householdAmount(S, interest, cardCountry), `Card interest (${cc.name})`, 'debt', 'card', householdAmount(S, cc.balance, cardCountry));
      }
      const minDue = Math.min(cc.balance,Math.max(10, Math.round(cc.balance * 0.05)));
      const minHousehold = householdAmount(S, minDue, cardCountry);
      if (cc.missedMonths == null) cc.missedMonths = 0;
      if (avail() >= minHousehold) {
        summary.debt += minHousehold;
        d -= minHousehold;
        cc.balance = Math.max(0, cc.balance - minDue);
        cc.missedMonths = 0;
        if (cc.balance === 0) adjustCreditScore(S, 8);
      } else {
        cc.missedMonths += 1;
        const fee = Math.max(25, Math.round(cc.balance * 0.05));
        cc.balance = Math.round(cc.balance + fee);
        recordLedgerEntry(S, householdAmount(S, fee, cardCountry), `Late fee on ${cc.name} (miss ${cc.missedMonths})`, 'debt', 'card', householdAmount(S, cc.balance, cardCountry));
        adjustCreditScore(S, -15);
        if (cc.missedMonths === 2) {
          debtMissedWarning(S, `missed_card_${cc.id}`, `Second Missed Card Payment. ${cc.name}`,
            `You have missed two minimum payments on ${cc.name}. One more and the bank cuts your limit and raises your APR.`);
        } else if (cc.missedMonths >= 3 && !cc.limitCutApplied) {
          cc.limitCutApplied = true;
          cc.limit = Math.max(100, Math.round(cc.limit * 0.5));
          cc.apr = Math.round(((cc.apr || 0.24) + 0.06) * 1000) / 1000;
          cc.missedMonths = 0;
          adjustCreditScore(S, -20);
          recordJournal(S, `After 3 missed minimums, ${cc.name} cut your limit to ${formatMoney(cc.limit, cardCountry)} and raised your APR to ${Math.round(cc.apr * 100)}% (penalty APR).`, 'money');
        }
      }
    }
  }
  return d;
}

/* Settle one adult month (18+ ONLY) — transparent, penny-exact, zero ghost charges */
/* v2.48 — the bank you chose matters. Every BANKS row carries its own
   savingsRate (a real field, previously written but never read: switching
   banks only changed the name string). The bank's rate is read as a FACTOR
   against the country's policy anchor, never as an absolute rate:
   factor = the bank's own rate / the mean rate of banks available in the
   country that year, clamped to [0.6, 1.4]. DESIGN CALL (game balance, not
   a real-world figure): the clamp keeps a bank choice meaningful (±40%)
   without letting it overpower the era's inflation regime, and dividing by
   the country mean keeps each country's average saver exactly where the
   old policy-only rate put them. */
export function bankRateFactorFor(S, bank) {
  const banks = getBanksFor(S.country, S.year);
  if (!bank || !banks.length) return 1;
  const mean = banks.reduce((a, b) => a + (Number(b.savingsRate) || 0), 0) / banks.length;
  if (!(mean > 0)) return 1;
  return Math.max(0.6, Math.min(1.4, (Number(bank.savingsRate) || mean) / mean));
}
export function bankRateFactor(S) {
  const banks = getBanksFor(S.country, S.year);
  /* Prefer the name (what the player sees and switches); the id is only a
     fallback, so a save whose two fields disagree follows the visible one. */
  const mine = banks.find(b => b.name === S.money.bankName) || banks.find(b => b.id === S.money.bankId);
  return bankRateFactorFor(S, mine);
}

/* What a given bank actually pays on savings this year, policy anchor,
   bank factor and world shift all in — the one number the Bank tab shows
   per bank, so the button and the settlement can never disagree. */
export function bankEffectiveCdRate(S, termYears = 1) {
  const rates = eraDepositRates(S.country, S.year);
  const base = termYears >= 3 ? rates.cd3Yr : rates.cd1Yr;
  return Math.max(0.001, base * bankRateFactor(S) + (worldEventEffects(S, S.country).rateShift || 0));
}
/* THE RATE THIS PLAYER'S SAVINGS EARN, the one the monthly settlement pays: the era's deposit rate, the player's own bank's factor and
   the world shift. The Finance panel prints this; it used to print the policy rate x 0.6, which no settlement ever paid. */
export function playerSavingsRate(S) {
  const rates = eraDepositRates(S.country, S.year);
  return Math.max(0.001, rates.savings * bankRateFactor(S) + (worldEventEffects(S, S.country).rateShift || 0));
}
export function bankEffectiveSavingsRate(S, bank) {
  const rates = eraDepositRates(S.country, S.year);
  return Math.max(0.001, rates.savings * bankRateFactorFor(S, bank) + (worldEventEffects(S, S.country).rateShift || 0));
}

/* The cause chain behind this month's savings yield, for the Finance tab's
   "what this rate is made of". */
export function savingsRateCauseRows(S) {
  const rates = eraDepositRates(S.country, S.year);
  const wShift = worldEventEffects(S, S.country).rateShift || 0;
  const factor = bankRateFactor(S);
  const apy = Math.max(0.001, rates.savings * factor + wShift);
  const rows = [];
  rows.push({ label: 'The era', detail: `${S.year}: the savings rate across the country is ${(rates.savings * 100).toFixed(1)}% a year.` });
  rows.push({ label: S.money.bankName || 'Your bank', detail: factor === 1 ? 'Pays the country average. No better, no worse.' : factor > 1 ? `Pays ${Math.round((factor - 1) * 100)}% more than the country average.` : `Pays ${Math.round((1 - factor) * 100)}% less than the country average.` });
  if (wShift) rows.push({ label: 'World events', detail: `${wShift > 0 ? '+' : ''}${(wShift * 100).toFixed(1)} points from what is happening in the world this year.` });
  rows.push({ label: 'Your rate', detail: `${(apy * 100).toFixed(2)}% a year, paid monthly.${S.money.savings > 0 ? ` On ${formatMoney(S.money.savings, S.country)} saved that is about ${aboutMoney(Math.round(S.money.savings * apy / 12), S.country)} a month.` : ''}` });
  return rows;
}

/* v674i - THE TAX LINE LEADS WITH THE SHOP. The tax label is a sentence ("... Band tops are adjusted for the era."), so putting
   ", Hawaa Specialty (5/1999)" after it read as a trailing clause of that sentence. The shop and the month lead the line and the
   sentence follows a colon, so the shop name sits on its own however long the tax label grows. */
export function businessTaxLineLabel(pl, month, year, note = '') {
  return `${pl.name} (${month}/${year}): ${pl.taxLabel}${note}`;
}

/* v676ai - EVERY REVENUE LINE SAYS WHERE IT CAME FROM. One shop's name carried no place while its siblings carried Manchester,
   Edinburgh and Alexandria, so one line in five read "Business revenue: Hawaa Specialty" and the player could not tell which shop
   it was. The label names the city when the shop's own name does not, and leaves a name that already carries it alone. */
function revenueName(biz) {
  const name = String((biz && biz.name) || '');
  const city = String((biz && biz.city) || '').trim();
  if (!name || !city) return name;
  if (name.toLowerCase().includes(city.toLowerCase())) return name;
  return `${name}, ${city}`;
}
/* v676q - the settlement's cash rows are tagged (schema.runSettlementLedger); this is the only caller that opens it. */
/* Standing hardship (going without at the credit limit, a crowded home,
   repeated eviction, being in the red) is ONE condition counted by several
   settlement blocks. It bites hard on the way down but it has a floor, the
   same way the credit-limit health hit stops at 35: people adapt, family
   covers the basics, and the same poverty must not be charged again every
   month until happiness is 0 and stress is 100 for good (measured before
   this: a jobless poor adult reached happiness 0 / stress 100 within
   36 months in all 18 countries, in 1970, 1990, 2010 and 2026 alike).
   Events, bereavement and illness can still push past the floor; only the
   standing-hardship drain stops there. When the hardship lifts, happiness
   recovers toward a resting 50, mirroring the stress recovery to 40. */
export const HARDSHIP_HAPPINESS_FLOOR = 25;
export const HARDSHIP_STRESS_CEILING = 85;
export const HAPPINESS_RESTING = 50;
/* The other end of the same adaptation: a high stretch settles. Played
   before this (18 countries, born 1990, middle family, answering cards):
   happiness sat at 90+ for 41% of adult months, in runs up to 334 months,
   because every boost stacked and nothing ever faded. Above 70 happiness
   now eases 1 a month (2 above 90) back toward 70 — fresh joys still lift
   it, a wedding or a promotion still shows for a year or more, but no
   boost is permanent and 100 is a peak, not a resting state. */
export const HAPPINESS_HIGH_SETTLE = 70;
/* The resting level is the player's own life, not one number for everyone:
   a flat 50 left 10 of 17 played lives sitting at exactly 50 at age 70.
   Work, a close marriage, living children lift it; poor health and a
   distant marriage lower it. Recovery climbs toward it and the settle
   line sits 20 above it, so a good life rests higher and keeps its peaks
   longer, and losing the job or the spouse moves the resting level. */
export function happinessRestingFor(S) {
  let resting = HAPPINESS_RESTING;
  if (S.career?.employed || S.career?.retired) resting += 3;
  const spouseId = (S.relations?.spouseIds || [])[0] || S.marriage?.spouseId;
  const spouse = spouseId ? S.people?.[spouseId] : null;
  if (spouse && spouse.alive !== false) {
    const aff = Number(spouse.rel?.affection ?? 50);
    resting += aff >= 70 ? 5 : aff >= 40 ? 2 : -3;
  }
  if ((S.relations?.childIds || []).some(id => S.people?.[id]?.alive)) resting += 2;
  /* Only severe frailty lowers it: the hardship health floor is 35, and
     poverty must not be charged twice through the resting level. */
  if ((Number(S.player?.vitals?.health) || 0) < 25) resting -= 5;
  return Math.max(42, Math.min(62, resting));
}
export function hardshipHappinessHit(S, hit, floor = HARDSHIP_HAPPINESS_FLOOR) {
  const h = Number(S.player.vitals.happiness) || 0;
  if (h > floor) S.player.vitals.happiness = Math.max(floor, clamp(h - hit));
}
export function hardshipStressHit(S, hit) {
  const s = Number(S.player.vitals.stress) || 0;
  if (s < HARDSHIP_STRESS_CEILING) S.player.vitals.stress = Math.min(HARDSHIP_STRESS_CEILING, clamp(s + hit));
}
export function settleHouseholdMonth(S) { return runSettlementLedger(() => settleHouseholdMonthRows(S)); }
function settleHouseholdMonthRows(S) {
  reviewPersonalReceivables(S);
  if(S)reconcilePlayerLease(S);
  /* v2.15 W3 — the monthly settlement refills social energy. Placed
     before the under-18 early return, so the refill is the settlement's
     own job, not an adult-only afterthought (childhood turns refill in
     gameLoop's yearly branch, which has no monthly settlement). */
  if (S) refillSocialEnergy(S); /* v2.15 W3 */
  if (!S || S.player.age < 18) return;

  /* P4(a) - THE RENT EACH LET HOME IS CHARGING AS THE MONTH OPENS, taken before this settlement rewrites valueInPlayerMoney from nativeValue
     and the market rent moves with it. A lease from an older save that carries no signed rent is frozen at this figure, so the rent
     the player was being charged last month is the rent the lease holds - not the market figure this month's turn happens to price. */
  migrateBuildingUnits(S); /* a building from an old save becomes its flats before any rent is read */
  const rentInForceOpen = new Map();
  for (const p of allLettableHomes(S)) {
    if (!p || !p.rentedOut || p.tenantMode === 'short_term') continue;
    rentInForceOpen.set(p.id, Math.round(effectiveMonthlyRentNative(S, p)));
  }

  const cObj = getCountry(S.country);
  const summary = { income: 0, tax: 0, housing: 0, living: 0, debt: 0, support: 0, net: 0, incomeParts: [], payrollDeductions: 0, businessTax: 0, service: 0, autoIns: 0, carFuel: 0, bizLiving: 0, propTax: 0, propIns: 0 };
  let netDelta = 0;
  /* v2.15 W2 — this month's pension amounts, captured in §1 from the
     pay that actually landed and accrued into the pot at the end of
     the settlement (see the block after the v2.14 manager tick). */
  let pensionAccrual = null;
  /* v2.15 W4 — what the world is doing to this country's money this
     month (1 / 0 when nothing is active, so the settlement is untouched
     in quiet years). Read once here, used by salary (§1), business (§3)
     and savings (§7) below. */
  const wEff = worldEventEffects(S, S.country);
  /* v2.7 — every income line names its source in plain words. addIncome is
     the only way income enters the summary: the label is what the monthly
     statement and the ledger show, so a schoolboy never sees a bare
     "salary" and no amount ever arrives from nowhere. */
  const addIncome = (amt, label) => {
    const a = Math.round(Number(amt) || 0);
    if (a <= 0) return 0;
    summary.income += a;
    summary.incomeParts.push({ label, amount: a });
    return a;
  };

  /* 1. EMPLOYMENT SALARY — paid only while the player may legally work.
     Undocumented / grace-period players earn NO salary this month (the visa
     tick pays only informal hustle cash); the fact is journalled once until
     status is valid again. */
  const legallyEmployed = canLegallyEarnSalary(S);
  if (!legallyEmployed && (S.career.employed || S.career.business) && !S.money._salaryWithheldNoted) {
    S.money._salaryWithheldNoted = true;
    recordJournal(S, `With no permission to work in ${cObj.name}, your employer cannot pay you this month. Pay is kept back until your papers are fixed.`, 'visa');
  }
  if (legallyEmployed) S.money._salaryWithheldNoted = false;
  /* v2.47 — the same rule, said plainly for companies: while undocumented
     the businesses below settle NOTHING (no revenue, no costs) — say so
     once per lapse instead of freezing them silently. */
  const liveBizCount = (S.career.businesses || []).filter(b => b && !b.dead).length;
  if (!legallyEmployed && liveBizCount > 0 && !S.money._bizFrozenNoted) {
    S.money._bizFrozenNoted = true;
    recordJournal(S, `Your ${liveBizCount === 1 ? 'company is' : `${liveBizCount} companies are`} frozen: with no valid status in ${cObj.name} they cannot legally trade, so there are no sales and no running costs until your papers are fixed.`, 'visa');
  }
  if (legallyEmployed) S.money._bizFrozenNoted = false;
  if (legallyEmployed && S.career.employed && S.career.job) {
    const job = S.career.job;
    /* A dated statutory minimum wage (see STATUTORY_MIN_WAGE_ROWS) lifts any
       saved job paid below it. Only dated legal rows trigger this; the
       game-indexed extension past the last row does not rewrite saved jobs. */
    {
      const need = jobLegalFloorGross(S.country, S.year, S.month, job);
      if (need > 0 && Number(job.monthlyGross) < need) {
        job.monthlyGross = need;
        recordJournal(S, `The legal minimum wage now applies to your job, and your pay was raised to ${formatMoney(need, S.country)} a month.`, 'money');
      }
    }
    /* v2.8: overtime pays the REAL per-country overtime rate (20 extra hours
       at that country's multiplier on the hourly rate) — not a flat +15%
       for every job in every country. computeOvertimePay is the one source. */
    const duty=flyingDutyStatus(S);
    if(duty.grounded&&!job.groundedNoted){job.groundedNoted=true;recordJournal(S,'Flying duties suspended: renew the overdue medical and simulator checks under Train & Licences. Your employer puts you on temporary ground duty at 50% base pay, with no flying overtime.','career');}
    if(!duty.grounded)job.groundedNoted=false;
    const overtimeGross = !duty.grounded&&job.workMode === 'overtime' ? computeOvertimePay(job, S.country) : 0;
    /* v2.15 W4 — a world event moves pay while it lasts: a crisis cuts it,
       an oil boom lifts it. The payslip still runs on the adjusted gross,
       so tax and social insurance follow the real pay. */
    const salaryMult = payMultiplierFor(S, job); /* v3.4: sector exposure scales the event cut */
    const gross = Math.round((job.monthlyGross*duty.payFraction + overtimeGross) * salaryMult);
    const isCit = isCitizenOrPermanentInCurrentCountry(S);
    const pay = computeMonthlyNetPay(gross, S.country, S.year, isCit, egyptHouseholdFor(S));

    /* A sponsor who pays late owes the money; it does not vanish. The
       missed net pay is kept as wage arrears on the career record and is
       paid as back-pay in the next month the sponsor does pay, or in the
       final settlement when the job ends. A paper ("ghost") sponsor with a
       real employer named on the job is the trap made visible: the permit
       names one sponsor and the work is for another, so no wage is paid
       until the sponsor is transferred. */
    let paidThisMonth = true;
    if (S.legal.residency.kind === 'gulf_iqama' && S.legal.residency.sponsorArchetype) {
      const arch = GULF_SPONSOR_ARCHETYPES[S.legal.residency.sponsorArchetype];
      const ghostTrap = S.legal.residency.sponsorArchetype === 'ghost' && S.legal.residency.sponsorName && job.employer !== S.legal.residency.sponsorName;
      S.career.wageArrears ??= { amount: 0, months: 0, employer: job.employer, country: S.country };
      /* One missed wage per month, however many times the month is
         settled or the card is read: the month key makes it idempotent,
         and a month already recorded as missed stays missed. */
      const arrearsMonthKey = `${S.year}-${S.month}-${job.employer}`;
      const alreadyMissed = S.career.wageArrears.lastMonthKey === arrearsMonthKey;
      if (arch && (alreadyMissed || ghostTrap || rand(S) > arch.paysOnTimeChance)) {
        paidThisMonth = false;
        if (!alreadyMissed) {
        S.player.vitals.stress = clamp(S.player.vitals.stress + 7);
        S.career.wageArrears.lastMonthKey = arrearsMonthKey;
        S.career.wageArrears.amount += Math.max(0, pay.net);
        S.career.wageArrears.months += 1;
        S.career.wageArrears.employer = job.employer;
        S.career.wageArrears.country = S.country;
        if (ghostTrap) {
          recordJournalCapped(S, 'ghost_sponsor_no_pay', [`No wage was paid. Your permit sponsor is ${S.legal.residency.sponsorName}, a paper sponsor, and you work for ${job.employer}. Until the sponsor is transferred to ${job.employer}, the wage stays owed: ${formatMoney(S.career.wageArrears.amount, S.country)} so far.`], 'visa', 1);
        } else {
          /* A sponsor who keeps missing pay is a new money fact every
             month, so the line is never silenced; the saying rotates
             (and names the month) so a fourth missed wage does not read
             as the first one copied. Figures stay exact every time. */
          const owedNow = formatMoney(pay.net, S.country);
          const owedAll = formatMoney(S.career.wageArrears.amount, S.country);
          const owedMonths = S.career.wageArrears.months;
          const monthWord = `${owedMonths} month${owedMonths === 1 ? '' : 's'}`;
          const monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Math.min(11, Math.max(0, (S.month || 1) - 1))];
          const said = S.career.wageMissedSayings || 0;
          S.career.wageMissedSayings = said + 1;
          recordJournal(S, [
            `${job.employer} did not pay this month. ${owedNow} is owed to you now, ${owedAll} in all over ${monthWord}. HR promised "next week."`,
            `Payday came with nothing from ${job.employer}. ${owedNow} is now owed to you; ${owedAll} in all over ${monthWord}. HR said the money is coming.`,
            `No ${monthName} wage from ${job.employer}. ${owedNow} joins what you are owed: ${owedAll} in all over ${monthWord}.`,
            `${job.employer} kept this month's wage back again. ${owedNow} is owed to you now, ${owedAll} in all over ${monthWord}.`,
          ][said % 4], 'money');
        }
        }
      }
    }

    if (paidThisMonth && pay.net > 0) {
      /* v2.15 W4 — the ledger line says so plainly when pay is cut or
         lifted by a world event, naming the event. */
      /* v2.29 copy: plural-aware event phrasing (was "while A, B lasts") */
      const salaryNote = salaryMult !== 1
        ? (wEff.activeNames.length <= 1
          ? `, pay at ${payPercentFor(S, job)}% while ${listPhrase(wEff.activeNames)} lasts${crisisExposureNote(wEff.salary, job.track)}`
          : `, pay at ${payPercentFor(S, job)}% while these world events last: ${listPhrase(wEff.activeNames)}${crisisExposureNote(wEff.salary, job.track)}`)
        : '';
      netDelta += addIncome(pay.net, `Pay from ${job.employer}, where you work as ${job.title}${duty.grounded?', on ground duty at half base pay':''}${salaryNote}`);
      if ((S.career.wageArrears?.amount || 0) > 0 && S.career.wageArrears.employer === job.employer) {
        const backPay = S.career.wageArrears.amount;
        const owedMonths = S.career.wageArrears.months;
        netDelta += addIncome(backPay, `Back-pay from ${job.employer}, wages owed for ${owedMonths} late month${owedMonths === 1 ? '' : 's'}`);
        /* Same rotation as the missed-wage line above: back-pay is a
           money fact every time it lands, said a different way. */
        const backSayings = S.career.wageBackPaySayings || 0;
        S.career.wageBackPaySayings = backSayings + 1;
        const backMonthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Math.min(11, Math.max(0, (S.month || 1) - 1))];
        recordJournal(S, [
          `${job.employer} paid the wages it owed: ${formatMoney(backPay, S.country)} of back-pay for ${owedMonths} late month${owedMonths === 1 ? '' : 's'}, on top of this month's pay.`,
          `The owed wages from ${job.employer} finally landed: ${formatMoney(backPay, S.country)} of back-pay for ${owedMonths} late month${owedMonths === 1 ? '' : 's'}, on top of this month's pay.`,
          `${job.employer} cleared what it owed you in ${backMonthName}: ${formatMoney(backPay, S.country)} of back-pay for ${owedMonths} late month${owedMonths === 1 ? '' : 's'}, on top of this month's pay.`,
          `Back-pay at last from ${job.employer}: ${formatMoney(backPay, S.country)} for ${owedMonths} late month${owedMonths === 1 ? '' : 's'}, paid with this month's wage.`,
        ][backSayings % 4], 'money');
        S.career.wageArrears = { amount: 0, months: 0, employer: job.employer, country: S.country };
      }
      summary.tax += (pay.incomeTax + pay.socialSecurity);
      summary.payrollDeductions += (pay.incomeTax + pay.socialSecurity);
      /* v2.15 W2 — pension: this month's contribution is taken from the
         payslip of the pay that actually landed (gross after any
         world-event pay move), so the pot never records money that was
         not paid. Accrued into the pot at the end of the settlement. */
      pensionAccrual = pensionSlipFor(gross, S.country, S.year, isCit, egyptHouseholdFor(S));
    }
  }

  /* 2. MILITARY CONSCRIPTION STIPEND */
  if (S.legal.military.status === 'active_duty') {
    const stip = eraSalary(cObj.conscription?.monthlyStipend2026 || 2500, S.country, S.year);
    netDelta += addIncome(stip, 'Army service pay');
  }

  /* v2.11 W1 — per-business P&L lines collected here so the apply stage
     below can post them as THREE separate ledger lines per business
     (revenue in, costs out, tax out) instead of burying costs in the
     one monthly living lump. */
  let bizSettleCosts = 0;
  let bizSettlePLs = [];
  /* v652 - each settled P&L keeps the book it was made in, so the line that posts it can convert it where it is posted. */
  const plBook = new WeakMap();
  /* Severance already paid out of personal cash by W2's fireAllStaff
     during a miss-3 closure (its own ledger lines, moved at once) —
     kept out of the generic debt lump below so it is never paid twice. */
  let bizSettleSeverancePaid = 0;

  /* 3. SMALL BUSINESS MONTHLY P&L (v2.11 W1) — every business pays its
     own P&L into the ledger, REAL (Verdant's P&L is fake: its
     restaurant's -$115k/yr and Pawn Shop's $7k/mo running costs NEVER
     hit personal cash — ours do, every pound of revenue, rent, wages,
     other costs and tax):
       revenue in (its own income line, naming the business),
       costs out (rent + wages + other, broken out in the label),
       tax out (the country's own income-tax brackets on profit).
     Net = revenue - costs - tax, and the profit that lands is NET of
     tax (landing it gross, untaxed, was a bug). A business losing money
     for months in a row is tracked in monthsLosing; a month the
     household cannot cover runs the debt chain — miss 1 -> late fee
     capitalised into biz.debtLocal, miss 2 -> warning scene,
     miss 3 -> closure/repossession (salvage paid, staff fired).
     Business profit is paid only while the player may legally work,
     like salary (see §1). */
  if (legallyEmployed) {
    migrateBusinesses(S);
    for (const biz of [...(S.career.businesses || [])]) {
      /* v2.15 W4 — the world-event revenue factor goes in as the one
         multiplier input; businessMonthly.js does nothing else with it. */
      /* v2.17 W2 — a dead business settles nothing (the fold returns a
         zero P&L anyway; this only avoids noise in the settlement). */
      if (biz.dead) continue;
      if(biz.estateTrust){if(S.player.age<18)continue;delete biz.estateTrust;}
      /* v577 - REPATRIATION IS WHERE THE RATE BITES. A business abroad keeps its books in its own money; what reaches this
         household is that month's net converted at the year's rate. The rate and the conversion are printed on the line
         where the money lands, so an exchange gain or loss is a visible number and not a silent adjustment. */
      const bookCur = biz.figuresCurrency || biz.country || S.country;
      const fxRate = bookCur === S.country ? 1 : convertCurrency(1, bookCur, S.country, S.year);
      const toHome = v => bookCur === S.country ? v : Math.round(convertCurrency(v, bookCur, S.country, S.year));
      const curCode = (c) => { try { return getCountry(c).currency; } catch (_) { return String(c || '').toUpperCase(); } };
      const noteRepatriation = (amountBook, homePosted) => {
        if (bookCur === S.country || !amountBook) return;
        /* v652 - THE SENTENCE PRINTS WHAT THE CASH DID. The month is posted line by line, each converted and rounded on
           its own, so the home total is the sum of those lines and can sit a unit away from converting the net once.
           The caller passes that sum; converting the net here is only the fallback. */
        const home = homePosted !== undefined ? homePosted : Math.round(convertCurrency(amountBook, bookCur, S.country, S.year));
        /* v676c - A SHOP'S MONTH IS BUSINESS REPORTING, NOT A MOMENT IN HIS LIFE (parent ruling, 5 Dec 2026). The remittance
           used to be a journal line, one per month per branch, each with Cherish/Proud/Regret under it, so a 12,965 EGP loss
           asked him how he felt about a ledger. It now lives on the month it belongs to: the shop's own Months list prints
           the book figure and the rate beside that month's net, which already names what reached the household. */
        if (pl) pl.remittance = { home, book: amountBook, bookCur, homeCur: S.country, fx: fxRate };
      };
      const rateNote = v => bookCur === S.country ? '' : ` (${formatMoney(v, bookCur)} at ${fxRate.toFixed(4)})`;
      /* A BOOK FIGURE ON A HOUSEHOLD LINE IS CONVERTED AND SAYS SO. The business's debt is kept in its own book money; the unpaid-bills
         ledger lines and the debt warnings printed that number under the household's label (5,933 GBP read "5,933 EGP"). */
      const homeText = v => bookCur === S.country ? formatMoney(v, S.country) : `${formatMoney(toHome(v), S.country)} (${formatMoney(v, bookCur)} at ${fxRate.toFixed(4)} ${curCode(S.country)} to the ${curCode(bookCur)})`;
      const pl = computeBusinessMonthFull(S, biz, { worldRevenueMult: wEff.businessRevenue });
      plBook.set(pl, { bookCur, fxRate, toHome });
      /* v493 — a construction company trades through its own account: revenue, wages, rent and tax settle into the
         company's cash, not the household's, so the same month is never charged to both books. A month the account
         cannot cover becomes arrears on the site card, not a personal bill. */
      if (isConstructionCompany(biz)) {
        ensureConstruction(S, biz);
        tickCompanyMonth(S, biz, pl);
        biz.monthsLosing = pl.net >= 0 ? 0 : (biz.monthsLosing || 0) + 1;
        /* v576 - the company's month has settled into its own account; now ask whether that account could carry it. */
        checkFundingAfterMonth(S, biz, pl);
      } else if (pl.net >= 0) {
        biz.monthsLosing = 0;
        /* v578 - THE SHELF IS PAID FOR BEFORE THE HOUSEHOLD IS. A shop that is trading keeps what it needs to restock out of
           the month it has just had, and only the rest reaches this household. pl.shelfPaidFromMonth is what the engine
           bought stock with; it is read here, once, and the line says so on the money screen, so the month and the shelf
           cannot disagree about where the money went. */
        const keptForStock = Math.max(0, Math.min(Math.round(Number(pl.net) || 0), Math.round(Number(pl.shelfPaidFromMonth) || 0)));
        const toHousehold = Math.round(Number(pl.net) || 0) - keptForStock;
        pl.householdPaid = toHousehold;
        netDelta += toHome(toHousehold);
        noteRepatriation(toHousehold, toHome(pl.revenue) - toHome(pl.costs) - toHome(pl.tax));
        if (keptForStock > 0) {
          recordLedgerEntry(S, -toHome(keptForStock), `Kept in the shop for stock, ${biz.name}`, 'business', 'business', 0);
          recordJournal(S, `${biz.name} kept ${formatMoney(keptForStock, bookCur)} of the month to fill its shelf, and ${formatMoney(toHousehold, bookCur)} came home.`, 'money');
        }
        /* 0178: repayBusinessDebtFromMonth takes its cap in household money now, so the book profit is converted at the boundary */
        const debtFirst=repayBusinessDebtFromMonth(S,biz,summary,netDelta,toHome(toHousehold));netDelta=debtFirst.netDelta;pl.debtRepaid=debtFirst.repaid;
        const distributable=Math.max(0,toHousehold-debtFirst.repaid);pl.distributable=distributable;const retained=Math.round(distributable*(biz.familyRetention||0));if(retained>0){biz.retainedCash=(biz.retainedCash||0)+retained;netDelta-=retained;summary.living+=retained;summary.bizLiving+=retained;pl.familyRetained=retained;}
        const investorPct=biz.tech?.investorShare??biz.enterprise?.investorShare??null;pl.investorDistribution=investorPct==null?Math.round((pl.investorDistribution||0)*(distributable-retained)/Math.max(1,pl.net)):Math.round((distributable-retained)*investorPct/100);
        const familyPool=distributable-retained;for(const co of biz.familyCoOwners||[]){const distribution=Math.round(familyPool*co.equityPercent/100),person=S.people[co.personId];netDelta-=distribution;summary.living+=distribution;summary.bizLiving+=distribution;if(person){person.career??={};person.career.savingsLocal=(person.career.savingsLocal||0)+convertCurrency(distribution,S.country,person.residenceCountry||S.country,S.year);}recordLedgerEntry(S,-distribution,'Family company share of profit paid to owners','family','business',0);}
        const formerShares=(biz.divorceCoOwners||[]).reduce((n,c)=>n+(c.equityPercent||0),0);
        if(formerShares>0){const distribution=Math.round(familyPool*formerShares/100);netDelta-=distribution;summary.living+=distribution;summary.bizLiving+=distribution;for(const co of biz.divorceCoOwners){const person=S.people[co.personId];if(person){person.career??={};person.career.savingsLocal=(person.career.savingsLocal||0)+convertCurrency(distribution*(co.equityPercent/formerShares),S.country,person.residenceCountry||S.country,S.year);}}recordLedgerEntry(S,-distribution,'Divorce business co-owner profit distribution','family','business',0);}
        pl.coOwnerDistribution=Math.round(familyPool*formerShares/100)+(biz.familyCoOwners||[]).reduce((n,c)=>n+Math.round(familyPool*c.equityPercent/100),0);pl.ownerCash=familyPool-pl.coOwnerDistribution-(pl.investorDistribution||0);
        if(pl.investorDistribution>0){netDelta-=pl.investorDistribution;summary.living+=pl.investorDistribution;summary.bizLiving+=pl.investorDistribution;recordLedgerEntry(S,-pl.investorDistribution,`Startup investor profit share. ${biz.name}`,'business','business',0);}
        addIncome(toHome(pl.revenue), `Money taken in by the business: ${revenueName(biz)}${rateNote(pl.revenue)}`);
        /* v225 - THE HOUSEHOLD'S BOOK IS HOME MONEY. This branch added the month's costs in the business's own money while the
           line above it added its revenue converted, so a profitable business abroad charged pounds to an Egyptian household
           and the statement had to invent a balancing line to reach the cash. The losing branch (:1268) always converted;
           this one now does too. */
        summary.living += toHome(pl.costs);
        summary.bizLiving += toHome(pl.costs);
        /* v676q2 - THE BUSINESS TAX LINE IS THE TAX THAT WAS POSTED. This branch added the shop's tax to the buckets in the
           shop's own money while the ledger line below converts it (bk.toHome(pl.tax)), so a UK shop's 617 and 717 GBP printed
           as 1,334 EGP on a statement that charged 7,053 for the same two shops, and the slip's balancing line silently carried
           the 5,719 difference (7/1998: "Business income tax -2,976", "Other settled items -5,719", 8,695 charged). The losing
           branch below already converts, for the same reason v225 gives there. The printed line now reads the amount the row
           posted, so the statement's tax line and the money that left his account are one figure. */
        summary.tax += toHome(pl.tax);
        summary.businessTax += toHome(pl.tax);
        bizSettleCosts += toHome(pl.costs);
        bizSettlePLs.push(pl);
        /* v2.20 I3 — a profitable month pays its old debt from its own
           profit first. Misses reset only when the debt is gone (the
           helper does it); a profitable month with debt still standing
           keeps its miss count — the old unconditional reset hid the
           debt ("14,294 owed, 0 missed months"). */
        if((biz.debtLocal||0)<=0)biz.misses=0;
      } else if (biz.tech) {
        /* v576 - A STARTUP'S MONEY IS ITS RESERVE. Its month's loss comes out of the reserve; the part the reserve cannot
           cover is not quietly taken out of his own cash, because funding it is his choice and it is made on the startup's
           own screen. That unpaid part is recorded against the startup and the warning ladder runs. */
        biz.monthsLosing = (biz.monthsLosing || 0) + 1;
        const unfunded = Math.max(0, Math.round(-pl.net - (pl.fundingUsed || 0)));
        netDelta += toHome(pl.revenue);
        addIncome(toHome(pl.revenue), `Money taken in by the business: ${revenueName(biz)}${rateNote(pl.revenue)}`);
        /* v624 - THE MONTH IS PAID ONCE. This used to hand every startup P&L to bizSettlePLs, which the month then
           charges to the household as "Business costs" and business tax, while the reserve paid the same loss through
           fundingUsed: a funded startup paid its month twice. A month the reserve paid anything from is the reserve's
           month and does not reach the household; whatever the reserve could not cover is arrears on the startup
           (v576), never a second household bill. An unfunded month is still the owner's bill, paid once. */
        /* v651 - ONE LOSS, RECORDED ONCE: THE RESERVE FIRST, THE OWNER'S CASH SECOND, ARREARS ONLY FOR WHAT HE COULD NOT PAY.
           v624 above skipped the costs of any month the reserve paid from, but the reserve only ever pays the NET loss
           (computeTechMonth: fundingUsed = min(reserve, -net)). So a startup with revenue 32,197, costs 36,980 and a 4,783
           reserve draw gave the household the whole 32,197 of revenue as income, charged nobody the 36,980 and took 4,783 from
           the reserve: 32,197 a month from nowhere. That was the fault. Now every month books its own lines through the normal
           settlement: revenue in, costs and tax out, and the reserve draw in as its own line. They add to net + the draw, so a month
           the reserve covers leaves the household at zero, a month it covers in part charges him the uncovered remainder, and a
           month with no reserve charges him the whole loss. Arrears are written only when his cash and savings genuinely cannot
           pay it, and are then the shortfall below that floor and nothing else.
           CORRECTION (named, not quietly edited): the v576 note above says an unfunded month is not taken out of his own cash.
           The code never did that: with no reserve the P&L went to bizSettlePLs and the owner paid it, while the same amount was
           ALSO written as arrears, so one loss was recorded twice. The arrears write is now only the part he could not pay.
           It was reachable on main for any startup with revenue, a loss and a reserve; no saved month is changed or clawed back. */
        bizSettlePLs.push(pl);
        if (Number(pl.fundingUsed) > 0) netDelta += addIncome(toHome(Math.round(pl.fundingUsed)), `Startup reserve used, ${biz.name}${rateNote(Math.round(pl.fundingUsed))}`);
        if (unfunded > 0) {
          pl.unfunded = unfunded; /* the part the reserve did not cover: it drives the warning ladder and is the owner's to pay */
          const availNow = (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) + netDelta;
          /* his cash is in the household's money, the P&L in the startup's book: compare in the household's, record the arrears in the book */
          const carriedHome = Math.max(0, Math.min(toHome(unfunded), toHome(pl.costs + pl.tax) - availNow));
          const carried = Math.min(unfunded, Math.round(carriedHome / fxRate));
          if (carriedHome > 0 && carried > 0) {
            netDelta += addIncome(carriedHome, `Left unpaid and carried as late payments, ${biz.name}${rateNote(carried)}`);
            biz.tech.arrears = Math.round((Number(biz.tech.arrears) || 0) + carried);
            pl.carried = carried;
          }
        }
        checkFundingAfterMonth(S, biz, pl);
      } else {
        /* v2.21 — a staged company that has not opened yet cannot earn: its preparation months are a startup cost, not a losing streak (the streak feeds the failing-business flag and staff morale). */
        biz.monthsLosing = (biz.enterprise && biz.enterprise.stage && biz.enterprise.stage !== 'trading') ? 0 : (biz.monthsLosing || 0) + 1;
        const shortfall = Math.abs(pl.net);
        const avail = (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) + netDelta + (pl.fundingUsed||0);
        if (avail >= toHome(shortfall)) { /* avail is household money, shortfall is book money */
          /* Household covers the loss this month — the money really moves. */
          /* v652 - ONE HOME FIGURE FOR THE MONEY AND THE SENTENCE. The month is posted line by line, so the household's
             charge is the sum of those converted lines; the sentence prints that same figure instead of converting the
             net a second time and landing a unit away from the cash. The living and tax buckets are converted here for
             the same reason, so a report that reads summary.living reads home money. */
          const homePosted = toHome(pl.revenue) - toHome(pl.costs) - toHome(pl.tax) + (pl.fundingUsed ? toHome(pl.fundingUsed) : 0);
          netDelta += homePosted;
          noteRepatriation(pl.net+(pl.fundingUsed||0), homePosted);
          if(pl.fundingUsed>0)addIncome(toHome(pl.fundingUsed),`Company reserve used, ${biz.name}${rateNote(pl.fundingUsed)}`);
          addIncome(toHome(pl.revenue), `Money taken in by the business: ${revenueName(biz)}${rateNote(pl.revenue)}`);
          summary.living += toHome(pl.costs);
          summary.bizLiving += toHome(pl.costs);
          summary.tax += toHome(pl.tax);
          summary.businessTax += toHome(pl.tax);
          bizSettleCosts += toHome(pl.costs);
          bizSettlePLs.push(pl);
          /* v2.20 I3 — a covered losing month does NOT reset the miss
             count while debt still stands. Cash left after covering
             the loss pays the debt down (at most half of it, so the
             household keeps a buffer). Misses reset only when the
             debt reaches 0. */
          if ((Number(biz.debtLocal) || 0) > 0) {
            const cashAfterLoss = (Number(S.money.cash) || 0) + netDelta;
            const r = repayBusinessDebtFromMonth(S, biz, summary, netDelta, Math.floor(Math.max(0, cashAfterLoss) / 2));
            netDelta = r.netDelta;
          }
          if ((Number(biz.debtLocal) || 0) <= 0) biz.misses = 0;
        } else {
          /* Cannot cover it: the bills go unpaid and become business
             debt. Revenue still lands (money earned is money earned);
             the unpaid costs + late fee are capitalised into
             biz.debtLocal, never silently frozen (Verdant's startup
             froze silently for 5 years when its runway expired — no
             bankruptcy, no dialog. That failure mode is not repeated). */
          biz.misses = (biz.misses || 0) + 1;
          const fee = Math.max(10, Math.round(pl.costs * 0.05));
          /* v2.20 I3 — the debt clock starts the first month the debt
             appears, so the card can say when it began ("from 1 missed
             month (June 2022)"). */
          if (!((Number(biz.debtLocal) || 0) > 0)) {
            biz.debtSinceYear = S.year;
            biz.debtSinceMonth = S.month;
          }
          const debtBefore = Number(biz.debtLocal) || 0;
          biz.debtLocal = Math.round((biz.debtLocal || 0) + Math.max(0,pl.costs-(pl.fundingUsed||0)) + fee);
          netDelta += toHome(pl.revenue);
          addIncome(toHome(pl.revenue), `Money taken in by the business: ${revenueName(biz)}${rateNote(pl.revenue)}`);
          applyUnpaidWagesMorale(biz); /* W2: unpaid wages sink team morale −10 */
          recordLedgerEntry(S, toHome(pl.costs), `Unpaid ${biz.name} costs, added to business debt (miss ${biz.misses})${rateNote(pl.costs)}`, 'debt', 'loan', toHome(debtBefore + Math.max(0, pl.costs - (pl.fundingUsed || 0))));
          recordLedgerEntry(S, toHome(fee), `Late fee on ${biz.name} unpaid costs (miss ${biz.misses})${rateNote(fee)}`, 'debt', 'loan', toHome(biz.debtLocal));
          /* the covered branch says what the month cost the household; this one says what it put on the debt (a business abroad only, as noteRepatriation does) */
          if (bookCur !== S.country) recordJournal(S, `${biz.name} could not pay its bills this month. ${homeText(biz.debtLocal - debtBefore)} went onto its debt, the bills and a late fee.`, 'money');
          adjustCreditScore(S, -12);
          const catchUpActive = Number(biz.fate?.bankCatchUpUntil) >= S.year * 12 + S.month;
          /* One warning per missed-bill streak, whatever the bank's catch-up window says: the window pauses closure, it never removes the warning. The streak is identified by the month the debt began. */
          const streak = `${biz.debtSinceYear}-${biz.debtSinceMonth}`;
          biz.fate ??= {};
          const warned = biz.fate.closureWarnedStreak === streak;
          if (biz.misses === 2 && !warned) {
            biz.fate.closureWarnedStreak = streak;
            debtMissedWarning(S, `missed_biz_${biz.id}`, `Second Missed Business Payment. ${biz.name}`,
              `${biz.name} has missed two months of its bills (${homeText(biz.debtLocal)} now owed). ${catchUpActive ? 'Your bank\'s catch-up window pauses closure for now, but it ends soon. ' : ''}One more missed month once the pause is over and the business will be closed and sold for parts. Repay the bills if you have the cash: use the Repay debt button on the business card (Career, Enterprises).`);
          } else if (catchUpActive) {
            recordJournal(S, `${biz.name} remains open under its catch-up agreement. Bills and late fees still add to the debt.`, 'money');
          } else if (biz.misses >= 3 && !warned) {
            /* The window ended with the streak never warned about: warn now and close only if the next month is missed too. */
            biz.fate.closureWarnedStreak = streak;
            biz.misses = 2;
            debtMissedWarning(S, `missed_biz_${biz.id}_final_${S.year}_${S.month}`, `Final Warning, ${biz.name}`,
              `The catch-up window for ${biz.name} has ended and ${homeText(biz.debtLocal)} is still owed. Miss one more month and the business will be closed and sold for parts. Repay the bills if you have the cash: use the Repay debt button on the business card (Career, Enterprises).`);
          } else if (biz.misses >= 3) {
            const closed = closeBusiness(S, biz, '3 missed monthly payments', { viaSettlement: true });
            if (closed.ok && closed.salvage > 0) {
              netDelta += closed.salvage;
              addIncome(closed.salvage, `Money from selling parts sale, ${biz.name} (closed after 3 missed payments)`);
            }
            /* Severance already left personal cash inside fireAllStaff:
               count it in the month's net and debt bucket here, and keep
               it out of the generic debt lump below (paid once, not twice). */
            const paidSev = closed.severancePaid || 0;
            if (paidSev > 0) {
              netDelta -= paidSev;
              summary.debt += paidSev;
              bizSettleSeverancePaid += paidSev;
            }
          }
        }
      }
      /* v2.14 §2 — harvest policy: the manager takes cash out of the
         business's capital (pl.harvestOut, already deducted from
         biz.capitalInvested by the monthly fold). Posted only when the
         business did not miss its bills this month — unpaid bills
         come first. */
      if ((S.career.businesses || []).includes(biz) && (biz.misses || 0) === 0 && (pl.harvestOut || 0) > 0) {
        netDelta += toHome(pl.harvestOut);
        addIncome(toHome(pl.harvestOut), `Harvest cash out, ${biz.name}${rateNote(pl.harvestOut)}`);
      }
      /* W2's monthly staff tick: a low-morale employee (morale < 25)
         may quit on their own — only for businesses still standing
         after this month's P&L. */
      if ((S.career.businesses || []).includes(biz)) {
        monthlyStaffTick(S, biz);
        /* v2.11 W3: rented lease countdown — months left on the lease. */
        tickBusinessPremisesMonth(S, biz);
      }
    }
    /* Workload (v2.11 W1, Verdant finding): a business takes time.
       Over 50 hrs/week total -> "Stretched", +5 stress/month and
       job performance −2/month; a part-time business alongside a job
       also costs −2 performance/month. Applied once a month, here. */
    applyWorkloadMonth(S);
    /* v2.11 W4: remote businesses lose 0.02 repeat rate/month while
       the player is abroad. No money moves here — revenue ×0.7 and the
       manager's wage are already in computeBusinessMonth. */
    tickRemoteBusinesses(S);
  }

  /* 4. RETIREMENT PENSION */
  settleUSRetirement(S);
  if (S.career.retired && S.career.monthlyPension > 0) {
    netDelta += addIncome(S.career.monthlyPension, 'Retirement pension');
  }

  /* 4b. UNEMPLOYMENT BENEFIT (v2.38) — per-country insurance created by an
     involuntary job loss in makeRedundant. Pays only while out of work and
     not retired; re-employment (hireIntoJob) and retirement end it. */
  const ub = S.career.unemployment;
  if (ub && ub.monthsLeft > 0) {
    if (S.career.retired) {
      S.career.unemployment = null;
    } else if (!S.career.employed) {
      netDelta += addIncome(ub.monthlyBenefit, `Pay while you have no job (${ub.monthsLeft} month${ub.monthsLeft === 1 ? '' : 's'} left)`);
      ub.monthsLeft -= 1;
      if (ub.monthsLeft <= 0) {
        recordJournalCapped(S, 'benefit_ended', [`Your pay while you have no job has ended. There are no further monthly payments.`, `The benefit payments stopped. This time with no job is no longer covered.`, `Your last benefit payment came in. After this, nothing.`], 'money', 3);
        S.career.unemployment = null;
      }
    }
  }

  /* 5. PARENTAL UNIVERSITY POCKET ALLOWANCE (Strictly ages out at 23 or graduation!) */
  if (S.money.parentalAllowanceActive) {
    if (S.player.age >= 23 || (!S.education.university && S.education.stage !== 'graduated_high')) {
      S.money.parentalAllowanceActive = false;
    } else if (S.education.university && S.country === S.homeCountry) {
      const dad = S.relations.fatherId ? S.people[S.relations.fatherId] : null;
      const mom = S.relations.motherId ? S.people[S.relations.motherId] : null;
      const parentAlive = (dad && dad.alive) || (mom && mom.alive);
      if (parentAlive) {
        const tierMult = FAMILY_TIERS[S.familyTier]?.salaryMult || 1.0;
        const pocketScale = clamp(0.42 + tierMult * 0.45, 0.55, 2.85);
        const pocket = eraLocalCost(cObj.monthlyBasket2026.foodAdult * pocketScale, S.country, S.year);
        netDelta += addIncome(pocket, 'Pocket money from your parents (university)');
      }
    }
  }

  /* 6. BLOCKED ACCOUNT MONTHLY RELEASE (Sperrkonto in Germany / GIC in Canada) */
  if (S.legal.blockedAccount && S.legal.blockedAccount.country === S.country && S.legal.blockedAccount.balanceLocal > 0) {
    const rel = Math.min(S.legal.blockedAccount.balanceLocal, S.legal.blockedAccount.monthlyReleaseLocal);
    S.legal.blockedAccount.balanceLocal -= rel;
    S.legal.blockedAccount.balanceInPlayerLocal = S.legal.blockedAccount.balanceLocal;
    netDelta += addIncome(rel, `${S.legal.blockedAccount.kind} monthly release`);
    if (S.legal.blockedAccount.balanceLocal <= 0) {
      recordJournal(S, `Your ${S.legal.blockedAccount.kind} released its final monthly installment.`, 'money');
      S.legal.blockedAccount = null;
    }
  }

/* 7. BANK SAVINGS & CERTIFICATES OF DEPOSIT (SHAHADAT) INTEREST */
  const rates = eraDepositRates(S.country, S.year);
  /* v2.15 W4 — a world event moves the rate: the 2008 crisis cut rates,
     so savings earn less that year; Egypt's 2024 float raised them. */
  const savRate = playerSavingsRate(S); /* v2.48, the named bank's own rate, not only the policy anchor */
  if (S.money.savings > 0) {
    const savYield = Math.round((S.money.savings * (savRate / 12)) * 100) / 100;
    if (savYield > 0) {
      moveBalance(S, 'savings', savYield, 'Bank savings interest', 'bank');
      S.money.savingsInterestTotal = Math.round(((Number(S.money.savingsInterestTotal) || 0) + savYield) * 100) / 100;
    }
  }
  const activeCerts = [];
  for (const cd of S.money.certificates) {
    const monthlyCoupon = Math.round(cd.principal * (cd.annualRate / 12));
    netDelta += addIncome(monthlyCoupon, `Bank certificate interest, ${cd.bankName}`);
    if (S.year > cd.maturityYear || (S.year === cd.maturityYear && S.month >= cd.maturityMonth)) {
      netDelta += addIncome(cd.principal, `Bank certificate matured, ${cd.bankName} (principal back)`);
      recordJournal(S, `Your ${cd.bankName} certificate matured, returning ${formatMoney(cd.principal, S.country)} principal to your account.`, 'money');
    } else {
      activeCerts.push(cd);
    }
  }
  S.money.certificates = activeCerts;

  /* v675 - LAND RIDES THE SAME MONTHLY BEAT. A home's capital value is written in its landlord tick; a deed has no tick of
     its own, so it is revalued here, once a month, in the settlement, by the one writer. Without this a plot would freeze for
     the rest of a long life and only move when he reloaded. */
  for (const land of (S.housing.lands || [])) setLandValueLocal(S, land);

  /* 8. RENTAL INCOME & PROPERTY INSTALLMENTS (AQSAT / MORTGAGES) */
  for (const prop of S.housing.properties) {
    /* v675 - NO BARE CONVERSION HERE ANY MORE. This line rewrote valueInPlayerMoney from nativeValue with no house-price index and
       no improvements, so for the length of one settlement the field held a number no model produced, and the landlord
       tick at the end of this same loop quietly repaired it. Every reader in that window, a save included, saw the wrong
       figure. The load path reprices every home (schema.js) and the tick's own writer keeps it current, so the write is
       gone and one writer is left. */
    /* v2.15 W1 — landlord tick for every property (condition decay,
       market value, lease / eviction / damage / tenant search); it
       never moves cash — money it discovers arrives as pendingMoves
       and is posted below through the settlement's own buckets. */
    /* A building settles flat by flat: each unit ticks and pays its own rent;
       the building record itself never earns rent as one home again. */
    for (const home of (prop.units?.length ? prop.units : [prop])) {
    tickLandlordMonth(S, home, rentInForceOpen.get(home.id));
    if (home.rentedOut && !home.ownerOccupied && home.id !== S.housing.currentHomeId) {
      const ll = landlordRentForMonth(S, home);
      if (ll) {
        if (ll.amount > 0) netDelta += addIncome(ll.amount, ll.label);
        if (ll.arrearsPaid > 0) netDelta += addIncome(ll.arrearsPaid, ll.arrearsLabel);
        if (ll.voidCost > 0) {
          netDelta -= ll.voidCost;
          summary.housing += ll.voidCost;
        }
        for (const mv of (ll.pending || [])) {
          if (mv.bucket === 'income' && mv.amount > 0) {
            netDelta += addIncome(mv.amount, mv.label);
          } else if (mv.bucket === 'deposit' && mv.amount > 0) {
            /* P4 item 4 - the money lands in cash, but it is not income: it is held for the tenant and owed back. It keeps its own
               line in the statement and its own liability in net worth, so the cash and the liability cancel. */
            netDelta += mv.amount;
            summary.depositHeld = Math.round((Number(summary.depositHeld) || 0) + mv.amount);
            summary.depositLines = Array.isArray(summary.depositLines) ? summary.depositLines : [];
            summary.depositLines.push({ label: mv.label, amount: Math.round(mv.amount) });
          } else if (mv.bucket === 'housing') {
            netDelta += mv.amount;
            summary.housing += -mv.amount;
          }
        }
      } else {
        const rentInLocal = rentNetOfManagement(S, home).net;
        netDelta += addIncome(rentInLocal, `Rent from ${home.name}${rentLineCurrencyNote(S, home, rentInLocal)}`);
      }
    }
    }
    if (prop.units?.length) syncBuildingTotals(S, prop);
    if (prop.monthsLeft > 0 && prop.nativeMonthlyInstallment > 0) {
      if (!Number.isFinite(prop.nativeInstallmentRemaining)) {
        prop.nativeInstallmentRemaining = Number.isFinite(prop.installmentRemaining)
          ? Math.round(convertCurrency(prop.installmentRemaining,S.country,prop.country,S.year))
          : prop.nativeMonthlyInstallment*prop.monthsLeft;
      }
      const nativeDue = Math.min(prop.nativeMonthlyInstallment, Math.max(0,prop.nativeInstallmentRemaining));
      const instLocal = Math.round(convertCurrency(nativeDue, prop.country, S.country, S.year));
      /* v2.18 W2 — a payment holiday granted by the bank after a job
         loss (careerConsequences: prop.paymentHolidayUntil, a month
         index): no instalment is due while it lasts, and no missed
         payment is recorded — the months are added at the end. */
      const holidayUntil = Number(prop.paymentHolidayUntil) || 0;
      const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
      if (holidayUntil >= nowIdx) {
        /* Holiday month: nothing due, nothing missed, monthsLeft
           untouched — the term simply runs longer. */
      } else if (debtCanPay(S, netDelta, instLocal)) {
        netDelta -= instLocal;
        summary.housing += instLocal;
        prop.monthsLeft -= 1;
        prop.missedMonths = 0;
        prop.nativeInstallmentRemaining = Math.max(0, prop.nativeInstallmentRemaining - nativeDue);
        prop.installmentRemaining = Math.round(convertCurrency(prop.nativeInstallmentRemaining, prop.country, S.country, S.year));
        if (prop.nativeInstallmentRemaining <= 0) {
          prop.monthsLeft = 0;
          prop.nativeInstallmentRemaining = 0;
          prop.installmentRemaining = 0;
          if (prop.bankLoan) prop.bankLoan.titleHeld = false;
          recordJournal(S, `Paid off the final installment on ${prop.name}! The bank released the title. You now hold clear 100% title.`, 'milestone');
        } else {
          prop.monthsLeft = Math.max(1,prop.monthsLeft);
        }
      } else {
        // Missed instalment: late fee capitalised, score hit, warning, then
        // foreclosure of THIS property (auctioned at 70% of value).
        prop.missedMonths = (prop.missedMonths || 0) + 1;
        const feeLocal = Math.max(10, Math.round(instLocal * 0.05));
        const feeNative = Math.round(convertCurrency(feeLocal, S.country, prop.country, S.year));
        prop.nativeInstallmentRemaining = (prop.nativeInstallmentRemaining || 0) + feeNative;
        prop.installmentRemaining = Math.round(convertCurrency(prop.nativeInstallmentRemaining, prop.country, S.country, S.year));
        recordLedgerEntry(S, feeLocal, `Late fee on ${prop.name} instalment (miss ${prop.missedMonths})`, 'debt', 'loan', prop.installmentRemaining);
        adjustCreditScore(S, -12);
        if (prop.missedMonths === 2) {
          debtMissedWarning(S, `missed_inst_${prop.id}`, `Second Missed Instalment, ${prop.name}`,
            `You have missed two monthly instalments on ${prop.name}. One more missed payment and the lender will foreclose and auction the property.`);
        } else if (prop.missedMonths >= 3) {
          const auctionValue = Math.round(prop.valueInPlayerMoney * 0.70);
          const shortfall = Math.max(0, prop.installmentRemaining - auctionValue);
          const surplus = Math.max(0, auctionValue - prop.installmentRemaining);
          S.housing.properties = S.housing.properties.filter(x => x.id !== prop.id);
          if (S.housing.currentHomeId === prop.id) {
            S.housing.currentHomeId = null;
            S.housing.mode = 'rent';
            S.housing.currentHomeName = `${S.city} Leased Apartment`;
            S.housing.monthlyRent = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year);
          }
          if (surplus > 0) walletMove(S, surplus, `Foreclosure auction surplus: ${prop.name}`, 'housing');
          if (shortfall > 0) {
            S.money.loans.push({ id: nextId(S, 'loan'), label: `Foreclosure shortfall: ${prop.name}`, balance: shortfall, monthlyPayment: Math.max(10, Math.round(shortfall / 24)), annualRate: 0.18, remainingMonths: 24, country: S.country, missedMonths: 0 });
          }
          recordJournal(S, `The lender foreclosed on ${prop.name} after 3 missed instalments and auctioned it for ${formatMoney(auctionValue, S.country)}.${shortfall > 0 ? ` The ${formatMoney(shortfall, S.country)} shortfall became a court debt.` : ''}`, 'money');
        }
      }
    }
  }

  /* 9. SPOUSE CONTRIBUTION — every split, one ledger, no double-count.
     RULE (v2.9): a co-resident working spouse's pay reaches the household
     ledger under EVERY split; what the spouse keeps stays theirs.
       traditional_provider — spouse puts in 25%, keeps 75% (the player is
         the provider; the spouse's pay is mostly theirs).
       shared_50_50        — spouse puts in 55%, keeps 45%.
       proportional         — spouse puts in 40%, keeps 60%.
     The ledger line names all three numbers (earns / keeps / puts in) and
     the split, so the split is visible, not implied.
     NO DOUBLE-COUNT: the yearly NPC tick (soulEngine tickNpcAutonomyYearly)
     credits the spouse's own savings with saveRate x 12 x FULL monthly
     income. Money already paid into the household must not also pile up in
     the spouse's savings, so each month we take contrib x saveRate back out
     of the spouse's savings (same saveRate rule as the tick: 6% when
     materialism > 70, else 16%). Over a year the spouse's savings then grow
     by saveRate x 12 x (income - contrib) — exactly what they kept. */
  const coResidentSpouses = S.relations.spouseIds
    .map(id => S.people[id])
    .filter(sp => sp && sp.alive && sp.relationshipProgress?.stage!=='separated' && sp.residenceCountry === S.country);

  for (const sp of coResidentSpouses) {
    const spIncome = Number(sp.career?.monthlyIncomeNative) || 0;
    if (spIncome <= 0) continue;
    const split = S.marriage.householdSplit || 'traditional_provider';
    const share = split === 'shared_50_50' ? 0.55 : split === 'proportional' ? 0.40 : 0.25;
    const splitLabel = split === 'shared_50_50' ? 'shared 50/50' : split === 'proportional' ? 'proportional' : 'traditional provider';
    const contrib = Math.round(spIncome * share);
    const kept = spIncome - contrib;
    if (contrib > 0) {
      netDelta += addIncome(contrib, `Spouse income, ${sp.firstName} earns ${formatMoney(spIncome, S.country)}/mo, keeps ${formatMoney(kept, S.country)}, puts ${formatMoney(contrib, S.country)} in the shared pot (${splitLabel})`);
      /* Anti-double-count (see rule above): the spouse's own savings must
         only grow on the income they kept, not on the share already paid
         into the household ledger this month. */
      if (sp.career) {
        const saveRate = (sp.traits?.materialism || 0) > 70 ? 0.06 : 0.16;
        sp.career.savingsLocal = Math.max(0, Math.round((Number(sp.career.savingsLocal) || 0) - contrib * saveRate));
      }
    }
  }

  /* 10. HOUSING RENT */
  if (S.housing.mode === 'rent' && S.housing.monthlyRent > 0) {
    /* v670 - THE FROZEN TENANCY COMES FIRST. An Egyptian contract that began before the 1996 law does not move with
       prices: it is frozen until Law 164 of 2025 re-bases it, and then it rises 15% a year. Everything else keeps the
       yearly review it always had. */
    const oldRentLine = applyOldRentTenancy(S);
    /* The re-base is said once, in full. The 15% step that follows it every January for up to seven years is the
       same sentence with new figures, so it is said three times and then the rent figure on the Home tab and in
       the monthly ledger carries it; the step itself still happens every year. */
    if (oldRentLine && oldRentLine.startsWith('Old rental contract: the annual 15% rise')) {
      seedJournalCapFromJournal(S, 'old_rent_annual_step', 'Old rental contract: the annual 15% rise');
      recordJournalCapped(S, 'old_rent_annual_step', [oldRentLine], 'housing', 3);
    } else if (oldRentLine) recordJournal(S, oldRentLine, 'housing');
    if (!S.housing.oldRent && S.month===1&&S.housing.rentIndexedYear!==S.year){
      const oldRent=S.housing.monthlyRent;
      const ratio=eraLocalCost(10000,S.country,S.year)/eraLocalCost(10000,S.country,S.year-1);
      S.housing.monthlyRent=Math.round(oldRent*ratio);S.housing.rentIndexedYear=S.year;
      recordJournal(S,`Rent is reviewed yearly: ${formatMoney(oldRent,S.country)} to ${formatMoney(S.housing.monthlyRent,S.country)} a month.`,'housing');
    }
    tickPlayerRentalDamage(S);
    const credit=S.housing.repairCredit;
    const applied=credit&&credit.country===S.country&&credit.homeId===S.housing.currentHomeId?Math.min(S.housing.monthlyRent,Math.max(0,Number(credit.amount)||0)):0;
    if(credit){if(applied>0){credit.amount-=applied;recordJournal(S,`Applied ${formatMoney(applied,S.country)} repair credit against rent.`,'housing');}if(credit.amount<=0||credit.country!==S.country||credit.homeId!==S.housing.currentHomeId)S.housing.repairCredit=null;}
    const rentRecord=recordPlayerRentDue(S,S.housing.monthlyRent-applied,S.money.cash+netDelta+Math.max(0,S.money.savings||0));
    netDelta -= S.housing.monthlyRent-applied-(rentRecord?.unpaid||0);
    summary.housing += S.housing.monthlyRent-applied-(rentRecord?.unpaid||0);
    summary.rentArrearsAdded=rentRecord?.unpaid||0;
  }

  /* GAME DESIGN: adult board is paid to a living parent; once both are dead nobody is owed it. */
  const parentAliveForBoard=!!(S.people[S.relations.fatherId]?.alive||S.people[S.relations.motherId]?.alive);
  if(S.housing.mode==='parents'&&S.player.age>=24&&parentAliveForBoard){
    const board=eraLocalCost(cObj.monthlyBasket2026.rentModest*.35,S.country,S.year);
    netDelta-=board;summary.housing+=board;
    S.housing.familyBoardMonthly=board;
  } else if(S.housing.mode==='parents'&&S.player.age>=24)S.housing.familyBoardMonthly=0;

  for(const p of S.housing.properties||[])if(p.ruralCabin){
    const costs=(Number(p.annualTaxNative)||0)+(Number(p.annualInsuranceNative)||0)+(Number(p.valueInPlayerMoney)>0?convertCurrency(Number(p.valueInPlayerMoney),S.country,p.country||S.country,S.year):(Number(p.nativeValue)||0))*(p.maintenanceRate||.03);
    const monthly=Math.round(convertCurrency(costs/12,p.country,S.country,S.year));netDelta-=monthly;summary.housing+=monthly;
  }

  /* v324 — home service charges: the catalogue's monthlyService2026 (240
     rows) finally feeds the money loop; before this no system read it.
     Every owned home with a service figure pays it monthly, CPI-scaled
     (eraLocalCost) in the home's own currency, converted to the player's.
     GAME DESIGN, disclosed: the owner pays even while the home is leased
     out (the region's common landlord-pays-service rule); rural cabins
     carry their own tax/insurance/maintenance block above instead. */
  for (const p of S.housing.properties || []) {
    if (p.ruralCabin || !p.catalogId) continue;
    const row = getHousingFor(p.country || S.country, S.year).find(h => h.id === p.catalogId);
    const svc2026 = Number(row?.monthlyService2026) || 0;
    if (svc2026 <= 0 && Number(p.monthlyServiceNative) > 0) {
      const svc = Math.round(convertCurrency(Number(p.monthlyServiceNative), p.country || S.country, S.country, S.year)) * Math.max(1, p.units?.length || 1); /* per flat owned, not per building */
      if (svc > 0) { netDelta -= svc; summary.service += svc; }
      continue;
    }
    if (svc2026 <= 0) continue;
    const svc = Math.round(convertCurrency(eraLocalCost(svc2026, p.country || S.country, S.year), p.country || S.country, S.country, S.year));
    if (svc <= 0) continue;
    netDelta -= svc; summary.service += svc;
  }

  /* Batch13 — property tax and building insurance, monthly, on every
     home or unit the player owns (owner-occupied, tenanted or empty:
     the owner pays). A building pays per unit, never for the building
     record as well. Rural cabins carry their own tax/insurance block
     above and are skipped. Sold or pulled-down homes are no longer in
     the list, so their charges stop. Tax is owed whether cash covers
     it or not (like rent and service charges); a premium the month
     cannot cover lapses that month, like car insurance, and the
     player is told once. Rates are estimates, labelled as such. */
  {
    const monthIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
    for (const prop of S.housing.properties || []) {
      if (!prop || prop.ruralCabin) continue;
      for (const home of (prop.units?.length ? prop.units : [prop])) {
        const ins = normalizePropertyInsurance(S, home);
        if (ins.lastChargedIdx === monthIdx) continue; /* never twice in one month */
        ins.lastChargedIdx = monthIdx;
        if (ins.migratedFromFlat) {
          ins.migratedFromFlat = false;
          recordJournal(S, `Your old home insurance is now basic cover on ${home.name}, charged monthly on the home itself. Change or cancel it on the Real Estate tab.`, 'housing');
        }
        const q = propertyChargesForMonth(S, home);
        if (q.taxLocal > 0) { netDelta -= q.taxLocal; summary.propTax += q.taxLocal; }
        if (q.premiumLocal > 0) {
          if ((Number(S.money.cash) || 0) + netDelta >= q.premiumLocal) {
            netDelta -= q.premiumLocal; summary.propIns += q.premiumLocal;
            ins.premiumsPaidLocal = (Number(ins.premiumsPaidLocal) || 0) + q.premiumLocal;
            ins.paidThroughIdx = monthIdx;
            if (ins.lapsed) {
              ins.lapsed = false;
              recordJournal(S, `Insurance on ${home.name} is paid again. Cover is back on.`, 'housing');
            }
          } else if (!ins.lapsed) {
            ins.lapsed = true;
            recordJournal(S, `You could not pay the ${formatMoney(q.premiumLocal, S.country)} insurance on ${home.name} this month, so the cover has lapsed. Damage there is your bill until it is paid again.`, 'housing');
          }
        }
      }
    }
  }

  /* 11. HOUSEHOLD LIVING BASKET (Food, Utilities, Transport/Car, Kids, Lifestyle) */
  const coResidentKids = S.relations.childIds
    .map(id => S.people[id])
    .filter(ch => ch && ch.alive && ch.age < 19 && ch.residenceCountry === S.country && ch.householdWith!=='ex_spouse' && (!ch.householdWith||ch.householdWith==='player'));

  /* v670 - THE MONTH HAS A SHAPE, AND THE SCREEN CAN SAY WHY. The flat basket is split into
     its parts, the year's seasonal factors are applied to those parts, and the month's named
     causes are written onto the summary so the statement can print them under the household
     row. The twelve months still total twelve flat months. */
  const basket = livingBasketBreakdown(S, S.money.lifestyleMode);
  let monthlyLiving = basket.total;
  summary.seasonLines = basket.lines;
  summary.basketFlat = basket.flat;
  summary.basketMonthDelta = basket.delta;

  for (const car of S.cars) {
    if (car.ledger) car.ledger.months += 1;
    { const up = car.storedAbroad ? 0 : Math.round(car.monthlyUpkeep || 0); if (up > 0 && !(car.familyCoversUpkeep && familyPaysCarUpkeep(S, up))) { monthlyLiving += up; if (car.ledger) car.ledger.upkeep += up; } } /* family-covered upkeep comes out of the fund, never from nowhere; a car stored abroad is not driven, so it costs no upkeep */
    /* v326 — fuel from the car's own mpg (monthlyCarFuelCost). Billed
       through its own bucket (not monthlyLiving) so the recap shows it
       once, matching v324/v325. The family fund covers it under the same
       rule as maintenance upkeep. */
    { const fuel = car.storedAbroad ? 0 : monthlyCarFuelCost(S, car); if (fuel > 0 && !(car.familyCoversUpkeep && familyPaysCarUpkeep(S, fuel))) { netDelta -= fuel; summary.carFuel += fuel; if (car.ledger) car.ledger.fuel += fuel; } } /* stored abroad: not driven, no fuel */
  }

  // The funding shown before enrollment is the funding used for billing.
  settleFamilyUniversityMonth(S);
  monthlyLiving += monthlyUniversityTuition(S);
  monthlyLiving += settleChildCourses(S);
  monthlyLiving += (S.housing.properties||[]).reduce((n,p)=>n+Math.round(convertCurrency((p.outdoorAnnualNative||0)/12,p.country,S.country,S.year)),0);

  netDelta -= monthlyLiving;
  summary.living += monthlyLiving;

  /* 12. SAUDI EXPAT DEPENDENT LEVY (400 SAR/mo per dependent from July 2017+) */
  if (
    S.country === 'sau' &&
    S.year >= 2017 &&
    S.legal.residency.kind === 'gulf_iqama' &&
    !S.legal.citizenships.includes('sau')
  ) {
    const depCount = coResidentSpouses.filter(sp => !sp.citizenships.includes('sau')).length + coResidentKids.length;
    if (depCount > 0) {
      const levy = depCount * 400; // Statutory 400 SAR/mo per dependent
      netDelta -= levy;
      summary.support += levy;
    }
  }

  const childSupport=settleChildSupportMonth(S,Math.max(0,S.money.cash+netDelta));
  netDelta+=childSupport.incoming-childSupport.outgoing;
  summary.support+=childSupport.outgoing;
  if(childSupport.incoming)addIncome(childSupport.incoming,'Child support received (order)');

  /* 13. REMITTANCES TO PARENTS BACK HOME */
  if (S.money.remittanceMonthlyLocal > 0) {
    const dad = S.relations.fatherId ? S.people[S.relations.fatherId] : null;
    const mom = S.relations.motherId ? S.people[S.relations.motherId] : null;
    const recipient = (mom && mom.alive) ? mom : (dad && dad.alive ? dad : null);
    if (recipient && S.money.cash + netDelta >= S.money.remittanceMonthlyLocal) {
      netDelta -= S.money.remittanceMonthlyLocal;
      summary.support += S.money.remittanceMonthlyLocal;
      /* v2.16 W2 — Family Provider: this month's amount actually sent
         home, in EGP at this month's rate. The Saudi dependent levy
         above is a government fee, not money sent home, so it is never
         counted here. */
      S.money.remittedHomeEgpTotal = (Number(S.money.remittedHomeEgpTotal) || 0)
        + Math.round(convertCurrency(S.money.remittanceMonthlyLocal, S.country, 'egy', S.year));
      recipient.career.savingsLocal += Math.round(convertCurrency(S.money.remittanceMonthlyLocal, S.country, recipient.residenceCountry, S.year));
      if (S.month === 6) {
        rememberDeed(S, recipient, 'helped_money', `Sent steady monthly support all year.`, { affection: 6, respect: 6, resentment: -8 });
      }
    }
  }

  /* 13b. v336 W105 — FUNDED PARENT RETIREMENT PLEDGES. Each active pledge
     charges the player the converted top-up and credits the parent's
     savings (the same treatment remittances get). A month the money is not
     there counts a miss; three misses cancel the pledge, and a retirement
     that RELIED on it ends in a recorded part-time return to work. */
  for (const pid of [S.relations?.fatherId, S.relations?.motherId]) {
    const par = pid ? S.people[pid] : null;
    const sup = par?.career?.retirementSupport;
    if (!par || !par.alive || !sup || !sup.active) continue;
    const charge = Math.round(convertCurrency(sup.monthlyNative, sup.country || par.residenceCountry || S.country, S.country, S.year));
    if (S.money.cash + netDelta >= charge) {
      netDelta -= charge;
      summary.support += charge;
      par.career.savingsLocal = (Number(par.career.savingsLocal) || 0) + sup.monthlyNative;
      sup.missed = 0;
    } else {
      sup.missed = (sup.missed || 0) + 1;
      if (sup.missed === 1) rememberDeed(S, par, 'refused_help', 'The retirement support you promised did not arrive this month.', { trust: -4, resentment: 3 });
      if (sup.missed >= 3) {
        sup.active = false;
        rememberDeed(S, par, 'refused_help', 'You stopped the retirement support you had promised.', { affection: -8, trust: -10, resentment: 8 });
        if (par.career.title === 'Retired' && sup.relied) returnToWorkPartTime(S, par, sup);
        else recordJournal(S, `Three missed months: the retirement pledge to your ${par.role} is cancelled.`, 'family');
      }
    }
  }

  /* 14. PERSONAL / CAR LOANS — one loop, one missed-payment chain (D14).
     A flat-markup loan (auto loan: balance already includes the 1.24x
     markup) accrues NO further interest; a rate loan accrues monthly. */
  repairExitDebtLabels(S);
  const remainingLoans = [];
  for (const loan of S.money.loans) {
    if(loan.deferredEducation&&(S.education.university||(loan.deferredPostgrad&&S.postgrad?.active))){remainingLoans.push(loan);continue;}
    /* The loan's balance and payment are its own country's money; household
       cash pays the converted amount, as the property instalment already does. */
    const loanCountry = stampRecordCountry(S, loan);
    const scheduledInterest=loan.flatMarkup||loan.inCollections?0:Math.round(loan.balance*((loan.annualRate||0)/12));
    const payAmt = Math.min(loan.balance+scheduledInterest,loan.amortizedTerm&&loan.remainingMonths===1?loan.balance+scheduledInterest:loan.monthlyPayment);
    const payHousehold = householdAmount(S, payAmt, loanCountry);
    if (loan.inCollections) {
      // In collections: frozen balance, no interest, still payable.
      if (debtCanPay(S, netDelta, payHousehold)) {
        netDelta -= payHousehold;
        summary.debt += payHousehold;
        if(loan.creditorPersonId&&S.people[loan.creditorPersonId]){const p=S.people[loan.creditorPersonId];p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(payAmt,loanCountry,p.residenceCountry||S.country,S.year);}
        loan.balance = Math.max(0, Math.round(loan.balance - payAmt));
        loan.missedMonths = 0;
        if (loan.balance <= 0) {
          recordRepaidLoan(S, loan);
          recordJournal(S, `Cleared collections debt in full: ${loan.label}.`, 'money');
          adjustCreditScore(S, 10);
          continue;
        }
      }
      remainingLoans.push(loan);
      continue;
    }
    if (!debtCanPay(S, netDelta, payHousehold)) {
      loan.missedMonths = (loan.missedMonths || 0) + 1;
      const fee = Math.max(10, Math.round(payAmt * 0.05));
      loan.balance = Math.round(loan.balance + fee);
      recordLedgerEntry(S, householdAmount(S, fee, loanCountry), `Late fee on ${loan.label} (miss ${loan.missedMonths})`, 'debt', 'loan', householdAmount(S, loan.balance, loanCountry));
      adjustCreditScore(S, -12);
      if (loan.missedMonths === 2) {
        debtMissedWarning(S, `missed_loan_${loan.id}`, `Second Missed Payment, ${loan.label}`,
          `You have missed two payments on ${loan.label}. One more and the lender moves to bank taking it back / collections.`);
      } else if (loan.missedMonths >= 3) {
        if (loan.assetKind === 'car' && loan.carId) {
          const car = S.cars.find(c => c.id === loan.carId);
          if (car) {
            S.cars = S.cars.filter(c => c.id !== loan.carId);
            const auction=Math.max(0,Math.round((car.valueLocal||0)*.70));
            const auctionNative=recordAmount(S,auction,loanCountry);
            const owed=loan.balance;
            loan.balance=Math.max(0,owed-auctionNative);
            const surplus=Math.max(0,auction-householdAmount(S,owed,loanCountry));
            if(surplus>0)walletMove(S,surplus,`Repossession auction surplus: ${car.name}`,'car');
            recordJournal(S, `The bank repossessed your ${car.name} after 3 missed payments. Auction recovered ${formatMoney(auction,S.country)}.${loan.balance>0?` ${formatMoney(loan.balance,loanCountry)} remains owed in collections.`:` The loan is cleared.${surplus>0?' Surplus returned to you.':''}`}`, 'money');
            if(loan.balance<=0)continue;
            loan.assetKind=null;loan.carId=null;
          }
        }
        loan.inCollections = true;
        adjustCreditScore(S, -30);
        recordJournal(S, `${loan.label} was sent to collections after 3 missed payments. The balance is frozen, your credit score fell sharply, and collectors will pursue it.`, 'money');
      }
      remainingLoans.push(loan);
      continue;
    }
    netDelta -= payHousehold;
    summary.debt += payHousehold;
    loan.missedMonths = 0;
    if(loan.creditorPersonId&&S.people[loan.creditorPersonId]){const p=S.people[loan.creditorPersonId];p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(payAmt,loanCountry,p.residenceCountry||S.country,S.year);}
    // Interest accrues on the PRE-payment balance for rate loans only.
    const interest = loan.flatMarkup ? 0 : Math.round(loan.balance * ((loan.annualRate || 0) / 12));
    if (interest > 0) recordLedgerEntry(S, householdAmount(S, interest, loanCountry), `Interest on ${loan.label}`, 'debt', 'loan', householdAmount(S, loan.balance, loanCountry));
    loan.balance = Math.max(0, Math.round(loan.balance - payAmt + interest));
    if(loan.balance<=0){recordRepaidLoan(S,loan);if(loan.narrativeKind){S.money.narrativeLoanHistory??=[];S.money.narrativeLoanHistory.push({...loan,settled:true});}}
    loan.remainingMonths -= 1;
    if (loan.balance > 0) {
      loan.remainingMonths=Math.max(1,loan.remainingMonths);
      remainingLoans.push(loan);
    } else {
      recordJournal(S, `Cleared loan in full: ${loan.label}.`, 'money');
      adjustCreditScore(S, 18);
    }
  }
  S.money.loans = remainingLoans;

  /* Recurring household items (D3) — the second monthly pass, now inside the
     ONE settlement, so lastMonthSummary is written once and reconciles. */
  netDelta += settleRecurringHouseholdItems(S, summary, netDelta);

  /* APPLY NET MONTHLY SETTLEMENT */
  summary.net = Math.round(netDelta);
  /* v670 (connections doc, item 1): his money card reported living 260,976 when his household's own living was 740, because
     summary.living also carries every business's running costs, retained profit, family dividends and investor shares. The
     two are now reported apart. REPORTING ONLY: summary.living is untouched, because the cash movement at the end of this
     function subtracts the business side from it and would double-count if the total moved. */
  /* v225 - THE STATEMENT KNOWS WHICH MONEY THIS SUMMARY IS IN. Every business figure below is home money (the profitable
     branch above converts its costs now, like the losing one), so the slip can print the row as the sum of its lines. A
     summary stored before this flag has none, and its statement keeps the older block. */
  summary.bizHomeMoney = true;
  summary.livingBusiness = Math.round(Number(summary.bizLiving) || 0);
  summary.livingHousehold = Math.round((Number(summary.living) || 0) - summary.livingBusiness);
  S.money.lastMonthSummary = summary;

  /* Overdraft buffer from bank savings before going negative */
  if (S.money.cash + summary.net < 0 && S.money.savings > 0) {
    const shortfall = Math.abs(S.money.cash + summary.net);
    const pull = Math.min(S.money.savings, shortfall);
    moveBalance(S, 'savings', -pull, 'Automatic transfer from bank savings to cover bills', 'bank');
    walletMove(S, pull, 'Automatic transfer from bank savings to cover bills', 'bank');
  }

  // Per-bucket ledger lines instead of one monthly lump (D3): the ledger
  // now shows income / housing / living / debt / support separately, and
  // the buckets sum exactly to summary.net. (Tax is informational — net pay
  // is already net of tax, so it is not moved again.)
  // v2.7: income is written as one ledger line PER SOURCE, each naming the
  // source in plain words — never a bare "Monthly income" lump.
  if (summary.incomeParts.length > 0) {
    for (const part of summary.incomeParts) walletMove(S, part.amount, `${part.label} (${S.month}/${S.year})`, 'monthly_settlement');
  } else if (summary.income) {
    walletMove(S, summary.income, `Monthly income (${S.month}/${S.year})`, 'monthly_settlement');
  }
  /* v2.11 W1 — the business P&L's other two lines, one per business:
     costs out (rent + wages + other, broken out) and tax out. Revenue
     already landed above as its own income line, so each business shows
     THREE ledger lines a month and the profit that lands is net of tax.
     The generic living lump below excludes these costs (they are paid
     here, not twice). */
  for (const pl of bizSettlePLs) {
    /* v652 - THE SHOP'S BOOK IS CONVERTED WHERE ITS LINES ARE POSTED. Costs and tax were posted in the shop's own money as if they were the household's. */
    const bk = plBook.get(pl) || { bookCur: S.country, fxRate: 1, toHome: v => v };
    const bc = bk.bookCur, rn = bk.bookCur === S.country ? '' : ` at ${bk.fxRate.toFixed(4)}`;
    if (pl.costs > 0) {
      /* v2.20 I3 (fix-5 label hunk) — the ledger line breaks out every
         component costs now contains, including the head-office /
         regional-manager lines and the two subtractive lines, so the
         label and the total agree with the card's rows. */
      walletMove(S, -bk.toHome(pl.costs), `Business costs, ${pl.name} (rent ${formatMoney(pl.rent, bc)} + wages ${formatMoney(pl.wages, bc)} + other ${formatMoney(pl.other, bc)}${pl.remote > 0 ? ` + remote management ${formatMoney(pl.remote, bc)}` : ''}${pl.manager > 0 ? ` + manager ${formatMoney(pl.manager, bc)}` : ''}${pl.reinvest > 0 ? ` + growth reinvestment ${formatMoney(pl.reinvest, bc)}` : ''}${pl.headOffice > 0 ? ` + head office ${formatMoney(pl.headOffice, bc)}` : ''}${pl.regionalManager > 0 ? ` + regional manager ${formatMoney(pl.regionalManager, bc)}` : ''}${pl.staffSavings > 0 ? ` − staff savings ${formatMoney(pl.staffSavings, bc)}` : ''}${pl.monthEffectCredit > 0 ? ` − month effect credit ${formatMoney(pl.monthEffectCredit, bc)}` : ''}${pl.supplyChainSaving > 0 ? ` − supply-chain saving ${formatMoney(pl.supplyChainSaving, bc)}` : ''}) (${S.month}/${S.year})${rn}`, 'monthly_settlement');
    }
    if (pl.tax > 0) {
      walletMove(S, -bk.toHome(pl.tax), businessTaxLineLabel(pl, S.month, S.year, rn), 'monthly_settlement');
    }
  }
  /* P4 item 4 - the deposit lands in cash here, on its own line, and never as income. The buckets still sum to summary.net. */
  if (summary.depositHeld) for (const d of (summary.depositLines || [])) walletMove(S, Math.round(Number(d.amount) || 0), `${d.label} (${S.month}/${S.year})`, 'tenant_deposit'); /* P4 - its own category: a held deposit is the tenant's money, not housing spending */
  if (summary.housing) walletMove(S, -summary.housing, `Monthly housing (${S.month}/${S.year})`, 'monthly_settlement');
  if (summary.service) walletMove(S, -summary.service, `Home service charges (${S.month}/${S.year})`, 'monthly_settlement');
  if (summary.propTax) walletMove(S, -summary.propTax, `Property tax on homes you own, estimate (${S.month}/${S.year})`, 'monthly_settlement');
  if (summary.propIns) walletMove(S, -summary.propIns, `Insurance on homes you own (${S.month}/${S.year})`, 'monthly_settlement');
  if (summary.autoIns) { const _t = CAR_INSURANCE_TIERS[getAutoInsuranceTier(S)]; walletMove(S, -summary.autoIns, S.autoInsFined ? `Car insurance + uninsured-driving fine (${S.month}/${S.year})` : `Car insurance, ${_t ? _t.label : 'No insurance'} on ${S.cars.length} car${S.cars.length > 1 ? 's' : ''} (${S.month}/${S.year})`, 'monthly_settlement'); S.autoInsFined = false; }
  if (summary.carFuel) walletMove(S, -summary.carFuel, `Car fuel (${S.month}/${S.year})`, 'monthly_settlement');
  const ccSettle = S.money._childcareSettle; S.money._childcareSettle = null;
  if (summary.living - bizSettleCosts - (ccSettle?.amount || 0)) walletMove(S, -(summary.living - bizSettleCosts - (ccSettle?.amount || 0)), `Monthly living costs (${S.month}/${S.year})`, 'monthly_settlement');
  if (ccSettle) walletMove(S, -ccSettle.amount, `Nursery / childcare for ${ccSettle.kids} child${ccSettle.kids > 1 ? 'ren' : ''} under 6. Both parents working (${S.month}/${S.year})`, 'monthly_settlement');
  if (summary.debt - bizSettleSeverancePaid) walletMove(S, -(summary.debt - bizSettleSeverancePaid), `Monthly debt payments (${S.month}/${S.year})`, 'monthly_settlement');
  if (summary.support) walletMove(S, -summary.support, `Monthly family support (${S.month}/${S.year})`, 'monthly_settlement');

  /* v676q - THE STATEMENT'S NET IS THE SUM OF THE ROWS THE SETTLEMENT POSTED.
     The rows are the money: walletMove rounds a line to the cent, moves cash by exactly that amount and records it, so a
     month's cash movement IS the sum of its posted settlement rows. summary.net was a SECOND computation of the same figure
     (Math.round of the running netDelta), and the two drift by a unit once fractional conversion amounts accumulate: 7/1998
     posted rows summing 13,049 against a stored net of 13,048, so the statement printed a net one unit short of its own lines.
     The stored net is now read off the rows that were posted for this month, so the statement's net and its settlement rows
     cannot disagree. settlementCashNet returns null for a month with no tagged rows (a save from before the tag, or a month
     whose lines have left the 400-row ledger); the running total stands in then, exactly as before. */
  const postedNet = settlementCashNet(S, S.month, S.year);
  if (postedNet != null) summary.net = Math.round(postedNet);

  settleCompanyTrusts(S);
  settleNpcCompanyHoldings(S);

  /* v2.14 §2 — manager monthly tick (loyalty, asks, skimming, quitting).
     AFTER the walletMoves above: skim money and bonuses move cash at
     once, so they must not run inside the settlement's netDelta
     accounting. Only businesses WITH a manager tick here; the unmanaged
     counter is owned by W1's tickBusinessCapacityMonth (via
     applyWorkloadMonth in §3), never here. */
  if (legallyEmployed) {
    for (const biz of [...(S.career.businesses || [])]) {
      if (biz.manager) tickManagerMonth(S, biz);
    }
  }

  /* v2.15 W2 — pension pot: this month's contributions land in the pot.
     The employee part is money already deducted from pay (the payslip's
     pension line) and the employer part is the employer's money — neither
     moves cash here. The USA 401(k) employee part is real cash out of
     the account, so it moves (with its own ledger line) inside
     accruePensionMonth. */
  if (pensionAccrual) accruePensionMonth(S, pensionAccrual);

  let hardshipThisMonth = false;
  /* GAME DESIGN credit limit (new lives only, S.rules.creditLimit): nobody can borrow without end. Cash may run to 12 months of
     living costs below zero. Past that, creditors stop lending and the player goes without: the excess is not added to the debt,
     and health, happiness and stress take a hit each month it happens. Old saves carry no flag and are unchanged. */
  if (S.rules?.creditLimit) {
    const monthlyLiving = Math.max(0, Number(summary.living) - Number(bizSettleCosts || 0));
    /* GAME DESIGN: while debt relief's seven-year credit block runs, no new credit at all: the limit is zero. */
    const creditBlocked = S.year <= (S.money.bankruptUntilYear ?? -1);
    S.money.creditBlocked = creditBlocked;
    /* GAME DESIGN: inside the block the penalty still waits for one month of living, housing and debt payments of overdraft, so a few pounds below zero is not treated as going without food. */
    const cap = creditBlocked ? Math.ceil(monthlyLiving + Math.max(0, Number(summary.housing) || 0) + Math.max(0, Number(summary.debt) || 0)) : Math.round(monthlyLiving * 12);
    if (monthlyLiving > 0) S.money.creditCap = cap; /* read by the option builder to lock luxuries at the limit */
    if ((cap > 0 || creditBlocked) && monthlyLiving > 0 && S.money.cash < -cap) {
      const unpaid = Math.round((-cap - S.money.cash) * 100) / 100;
      walletMove(S, unpaid, 'Credit limit reached: costs you went without are not added to the debt', 'credit_limit');
      /* GAME DESIGN: the health hit stops at a floor of 35. Below that, the people around you cover the basics so the slide ends, and happiness and stress stop at the standing-hardship floor/ceiling below, for the same reason. */
      const CREDIT_HEALTH_FLOOR = 35;
      if (S.player.vitals.health > CREDIT_HEALTH_FLOOR) S.player.vitals.health = Math.max(CREDIT_HEALTH_FLOOR, clamp(S.player.vitals.health - 3));
      else if ((S.money.creditHelpNoteTurn ?? -99) + 60 <= S.turn /* v385 REPEAT CAP (design call, mine): once every 5 years (v386), was yearly */ && !(creditBlocked && S.money.reliefHelpNoteSpell === S.money.bankruptUntilYear)) {
        S.money.creditHelpNoteTurn = S.turn;
        if (creditBlocked) S.money.reliefHelpNoteSpell = S.money.bankruptUntilYear; /* GAME DESIGN: once per relief spell, not every year */
        recordJournalCapped(S, 'credit_limit_help', ['You are still at the limit. Relatives and friends cover the basics, so your health stops falling, but nothing gets better until you earn or sell something.', 'Money is still at its limit. Family and friends are covering the basics and your health holds, but only earning or selling something will change it.', 'The limit has not moved. People close to you keep you fed and housed, and it will stay this way until you bring in money.'], 'money', 3);
      }
      hardshipThisMonth = true;
      hardshipHappinessHit(S, 4);
      hardshipStressHit(S, 5);
      if ((S.money.creditLimitNoteTurn ?? -99) + 60 <= S.turn /* v385 REPEAT CAP (design call, mine) */ && !(creditBlocked && S.money.reliefLimitNoteSpell === S.money.bankruptUntilYear)) {
        S.money.creditLimitNoteTurn = S.turn;
        if (creditBlocked) S.money.reliefLimitNoteSpell = S.money.bankruptUntilYear; /* GAME DESIGN: once per relief spell */
        { const _t = creditBlocked
          ? `Your debt relief is still running, so no lender will give you credit until ${S.money.bankruptUntilYear + 1}. Whatever you cannot pay, you go without: skipped meals, unpaid bills, no repairs. Only earning or selling something helps.`
          : `You are ${formatMoney(cap, S.country)} in debt, the most lenders allow (12 months of living costs). Past that: skipped meals, unpaid bills, no repairs. Debt relief clears it but blocks new credit for seven years.`;
        const _alt = creditBlocked
          ? [`Debt relief is still in force until ${S.money.bankruptUntilYear + 1}, so nobody will lend to you. What you cannot pay, you do without.`, `No credit is open to you until ${S.money.bankruptUntilYear + 1} because of your debt relief. Bills go unpaid and meals are skipped until you earn or sell something.`]
          : [`You are ${formatMoney(cap, S.country)} in debt, which is as far as lenders will go. Anything beyond that you do without.`, `Lenders have stopped at ${formatMoney(cap, S.country)} of debt. Meals, bills and repairs wait until you bring in money.`];
        recordJournalCapped(S, creditBlocked ? 'credit_limit_relief' : 'credit_limit_debt', [_t, ..._alt], 'money', 3); }
      }
    }
  }

  /* GAME DESIGN: stress eases when money is not the problem. Played defect: a man who was in debt at 26 and rich from 28 sat at 85-89% stress for seven years, because nothing ever lowered it passively. While cash is not negative and no rent is owed, stress drops 2 a month, down to a resting level of 40. Work, events and debt keep adding to it as before. */
  if (S.player.age >= 18 && S.money.cash >= 0 && !(summary.rentArrearsAdded > 0) && S.player.vitals.stress > 40) {
    S.player.vitals.stress = Math.max(40, clamp(S.player.vitals.stress - 2));
  }

  /* v3.3 (GAME DESIGN numbers, not a housing survey): the home feeds the
     people living in it. Businesses already model workspace crowding;
     the player's home fed nothing — eight in a studio felt like two in
     a villa. Count the co-resident household with the SAME residence
     rules as food billing and the childcare bill (spouse at home,
     resident minor and adult children, parents when the mode is the
     family home) against the home's rooms: an owned home's recorded
     rooms, otherwise the shape's allowance — studio 1, apartment 3,
     duplex 5, villa 8 (game allowances). More than two people per room
     costs 1 happiness and adds 1 stress each month; past three, two of
     each. Journal on tier change only. */
  {
    const SHAPE_ROOMS = { studio: 1, apartment: 3, duplex: 5, villa: 8 };
    const spousesHome = (S.relations?.spouseIds || []).map(id => S.people[id]).filter(p => p && p.alive && p.relationshipProgress?.stage !== 'separated' && p.residenceCountry === S.country).length;
    const minorsHome = (S.relations?.childIds || []).map(id => S.people[id]).filter(ch => ch && ch.alive && ch.age < 19 && ch.residenceCountry === S.country && ch.householdWith !== 'ex_spouse' && (!ch.householdWith || ch.householdWith === 'player')).length;
    const parentsHome = S.housing.mode === 'parents' ? [S.relations?.fatherId, S.relations?.motherId].map(id => id && S.people[id]).filter(p => p && p.alive).length : 0;
    const household = 1 + spousesHome + minorsHome + residentAdultChildren(S).length + parentsHome;
    const ownHome = S.housing.mode === 'owned' ? (S.housing.properties || []).find(p => p.id === S.housing.currentHomeId) : null;
    const rooms = Math.max(1, Number(ownHome?.rooms) || SHAPE_ROOMS[S.housing.currentShape] || 3);
    const crowdTier = household / rooms > 3 ? 'heavy' : household / rooms > 2 ? 'light' : 'none';
    const prevCrowdTier = S.housing.crowdingTier || 'none';
    S.housing.crowdingTier = crowdTier;
    S.housing.crowdingRooms = rooms; S.housing.crowdingHousehold = household;
    if (crowdTier !== 'none') {
      const hit = crowdTier === 'heavy' ? 2 : 1;
      hardshipThisMonth = true;
      hardshipHappinessHit(S, hit);
      hardshipStressHit(S, hit);
      if (crowdTier !== prevCrowdTier) recordJournal(S, `${household} of you in ${rooms === 1 ? 'one room' : `${rooms} rooms`}. The crowding is wearing on the household: happiness down ${hit} and stress up ${hit} a month until the hardship floor. A bigger place lifts it.`, 'housing');
    } else if (prevCrowdTier !== 'none') {
      recordJournal(S, 'Room to breathe, the crowding on the household has lifted.', 'housing');
    }
  }

  /* 15. REAL INSOLVENCY, EVICTION & BANKRUPTCY CONSEQUENCES */
  if (S.money.cash < 0||summary.rentArrearsAdded>0) {
    adjustCreditScore(S, -12);
    hardshipThisMonth = true;
    hardshipStressHit(S, 6);

    // Explicit lease evidence wins over unrelated food/debt insolvency.
    const rentMissed=S.housing.playerLease?.status==='active'?summary.rentArrearsAdded>0:S.money.cash<0;
    if(S.housing.mode==='rent'&&!rentMissed)S.money.missedRentMonths=0;
    if (S.housing.mode === 'rent'&&rentMissed) {
      S.money.missedRentMonths += 1;
      if (S.money.missedRentMonths >= 3) {
        S.money.missedRentMonths = 0;
        const oldHome = S.housing.currentHomeName;
        closePlayerLease(S,{disputed:true});
        S.housing.evictionCount = (Number(S.housing.evictionCount) || 0) + 1;
        const again = S.housing.evictionCount > 1;
        S.housing.lastEviction = { year: S.year, month: S.month, from: oldHome, again };
        if (S.country === S.homeCountry) {
          S.housing.mode = 'parents';
          S.housing.currentHomeName = 'Family Home (After Forcing out)';
          S.housing.monthlyRent = 0;
          recordJournalCapped(S, again ? 'evict_again_lease' : 'evict_first_lease', again ? [`Three more months of unpaid rent, and you lost the lease at ${oldHome}. You went back to family again.`, `Another lease gone for unpaid rent. Family took you back in.`, `The rent was missed again and the lease at ${oldHome} ended.`] : [`After 3 months of unpaid rent, your landlord terminated your lease at ${oldHome}. You packed up and moved back in with family.`], 'money', again ? 3 : 99);
        } else {
          const sharedRoom = eraLocalCost(cObj.monthlyBasket2026.rentModest * 0.55, S.country, S.year);
          S.housing.currentHomeName = 'Shared Bedspace / Room';
          S.housing.monthlyRent = sharedRoom;
          /* Already in the cheapest shared room and losing it again: the room and rent are unchanged, so the line is told once a year, not every quarter. */
          const repeatSameRoom = again && oldHome === 'Shared Bedspace / Room';
          S.housing.lastEviction.quiet = !!(repeatSameRoom && S.housing.repeatEvictionNoteYear === S.year);
          if (!S.housing.lastEviction.quiet) {
            if (repeatSameRoom) S.housing.repeatEvictionNoteYear = S.year;
            recordJournalCapped(S, again ? 'evict_again_room' : 'evict_first_room', again ? [`Forced out again, from ${oldHome}. The late payments piled up before the shared room was paid for, and you took another one at ${formatMoney(sharedRoom, S.country)}/month.`, `Forced out again. Another shared room, ${formatMoney(sharedRoom, S.country)} a month.`, `The late payments caught up with you again at ${oldHome}. You took the cheapest room you could find.`] : [`Forced out from ${oldHome} for late rent. You downgraded into a cramped shared room (${formatMoney(sharedRoom, S.country)}/mo).`], 'money', again ? 3 : 99);
          }
        }
        /* Losing the home is a real blow the first time; losing the same
           cheapest room again is the same standing hardship, not a fresh
           -14 every quarter. Both stop at a floor (lower for the first). */
        hardshipHappinessHit(S, again ? 5 : 14, again ? HARDSHIP_HAPPINESS_FLOOR : 15);
      }
    }

    /* Gulf unpaid debt travel ban realism */
    if ((S.country === 'sau' || S.country === 'uae') && S.money.cash < -eraLocalCost(cObj.monthlyBasket2026.rentStandard * 3, S.country, S.year)) {
      S.legal.travelBanInCountry = S.country;
    }

    /* Formal Bankruptcy Relief Card — ONLY if deeply insolvent AND not already in active 7-year bankruptcy! (Fixes D4/D5!) */
    const severeThreshold = -eraLocalCost(cObj.monthlyBasket2026.rentStandard * 4, S.country, S.year);
    if (S.money.cash <= severeThreshold && S.year > S.money.bankruptUntilYear && (S.cooldowns.formal_bankruptcy_filing||0)<=S.turn) {
      queueScene(S, buildInsolvencyScene(S));
    }
  } else {
    S.money.missedRentMonths = 0;
    if (S.legal.travelBanInCountry === S.country && S.money.loans.length === 0) {
      S.legal.travelBanInCountry = null;
    }
    if (S.month === 12 && S.year > S.money.bankruptUntilYear) {
      adjustCreditScore(S, 8);
    }
  }

  /* Recovery, the other half of the floor: with no standing hardship this
     month (not in the red, no arrears, no crowding, not going without),
     happiness drifts back up 2 a month toward a resting 50, the mirror of
     stress easing toward 40 above. A loss or a bad year is not permanent
     just because the player cannot afford to buy the lift back. */
  const resting = happinessRestingFor(S);
  if (S.player.age >= 18 && !hardshipThisMonth && S.money.cash >= 0 && !(summary.rentArrearsAdded > 0)
      && S.player.vitals.happiness < resting) {
    S.player.vitals.happiness = Math.min(resting, clamp(S.player.vitals.happiness + 2));
  }
  /* Settling from above (see HAPPINESS_HIGH_SETTLE): adaptation runs both
     ways, in hardship months too — a peak fades even while money is tight,
     it just never fades below the settle line on this rule alone. */
  const settleLine = resting + (HAPPINESS_HIGH_SETTLE - HAPPINESS_RESTING);
  if (S.player.age >= 18 && S.player.vitals.happiness > settleLine) {
    const fade = S.player.vitals.happiness > settleLine + 20 ? 2 : 1;
    S.player.vitals.happiness = Math.max(settleLine, clamp(S.player.vitals.happiness - fade));
  }
}

/* ============================================================================
   v2.7 — CHILD POCKET MONEY & EVENT SHOP PURCHASES
   ========================================================================== */

/* The one pocket-money rule for children (ages 6–17). Before v2.7 there was
   NO minor income system at all: the monthly settlement skipped under-18s,
   yet a schoolboy could still end up with cash from one-off events and no
   line anywhere said where it came from. Now a child with a living parent
   gets a named yearly allowance, paid once per yearly turn (see
   settleChildAllowanceYear, called from the yearly branch of
   advanceSingleTurn). The amount is a share of the country's monthly food
   basket for one adult, scaled by family wealth — richer, more generous
   families give more — and the Finance tab shows the rule itself. Under 6:
   parents buy everything directly, no pocket money. No living parent: no
   allowance (nothing is invented). At 18 the adult settlement takes over,
   including the university pocket allowance in §5 above. */
const CHILD_POCKET_SHARE = { struggling: 0.06, working: 0.10, middle: 0.18, upper_middle: 0.35, wealthy: 0.70, very_wealthy: 0.70 };

export function childPocketMoneyMonthly(S) {
  if (!S || !S.player) return 0;
  if (S.player.age < 6 || S.player.age >= 18) return 0;
  const dad = S.relations?.fatherId ? S.people[S.relations.fatherId] : null;
  const mom = S.relations?.motherId ? S.people[S.relations.motherId] : null;
  if (!((dad && dad.alive) || (mom && mom.alive))) return 0;
  /* A fortune family pays its allowance from the fund, so the amount shown
     is that allowance, not the smaller basket share below. One amount,
     shown and paid. */
  if (hasFortune(S)) return familyAllowanceMonthly(S) || 0;
  const share = CHILD_POCKET_SHARE[S.familyTier] ?? 0.18;
  return eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * share, S.country, S.year);
}

/* Nursery / childcare — a real recurring monthly bill for working parents of
   pre-school children.
   Conditions (GAME DESIGN, disclosed): charged per co-resident child under 6
   while the player is employed AND there is no co-resident spouse out of work
   (a stay-at-home parent covers care; grandparents and childminders are not
   modelled). Per-child monthly anchors, era-scaled from their source year:
   EGY 1,500 EGP (2025) — egyptke.com nursery price survey, 21 Sep 2025
   (https://www.egyptke.com/17578): 250-1,000 EGP/mo in modest districts,
   2,000-3,000 in mid-range ones; the anchor is their middle.
   GBR £691/mo before 2025, £305/mo from 2025 — Coram Family and Childcare
   Survey 2025 (https://www.coramfamilyandchildcare.org.uk/research/childcare-survey-2025/):
   25h/week nursery for under-3s averaged £159.61/week in 2024, £70.51/week in
   2025 after the funded-hours expansion; x52/12. England figures applied to
   gbr as the survey's national average (Scotland/Wales differ, not modelled).
   USA $800/mo (2024) — Care.com Cost of Care Report 2025
   (https://www.care.com/c/2025-cost-of-care-report/): the typical parent paid
   at least $9,600 on child care in 2024.
   Every other country: flat USD 400/mo 2026-equivalent (GAME DESIGN DEFAULT —
   no country source read). */
function childcareAnchorLocal(countryId, year) {
  const scale = (anchor, c, anchorYear) => Math.round(anchor * eraLocalCost(1000, c, year) / eraLocalCost(1000, c, anchorYear));
  if (countryId === 'egy') return scale(1500, 'egy', 2025);
  if (countryId === 'gbr') return year >= 2025 ? scale(305, 'gbr', 2025) : scale(691, 'gbr', 2024);
  if (countryId === 'usa') return scale(800, 'usa', 2024);
  return eraUsdCost(400, countryId, year);
}
const CHILDCARE_SOURCE_NOTE = {
  egy: 'Egypt private-nursery range (egyptke survey, Sep 2025)',
  gbr: 'Coram Childcare Survey 2025, 25h/week nursery for under-3s',
  usa: 'Care.com Cost of Care Report 2025',
};
export function childcareMonthlyCost(S) {
  if (!S || !S.player || !S.career?.employed || !S.career?.job) return { total: 0, kids: 0 };
  const spouse = (S.relations?.spouseIds || [])
    .map(id => S.people?.[id])
    .find(sp => sp && sp.alive && sp.relationshipProgress?.stage !== 'separated' && (sp.residenceCountry || S.country) === S.country);
  if (spouse && !(Number(spouse.career?.monthlyIncomeNative) > 0)) return { total: 0, kids: 0 };
  const kids = (S.relations?.childIds || []).filter(id => {
    const c = S.people?.[id];
    return c && c.alive && c.age < 6 && (c.residenceCountry || S.country) === S.country;
  });
  if (!kids.length) return { total: 0, kids: 0 };
  const per = childcareAnchorLocal(S.country, S.year);
  return { total: Math.round(per * kids.length), kids: kids.length, per,
    sourceNote: CHILDCARE_SOURCE_NOTE[S.country] || 'a typical cost, no country source read' };
}

export function settleChildAllowanceYear(S) {
  const monthly0 = childPocketMoneyMonthly(S);
  /* Family logic + cap: pocket money is spent through the year, not banked
     untouched to a fortune by 18. If last year's money is still sitting
     there (three months of allowance in cash), parents hold off — they can see
     it has not been spent. An old save's existing balance is grandfathered:
     nothing is clawed back, only future allowance pauses/spends. */
  if (monthly0 > 0 && (S.money.cash || 0) >= monthly0 * 3) {
    if (!S.money._allowanceCapExplained) { S.money._allowanceCapExplained = true;
      recordJournal(S, 'Your parents hold off on pocket money for now: last year\'s is still sitting unspent, and they cover housing, food and school already.', 'money'); }
    return 0;
  }
  const spendShare = S.player.age >= 16 ? 0.85 : S.player.age >= 12 ? 0.75 : 0.6;
  const spendOf = paid => {
    const spent = Math.min(Math.max(0, S.money.cash || 0), Math.round(paid * spendShare));
    if (spent > 0) walletMove(S, -spent, 'Pocket money spent through the year (food out, transport, clothes, phone)', 'allowance');
    return paid;
  };
  if (S && S.player && S.player.age >= 6 && S.player.age < 18 && hasFortune(S)) { const paid = payFamilyAllowanceYear(S); if (paid != null) return spendOf(paid); }
  const monthly = monthly0;
  if (monthly <= 0) return 0;
  const annual = Math.round(monthly * 12);
  walletMove(S, annual, `Pocket money from your parents (${formatMoney(monthly, S.country)}/month × 12)`, 'allowance');
  spendOf(annual);
  if (!S.money._allowanceExplained) {
    S.money._allowanceExplained = true;
    const tierLabel = (FAMILY_TIERS[S.familyTier]?.birth || 'your family');
    recordJournal(S, `Your parents give you ${formatMoney(monthly, S.country)} a month as pocket money. That is what ${tierLabel} can give, and it rises if the family does better. It is yours to spend or save; your parents still cover housing, food and school.`, 'money');
  }
  return annual;
}

/* v2.7 — the ONE way an event choice buys a durable thing. Finds the
   cheapest shop-catalogue item matching the predicate that was actually on
   sale in this year, prices it the same way the Shopping Mall does
   (convertCurrency on the catalogue's 2026 USD price — never a made-up
   local number), charges it through the ledger, and puts the item in the
   player's owned possessions, so it exists afterwards and can be resold.
   secondHand: half the catalogue price, labelled as such. Returns
   { ok, priceLocal, item, msg } — callers must check ok and must gate the
   choice with `available` on cash, so the button never promises a purchase
   the player cannot pay for. */
export function cheapestShopItem(S, predicate) {
  const year = S?.year ?? 2026;
  const matches = SHOP_MEGA_CATALOG.filter(it =>
    !String(it.id).endsWith('_sig') && shopAvailableIn(it, year) && predicate(it));
  if (!matches.length) return null;
  matches.sort((a, b) => a.priceUsd2026 - b.priceUsd2026);
  return matches[0];
}

/* v413 — ERA-AWARE SHOP PRICING: every shop price flows through here (the
   product card, purchaseShopCatalogItem, compare/wishlist, event purchases
   and the wear-out repair/parts quotes), so card, charge and quote can never
   drift apart. Base: the catalog anchor CPI-converted to the current year.

   ANCHOR TRUTH (verified against retail history): priceUsd2026 is each
   item's LAUNCH price in nominal dollars - iPhone 16: 799 (real 2024
   launch $799), iPhone 13: 799 (real 2021 launch $799), MicroTAC: 2495
   (real 1989 launch $2,495), AirPods 3rd: 179 (real $179). So there is NO
   launch premium here: an earlier draft added +15% in the launch year and
   double-counted it (iPhone 16 showed 919 against its real 799). New items
   already show their real launch price.
   - clearance -20% in an item's final catalog year, every category (TUNED,
     no source; the end-of-run discount pattern is real - Apple sold the
     iPhone 13 for $599 in 2024, we clear at 639). */
export const SHOP_CLEARANCE_PCT = 20;      /* TUNED */
export function eraPriceLocal(S, item) {
  if (!item) return 0;
  let usd = Number(item.priceUsd2026 || 0);
  if (S.year === item.yearTo) usd *= 1 - SHOP_CLEARANCE_PCT / 100;
  return Math.max(5, Math.round(convertCurrency(usd, 'usa', S.country, S.year)));
}


export function shopItemPriceLocal(S, item, { secondHand = false } = {}) {
  if (!item) return 0;
  const era = eraPriceLocal(S, item);
  return secondHand ? Math.max(5, Math.round(era * 0.5)) : era;
}

export function buyShopItemForEvent(S, item, { secondHand = false, label = null } = {}) {
  if (!item) return { ok: false, priceLocal: 0, item: null, msg: 'No matching item in the shop catalogue.' };
  const priceLocal = shopItemPriceLocal(S, item, { secondHand });
  const itemLabel = `${item.brand} ${item.name}${secondHand ? ' (second-hand)' : ''}`;
  const paid = purchase(S, priceLocal, label || `Bought ${itemLabel} (shop catalogue)`, 'cash', { category: 'lifestyle' });
  if (!paid.ok) return { ok: false, priceLocal, item, msg: paid.msg };
  if (!Array.isArray(S.inventory)) S.inventory = [];
  S.inventory.unshift({
    id: nextId(S, 'inv'),
    catalogId: item.id,
    name: itemLabel,
    category: item.category,
    boughtYear: S.year,
    boughtMonth: S.month, /* v405 wear-out */
    valueLocal: secondHand ? priceLocal : Math.round(priceLocal * 0.6),
    appreciates: !!item.appreciates
  });
  if (S.inventory.length > 60) S.inventory.length = 60;
  return { ok: true, priceLocal, item, msg: `Bought ${itemLabel} for ${formatMoney(priceLocal, S.country)}.` };
}

/* ============================================================================
   DIRECT PLAYER FINANCIAL, GOLD, REAL ESTATE & VEHICLE ACTIONS
   ========================================================================== */

/* What the 50% deposit button moves: half the cash, whole units. No raw minimum: the button works for any amount of at least 1 unit. */
export function halfDepositAmount(S) { return Math.max(0, Math.floor((Number(S.money.cash) || 0) * 0.5)); }
export function depositToSavings(S, amount) {
  const amt = Math.floor(Number(amount) || 0);
  if (amt <= 0 || S.money.cash < amt) return { ok: false, msg: 'Not enough cash.' };
  walletMove(S, -amt, `Deposited into ${S.money.bankName || 'bank'} savings`, 'bank');
  moveBalance(S, 'savings', amt, `Deposited into ${S.money.bankName || 'bank'} savings`, 'bank');
  // v2.7 savings provenance: the Banks tab shows where the balance came from.
  S.money.savingsDepositsTotal = Math.round(((Number(S.money.savingsDepositsTotal) || 0) + amt) * 100) / 100;
  return { ok: true, msg: `Deposited ${formatMoney(amt, S.country)}.` };
}

export function withdrawFromSavings(S, amount) {
  const amt = Math.floor(Number(amount) || 0);
  if (amt <= 0 || S.money.savings < amt) return { ok: false, msg: 'Not enough in savings.' };
  moveBalance(S, 'savings', -amt, `Withdrew from ${S.money.bankName || 'bank'} savings`, 'bank');
  walletMove(S, amt, `Withdrew from ${S.money.bankName || 'bank'} savings`, 'bank');
  S.money.savingsWithdrawalsTotal = Math.round(((Number(S.money.savingsWithdrawalsTotal) || 0) + amt) * 100) / 100;
  return { ok: true, msg: `Withdrew ${formatMoney(amt, S.country)}.` };
}

export function buyBankCertificate(S, amount, termYears = 1) {
  const amt = Math.floor(Number(amount) || 0);
  if(!Number.isInteger(termYears)||termYears<1||termYears>10)return{ok:false,msg:'Certificate term must be1to10whole years.'};
  if (!hasValidResidenceForBanking(S)) return { ok: false, msg: 'Opening a new bank product requires a valid residence status. Regularise your visa first.' };
  if (amt <= 0 || S.money.cash < amt) return { ok: false, msg: 'Not enough cash for the certificate.' };
  const rates = eraDepositRates(S.country, S.year);
  /* v2.15 W4 — a certificate opened while a world event is moving rates
     pays that moved rate for its whole term (the rate is locked at
     opening, like a real certificate). */
  const baseCdRate = termYears >= 3 ? rates.cd3Yr : rates.cd1Yr;
  /* v2.48 — the certificate is opened at YOUR bank, so its generosity
     factor prices the certificate too (same factor as savings). */
  const annualRate = Math.max(0.001, Number((baseCdRate * bankRateFactor(S) + worldEventEffects(S, S.country).rateShift).toFixed(4)));
  { const paid = purchase(S, amt, `Opened ${termYears}-Year Bank Certificate (${(annualRate * 100).toFixed(1)}% APY)`, 'cash', { category: 'bank' }); if (!paid.ok) return paid; }
  S.money.certificates.push({
    id: nextId(S, 'cd'),
    bankName: S.money.bankName || 'National Bank',
    principal: amt,
    annualRate,
    maturityYear: S.year + termYears,
    maturityMonth: S.month,
    country: S.country
  });
  recordJournal(S, `Locked ${formatMoney(amt, S.country)} in a ${termYears}-year ${S.money.bankName || 'bank'} certificate yielding ${(annualRate * 100).toFixed(1)}%/yr paid monthly.`, 'money');
  return { ok: true, msg: `Certificate opened at ${(annualRate * 100).toFixed(1)}%/yr.` };
}

export function buyGold21k(S, grams) {
  const g=Number(grams);
  if(!Number.isSafeInteger(g)||g<=0)return{ok:false,msg:'Enter a positive whole number of grams.'};
  const pricePerG = goldPricePerGram(S.country, S.year, 21);
  const totalCost = Math.round(g * pricePerG);
  const paid = purchase(S, totalCost, `Purchased ${g}g of 21K gold (${formatMoney(pricePerG, S.country)}/g)`, 'cash', { category: 'investment' });
  if (!paid.ok) return { ok: false, msg: `Need ${formatMoney(totalCost, S.country)} for ${g}g of 21K gold.` };
  S.money.goldGrams21k += g;
  recordJournal(S, `Bought ${g}g of 21K gold for ${formatMoney(totalCost, S.country)} as an inflation & currency hedge.`, 'money');
  return { ok: true, msg: `Bought ${g}g 21K gold.` };
}

export function sellGold21k(S, grams) {
  const g=Number(grams);
  if(!Number.isSafeInteger(g)||g<=0)return{ok:false,msg:'Enter a positive whole number of grams.'};
  if(g>S.money.goldGrams21k)return{ok:false,msg:'Not enough gold for this order.'};
  if (g <= 0) return { ok: false, msg: 'No gold to sell.' };
  const pricePerG = goldPricePerGram(S.country, S.year, 21);
  const proceeds = Math.round(g * pricePerG * 0.985); // 1.5% dealer spread
  S.money.goldGrams21k -= g;
  walletMove(S, proceeds, `Sold ${g}g of 21K gold`, 'investment');
  recordJournal(S, `Sold ${g}g of 21K gold at the bullion market for ${formatMoney(proceeds, S.country)}.`, 'money');
  return { ok: true, msg: `Sold ${g}g for ${formatMoney(proceeds, S.country)}.` };
}

/* v2.12 — the gates every personal loan passes (staff or standard): the
   bank checks age, residence, bankruptcy, credit score and the active-loan
   cap. Returns an error message or null. */
export function personalLoanGates(S) {
  if (S.player.age < 21) return 'Must be at least 21 for bank credit.';
  if (!hasValidResidenceForBanking(S)) return 'New bank credit requires a valid residence status. Regularise your visa first.';
  if (S.year <= S.money.bankruptUntilYear) return `Not being able to pay debts flag blocks new credit until ${S.money.bankruptUntilYear}.`;
  if (creditScore(S) < 560) return `Credit score (${creditScore(S)}) is too low for approval.`;
  if (S.money.loans.length >= 2) return 'Maximum active personal loans reached.';
  return null;
}

/* v381 - one payment formula for the quote and the booking, so the number the
   Borrow card shows is the number the loan record is booked at. */
export function loanMonthlyPayment(amt, annualRate, years) {
  const months = years * 12;
  const r = annualRate / 12;
  return Math.max(1, Math.ceil(r === 0 ? amt / months : (amt * r) / (1 - Math.pow(1 + r, -months))));
}
/* v381 - the personal-loan rate for this year, moved by any world event active
   now. takePersonalLoan prices at exactly this rate. */
export function personalLoanRate(S) {
  const rates = eraDepositRates(S.country, S.year);
  return Number((rates.cd1Yr + 0.055 + worldEventEffects(S, S.country).rateShift).toFixed(4));
}
/* THE CEILING IS THE BANK'S, AND IT LIVES WHERE THE LOAN IS BOOKED. The Borrow card
   has quoted 18x the monthly rent basket (Express 3x, Standard 8x, Executive 18x)
   for a while, but that figure was computed in the view: a loan booked from anywhere
   else - an event, a script, a branch - had no ceiling at all. The same figure is
   computed here, once, and bookLoanAtRate refuses anything above it. */
export function personalLoanCeilingLocal(S) {
  if (!S || !S.money) return 0;
  const cObj = getCountry(S.country);
  return Math.max(0, Math.round(eraLocalCost((cObj.monthlyBasket2026?.rentStandard || 0) * 18, S.country, S.year)));
}
export function personalLoanHeadroomLocal(S) {
  const owed = (S?.money?.loans || []).reduce((a, l) => a + (Number(l.balance) || 0), 0);
  return Math.max(0, personalLoanCeilingLocal(S) - owed);
}
function bookLoanAtRate(S, amount, years, annualRate, label) {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt)||amt<=0||amt>Number.MAX_SAFE_INTEGER)return{ok:false,msg:'Invalid finite loan amount.'};
  if(!Number.isInteger(years)||years<1||years>30)return{ok:false,msg:'Choose a whole term from1to30years.'};
  /* THE CEILING HOLDS WHEREVER THE LOAN IS BOOKED. Above it the bank says no, in the
     player's own money, and names the most it will lend and what is already owed. */
  const headroom = personalLoanHeadroomLocal(S);
  const ceiling = personalLoanCeilingLocal(S);
  if (amt > headroom) return { ok: false, msg: `The bank will lend at most ${formatMoney(headroom, S.country)} on top of what you already owe (ceiling ${formatMoney(ceiling, S.country)}).` };
  const months = years * 12;
  const monthlyPayment = loanMonthlyPayment(amt, annualRate, years);

  S.money.loans.push({
    id: nextId(S, 'loan'),
    label: `${label} (${years}y)`,
    balance: amt,
    monthlyPayment,
    annualRate,
    remainingMonths: months,
    amortizedTerm:true,
    country: S.country,
    missedMonths: 0
  });
  walletMove(S, amt, `Loan money paid out (${S.money.bankName || 'Bank'})`, 'bank');
  recordJournal(S, `Took a ${formatMoney(amt, S.country)} bank loan at ${(annualRate * 100).toFixed(1)}% (${formatMoney(monthlyPayment, S.country)}/mo for ${years} year${years === 1 ? '' : 's'}).`, 'money');
  return { ok: true, msg: `Approved for ${formatMoney(amt, S.country)}.` };
}

export function takePersonalLoan(S, amount, years = 3) {
  const gate = personalLoanGates(S);
  if (gate) return { ok: false, msg: gate };
  /* v2.15 W4 — a new loan is priced at the rate of its year, moved by
     any world event active now (cheap in 2009, dear in 1981). A loan
     already taken keeps the rate it was booked at. */
  const annualRate = personalLoanRate(S);
  return bookLoanAtRate(S, amount, years, annualRate, `${S.money.bankName || 'Bank'} Personal Loan`);
}

/* v2.12 — the staff loan: the same loan, at the staff rate from
   staffLoanTerms (the bank's own 1-year deposit rate, no markup). The
   rate is passed in by the caller, which read it from staffLoanTerms, so
   the Work tab, the Bank tab and this booking can never disagree about
   the number. Refused when the player is not bank staff, when the rate
   is not actually a staff rate (at or above the standard rate), or when
   any personal-loan gate fails. The loan is a normal loan record — it is
   repaid, missed and repossessed through the same monthly loan tick as
   every other loan. */
export function takeStaffLoan(S, amount, years = 3, staffRate) {
  const gate = personalLoanGates(S);
  if (gate) return { ok: false, msg: gate };
  /* The industry gate lives in staffLoanTerms (careerEducationEngine) —
     the handler and the Bank tab check it first. This is the same rule
     restated on the job record alone, so a direct call can never book a
     staff loan for a non-bank job: the finance tracks are 'finance'
     (core) and the V1 banking tracks 'business' and 'investment' — no
     other track carries a finance / banking industry. */
  const FINANCE_TRACKS = new Set(['finance', 'business', 'investment']);
  if (!S.career?.employed || !S.career?.job || !FINANCE_TRACKS.has(S.career.job.track)) return { ok: false, msg: 'Staff loans are only for bank staff.' };
  const rates = eraDepositRates(S.country, S.year);
  const standardRate = Number((rates.cd1Yr + 0.055).toFixed(4));
  const rate = Number(staffRate);
  if (!(rate > 0) || rate >= standardRate) return { ok: false, msg: 'That is not a staff rate. Staff borrow below the standard rate.' };
  return bookLoanAtRate(S, amount, years, rate, `${S.money.bankName || 'Bank'} Staff Loan`);
}

/* v2.9 item 9 — ONE resolver for the home the player lives in. Owned homes
   live in S.housing.properties; rented homes live only as a catalogue id in
   S.housing.currentHomeId (rentHousingUnit sets it, but the settlement used
   to look it up in owned properties and silently miss for every renter).
   Returns the owned property record, or a rented-home record built from the
   catalogue unit (with the actual rent paid and the landlord — the catalogue
   names no landlord, so a rented unit reports 'Private landlord'), or null
   when the player has no current home id (living with parents / employer
   housing). Read-only: never mutates S. */
export function resolveCurrentHome(S) {
  if (!S || !S.housing || !S.housing.currentHomeId) return null;
  const owned = (S.housing.properties || []).find(pr => pr.id === S.housing.currentHomeId);
  /* Living in a flat inside a building you own: the home is the FLAT, with
     its own area, bedrooms, bathrooms, condition, finishing and furnished
     rooms — not the whole building. Only when that unit is still owned,
     still occupied by the player, not a shop, and in the country he lives
     in. A stale unit id (sold flat, demolished building, moved out) falls
     through to the building / catalogue behaviour below, never a crash. */  if (owned && S.housing.mode === 'owned' && S.housing.currentHomeUnitId && Array.isArray(owned.units)) {
    const unit = owned.units.find(u => u && u.id === S.housing.currentHomeUnitId);
    if (unit && unit.kind !== 'shop' && unit.ownerOccupied
        && (unit.country || owned.country || S.country) === S.country) return unit;
  }
  if (owned) return owned;
  const item = getHousingFor(S.country, S.year).find(h => h.id === S.housing.currentHomeId);
  if (item) {
    return {
      ...item,
      tenure: 'rented',
      monthlyRent: Number(S.housing.monthlyRent) || 0,
      landlord: item.landlord || 'Private landlord'
    };
  }
  /* Catalogue lookup missed (e.g. rented abroad, then moved country) — the
     lease itself is still real: fall back to what the housing record knows. */
  if (S.housing.mode === 'rent') {
    return {
      id: S.housing.currentHomeId,
      name: S.housing.currentHomeName || 'Rented home',
      country: S.country,
      tenure: 'rented',
      monthlyRent: Number(S.housing.monthlyRent) || 0,
      landlord: 'Private landlord'
    };
  }
  return null;
}

export function rentalMoveInQuote(S, item) {
  const monthlyRent = Math.round(eraLocalCost(item.monthlyRent2026, S.country, S.year) * worldEventEffects(S, S.country).housePrice);
  // New explicit leases: one setup fee, one refundable deposit, one rent reserve.
  const moveInFee = monthlyRent, deposit = monthlyRent, reserve = monthlyRent;
  return { monthlyRent, moveInFee, deposit, reserve, dueOnSigning: moveInFee + deposit, cashRequired: moveInFee + deposit + reserve };
}

export function rentHousingUnit(S, catalogId) {
  const kind = S.legal.residency.kind;
  if ((kind === 'grace_period' || kind === 'undocumented') && !S.legal.citizenships.includes(S.country)) {
    return { ok: false, msg: 'Landlords here need a valid residence permit. Yours has run out, so you cannot sign a new lease until it is fixed.' };
  }
  const list = getHousingFor(S.country, S.year);
  const item = list.find(h => h.id === catalogId);
  if (!item) return { ok: false, msg: 'Property unavailable.' };

  const { monthlyRent, moveInFee, deposit, cashRequired } = rentalMoveInQuote(S, item);
  if(S.housing.playerLease?.status==='active'&&S.housing.playerLease.homeId===item.id)return{ok:false,msg:'Already leasing this home.'};
  if (S.money.cash < cashRequired) {
    return { ok: false, msg: `Need ${formatMoney(cashRequired, S.country)} cash: ${formatMoney(moveInFee, S.country)} non-refundable setup fee, one refundable deposit and one month rent reserve. Rent is billed on the next monthly turn.` };
  }

  closePlayerLease(S);
  walletMove(S, -moveInFee, `Non-refundable move-in fee for ${item.name}`, 'housing');
  walletMove(S,-deposit,`Refundable rental deposit for ${item.name}`,'housing');
  S.housing.playerLease={id:nextId(S,'lease'),homeId:item.id,name:item.name,country:S.country,deposit,status:'active',startedAt:S.year*12+S.month,landlord:`Landlord of ${item.name}`};
  clearLivedInMarks(S); S.housing.currentHomeUnitId = null;
  S.housing.mode = 'rent';
  S.housing.currentHomeId = item.id;
  S.housing.currentHomeName = item.name;
  S.housing.monthlyRent = monthlyRent;
  S.housing.rentIndexedYear = S.year;
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + item.happinessBoost);
  recordJournal(S, `Signed a lease on ${item.name} for ${formatMoney(monthlyRent, S.country)}/month.`, 'milestone');
  return { ok: true, msg: `Moved into ${item.name}!` };
}

export function buyProperty(S, catalogId, countryId = S.country, useInstallments = false, moveIn = true) {
  const targetCountry = countryId || S.country;
  const list = getHousingFor(targetCountry, S.year);
  const item = list.find(h => h.id === catalogId);
  if (!item) return { ok: false, msg: 'Property not found.' };
  const ownBlock = foreignerOwnershipBlock(S, targetCountry, item);
  if (ownBlock) return { ok: false, msg: ownBlock };

  /* v2.45: purchase prices scale with the BIS house-price factor (a 1989 UK
     home was ~20% of its 2026 price, not the CPI-implied ~35%); rents stay
     on CPI — real rents tracked consumer prices, not purchase prices. */
  const nativePrice = Math.round(eraLocalHouseCost(item.price2026, targetCountry, S.year) * worldEventEffects(S, targetCountry).housePrice);
  const nativeRentYield = Math.round(eraLocalCost(item.monthlyRent2026, targetCountry, S.year) * worldEventEffects(S, targetCountry).housePrice);

  if (!useInstallments) {
    const costInPlayerLocal = Math.round(convertCurrency(nativePrice, targetCountry, S.country, S.year));
    return finalizePropertyPurchase(S, {
      catalogId: item.id,
      name: item.name,
      country: targetCountry,
      city: item.city,
      tier: item.tier,
      rooms: item.rooms,
      /* The deed carries what the catalog says it is, so the elevation and
         the floor plan read the same shape the listing sold. */
      shape: shapeForKind(item.kind),
      areaM2: item.areaM2,
      nativeValue: nativePrice,
      nativeMonthlyRent: nativeRentYield,
      downInPlayerLocal: costInPlayerLocal,
      happinessBoost: item.happinessBoost + 4
    }, null, { moveIn });
  }

  const downPct = item.offPlanAvailable ? (item.downPaymentPct || 0.10) : 0.20;
  const years = item.offPlanAvailable ? (item.installmentYears || 7) : 15;
  const nativeDown = Math.round(nativePrice * downPct);
  const downInPlayerLocal = Math.round(convertCurrency(nativeDown, targetCountry, S.country, S.year));
  const months = years * 12;
  /* v2.15 W4 — a bank mortgage is priced at the real rate for the era:
     the same house costs far more per month when it is bought in a
     high-rate year (1981 America) than in a low-rate year (2009). A
     developer Aqsat stays a flat developer markup — no bank rate in it. */
  let nativeRemaining;
  let nativeMonthlyInst;
  let planKind;
  let annualRate = null;
  if (item.offPlanAvailable) {
    nativeRemaining = Math.round((nativePrice - nativeDown) * 1.18);
    nativeMonthlyInst = Math.round(nativeRemaining / months);
    planKind = `${years}-year developer Aqsat`;
  } else {
    const loanRates = eraLoanRates(targetCountry, S.year);
    annualRate = loanRates.mortgageRate;
    nativeMonthlyInst = monthlyMortgagePayment(nativePrice - nativeDown, years, loanRates.mortgageRate);
    nativeRemaining = Math.round(nativeMonthlyInst * months);
    planKind = `${years}-year mortgage at ${(loanRates.mortgageRate * 100).toFixed(1)}%/yr`;
  }
  /* No cash-only wall and no free credit either: the bank checks income
     and credit before a mortgage is signed. */
  const monthlyLocal = Math.round(convertCurrency(nativeMonthlyInst, targetCountry, S.country, S.year));
  const approval = bankLoanApproval(S, { monthlyLocal, amountLocal: Math.round(convertCurrency(nativePrice - nativeDown, targetCountry, S.country, S.year)) });
  if (!approval.ok) return { ok: false, msg: approval.msg, approval };
  return finalizePropertyPurchase(S, {
    catalogId: item.id,
    name: item.name,
    country: targetCountry,
    city: item.city,
    tier: item.tier,
    rooms: item.rooms,
    shape: shapeForKind(item.kind),
    areaM2: item.areaM2,
    nativeValue: nativePrice,
    nativeMonthlyRent: nativeRentYield,
    downInPlayerLocal,
    happinessBoost: item.happinessBoost + 4
  }, { months, nativeRemaining, nativeMonthlyInst, planKind, annualRate, approval, bankKind: item.offPlanAvailable ? 'developer' : 'mortgage', lender: item.offPlanAvailable ? 'Developer' : 'Bank' }, { moveIn });
}

export function moveIntoOwnedProperty(S, propId) {
  migrateBuildingUnits(S);
  const prop = S.housing.properties.find(p => p.id === propId);
  if (prop?.units?.length) return { ok: false, msg: 'That is a building of flats. Open it and move into the flat you want; the others stay yours to let or sell.' };
  if (!prop || prop.country !== S.country) return { ok: false, msg: 'Property is in another country.' };
  /* Batch56 playtest: a standalone home already sold (or listed)
     could still be moved into before it closed, though the flat
     rows refuse both. The sale is the reason named first. */
  if (prop.salePending) return { ok: false, msg: `${prop.name} ${saleStatePhrase(prop)}.` };
  /* v2.15 W1 — moving in ends the tenancy: the tenant leaves and the
     deposit is settled against any real damage. */
  /* A let home is not ours to enter until the lease ends: moving in used to send the tenant away mid-lease with the deposit
     refunded and no word. Stop Lease is the explicit way to end it. */
  const let_ = prop.landlord && prop.landlord.tenant ? prop.landlord : null;
  if (let_ && Number(let_.lease && let_.lease.monthsLeft) > 0) {
    const n = Math.round(Number(let_.lease.monthsLeft));
    return { ok: false, msg: `${let_.tenant.name} has ${n} month${n === 1 ? '' : 's'} left on the lease. Move in when it ends, or stop the lease first.` };
  }
  if (prop.landlord && prop.landlord.tenant) endTenancy(S, prop, 'you moved in');
  prop.rentedOut = false;
  closePlayerLease(S);
  clearLivedInMarks(S); S.housing.currentHomeUnitId = null;
  S.housing.mode = 'owned';
  S.housing.currentHomeId = prop.id;
  S.housing.currentHomeName = prop.name;
  S.housing.monthlyRent = 0;
  recordJournal(S, `Moved into your owned home: ${prop.name}.`, 'life');
  return { ok: true, msg: `Now living in ${prop.name}.` };
}

export function togglePropertyRental(S, propId) {
  migrateBuildingUnits(S);
  const prop = S.housing.properties.find(p => p.id === propId);
  if (prop?.units?.length) return { ok: false, msg: 'That is a building of flats. Let each flat on its own row.' };
  if (!prop) return { ok: false, msg: 'Property not found.' };
  if (prop.id === S.housing.currentHomeId && S.housing.mode === 'owned') {
    return { ok: false, msg: 'Move out first before renting out the home you live in.' };
  }
  if(prop.ruralCabin)return{ok:false,msg:'This rural cabin is for your own use; it cannot be let.'};
  /* Batch55 playtest: a standalone home already sold took a new
     tenant who moved in before it closed, and a sold tenanted
     home had its tenant sent away though the sale said the
     tenant stays. A listed home takes no new tenant either,
     as the flat rows already refuse; ending a tenancy while
     only listed stays open. */
  if (prop.salePending && (!prop.rentedOut || prop.salePending.accepted)) {
    const tenant = prop.landlord?.tenant;
    return { ok: false, msg: prop.salePending.accepted && tenant
      ? `${prop.name} ${saleStatePhrase(prop)}. ${tenant.name} stays there under the new owner, so the rental contract cannot be ended now. Nothing was changed.`
      : `${prop.name} ${saleStatePhrase(prop)}. A new tenant cannot move in now. Nothing was changed.` };
  }
  prop.rentedOut = !prop.rentedOut;
  /* v2.15 W1 — listing it finds a named tenant at once (deposit
     posted now, at the player's own action); taking it off the
     market ends the tenancy and settles the deposit. */
  if (prop.rentedOut && prop.tenantMode !== 'short_term') {
    const found = findTenant(S, prop, { postNow: true });
    return { ok: true, msg: `Listed ${prop.name} for tenant rental income. ${found.msg}` };
  }
  if (!prop.rentedOut && prop.landlord && prop.landlord.tenant) {
    const ended = endTenancy(S, prop, 'you took it off the rental market');
    return { ok: true, msg: `Took ${prop.name} off the rental market. ${ended.msg || ''}` };
  }
  return { ok: true, msg: prop.rentedOut ? `Listed ${prop.name} for tenant rental income.` : `Took ${prop.name} off the rental market.` };
}

/* v2.45 (parent-approved): one-tap "Move out & lease" for the lived-in home.
   Before, a player living in their only-owned home saw no lease action at all.
   Needs another owned, tenant-free, same-country home to move into; otherwise
   a clear message about what's needed. */
export function moveOutAndLeaseProperty(S, propId) {
  const prop = S.housing.properties.find(p => p.id === propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  if (!(prop.id === S.housing.currentHomeId && S.housing.mode === 'owned')) {
    return { ok: false, msg: 'You do not live in this home.' };
  }
  if (prop.ruralCabin) return { ok: false, msg: 'This rural cabin is for your own use; it cannot be let.' };
  if (prop.salePending) return { ok: false, msg: `${prop.name} ${saleStatePhrase(prop)}. Its letting cannot be changed now. Nothing was changed.` };
  const alt = S.housing.properties.find(p => p.id !== prop.id && p.country === S.country && !p.ruralCabin && !p.landlord?.tenant);
  if (!alt) {
    return { ok: false, msg: 'You need somewhere else to live first. Buy or sign a lease on another home, then you can lease this one out.' };
  }
  const mv = moveIntoOwnedProperty(S, alt.id);
  if (!mv.ok) return mv;
  const lease = togglePropertyRental(S, prop.id);
  if (!lease.ok) return lease;
  recordJournal(S, `Moved into ${alt.name} and leased out ${prop.name}.`, 'milestone');
  return { ok: true, msg: `Moved into ${alt.name}. ${lease.msg}`, alt, prop };
}

export function buyVehicle(S, carCatalogId, opts = {}) {
  if (S.player.age < 18) return { ok: false, msg: 'Must be 18+ to purchase and register a car.' };
  const avail = getCarsForYear(S.year);
  const carItem = avail.find(c => c.id === carCatalogId);
  if (!carItem) return { ok: false, msg: 'Model not sold in this era.' };

  const localPrice = Math.round(convertCurrency(carItem.priceUsd2026, 'usa', S.country, S.year));
  const isLuxuryNonEv = carItem.tier === 'luxury' || carItem.tier === 'executive';
  const finalPrice = Math.round(localPrice * carImportDutyMult(S, isLuxuryNonEv));
  const monthlyUpkeep = Math.round(convertCurrency(carItem.monthlyUpkeepUsd2026, 'usa', S.country, S.year));

  return finalizeCarPurchase(S, {
    catalogId: carItem.id,
    name: carItem.name,
    tier: carItem.tier,
    body: carItem.body,
    fullPrice: finalPrice,
    monthlyUpkeep,
    happinessBoost: carItem.prestige >= 8 ? 8 : 4
  }, { useAutoLoan: !!opts.useAutoLoan });
}

/* v494 RENEW THE REGISTRATION. Egypt charges one bundled receipt: three statutory layers by engine capacity plus compulsory
   insurance. The figure is the sourced sheet's, worked from this car's own capacity; where the catalogue row has no Egyptian
   engine figure the renewal is refused rather than priced off a guessed capacity. The money leaves cash and is recorded on
   the car so the running total can say what registration has cost. */
/* v494 THE YEARLY BILLS. Comprehensive cover is 2.5% of what the car cost, and the dealer service is the sheet's class figure;
   each is paid once a year per car, refuses when cash is short, and records the year it covers so the card can say so. */
/* v494 REPAIR A CAR. The price is the sourced parts midpoint for this car's band plus the disclosed labour allowance; the days
   out of use are the game's assumption. A repair refuses when cash is short, when the band has no row, and while the car is
   already in the workshop. Condition moves up a fixed step, which the message states. */
export function repairCar(S, carId, repair) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  if ((car.country || S.country) !== 'egy') {
    /* Modelled local price: a share of what the car is worth here. */
    const share = { brakes: 0.02, tyres: 0.025, battery: 0.012, clutch: 0.045,
      engine: 0.09, gearbox: 0.08, suspension: 0.04, aircon: 0.03 }[String(repair).toLowerCase()] ?? 0.03;
    const cost = Math.max(1, Math.round((Number(car.valueLocal) || 0) * share));
    if ((Number(S.money?.cash) || 0) < cost)
      return { ok: false, msg: `${repair} on the ${car.name} costs ${formatMoney(cost, S.country)} here.` };
    walletMove(S, -cost, `${repair}, ${car.name}`, 'lifestyle');
    car.ledger = car.ledger || { fuel: 0, upkeep: 0, repairs: 0, months: 0, price: 0 };
    car.ledger.repairs = Math.round((car.ledger.repairs || 0) + cost);
    car.condition = Math.min(100, Math.round((Number(car.condition) || 0) + 15));
    recordJournal(S, `${repair} done on your ${car.name} for ${formatMoney(cost, S.country)}.`, 'money');
    return { ok: true, msg: `${repair} done on the ${car.name}: ${formatMoney(cost, S.country)}.` };
  }
  const classId = String(car.class || '').toLowerCase();
  const quote = repairQuoteForYear(repairQuoteFor(repair, repairBandFor(classId)), S.country, S.year);
  if (!quote) return { ok: false, msg: `No Egyptian parts row for ${repair} on this class of car, so there is no figure to charge.` };
  if (car.workshopUntil && Number(car.workshopUntil.year) >= Number(S.year) && Number(car.workshopUntil.month) >= Number(S.month || 1)) {
    return { ok: false, msg: `The ${car.name} is already in the workshop.` };
  }
  const cash = Number(S.money?.cash) || 0;
  if (cash < quote.total) return { ok: false, msg: `${repair} on the ${car.name} costs ${formatMoney(quote.total, S.country)} and you have ${formatMoney(cash, S.country)} in cash.` };
  walletMove(S, -quote.total, `${repair}, ${car.name}`, 'lifestyle');
  car.ledger = car.ledger || { fuel: 0, upkeep: 0, repairs: 0, months: 0, price: 0 };
  car.ledger.repairs = Math.round((car.ledger.repairs || 0) + quote.total);
  car.condition = Math.min(100, Math.round((Number(car.condition) || 0) + 15));
  const days = Number(quote.waitDays) || 0;
  car.workshopUntil = days >= 7
    ? { year: S.year, month: Math.min(12, Number(S.month || 1) + 1) }
    : { year: S.year, month: Number(S.month || 1) };
  recordJournal(S, `${repair} done on your ${car.name} for ${formatMoney(quote.total, S.country)}: parts ${formatMoney(quote.partsMid, S.country)} and a labour allowance of ${formatMoney(quote.labour, S.country)}.`, 'money');
  return { ok: true, msg: `${repair} done on the ${car.name}: ${formatMoney(quote.total, S.country)}, out of use ${days} day${days === 1 ? '' : 's'}.` };
}

export function payCarInsurance(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  const value = Math.max(0, Math.round(Number(car.ledger && car.ledger.price) || Number(car.valueLocal) || 0));
  if (!value) return { ok: false, msg: `No price recorded for the ${car.name}, so its premium cannot be worked out.` };
  if (Number(car.insurance && car.insurance.paidYear) === Number(S.year)) return { ok: false, msg: `Cover for the ${car.name} is already paid for ${S.year}.` };
  const prem = comprehensivePremiumFor(value);
  const cash = Number(S.money?.cash) || 0;
  if (cash < prem.premium) return { ok: false, msg: `Comprehensive cover on the ${car.name} costs ${formatMoney(prem.premium, S.country)} and you have ${formatMoney(cash, S.country)} in cash.` };
  walletMove(S, -prem.premium, `Comprehensive cover, ${car.name}`, 'lifestyle');
  car.insurance = { comprehensive: true, paidYear: S.year, premium: prem.premium };
  recordJournal(S, `Paid ${formatMoney(prem.premium, S.country)} for comprehensive cover on your ${car.name} for ${S.year}.`, 'money');
  return { ok: true, msg: `Comprehensive cover paid on the ${car.name}: ${formatMoney(prem.premium, S.country)}.` };
}

export function payCarService(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  if ((car.country || S.country) !== 'egy') {
    if (Number(car.servicedYear) === Number(S.year)) return { ok: false, msg: `The ${car.name} has already been serviced in ${S.year}.` };
    const cost = Math.max(1, Math.round(eraLocalCost(450, S.country, S.year)));
    if ((Number(S.money?.cash) || 0) < cost)
      return { ok: false, msg: `The service on the ${car.name} costs ${formatMoney(cost, S.country)} here.` };
    walletMove(S, -cost, `Scheduled service, ${car.name}`, 'lifestyle');
    car.servicedYear = S.year;
    car.ledger = car.ledger || { fuel: 0, upkeep: 0, repairs: 0, months: 0, price: 0 };
    car.ledger.servicePaid = Math.round((car.ledger.servicePaid || 0) + cost);
    recordJournal(S, `Serviced your ${car.name} for ${formatMoney(cost, S.country)}.`, 'money');
    return { ok: true, msg: `Service done on the ${car.name}: ${formatMoney(cost, S.country)}.` };
  }
  const svcSheet = serviceCostPerYear(String(car.class || '').toLowerCase());
  if (!svcSheet) return { ok: false, msg: 'No Egyptian service row for this class of car, so there is no figure to charge.' };
  /* v496: the dealer sheet is published in today's pounds; a 1987 service is charged its 1987 equivalent. */
  const svcFactor = priceFactor(S.country, S.year);
  const svc = { ...svcSheet, yearly: svcFactor === 1 ? svcSheet.yearly : Math.round(svcSheet.yearly * svcFactor * 100) / 100 };
  if (Number(car.servicedYear) === Number(S.year)) return { ok: false, msg: `The ${car.name} has already been serviced in ${S.year}.` };
  const cash = Number(S.money?.cash) || 0;
  if (cash < svc.yearly) return { ok: false, msg: `The service on the ${car.name} costs ${formatMoney(svc.yearly, S.country)} and you have ${formatMoney(cash, S.country)} in cash.` };
  walletMove(S, -svc.yearly, `Scheduled service, ${car.name}`, 'lifestyle');
  car.servicedYear = S.year;
  car.ledger = car.ledger || { fuel: 0, upkeep: 0, repairs: 0, months: 0, price: 0 };
  car.ledger.servicePaid = Math.round((car.ledger.servicePaid || 0) + svc.yearly);
  recordJournal(S, `Serviced your ${car.name} at the dealer for ${formatMoney(svc.yearly, S.country)}.`, 'money');
  return { ok: true, msg: `Service done on the ${car.name}: ${formatMoney(svc.yearly, S.country)}.` };
}

export function renewCarRegistration(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  if ((car.country || S.country) !== 'egy') {
    /* Yearly registration and road tax where the car lives, modelled
       as a share of its value. Once a year. */
    if (Number(car.registration?.paidYear) === Number(S.year))
      return { ok: false, msg: `Registration on the ${car.name} is already paid for ${S.year}.` };
    const cost = Math.max(1, Math.round((Number(car.valueLocal) || 0) * 0.012));
    if ((Number(S.money?.cash) || 0) < cost)
      return { ok: false, msg: `Renewing registration on the ${car.name} costs ${formatMoney(cost, S.country)} here.` };
    walletMove(S, -cost, `Registration renewal, ${car.name}`, 'lifestyle');
    car.registration = car.registration || { totalPaid: 0, renewals: 0 };
    car.registration.totalPaid = Math.round((car.registration.totalPaid || 0) + cost);
    car.registration.renewals = (car.registration.renewals || 0) + 1;
    car.registration.paidYear = S.year;
    recordJournal(S, `Renewed registration and road tax on your ${car.name} for ${formatMoney(cost, S.country)}.`, 'money');
    return { ok: true, msg: `Registration renewed on the ${car.name}: ${formatMoney(cost, S.country)}.` };
  }
  const ccRow = engineCcForCar(car);
  if (!ccRow) return { ok: false, msg: `No Egyptian engine figure for the ${car.name}, so the registration charge cannot be worked out.` };
  const renewal = registrationRenewalFor({ engineCc: ccRow.cc, priceLocal: Math.max(0, Number(car.ledger?.price) || 0), modelYear: car.boughtYear || S.year, year: S.year });
  /* v670: the receipt is priced in the life's year by the same function the card renders, so the charge and the card can
     never show two numbers. A dated line keeps the law's own figure; a layer with no published figure for this year is
     left out of the charge and named in the message rather than filled with a scaled modern one. */
  const shown = renewalLinesInEra(renewal, priceFactor(S.country, S.year));
  if (shown.total == null) return { ok: false, msg: 'No registration layer has a published figure for this car in this year, so it cannot be charged.' };
  renewal.lines = shown.lines;
  renewal.total = shown.total;
  const missing = shown.unpublished;
  const cash = Number(S.money?.cash) || 0;
  if (cash < renewal.total) return { ok: false, msg: `Renewing the registration on the ${car.name} costs ${formatMoney(renewal.total, S.country)} and you have ${formatMoney(cash, S.country)} in cash.` };
  walletMove(S, -renewal.total, `Registration renewal, ${car.name}`, 'lifestyle');
  car.registration = car.registration || { totalPaid: 0, renewals: 0 };
  car.registration.totalPaid = Math.round((car.registration.totalPaid || 0) + renewal.total);
  car.registration.renewals = (car.registration.renewals || 0) + 1;
  car.registration.paidYear = S.year;
  recordJournal(S, `Renewed the registration on your ${car.name} for ${formatMoney(renewal.total, S.country)}: ${renewal.lines.filter(l => Number.isFinite(l.amount)).map(l => `${l.label} ${formatMoney(l.amount, S.country)}`).join(', ')}${missing ? ` (${missing} layer${missing === 1 ? '' : 's'} not published for ${S.year}, not charged)` : ''}.`, 'money');
  return { ok: true, msg: `Registration renewed on the ${car.name}: ${formatMoney(renewal.total, S.country)}${missing ? `, with ${missing} layer${missing === 1 ? '' : 's'} of the receipt not published for ${S.year}` : ''}.` };
}

export function sellVehicle(S, carId) {
  const idx = S.cars.findIndex(c => c.id === carId);
  if (idx < 0) return { ok: false, msg: 'Vehicle not found.' };
  const car = S.cars[idx];
  const resale = carResaleLocal(S, car);
  if (!resale.ok) return { ok: false, msg: resale.msg };
  /* The price is in the car's country money; you are paid in yours.
     A loan on this car is settled from the price first: the bank
     holds the title until it is paid. */
  const carCountry = car.country || S.country;
  const proceeds = Math.max(1, Math.round(convertCurrency(resale.value, carCountry, S.country, S.year)));
  const loans = (S.money.loans || []).filter(l => l.assetKind === 'car' && l.carId === car.id);
  const owed = loans.reduce((n, l) => n + Math.round(convertCurrency(
    Number(l.balance) || 0, l.country || S.country, S.country, S.year)), 0);
  if (owed > proceeds + Math.max(0, Number(S.money.cash) || 0)) {
    return { ok: false, msg: `The bank holds the title: ${formatMoney(owed, S.country)} is still owed and the car sells for ${formatMoney(proceeds, S.country)}. Pay the loan down first.` };
  }
  S.cars.splice(idx, 1);
  walletMove(S, proceeds, `Sold ${car.name}`, 'lifestyle');
  if (owed > 0) {
    walletMove(S, -owed, `Settled auto loan on ${car.name}`, 'debt');
    S.money.loans = S.money.loans.filter(l => !loans.includes(l));
  }
  const lg = car.ledger;
  const fxNote = carCountry !== S.country
    ? ` Sold in ${getCountry(carCountry).name} for ${formatMoney(Math.round(resale.value), carCountry)}, converted at ${convertCurrency(1, carCountry, S.country, S.year).toFixed(4)} ${getCountry(S.country).currency} per ${getCountry(carCountry).currency}.` : '';
  recordJournal(S, `Sold your ${car.name} for ${formatMoney(proceeds, S.country)}${owed ? ` and settled its auto loan of ${formatMoney(owed, S.country)}` : ''}.${fxNote}${lg ? ` You paid ${formatMoney(lg.price, S.country)} for it.` : ''}`, 'money');
  return { ok: true, msg: `Sold ${car.name} for ${formatMoney(proceeds, S.country)}${owed ? `, auto loan settled (${formatMoney(owed, S.country)})` : ''}.`, proceeds, loanSettled: owed };
}

/* Cleanly convert liquid money when migrating countries while preserving native property holdings! */
export function convertFinancesOnCountryMove(S, fromCountry, toCountry) {
  if (fromCountry === toCountry) return;
  // FX is a balance change like any other: every converted balance writes a
  // ledger line (was: silent in-place rewrites, invisible to the ledger).
  // v2.9 B9: routed through walletMove / moveBalance, so the minor floor
  // (cash never below 0 for under-18s) and the "only moveBalance assigns
  // savings" rule hold here too. Identical result: the converted value is
  // always >= 0, so neither floor ever binds on an FX move, and the ledger
  // line keeps the same label, category and amount. A zero-delta conversion
  // writes no line (walletMove skips zero moves).
  const fxMove = (account, oldVal, newVal, label) => {
    const d = Math.round((newVal - oldVal) * 100) / 100;
    if (d === 0) return;
    if (account === 'cash') walletMove(S, d, label, 'fx');
    else moveBalance(S, 'savings', d, label, 'fx');
    if (S.ledger?.[0]?.category === 'fx') S.ledger[0].currency = getCountry(toCountry).currency; /* the balance after a conversion is in the new currency, and the line says so */
  };
  { const o = S.money.cash, n = convertCurrency(o, fromCountry, toCountry, S.year); fxMove('cash', o, n, `Currency conversion, cash: ${formatMoney(o, fromCountry)} became ${formatMoney(n, toCountry)} (a change of currency, not a cost)`); }
  { const o = S.money.savings, n = convertCurrency(o, fromCountry, toCountry, S.year); fxMove('savings', o, n, `Currency conversion, savings: ${formatMoney(o, fromCountry)} became ${formatMoney(n, toCountry)} (a change of currency, not a cost)`); }
  S.money.remittanceMonthlyLocal = Math.round(convertCurrency(S.money.remittanceMonthlyLocal, fromCountry, toCountry, S.year));
  for(const key of ['statePensionMonthly','privateDrawdownMonthly'])if(Number.isFinite(S.career[key]))S.career[key]=Math.max(0,Math.round(convertCurrency(S.career[key],fromCountry,toCountry,S.year)));
  /* v2.38 — unemployment insurance is tied to the country that insured the
     job; leaving the country ends the claim (ILOE/ALG/a-kassa all stop or
     lapse when you move abroad, except narrow EU portability we do not model). */
  if(S.career.unemployment){recordJournal(S,`Moving to ${countryNameInSentence(toCountry)} ends your pay while you have no job. It only covers work in its own country.`,'money');S.career.unemployment=null;}
  S.career.monthlyPension=Math.max(0,Math.round(convertCurrency(S.career.monthlyPension||0,fromCountry,toCountry,S.year)));
  const pension=S.career.market?.pension;
  if(pension){
    for(const key of ['pot','employeeTotal','employerTotal','growthTotal'])pension[key]=Math.max(0,Math.round(convertCurrency(pension[key]||0,fromCountry,toCountry,S.year)));
    if(pension.paidOut)for(const key of ['pot','monthlyTopUp','remaining'])pension.paidOut[key]=Math.max(0,Math.round(convertCurrency(pension.paidOut[key]||0,fromCountry,toCountry,S.year)));
    for(const row of pension.history||[])for(const key of ['employee','employer','growth','pot'])if(Number.isFinite(row[key]))row[key]=Math.round(convertCurrency(row[key],fromCountry,toCountry,S.year));
  }


  for(const couple of S.marriage?.couples||[])for(const key of ['mahrPrompt','mahrPromptPaid','mahrDeferred','mahrDeferredPaid','qaimaValueLocal'])if(Number.isFinite(couple.money?.[key]))couple.money[key]=Math.round(convertCurrency(couple.money[key],fromCountry,toCountry,S.year));
  for(const contract of S.marriage?.contracts||[])for(const key of ['mahrPrompt','mahrPromptPaid','mahrDeferred','mahrDeferredPaid','qaimaValueLocal'])if(Number.isFinite(contract[key]))contract[key]=Math.round(convertCurrency(contract[key],fromCountry,toCountry,S.year));

  /* Liquidate certificates cleanly on international bank move (without penalty) */
  for (const cd of S.money.certificates) {
    const valNew = Math.round(convertCurrency(cd.principal, cd.country || fromCountry, toCountry, S.year));
    moveBalance(S, 'savings', valNew, `Certificate liquidated on move (${cd.bankName})`, 'bank');
  }
  S.money.certificates = [];

  /* A loan the player chose to keep in its original currency on a move
     home stays in that currency: the monthly settlement converts each
     payment into household money at that month's rate, so the balance
     itself is not rewritten. Every other loan converts once here. */
  for (const loan of S.money.loans) {
    loan.country = loan.country || fromCountry;
    if (loan.keepOriginalCurrency) continue;
    loan.balance = Math.round(convertCurrency(loan.balance, loan.country, toCountry, S.year));
    loan.monthlyPayment = Math.round(convertCurrency(loan.monthlyPayment, loan.country, toCountry, S.year));
    loan.country = toCountry;
  }

  /* Cars the player decided about before a move home keep that decision:
     shipped cars travel, stored cars stay where they are. Only cars with
     no decision are sold cleanly when moving overseas (except overland
     Gulf <-> Gulf, where the car drives across). */
  const bothGulf = ['sau', 'uae'].includes(fromCountry) && ['sau', 'uae'].includes(toCountry);
  const decidedCars = S.cars.filter(car => ['ship', 'store'].includes(car.moveDecision));
  const undecidedCars = S.cars.filter(car => !decidedCars.includes(car));
  for (const car of decidedCars) {
    /* Phase A: a stored car keeps its native value where it sits; only
       the player's-money copy is re-expressed, once. Converting
       valueLocal and later converting it again at sale was the money
       printer. A shipped car is re-based in its new country. */
    const native = car.nativeValue == null
      ? Math.round(convertCurrency(Number(car.valueLocal) || 0, fromCountry, car.country || fromCountry, S.year))
      : Number(car.nativeValue) || 0;
    car.monthlyUpkeep = Math.round(convertCurrency(car.monthlyUpkeep, fromCountry, toCountry, S.year));
    if (car.moveDecision === 'ship') {
      car.valueLocal = Math.round(convertCurrency(native, car.country || fromCountry, toCountry, S.year));
      car.nativeValue = car.valueLocal;
      car.country = toCountry; car.storedAbroad = false;
    }
    if (car.moveDecision === 'store') {
      car.nativeValue = native;
      car.country = fromCountry; car.storedAbroad = true;
      car.valueLocal = Math.round(convertCurrency(native, fromCountry, toCountry, S.year));
    }
  }
  if (!bothGulf && undecidedCars.length > 0) {
    let carSaleNew = 0;
    for (const car of undecidedCars) {
      const native = car.nativeValue == null ? Number(car.valueLocal) || 0 : Number(car.nativeValue) || 0;
      carSaleNew += Math.round(convertCurrency(native, car.country || fromCountry, toCountry, S.year));
    }
    const count = undecidedCars.length;
    S.cars = decidedCars;
    if (carSaleNew > 0) {
      walletMove(S, carSaleNew, `Sold ${count > 1 ? 'vehicles' : 'car'} before relocating abroad`, 'lifestyle');
      recordJournal(S, `Sold your ${count > 1 ? 'vehicles' : 'car'} before relocating abroad (+${formatMoney(carSaleNew, toCountry)}).`, 'money');
    } else {
      /* A gifted or old car can carry no recorded value. It still must
         not vanish silently: the journal names it and says no money
         came from it, so the player can see where it went. */
      recordJournal(S, `Your ${undecidedCars.map(c => c.name).join(' and ')} stayed behind when you moved. No value was recorded for ${count > 1 ? 'them' : 'it'}, so no sale money came from ${count > 1 ? 'them' : 'it'}.`, 'money');
    }
  } else {
    for (const car of undecidedCars) {
      const native = car.nativeValue == null
        ? Math.round(convertCurrency(Number(car.valueLocal) || 0, fromCountry, car.country || fromCountry, S.year))
        : Number(car.nativeValue) || 0;
      car.valueLocal = Math.round(convertCurrency(native, car.country || fromCountry, toCountry, S.year));
      car.monthlyUpkeep = Math.round(convertCurrency(car.monthlyUpkeep, fromCountry, toCountry, S.year));
      if (bothGulf) { car.country = toCountry; car.nativeValue = car.valueLocal; }
      else car.nativeValue = native;
    }
    S.cars = [...decidedCars, ...undecidedCars];
  }

  /* Update primary bank to a real bank in the destination country */
  const newBanks = getBanksFor(toCountry, S.year);
  if (newBanks.length) {
    S.money.bankId = newBanks[0].id;
    S.money.bankName = newBanks[0].name;
  }

  /* Re-express property valuations in new local currency while keeping nativeValue intact!
     v675 - through the one writer, so the house-price index and the improvements travel with it instead of being dropped
     by a bare conversion. S.country is held at the destination for the length of the loop because the writer reads it as
     the money to express the value in, and put back afterwards so nothing else here sees a moved player. */
  const playerCountryBeforeMove = S.country;
  S.country = toCountry;
  for (const prop of S.housing.properties) {
    setPropertyValueLocal(S, prop);
    prop.installmentRemaining = Math.round(convertCurrency(prop.nativeInstallmentRemaining || 0, prop.country, toCountry, S.year));
    if (prop.country !== toCountry && prop.id === S.housing.currentHomeId && !prop.moveDecision) {
      prop.rentedOut = true; // No decision was made, so the home left behind is let while living abroad.
    }
  }
  S.country = playerCountryBeforeMove;

  /* FX-Convert ALL Extended Assets & Liabilities (Zero 50x Currency Drift Bug!) */
  for (const pos of (S.investments || [])) {
    pos.valueLocal = Math.max(1, Math.round(convertCurrency(pos.valueLocal, fromCountry, toCountry, S.year)));
    pos.costBasisLocal = Math.max(1, Math.round(convertCurrency(pos.costBasisLocal || pos.valueLocal, fromCountry, toCountry, S.year)));
  }
  for (const inv of (S.inventory || [])) {
    inv.valueLocal = Math.max(1, Math.round(convertCurrency(inv.valueLocal, fromCountry, toCountry, S.year)));
  }
  for (const cc of (S.creditCards || [])) {
    cc.limit = Math.max(100, Math.round(convertCurrency(cc.limit, fromCountry, toCountry, S.year)));
    cc.balance = Math.max(0, Math.round(convertCurrency(cc.balance, fromCountry, toCountry, S.year)));
  }
  for (const bp of (S.bnplPlans || [])) {
    bp.balanceRemaining=Math.max(0,Math.round(convertCurrency(bp.balanceRemaining??bp.monthlyPay*bp.monthsLeft,fromCountry,toCountry,S.year)));
    bp.monthlyPay = Math.max(1, Math.round(convertCurrency(bp.monthlyPay, fromCountry, toCountry, S.year)));
  }
  /* v675 - ONE WRITER. A plot's value is the catalogue's answer for the year, re-expressed in the new money, so the
     country move asks the writer instead of converting a stored field. S.country is held at the destination for the loop
     because that is the money the writer expresses the value in, and put back after. */
  const landCountryBeforeMove = S.country;
  S.country = toCountry;
  for (const lnd of (S.housing.lands || [])) {
    setLandValueLocal(S, lnd);
    if (lnd.buildProject) {
      if(lnd.buildProject.remainingDrawPlayer!=null)lnd.buildProject.remainingDrawPlayer=Math.max(0,Math.round(convertCurrency(lnd.buildProject.remainingDrawPlayer,fromCountry,toCountry,S.year)));
      lnd.buildProject.monthlyDrawPlayer = Math.max(1, Math.round(convertCurrency(lnd.buildProject.monthlyDrawPlayer, fromCountry, toCountry, S.year)));
    }
  }
  S.country = landCountryBeforeMove;
  if (S.housing.gehazInvestedLocal > 0) {
    S.housing.gehazInvestedLocal = Math.round(convertCurrency(S.housing.gehazInvestedLocal, fromCountry, toCountry, S.year));
  }
  if (S.gamiya && S.gamiya.active) {
    S.gamiya.monthlyContribution = Math.max(5, Math.round(convertCurrency(S.gamiya.monthlyContribution, fromCountry, toCountry, S.year)));
    for(const key of ['paidTotal','arrears'])if(Number.isFinite(S.gamiya[key]))S.gamiya[key]=Math.round(convertCurrency(S.gamiya[key],fromCountry,toCountry,S.year));
    for(const row of S.gamiya.contributionHistory||[])for(const key of ['due','paid'])row[key]=Math.round(convertCurrency(row[key],fromCountry,toCountry,S.year));
    S.gamiya.potTotal = Math.max(50, Math.round(convertCurrency(S.gamiya.potTotal, fromCountry, toCountry, S.year)));
  }
  /* Phase A: the family fortune and the trust are kept in the player's
     money, so they convert once here like every other balance. Left
     alone, the same number was relabelled in the new currency and the
     parents' hold (converted from the fund) jumped with it. The
     parents' own savings stay in their residence money and do not move;
     historical grants and payouts keep the money of their year. */
  {
    const fx = v => Math.max(0, Math.round(convertCurrency(Number(v) || 0, fromCountry, toCountry, S.year)));
    const f = S.familyFortune;
    if (f) {
      for (const key of ['fundLocal', 'otherLocal', 'companyLocal', 'yearlyInflowLocal', 'baseInflowLocal', 'yearDividend', 'yearGifts', 'yearEducation', 'yearUpkeep', 'dividendsPaid'])
        if (Number.isFinite(Number(f[key]))) f[key] = fx(f[key]);
      f.netWorthLocal = Math.max(0, Math.round((f.companyLocal || 0) + (f.fundLocal || 0) + (f.otherLocal || 0)));
    }
    for (const t of [f?.trust, S.familyTrust]) if (t) {
      if (Number.isFinite(Number(t.fundedLocal))) t.fundedLocal = fx(t.fundedLocal);
      if (t.totalLocal != null && Number.isFinite(Number(t.totalLocal))) t.totalLocal = fx(t.totalLocal);
      if (Number.isFinite(Number(t.releasedTotal))) t.releasedTotal = fx(t.releasedTotal);
    }
  }
  if (S.creatorChannel && S.creatorChannel.monthlyIncomeLocal > 0) {
    S.creatorChannel.monthlyIncomeLocal = Math.max(5, Math.round(convertCurrency(S.creatorChannel.monthlyIncomeLocal, fromCountry, toCountry, S.year)));
  }
  S.housing.staff = [];
}

export function buyRuralCabin(S){
  if(S.player.age<18)return{ok:false,msg:'Property ownership opens at18.'};
  if(S.country!=='usa')return{ok:false,msg:'The rural cabin listing is available while living in the USA.'};
  const price=eraLocalHouseCost(RURAL_CABIN.price2026,'usa',S.year); // v2.45 house-price factor
  const result=finalizePropertyPurchase(S,{catalogId:RURAL_CABIN.id,name:RURAL_CABIN.name,shape:'cabin',country:'usa',city:'Rural Pennsylvania',tier:'modest',rooms:3,areaM2:109,nativeValue:price,nativeMonthlyRent:0,downInPlayerLocal:price},null,{moveIn:false});
  if(result.ok){result.prop.rentedOut=false;result.prop.ruralCabin=true;result.prop.styleId=RURAL_CABIN.id;result.prop.annualTaxNative=eraLocalCost(RURAL_CABIN.tax2026,'usa',S.year);result.prop.annualInsuranceNative=eraLocalCost(RURAL_CABIN.insurance2026,'usa',S.year);result.prop.maintenanceRate=.03;recordJournal(S,'Purchased a rural getaway, not a rental-income machine. Cabin property tax, insurance and maintenance are charged monthly. Prices and costs are estimates, not a current quote.','housing');}
  return result;
}

export function buildInsolvencyScene(S){
 return{key:'formal_bankruptcy_filing',category:'money',title:'Cash Shortfall Relief',text:`Cash: ${formatMoney(S.money.cash,S.country)}. Debt relief covers only this negative cash balance, with a seven-year block on new credit. Existing loans, cards, property installments and assets stay as they are.`,choices:[{label:'Use debt relief · seven-year credit block',available:()=>S.money.cash<0&&S.year>S.money.bankruptUntilYear,effect:st=>applyCashShortfallRelief(st)},{label:'Keep debts and sell assets or earn cash',effect:st=>{st.cooldowns.formal_bankruptcy_filing=st.turn+12;recordJournal(st,'Declined debt relief. Existing obligations remain.','money');}}]};
}
export function applyCashShortfallRelief(S){if(S.money.cash>=0||S.year<=S.money.bankruptUntilYear)return{ok:false};const amount=-S.money.cash;S.money.bankruptUntilYear=S.year+7;S.money.creditScore=Math.min(S.money.creditScore,410);walletMove(S,amount,'Cash shortfall relief, seven-year new-credit block','bank');S.money.reliefHistory??=[];const receipt={id:nextId(S,'relief'),amount,country:S.country,year:S.year,creditBlockedUntilYear:S.money.bankruptUntilYear};S.money.reliefHistory.push(receipt);const cleared=formatMoney(amount,S.country);recordJournalCapped(S,'debt_relief_note',[`Debt relief covered the ${cleared} negative balance. Your other debts and your assets are as they were.`,`The ${cleared} overdrawn balance was cleared. Nothing else about your debts changed.`,`Relief cleared the ${cleared} overdrawn balance. The loans and the legal limits you had are still there.`],'money',3);return{ok:true,receipt};}
