import { egyptHouseholdFor, isPensionCitizen } from '../data/economy.js';
import { carResaleLocal, carValueInPlayerMoney } from './carResale.js';
import { engineCcForCar } from '../data/carEngineCc.js';
import { comprehensivePremiumFor, serviceCostPerYear } from '../data/egyptCarCosts.js';
import { repairQuoteFor, repairQuoteForYear, repairBandFor } from '../data/egyptRepairCosts.js';
import { registrationRenewalFor, renewalLinesInEra } from '../data/egyptCarFees.js';
import { plateFor } from '../core/carPlate.js';
import { creditScore } from './familyName.js';
import { stampRecordCountry, householdAmount, recordAmount, countryOfRecord } from './recordCountry.js';
import { recordRepaidLoan } from './deedRecords.js';
import { OVERDRAFT_PLAN_LABEL, OVERDRAFT_PLAN_PURPOSE, COURT_PLAN_SEVERE_MONTHS, collectionsPlanQuote, consolidateOverdraftCollectionsPlans, closeCollectionsDebt } from './collectionsDebt.js';
import{reviewPersonalReceivables}from'./personalReceivables.js';
import { hasFortune, payFamilyAllowanceYear, familyPaysCarUpkeep, familyAllowanceMonthly, allowanceCapMonthly } from './familyFortune.js';
import {closePlayerLease,playerLeaseRefundPreview,reconcilePlayerLease,recordPlayerRentDue,tickPlayerRentalDamage} from './playerTenancy.js';
import { repairExitDebtLabels } from './businessLoans.js';
import { listPhrase } from '../core/listPhrase.js';
import{settleCompanyTrusts}from'./companyTrust.js';
import{settleNpcCompanyHoldings}from './companyEstate.js';
import{childFoodEquivalent,residentAdultChildren}from './custodyCosts.js';
import { setPropertyValueLocal } from './propertyValue.js';
import { setLandValueLocal } from '../data/megaRealEstate.js';
import{flyingDutyStatus}from './dutyEligibility.js';
import{practiceStatus}from './professionalStanding.js';
import{settleUSRetirement}from './usRetirement.js';
import { returnToWorkPartTime } from './parentRetirement.js';
import { tickFamilyMoneyMonth } from './familyMoney.js'; /* Weak30-A */
import {RURAL_CABIN} from '../data/ruralCabin.js';
import {shapeForKind} from '../data/propertyShape.js';
import {settleChildSupportMonth} from './divorceModel.js';
import {settleSpousalMaintenanceMonth} from './divorceSettlement.js'; /* Weak34-A */
import { monthlyUniversityTuition,settleFamilyUniversityMonth,settleChildCourses,settleMusicLessons } from './educationFunding.js';
import { studentLoanDeferred } from './narrativeLoans.js';
import { isIncomeLoan, settleIncomeStudentLoanMonth, settleFixedStudentLoanWriteoff, dischargeStudentLoan } from './studentLoanRepayment.js';
import { SUBSCRIPTION_KINDS, contractMonthlyLocal, contractFrozen, contractOf, contractMonthsLeft, CONTRACT_TERMS } from './leisureLife.js';
import { lifePolicy, settleDisabilityBenefit, criticalPolicy, incomePolicy, petPolicy, settleCriticalIllness, settleIncomeProtection } from './insuranceCompletion.js';
import { onFamilyLeave, settleFamilyBenefitsMonth } from './parentalLeave.js';
import { settleBenefitsSupportMonth } from './benefitsSupport.js'; /* Weak36-B */
import { onSabbatical, settleWorkPatternsMonth } from './workPatterns.js'; /* Weak30-C */
import { settleWorkContractsMonth } from './workContracts.js'; /* Weak36-C */
import { settleProSportMonth, proSportFullTime } from './proSport.js'; /* Weak31-C */
import { enforcementLoadingFactor } from './drivingEnforcement.js'; /* Weak32-D */
import { registerConsumerPurchase, accountsFrozen } from './consumerRights.js';
import { tickDebtReliefMonth } from './debtReliefTravel.js';
import { tickCreditEnforcementMonth, breathingActive, breathingCoversLoan, recordCreditEntry, attachmentQuote, returnedPaymentFeeLocal, bnplReportingQuote, convertEnforcementFees } from './creditEnforcement.js'; /* Weak37-B */
/* Weak17-D: reputation decay, sponsor pause and the council
   allowance read the one civic owner. */
import { adjustReputation, tickReputationMonthly, sponsorsPaused, officeAllowanceDue, officePensionDue, officeLevelOf, officeLevelIdOf, ensureCreatorPaper, sponsorWithholdReason, tickSponsorContract } from './civicLife.js';
/* ============================================================================
   World Life 2.0 — Household Economy, Banking, Gold, Real Estate & Cars Engine
   Exact monthly accounting, progressive taxes, inflation-linked CDs, physical
   21K gold hedging, off-plan developer Aqsat, mortgages, and real debt laws.
   ========================================================================== */

import { clamp, rand, chance } from '../core/rng.js';
import { nextId, recordJournal, recordJournalCapped, walletMove, moveBalance, recordLedgerEntry, runSettlementLedger, settlementCashNet, queueScene, FAMILY_TIERS, ensureExtendedState, propertyDebtPrincipalLocal } from '../core/schema.js';
import { parentsWording, parentsSubjectVerb } from '../core/stateTruth.js';
import { householdSeason } from '../data/seasonCalendar.js';
import { applyOldRentTenancy } from '../data/egyOldRent.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney, homePlaceForRegion, conscriptionRuleFor } from '../data/countries.js';
import {
  eraLocalCost,
  eraUsdCost,
  priceFactor,
  liraDenominationFactor,
  usdRate,
  eraSalary, nafisTopUpLocal, creditCardLimitLocal,
  convertCurrency,
  goldPricePerGram,
  eraDepositRates,
  computeMonthlyNetPay,
  computeOvertimePay,
  inflationRate,
  statutoryMinMonthlyGross,
  jobLegalFloorGross,
  eraLocalHouseCost,
  eraLocalRentCost,
  housePriceFactor,
  hasHousePriceSeries,
} from '../data/economy.js';
import { getHousingFor, getCarsForYear, getBanksFor } from '../data/institutions.js';
import { BNPL_PROVIDERS, SHOP_MEGA_CATALOG, CARS_MEGA_CATALOG, CAR_INSURANCE_TIERS, CAR_CLASSES, carInsuranceLaw, carInsuranceLawSentence, fuelPriceUsd2026PerLitre, shopAvailableIn, brandStockedIn } from '../data/megaCarsAndShop.js';
import { GULF_SPONSOR_ARCHETYPES } from '../data/visasAndMarriage.js';
import { emitFact, rememberDeed } from './soulEngine.js';
import { closeBusiness, migrateBusinesses, applyWorkloadMonth } from './businessEngine.js';
/* v2.14 — the folded monthly P&L (manager + decisions + franchise +
   reinvest boost + harvest) lives in businessMonthly.js so the base
   computeBusinessMonth stays untouched for the worker verify scripts. */
import { computeBusinessMonthFull } from './businessMonthly.js';
import { ensureConstruction, isConstructionCompany, tickCompanyMonth } from './companyConstruction.js';
import { checkFundingAfterMonth, killBusiness } from './businessGrowth.js';
/* v2.15 W3 — social energy: the monthly settlement refills the budget. */
import { refillSocialEnergy } from './socialEnergy.js'; /* v2.15 W3 */
import { tickManagerMonth } from './businessManager.js';
import { monthlyStaffTick, applyUnpaidWagesMorale } from './businessStaff.js';
/* v2.11 merge: remote-business repeat-rate tick (W4) + premises ticks (W3). */
import { tickRemoteBusinesses } from './businessLegacy.js';
import { tickBusinessPremisesMonth, applyPremisesYearlyDecay } from './businessPremises.js';
/* v2.15 W1 — landlord: the named tenant pays the rent (or doesn't),
   and the monthly tick runs condition, lease, eviction and damage. */
import { tickLandlordMonth, landlordRentForMonth, rentNetOfManagement, findTenant, endTenancy, effectiveMonthlyRentNative, computeMarketState, rentLineCurrencyNote, migrateBuildingUnits, syncBuildingTotals, allLettableHomes, propertyChargesForMonth, normalizePropertyInsurance, HOME_COVER } from './propertyLandlord.js';
/* v2.15 W4 — era world events: house prices, salary, business revenue and
   the rate shift on savings, loans and mortgages. */
import { worldEventEffects, mortgageRateFor, monthlyMortgagePayment, payMultiplierFor, payPercentFor, crisisExposureNote } from './worldEvents.js';
/* v2.15 W2 — career market: the pension pot accrues in the settlement. */
import { accruePensionMonth, pensionSlipFor, pensionCitizenFor } from './careerMarket.js';
import { adjustCreditScore, cardPayoffScoreGain } from './creditScoreScale.js';
import { moneySinkQuote, applyMoneySinkEffects } from './moneySinks.js';
import { evictionLawFor } from '../data/propertyLandlordData.js';
import { housingDistressProfile } from '../data/housingDistressData.js';
import { taxiMonthly } from './commute.js';
import { registrationRenewalQuote, registrationLapsedYears, parkingMonthlyQuote, transportPassActive, transportPassMonthly } from './transportMobility.js'; /* weak20-B */
import { vcPayPlan, applyVcPayPlan, vcReplacesBasketTransport } from './vehiclesCommute.js'; /* Weak34-B */
import { carUsable } from './carBreakdowns.js';
import { isInJail } from './jail.js';
import { tickUtilityArrearsMonthly, energyTariffFactor } from './utilityBills.js';
import { householdAdminUtilitiesFactor, tickHouseholdAdminMonthly } from './householdAdmin.js';
import { stampDutyQuote, capitalGainsQuote, settleCapitalGain, recordSelfTaxMonth, tickSelfTax } from './taxDepth.js'; /* Weak29-A */
import { ensureTenure, tenureServiceMonth, tickTenureAfterSettlement, mortgageLeaseQuote } from './propertyTenure.js'; /* Weak30-D */
import { tickHomeLeisureAfterSettlement } from './homeLeisure.js'; /* Weak32-A */
import { tickYouthPathwaysAfterSettlement } from './youthPathways.js'; /* Weak33-A */
import { tickSchoolYouthAfterSettlement, hasChildminder } from './schoolYouth.js'; /* Weak37-C */
import { tickHomeRetrofitAfterSettlement } from './homeRetrofit.js'; /* Weak33-C */
import { tickNomadSecondHomeAfterSettlement } from './nomadSecondHome.js'; /* Weak34-D */
import { tickLuxuryAfterSettlement } from './luxuryOwnership.js'; /* Weak35-A */
import { tickFlatshareAfterSettlement } from './flatshare.js'; /* Weak35-C */
import { stampNewMortgageProduct, mortgageDueNative, mortgageAfterPayment, mortgageAfterMiss, offsetLinkedLocal, applyOverpay } from './mortgageLifecycle.js'; /* Weak36-A */
import { islamicHomeQuote, islamicHomePlan, islamicInstalmentDueNative, islamicOpen, islamicLockWords, takafulFamilyPolicy, takafulContributionFor, takafulMotorWords, tickIslamicFinanceMonth, convertIslamicOnMove, ensureIslamicFinance } from './islamicFinance.js'; /* Weak31-A */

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
  const parentsFree = ['parents', 'guardian'].includes(S.housing?.mode) && (S.player?.age ?? 0) < 24 && coResidentSpouses.length === 0;
  const adults = 1 + coResidentSpouses.length + residentAdultChildren(S).length;
  const childEq = childFoodEquivalent(S);
  /* Weak15-D daily needs, modelled shares disclosed:
     - In prison the state feeds and houses you: your own food,
       utilities and transport leave the basket (a spouse and children
       at home still eat, so their shares stay).
     - No home, no utility bill; food and getting around still cost.
     - Utilities, phone and transport grow with the household, less
       than food does: one adult is the basket as printed, each extra
       adult adds a share, children a smaller one.
     - Phone/internet is era-shaped: a 1960 household paid for a
       landline if it had one, not broadband and mobiles. The share
       ramps to the full 2026 basket by 2010.
     - Transport follows the recorded way to work: a taxi fare
       REPLACES the usual transport spend (it used to be charged on
       top of it, so the quoted fare was never the whole charge);
       walking keeps only other trips; a usable car here replaces
       the basket with fuel and upkeep, but a broken or stored car
       does not — that month you are back on buses. */
  const jailed = isInJail(S);
  const homeless = ['homeless', 'street', 'none'].includes(String(S.housing?.mode || ''));
  /* Weak20-D: a care-home fee is full board (room, meals, nursing,
     utilities). The resident still paid their own food, utilities
     and full transport on top of it. Their own shares leave the
     basket, like prison; family still at home keep theirs. */
  const inCareHome = S.oldAgeCare?.kind === 'care_home';
  const ownFood = (jailed || inCareHome) ? 0 : 1;
  const food2026 = parentsFree ? 0
    : cObj.monthlyBasket2026.foodAdult * (adults - 1 + ownFood)
      + cObj.monthlyBasket2026.foodChild * childEq;
  const utilScale = 1 + 0.25 * (adults - 1) + 0.1 * childEq;
  /* Weak35-C: in a shared house the bills share inside the
     monthly rent carries the household utilities, so the
     basket's own utilities leave rather than charging twice. */
  const inFlatshare = !!S.flatshare?.tenancy && S.housing?.mode === 'rent'
    && S.housing?.currentHomeId === S.flatshare.tenancy.homeId;
  const util2026 = (inFlatshare || parentsFree || homeless || (jailed && adults === 1 && childEq === 0)
      || (inCareHome && adults === 1 && childEq === 0)) ? 0
    : inCareHome
      /* The home the family still lives in keeps its base bill,
         without the resident's extra-adult share. */
      ? cObj.monthlyBasket2026.utilities * (1 + 0.25 * Math.max(0, adults - 2) + 0.1 * childEq)
    : (S.housing?.mode === 'parents' ? cObj.monthlyBasket2026.utilities * 0.5
      : cObj.monthlyBasket2026.utilities * utilScale);
  /* Weak29-B: the chosen energy tariff is a modelled factor on the
     utilities part of the real basket bill (1 with no deal, so old
     saves do not move). The saving can never exceed the bill. */
  const utilTariff2026 = util2026 * energyTariffFactor(S) * householdAdminUtilitiesFactor(S); /* Weak37-A: prepay premium / water meter, 1 with no record */
  const commuteMode = S.career?.employed ? S.career?.job?.commute?.mode : null;
  const usableCarHere = (S.cars || []).some(car => car.moveDecision !== 'store'
    && (!car.country || car.country === S.country) && carUsable(S, car));
  const transScale = 0.7 + 0.3 * adults;
  const trans2026 = jailed && adults === 1 ? 0
    : commuteMode === 'taxi'
      /* The fare is quoted whole and does not scale with lifestyle;
         dividing by mult here keeps the flat basket carrying exactly
         taxiMonthly, and the settlement marks it charged so the
         commute tick does not take it a second time. */
      ? (cObj.monthlyBasket2026.transport * 2.5
          * (S.career?.job?.employmentFraction === 0.45 ? 0.45 : 1)) / mult
    : usableCarHere ? 0
    /* Weak34-B: a season ticket, an employer transit pass, a
       company car used privately, or a motorcycle or bicycle
       commute replaces the basket's transport part the same way,
       so the journey is never charged twice. */
    : vcReplacesBasketTransport(S) && !jailed ? 0
    /* Weak20-B: the monthly pass replaces the basket's transport part
       and is charged whole in the settlement at the quoted figure
       (transportPassMonthly), so quote and charge are one number and
       the season shape never moves it. Walking months still pay it. */
    : transportPassActive(S) && !jailed ? 0
    : cObj.monthlyBasket2026.transport * transScale * (commuteMode === 'walk' ? 0.4 : 1)
      /* Modelled: a care-home resident still goes out, but does not
         run a household's transport. Alone, 40% remains. */
      * (inCareHome ? (adults === 1 ? 0.4 : 0.85) : 1);
  const phoneEraShare = S.year < 1970 ? 0.25 : S.year < 1980 ? 0.35
    : S.year < 1990 ? 0.45 : S.year < 1995 ? 0.55 : S.year < 2000 ? 0.7
    : S.year < 2005 ? 0.85 : S.year < 2010 ? 0.95 : 1;
  /* Weak16-B: a small child living with parents does not pay the
     household phone bill out of pocket money; from 12 a share of it
     is the child's own phone, which is the age it appears. */
  const phone2026 = (jailed && adults === 1) ? 0
    : (parentsFree && (S.player?.age ?? 0) < 12) ? 0
    : cObj.monthlyBasket2026.phoneInternet * phoneEraShare
      * Math.min(2, 1 + 0.3 * (adults - 1));
  /* v670 - THE FLAT BASKET IS STILL THE ONE THE SCREEN ALREADY PRINTS. The four parts are
     split out of that same figure and scaled back onto it, so adding them up returns the
     number this household pays today, to the pound. Splitting the basket must not change
     what the basket costs. */
  const flat = Math.round(eraLocalCost((food2026 + utilTariff2026 + trans2026 + phone2026) * mult, S.country, S.year));
  const rawFood = food2026 * mult, rawUtil = utilTariff2026 * mult, rawTrans = trans2026 * mult, rawPhone = phone2026 * mult;
  const rawSum = rawFood + rawUtil + rawTrans + rawPhone;
  const scale = rawSum > 0 ? flat / rawSum : 0;
  const schoolAgeChildren = (S.relations?.childIds || [])
    .map(id => S.people?.[id])
    .filter(ch => ch && ch.alive && ch.age >= 4 && ch.age <= 17 && ch.residenceCountry === S.country).length;
  return { flat, food: rawFood * scale, utilities: rawUtil * scale, transport: rawTrans * scale, phone: rawPhone * scale, schoolAgeChildren, parentsFree, inCareHome };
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

/* Weak15-D: recurring leisure memberships are records, not one-off
   card charges. The gym and streaming cards quote a monthly price;
   joining pays the first month and stamps paidThrough, and the
   settlement charges each later month at the same era-priced figure
   until the record is cancelled. One owner for the figure: the card,
   the settlement and the activity gate all read it. */
export function leisureMembershipMonthlyLocal(S, kind) {
  const rec = S.leisureMemberships?.[kind];
  if (!rec || !(Number(rec.monthlyUsd) > 0)) return 0;
  /* Weak29-B: a frozen gym month charges nothing; a contract month
     charges the contract price (mid-contract rise and the dearer
     out-of-contract price included) — the panel prints this figure. */
  if (contractFrozen(S, kind)) return 0;
  return contractMonthlyLocal(S, kind);
}
/* Weak23-C: a care-home resident living alone no longer runs the
   empty home. Weak20-D took rent, food and utilities out; the car
   still burned a full household's fuel, the gym and sports club
   still billed, fast home internet billed the empty house, and the
   pet still lifted happiness in June. Family still at home keep
   every one of those costs: they live there. One owner for "solo
   resident", mirroring the settlement's rent rule. */
export function careHomeSoloHousehold(S) {
  if (S.oldAgeCare?.kind !== 'care_home') return false;
  const spouseHome = (S.relations?.spouseIds || [])
    .map(id => S.people?.[id])
    .some(sp => sp && sp.alive && sp.relationshipProgress?.stage !== 'separated' && sp.residenceCountry === S.country);
  const partner = S.relations?.partnerId ? S.people?.[S.relations.partnerId] : null;
  const partnerHome = !!(partner && partner.alive && partner.relationLabel === 'Live-In Partner'
    && (!partner.residenceCountry || partner.residenceCountry === S.country));
  return !spouseHome && !partnerHome
    && residentAdultChildren(S).length === 0
    && childFoodEquivalent(S) === 0;
}
/* Subscriptions tied to the empty home or to going out to train pause
   for a solo resident; newspaper, streaming and music travel with
   the person and keep billing. Modelled pause, not a cancellation:
   the record stands and billing resumes on leaving care. */
export const CARE_HOME_PAUSED_SUBSCRIPTIONS = ['gym', 'sports_club', 'broadband'];
export function leisureMonthlyLocal(S) {
  /* Weak16-B: every catalogue subscription, not only gym/streaming. */
  const paused = careHomeSoloHousehold(S) ? CARE_HOME_PAUSED_SUBSCRIPTIONS : [];
  return SUBSCRIPTION_KINDS.reduce((n, kind) =>
    n + (paused.includes(kind) ? 0 : leisureMembershipMonthlyLocal(S, kind)), 0);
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
  return ['permanent_resident', 'work_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'student_visa', 'protection'].includes(kind);
}

export function hasValidResidenceForBanking(S) {
  // Opening NEW credit/accounts needs a valid residence; an existing account
  // keeps working (it is the player's own money). Grace/undocumented fail.
  const kind = S.legal.residency.kind;
  if (S.legal.citizenships.includes(S.country)) return true;
  return ['permanent_resident', 'work_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'student_visa', 'protection'].includes(kind);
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
    /* Weak26-C: a freeze after fraud blocks every card route through
       this one core, not just the shop button. */
    if (accountsFrozen(S)) return { ok: false, msg: 'Your accounts are frozen after fraud (modelled): cards will not work until new ones are issued. Pay cash, or wait for the freeze to lift.' };
    const card = opts.card;
    if (!card||(S.creditCards||[]).every(c=>c!==card)) return { ok: false, msg: 'Choose a card from your actual wallet.' };
    /* Full review A: the charge is converted into the card's own money
       once; the limit check and the balance both live in that money. */
    const cardCountry = stampRecordCountry(S, card);
    const amtCard = recordAmount(S, amt, cardCountry);
    /* Weak9-C: spending a foreign card is a currency conversion, and
       conversions are not free — the issuer's 1.5% foreign-transaction
       fee rides on the card balance as its own ledger line. Mid-rate
       conversion stays the valuation rule everywhere else; the spread
       is charged where money actually crosses. MODELLED 1.5%. */
    const fxFeeCard = cardCountry === S.country ? 0 : Math.round(amtCard * 0.015);
    if ((card.limit - card.balance) < amtCard + fxFeeCard) return { ok: false, msg: 'Credit card limit insufficient.' };
    card.balance = Math.round(card.balance + amtCard + fxFeeCard);
    recordLedgerEntry(S, amt, `${label} (card: ${card.name})`, opts.category || 'lifestyle', 'card', householdAmount(S, card.balance, cardCountry));
    if (fxFeeCard > 0) recordLedgerEntry(S, householdAmount(S, fxFeeCard, cardCountry), `Foreign transaction fee, ${card.name} (1.5% on ${label})`, 'bank', 'card', householdAmount(S, card.balance, cardCountry));
    const cb = Math.round(amt * (card.cashbackRate || 0.01));
    if (cb > 0) walletMove(S, cb, `Card cashback on ${label}`, 'bank');
    return { ok: true, paid: 0, cardCharged: amt };
  }
  if (method === 'bnpl') {
    const bnpl = opts.bnpl; // { providerName, markup, months }
    if (!bnpl) return { ok: false, msg: 'No BNPL provider.' };
    if(!Number.isFinite(bnpl.markup??1)||(bnpl.markup??1)<1||!Number.isInteger(bnpl.months??4)||(bnpl.months??4)<2||(bnpl.months??4)>60)return{ok:false,msg:'Invalid installment terms.'};
    /* Weak29-D: the era gate and the affordability cap live at this
       one choke point, so no route stacks splits past income. */
    if (bnpl.availableFrom != null && S.year < bnpl.availableFrom) return { ok: false, msg: `${bnpl.providerName} did not exist in ${S.year} (modelled from ${bnpl.availableFrom}).` };
    const totalFinanced = Math.round(amt * (bnpl.markup || 1.0));
    const firstSplit = Math.round(totalFinanced / (bnpl.months || 4));
    const afford = instalmentAffordability(S, firstSplit, totalFinanced - firstSplit);
    if (!afford.ok) return { ok: false, msg: afford.words };
    if (S.money.cash < firstSplit) return { ok: false, msg: `Need first split (${formatMoney(firstSplit, S.country)}).` };
    walletMove(S, -firstSplit, `First split, ${bnpl.providerName}: ${label}`, opts.category || 'lifestyle');
    const plan = {
      id: nextId(S, 'bnpl'),
      country: S.country,
      label: `${bnpl.providerName}: ${label}`,
      monthlyPay: firstSplit,
      monthsLeft: (bnpl.months || 4) - 1,
      balanceRemaining: totalFinanced - firstSplit,
      missedMonths: 0,
      everMissed: false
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
  /* Sign preserved: negative cash is a debt in old lira, not a gift of
     zero on redenomination day. */
  const r = x => Math.round((Number(x) || 0) * f);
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
      if (pension.paidOut) for (const key of ['pot', 'monthlyTopUp', 'remaining', 'annuityMonthly', 'annuityBeside', 'lumpTaken']) if (Number.isFinite(pension.paidOut[key])) pension.paidOut[key] = r(pension.paidOut[key]);
      for (const row of pension.history || []) for (const key of ['employee', 'employer', 'growth', 'pot']) if (Number.isFinite(row[key])) row[key] = r(row[key]);
    }
    for (const car of S.cars || []) { if (car.moveDecision === 'store' && car.country !== 'tur') continue; car.valueLocal = r(car.valueLocal); if (car.nativeValue != null) car.nativeValue = car.valueLocal; car.monthlyUpkeep = r(car.monthlyUpkeep); }
    for (const plan of S.bnplPlans || []) { plan.balanceRemaining = r(plan.balanceRemaining); plan.monthlyPay = r(plan.monthlyPay); }
    /* Weak29-D: pawn, rent-to-own and the agreed limit are lira too. */
    for (const t of S.money.pawnTickets || []) { t.loanLocal = r(t.loanLocal); t.monthlyInterestLocal = r(t.monthlyInterestLocal); t.valueLocal = r(t.valueLocal); if (t.item) t.item.valueLocal = r(t.item.valueLocal); }
    for (const p of S.money.rentToOwnPlans || []) { p.balanceRemaining = r(p.balanceRemaining); p.monthlyPay = r(p.monthlyPay); p.paidLocal = r(p.paidLocal); p.totalLocal = r(p.totalLocal); p.cashPriceLocal = r(p.cashPriceLocal); }
    if (S.money.arrangedOverdraft?.country === 'tur') S.money.arrangedOverdraft.limitLocal = r(S.money.arrangedOverdraft.limitLocal);
    for (const couple of S.marriage?.couples || []) for (const key of ['mahrPrompt', 'mahrPromptPaid', 'mahrDeferred', 'mahrDeferredPaid', 'qaimaValueLocal']) if (Number.isFinite(couple.money?.[key])) couple.money[key] = r(couple.money[key]);
    for (const contract of S.marriage?.contracts || []) for (const key of ['mahrPrompt', 'mahrPromptPaid', 'mahrDeferred', 'mahrDeferredPaid', 'qaimaValueLocal']) if (Number.isFinite(contract[key])) contract[key] = r(contract[key]);
  }
  for (const loan of S.money.loans || []) if (loan.country === 'tur' || (inTur && !loan.country)) {
    loan.balance = r(loan.balance); loan.monthlyPayment = r(loan.monthlyPayment);
  }
  /* Six-lives TRY->AED billions: cards, investments, businesses and
     support orders were not scaled, so old-lira figures survived into
     new-lira years and converted at the new rate. Every lira container
     scales, wherever the player now lives. */
  for (const cc of S.creditCards || []) if ((cc.country || S.country) === 'tur') {
    cc.balance = r(cc.balance); cc.limit = r(cc.limit);
    if (cc.transferBalance != null) cc.transferBalance = r(cc.transferBalance);
    if (cc.limitFloor != null) cc.limitFloor = r(cc.limitFloor);
    if (cc.limitCap != null) cc.limitCap = r(cc.limitCap);
  }
  if (inTur) for (const inv of S.investments || []) { inv.valueLocal = r(inv.valueLocal); if (inv.costBasisLocal != null) inv.costBasisLocal = r(inv.costBasisLocal);
    /* Weak15-A: lots redenominate with the position, or a bond lot
       keeps old-lira figures and matures a million times too large. */
    for (const lot of (inv.lots || [])) { if (lot.principal != null) lot.principal = r(lot.principal); if (lot.valueLocal != null) lot.valueLocal = r(lot.valueLocal); } }
  for (const biz of S.career?.businesses || []) if ((biz.figuresCurrency || biz.country || S.country) === 'tur') {
    for (const key of ['capitalInvested', 'totalCapitalIn', 'monthlyRev', 'monthlyCost', 'retainedCash', 'debtLocal']) if (Number.isFinite(biz[key])) biz[key] = r(biz[key]);
  }
  for (const order of S.marriage?.divorceOrders || []) if ((order.country || S.country) === 'tur') {
    if (Number.isFinite(order.monthlySupport)) order.monthlySupport = r(order.monthlySupport);
    if (Number.isFinite(order.arrears)) order.arrears = r(order.arrears);
  }
  if (inTur && Number.isFinite(S.money.creditCap)) S.money.creditCap = r(S.money.creditCap);
  for (const cd of S.money.certificates || []) if ((cd.country || S.country) === 'tur') cd.principal = r(cd.principal);
  for (const prop of S.housing?.properties || []) if ((prop.country || S.country) === 'tur') {
    prop.nativeValue = r(prop.nativeValue);
    prop.nativeMonthlyRent = r(prop.nativeMonthlyRent);
    prop.nativeInstallmentRemaining = r(prop.nativeInstallmentRemaining);
    prop.nativeMonthlyInstallment = r(prop.nativeMonthlyInstallment);
    prop.outdoorAnnualNative = r(prop.outdoorAnnualNative);
    /* v675 - ONE WRITER. This was a bare conversion of nativeValue: no house-price index, no improvements. */
    setPropertyValueLocal(S, prop);
    prop.installmentRemaining = Math.round(convertCurrency(prop.nativeInstallmentRemaining || 0, prop.country || S.country, S.country, S.year));
  }
  for (const p of Object.values(S.people || {})) {
    if (!p || !p.career || (p.residenceCountry || S.country) !== 'tur') continue;
    p.career.monthlyIncomeNative = r(p.career.monthlyIncomeNative);
    p.career.savingsLocal = r(p.career.savingsLocal);
    if (Number.isFinite(p.career.previousIncomeLocal)) p.career.previousIncomeLocal = r(p.career.previousIncomeLocal);
  }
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
  recordJournal(S, 'Turkish lira correction: money in Turkey before 2005 is now counted in the old lira of the time (the 2005 redenomination, 1 new lira = 1,000,000 old lira, is applied). Your saved Turkish balances were re-expressed in old lira; nothing was gained or lost.', 'money');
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
  /* Review B: cover chosen to pass the sale gate could be dropped the
     same day, before any premium was paid, leaving a driven car
     uninsured where the law requires cover. Compulsory cover cannot
     be cancelled while a car here is driven; sell or store the car
     first. Old saves already on 'none' keep the checkpoint fines. */
  const lawNow = carInsuranceLaw(S.country, S.year);
  if (tier === 'none' && lawNow.mandatory && (S.cars || []).some(c => c.moveDecision !== 'store' && (c.country || S.country) === S.country)) {
    return { ok: false, msg: `${carInsuranceLawSentence(S.country)} Cover cannot be cancelled while you keep a car here. Sell the car first, or keep at least third-party cover.` };
  }
  /* Weak15-B: car cover was the one policy with no held-month charge.
     Health and home cover charge the month held when cancelled inside
     it (weak12-B); car cover could be raised to comprehensive, claim
     the crash at a 15% share, and be dropped back before the
     settlement ever billed the comprehensive premium — the month's
     cover was free. Lowering cover in the month it was raised now
     charges the difference between the premium for the cover held
     and the premium for the cover kept, so the settlement (which
     bills the kept tier) plus this charge equals the held tier's
     month, never twice and never nothing. */
  const period = S.year * 12 + S.month;
  const heldTier = getAutoInsuranceTier(S);
  let heldNote = '';
  if (CAR_INSURANCE_TIERS[tier].mult < CAR_INSURANCE_TIERS[heldTier].mult
      && Number(S.insurance.autoSinceIdx) === period
      && Number(S.insurance.autoPaidThroughIdx || 0) < period) {
    const due = Math.max(0, monthlyAutoInsurancePremium(S, heldTier) - monthlyAutoInsurancePremium(S, tier));
    if (due > 0) {
      walletMove(S, -due, `Car insurance premium for the month ${CAR_INSURANCE_TIERS[heldTier].label.toLowerCase()} cover was held`, 'money');
      heldNote = ` The premium for the month ${CAR_INSURANCE_TIERS[heldTier].label.toLowerCase()} cover was held, ${formatMoney(due, S.country)} more than the cover kept, is charged now.`;
    }
  }
  if (CAR_INSURANCE_TIERS[tier].mult > CAR_INSURANCE_TIERS[heldTier].mult) S.insurance.autoSinceIdx = period;
  /* Weak31-A: choosing a conventional tier by hand ends motor
     takaful; the two never bill together. */
  if (S.insurance.takafulMotor && tier !== 'compreh') S.insurance.takafulMotor = null;
  S.insurance.autoTier = tier;
  S.insurance.auto = tier !== 'none'; /* legacy mirror, see getAutoInsuranceTier */
  const t = CAR_INSURANCE_TIERS[tier];
  const law = carInsuranceLaw(S.country, S.year);
  const warn = tier === 'none' && law.mandatory && (S.cars || []).length > 0
    ? ` Warning: driving uninsured is illegal in ${countryNameInSentence(S.country)} since ${law.from}, checkpoints can fine you.` : '';
  recordJournal(S, `Car insurance set to: ${t.label}.${heldNote}${warn}`, 'money');
  return { ok: true, msg: `Car insurance: ${t.label}.${heldNote}${warn}` };
}

/* Weak31-A: motor takaful on/off. On means comprehensive cover
   through the pool: the tier, compulsory-cover law and the 15% claim
   share are the comprehensive ones already modelled; only the
   monthly charge becomes the takaful contribution (premium plus the
   modelled wakala loading), billed in the same settlement line.
   Cancelling inside the month it started charges that month, the
   weak12-B rule every other cover carries. */
export function setTakafulMotor(S, on) {
  ensureExtendedState(S);
  S.insurance = S.insurance || {};
  if (!on) {
    if (!S.insurance.takafulMotor) return { ok: false, msg: 'You hold no motor takaful to cancel.' };
    const period = S.year * 12 + S.month;
    let note = '';
    if (Number(S.insurance.takafulMotor.sinceIdx) === period && Number(S.insurance.autoPaidThroughIdx || 0) < period) {
      const due = takafulContributionFor(monthlyAutoInsurancePremium(S, 'compreh'));
      if (due > 0) {
        walletMove(S, -due, 'Motor takaful contribution for the month cover was held', 'money');
        note = ` The contribution for the month cover was held, ${formatMoney(due, S.country)}, is charged now.`;
      }
    }
    S.insurance.takafulMotor = null;
    recordJournal(S, `Cancelled motor takaful (modelled). Conventional comprehensive cover stays on until you change it.${note}`, 'money');
    return { ok: true, msg: `Motor takaful: off.${note}` };
  }
  if (!islamicOpen(S)) return { ok: false, msg: islamicLockWords(S) };
  if (S.player.age < 18) return { ok: false, msg: 'Adults 18+ only.' };
  if (!(S.cars || []).length) return { ok: false, msg: 'Motor takaful covers a car you own. Buy a car first; nothing was charged.' };
  if (S.insurance.takafulMotor) return { ok: false, msg: 'You already hold motor takaful on comprehensive cover (modelled).' };
  const base = monthlyAutoInsurancePremium(S, 'compreh');
  const contribution = takafulContributionFor(base);
  if ((Number(S.money.cash) || 0) < contribution)
    return { ok: false, msg: `Motor takaful costs ${formatMoney(contribution, S.country)} a month (modelled). You hold ${formatMoney(Math.max(0, Math.floor(S.money.cash)), S.country)} in cash.` };
  const raised = getAutoInsuranceTier(S) !== 'compreh';
  if (raised) S.insurance.autoSinceIdx = S.year * 12 + S.month;
  S.insurance.autoTier = 'compreh';
  S.insurance.auto = true;
  S.insurance.takafulMotor = { sinceIdx: S.year * 12 + S.month, monthlyContribution: contribution,
    contributionsThisYear: 0, contributionsYear: S.year, modelled: true };
  const msg = takafulMotorWords(S, base);
  recordJournal(S, `Joined motor takaful (modelled): comprehensive cover through the pool for ${formatMoney(contribution, S.country)} a month.`, 'money');
  return { ok: true, msg };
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
  /* Weak32-D: licence points and a drink/drug conviction load the
     premium too (enforcementLoadingFactor, modelled, capped). */
  const enforcement = enforcementLoadingFactor(S);
  if (enforcement !== 1) f = Math.round(f * enforcement * 100) / 100;
  return f;
}
/* Money truth slice A: a car stored in another country (moveDecision 'store')
   keeps its value in that country's money, converts once at sale, and bills
   no upkeep, insurance or fuel while it sits there. */
export function isStoredCar(car) { return car?.moveDecision === 'store'; }
/* Weak8-D: private health cover was priced flat by age — a 65-year-old
   paid a 25-year-old's premium while the visit it discounts costs the
   same, so cover got strictly better value as risk rose. One owner for
   the figure (quote, settlement and the Finance button all read it):
   the basket-anchored base to age 40, then +3% a year of age, capped
   at 2.6x (MODELLED age loading, the shape real health premiums take;
   the plateau keeps every existing young-adult figure unchanged). */
export function healthInsurancePremiumLocal(S) {
  const basket = getCountry(S.country).monthlyBasket2026;
  const age = Number(S.player?.age) || 35;
  const ageFactor = Math.min(2.6, 1 + 0.03 * Math.max(0, age - 40));
  return eraLocalCost(basket.foodAdult * 0.22, S.country, S.year) * ageFactor;
}
/* Modelled minimum premium (not an insurer quote): a driven car never
   insures for 1/month. One owner: the settlement premium and the
   pre-purchase quote both floor at this figure. */
export function autoInsuranceFloorLocal(S, tierId) {
  const floorUsd={tp:45,tp_fire:55,compreh:90,compreh_pl:105}[tierId]||45;
  return Math.max(1,Math.round(eraUsdCost(floorUsd,S.country,S.year)));
}
/* Weak15-B: Egypt's yearly comprehensive bill (payCarInsurance, the
   sourced 2.5%-of-value sheet) was a second comprehensive policy
   beside this monthly tier premium, and no claim ever read it: a
   player paid both and the yearly one bought nothing. One cover
   now: a car whose yearly comprehensive premium is paid for this
   year is comprehensively covered for its own damage (claims read
   carOwnDamageInsured), and the monthly comprehensive premium does
   not bill that car again. Third-party tiers still bill monthly —
   the yearly bill is own-damage cover, compulsory third-party sits
   in the registration renewal and the tier. */
export function carOwnDamageInsured(S, car) {
  if (['compreh', 'compreh_pl'].includes(getAutoInsuranceTier(S))) return true;
  return Number(car?.insurance?.paidYear) === Number(S.year) && !!car?.insurance?.comprehensive;
}
export function monthlyAutoInsurancePremium(S, tierId = getAutoInsuranceTier(S)) {
  const t = CAR_INSURANCE_TIERS[tierId];
  if (!t || !t.mult) return 0;
  const driver = autoInsuranceDriverFactor(S);
  const floor=autoInsuranceFloorLocal(S,tierId);
  let total = 0;
  for (const car of S.cars || []) {
    if (car.moveDecision === 'store') continue;
    if (tierId === 'compreh' && Number(car.insurance?.paidYear) === Number(S.year) && car.insurance?.comprehensive) continue; /* prepaid yearly, see above */
    const classAdj = (CAR_CLASSES[car.class]?.insurance || 0.035) / 0.035;
    total += Math.max(floor,Math.round(carValueInPlayerMoney(S, car) * t.mult * classAdj * driver / 12));
  }
  return total;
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
  car = car || (S.cars || [])[0]; /* quote door: the household's first car */
  if (!car || isStoredCar(car)) return 0;
  /* Weak15-D: a car left broken in the drive, or sitting while its
     owner is inside, burns no fuel that month. Mileage follows the
     recorded commute when the car is the way to work (21 working
     days, about 30 km/h door to door, plus 300 km of other trips,
     modelled), and a household's second car is driven about half as
     much as its first instead of each car doing a full 12,000 km. */
  if (!carUsable(S, car) || isInJail(S)) return 0;
  /* Weak20-B: a car kept in another country burns no fuel here. It
     used to bill a full month at home pump prices while it sat
     abroad; its upkeep still bills, converted, as before. */
  if (car.country && car.country !== S.country) return 0;
  const row = carCatalogRow(car);
  const driven = (S.cars || []).filter(c => !isStoredCar(c));
  const isSecond = driven.indexOf(car) > 0;
  const cm = S.career?.employed ? S.career?.job?.commute : null;
  let kmPerMonth = 12000 / 12;
  if (cm?.mode === 'car' && Number(cm.minutesEach) > 0)
    kmPerMonth = Math.min(2200, Math.max(350, Number(cm.minutesEach) * 21 + 300));
  else if (cm && cm.mode !== 'car') kmPerMonth = 450;
  /* Weak23-C: a solo care-home resident's car does outings, not a
     household's 1,000 km a month (modelled 300 km, the same shape as
     the basket's reduced transport). A car commute still counts in
     full, and family still at home keep the household mileage. */
  if (careHomeSoloHousehold(S) && cm?.mode !== 'car') kmPerMonth = Math.min(kmPerMonth, 300);
  if (isSecond) kmPerMonth *= 0.5;
  const priceL = fuelPriceUsd2026PerLitre(S.country) * priceFactor('usa', S.year) * usdRate(S.country, S.year);
  if (row?.ev) return Math.max(1, Math.round(kmPerMonth / (30 * 1.609344 / 3.785411784) * priceL * 0.35));
  const mpg = Number(row?.mpg) > 0 ? Number(row.mpg) : 28;
  const kmPerL = mpg * 1.609344 / 3.785411784;
  return Math.max(1, Math.round(kmPerMonth / kmPerL * priceL));
}

/* Weak14-B: running costs are priced in the year they are charged,
   like fuel already was: a 2026-dollar basis, scaled by the US price
   factor for the year, converted at that year's rate. Scaling the
   stored figure by the car's own country's CPI instead double-counted
   inflation the exchange rate had not followed (an Egypt car quoted
   750 EGP in 2004 billed 1,786 EGP in 2013 while the same car bought
   new that year quoted 835). One owner: the showroom quote, the
   settlement, the garage card and the with/without-a-car summary all
   read this. A stored car costs nothing. */
export function carUpkeepQuoteLocal(S, basisUsd2026) {
  return Math.max(15, Math.round(convertCurrency(
    (Number(basisUsd2026) || 0) * priceFactor('usa', S.year), 'usa', S.country, S.year)));
}
export function carMonthlyUpkeepLocal(S, car) {
  if (!car || isStoredCar(car)) return 0;
  /* An explicit zero upkeep figure is a recorded zero, not a missing
     figure: only an inherited car (stamped monthlyUpkeep 0 by the
     estate path, with inheritedFrom set) falls through to the
     showroom formula below. */
  const stored = Number(car.monthlyUpkeep) || 0;
  if (stored > 0) {
    /* Recover the 2026-dollar basis: stamped at purchase, or derived
       from the stored figure, which older quotes wrote as the basis
       converted at the purchase year's rate. */
    const basis = Number(car.upkeepBasisUsd) > 0 ? Number(car.upkeepBasisUsd)
      : convertCurrency(stored, car.country || S.country, 'usa',
          Number(car.boughtYear) || S.year);
    return Math.max(1, Math.round(convertCurrency(
      basis * priceFactor('usa', S.year), 'usa', S.country, S.year)));
  }
  if (!car.inheritedFrom && car.monthlyUpkeep != null) return 0;
  /* An inherited car arrives with no upkeep figure; it still costs
     money to run. Fall back to the showroom's own formula on the
     catalogue price (or the car's value where there is no row). */
  const basis = 75 + (Number(carCatalogRow(car)?.priceUsd2026)
      || convertCurrency(Number(car.nativeValue ?? car.valueLocal) || 0,
          car.country || S.country, 'usa', S.year)
        / Math.max(0.0001, priceFactor('usa', S.year))) * 0.003;
  return Math.max(1, Math.round(convertCurrency(
    basis * priceFactor('usa', S.year), 'usa', S.country, S.year)));
}

/* One owner for the monthly pet bill: the catalogue row, the pet card
   and the settlement all read this figure, in this year's money. */
export function petUpkeepLocal(S, ptOrSpec) {
  return Math.round(convertCurrency(ptOrSpec?.upkeepUsd || 25, 'usa', S.country, S.year));
}

/* ONE car-purchase core (D2): both catalogues price the car their own way,
   then finish here — licence gate, cash/loan, record, happiness, journal. */
export function finalizeCarPurchase(S, car, opts = {}) {
  /* The same catalogue car already in the garage is owned, in any year:
     buying it again off the showroom row charged a second car. */
  if (car.catalogId && (S.cars || []).some(c => c.catalogId === car.catalogId))
    return { ok: false, msg: `You already own this car. It is in your garage, so nothing was charged.` };
  const hasChauffeur = S.housing.staff.some(s => s.roleKey === 'driver');
  /* gaps3-b: unexpired is not enough — the licence must be valid in this
     country. A foreign licence converts on the Cars screen first. Old
     saves with no licence country read as the home country, as before. */
  if (!licenceValidIn(S) && !hasChauffeur) {
    const lic = S.drivingLicence || {};
    return { ok: false, msg: lic.valid && lic.expiresYear > S.year
      ? `Your ${getCountry(licenceCountryOf(S)).name} licence is not valid for driving in ${getCountry(S.country).name}. Convert it on the Cars screen first (or hire a Private Chauffeur).`
      : 'Pass/renew your Driving Licence first (or hire a Private Chauffeur)!' };
  }
  /* v325 — where third-party cover is compulsory the sale needs a policy
     first (CAR_INSURANCE_LAW, real statutes per country). */
  const insLawSale = carInsuranceLaw(S.country, S.year);
  if (insLawSale.mandatory && getAutoInsuranceTier(S) === 'none') {
    return { ok: false, msg: `${carInsuranceLawSentence(S.country)} Choose a cover tier on this tab or the Finance tab first.` }; /* v399: cover buttons now sit on the cars tab too */
  }
  const fullPrice = Math.round(car.fullPrice || 0);
  const monthlyUpkeep = Math.round(car.monthlyUpkeep || 0);
  /* Review B: the quote and the charge are one set of figures. The
     showroom quote already named this country's down payment, markup,
     months and the registration fee; the charge used Egypt's 25% / 48
     months / 1.24 everywhere and never took the registration fee, so
     a UAE card said 16,967 down and 20,199 left the account. Terms,
     registration and the bank's approval (income, credit, residence,
     like a mortgage) are read here, in the one buy core, before any
     money moves. flatMarkup loans accrue no further interest in the
     monthly loop (see settleHouseholdMonth §14). */
  const terms = autoLoanTerms(S);
  const registrationFee = carRegistrationQuote(S, fullPrice).feeLocal;
  let loanRecord = null;
  if (opts.useAutoLoan) {
    if (S.year <= S.money.bankruptUntilYear) return { ok: false, msg: 'Auto loans blocked during active not being able to pay debts.' };
    const downBeforeFees = Math.round(fullPrice * terms.downPct);
    const down = downBeforeFees + registrationFee;
    const principal = fullPrice - downBeforeFees;
    const balance = Math.round(principal * terms.markup);
    const monthlyLoan = Math.round(balance / terms.months);
    const approval = bankLoanApproval(S, { monthlyLocal: monthlyLoan, amountLocal: principal });
    if (!approval.ok) return { ok: false, msg: approval.msg, approval };
    if (S.money.cash < down) return { ok: false, msg: `Need ${formatMoney(down, S.country)} in cash: ${formatMoney(downBeforeFees, S.country)} down payment plus ${formatMoney(registrationFee, S.country)} registration and tax.` };
    const paid = purchase(S, down, `Auto down payment and registration: ${car.name}`, 'cash', { category: 'lifestyle' });
    if (!paid.ok) return paid;
    loanRecord = {
      id: nextId(S, 'carloan'),
      label: `Auto Loan: ${car.name}`,
      balance,
      monthlyPayment: monthlyLoan,
      annualRate: Math.round((Math.pow(terms.markup, 12 / terms.months) - 1) * 1000) / 1000,
      flatMarkup: terms.markup,
      remainingMonths: terms.months,
      country: S.country,
      assetKind: 'car',
      missedMonths: 0,
      incomeAtApprovalLocal: approval.incomeLocal,
      creditAtApproval: approval.creditScore
    };
    S.money.loans.push(loanRecord);
  } else {
    const total = fullPrice + registrationFee;
    if (S.money.cash < total) return { ok: false, msg: `Need ${formatMoney(total, S.country)} in cash: ${formatMoney(fullPrice, S.country)} price plus ${formatMoney(registrationFee, S.country)} registration and tax.` };
    const paid = purchase(S, total, `Purchased ${car.name} (price and registration)`, 'cash', { category: 'lifestyle' });
    if (!paid.ok) return paid;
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
    boughtMonth: S.month,
    /* Full review A: a used car keeps the year it was made on the owned
       record, so resale, estate and the garage price the same car. A new
       car enters at its purchase year. */
    manufYear: Math.round(Number(opts.manufYear) || S.year),
    /* v394 OWNERSHIP LEDGER: what the player paid, and what running the car has cost the player since (family-covered bills are not counted). */
    ledger: { price: fullPrice, country: S.country, fuel: 0, upkeep: 0, months: 0 },
    /* v399: a used car enters at its true condition (the v394 breakdown odds
       key off it) and its value is the price paid, already depreciated - the
       0.88 drive-off-the-lot haircut is a NEW car rule. */
    valueLocal: Math.round(opts.usedValue > 0 ? opts.usedValue : fullPrice * 0.88),
    /* Full review A: nativeValue is the same aged value in the car's own
       country's money, set at purchase like the gift and inherited cars
       already set it. valueLocal mirrors it; readers convert at read. */
    nativeValue: Math.round(convertCurrency(Math.round(opts.usedValue > 0 ? opts.usedValue : fullPrice * 0.88), S.country, car.country || S.country, S.year)),
    monthlyUpkeep,
    /* Weak14-B: the running-cost basis in dollars at purchase, so the
       monthly charge reprices with the years (carMonthlyUpkeepLocal). */
    upkeepBasisUsd: Math.round(convertCurrency(monthlyUpkeep, S.country, 'usa', S.year) / Math.max(0.0001, priceFactor('usa', S.year)) * 100) / 100,
    /* v493: the plate is issued once, at first registration, and stored on the car. It travels with the car when it
       is sold on, so the same plate does not land on a second car. */
    country: car.country || S.country,
    /* Weak23-C: the registration paid at the sale is on the record, so
       the purchase year cannot be charged again as a renewal. */
    registration: { totalPaid: registrationFee, renewals: 0, paidYear: S.year },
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
  /* Weak26-C: a bought car carries its warranty on the consumer
     record (new-car months, or the short used-car cover). Gifted and
     inherited cars never pass through here, so they invent none. */
  registerConsumerPurchase(S, { refId: owned.id, kind: 'car', name: owned.name, priceLocal: fullPrice, payMethod: loanRecord ? 'loan' : 'cash', used: (opts.usedValue > 0) || (owned.manufYear < S.year) });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + carHapBoost);
  if (car.tier === 'luxury' || car.tier === 'executive' || ['lux', 'exec', 'sport', 'hyper'].includes(car.class)) {
    emitFact(S, 'LUXURY_PURCHASE', { itemName: owned.name });
  }
  recordJournal(S, `Picked up the keys to a ${owned.name} (${formatMoney(fullPrice, S.country)} plus ${formatMoney(registrationFee, S.country)} registration and tax${loanRecord ? `; the bank lent the rest at ${formatMoney(loanRecord.monthlyPayment, S.country)} a month for ${loanRecord.remainingMonths} months and holds the title until the last payment` : ''}).`, 'lifestyle');
  return { ok: true, msg: `Bought ${owned.name}!${carDim < 1 ? ` A smaller lift than your first. The garage already had ${nthCar === 1 ? 'a car' : nthCar + ' cars'}.` : ''}`, car: owned, registrationFee, loan: loanRecord };
}

/* ONE property-purchase core (D1): both catalogues price the home their own
   way, then finish here — down payment / cash, record, move-in, journal.
   `spec` carries the already-priced fields; `plan` is null (cash) or
   { months, nativeRemaining, nativeMonthlyInst, planKind }. */
/* Weak15-C: CREATOR INCOME IS PRICED WHERE THE AUDIENCE LIVES.
   Was: $18 per 1,000 followers converted at market FX, so a Cairo
   channel with 246,000 followers was paid 217,990 EGP a month (about
   twenty entry wages) while the same audience in the USA paid $4,428.
   Sponsors buy a local audience at local rates, so the target is a
   modelled share of the local entry wage: 0.45% of one entry monthly
   wage per 1,000 followers, capped at six entry wages (a very large
   channel is a business, not an unbounded multiple of a salary), and
   scaled down in the years before sponsorship money was real
   (modelled era ramp, not a market claim). One owner: posting, the
   monthly settlement decay and the bank all read this target. */
export function creatorIncomeTargetLocal(S, followers = S?.creatorChannel?.followers) {
  const f = Math.max(0, Number(followers) || 0);
  if (f < 1000 || !S || S.year < 2006) return 0;
  /* Weak17-D: endorsements pause under a scandal. Was: a convicted
     creator kept full sponsorship forever. Modelled line at
     reputation 35, the same line gig clients use. */
  if (sponsorsPaused(S)) return 0;
  const entryMonthly = eraSalary(getCountry(S.country).annualSalaryTiers2026.entry, S.country, S.year) / 12;
  const eraRamp = S.year < 2010 ? 0.25 : S.year < 2014 ? 0.5 : S.year < 2018 ? 0.75 : 1;
  return Math.round(Math.min(entryMonthly * 6, entryMonthly * (Math.floor(f / 1000) * 0.0045)) * eraRamp);
}
/* Months since the last post, or null when the record does not say
   (a save from before the field existed is not proof of silence). */
export function creatorSilentMonths(S) {
  const last = Number(S?.creatorChannel?.lastPostMonthIndex) || null;
  if (last == null) return null;
  return Math.max(0, (S.year * 12 + S.month) - last);
}
/* What a bank may count: a living channel's income. A channel silent
   for more than three months is not income a loan can rest on, even
   before the settlement decay has finished stepping it down. */
export function creatorIncomeCountedLocal(S) {
  const income = Math.max(0, Number(S?.creatorChannel?.monthlyIncomeLocal) || 0);
  const silent = creatorSilentMonths(S);
  /* Weak22-D: a bank counts only money that can land — not a
     scandal pause, not a cell, not missing licence or tax
     registration, not a status with no work rights. */
  if (sponsorWithholdReason(S)) return 0;
  return silent != null && silent > 3 ? 0 : income;
}

/* Bank approval for a mortgage or construction loan, in plain numbers.
   Income is pay, spouse pay, creator income and rent coming in, in the
   player's money. The bank lends only if the new payment plus payments
   already owed stay at or under 40% of that income (modelled, the same
   line a tenant is held to), the credit score is 560 or more, residence
   is valid for banking, and there is no debt-relief block. */
export function bankLoanApproval(S, { monthlyLocal = 0, amountLocal = 0, replaceMonthlyLocal = 0 } = {}) {
  const incomeLocal = Math.round(
    (Number(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal) || 0)
    /* Full review A: a spouse's pay is in the spouse's residence country's
       money (monthlyIncomeNative); the bank reads it converted into the
       player's money, never relabelled. 10,000 AED is not 10,000 EGP. */
    + (S.relations?.spouseIds || []).reduce((n, id) => { const sp = S.people?.[id]; return n + convertCurrency(Number(sp?.career?.monthlyIncomeNative) || 0, sp?.residenceCountry || S.country, S.country, S.year); }, 0)
    + creatorIncomeCountedLocal(S)
    + (S.housing?.properties || []).reduce((n, pr) => n + (pr.rentedOut
      ? Math.round(convertCurrency(Number(pr.nativeMonthlyRent) || 0, pr.country || S.country, S.country, S.year)) : 0), 0));
  const alreadyLocal = Math.max(0, Math.round(
    /* Weak9-C: a loan's payment is its own country's money; the bank
       reads it converted, never relabelled (a 500 USD payment is not
       500 EGP of debt service). */
    (S.money.loans || []).reduce((n, l) => n + convertCurrency(Number(l.monthlyPayment) || 0, l.country || S.country, S.country, S.year), 0)
    + (S.housing?.properties || []).reduce((n, pr) => n + (pr.monthsLeft > 0
      ? Math.round(convertCurrency(Number(pr.nativeMonthlyInstallment) || 0, pr.country || S.country, S.country, S.year)) : 0), 0))
    /* Weak36-A: a remortgage or port replaces the payment it moves,
       so the bank tests the new payment against income without
       counting the old one beside it. */
    - Math.max(0, Math.round(Number(replaceMonthlyLocal) || 0)));
  const score = creditScore(S);
  const maxMonthlyLocal = Math.max(0, Math.floor(incomeLocal * 0.4) - alreadyLocal);
  /* Residual-budget test (modelled): net pay minus essential living basket and current rent must still cover all debt payments. Gross-ratio alone approved instalments into a negative monthly budget. */
  const netIncomeLocal=Math.round(computeMonthlyNetPay(Math.max(0,Number(S.career?.job?.monthlyGross)||0),S.country,S.year,true).net
    + (incomeLocal-Math.max(0,Number(S.career?.job?.monthlyGross)||0)));
  const essentialsLocal=Math.round(livingBasketBreakdown(S,'modest').total);
  const rentLocal=S.housing?.mode==='rent'?Math.round(Number(S.housing.monthlyRent)||0):0;
  const residualLocal=netIncomeLocal-essentialsLocal-rentLocal-alreadyLocal-Math.round(monthlyLocal);
  const base = { incomeLocal, netIncomeLocal, essentialsLocal, rentLocal, residualLocal, alreadyLocal, creditScore: score, maxMonthlyLocal,
    monthlyLocal: Math.round(monthlyLocal), amountLocal: Math.round(amountLocal) };
  if (S.player.age < 18) return { ...base, ok: false, msg: 'The bank does not lend to under-18s.' };
  if (!hasValidResidenceForBanking(S)) return { ...base, ok: false, msg: 'The bank needs a valid residence status first. Regularise your visa, then ask again.' };
  if (S.year <= S.money.bankruptUntilYear) return { ...base, ok: false, msg: `The bank will not lend until ${S.money.bankruptUntilYear}, while the debt-relief block stands.` };
  if (score < 560) return { ...base, ok: false, msg: `The bank said no: credit score ${score} is under 560. Pay debts on time and ask again.` };
  if ((S.money.loans||[]).some(l=>l.inCollections||l.missedMonths>0)) return { ...base, ok: false, msg: 'The bank said no: a loan is in collections or arrears. Clear that first.' };
  if (!(monthlyLocal > 0) || monthlyLocal > maxMonthlyLocal || residualLocal < 0) {
    if(incomeLocal<=0&&!alreadyLocal)return { ...base, ok: false, msg: `The bank said no: ${formatMoney(Math.round(monthlyLocal), S.country)} a month is too much on income of ${formatMoney(incomeLocal, S.country)} a month. The most the bank allows is ${formatMoney(maxMonthlyLocal, S.country)} a month. Pay more down, borrow less, or take more years.` };
    return { ...base, ok: false, msg: `The bank said no: ${formatMoney(Math.round(monthlyLocal), S.country)} a month is too much on income of ${formatMoney(incomeLocal, S.country)} a month${alreadyLocal ? ` with ${formatMoney(alreadyLocal, S.country)} a month already owed` : ''}. Net income ${formatMoney(netIncomeLocal, S.country)}, essentials ${formatMoney(essentialsLocal, S.country)}${rentLocal?`, rent ${formatMoney(rentLocal, S.country)}`:''} leaves ${formatMoney(residualLocal, S.country)} a month. The most the bank allows is ${formatMoney(maxMonthlyLocal, S.country)} a month and the budget must not go negative. Pay more down, borrow less, or take more years.` };
  }
  return { ...base, ok: true, msg: `The bank approved it: ${formatMoney(Math.round(monthlyLocal), S.country)} a month on income of ${formatMoney(incomeLocal, S.country)} a month, credit score ${score}.` };
}

/* Playtest: still "centre of Alexandria" after moving into Agami. The
   district is read from the home's own name when the spec carries none,
   and every move-in records city and district on the housing record. */
export function districtFromHomeName(name, city) {
  const raw = String(name || '').trim();
  const m = raw.match(/^(.+?)\s+(Apartment|Flat|House|Villa|Studio|Penthouse|Townhouse|Duplex|Chalet|Mansion|Residence|Condo|Loft|Brownstone|Bungalow)$/i);
  /* Six-lives wrong districts: catalogue names ARE districts for most
     rows ("Shubra", "Agami", "Pinheiros apartment"), and generic rows
     ("Brazil Modest Apartment", city "Brazil") are not a district at
     all. Bare short names count; tier/country words never do. */
  const district = (m ? m[1] : raw).trim();
  if (!district || district.split(/\s+/).length > 3) return null;
  if (/\b(modest|standard|upscale|family|suburban)\b/i.test(district)) return null;
  if (city && district.toLowerCase() === String(city).toLowerCase()) return null;
  if (!m && district.split(/\s+/).length > 2) return null;
  return district;
}
function recordMoveInPlace(S, name, city, district) {
  /* A region label (North Coast) is not a city: stamp the real city
     it sits in and keep the region as the district. */
  const region = homePlaceForRegion(city);
  if (region) { district = region.district; city = region.city; }
  if (city) S.city = city;
  S.housing.currentDistrict = district || districtFromHomeName(name, city) || null;
  if (S.housing.currentDistrict) S.housing.settlement = 'district';
}

export function finalizePropertyPurchase(S, spec, plan, opts = {}) {
  /* The deed core itself enforces the ownership gate, so no route
     that reaches it can skip age, foreigner law or residence. A
     family gift is exempt: the family hands over a finished asset
     and no contract is signed by the player. */
  if (!opts.gift) {
    const block = propertyOwnershipBlock(S, spec.country, spec.dev || null);
    if (block) return { ok: false, msg: block };
  }
  const downInPlayer = Math.round(spec.downInPlayerLocal || 0);
  /* Weak30-D: a bank mortgage on a short lease is refused in the one
     purchase core (modelled lender floor), before any money moves.
     A cash purchase of a short lease stands, at the dragged value. */
  if (plan && plan.bankKind !== 'developer' && Number(spec.leaseYearsRemaining) > 0) {
    const probe = { name: spec.name, country: spec.country, shape: spec.shape || 'apartment' };
    ensureTenure(S, probe, { fresh: true, leaseYearsRemaining: spec.leaseYearsRemaining });
    const leaseQ = mortgageLeaseQuote(S, probe, Math.round((plan.months || 180) / 12));
    if (!leaseQ.ok) return { ok: false, msg: `${leaseQ.words} Nothing was bought and nothing was charged.` };
  }
  if (plan) {
    if (S.year <= S.money.bankruptUntilYear) {
      return { ok: false, msg: 'Cannot sign installment/mortgage contracts during active not being able to pay debts.' };
    }
  }
  /* Closing costs (notary, transfer tax, registration) are part of the
     first payment, charged here in the one purchase core so every
     route pays them and every quote that names a first payment can
     include the same figure. A gift pays none: the family handed over
     a finished asset. Cash must cover down payment and closing costs
     together, checked before either is taken. */
  const closing = opts.gift ? { native: 0, pct: 0 } : closingCostsQuote(S, spec.nativeValue, spec.country);
  const closingInPlayer = Math.round(convertCurrency(closing.native, spec.country, S.country, S.year));
  if (!opts.gift && S.money.cash < downInPlayer + closingInPlayer) {
    return { ok: false, msg: `Need ${formatMoney(downInPlayer + closingInPlayer, S.country)} in cash: ${formatMoney(downInPlayer, S.country)} ${plan ? 'down payment' : 'price'} plus ${formatMoney(closingInPlayer, S.country)} closing costs (${closing.words}).` };
  }
  /* opts.gift: the family hands over a finished asset (the caller journals it and moved the value out of the estate): no player payment. */
  const paid = opts.gift ? { ok: true } : (downInPlayer > 0
    ? purchase(S, downInPlayer, plan ? `Down payment on ${spec.name}` : `Purchased ${spec.name} outright`, 'cash', { category: 'housing' })
    : { ok: true });
  if (!paid.ok) return paid;
  if (closingInPlayer > 0) {
    const closingPaid = purchase(S, closingInPlayer, `Closing costs on ${spec.name} (${closing.words})`, 'cash', { category: 'housing' });
    if (!closingPaid.ok) {
      /* A refused completion leaves no phantom home and no kept money:
         the down payment comes back in full. */
      if (downInPlayer > 0) walletMove(S, downInPlayer, `Down payment refunded: ${spec.name} purchase did not complete`, 'housing');
      return closingPaid;
    }
  }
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
    district: spec.district || districtFromHomeName(spec.name, spec.city),
    tier: spec.tier,
    rooms: spec.rooms,
    /* The deed states bedrooms and bathrooms, so plan, furnish list and
       counter read one record. Catalogue rooms include the living room. */
    bedrooms: spec.bedrooms ?? (['apartment', 'studio', 'flat'].includes(spec.shape || 'apartment')
      ? ((Number(spec.areaM2) || 0) < 35 ? 0 : Math.max(0, Math.round(Number(spec.rooms) || 0) - 1)) : null),
    bathrooms: spec.bathrooms ?? (['apartment', 'studio', 'flat'].includes(spec.shape || 'apartment') ? 1 : null),
    areaM2: spec.areaM2,
    gardenM2:spec.gardenM2,poolM2:spec.poolM2,terraceM2:spec.terraceM2,courtyardM2:spec.courtyardM2,parkingM2:spec.parkingM2,footprintM2:spec.footprintM2,plotM2:spec.plotM2,outdoorAnnualNative:spec.outdoorAnnualNative||0,
    unitId: spec.unitId || null,
    styleId: spec.styleId || null,
    hasGarden: spec.hasGarden === true,
    hasPool: spec.hasPool === true,
    nativeValue: spec.nativeValue,
    valueInPlayerMoney: Math.round(convertCurrency(spec.nativeValue, spec.country, S.country, S.year)),
    valueYear: S.year, /* v518 - the year this home's money is in, so its value follows the house-price curve from here */
    purchaseYear: opts.gift ? null : S.year, purchaseMonth: opts.gift ? null : S.month, /* stamped once at purchase; revaluation moves valueYear, never this */
    boughtYear: opts.gift ? null : S.year, boughtMonth: opts.gift ? null : S.month,
    nativeMonthlyRent: spec.nativeMonthlyRent || 0,
    closingCostsNative: closing.native, closingCostsPaidLocal: closingInPlayer, closingCostsModelled: !opts.gift,
    /* Weak29-A: what you paid, price plus closing costs in your money,
       stamped once so a later sale taxes the real gain. A gift's basis
       is its value when it arrived (modelled step-up). */
    taxBasisLocal: Math.round(convertCurrency(spec.nativeValue, spec.country, S.country, S.year)) + closingInPlayer,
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
      creditAtApproval: plan.approval?.creditScore ?? null,
      /* Weak31-A: murabaha/musharaka terms ride the deed's bank
         record; billing still reads the instalment fields above. */
      ...(plan.islamic ? { islamic: plan.islamic } : {}) } : null
  };
  /* Weak30-D: the deed carries its tenure from day one — leasehold
     years counting down where that is the system, an honest
     no-leasehold record where it is not. A named short lease prices
     the value down on the modelled curve at once. */
  ensureTenure(S, prop, { fresh: true, leaseYearsRemaining: spec.leaseYearsRemaining });
  /* Weak36-A: a bank mortgage signs onto a product (fixed period
     and named reversion, or variable where fixed does not exist);
     developer and Islamic plans keep their own contracts. */
  stampNewMortgageProduct(S, prop);
  setPropertyValueLocal(S, prop);
  S.housing.properties.push(prop);
  let depositRefund = null;
  if (opts.moveIn !== false && spec.country === S.country) {
    depositRefund = closePlayerLease(S);
    S.housing.mode = 'owned';
    S.housing.currentHomeId = prop.id;
    S.housing.currentHomeName = prop.name;
    S.housing.currentShape = prop.shape || 'apartment';
    S.housing.monthlyRent = 0;
    recordMoveInPlace(S, prop.name, prop.city, prop.district);
  }
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + (spec.happinessBoost || 4));
  if (spec.tier === 'upscale' || spec.shape === 'villa' || spec.shape === 'mansion' || spec.shape === 'penthouse') {
    emitFact(S, 'LUXURY_PURCHASE', { itemName: prop.name });
  }
  if (opts.gift) return { ok: true, msg: `Received ${prop.name}.`, prop };
  if (plan && plan.islamic) {
    const isl = plan.islamic;
    const monthlyLocal = Math.round(convertCurrency(plan.nativeMonthlyInst, spec.country, S.country, S.year));
    recordJournal(S, isl.kind === 'musharaka'
      ? `Signed a ${plan.planKind} on ${prop.name}: ${formatMoney(downInPlayer, S.country)} down${closingInPlayer ? ` plus ${formatMoney(closingInPlayer, S.country)} closing costs` : ''}. You and the Islamic bank own it together; each month you buy part of the bank's share and pay rent on the rest, starting at ${formatMoney(monthlyLocal, S.country)} a month and falling as the bank's share falls, for ${plan.months} months. Total paid ${formatMoney(Math.round(convertCurrency(isl.totalNative, spec.country, S.country, S.year)), S.country)} against a cash price of ${formatMoney(Math.round(convertCurrency(isl.cashPriceNative, spec.country, S.country, S.year)), S.country)} (modelled). A late payment goes to charity, not to the bank, and never grows the bank's share; after three missed payments the bank can take and auction the home.`
      : `Signed a ${plan.planKind} on ${prop.name}: the Islamic bank bought it for ${formatMoney(Math.round(convertCurrency(isl.cashPriceNative, spec.country, S.country, S.year)), S.country)} and sold it to you for a fixed ${formatMoney(Math.round(convertCurrency(isl.salePriceNative, spec.country, S.country, S.year)), S.country)} (modelled). You paid ${formatMoney(downInPlayer, S.country)} down${closingInPlayer ? ` plus ${formatMoney(closingInPlayer, S.country)} closing costs` : ''} and owe ${formatMoney(monthlyLocal, S.country)}/mo for ${plan.months} months; the total never changes. A late payment goes to charity, not to the bank, and never grows the price; after three missed payments the bank can take and auction the home.`, 'milestone');
    return { ok: true, msg: `Signed ${plan.planKind} for ${prop.name}!`, prop, closingCostsLocal: closingInPlayer };
  }
  if (plan) {
    const lenderWords = plan.bankKind === 'developer' ? 'The developer holds the title' : 'The bank holds the title';
    recordJournal(S, `Signed a ${plan.planKind} on ${prop.name}: ${formatMoney(downInPlayer, S.country)} down${closingInPlayer ? ` plus ${formatMoney(closingInPlayer, S.country)} closing costs` : ''}${depositRefund?.refundedLocal > 0 ? `, and your old rental deposit of ${formatMoney(depositRefund.refundedLocal, S.country)} was refunded to your cash` : ''}, ${formatMoney(Math.round(convertCurrency(plan.nativeMonthlyInst, spec.country, S.country, S.year)), S.country)}/mo for ${plan.months} months. ${lenderWords} until the last payment. Miss payments and there is a late fee, your credit score falls, and after three missed payments ${plan.bankKind === 'developer' ? 'the developer' : 'the bank'} can take and auction the home.`, 'milestone');
    return { ok: true, msg: `Signed ${plan.planKind} for ${prop.name}!`, prop, closingCostsLocal: closingInPlayer };
  }
  recordJournal(S, `Purchased ${prop.name} outright for ${formatMoney(downInPlayer, S.country)}${closingInPlayer ? ` plus ${formatMoney(closingInPlayer, S.country)} closing costs` : ''}${depositRefund?.refundedLocal > 0 ? `, and your old rental deposit of ${formatMoney(depositRefund.refundedLocal, S.country)} was refunded to your cash` : ''}.`, 'milestone');
  return { ok: true, msg: `Bought ${prop.name}!`, prop, closingCostsLocal: closingInPlayer };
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
    const oldValue = Math.round(Number(prop.valueInPlayerMoney) || 0);
    const fxBefore = convertCurrency(1, pCountry, S.country, S.year - 1), fxNow = convertCurrency(1, pCountry, S.country, S.year);
    const fxMove = pCountry === S.country || !fxBefore ? 0 : fxNow / fxBefore - 1;
    if(prop.ruralCabin){const ratio=eraLocalCost(10000,pCountry,S.year)/eraLocalCost(10000,pCountry,S.year-1);prop.annualTaxNative=Math.round((prop.annualTaxNative||0)*ratio);prop.annualInsuranceNative=Math.round((prop.annualInsuranceNative||0)*ratio);}
    setPropertyValueLocal(S, prop);
    /* Playtest: home +33.9% while the journal said prices rose 0.0%.
       Value rides housePriceFactor (CPI fallback where no series, e.g.
       Egypt); the headline read the market cycle instead. The headline
       now derives from the move the value actually took, FX removed. */
    const movedValue = Math.round(Number(prop.valueInPlayerMoney) || 0);
    const hInf = oldValue > 0 && movedValue > 0
      ? (movedValue / oldValue) / (1 + fxMove) - 1
      : housePriceGrowth(pCountry, S.year);
    const realGain = (1 + hInf) / (1 + inf) - 1;
    const label = housingMarketLabel(realGain);
    prop.lastMarketChange={year:S.year,realChange:Math.round(realGain*1000)/1000,label};
    /* Every move of a home's value is said, in the shape the rent lines use: old figure, new figure, percentage, reason. */
    const newValue = Math.round(Number(prop.valueInPlayerMoney) || 0);
    if (oldValue > 0 && newValue !== oldValue) {
      const pct = x => `${x >= 0 ? '+' : '-'}${Math.abs(x * 100).toFixed(1)}%`;
      const reasons = [`${getCountry(pCountry).name} house prices ${hInf >= 0 ? 'rose' : 'fell'} ${Math.abs(hInf * 100).toFixed(1)}% in ${S.year}`];
      if (Math.abs(fxMove) >= 0.0005) reasons.push(`the exchange rate moved ${pct(fxMove)}`);
      recordJournalCapped(S, 'prop_worth_' + (prop.id || prop.name), [`${prop.name} is now worth ${formatMoney(newValue, S.country)}, ${newValue > oldValue ? 'up' : 'down'} from ${formatMoney(oldValue, S.country)} (${pct(newValue / oldValue - 1)}): ${reasons.join(', ')}.`], 'money', 3);
    }
  }

  /* Residential rent is indexed once in January by household settlement. */

  for (const car of S.cars) {
    car.condition = clamp((car.condition ?? 95) - 5, 20, 100);
    /* Full review A: the car ages in its own country's money, stored or
       not, and nativeValue and valueLocal age together. Before, only a
       stored car's nativeValue followed valueLocal, so a gifted, shipped
       or inherited car's resale book value froze while its estate line
       aged - the same car worth two figures 3.4x apart. */
    const carCountry = car.country || S.country;
    const inf = Math.max(0, inflationRate(carCountry, S.year) / 100);
    const modelAge = Math.max(0, S.year - (Number(car.manufYear) || Number(car.boughtYear) || S.year));
    const aged = Math.max(
      Math.round(eraLocalCost(800, carCountry, S.year) * Math.max(0.1, Math.pow(0.9, modelAge))),
      Math.round((Number(car.nativeValue ?? car.valueLocal) || 0) * (1 - carDepreciationPct(car) / 100 + inf * 0.65))
    );
    car.nativeValue = aged;
    car.valueLocal = aged;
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

/* Weak9-C: late-fee and minimum-payment floors were flat numbers
   (10 / 25) in every currency and era — 25 yen in 2025 Tokyo, 25 EGP
   in 1965 Cairo. A floor is a US-dollar figure priced at the debt
   country's own cost level in that year (eraUsdCost). */
export function feeFloorLocal(S, countryId, usd) {
  return Math.max(1, Math.round(eraUsdCost(usd, countryId || S.country, S.year)));
}

/* Weak10-A: one owner for a card's minimum payment — the settlement,
   the Pay-minimum button, the manual payment and the missed-payment
   warning all read this, never a second flat formula (the button and
   the manual charge were a flat 10% / 10 units in every currency and
   era, two to three times the minimum the engine then charged again;
   the warning read a flat 5%). The minimum is the card's own
   minPaymentPct (stored at opening; 5% for a save from before), never
   under this month's interest plus 1% of the balance — a 2% minimum
   on a 30% APR card otherwise amortises backwards forever — with the
   floor priced in the card's money and era. Quoted before settlement
   it prices the interest the settlement is about to add, so the
   figure equals the minimum a settled clone of this month charges;
   the settlement passes its post-interest balance and the interest
   it actually added. A manual payment caps at what is owed today. */
export function cardMinimumDue(S, cc, opts = {}) {
  const country = opts.country || cc?.country || S.country;
  const balance = Math.max(0, Number(cc?.balance) || 0);
  const interest = opts.interest != null
    ? Math.max(0, Math.round(Number(opts.interest) || 0))
    : cardMonthlyInterest(S, cc); /* Weak29-D: promo part priced at promo rate */
  const settled = opts.settledBalance != null
    ? Math.max(0, Number(opts.settledBalance) || 0)
    : balance + interest;
  const minPct = Number(cc?.minPaymentPct) > 0 ? Number(cc.minPaymentPct) : 0.05;
  const due = Math.max(feeFloorLocal(S, country, 10), Math.round(settled * minPct), interest + Math.round(settled * 0.01));
  return Math.min(opts.settledBalance != null ? settled : balance, due);
}

/* Weak10-B: ONE OWNER for the overdraft price. Negative cash used to
   sit interest- and fee-free until it was deep enough, for long
   enough, to become a collections plan — an interest-free loan with
   no application, cheaper than every priced product in the bank.
   The modelled price: the personal-loan rate for this borrower,
   country and era (personalLoanRate, itself floored over the best
   certificate) plus a modelled 8-point spread, and a modelled
   monthly fee of five US dollars at the country's own cost level
   (feeFloorLocal), waived inside a modelled fifty-dollar buffer so
   a few pounds below zero is not a fee event. Because the rate sits
   over both the loan rate and every certificate, spending into the
   overdraft to lend the money back to the bank loses by
   construction. Quote and charge both read this function. */
export function overdraftQuote(S) {
  return {
    modelled: true,
    annualRate: Math.round((personalLoanRate(S) + 0.08) * 10000) / 10000,
    monthlyFeeLocal: feeFloorLocal(S, S.country, 5),
    /* the floor inside feeFloorLocal can collapse both figures to 1
       in a cheap era; the buffer stays a multiple of the fee */
    bufferLocal: Math.max(feeFloorLocal(S, S.country, 50), feeFloorLocal(S, S.country, 5) * 5),
  };
}


/* =====================================================================
   Weak29-D: credit products depth. Balance transfer, arranged
   overdraft, BNPL affordability, pawn and rent-to-own were missing or
   thin (grep: no balance transfer, no arranged limit, no pawn, no
   rent-to-own anywhere; BNPL had splits and a late fee but no
   affordability cap and its fee/score effects were never named before
   signing). One owner here, one ledger: every quote below is the
   charge, every figure is modelled and says so, and each product is
   priced so looping it loses money (transfer fee + cooldown, pawn
   loan under item value, rent-to-own total over cash price, BNPL
   splits capped by income). Simple English on every line the player
   reads. Era gates: balance transfers from 1990, BNPL from each
   provider's own year, rent-to-own from 1980, pawn and arranged
   overdraft in every era the bank itself exists. All 18 countries
   read the same rules in their own money.
   ===================================================================== */
export const BALANCE_TRANSFER_FROM_YEAR = 1990;
export const RENT_TO_OWN_FROM_YEAR = 1980;
const absMonthOf = S => S.year * 12 + S.month;
export function creditIncomeLocal(S) {
  return Math.max(0, Math.round((Number(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal) || 0)
    + (Number(S.career?.monthlyPension) || 0)));
}
/* Instalments already promised each month, in the player's money:
   BNPL splits plus rent-to-own payments, one affordability read. */
export function instalmentMonthlyLocal(S) {
  return Math.round((S.bnplPlans || []).reduce((n, p) => n + householdAmount(S, Number(p.monthlyPay) || 0, p.country || S.country), 0)
    + (S.money?.rentToOwnPlans || []).reduce((n, p) => n + householdAmount(S, Number(p.monthlyPay) || 0, p.country || S.country), 0)
    /* Weak37-B: hire-purchase, guarantor, logbook and doorstep payments stack in the same read. */
    + (S.money?.loans || []).filter(l => ['hire_purchase','guarantor_loan','logbook_loan','doorstep_loan'].includes(l.purpose))
      .reduce((n, l) => n + householdAmount(S, Number(l.monthlyPayment) || 0, l.country || S.country), 0));
}
export function instalmentBalanceLocal(S) {
  return Math.round((S.bnplPlans || []).reduce((n, p) => n + householdAmount(S, Number(p.balanceRemaining) || 0, p.country || S.country), 0)
    + (S.money?.rentToOwnPlans || []).reduce((n, p) => n + householdAmount(S, Number(p.balanceRemaining) || 0, p.country || S.country), 0)
    + (S.money?.loans || []).filter(l => ['hire_purchase','guarantor_loan','logbook_loan','doorstep_loan'].includes(l.purpose))
      .reduce((n, l) => n + householdAmount(S, Number(l.balance) || 0, l.country || S.country), 0));
}
/* No stacking farm: new instalments must fit inside a modelled 25%
   of monthly income, unless cash in hand could pay every instalment
   off today. The same test guards BNPL and rent-to-own. */
export function instalmentAffordability(S, newMonthlyLocal, newBalanceLocal) {
  const income = creditIncomeLocal(S);
  const capMonthly = Math.floor(income * 0.25);
  const monthlyAfter = instalmentMonthlyLocal(S) + Math.round(Number(newMonthlyLocal) || 0);
  const balanceAfter = instalmentBalanceLocal(S) + Math.round(Number(newBalanceLocal) || 0);
  const cash = Math.max(0, Math.round(Number(S.money.cash) || 0));
  const ok = monthlyAfter <= capMonthly || balanceAfter <= cash;
  return { ok, income, capMonthly, monthlyAfter, balanceAfter, cash,
    words: ok ? '' : `That would make your instalments ${formatMoney(monthlyAfter, S.country)} a month. The modelled limit is 25% of your income, ${formatMoney(capMonthly, S.country)} a month on income of ${formatMoney(income, S.country)}, unless your cash could pay every instalment off today. Pay a plan down first.` };
}

/* ---- Balance transfer ---- */
export function balanceTransferTerms(score) {
  if (score >= 740) return { feePct: 0.03, promoMonths: 12, promoApr: 0 };
  if (score >= 680) return { feePct: 0.04, promoMonths: 9, promoApr: 0 };
  if (score >= 620) return { feePct: 0.05, promoMonths: 6, promoApr: 0.049 };
  return null;
}
/* Interest for one month on a card: the transferred part pays the
   promo rate until the promo ends, the rest pays the card APR. The
   settlement, the minimum quote and the button all read this. */
export function cardMonthlyInterest(S, cc) {
  const balance = Math.max(0, Number(cc?.balance) || 0);
  const transfer = Math.min(balance, Math.max(0, Number(cc?.transferBalance) || 0));
  const promoApr = (cc?.transferPromoEndsAbs != null && absMonthOf(S) < cc.transferPromoEndsAbs)
    ? (Number(cc.transferPromoApr) || 0) : (cc?.apr || 0.24);
  return Math.round((balance - transfer) * ((cc?.apr || 0.24) / 12) + transfer * (promoApr / 12));
}
/* Payments pay the dear part first (modelled, named in the quote):
   the non-promo balance falls before the transferred balance. */
export function applyCardPayment(cc, payCard) {
  const pay = Math.max(0, Math.round(Number(payCard) || 0));
  const before = Math.max(0, Number(cc.balance) || 0);
  cc.balance = Math.max(0, before - pay);
  const nonTransfer = Math.max(0, before - Math.max(0, Number(cc.transferBalance) || 0));
  const toTransfer = Math.max(0, pay - nonTransfer);
  cc.transferBalance = Math.max(0, Math.min(cc.balance, (Number(cc.transferBalance) || 0) - toTransfer));
  if (cc.balance === 0) { cc.transferBalance = 0; cc.transferPromoEndsAbs = null; }
  return cc.balance;
}
export function balanceTransferQuote(S, fromId, toId, amountLocal) {
  const from = (S.creditCards || []).find(c => c.id === fromId);
  const to = (S.creditCards || []).find(c => c.id === toId);
  const base = { modelled: true, ok: false };
  if (!from || !to) return { ...base, words: 'Choose two cards from your own wallet.' };
  if (from === to) return { ...base, words: 'A balance cannot move to the same card.' };
  const fromCountry = stampRecordCountry(S, from), toCountry = stampRecordCountry(S, to);
  if (fromCountry !== toCountry) return { ...base, words: `These cards are in different money (${from.name} and ${to.name}). A balance transfer only moves between cards in the same money, so nothing was charged.` };
  if (S.year < BALANCE_TRANSFER_FROM_YEAR) return { ...base, words: `Balance transfers do not exist yet in ${S.year} (modelled from ${BALANCE_TRANSFER_FROM_YEAR}). Pay the card down, or take a bank loan.` };
  if (S.player.age < 18) return { ...base, words: 'Credit products need an adult.' };
  if (!hasValidResidenceForBanking(S)) return { ...base, words: 'The bank needs a valid residence status first. Regularise your visa, then ask again.' };
  if (S.year <= (S.money.bankruptUntilYear ?? -1)) return { ...base, words: `No new credit while the debt-relief block stands, until ${S.money.bankruptUntilYear}.` };
  if (accountsFrozen(S)) return { ...base, words: 'Your accounts are frozen after fraud (modelled): cards will not work until new ones are issued.' };
  const score = creditScore(S);
  const terms = balanceTransferTerms(score);
  if (!terms) return { ...base, words: `The bank said no: a balance transfer needs a credit score of 620 or more (modelled) and yours is ${score}. Pay on time and ask again.` };
  if ((from.missedMonths || 0) > 0 || (to.missedMonths || 0) > 0) return { ...base, words: 'A card with a missed payment cannot send or receive a balance transfer. Bring both cards up to date first.' };
  const sinceLast = S.money.lastBalanceTransferAbs != null ? absMonthOf(S) - S.money.lastBalanceTransferAbs : 99;
  if (sinceLast < 12) return { ...base, words: `You moved a balance ${sinceLast} month${sinceLast === 1 ? '' : 's'} ago. The next transfer opens after 12 months (modelled), so balances cannot be shuffled from card to card.` };
  const headroom = Math.max(0, (Number(to.limit) || 0) - (Number(to.balance) || 0));
  const maxAmount = Math.min(Math.max(0, Number(from.balance) || 0), Math.floor(headroom / (1 + terms.feePct)));
  const amount = amountLocal != null ? Math.round(Number(amountLocal) || 0) : maxAmount;
  if (!(amount > 0)) return { ...base, words: `${from.name} has nothing to move, or ${to.name} has no room left on its limit.` };
  if (amount > Math.max(0, Number(from.balance) || 0)) return { ...base, words: `${from.name} owes ${formatMoney(from.balance, fromCountry)}, so ${formatMoney(amount, fromCountry)} cannot move from it.` };
  const fee = Math.round(amount * terms.feePct);
  if (amount + fee > headroom) return { ...base, words: `${to.name} has ${formatMoney(headroom, toCountry)} of limit left. Moving ${formatMoney(amount, toCountry)} plus the ${formatMoney(fee, toCountry)} fee needs ${formatMoney(amount + fee, toCountry)}. Move less.` };
  const revertApr = to.apr || 0.24;
  const probe = { ...to, balance: (Number(to.balance) || 0) + amount + fee,
    transferBalance: (Number(to.transferBalance) || 0) + amount,
    transferPromoApr: terms.promoApr, transferPromoEndsAbs: absMonthOf(S) + terms.promoMonths };
  const minDue = cardMinimumDue(S, probe, { country: toCountry });
  return { ...base, ok: true, fromId, toId, country: toCountry, amountLocal: amount, feeLocal: fee,
    feePct: terms.feePct, promoMonths: terms.promoMonths, promoApr: terms.promoApr, revertApr,
    minDueLocal: minDue, score,
    words: `Move ${formatMoney(amount, toCountry)} from ${from.name} to ${to.name}. Fee ${(terms.feePct * 100).toFixed(0)}% = ${formatMoney(fee, toCountry)}, added to ${to.name} (modelled). The moved money pays ${terms.promoApr === 0 ? '0% interest' : `${(terms.promoApr * 100).toFixed(1)}% a year`} for ${terms.promoMonths} months, then ${(revertApr * 100).toFixed(1)}% a year, the normal ${to.name} rate. The minimum payment still falls due every month, about ${formatMoney(minDue, toCountry)} first. Payments pay the dear part of the balance first. One transfer every 12 months.` };
}
export function doBalanceTransfer(S, fromId, toId, amountLocal) {
  const q = balanceTransferQuote(S, fromId, toId, amountLocal);
  if (!q.ok) return { ok: false, msg: q.words };
  const from = S.creditCards.find(c => c.id === fromId), to = S.creditCards.find(c => c.id === toId);
  applyCardPayment(from, q.amountLocal);
  to.balance = Math.round((Number(to.balance) || 0) + q.amountLocal + q.feeLocal);
  to.transferBalance = Math.round((Number(to.transferBalance) || 0) + q.amountLocal);
  to.transferPromoApr = q.promoApr;
  to.transferPromoEndsAbs = absMonthOf(S) + q.promoMonths;
  S.money.lastBalanceTransferAbs = absMonthOf(S);
  recordLedgerEntry(S, householdAmount(S, q.amountLocal, q.country), `Balance moved from ${from.name} to ${to.name} (modelled)`, 'bank', 'card', householdAmount(S, to.balance, q.country));
  recordLedgerEntry(S, householdAmount(S, q.feeLocal, q.country), `Balance transfer fee, ${to.name} (${(q.feePct * 100).toFixed(0)}%, modelled)`, 'bank', 'card', householdAmount(S, to.balance, q.country));
  recordJournal(S, `Moved ${formatMoney(q.amountLocal, q.country)} from ${from.name} to ${to.name}. The fee was ${formatMoney(q.feeLocal, q.country)}. The moved money pays ${q.promoApr === 0 ? 'no interest' : `${(q.promoApr * 100).toFixed(1)}% a year`} for ${q.promoMonths} months, then ${(q.revertApr * 100).toFixed(1)}% a year. The minimum payment still falls due every month.`, 'money');
  return { ok: true, msg: `Moved ${formatMoney(q.amountLocal, q.country)} to ${to.name}. Fee ${formatMoney(q.feeLocal, q.country)} (modelled).`, quote: q };
}

/* ---- Arranged overdraft ---- */
/* The agreed limit the bank offers today, from income and score
   (modelled): a month of income at the top, a quarter at the floor,
   never over a modelled 5,000-dollar ceiling at local prices. */
export function arrangedOverdraftOffer(S) {
  const income = creditIncomeLocal(S), score = creditScore(S);
  const share = score >= 740 ? 1 : score >= 680 ? 0.75 : score >= 620 ? 0.5 : score >= 560 ? 0.25 : 0;
  const limit = Math.min(Math.floor(income * share), feeFloorLocal(S, S.country, 5000));
  return { income, score, share, limitLocal: share > 0 ? limit : 0,
    annualRate: Math.round((personalLoanRate(S) + 0.04) * 10000) / 10000, modelled: true };
}
export function arrangedOverdraftQuote(S) {
  const offer = arrangedOverdraftOffer(S);
  const cur = S.money.arrangedOverdraft || null;
  const curHere = cur && cur.country === S.country ? cur : null;
  const unarrangedRate = overdraftQuote(S).annualRate;
  const fee = overdraftQuote(S).monthlyFeeLocal;
  let words;
  if (S.player.age < 18) words = 'An arranged overdraft needs an adult bank account.';
  else if (S.year <= (S.money.bankruptUntilYear ?? -1)) words = `No arranged overdraft while the debt-relief block stands, until ${S.money.bankruptUntilYear}.`;
  else if (!hasValidResidenceForBanking(S)) words = 'The bank needs a valid residence status first. Regularise your visa, then ask again.';
  else if (!(offer.limitLocal > 0)) words = `The bank will not agree an overdraft today: it reads your income (${formatMoney(offer.income, S.country)} a month) and credit score (${offer.score}), and one of them is too low (modelled). Going below zero without an agreement costs ${(unarrangedRate * 100).toFixed(1)}% a year plus a ${formatMoney(fee, S.country)} monthly fee past a small buffer (modelled).`;
  else words = `The bank will agree an overdraft of ${formatMoney(offer.limitLocal, S.country)} (modelled, from income of ${formatMoney(offer.income, S.country)} a month and score ${offer.score}). Interest ${(offer.annualRate * 100).toFixed(1)}% a year, charged only on the part you use, and no monthly fee inside the limit. Past the limit it is unarranged: ${(unarrangedRate * 100).toFixed(1)}% a year plus a ${formatMoney(fee, S.country)} monthly fee past a small buffer (modelled).${curHere ? ` Your agreed limit today is ${formatMoney(curHere.limitLocal, S.country)} at ${(curHere.annualRate * 100).toFixed(1)}% a year.` : ''}${cur && !curHere ? ' Your old agreement was in another country and does not travel with you.' : ''}`;
  return { modelled: true, ok: offer.limitLocal > 0 && S.player.age >= 18
      && S.year > (S.money.bankruptUntilYear ?? -1) && hasValidResidenceForBanking(S),
    ...offer, current: curHere, unarrangedRate, unarrangedFeeLocal: fee, words };
}
export function arrangeOverdraft(S) {
  const q = arrangedOverdraftQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  S.money.arrangedOverdraft = { limitLocal: q.limitLocal, annualRate: q.annualRate,
    country: S.country, agreedAbs: absMonthOf(S), modelled: true };
  recordJournal(S, `The bank agreed an overdraft of ${formatMoney(q.limitLocal, S.country)} at ${(q.annualRate * 100).toFixed(1)}% a year on the part you use, with no monthly fee inside the limit (modelled). Past the limit, interest and the monthly fee are higher.`, 'money');
  return { ok: true, msg: `Arranged overdraft agreed: ${formatMoney(q.limitLocal, S.country)} at ${(q.annualRate * 100).toFixed(1)}% a year on what you use (modelled).`, quote: q };
}
/* One charge formula for quote and settlement: interest only on the
   used part, the arranged part at the agreed rate with no fee, the
   unarranged part at the weak10 rate with the bounded monthly fee. */
export function overdraftChargeFor(S, overdrawnLocal) {
  const q = overdraftQuote(S);
  const overdrawn = Math.max(0, Math.round(Number(overdrawnLocal) || 0));
  const cur = S.money?.arrangedOverdraft;
  const limit = cur && cur.country === S.country ? Math.max(0, Number(cur.limitLocal) || 0) : 0;
  const arrangedUsed = Math.min(overdrawn, limit);
  const unarranged = overdrawn - arrangedUsed;
  const arrangedRate = limit > 0 ? (Number(cur.annualRate) || q.annualRate) : q.annualRate;
  const arrangedInterest = Math.round(arrangedUsed * arrangedRate / 12);
  const unarrangedInterest = Math.round(unarranged * q.annualRate / 12);
  const fee = unarranged > q.bufferLocal ? q.monthlyFeeLocal : 0;
  return { overdrawn, arrangedLimitLocal: limit, arrangedUsed, unarranged,
    arrangedRate, unarrangedRate: q.annualRate, arrangedInterest, unarrangedInterest,
    interest: arrangedInterest + unarrangedInterest, fee, bufferLocal: q.bufferLocal, modelled: true };
}

/* ---- BNPL: named fee, named score effect, affordability ---- */
export function bnplLateFeeLocal(S, plan) {
  return Math.max(feeFloorLocal(S, plan?.country || S.country, 10), Math.round((Number(plan?.monthlyPay) || 0) * 0.10));
}
export function bnplQuote(S, amountLocal) {
  const bnpl = BNPL_PROVIDERS[S.country] || BNPL_PROVIDERS.default;
  const amt = Math.max(0, Math.round(Number(amountLocal) || 0));
  const total = Math.round(amt * (bnpl.markup || 1));
  const split = bnpl.months > 0 ? Math.round(total / bnpl.months) : total;
  const lateFee = bnplLateFeeLocal(S, { monthlyPay: split, country: S.country });
  const afford = instalmentAffordability(S, split, total - split);
  const eraOk = S.year >= Number(bnpl.availableFrom || 0);
  return { modelled: true, providerName: bnpl.name, months: bnpl.months, markup: bnpl.markup,
    availableFrom: bnpl.availableFrom, totalLocal: total, splitLocal: split, lateFeeLocal: lateFee,
    ok: eraOk && afford.ok && (S.bnplPlans || []).length < 5,
    words: !eraOk ? `${bnpl.name} did not exist in ${S.year} (modelled from ${bnpl.availableFrom}).`
      : `${bnpl.name}: ${bnpl.months} payments of about ${formatMoney(split, S.country)}, ${formatMoney(total, S.country)} in all for a ${formatMoney(amt, S.country)} cash price (modelled). A missed split adds a ${formatMoney(lateFee, S.country)} late fee and takes 12 points off your credit score; paying every split on time adds 4 points at the end (modelled). Three missed splits cancel the plan and send the rest to collections.${afford.ok ? '' : ' ' + afford.words}` };
}

/* ---- Pawn ---- */
export const PAWN_TERM_MONTHS = 3;
export const PAWN_MONTHLY_RATE = 0.03;
export function pawnQuote(S, invId) {
  const inv = (S.inventory || []).find(i => i.id === invId);
  const base = { modelled: true, ok: false };
  if (!inv) return { ...base, words: 'That item is not in your possessions.' };
  if (inv.rtoPlanId) return { ...base, words: `${inv.name} is not yours yet. It belongs to the rent-to-own shop until the last payment, so it cannot be pawned.` };
  if (inv.hpPlanId) return { ...base, words: `${inv.name} is not yours yet. The hire-purchase seller owns it until the final payment, so it cannot be pawned.` }; /* Weak37-B */
  const cat = SHOP_MEGA_CATALOG.find(i => i.id === inv.catalogId);
  if (cat && (cat.consumable || cat.subcat === 'consumables')) return { ...base, words: `${inv.name} is used up, not pawned. A pawn shop lends against things it can sell.` };
  if (S.player.age < 18) return { ...base, words: 'A pawn shop lends to adults only.' };
  const value = Math.max(0, Math.round(Number(inv.valueLocal) || 0));
  const loan = Math.floor(value * 0.5);
  if (!(loan > 0)) return { ...base, words: `${inv.name} is worth too little for a pawn loan.` };
  const monthlyInterest = Math.max(1, Math.round(loan * PAWN_MONTHLY_RATE));
  const redeemAtTerm = loan + monthlyInterest * PAWN_TERM_MONTHS;
  return { ...base, ok: true, invId, itemName: inv.name, valueLocal: value, loanLocal: loan,
    monthlyInterestLocal: monthlyInterest, termMonths: PAWN_TERM_MONTHS, redeemAtTermLocal: redeemAtTerm,
    words: `Pawn ${inv.name}: the shop lends ${formatMoney(loan, S.country)} against an item worth about ${formatMoney(value, S.country)} (modelled, half its value). Interest ${formatMoney(monthlyInterest, S.country)} a month. Bring back ${formatMoney(redeemAtTerm, S.country)} within ${PAWN_TERM_MONTHS} months and the item is yours again. Miss the date and the shop keeps and sells it, payments and all, and you owe nothing more. Your credit score is not touched either way.` };
}
export function pawnItem(S, invId) {
  const q = pawnQuote(S, invId);
  if (!q.ok) return { ok: false, msg: q.words };
  const idx = S.inventory.findIndex(i => i.id === invId);
  const [inv] = S.inventory.splice(idx, 1);
  S.money.pawnTickets = S.money.pawnTickets || [];
  const ticket = { id: nextId(S, 'pawn'), item: inv, itemName: inv.name, country: S.country,
    valueLocal: q.valueLocal, loanLocal: q.loanLocal, monthlyInterestLocal: q.monthlyInterestLocal,
    startAbs: absMonthOf(S), dueAbs: absMonthOf(S) + PAWN_TERM_MONTHS, modelled: true };
  S.money.pawnTickets.push(ticket);
  walletMove(S, q.loanLocal, `Pawn loan on ${inv.name} (modelled)`, 'bank');
  recordJournal(S, `Pawned ${inv.name} for ${formatMoney(q.loanLocal, S.country)}. Bring back ${formatMoney(q.redeemAtTermLocal, S.country)} within ${PAWN_TERM_MONTHS} months or the shop keeps and sells it, and you owe nothing more.`, 'money');
  return { ok: true, msg: `Pawned ${inv.name} for ${formatMoney(q.loanLocal, S.country)} (modelled).`, ticket, quote: q };
}
export function pawnRedeemDue(S, ticket) {
  const monthsHeld = Math.max(1, Math.min(PAWN_TERM_MONTHS, absMonthOf(S) - (Number(ticket.startAbs) || absMonthOf(S))));
  return { monthsHeld, dueLocal: (Number(ticket.loanLocal) || 0) + (Number(ticket.monthlyInterestLocal) || 0) * monthsHeld };
}
export function redeemPawn(S, ticketId) {
  const tickets = S.money.pawnTickets || [];
  const idx = tickets.findIndex(t => t.id === ticketId);
  if (idx < 0) return { ok: false, msg: 'That pawn ticket is gone. The item was already collected or sold.' };
  const ticket = tickets[idx];
  if (absMonthOf(S) > ticket.dueAbs) return { ok: false, msg: `Too late: the ${PAWN_TERM_MONTHS} months ran out and the shop can sell ${ticket.itemName}. You owe nothing more.` };
  const { dueLocal, monthsHeld } = pawnRedeemDue(S, ticket);
  if ((Number(S.money.cash) || 0) < dueLocal) return { ok: false, msg: `Collecting ${ticket.itemName} needs ${formatMoney(dueLocal, S.country)} in cash (${formatMoney(ticket.loanLocal, S.country)} loan plus ${monthsHeld} month${monthsHeld === 1 ? '' : 's'} of interest) and you hold ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)}.` };
  walletMove(S, -dueLocal, `Collected pawned ${ticket.itemName} (modelled)`, 'bank');
  tickets.splice(idx, 1);
  S.inventory.unshift(ticket.item);
  recordJournal(S, `Collected ${ticket.itemName} from the pawn shop for ${formatMoney(dueLocal, S.country)}. It is back in your possessions.`, 'money');
  return { ok: true, msg: `Collected ${ticket.itemName} for ${formatMoney(dueLocal, S.country)}.`, chargedLocal: dueLocal };
}
/* Expired tickets: the shop sells the item, the debt ends there.
   No money moves, so this runs outside the settlement accounting. */
export function tickPawnMonth(S) {
  const tickets = S.money?.pawnTickets || [];
  if (!tickets.length) return;
  const keep = [];
  for (const t of tickets) {
    if (absMonthOf(S) > t.dueAbs) {
      recordJournal(S, `The pawn date ran out. The shop kept and sold ${t.itemName}; the ${formatMoney(t.loanLocal, t.country || S.country)} loan is closed and you owe nothing more.`, 'money');
    } else keep.push(t);
  }
  S.money.pawnTickets = keep;
}

/* ---- Rent-to-own ---- */
export const RENT_TO_OWN_MONTHS = 24;
export const RENT_TO_OWN_TOTAL_SHARE = 1.8;
export function rentToOwnQuote(S, priceLocal) {
  const price = Math.max(0, Math.round(Number(priceLocal) || 0));
  const monthly = Math.max(1, Math.ceil(price * RENT_TO_OWN_TOTAL_SHARE / RENT_TO_OWN_MONTHS));
  const total = monthly * RENT_TO_OWN_MONTHS;
  const lateFee = bnplLateFeeLocal(S, { monthlyPay: monthly, country: S.country });
  const afford = instalmentAffordability(S, monthly, total - monthly);
  const eraOk = S.year >= RENT_TO_OWN_FROM_YEAR;
  return { modelled: true, cashPriceLocal: price, monthlyLocal: monthly, months: RENT_TO_OWN_MONTHS,
    totalLocal: total, lateFeeLocal: lateFee, ok: eraOk && afford.ok && price > 0,
    words: !eraOk ? `Rent-to-own shops do not exist yet in ${S.year} (modelled from ${RENT_TO_OWN_FROM_YEAR}).`
      : `Rent to own: ${RENT_TO_OWN_MONTHS} payments of ${formatMoney(monthly, S.country)}, ${formatMoney(total, S.country)} in all, against a cash price of ${formatMoney(price, S.country)} (modelled). The first payment is today. The item is the shop's until the last payment: miss one and a ${formatMoney(lateFee, S.country)} late fee lands and your score falls 12 points; miss two and the shop takes it back and keeps every payment you made.${afford.ok ? '' : ' ' + afford.words}` };
}
export function startRentToOwn(S, { label, priceLocal, itemInvId }) {
  const q = rentToOwnQuote(S, priceLocal);
  if (!q.ok) return { ok: false, msg: q.words };
  if (S.player.age < 18) return { ok: false, msg: 'Rent-to-own contracts need an adult.' };
  if ((Number(S.money.cash) || 0) < q.monthlyLocal) return { ok: false, msg: `The first rent-to-own payment is ${formatMoney(q.monthlyLocal, S.country)} today and you hold ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)} in cash.` };
  S.money.rentToOwnPlans = S.money.rentToOwnPlans || [];
  const plan = { id: nextId(S, 'rto'), label, itemInvId, country: S.country,
    monthlyPay: q.monthlyLocal, monthsLeft: q.months - 1, balanceRemaining: q.totalLocal - q.monthlyLocal,
    paidLocal: q.monthlyLocal, totalLocal: q.totalLocal, cashPriceLocal: q.cashPriceLocal,
    missedMonths: 0, everMissed: false, modelled: true };
  S.money.rentToOwnPlans.push(plan);
  const inv = (S.inventory || []).find(i => i.id === itemInvId);
  if (inv) inv.rtoPlanId = plan.id;
  walletMove(S, -q.monthlyLocal, `First rent-to-own payment: ${label} (modelled)`, 'lifestyle');
  recordLedgerEntry(S, q.totalLocal, `${label} (rent-to-own, ${q.months} payments, modelled)`, 'lifestyle', 'bnpl', plan.balanceRemaining);
  recordJournal(S, `Rent to own: ${label}. ${q.months} payments of ${formatMoney(q.monthlyLocal, S.country)}, ${formatMoney(q.totalLocal, S.country)} in all against a cash price of ${formatMoney(q.cashPriceLocal, S.country)}. The shop owns it until the last payment; miss two and it goes back with every payment kept.`, 'money');
  return { ok: true, msg: `Rent to own started: ${formatMoney(q.monthlyLocal, S.country)} a month for ${q.months} months, ${formatMoney(q.totalLocal, S.country)} in all (modelled).`, plan, quote: q };
}
export function settleRentToOwnEarly(S, planId) {
  const plans = S.money.rentToOwnPlans || [];
  const idx = plans.findIndex(p => p.id === planId);
  if (idx < 0) return { ok: false, msg: 'That rent-to-own plan is already closed.' };
  const plan = plans[idx];
  const dueHousehold = householdAmount(S, plan.balanceRemaining, plan.country || S.country);
  if ((Number(S.money.cash) || 0) < dueHousehold) return { ok: false, msg: `Owning ${plan.label} today needs the ${formatMoney(dueHousehold, S.country)} still owed, in cash. There is no early-settlement discount (modelled).` };
  walletMove(S, -dueHousehold, `Rent-to-own settled early: ${plan.label} (modelled)`, 'debt');
  plans.splice(idx, 1);
  const inv = (S.inventory || []).find(i => i.id === plan.itemInvId);
  if (inv) delete inv.rtoPlanId;
  recordJournal(S, `Paid the last ${formatMoney(dueHousehold, S.country)} on ${plan.label}. It is yours now, ${formatMoney(plan.totalLocal, plan.country || S.country)} paid in all against a cash price of ${formatMoney(plan.cashPriceLocal, plan.country || S.country)}.`, 'money');
  return { ok: true, msg: `${plan.label} is yours now.`, chargedLocal: dueHousehold };
}

/* Weak18-D: declining a debt warning is a decision with a record, not
   a freeze. The acknowledgement is stamped with the month; the same
   debt does not warn again for six months, so advance after a decline
   runs the consequence (third miss) instead of stopping on the same
   card every bundle. A different debt still warns at once. */
export function debtWarningDeclinedRecently(S, baseKey) {
  const at = S.money?.debtWarningDeclinedAt?.[String(baseKey).replace(/(_final)?(_\d+_\d+)+$/,'')];
  return Number.isFinite(Number(at)) && (S.year * 12 + S.month) - Number(at) < 6;
}
function debtMissedWarning(S,key,title,text){
  if (debtWarningDeclinedRecently(S, key)) return;
  queueScene(S,buildDebtWarningScene(S,{key:key+'_'+S.year+'_'+S.month,title,text}));
}
/* Weak9-D: the warning was a one-choice acknowledgement while the
   third miss (repossession, foreclosure, collections, closure) was
   already priced into the text. The genuine decision is paying: the
   two missed payments to stop the chain, or the whole balance to end
   the debt. The debt is re-resolved from the warning key at build,
   lock and effect time, so a restored card judges the record as it
   stands and never charges a debt that is already gone. */
export function debtWarningTarget(S,key){
 const m=/^missed_(loan|card|bnpl|biz|inst)_(.+?)(?:_final)?_\d+_\d+$/.exec(String(key||''));
 if(!m)return null;
 const kind=m[1],id=m[2];
 if(kind==='loan'){const rec=(S.money.loans||[]).find(l=>l.id===id);if(!rec)return null;
  const country=stampRecordCountry(S,rec);
  return{kind,rec,country,name:rec.label,arrears:Math.min(rec.balance,2*(Number(rec.monthlyPayment)||0)),full:Math.max(0,Number(rec.balance)||0)};}
 if(kind==='card'){const rec=(S.creditCards||[]).find(c=>c.id===id);if(!rec)return null;
  const country=stampRecordCountry(S,rec);
  const minDue=cardMinimumDue(S,rec,{country});
  return{kind,rec,country,name:rec.name,arrears:Math.min(rec.balance,2*minDue),full:Math.max(0,Number(rec.balance)||0)};}
 if(kind==='bnpl'){const rec=(S.bnplPlans||[]).find(p=>p.id===id);if(!rec)return null;
  const country=stampRecordCountry(S,rec);
  return{kind,rec,country,name:rec.label,arrears:Math.min(rec.balanceRemaining||0,2*(Number(rec.monthlyPay)||0)),full:Math.max(0,Number(rec.balanceRemaining)||0)};}
 if(kind==='biz'){const rec=(S.career.businesses||[]).find(b=>b.id===id&&!b.dead);if(!rec)return null;
  const country=rec.figuresCurrency||rec.country||S.country;
  const full=Math.max(0,Math.round(Number(rec.debtLocal)||0));
  return{kind,rec,country,name:rec.name,arrears:Math.ceil(full/2),full};}
 const rec=(S.housing.properties||[]).find(p=>p.id===id);if(!rec)return null;
 const country=rec.country||S.country;
 const full=Math.max(0,Math.round(Number(rec.nativeInstallmentRemaining)||0));
 return{kind,rec,country,name:rec.name,arrears:Math.min(full,2*(Number(rec.nativeMonthlyInstallment)||0)),full};
}
function payDebtWarningTarget(st,key,which){
 const t=debtWarningTarget(st,key);if(!t)return;
 const native=Math.round(which==='full'?t.full:t.arrears);
 if(!(native>0))return;
 if(t.kind==='biz'){repayBusinessDebt(st,t.rec.id,householdAmount(st,native,t.country));return;}
 const household=householdAmount(st,native,t.country);
 if((Number(st.money.cash)||0)<household)return;
 walletMove(st,-household,`Paid ${which==='full'?'in full':'the missed payments'}: ${t.name}`,'debt');
 const rec=t.rec;
 if(t.kind==='loan'){rec.balance=Math.max(0,Math.round(rec.balance-native));rec.missedMonths=0;
  if(rec.balance<=0&&!convertEnforcementFees(rec)){st.money.loans=st.money.loans.filter(l=>l!==rec);if(rec.inCollections)closeCollectionsDebt(st,rec,{journal:false});else{recordRepaidLoan(st,rec);adjustCreditScore(st,10);}}}
 else if(t.kind==='card'){applyCardPayment(rec,native);rec.missedMonths=0;
  if(rec.balance<=0)adjustCreditScore(st,8);}
 else if(t.kind==='bnpl'){rec.balanceRemaining=Math.max(0,Math.round(rec.balanceRemaining-native));rec.missedMonths=0;
  rec.monthsLeft=rec.balanceRemaining>0?Math.max(1,Math.ceil(rec.balanceRemaining/Math.max(1,rec.monthlyPay||1))):0;
  if(rec.balanceRemaining<=0)st.bnplPlans=st.bnplPlans.filter(p=>p!==rec);}
 else{rec.nativeInstallmentRemaining=Math.max(0,Math.round(rec.nativeInstallmentRemaining-native));
  rec.installmentRemaining=Math.round(convertCurrency(rec.nativeInstallmentRemaining,t.country,st.country,st.year));
  rec.missedMonths=0;
  if(rec.nativeInstallmentRemaining<=0){rec.monthsLeft=0;if(rec.bankLoan)rec.bankLoan.titleHeld=false;}
  else if(which==='arrears')rec.monthsLeft=Math.max(1,(Number(rec.monthsLeft)||1)-2);}
 const left=debtWarningTarget(st,key);
 recordJournal(st,which==='full'
  ?`You paid ${t.name} off in full: ${formatMoney(household,st.country)}. Nothing is owed on it now, and the missed-payment chain stops here.`
  :`You paid the missed payments on ${t.name}: ${formatMoney(household,st.country)}. ${left&&left.full>0?`${formatMoney(householdAmount(st,left.full,left.country),st.country)} is still owed, but the missed-payment count is back to zero.`:'Nothing is owed on it now.'}`,'money');
}
export function buildDebtWarningScene(S,q){
 if(!q?.key||!q?.title||!q?.text)return null;
 const t=debtWarningTarget(S,q.key);
 const payChoice=(which)=>{
  const amount=t?Math.round(which==='full'?t.full:t.arrears):0;
  const household=t?householdAmount(S,amount,t.country):0;
  const label=!t||amount<=0
   ?(which==='full'?'Pay it off in full':'Pay the missed payments now')
   :t.kind==='biz'&&which==='arrears'
    ?`Pay half the unpaid bills now · ${formatMoney(household,S.country)}`
    :which==='full'
     ?`Pay it off in full · ${formatMoney(household,S.country)}`
     :`Pay the two missed payments now · ${formatMoney(household,S.country)}`;
  return{payLabel:label,
   available:st=>{const now=debtWarningTarget(st,q.key);if(!now)return false;
    const amt=Math.round(which==='full'?now.full:now.arrears);
    return amt>0&&(Number(st.money.cash)||0)>=householdAmount(st,amt,now.country);},
   lockReason:st=>{const now=debtWarningTarget(st,q.key);
    if(!now||!(which==='full'?now.full:now.arrears))return 'That debt is no longer owed, so there is nothing to pay.';
    const amt=householdAmount(st,Math.round(which==='full'?now.full:now.arrears),now.country);
    return `That payment is ${formatMoney(amt,st.country)} and you hold ${formatMoney(Math.max(0,Math.round(Number(st.money.cash)||0)),st.country)} in cash.`;},
   effect:st=>payDebtWarningTarget(st,q.key,which)};
 };
 const arrearsChoice=payChoice('arrears'),fullChoice=payChoice('full');
 /* Weak18-D: pay what you can is a real middle choice when cash covers
    part of the arrears; declining stamps the month and says plainly
    what runs next, so the clock moves and the same card does not
    stop every advance. */
 const baseKey=q.key.replace(/(_final)?(_\d+_\d+)+$/,'');
 const cashNow=Math.max(0,Math.round(Number(S.money.cash)||0));
 const partialHousehold=t?Math.min(cashNow,householdAmount(S,Math.round(t.arrears),t.country)):0;
 const choices=[
  {label:'I cannot pay now · let the bank do what it does',effect:st=>{st.money.debtWarningAcknowledgments??=[];if(!st.money.debtWarningAcknowledgments.includes(q.key))st.money.debtWarningAcknowledgments.push(q.key);st.money.debtWarningDeclinedAt??={};st.money.debtWarningDeclinedAt[baseKey]=st.year*12+st.month;recordJournalCapped(st,'debt_warning_declined_'+baseKey,[`You could not pay ${t?t.name:'the debt'} and said so plainly. The bank's next step runs on its own clock now; this warning will not stop you again for six months.`],'money',2);}},
  {label:arrearsChoice.payLabel,available:arrearsChoice.available,lockReason:arrearsChoice.lockReason,effect:arrearsChoice.effect},
  {label:fullChoice.payLabel,available:fullChoice.available,lockReason:fullChoice.lockReason,effect:fullChoice.effect},
 ];
 if(t&&partialHousehold>0&&partialHousehold<householdAmount(S,Math.round(t.arrears),t.country)){
  choices.splice(1,0,{label:`Pay what you can now · ${formatMoney(partialHousehold,S.country)}`,
   available:st=>{const now=debtWarningTarget(st,q.key);return !!now&&now.full>0&&(Number(st.money.cash)||0)>0;},
   effect:st=>{const now=debtWarningTarget(st,q.key);if(!now)return;const payHousehold=Math.min(Math.max(0,Math.round(Number(st.money.cash)||0)),householdAmount(st,Math.round(now.arrears),now.country));if(!(payHousehold>0))return;const native=Math.min(Math.round(now.full),Math.round(convertCurrency(payHousehold,st.country,now.country,st.year)));if(!(native>0))return;if(now.kind==='biz'){repayBusinessDebt(st,now.rec.id,payHousehold);}else{walletMove(st,-payHousehold,`Paid what you could: ${now.name}`,'debt');const rec=now.rec;if(now.kind==='loan')rec.balance=Math.max(0,Math.round(rec.balance-native));else if(now.kind==='card')applyCardPayment(rec,native);else if(now.kind==='bnpl'){rec.balanceRemaining=Math.max(0,Math.round(rec.balanceRemaining-native));rec.monthsLeft=rec.balanceRemaining>0?Math.max(1,Math.ceil(rec.balanceRemaining/Math.max(1,rec.monthlyPay||1))):0;}else{rec.nativeInstallmentRemaining=Math.max(0,Math.round(rec.nativeInstallmentRemaining-native));rec.installmentRemaining=Math.round(convertCurrency(rec.nativeInstallmentRemaining,now.country,st.country,st.year));}}recordJournal(st,`You paid what you could on ${now.name}: ${formatMoney(payHousehold,st.country)}. It does not clear the missed payments, and the bank knows the difference, but the balance is smaller.`,'money');}});
 }
 return{key:q.key,category:'money',title:q.title,text:q.text,debtWarningSnapshot:q,choices};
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
  const addBook = toBook(wantHome);
  if (!(addBook > 0)) return { ok: false, msg: `${formatMoney(wantHome, S.country)} is too small to register in ${biz.name}'s own money. Nothing was moved.` };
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

  /* Weak17-D: standing fades toward ordinary (civicLife), once a
     month. Was: reputation only ever rose, so a name built once
     stayed built for life. */
  tickReputationMonthly(S);

  /* UAE Nafis private-sector Emirati salary top-up (2021+) */
  if (S.country === 'uae' && S.year >= 2021 && S.legal.citizenships.includes('uae') && S.career.employed && S.career.job) {
    const nafisTopUp = nafisTopUpLocal({ hasDegree: S.education.degrees.length > 0,
      childCount: S.relations.childIds.filter(id => S.people[id]?.alive && S.people[id]?.age < 21).length, year: S.year });
    summary.income += nafisTopUp;
    if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'UAE Nafis salary top-up', amount: nafisTopUp });
    d += nafisTopUp;
  }

  /* Household staff wages */
  if (S.housing.staff.length > 0) {
    const staffBill = S.housing.staff.reduce((sum, st) => sum + (st.monthlyCostLocal || 0), 0);
    addHousingPart(summary, 'Household staff wages', staffBill);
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
    /* Weak16-C: panels save a share of the bill this household
       actually pays — never more than that bill, and nothing in a
       month with no utility bill of its own (parents, homeless). */
    const actualUtilities = livingBasketParts(S, S.money.lifestyleMode || 'comfortable').utilities;
    const solarSave = Math.min(
      eraLocalCost(getCountry(S.country).monthlyBasket2026.utilities * 0.4, S.country, S.year),
      Math.round(actualUtilities * 0.4));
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
      /* Shares missed before payout day come out of the pot: the circle
         does not pay in full for shares never paid in. */
      const arrearsDue = Math.min(gm.potTotal, Math.max(0, Math.round(Number(gm.arrears) || 0)));
      const payout = gm.potTotal - arrearsDue;
      if (arrearsDue > 0) gm.arrears -= arrearsDue;
      summary.income += payout;
      if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: `Gam'iya payout, ${gm.name}`, amount: payout });
      d += payout;
      S.money.lastGamiyaPayout={amount:payout,country:S.country,at:S.year*12+S.month,name:gm.name,narrated:false};
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 8);
      recordJournal(S, arrearsDue > 0
        ? `Payout day! Collected ${formatMoney(payout, S.country)} from the ${gm.name}: the ${formatMoney(gm.potTotal, S.country)} pot less the ${formatMoney(arrearsDue, S.country)} of shares you had missed.`
        : `Payout day! Collected your full ${formatMoney(gm.potTotal, S.country)} lump sum from the ${gm.name}.`, 'milestone');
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
      /* Weak17-D: the journal always said this hurt your reputation;
         now it does (modelled -4). */
      adjustReputation(S, -4);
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

  /* Creator channel income, home-clinic fees, syndicate pension.
     Weak15-C: sponsorship is not a pension. Was: monthlyIncomeLocal
     paid forever after the last post, so building an audience once
     farmed passive income for life and a bank counted it. Now a
     channel silent for more than two months loses followers and its
     income steps down toward the living-audience target each month
     (once per month index, so a repeated settlement cannot decay it
     twice), with the reason journalled. Posting again stops the decay;
     the post itself applies the catch-up churn for the quiet stretch. */
  if (S.creatorChannel && (S.creatorChannel.monthlyIncomeLocal > 0 || S.creatorChannel.followers > 0)) {
    const silent = creatorSilentMonths(S);
    const nowIdx = S.year * 12 + S.month;
    if (silent != null && silent > 2 && S.creatorChannel.lastDecayMonthIndex !== nowIdx) {
      S.creatorChannel.lastDecayMonthIndex = nowIdx;
      const lost = Math.min(S.creatorChannel.followers || 0, Math.round((S.creatorChannel.followers || 0) * 0.05));
      if (lost > 0) S.creatorChannel.followers -= lost;
      const target = creatorIncomeTargetLocal(S);
      const before = Math.max(0, Number(S.creatorChannel.monthlyIncomeLocal) || 0);
      S.creatorChannel.monthlyIncomeLocal = before > target
        ? Math.max(target, Math.round(before * 0.8)) : before;
      if (lost > 0 || S.creatorChannel.monthlyIncomeLocal < before) {
        recordJournal(S, `Your ${S.creatorChannel.niche || 'creator channel'} has had no post for ${silent} months: ${lost.toLocaleString()} followers drifted away and sponsorship eased to ${formatMoney(S.creatorChannel.monthlyIncomeLocal, S.country)}/month. Sponsors pay for a living audience, not a silent one.`, 'career');
      }
    }
  }
  /* Weak17-D: a scandal pauses endorsement money at the settlement
     too, not only at the next post — the month after a conviction
     does not pay in full. Journalled once per pause. */
  if (S.creatorChannel && sponsorsPaused(S) && S.creatorChannel.monthlyIncomeLocal > 0) {
    S.creatorChannel.monthlyIncomeLocal = 0;
    if (!S.creatorChannel.sponsorsPaused) {
      S.creatorChannel.sponsorsPaused = true;
      recordJournal(S, `Sponsors paused your ${S.creatorChannel.niche || 'creator channel'} while your reputation is below 35. The audience is still there; the endorsement money waits for your name to recover.`, 'career');
    }
  }
  if (S.creatorChannel && !sponsorsPaused(S)) S.creatorChannel.sponsorsPaused = false;
  /* Weak22-D: sponsorship is a contract, and money that cannot
     land does not land. The owner (civicLife) ticks the contract:
     the first paid month signs it, a scandal / cell / missing
     licence or tax registration / no work rights / a silent
     channel pauses it, three paused months breach it with a
     clawback charged here as one named line, and a clean term
     renews. A channel already earning keeps the paper it is
     deemed to hold (ensureCreatorPaper). */
  if (S.creatorChannel && (S.creatorChannel.monthlyIncomeLocal > 0 || S.creatorChannel.sponsorContract)) {
    ensureCreatorPaper(S);
    const tick = tickSponsorContract(S, { silentMonths: creatorSilentMonths(S) });
    const niche = S.creatorChannel.niche || 'creator channel';
    if (tick.formed)
      recordJournal(S, `A sponsor signed your ${niche} for six months at ${formatMoney(tick.formed.rateLocal, S.country)}/month (modelled). Paused months count against the contract; three end it with a clawback.`, 'career');
    if (tick.renewed)
      recordJournal(S, `Your sponsor renewed the ${niche} contract for six months at ${formatMoney(tick.renewed.rateLocal, S.country)}/month (modelled).`, 'career');
    if (tick.ended?.breach) {
      recordJournal(S, `Your sponsor ended the ${niche} contract after three paused months and clawed back ${formatMoney(tick.breachClawbackLocal, S.country)} (modelled). ${tick.pausedReason}`, 'career');
      if (tick.breachClawbackLocal > 0) {
        summary.income -= tick.breachClawbackLocal;
        if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'Sponsor contract breach clawback', amount: -tick.breachClawbackLocal });
        d -= tick.breachClawbackLocal;
      }
    } else if (tick.ended?.moved) {
      recordJournal(S, `Your sponsor contract for the ${niche} ended with the move: the sponsor had bought the audience in the country you left (modelled).`, 'career');
    } else if (tick.ended) {
      recordJournal(S, `Your sponsor contract for the ${niche} ran out while payments were paused and was not renewed (modelled).`, 'career');
    }
    if (tick.payable && S.creatorChannel.monthlyIncomeLocal > 0) {
      /* Weak28-A residual: sponsorship landed gross, untaxed, beside a
         taxed wage. It is self-employed income: the same profit-tax
         path a sole trader's profit uses takes its share here, named
         as its own line so the payslip adds up. */
      const creatorTax = Math.round(computeMonthlyNetPay(S.creatorChannel.monthlyIncomeLocal, S.country, S.year, true, null, { profitTax: true }).incomeTax);
      summary.income += S.creatorChannel.monthlyIncomeLocal - creatorTax;
      if (Array.isArray(summary.incomeParts)) {
        summary.incomeParts.push({ label: 'Creator channel income', amount: S.creatorChannel.monthlyIncomeLocal });
        if (creatorTax > 0) summary.incomeParts.push({ label: 'Tax on creator channel income', amount: -creatorTax });
      }
      if (creatorTax > 0) summary.tax += creatorTax;
      summary.creatorGrossThisMonth = (summary.creatorGrossThisMonth || 0) + S.creatorChannel.monthlyIncomeLocal; /* Weak29-A: the yearly return reads it */
      summary.creatorTaxThisMonth = (summary.creatorTaxThisMonth || 0) + creatorTax;
      d += S.creatorChannel.monthlyIncomeLocal - creatorTax;
      S.creatorChannel.sponsorWithholdJournalled = null;
    } else if (tick.pausedReason && S.creatorChannel.monthlyIncomeLocal > 0
        && !sponsorsPaused(S)
        && S.creatorChannel.sponsorWithholdJournalled !== tick.pausedReason) {
      /* The scandal pause already journals its own sentence above. */
      S.creatorChannel.sponsorWithholdJournalled = tick.pausedReason;
      recordJournal(S, `${tick.pausedReason} Your ${niche} sponsorship of ${formatMoney(S.creatorChannel.monthlyIncomeLocal, S.country)}/month did not land this month.`, 'career');
    }
  }
  /* Weak17-D/25-C: office pay, in the money of the country that
     elected it, until the term ends or the seat is vacated by
     moving abroad; then any former-office pension (civicLife). */
  {
    const due = officeAllowanceDue(S);
    if (due.ended) {
      const spec = officeLevelOf(officeLevelIdOf(due.office));
      const pensionLine = due.pensionLocal > 0
        ? ` A former-office pension of ${formatMoney(due.pensionLocal, due.office.country)} a month follows while you live there (modelled).` : '';
      if (due.reason === 'moved')
        recordJournal(S, `You left ${countryNameInSentence(due.office.country)}, so ${spec.seat} there is vacated and its pay stops (modelled).${pensionLine}`, 'life');
      else if (spec.id === 'council')
        recordJournal(S, `Your term on the local council in ${due.office.city || S.city} ended. The allowance stops with it.`, 'life');
      else
        recordJournal(S, `Your term in ${spec.seat} ended. The pay stops with it.${pensionLine}`, 'life');
    }
    if (due.amount > 0) {
      const spec = officeLevelOf(officeLevelIdOf(S.civic?.office));
      summary.income += due.amount;
      if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: spec.id === 'council' ? 'Local council allowance' : `${spec.label.charAt(0).toUpperCase()}${spec.label.slice(1)} pay`, amount: due.amount });
      d += due.amount;
    }
    const pension = officePensionDue(S);
    if (pension > 0) {
      summary.income += pension;
      if (Array.isArray(summary.incomeParts)) summary.incomeParts.push({ label: 'Former-office pension', amount: pension });
      d += pension;
    }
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

  /* Monthly insurance premiums & pet care.
     Full review A: an unpaid premium is not free cover. Each policy is
     billed on its own; the first month it cannot be paid is a grace
     month with a named warning and cover still on, the second month in
     a row the policy lapses and every reader (health bills, the sale
     gate, compulsory-cover fines) sees no cover. Paying resets the
     count. Choosing cover again is the player's act on the same
     buttons; the next settlement then bills it like any policy. */
  const cBasket = getCountry(S.country).monthlyBasket2026;
  S.insurance = S.insurance || {};
  S.insurance.lapse = S.insurance.lapse || {};
  const premiumStep = (key, label, amount, lapse, onPaid) => {
    if (!(amount > 0)) return 0;
    const st = S.insurance.lapse[key] = S.insurance.lapse[key] || { missed: 0 };
    if (avail() >= amount) { st.missed = 0; if (onPaid) onPaid(); return amount; }
    st.missed = (Number(st.missed) || 0) + 1;
    if (st.missed >= 2) {
      st.missed = 0;
      lapse();
      recordJournal(S, `Your ${label} lapsed: the premium of ${formatMoney(amount, S.country)} went unpaid for two months in a row, so the cover has stopped. Choose cover again when you can pay the premium.`, 'money');
    } else {
      recordJournal(S, `Your ${label} premium of ${formatMoney(amount, S.country)} could not be paid this month. Cover stays on for one grace month; if next month's premium also goes unpaid, the policy lapses.`, 'money');
    }
    return 0;
  };
  if (S.insurance?.health) {
    const amt = Math.round(healthInsurancePremiumLocal(S));
    const paid = premiumStep('health', 'health insurance', amt, () => {
      S.insurance.health = false;
      if (S.medical) S.medical.healthInsurance = !!S.insurance.employerHealth;
    }, () => { S.insurance.healthPaidThroughIdx = S.year * 12 + S.month; });
    summary.living += paid; d -= paid;
  }
  /* Weak20-A: life cover bills like every other policy — the locked
     premium the quote printed, one grace month, then it lapses and
     no payout stands. Past 80 the cover has ended and stops billing. */
  const lifePol = lifePolicy(S);
  if (lifePol && S.player.age <= 80) {
    const paid = premiumStep('life', 'life insurance', lifePol.monthlyPremium, () => {
      S.insurance.life = null;
    }, () => { lifePol.paidThroughIdx = S.year * 12 + S.month;
      lifePol.premiumsPaid = (Number(lifePol.premiumsPaid) || 0) + lifePol.monthlyPremium; });
    summary.living += paid; d -= paid;
  } else if (lifePol && S.player.age > 80 && !lifePol.endedNoted) {
    lifePol.endedNoted = true;
    recordJournal(S, 'Your life cover (modelled) has ended at 80, as the policy said. No premium is charged from here and no payout stands.', 'money');
  }
  /* Weak31-A: family takaful bills like life cover — the locked
     contribution the quote printed, one grace month, then lapse.
     It cannot stand beside life cover, so this never double-bills. */
  const takFam = takafulFamilyPolicy(S);
  if (takFam && S.player.age <= 80) {
    const paid = premiumStep('takafulFamily', 'family takaful', takFam.monthlyContribution, () => {
      S.insurance.takafulFamily = null;
    }, () => { takFam.paidThroughIdx = S.year * 12 + S.month;
      takFam.contributionsPaid = (Number(takFam.contributionsPaid) || 0) + takFam.monthlyContribution;
      if (takFam.contributionsYear !== S.year) { takFam.contributionsYear = S.year; takFam.contributionsThisYear = 0; }
      takFam.contributionsThisYear = (Number(takFam.contributionsThisYear) || 0) + takFam.monthlyContribution; });
    summary.living += paid; d -= paid;
  } else if (takFam && S.player.age > 80 && !takFam.endedNoted) {
    takFam.endedNoted = true;
    recordJournal(S, 'Your family takaful (modelled) has ended at 80, as the cover said. No contribution is charged from here and no payout stands.', 'money');
  }
  /* Weak29-C: critical illness and income protection bill like life
     cover — the locked premium the quote printed, one grace month,
     then lapse. Critical cover stops billing past its end age;
     income protection stops at 65. Pet cover bills per animal. */
  const critPol = criticalPolicy(S);
  if (critPol && S.player.age <= critPol.endsAge) {
    const paid = premiumStep('critical', 'critical illness insurance', critPol.monthlyPremium, () => {
      S.insurance.critical = null;
    }, () => { critPol.paidThroughIdx = S.year * 12 + S.month;
      critPol.premiumsPaid = (Number(critPol.premiumsPaid) || 0) + critPol.monthlyPremium; });
    summary.living += paid; d -= paid;
  } else if (critPol && S.player.age > critPol.endsAge && !critPol.endedNoted) {
    critPol.endedNoted = true;
    recordJournal(S, `Your critical illness cover (modelled) has ended at ${critPol.endsAge}, as the policy said. No premium is charged from here and no payout stands.`, 'money');
  }
  const incPol = incomePolicy(S);
  if (incPol && S.player.age < 65) {
    const paid = premiumStep('income', 'income protection', incPol.monthlyPremium, () => {
      S.insurance.income = null;
    }, () => { incPol.paidThroughIdx = S.year * 12 + S.month;
      incPol.premiumsPaid = (Number(incPol.premiumsPaid) || 0) + incPol.monthlyPremium; });
    summary.living += paid; d -= paid;
  } else if (incPol && S.player.age >= 65 && !incPol.endedNoted) {
    incPol.endedNoted = true;
    recordJournal(S, 'Your income protection (modelled) has ended at 65, as the policy said. No premium is charged from here and no payout stands.', 'money');
  }
  for (const pt of S.pets || []) {
    const petPol = petPolicy(pt);
    if (!petPol) continue;
    const paid = premiumStep(`pet_${pt.id}`, `pet insurance for ${pt.name}`, petPol.monthlyPremium, () => {
      pt.insurance = null;
    }, () => { petPol.paidThroughIdx = S.year * 12 + S.month;
      petPol.premiumsPaid = (Number(petPol.premiumsPaid) || 0) + petPol.monthlyPremium; });
    summary.living += paid; d -= paid;
  }
  /* Batch13: once the player owns a home, home cover is per home
     (prop.insurance, charged in the settlement below) and this old
     flat line stops, so the same cover is never paid for twice. It
     remains only for a player who owns no home (contents cover). */
  if (S.insurance?.home && !(S.housing.properties || []).length) {
    const amt = Math.round(eraLocalCost(cBasket.utilities * 0.28, S.country, S.year));
    const paid = premiumStep('home', 'home contents insurance', amt, () => { S.insurance.home = false; },
      () => { S.insurance.homePaidThroughIdx = S.year * 12 + S.month; });
    summary.living += paid; d -= paid;
  }
  /* Weak16-C: a utility payment plan is collected like any bill;
     two missed months disconnect (utilityBills.js owns the record). */
  {
    const paid = tickUtilityArrearsMonthly(S, amt => avail() >= amt);
    if (paid > 0) { summary.living += paid; d -= paid; }
  }
  /* Weak37-A household admin: storage month, stale-record friction,
     prepayment recovery, TV-licence enforcement. No record, no-op. */
  {
    const paid = tickHouseholdAdminMonthly(S, amt => avail() >= amt);
    if (paid > 0) { summary.living += paid; d -= paid; }
  }
  /* v325 — car insurance bills per car from the cover tier and the
     car's real value. Own bucket + own recap line. */
  /* Weak31-A: motor takaful rides the comprehensive tier (law and
     claim share unchanged) and bills its contribution instead of the
     premium — one charge, never both. */
  const motorTakaful = S.insurance?.takafulMotor && getAutoInsuranceTier(S) === 'compreh'
    ? S.insurance.takafulMotor : null;
  const autoInsMonth = motorTakaful
    ? takafulContributionFor(monthlyAutoInsurancePremium(S))
    : monthlyAutoInsurancePremium(S);
  if (autoInsMonth > 0) {
    const paid = premiumStep('auto', motorTakaful ? 'motor takaful' : 'car insurance', autoInsMonth, () => {
      /* The insurer cancels for non-payment; this is not the player
         cancelling compulsory cover, so it bypasses that guard and the
         compulsory-cover rules then read the true state: no cover. */
      S.insurance.autoTier = 'none';
      S.insurance.auto = false;
      S.insurance.takafulMotor = null;
    }, () => { S.insurance.autoPaidThroughIdx = S.year * 12 + S.month;
      if (motorTakaful) {
        if (motorTakaful.contributionsYear !== S.year) { motorTakaful.contributionsYear = S.year; motorTakaful.contributionsThisYear = 0; }
        motorTakaful.contributionsThisYear = (Number(motorTakaful.contributionsThisYear) || 0) + autoInsMonth;
        motorTakaful.monthlyContribution = autoInsMonth;
      } });
    summary.autoIns += paid; d -= paid;
  }
  /* v325 — driving uninsured where third-party cover is compulsory carries
     a monthly checkpoint risk. GAME DESIGN, disclosed: 4% per month, fine
     era-scaled from the law row's 2026 USD anchor; a household chauffeur
     does not exempt the player here (the car is still uninsured — game
     call, keeps the rule readable). */
  const insLaw = carInsuranceLaw(S.country, S.year);
  /* v389a design call: at most one uninsured-driving checkpoint fine per calendar year (was a 4% monthly roll, 25+ per life). */
  /* gaps3-b: the road checks the licence country too. Driving your own
     car here on a foreign, expired or missing licence risks a checkpoint
     fine, at most once a year, the same pace as the uninsured fine. A
     chauffeur driving you is not you driving, so that exempts. The
     licence record itself is never wiped: convert or renew and it ends. */
  /* Expiry is named the year it lands, not discovered at a checkpoint:
     once per expiry year, with what it stops and where to renew. */
  { const lic0 = S.drivingLicence || {};
    if (lic0.valid && lic0.expiresYear === S.year && lic0.expiryNoticeYear !== S.year) {
      lic0.expiryNoticeYear = S.year;
      recordJournal(S, `Your driving licence expires this year, in ${S.year}. From ${S.year + 1} you cannot legally drive your own car until you renew it on the Cars screen, and driving anyway risks a checkpoint fine.`, 'life');
    } }
  /* Weak14-B: a checkpoint can only stop a car driven here. A car
     stored in another country drew licence and uninsured fines at
     home while it sat abroad costing nothing. */
  const drivenHere = (S.cars || []).some(c => c.moveDecision !== 'store' && (c.country || S.country) === S.country);
  if (drivenHere && !licenceValidIn(S)
      && !(S.housing?.staff || []).some(x => x.roleKey === 'driver')
      && S.lastLicenceFineYear !== S.year && chance(S, 0.04)) {
    S.lastLicenceFineYear = S.year;
    const fine = Math.max(1, Math.round(eraUsdCost(150, S.country, S.year)));
    d -= fine;
    summary.autoIns += fine;
    S.autoInsFined = true;
    const lic = S.drivingLicence || {};
    const why = lic.valid && lic.expiresYear > S.year
      ? `your licence is a ${getCountry(licenceCountryOf(S)).name} licence, not valid for driving in ${getCountry(S.country).name}. Convert it on the Cars screen`
      : lic.valid ? `your licence expired in ${lic.expiresYear}. Renew it on the Cars screen`
      : 'you hold no driving licence. Pass the test on the Cars screen';
    recordJournalCapped(S, 'licence_fine', [`Traffic checkpoint: fined ${formatMoney(fine, S.country)} — ${why}.`], 'money', 3);
  }
  /* Weak20-B: registration lapsed two years or more on a car driven
     here risks the same checkpoint, at most one fine a year, twice
     the renewal figure. The roll is a hash of seed, car and month —
     no draw from the life's random stream, so no other outcome
     shifts — at the same modelled 4% a month as the licence fine.
     Egypt's renewal figure is its sourced receipt where it can be
     worked out; where it cannot, the fine falls back to the licence
     fine's modelled anchor rather than a guessed receipt. */
  if (drivenHere && !(S.housing?.staff || []).some(x => x.roleKey === 'driver')) {
    for (const car of (S.cars || [])) {
      if (car.moveDecision === 'store' || (car.country || S.country) !== S.country) continue;
      if (registrationLapsedYears(S, car) < 2) continue;
      /* Weak33b census fix: one lapse notice per lapse episode, keyed
         to the last paid year, not one reminder every year. After it,
         the consequence is the checkpoint fine below and the back
         years accruing in the renewal quote, not the same notice
         reprinted. Renewing moves paidYear, so a later lapse is a
         new episode and earns its own single notice. */
      const lapseKey = Math.max(Number(car.registration?.paidYear) || 0, Number(car.boughtYear) || 0);
      if (car.registration?.lapseNoticeForPaidYear !== lapseKey) {
        car.registration = car.registration || { totalPaid: 0, renewals: 0 };
        car.registration.lapseNoticeForPaidYear = lapseKey;
        const q = registrationRenewalQuote(S, car);
        recordJournal(S, `The registration on your ${car.name} lapsed after ${Math.max(Number(car.registration.paidYear) || 0, Number(car.boughtYear) || 0)}. Renew it on the Cars screen${q ? ` for ${formatMoney(q.totalDue, S.country)}${q.backYears ? `, this year and the ${q.backYears} missed year${q.backYears === 1 ? '' : 's'} at ${formatMoney(q.fee, S.country)} a year` : ''} (modelled figure)` : ''}; driving on it risks a checkpoint fine of twice the yearly renewal.`, 'money');
      }
      if (S.lastRegistrationFineYear === S.year) continue;
      const key = `${S.seed}|regfine|${car.id}|${S.year}|${S.month}`;
      let h = 2166136261;
      for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
      if ((h % 1000) / 1000 >= 0.04) continue;
      S.lastRegistrationFineYear = S.year;
      const q = registrationRenewalQuote(S, car);
      let renewalFee = q?.fee;
      if (!renewalFee && S.country === 'egy') {
        const ccRow = engineCcForCar(car);
        if (ccRow) {
          const shown = renewalLinesInEra(registrationRenewalFor({ engineCc: ccRow.cc, priceLocal: Math.max(0, Number(car.ledger?.price) || 0), modelYear: car.boughtYear || S.year, year: S.year }), priceFactor(S.country, S.year));
          renewalFee = shown.total;
        }
      }
      const fine = Math.max(1, Math.round(2 * (renewalFee || eraUsdCost(150, S.country, S.year))));
      d -= fine;
      summary.autoIns += fine;
      recordJournalCapped(S, 'registration_fine', [`Traffic checkpoint: fined ${formatMoney(fine, S.country)} — the registration on your ${car.name} has lapsed. Renew it on the Cars screen.`], 'money', 3);
      break;
    }
  }
  if (insLaw.mandatory && drivenHere && getAutoInsuranceTier(S) === 'none' && S.lastUninsuredFineYear !== S.year && chance(S, 0.04)) {
    S.lastUninsuredFineYear = S.year;
    const fine = Math.max(1, Math.round(eraUsdCost(insLaw.fineUsd2026, S.country, S.year)));
    d -= fine;
    summary.autoIns += fine;
    S.autoInsFined = true;
    recordJournalCapped(S, 'uninsured_fine', [`Traffic checkpoint: fined ${formatMoney(fine, S.country)} for driving uninsured. ${carInsuranceLawSentence(S.country)}`, `Stopped at a checkpoint again, uninsured. Fined ${formatMoney(fine, S.country)}.`, `Another uninsured-driving fine: ${formatMoney(fine, S.country)}. The car is still not covered.`], 'money', 3);
  }
  if (S.pets && S.pets.length > 0) {
    /* Weak14-B: the pet bill is charged like the living basket and car
       upkeep, every month. It used to be skipped silently whenever
       the month's available money fell short, so a horse was free
       exactly when the household could least afford one, and the
       quoted running cost was not the charged one. */
    const petCost = S.pets.reduce((sum, pt) => sum + petUpkeepLocal(S, pt), 0);
    summary.living += petCost;
    d -= petCost;
    /* Weak23-C: the upkeep stands (food and boarding are paid either
       way), but an animal at the empty home or outside the prison
       wall does not lift the resident or the prisoner in June. */
    if (S.month === 6 && !isInJail(S) && !careHomeSoloHousehold(S)) {
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + Math.min(6, S.pets.length * 2));
      S.player.vitals.stress = clamp(S.player.vitals.stress - 3);
    }
  }

  /* BNPL splits — same missed-payment chain as every other debt (D14) */
  const activeBnpl = [];
  for (const plan of S.bnplPlans) {
    if (breathingActive(S)) { activeBnpl.push(plan); continue; } /* Weak37-B: pause freezes splits, fees and misses */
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
      else if (!plan.everMissed) { adjustCreditScore(S, 4); if (bnplReportingQuote(S).reporting) recordCreditEntry(S, { kind: 'settled', label: `${plan.label} paid clean`, amountLocal: 0, country: planCountry, scoreDelta: 4, refId: plan.id }); recordJournal(S, `${plan.label} is paid off, every split on time. Your credit score rose 4 points (modelled).`, 'money'); }
    } else {
      plan.missedMonths += 1;
      plan.everMissed = true;
      const fee = bnplLateFeeLocal(S, plan); /* Weak29-D: quote and charge share this */
      plan.balanceRemaining = Math.round(plan.balanceRemaining + fee);
      recordLedgerEntry(S, householdAmount(S, fee, planCountry), `Late fee on ${plan.label} (miss ${plan.missedMonths})`, 'debt', 'bnpl', householdAmount(S, plan.balanceRemaining, planCountry));
      adjustCreditScore(S, -12);
      if (bnplReportingQuote(S).reporting) recordCreditEntry(S, { kind: 'missed', label: `${plan.label} split missed`, amountLocal: plan.balanceRemaining, country: planCountry, scoreDelta: -12, refId: plan.id }); /* Weak37-B */
      if (plan.missedMonths === 2) {
        debtMissedWarning(S, `missed_bnpl_${plan.id}`, `Second Missed BNPL Split, ${plan.label}`,
          `You have missed two ${plan.label} splits. One more and the plan is cancelled and the balance sent to collections as a loan.`);
      } else if (plan.missedMonths >= 3) {
        /* Weak11-A: the warning and this journal promise collections, and
           collections means frozen. The record used to carry 24% interest
           and no inCollections flag, so the "collections loan" kept
           growing like a fresh loan. One debt, frozen, paid over 12. */
        const bnplMonthly = Math.max(1, Math.ceil(plan.balanceRemaining / 12));
        S.money.loans.push({ id: nextId(S, 'loan'), label: `Cancelled BNPL balance: ${plan.label}`, balance: plan.balanceRemaining, monthlyPayment: bnplMonthly, annualRate: 0, remainingMonths: Math.max(1, Math.ceil(plan.balanceRemaining / bnplMonthly)), country: planCountry, missedMonths: 0, inCollections: true, purpose: 'bnpl_collections' });
        recordJournal(S, `${plan.label} was cancelled after 3 missed splits. The remaining ${formatMoney(plan.balanceRemaining, planCountry)} became a collections loan.`, 'money');
        continue;
      }
      activeBnpl.push(plan);
    }
  }
  S.bnplPlans = activeBnpl;

  /* Weak29-D: rent-to-own payments ride the same missed chain;
     miss two and the shop takes the item back, payments kept. */
  {
    const keepRto = [];
    for (const plan of (S.money.rentToOwnPlans || [])) {
      if (!(plan.balanceRemaining > 0)) continue;
      if (breathingActive(S)) { keepRto.push(plan); continue; } /* Weak37-B */
      const planCountry = stampRecordCountry(S, plan);
      const due = Math.min(plan.balanceRemaining, plan.monthlyPay);
      const dueHousehold = householdAmount(S, due, planCountry);
      if (avail() >= dueHousehold) {
        summary.debt += dueHousehold;
        d -= dueHousehold;
        plan.balanceRemaining = Math.max(0, plan.balanceRemaining - due);
        plan.paidLocal = (Number(plan.paidLocal) || 0) + due;
        plan.monthsLeft = Math.max(0, (Number(plan.monthsLeft) || 1) - 1);
        plan.missedMonths = 0;
        if (plan.balanceRemaining > 0) keepRto.push(plan);
        else {
          const inv = (S.inventory || []).find(i => i.id === plan.itemInvId);
          if (inv) delete inv.rtoPlanId;
          if (!plan.everMissed) adjustCreditScore(S, 4);
          recordJournal(S, `Last rent-to-own payment on ${plan.label}. It is yours now: ${formatMoney(plan.totalLocal, planCountry)} paid in all against a cash price of ${formatMoney(plan.cashPriceLocal, planCountry)} (modelled).`, 'money');
        }
      } else {
        plan.missedMonths = (Number(plan.missedMonths) || 0) + 1;
        plan.everMissed = true;
        const fee = bnplLateFeeLocal(S, plan);
        plan.balanceRemaining = Math.round(plan.balanceRemaining + fee);
        recordLedgerEntry(S, householdAmount(S, fee, planCountry), `Late fee on rent-to-own ${plan.label} (miss ${plan.missedMonths})`, 'debt', 'bnpl', householdAmount(S, plan.balanceRemaining, planCountry));
        adjustCreditScore(S, -12);
        if (plan.missedMonths >= 2) {
          S.inventory = (S.inventory || []).filter(i => i.id !== plan.itemInvId);
          recordJournal(S, `Two rent-to-own payments missed. The shop took ${plan.label} back and kept the ${formatMoney(plan.paidLocal, planCountry)} you had paid. Nothing more is owed on it.`, 'money');
        } else {
          recordJournal(S, `You missed a rent-to-own payment on ${plan.label}. A ${formatMoney(fee, planCountry)} late fee landed and your credit score fell 12 points. Miss one more and the shop takes it back and keeps every payment.`, 'money');
          keepRto.push(plan);
        }
      }
    }
    S.money.rentToOwnPlans = keepRto;
    tickPawnMonth(S);
  }

  /* Credit cards — interest is now a ledger line (was a silent balance
     mutation); a missed minimum runs the same fee/score/warning/limit-cut
     chain as every other debt. */
  for (const cc of S.creditCards) {
    /* Yearly limit review: a clean record and higher pay or age raise
       the limit toward the card's cap. It never cuts here — the missed-
       payment chain below owns cuts. */
    if ((cc.lastLimitReviewYear ?? S.year) < S.year && !(cc.missedMonths > 0) && !cc.limitCutApplied) {
      cc.lastLimitReviewYear = S.year;
      const cardCountry0 = stampRecordCountry(S, cc);
      const grossHome = S.career?.job?.monthlyGross || 0;
      const target = creditCardLimitLocal({ monthlyGross: Math.round(convertCurrency(grossHome, S.country, cardCountry0, S.year)),
        age: S.player.age, score: creditScore(S),
        floor: cc.limitFloor || cc.limit, cap: cc.limitCap || Math.round(cc.limit * 2),
        liquidLocal: Math.round(convertCurrency(Math.max(0, Number(S.money.cash) || 0) + Math.max(0, Number(S.money.savings) || 0), S.country, cardCountry0, S.year)) });
      if (target > cc.limit) {
        const was = cc.limit;
        cc.limit = target;
        recordJournal(S, `${cc.name} raised your credit limit from ${formatMoney(was, cardCountry0)} to ${formatMoney(target, cardCountry0)} at its yearly review, on your income, age and payment record.`, 'money');
      }
    }
    if (cc.balance > 0 && breathingActive(S)) { /* Weak37-B: interest, minimum and misses frozen */ }
    else if (cc.balance > 0) {
      if ((Number(cc.transferBalance) || 0) > cc.balance) cc.transferBalance = cc.balance;
      const cardCountry = stampRecordCountry(S, cc);
      const interest = cardMonthlyInterest(S, cc); /* Weak29-D: promo part at promo rate */
      if (interest > 0) {
        cc.balance += interest;
        recordLedgerEntry(S, householdAmount(S, interest, cardCountry), `Card interest (${cc.name})`, 'debt', 'card', householdAmount(S, cc.balance, cardCountry));
      }
      /* Weak10-A: cardMinimumDue owns the formula; the settlement
         passes the post-interest balance and the interest it added,
         so a minimum quoted before the month settles is this figure. */
      const minDue = cardMinimumDue(S, cc, { country: cardCountry, settledBalance: cc.balance, interest });
      const minHousehold = householdAmount(S, minDue, cardCountry);
      if (cc.missedMonths == null) cc.missedMonths = 0;
      if (avail() >= minHousehold) {
        summary.debt += minHousehold;
        d -= minHousehold;
        applyCardPayment(cc, minDue); /* Weak29-D: dear part paid first */
        cc.missedMonths = 0;
        if (cc.balance === 0) cardPayoffScoreGain(S);
      } else {
        cc.missedMonths += 1;
        const fee = Math.max(feeFloorLocal(S, cardCountry, 25), Math.round(cc.balance * 0.05));
        cc.balance = Math.round(cc.balance + fee);
        recordLedgerEntry(S, householdAmount(S, fee, cardCountry), `Late fee on ${cc.name} (miss ${cc.missedMonths})`, 'debt', 'card', householdAmount(S, cc.balance, cardCountry));
        adjustCreditScore(S, -15);
        recordCreditEntry(S, { kind: 'missed', label: `${cc.name} minimum missed`, amountLocal: cc.balance, country: cardCountry, scoreDelta: -15, refId: cc.id }); /* Weak37-B */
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
  /* Weak31-A: profit-share profit and December takaful surplus, once,
     inside this same settlement. */
  d += tickIslamicFinanceMonth(S, summary);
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
/* Weak9-C: the certificate curve is a curve, not two buckets. Terms
   used to price as cd1Yr for 1-2 years and cd3Yr for 3-10, so in an
   inverted market (Egypt/India/Brazil, where the 1-year anchor sits
   over the 3-year) a 2-year lock collected the 1-year rate for twice
   as long, and a 10-year lock collected the 3-year rate for a decade —
   the long lock was free. The base rate now interpolates between the
   1- and 3-year anchors on log term and continues past 3 years at
   half slope, floored at the savings anchor (a locked certificate
   never pays under the instant-access account). An inverted curve
   stays inverted — that is real in Egypt — it just prices every term
   on the way down instead of handing the short rate to long locks. */
export function cdBaseRateForTerm(rates, termYears = 1) {
  const term = Math.max(1, Math.min(10, Number(termYears) || 1));
  const slope = rates.cd3Yr - rates.cd1Yr;
  const base = term <= 3
    ? rates.cd1Yr + slope * (Math.log(term) / Math.log(3))
    : rates.cd3Yr + slope * 0.5 * (Math.log(term / 3) / Math.log(3));
  return Math.max(rates.savings, base);
}
export function bankEffectiveCdRate(S, termYears = 1) {
  const rates = eraDepositRates(S.country, S.year);
  const base = cdBaseRateForTerm(rates, termYears);
  return Math.max(0.001, base * bankRateFactor(S) + (worldEventEffects(S, S.country).rateShift || 0));
}
/* Weak5-D: the best certificate rate ANY bank in the country pays this
   year, either term. Switching banks is free and instant, so this — not
   the borrower's current bank — is the deposit rate a cash loan must
   price over, or borrow-at-a-low-bank / switch / lock-a-certificate
   prints the spread (Egypt 2025: personal 27.5% against a 27.7%
   certificate; staff and business loans far cheaper still, because
   their weak4 floors read only the borrower's own bank). Every cash
   loan rate floors over this figure plus its own margin: staff +0.5pp,
   business +1pp, personal +1.5pp, so the ordering staff < business <
   personal survives where the floor binds. */
export function bestBankCdRate(S) {
  const rates = eraDepositRates(S.country, S.year);
  const shift = worldEventEffects(S, S.country).rateShift || 0;
  const banks = getBanksFor(S.country, S.year);
  const factors = banks.length ? banks.map(b => bankRateFactorFor(S, b)) : [1];
  let best = 0.001;
  for (const factor of factors) {
    /* Every term the desk sells (Weak9-C curve), not only the anchors:
       a 10-year lock on a rising curve pays over cd3Yr, and a cash
       loan floored under it would print the difference. */
    for (const term of [1, 2, 3, 5, 10]) {
      best = Math.max(best, cdBaseRateForTerm(rates, term) * factor + shift);
    }
  }
  return best;
}
/* THE RATE THIS PLAYER'S SAVINGS EARN, the one the monthly settlement pays: the era's deposit rate, the player's own bank's factor and
   the world shift. The Finance panel prints this; it used to print the policy rate x 0.6, which no settlement ever paid. */
export function playerSavingsRate(S) {
  const rates = eraDepositRates(S.country, S.year);
  /* Weak19 integration: instant-access floor is 0.01%, under the
     certificate floor, so a near-zero-rate country (Japan 2005) keeps
     a ladder: savings 0.03% at a low-factor bank, certificate 0.1%.
     One shared 0.1% floor made both pay the same. */
  return Math.max(0.0001, rates.savings * bankRateFactor(S) + (worldEventEffects(S, S.country).rateShift || 0));
}
export function bankEffectiveSavingsRate(S, bank) {
  const rates = eraDepositRates(S.country, S.year);
  return Math.max(0.0001, rates.savings * bankRateFactorFor(S, bank) + (worldEventEffects(S, S.country).rateShift || 0));
}

/* The cause chain behind this month's savings yield, for the Finance tab's
   "what this rate is made of". */
export function savingsRateCauseRows(S) {
  const rates = eraDepositRates(S.country, S.year);
  const wShift = worldEventEffects(S, S.country).rateShift || 0;
  const factor = bankRateFactor(S);
  const apy = Math.max(0.0001, rates.savings * factor + wShift);
  const rows = [];
  rows.push({ label: 'The era', detail: `${S.year}: the savings rate across the country is ${(rates.savings * 100).toFixed(1)}% a year.` });
  rows.push({ label: S.money.bankName || 'Your bank', detail: factor === 1 ? 'Pays the country average. No better, no worse.' : factor > 1 ? `Pays ${Math.round((factor - 1) * 100)}% more than the country average.` : `Pays ${Math.round((1 - factor) * 100)}% less than the country average.` });
  if (wShift) rows.push({ label: 'World events', detail: `${wShift > 0 ? '+' : ''}${(wShift * 100).toFixed(1)} points from what is happening in the world this year.` });
  rows.push({ label: 'Your rate', detail: `${(apy * 100).toFixed(2)}% a year, paid monthly. On ${formatMoney(S.money.savings, S.country)} saved that is about ${aboutMoney(Math.round(S.money.savings * apy / 12), S.country)} a month.` });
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
   longer, and losing the job or the spouse moves the resting level.
   Weak-area slice B: the resting level is now built from named causes,
   each with its points, so the screen can print the maths instead of one
   unexplained number — and the causes cover the standing states that
   actually hold a life down (long unemployment, debt against income,
   crowding, sustained stress, unmanaged serious illness) and two that
   lift it (close friends, a home of your own), which the old four-term
   sum ignored: a debt-buried, crowded, year-unemployed life rested at
   the same 50 as a comfortable single one. Every term is a standing
   state, not an event; events still move happiness itself, and recovery
   climbs toward this level. Points are game design, disclosed here. */
export function happinessCausesFor(S) {
  const rows = [{ label: 'Base', points: HAPPINESS_RESTING, detail: 'where an ordinary settled life rests' }];
  const add = (label, points, detail) => { if (points) rows.push({ label, points, detail }); };
  const adult = (S.player?.age ?? 0) >= 18;
  if (S.career?.employed) add('Work', 3, 'steady work of your own');
  else if (S.career?.retired) add('Pension', 3, 'retired on a pension');
  else if (adult && !S.education?.university) {
    const months = Number(S.career?.unemployedMonths) || 0;
    if (months >= 12) add('Long unemployment', -4, `${months} months without work`);
    else if (months >= 6) add('Unemployment', -2, `${months} months without work`);
  }
  const spouseId = (S.relations?.spouseIds || [])[0] || S.marriage?.spouseId;
  const spouse = spouseId ? S.people?.[spouseId] : null;
  if (spouse && spouse.alive !== false) {
    const aff = Number(spouse.rel?.affection ?? 50);
    add('Marriage', aff >= 70 ? 5 : aff >= 40 ? 2 : -3,
      aff >= 70 ? `close to ${spouse.firstName || 'your spouse'} (${Math.round(aff)}% affection)`
        : aff >= 40 ? `steady with ${spouse.firstName || 'your spouse'} (${Math.round(aff)}% affection)`
        : `distant from ${spouse.firstName || 'your spouse'} (${Math.round(aff)}% affection)`);
  }
  if ((S.relations?.childIds || []).some(id => S.people?.[id]?.alive)) add('Children', 2, 'living children in your life');
  const closeFriends = (S.relations?.friendIds || [])
    .map(id => S.people?.[id])
    .filter(p => p && p.alive !== false && Number(p.rel?.affection ?? 0) >= 70).length;
  if (closeFriends >= 2) add('Close friends', 2, `${closeFriends} close friends`);
  else if (closeFriends === 1) add('Close friends', 1, 'one close friend');
  if (S.housing?.mode === 'owned') add('Your own home', 2, 'a home of your own');
  const crowding = S.housing?.crowdingTier;
  if (crowding === 'heavy') add('Crowded home', -3, 'too many of you in too few rooms');
  else if (crowding && crowding !== 'none') add('Crowded home', -1, 'the home is crowded');
  /* Debt against income: the same loan is a nuisance on a salary and a
     weight with no income. Collections standing is its own term. */
  const loans = (S.money?.loans || []).filter(l => (Number(l.balance) || 0) > 0);
  const debt = loans.reduce((a, l) => a + (Number(l.balance) || 0), 0);
  const liquid = (Number(S.money?.cash) || 0) + (Number(S.money?.savings) || 0);
  if (debt > 0 && liquid < debt) {
    /* A debt the liquid money already covers is a bill waiting to be paid,
       not a weight on the life; it bites when it cannot be cleared. */
    const monthlyIncome = Number(S.career?.job?.monthlyGross) || Number(S.career?.monthlyPension) || 0;
    if (loans.some(l => l.inCollections)) add('Debt in collections', -4, 'a debt is with collectors');
    else if (monthlyIncome <= 0 || debt > monthlyIncome * 12) add('Heavy debt', -4, 'debts over a year of income');
    else if (debt > monthlyIncome * 3) add('Debt', -2, 'debts over three months of income');
  }
  const stress = Number(S.player?.vitals?.stress ?? 0);
  if (stress >= 85) add('Sustained strain', -4, `stress at ${Math.round(stress)}%`);
  else if (stress >= 70) add('Strain', -2, `stress at ${Math.round(stress)}%`);
  const SERIOUS = ['breast_cancer', 'lung_cancer', 'colon_cancer', 'cervical_cancer', 'prostate_cancer', 'leukemia', 'heart_disease', 'heart_attack', 'stroke_recovery', 'copd', 'ckd', 'dementia', 'depression', 'severe_depression', 'bipolar'];
  const unmanaged = (S.medical?.conditions || []).filter(c => SERIOUS.includes(c.id) && !c.managed && c.treatmentStatus !== 'treated');
  if (unmanaged.length) add('Untreated illness', -Math.min(6, unmanaged.length * 3),
    unmanaged.map(c => String(c.label || c.id).toLowerCase()).join(', ') + ' untreated');
  /* Only severe frailty lowers it much: the hardship health floor is 35,
     and poverty must not be charged twice through the resting level. */
  const health = Number(S.player?.vitals?.health) || 0;
  if (health < 25) add('Poor health', -5, `health at ${Math.round(health)}%`);
  else if (health < 50) add('Health', -2, `health at ${Math.round(health)}%`);
  const raw = rows.reduce((a, r) => a + r.points, 0);
  const resting = Math.max(32, Math.min(66, raw));
  if (resting !== raw) rows.push({ label: 'Limits', points: resting - raw, detail: 'a resting level stays between 32 and 66' });
  return { resting, rows };
}
export function happinessRestingFor(S) {
  return happinessCausesFor(S).resting;
}
/* Two-lives Slice C (2026-12-18): a good life does not sit at 3% happiness
   for years. Event hits bypass the hardship floor, and light crowding or a
   negative cash line beside real savings blocked recovery completely, so a
   married, employed homeowner with a child stayed collapsed. A stable life
   (work or pension, a home, liquid money not under water, health not
   severe, no unmanaged depression or serious condition) has a floor of 35
   and recovers toward its resting level even in a mildly hard month.
   Genuine severe causes keep happiness low: no floor is invented for them. */
export function happinessFloorFor(S) {
  if (!S?.player || S.player.age < 18) return 0;
  const working = !!(S.career?.employed || S.career?.retired);
  const housed = !['homeless', 'street', 'none'].includes(String(S.housing?.mode || ''));
  const liquid = (Number(S.money?.cash) || 0) + (Number(S.money?.savings) || 0);
  const health = Number(S.player.vitals?.health ?? 70);
  const severe = (S.medical?.conditions || []).some(c => !c.managed
    && ['depression', 'severe_depression', 'bipolar'].includes(c.id));
  if (!working || !housed || liquid < 0 || health < 30 || severe) return 0;
  return 35;
}
export function hardshipHappinessHit(S, hit, floor = HARDSHIP_HAPPINESS_FLOOR) {
  const h = Number(S.player.vitals.happiness) || 0;
  if (h > floor) S.player.vitals.happiness = Math.max(floor, clamp(h - hit));
}
export function hardshipStressHit(S, hit) {
  const s = Number(S.player.vitals.stress) || 0;
  if (s < HARDSHIP_STRESS_CEILING) S.player.vitals.stress = Math.min(HARDSHIP_STRESS_CEILING, clamp(s + hit));
}
/* Every housing charge names itself as it lands, so the statement can
   itemise rent, mortgage instalments, staff and the rest instead of one
   unexplained total. The parts sum to summary.housing. */
function addHousingPart(summary, label, amount) {
  const a = Math.round(Number(amount) || 0);
  summary.housing += a;
  if (!Array.isArray(summary.housingParts)) summary.housingParts = [];
  if (a !== 0) summary.housingParts.push({ label, amount: a });
  return a;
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
  const summary = { income: 0, tax: 0, housing: 0, housingParts: [], living: 0, debt: 0, support: 0, net: 0, incomeParts: [], payrollDeductions: 0, businessTax: 0, service: 0, autoIns: 0, carFuel: 0, bizLiving: 0, propTax: 0, propIns: 0, sinkTotal: 0, moneySinks: [] };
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
  /* Slice C: salary is withheld only against a real employer record.
     Business freezing below is a different fact, never this label. The
     record clears when the job ends, status becomes legal, or the player
     is home as a citizen — no employer, nothing withheld. */
  const employerRec = S.career.employed && S.career.job ? S.career.job : null;
  if (!legallyEmployed && employerRec) {
    const prev = S.money.salaryWithheld;
    if (!prev || prev.employer !== employerRec.employer) {
      recordJournal(S, `With no valid work authorisation in ${cObj.name}, ${employerRec.employer} cannot legally pay you this month. Salary is kept back until your status is regularised.`, 'visa');
    }
    S.money.salaryWithheld = {
      employer: employerRec.employer,
      country: S.country,
      sinceYear: prev?.employer === employerRec.employer ? prev.sinceYear : S.year,
      sinceMonth: prev?.employer === employerRec.employer ? prev.sinceMonth : S.month,
      monthlyGross: employerRec.monthlyGross || 0,
      currency: cObj.currency
    };
    S.money._salaryWithheldNoted = true;
  } else {
    delete S.money.salaryWithheld;
    S.money._salaryWithheldNoted = false;
  }
  /* v2.47 — the same rule, said plainly for companies: while undocumented
     the businesses below settle NOTHING (no revenue, no costs) — say so
     once per lapse instead of freezing them silently. */
  const liveBizCount = (S.career.businesses || []).filter(b => b && !b.dead).length;
  if (!legallyEmployed && liveBizCount > 0 && !S.money._bizFrozenNoted) {
    S.money._bizFrozenNoted = true;
    recordJournal(S, `Your ${liveBizCount === 1 ? 'company is' : `${liveBizCount} companies are`} frozen: with no valid status in ${cObj.name} they cannot legally trade, so there are no sales and no running costs until your papers are fixed.`, 'visa');
  }
  if (legallyEmployed) S.money._bizFrozenNoted = false;
  /* Weak26-A: family-leave pay replaces salary in the settled month,
     never beside it. The leave segment pays below at its locked quote. */
  if (legallyEmployed && S.career.employed && S.career.job && !onFamilyLeave(S) && !onSabbatical(S)) { /* Weak30-C: sabbatical pay replaces salary, never beside it */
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
    /* Weak26-B: a suspended professional does non-practising work at
       half base pay and no overtime; struck off, no practising pay.
       Grace still practises at full pay. Modelled, journalled by the
       standing tick when the status changes. */
    const practice=practiceStatus(S);
    const overtimeGross = !duty.grounded&&practice.canPractise&&job.workMode === 'overtime' ? computeOvertimePay(job, S.country) : 0;
    /* v2.15 W4 — a world event moves pay while it lasts: a crisis cuts it,
       an oil boom lifts it. The payslip still runs on the adjusted gross,
       so tax and social insurance follow the real pay. */
    const salaryMult = payMultiplierFor(S, job); /* v3.4: sector exposure scales the event cut */
    const firstFraction=(job.firstPayFraction&&job.startedAtAbs!=null&&S.year*12+S.month-job.startedAtAbs<=1)?job.firstPayFraction:1;
    const gross = Math.round((job.monthlyGross*duty.payFraction*practice.payFraction*firstFraction + overtimeGross) * salaryMult);
    if(firstFraction<1){job.firstPayFraction=null;recordJournalCapped(S,'first_pay_part_month',[`First pay from ${job.employer} is a part month (estimated mid-month start); full monthly pay starts next month.`],'money',3);}
    const isCit = isPensionCitizen(S); /* same citizen rule as the payslip and pension card */
    /* Weak34-B: cycle-to-work sacrifice leaves gross before tax,
       the company-car cash alternative joins it, benefit in kind
       is taxed through the same payslip and deducted from
       take-home, and the season-ticket loan is repaid after tax.
       One plan, quoted on the Cars screen and charged here. */
    const vcPlan = vcPayPlan(S, gross, { isCitizen: isCit, household: egyptHouseholdFor(S) });
    const pay = computeMonthlyNetPay(vcPlan.grossForTax, S.country, S.year, isCit, egyptHouseholdFor(S));
    summary.wageGrossThisMonth = (summary.wageGrossThisMonth || 0) + vcPlan.grossForTax + vcPlan.bikTaxableMonthly; /* Weak29-A stacking base; Weak34-B: sacrificed pay is not taxed again, cash alternative and benefit in kind are already-taxed income in the stack */

    /* Check Exploitative Gulf Sponsor delayed wage risk */
    let paidThisMonth = true;
    if (S.legal.residency.kind === 'gulf_iqama' && S.legal.residency.sponsorArchetype) {
      const arch = GULF_SPONSOR_ARCHETYPES[S.legal.residency.sponsorArchetype];
      if (arch && rand(S) > arch.paysOnTimeChance) {
        paidThisMonth = false;
        S.player.vitals.stress = clamp(S.player.vitals.stress + 7);
        recordJournalCapped(S, 'payroll_delay_again', [`${job.employer} delayed monthly wage bill again: HR promised "next week."`, `Wage bill at ${job.employer} was late again. HR gave no new date.`, `Another late pay run at ${job.employer}. You waited.`], 'money', 3);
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
      netDelta += addIncome(pay.net, `Pay from ${job.employer}, where you work as ${job.title}${duty.grounded?', on ground duty at half base pay':practice.status==='suspended'?', on non-practising duties at half base pay while your licence is suspended':practice.status==='struck_off'?', no practising pay while you are struck off':''}${salaryNote}`);
      summary.tax += (pay.incomeTax + pay.socialSecurity);
      summary.payrollDeductions += (pay.incomeTax + pay.socialSecurity);
      /* Weak34-B: the plan settles only in a month pay actually
         landed, each deduction named on its own line. */
      applyVcPayPlan(S, vcPlan);
      for (const [amount, label] of [[vcPlan.bikTax, 'Benefit-in-kind tax on the company car (modelled rate)'],
        [vcPlan.seasonDeduction, 'Season-ticket loan repayment, interest-free (modelled)'],
        [vcPlan.ownershipFee, 'Cycle-to-work ownership fee (modelled)']]) {
        if (amount > 0) { netDelta -= amount; summary.income -= amount;
          summary.incomeParts.push({ label, amount: -amount }); }
      }
      if (vcPlan.bikTax > 0) { summary.tax += vcPlan.bikTax; summary.payrollDeductions += vcPlan.bikTax; }
      if (vcPlan.seasonDeduction > 0) summary.payrollDeductions += vcPlan.seasonDeduction;
      /* v2.15 W2 — pension: this month's contribution is taken from the
         payslip of the pay that actually landed (gross after any
         world-event pay move), so the pot never records money that was
         not paid. Accrued into the pot at the end of the settlement. */
      pensionAccrual = pensionSlipFor(gross, S.country, S.year, pensionCitizenFor(S), egyptHouseholdFor(S));
    }
  }

  if(S.money.pendingGigPay&&S.year*12+S.month>=S.money.pendingGigPay.dueAbs){const g=S.money.pendingGigPay;S.money.pendingGigPay=null;netDelta+=addIncome(g.amount,`Gig pay, ${g.label} (${g.payer})`);summary.gigGrossThisMonth=(summary.gigGrossThisMonth||0)+Math.round(g.amount);recordJournal(S,`Gig pay landed: ${formatMoney(g.amount,S.country)} for ${g.label}.`,'career');}
  /* 2. MILITARY CONSCRIPTION STIPEND (Weak16-C: the home board's own
     modelled stipend, era-scaled there and converted if an old save
     has him serving away from home; never a flat 2,500 of whatever
     currency he happens to stand in). */
  if (S.legal.military.status === 'active_duty') {
    const home = S.homeCountry || S.country;
    const anchor = conscriptionRuleFor(home, S.year)?.monthlyStipend2026
      || getCountry(home).conscription?.monthlyStipend2026 || 0;
    const stipHome = eraSalary(anchor, home, S.year);
    const stip = home === S.country ? stipHome
      : Math.round(convertCurrency(stipHome, home, S.country, S.year));
    if (stip > 0) netDelta += addIncome(stip, 'Army service pay (modelled)');
  }

  /* v2.11 W1 — per-business P&L lines collected here so the apply stage
     below can post them as THREE separate ledger lines per business
     (revenue in, costs out, tax out) instead of burying costs in the
     one monthly living lump. */
  let bizSettleCosts = 0;
  let bizSettlePLs = [];
  /* Businesses whose month settled through the household (not a
     startup's or construction company's own books), with what the
     owner kept, in household money: only these can fund the money
     sinks' equipment reserve, and only up to that kept amount. */
  const bizReserveCapById = {};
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
      } else if (biz.tech) {
        /* A startup's month is the company's month: revenue and costs
           settle through its reserve (computeTechMonth already drew the
           funded part of a loss from it). Profit, after clearing unpaid
           bills and investors'/co-owners' shares, stays in the reserve.
           The part of a loss the reserve cannot cover is unpaid company
           bills (arrears) — never an automatic drain on personal cash;
           funding it is the player's choice on the startup screen. */
        biz.monthsLosing = pl.net >= 0 ? 0 : (biz.monthsLosing || 0) + 1;
        pl.householdPaid = 0; pl.ownerCash = 0;
        if (pl.net >= 0) {
          let left = Math.round(pl.net);
          const arrearsPaid = Math.min(Math.max(0, Math.round(Number(biz.tech.arrears) || 0)), left);
          if (arrearsPaid > 0) { biz.tech.arrears -= arrearsPaid; left -= arrearsPaid; pl.arrearsPaid = arrearsPaid; }
          const investorPct = biz.tech.investorShare ?? null;
          pl.investorDistribution = investorPct == null ? Math.round(pl.investorDistribution || 0) : Math.round(left * investorPct / 100);
          let distributable = Math.max(0, left - (pl.investorDistribution || 0));
          if (pl.investorDistribution > 0) recordLedgerEntry(S, -toHome(pl.investorDistribution), `Startup investor profit share. ${biz.name}`, 'business', 'business', 0);
          let coPaid = 0;
          for (const co of biz.familyCoOwners || []) { const distribution = Math.round(distributable * co.equityPercent / 100); coPaid += distribution; const person = S.people[co.personId]; if (person && distribution > 0) { person.career ??= {}; person.career.savingsLocal = (person.career.savingsLocal || 0) + convertCurrency(distribution, S.country, person.residenceCountry || S.country, S.year); } if (distribution > 0) recordLedgerEntry(S, -toHome(distribution), 'Family company share of profit paid to owners', 'family', 'business', 0); }
          const formerShares = (biz.divorceCoOwners || []).reduce((n, c) => n + (c.equityPercent || 0), 0);
          if (formerShares > 0) { const distribution = Math.round(distributable * formerShares / 100); coPaid += distribution; for (const co of biz.divorceCoOwners) { const person = S.people[co.personId]; if (person && distribution > 0) { person.career ??= {}; person.career.savingsLocal = (person.career.savingsLocal || 0) + convertCurrency(distribution * (co.equityPercent / formerShares), S.country, person.residenceCountry || S.country, S.year); } } if (distribution > 0) recordLedgerEntry(S, -toHome(distribution), 'Divorce business co-owner profit distribution', 'family', 'business', 0); }
          pl.coOwnerDistribution = coPaid;
          const kept = Math.max(0, distributable - coPaid);
          biz.tech.reserve = Math.max(0, Math.round(Number(biz.tech.reserve) || 0)) + kept;
          pl.reserveKept = kept;
          if ((biz.debtLocal || 0) <= 0) biz.misses = 0;
        } else {
          const unfunded = Math.max(0, Math.round(-pl.net - (pl.fundingUsed || 0)));
          pl.unfunded = unfunded;
          if (unfunded > 0) {
            biz.tech.arrears = Math.round((Number(biz.tech.arrears) || 0) + unfunded);
            pl.carried = unfunded;
            recordJournal(S, `${biz.name} could not cover ${formatMoney(unfunded, bookCur)} of this month's costs from its reserve. That amount stands as unpaid company bills; nothing was taken from your own cash. Fund the startup if you want it cleared.`, 'money');
          }
        }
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
        summary.businessProfitThisMonth = (summary.businessProfitThisMonth || 0) + toHome(pl.profit); /* Weak29-A */
        bizSettleCosts += toHome(pl.costs);
        bizSettlePLs.push(pl);
        bizReserveCapById[biz.id] = toHome(Math.max(0, Number(pl.ownerCash ?? pl.householdPaid) || 0));
        /* v2.20 I3 — a profitable month pays its old debt from its own
           profit first. Misses reset only when the debt is gone (the
           helper does it); a profitable month with debt still standing
           keeps its miss count — the old unconditional reset hid the
           debt ("14,294 owed, 0 missed months"). */
        if((biz.debtLocal||0)<=0)biz.misses=0;
      } else if (biz.enterprise && biz.enterprise.stage && biz.enterprise.stage !== 'trading') {
        /* A company that has not opened yet is still a startup: its
           preparation costs settle through its reserve (the funded part
           already drew from it), and any part the reserve cannot cover
           is unpaid company bills, not a drain on personal cash. */
        biz.monthsLosing = 0;
        pl.householdPaid = 0; pl.ownerCash = 0;
        const unfunded = Math.max(0, Math.round(-pl.net - (pl.fundingUsed || 0)));
        pl.unfunded = unfunded;
        /* Weak33b census fix: an unfunded preparation month is a
           mechanic with an end, not a sentence reprinted monthly.
           Journal the first shortfall month, again only if it
           deepens materially (a quarter worse than the last noted
           figure), on recovery, and on closure. Six consecutive
           unfunded months winds the company down: half a year with
           no reserve behind its preparation costs means it is not
           opening, and letting it limp on only piles up bills no
           one pays. */
        const PREP_SHORTFALL_CLOSE_MONTHS = 6;
        if (unfunded > 0) {
          biz.enterprise.arrears = Math.round((Number(biz.enterprise.arrears) || 0) + unfunded);
          pl.carried = unfunded;
          const streak = (Number(biz.enterprise.prepShortfallMonths) || 0) + 1;
          biz.enterprise.prepShortfallMonths = streak;
          const lastNoted = Number(biz.enterprise.prepShortfallNoted) || 0;
          if (streak === 1 || unfunded > lastNoted * 1.25) {
            biz.enterprise.prepShortfallNoted = unfunded;
            recordJournal(S, streak === 1
              ? `${biz.name} could not cover ${formatMoney(unfunded, bookCur)} of this month's preparation costs from its reserve. That amount stands as unpaid company bills; nothing was taken from your own cash. If the shortfall runs ${PREP_SHORTFALL_CLOSE_MONTHS} months in a row the company is wound down.`
              : `${biz.name}'s preparation shortfall has deepened to ${formatMoney(unfunded, bookCur)} this month, ${streak} months in a row. Unpaid company bills now stand at ${formatMoney(biz.enterprise.arrears, bookCur)}.`, 'money');
          }
          if (streak >= PREP_SHORTFALL_CLOSE_MONTHS) {
            killBusiness(S, biz, `wound down after ${PREP_SHORTFALL_CLOSE_MONTHS} straight months unable to fund its preparation costs, with ${formatMoney(biz.enterprise.arrears, bookCur)} of unpaid company bills`);
          }
        } else if ((Number(biz.enterprise.prepShortfallMonths) || 0) > 0) {
          biz.enterprise.prepShortfallMonths = 0;
          biz.enterprise.prepShortfallNoted = 0;
          recordJournal(S, `${biz.name} covered its preparation costs from its reserve again. The shortfall run is over; ${formatMoney(Number(biz.enterprise.arrears) || 0, bookCur)} of earlier unpaid company bills still stands.`, 'money');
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
        summary.businessProfitThisMonth = (summary.businessProfitThisMonth || 0) + toHome(pl.profit); /* Weak29-A */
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
    /* Weak15-A: pension income was the other untaxed income — a wage
       was taxed through the bands and the same money as a pension
       landed whole. It now goes through the same income-tax bands
       (no social insurance: that is charged on wages), stacked on
       any wage gross this month so the bands and exemption are not
       restarted. The recorded monthlyPension stays the gross figure
       the card prints; the tax is its own named deduction. */
    let pensionGross = Math.round(S.career.monthlyPension);
    const wageGross = (legallyEmployed && S.career.employed && S.career.job) ? Math.round(Number(S.career.job.monthlyGross) || 0) : 0;
    /* Weak21-D: part-time work in retirement interacts with the
       pension instead of stacking free. Gig pay that landed this
       month joins the wage in the tax stack below, and an
       early-claimed pension (before statutory age) is reduced by
       half of earnings over a modelled threshold — the earnings-test
       shape; at or after statutory age there is no reduction, only
       tax. The recorded pension does not move; the reduction is this
       month's, named on the line. */
    const gigGross = Math.round(Number(summary.gigGrossThisMonth) || 0);
    let earningsReduction = 0;
    if (S.career.earlyClaim && S.player.age < (S.career.earlyClaim.retireAge || 0)) {
      const threshold = Math.round(eraUsdCost(1500, S.country, S.year));
      const earnings = wageGross + gigGross;
      if (earnings > threshold) {
        earningsReduction = Math.min(pensionGross, Math.round((earnings - threshold) / 2));
        pensionGross -= earningsReduction;
      }
    }
    const taxOn = (amt) => amt > 0
      ? computeMonthlyNetPay(amt, S.country, S.year, isPensionCitizen(S), egyptHouseholdFor(S), { profitTax: true }).incomeTax : 0;
    const pensionTax = Math.max(0, Math.round(taxOn(wageGross + gigGross + pensionGross) - taxOn(wageGross + gigGross)));
    netDelta += addIncome(pensionGross - pensionTax,
      (earningsReduction > 0 ? `Retirement pension, reduced ${formatMoney(earningsReduction, S.country)} by part-time earnings before pension age (modelled)` : 'Retirement pension')
      + (pensionTax > 0 ? `, after ${formatMoney(pensionTax, S.country)} income tax` : ''));
    if (pensionTax > 0) summary.tax += pensionTax;
  }

  /* 4b. UNEMPLOYMENT BENEFIT (v2.38) — per-country insurance created by an
     involuntary job loss in makeRedundant. Pays only while out of work and
     not retired; re-employment (hireIntoJob) and retirement end it. */
  const ub = S.career.unemployment;
  let unemploymentPaidThisMonth = false;
  let unemploymentAmountThisMonth = 0; /* Weak29-C: income protection offsets the amount, not just the fact */
  if (ub && ub.monthsLeft > 0 && !proSportFullTime(S)) { /* Weak31-C: no unemployment pay beside a full-time contract */
    if (S.career.retired) {
      S.career.unemployment = null;
    } else if (!S.career.employed) {
      /* Weak15-A: the benefit paid in full beside a profitable
         business, gig and creator income — only a wage stopped it.
         Other earnings this month reduce it above a small disregard
         (a tenth of the benefit, modelled), the way earnings rules
         work in the schemes this models; the claim months still run
         whether or not anything was payable. */
      const otherEarnings = Math.max(0, Math.round(
        (S.career.businesses || []).filter(b => b && !b.dead && b.lastPL && b.lastPL.year === S.year && b.lastPL.month === S.month && b.lastPL.profit > 0)
          .reduce((n, b) => n + convertCurrency(b.lastPL.profit, b.figuresCurrency || b.country || S.country, S.country, S.year), 0)
        + (Number(S.creatorChannel?.monthlyIncomeLocal) || 0)));
      const disregard = Math.round(ub.monthlyBenefit * 0.10);
      const payable = Math.max(0, ub.monthlyBenefit - Math.max(0, otherEarnings - disregard));
      if (payable > 0) { unemploymentPaidThisMonth = true; unemploymentAmountThisMonth = payable; }
      if (payable > 0) netDelta += addIncome(payable,
        payable < ub.monthlyBenefit
          ? `Pay while you have no job, reduced by your other earnings this month (${ub.monthsLeft} month${ub.monthsLeft === 1 ? '' : 's'} left)`
          : `Pay while you have no job (${ub.monthsLeft} month${ub.monthsLeft === 1 ? '' : 's'} left)`);
      ub.monthsLeft -= 1;
      if (ub.monthsLeft <= 0) {
        recordJournalCapped(S, 'benefit_ended', [`Your pay while you have no job has ended. There are no further monthly payments.`, `The benefit payments stopped. This time with no job is no longer covered.`, `Your last benefit payment came in. After this, nothing.`], 'money', 3);
        S.career.unemployment = null;
      }
    }
  }

  /* 4c. DISABILITY BENEFIT (Weak20-A, Weak23-A) — modelled country
     gates, one waiting month, episode cap and earnings offset in the
     owner; never beside unemployment benefit, including its final
     month (the stamp above: by here the record may already be null,
     which used to let both pay), and never in a sick-leave month. */
  {
    const payable = settleDisabilityBenefit(S, {
      unemploymentPaidThisMonth,
      gigGrossThisMonth: Math.round(Number(summary.gigGrossThisMonth) || 0),
    });
    if (payable > 0) netDelta += addIncome(payable, 'Disability benefit (modelled)');
    /* Weak36-B: stamp what disability actually paid, so benefits
       support assessed income reads the settled figure. */
    if (S.benefitsSupport) S.benefitsSupport.lastDisabilityPaid = payable;
    /* Weak29-C: income protection settles after the disability
       benefit so that figure, and unemployment benefit, come off
       it — it tops income up to its share of the wage and never
       pays in full beside full pay. Critical illness settles its
       one named-diagnosis claim here too; its payout lands in cash
       by its owner's walletMove, so it is not added again. */
    const ipPayable = settleIncomeProtection(S, {
      disabilityPaidThisMonth: payable,
      unemploymentPaidThisMonth: unemploymentAmountThisMonth,
      gigGrossThisMonth: Math.round(Number(summary.gigGrossThisMonth) || 0),
    });
    if (ipPayable > 0) netDelta += addIncome(ipPayable, 'Income protection (modelled)');
    const ciPayout = settleCriticalIllness(S);
    if (ciPayout > 0) { summary.income += ciPayout;
      summary.incomeParts.push({ label: 'Critical illness payout (modelled)', amount: ciPayout }); }
  }

  /* 4d. FAMILY LEAVE PAY AND CHILD BENEFIT (Weak26-A) — the locked
     quote from the claim, in place of salary above, never in a month
     unemployment benefit paid. Child benefit is its own line. */
  {
    const fam = settleFamilyBenefitsMonth(S, { unemploymentPaidThisMonth });
    if (fam.leavePay > 0) netDelta += addIncome(fam.leavePay, fam.leaveLabel);
    if (fam.childBenefit > 0) netDelta += addIncome(fam.childBenefit, fam.childBenefitLabel);
    /* Weak36-B: benefits and support settle here, beside family
       benefits, reading the amounts that actually paid this month
       so no scheme pays whole beside wage, sick, unemployment or
       disability pay. The owner returns signed lines; recovery is
       a named deduction, never a second charge. */
    const ben = settleBenefitsSupportMonth(S, {
      unemploymentPaid: unemploymentAmountThisMonth,
      disabilityPaid: S.benefitsSupport?.lastDisabilityPaid || 0,
      leavePay: fam.leavePay,
    });
    for (const line of ben.lines) {
      if (line.amount > 0) netDelta += addIncome(line.amount, line.label);
      else if (line.amount < 0) {
        netDelta += line.amount; summary.income += line.amount;
        summary.incomeParts.push({ label: line.label, amount: line.amount });
      }
    }
  }
  /* 4e. WORK PATTERNS (Weak30-C) — sabbatical pay in place of the
     salary withheld above, second-job pay at its locked marginal-tax
     figure, neither in an unemployment month. Pension accrues on
     the sabbatical gross actually paid, so an unpaid break is a real
     contribution gap and a part-paid one accrues on the part. */
  {
    const wp = settleWorkPatternsMonth(S, { unemploymentPaidThisMonth });
    if (wp.sabbaticalPay > 0) netDelta += addIncome(wp.sabbaticalPay, wp.sabbaticalLabel);
    if (wp.sabbaticalGross > 0 && !pensionAccrual)
      pensionAccrual = pensionSlipFor(wp.sabbaticalGross, S.country, S.year, pensionCitizenFor(S), egyptHouseholdFor(S));
    if (wp.secondJobPay > 0) netDelta += addIncome(wp.secondJobPay, wp.secondJobLabel);
    summary.wageGrossThisMonth = (summary.wageGrossThisMonth || 0) + wp.sabbaticalGross;
  }
  /* 4e2. WORK CONTRACTS (Weak36-C) — salary above already paid the
     contract gross; this lands the exact difference for a variable
     zero-hours/contractor month and the tax-equalised housing
     allowance. A contractor month accrues no employer pension. */
  {
    const wc = settleWorkContractsMonth(S, { unemploymentPaidThisMonth });
    for (const l of wc.lines) {
      netDelta += l.amount; summary.income += l.amount;
      summary.incomeParts.push({ label: l.label, amount: l.amount });
    }
    if (wc.pensionGap) pensionAccrual = null;
  }
  /* 4f. PROFESSIONAL SPORT (Weak31-C) — contract/prize/sponsorship/
     post-career pay net of tax, agent and transition contribution,
     each named on the line; training and treatment shares the
     player carries land as named costs. Never beside unemployment
     pay (the owner withholds and journals it). */
  {
    const ps = settleProSportMonth(S, { unemploymentPaidThisMonth });
    if (ps.pay > 0) netDelta += addIncome(ps.pay, ps.label);
    for (const c of ps.costs) { netDelta -= c.amount; summary.income -= c.amount;
      summary.incomeParts.push({ label: c.label, amount: -c.amount }); }
    summary.wageGrossThisMonth = (summary.wageGrossThisMonth || 0) + ps.grossThisMonth;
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
        const pocket = universityPocketMoneyMonthly(S);
        if (pocket > 0) netDelta += addIncome(pocket, `Pocket money from ${parentsWording(S)} (university)`);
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
    /* Weak36-A: savings linked to an offset mortgage earn no
       savings interest; the gain is the rate gap, never both. */
    const savYield = Math.round((Math.max(0, S.money.savings - offsetLinkedLocal(S)) * (savRate / 12)) * 100) / 100;
    if (savYield > 0) {
      moveBalance(S, 'savings', savYield, 'Bank savings interest', 'bank');
      S.money.savingsInterestTotal = Math.round(((Number(S.money.savingsInterestTotal) || 0) + savYield) * 100) / 100;
    }
  }
  const activeCerts = [];
  for (const cd of S.money.certificates) {
    /* Weak6-D: a 1-year certificate paid 13 monthly coupons — the
       opening month settled a full coupon on money locked that same
       month, on top of the 12 months to maturity. The first coupon
       lands the month after opening; certificates from older saves
       carry no opening date and keep paying as before. */
    const openingMonth = cd.openedYear === S.year && cd.openedMonth === S.month;
    const monthlyCoupon = openingMonth ? 0 : Math.round(cd.principal * (cd.annualRate / 12));
    if (monthlyCoupon > 0) netDelta += addIncome(monthlyCoupon, `Bank certificate interest, ${cd.bankName}`);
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
        summary.rentalGrossThisMonth = (summary.rentalGrossThisMonth || 0) + Math.max(0, Math.round(ll.amount || 0)) + Math.max(0, Math.round(ll.arrearsPaid || 0)); /* Weak29-A: rent lands gross; the yearly return taxes it */
        if (ll.voidCost > 0) {
          netDelta -= ll.voidCost;
          addHousingPart(summary, `Empty-home costs, ${home.name || 'a home you let'}`, ll.voidCost);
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
            addHousingPart(summary, mv.label || 'Housing move', -mv.amount);
          }
        }
      } else {
        const rentInLocal = rentNetOfManagement(S, home).net;
        netDelta += addIncome(rentInLocal, `Rent from ${home.name}${rentLineCurrencyNote(S, home, rentInLocal)}`);
        summary.rentalGrossThisMonth = (summary.rentalGrossThisMonth || 0) + Math.max(0, Math.round(rentInLocal || 0)); /* Weak29-A */
      }
    }
    }
    if (prop.units?.length) syncBuildingTotals(S, prop);
    if (prop.monthsLeft > 0 && (prop.nativeMonthlyInstallment > 0 || prop.bankLoan?.product)) {
      if (!Number.isFinite(prop.nativeInstallmentRemaining)) {
        prop.nativeInstallmentRemaining = Number.isFinite(prop.installmentRemaining)
          ? Math.round(convertCurrency(prop.installmentRemaining,S.country,prop.country,S.year))
          : prop.nativeMonthlyInstallment*prop.monthsLeft;
      }
      /* Weak31-A: a musharaka payment falls with the bank's share;
         murabaha is fixed. islamicInstalmentDueNative is the one read. */
      const nativeDue = prop.bankLoan?.islamic ? islamicInstalmentDueNative(prop)
        : prop.bankLoan?.product ? mortgageDueNative(S, prop) /* Weak36-A: quoted monthly, interest-only, or final balloon */
        : Math.min(prop.nativeMonthlyInstallment, Math.max(0,prop.nativeInstallmentRemaining));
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
        addHousingPart(summary, prop.bankLoan?.islamic
          ? `${prop.bankLoan.islamic.kind === 'musharaka' ? 'Musharaka payment (buyout and rent)' : 'Murabaha instalment'}, ${prop.name || 'your home'}`
          : `${prop.bankLoan?.kind === 'construction' ? 'Construction loan' : 'Mortgage'} instalment, ${prop.name || 'your home'}`, instLocal);
        /* Weak31-A: late money owed to charity is collected in a month
           the instalment itself is paid, as its own named line; it
           never entered the debt and never paid the bank. */
        const islRec = prop.bankLoan?.islamic;
        if (islRec && Number(islRec.charityDueNative) > 0) {
          const charityLocal = Math.round(convertCurrency(islRec.charityDueNative, prop.country, S.country, S.year));
          if (debtCanPay(S, netDelta, charityLocal)) {
            netDelta -= charityLocal;
            addHousingPart(summary, `Late-payment charity on ${prop.name || 'your home'} (to charity, not the bank)`, charityLocal);
            ensureIslamicFinance(S).charityPaidTotal += charityLocal;
            islRec.charityDueNative = 0;
            recordJournal(S, `Paid ${formatMoney(charityLocal, S.country)} of late-payment charity on ${prop.name} (modelled). It went to charity, not to the Islamic bank, and the price you owe did not grow by it.`, 'money');
          }
        }
        if (islRec?.kind === 'musharaka') {
          islRec.bankShareNative = Math.max(0, (Number(islRec.bankShareNative) || 0) - Math.min(Number(islRec.buyoutNative) || 0, Number(islRec.bankShareNative) || 0));
        }
        prop.monthsLeft -= 1;
        /* Weak27-C: one paid month cures one missed month; it does not wipe two misses and the arrears behind them. */
        prop.missedMonths = Math.max(0, (Number(prop.missedMonths) || 0) - 1);
        prop.nativeInstallmentRemaining = Math.max(0, prop.nativeInstallmentRemaining - nativeDue);
        prop.installmentRemaining = Math.round(convertCurrency(prop.nativeInstallmentRemaining, prop.country, S.country, S.year));
        if (prop.bankLoan?.islamic?.kind === 'musharaka' && prop.nativeInstallmentRemaining > 0) {
          /* Principal in net worth is the bank's remaining share, exact:
             the unaccrued-rent share is restated each month. */
          const shareNative = Math.max(0, Number(prop.bankLoan.islamic.bankShareNative) || 0);
          prop.installmentMarkupShare = Math.min(0.9, Math.max(0,
            (prop.nativeInstallmentRemaining - shareNative) / prop.nativeInstallmentRemaining));
        }
        /* Weak36-A: the product balance falls by payment less
           interest, the product clock runs and any reversion or
           named rate move restates the deed before the clear check. */
        if (prop.bankLoan?.product) mortgageAfterPayment(S, prop, nativeDue);
        if (prop.nativeInstallmentRemaining <= 0) {
          prop.monthsLeft = 0;
          prop.nativeInstallmentRemaining = 0;
          prop.installmentRemaining = 0;
          if (prop.bankLoan) prop.bankLoan.titleHeld = false;
          recordJournal(S, prop.bankLoan?.islamic
            ? `Paid the final ${prop.bankLoan.islamic.kind === 'musharaka' ? 'musharaka payment' : 'murabaha instalment'} on ${prop.name}! The home is wholly yours; the Islamic bank holds no share and no price remains.`
            : `Paid off the final installment on ${prop.name}! The bank released the title. You now hold clear 100% title.`, 'milestone');
        } else {
          prop.monthsLeft = Math.max(1,prop.monthsLeft);
        }
      } else {
        // Missed instalment: late fee capitalised, score hit, warning, then
        // foreclosure of THIS property (auctioned at 70% of value).
        prop.missedMonths = (prop.missedMonths || 0) + 1;
        const feeLocal = Math.max(feeFloorLocal(S, S.country, 10), Math.round(instLocal * 0.05));
        const feeNative = Math.round(convertCurrency(feeLocal, S.country, prop.country, S.year));
        if (prop.bankLoan?.islamic) {
          /* Weak31-A: the late amount is owed to charity. It is not
             added to the price or the bank's share, does not compound,
             and is collected in a later month the instalment is paid.
             The credit hit, warning and foreclosure path are the same
             as a mortgage's: charity wording is not a softer default. */
          prop.bankLoan.islamic.charityDueNative = (Number(prop.bankLoan.islamic.charityDueNative) || 0) + feeNative;
          recordLedgerEntry(S, feeLocal, `Late-payment charity owed on ${prop.name} (miss ${prop.missedMonths}, to charity not the bank)`, 'debt', 'loan', prop.installmentRemaining);
          recordJournal(S, `Missed the ${prop.bankLoan.islamic.kind === 'musharaka' ? 'musharaka payment' : 'murabaha instalment'} on ${prop.name}. A modelled ${formatMoney(feeLocal, S.country)} late amount is owed to charity, not to the bank; the price you owe did not grow. It is collected in a month the instalment is paid.`, 'money');
        } else if (prop.bankLoan?.product) {
          /* Weak36-A: the fee capitalises into the one product
             balance and the deed restates from it. */
          mortgageAfterMiss(S, prop, feeNative);
          recordLedgerEntry(S, feeLocal, `Late fee on ${prop.name} instalment (miss ${prop.missedMonths})`, 'debt', 'loan', prop.installmentRemaining);
        } else {
          prop.nativeInstallmentRemaining = (prop.nativeInstallmentRemaining || 0) + feeNative;
          prop.installmentRemaining = Math.round(convertCurrency(prop.nativeInstallmentRemaining, prop.country, S.country, S.year));
          recordLedgerEntry(S, feeLocal, `Late fee on ${prop.name} instalment (miss ${prop.missedMonths})`, 'debt', 'loan', prop.installmentRemaining);
        }
        adjustCreditScore(S, -12);
        if (prop.missedMonths === 2) {
          debtMissedWarning(S, `missed_inst_${prop.id}`, `Second Missed Instalment, ${prop.name}`,
            `You have missed two monthly instalments on ${prop.name}. One more missed payment and the lender will foreclose and auction the property.`);
        } else if (prop.missedMonths >= 3) {
          /* Weak27-C: auction recovery is the country's modelled
             figure, not a flat unlabelled 70% everywhere. */
          const auctionPct = housingDistressProfile(prop.country || S.country, S.year).auctionPct;
          const auctionValue = Math.round(prop.valueInPlayerMoney * auctionPct);
          const shortfall = Math.max(0, prop.installmentRemaining - auctionValue);
          const surplus = Math.max(0, auctionValue - prop.installmentRemaining);
          S.housing.properties = S.housing.properties.filter(x => x.id !== prop.id);
          if (S.housing.currentHomeId === prop.id) {
            S.housing.currentHomeId = null;
            /* Weak27-C: a foreclosed owner with no other home is
               homeless, not placed in a standard-rent lease he has
               just proved he cannot pay. The shelter and social
               housing routes on the Home tab are the way back. */
            const fallback = S.housing.properties.find(x => x.country === S.country);
            if (fallback) {
              S.housing.mode = 'owned'; S.housing.currentHomeId = fallback.id;
              S.housing.currentHomeName = fallback.name; S.housing.monthlyRent = 0;
            } else {
              S.housing.mode = 'homeless';
              S.housing.currentHomeName = 'No home after foreclosure';
              S.housing.monthlyRent = 0;
            }
          }
          if (surplus > 0) walletMove(S, surplus, `Foreclosure auction surplus: ${prop.name}`, 'housing');
          if (shortfall > 0) {
            /* Weak31-A: an Islamic shortfall is a plain debt with no
               interest on it; a conventional one keeps its rate. */
            const islShort = !!prop.bankLoan?.islamic;
            S.money.loans.push({ id: nextId(S, 'loan'), label: `Foreclosure shortfall: ${prop.name}`, balance: shortfall, monthlyPayment: Math.max(10, Math.round(shortfall / 24)), annualRate: islShort ? 0 : 0.18, remainingMonths: 24, country: S.country, missedMonths: 0 });
          }
          recordJournal(S, `The lender foreclosed on ${prop.name} after 3 missed instalments and auctioned it for ${formatMoney(auctionValue, S.country)} (modelled ${Math.round(auctionPct * 100)}% of value here).${shortfall > 0 ? ` The ${formatMoney(shortfall, S.country)} shortfall became a court debt.` : ''}${S.housing.mode === 'homeless' ? ' You have no home now; the shelter and social housing routes are on the Home tab.' : ''}`, 'money');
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
  /* Weak17: moving in together promises shared household bills and sets
     the shared split, so a live-in partner who is not a spouse puts in
     the same share. Without this the promise charged the player the
     whole household and the partner's pay never arrived. */
  const liveInPartner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  if (liveInPartner && liveInPartner.alive && liveInPartner.relationLabel === 'Live-In Partner'
      && !coResidentSpouses.includes(liveInPartner)
      && (!liveInPartner.residenceCountry || liveInPartner.residenceCountry === S.country)) {
    coResidentSpouses.push(liveInPartner);
  }

  for (const sp of coResidentSpouses) {
    const spIncome = Number(sp.career?.monthlyIncomeNative) || 0;
    if (spIncome <= 0) continue;
    const split = S.marriage.householdSplit || 'traditional_provider';
    const share = split === 'shared_50_50' ? 0.55 : split === 'proportional' ? 0.40 : 0.25;
    const splitLabel = split === 'shared_50_50' ? 'shared 50/50' : split === 'proportional' ? 'proportional' : 'traditional provider';
    const contrib = Math.round(spIncome * share);
    const kept = spIncome - contrib;
    if (contrib > 0) {
      netDelta += addIncome(contrib, `${sp.relationLabel === 'Live-In Partner' ? 'Partner' : 'Spouse'} income, ${sp.firstName} earns ${formatMoney(spIncome, S.country)}/mo, keeps ${formatMoney(kept, S.country)}, puts ${formatMoney(contrib, S.country)} in the shared pot (${splitLabel})`);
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
  /* Weak20-D: a care-home resident living alone no longer pays rent
     on the empty home as well as the full-board fee. If a spouse,
     adult child or minor children still live there, the rent stands:
     it is their home. The lease record itself is kept, so leaving
     care resumes it rather than inventing a new tenancy. */
  const careHomeSolo = S.oldAgeCare?.kind === 'care_home'
    && coResidentSpouses.length === 0
    && residentAdultChildren(S).length === 0
    && childFoodEquivalent(S) === 0;
  if (careHomeSolo && S.housing.mode === 'rent' && S.housing.monthlyRent > 0) {
    summary.rentDue = 0;
    summary.careHomeRentReplaced = Math.round(Number(S.housing.monthlyRent) || 0);
  } else if (S.housing.mode === 'rent' && S.housing.monthlyRent > 0) {
    /* v670 - THE FROZEN TENANCY COMES FIRST. An Egyptian contract that began before the 1996 law does not move with
       prices: it is frozen until Law 164 of 2025 re-bases it, and then it rises 15% a year. Everything else keeps the
       yearly review it always had. */
    const oldRentLine = applyOldRentTenancy(S);
    if (oldRentLine) recordJournal(S, oldRentLine, 'housing');
    /* Weak18-C: a rent review belongs to the lease it was signed under.
       After leaving the country the old lease is closed and the new rent
       is already priced in the new money; indexing it in January as if
       the old country's year had run on it raised a rent nobody reviewed.
       A mismatched stamp re-stamps without a rise. */
    if (S.housing.rentCountry && S.housing.rentCountry !== S.country) { S.housing.rentCountry = S.country; S.housing.rentIndexedYear = S.year; }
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
    const rentCharged = S.housing.monthlyRent-applied-(rentRecord?.unpaid||0);
    netDelta -= rentCharged;
    addHousingPart(summary, `Rent for your home${applied > 0 ? ` (${formatMoney(S.housing.monthlyRent, S.country)} less ${formatMoney(applied, S.country)} repair credit)` : ''}${(rentRecord?.unpaid || 0) > 0 ? `; ${formatMoney(rentRecord.unpaid, S.country)} of the ${formatMoney(S.housing.monthlyRent, S.country)} rent could not be paid and was added to rent arrears` : ''}`, rentCharged);
    summary.rentDue = S.housing.monthlyRent;
    summary.rentArrearsAdded=rentRecord?.unpaid||0;
  }

  /* Weak27-C: a shelter bed renews month by month at the quoted
     modelled charge, or the bed is lost; shared-ownership rent on
     the unowned share is a real monthly housing cost. */
  if (S.housing.mode === 'homeless' && S.housingDistress?.shelterUntil
      && (Number(S.year) || 0) * 12 + (Number(S.month) || 1) >= S.housingDistress.shelterUntil) {
    const bed = Math.max(0, Math.round(Number(S.housingDistress.shelterMonthlyLocal) || 0));
    if (S.money.cash + netDelta >= bed) {
      netDelta -= bed;
      addHousingPart(summary, `Shelter bed, ${S.housingDistress.shelterName || 'emergency shelter'} (modelled)`, bed);
      S.housingDistress.shelterUntil += 1;
    } else {
      S.housingDistress.shelterUntil = 0;
      S.housing.currentHomeName = 'No home';
      recordJournal(S, `You could not pay the ${formatMoney(bed, S.country)} modelled shelter charge, so the bed went to someone else. You have no home tonight; the shelter and social housing routes are on the Home tab.`, 'housing');
    }
  }
  for (const p of S.housing.properties || []) {
    const assoc = p.sharedOwnership && (Number(p.sharedOwnership.sharePct) || 0) < 100
      ? Math.max(0, Math.round(Number(p.sharedOwnership.assocRentMonthlyLocal) || 0)) : 0;
    if (assoc > 0) { netDelta -= assoc; addHousingPart(summary, `Shared ownership rent on the unowned share of ${p.name} (modelled)`, assoc); }
  }

  /* GAME DESIGN: adult board is paid to a living parent; once both are dead nobody is owed it. */
  const parentAliveForBoard=!!(S.people[S.relations.fatherId]?.alive||S.people[S.relations.motherId]?.alive);
  if(S.housing.mode==='parents'&&S.player.age>=24&&parentAliveForBoard&&S.oldAgeCare?.kind!=='care_home'){
    const board=eraLocalCost(cObj.monthlyBasket2026.rentModest*.35,S.country,S.year);
    netDelta-=board;addHousingPart(summary, 'Board paid to your parents', board);
    S.housing.familyBoardMonthly=board;
  } else if(S.housing.mode==='parents'&&S.player.age>=24)S.housing.familyBoardMonthly=0;

  for(const p of S.housing.properties||[])if(p.ruralCabin){
    const costs=(Number(p.annualTaxNative)||0)+(Number(p.annualInsuranceNative)||0)+(Number(p.valueInPlayerMoney)>0?convertCurrency(Number(p.valueInPlayerMoney),S.country,p.country||S.country,S.year):(Number(p.nativeValue)||0))*(p.maintenanceRate||.03);
    const monthly=Math.round(convertCurrency(costs/12,p.country,S.country,S.year));netDelta-=monthly;addHousingPart(summary, `Running costs, ${p.name || 'rural cabin'}`, monthly);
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
      if (svc > 0) { netDelta -= svc; summary.service += svc; tenureServiceMonth(S, p, svc); }
      continue;
    }
    if (svc2026 <= 0) continue;
    const svc = Math.round(convertCurrency(eraLocalCost(svc2026, p.country || S.country, S.year), p.country || S.country, S.country, S.year));
    if (svc <= 0) continue;
    netDelta -= svc; summary.service += svc;
    /* Weak30-D: the reserve line accrues out of this same charge. */
    tenureServiceMonth(S, p, svc);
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
            if (ins.takaful) { /* Weak31-A surplus record */
              if (ins.contributionsYear !== S.year) { ins.contributionsYear = S.year; ins.contributionsThisYear = 0; }
              ins.contributionsThisYear = (Number(ins.contributionsThisYear) || 0) + q.premiumLocal;
              ins.monthlyContribution = q.premiumLocal;
            }
            ins.lastPremiumIdx = monthIdx;
            ins.lastPremiumPaidLocal = q.premiumLocal;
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
  /* Weak15-D: the taxi fare rides inside the basket's transport part
     now; mark the month so the commute tick (which runs after the
     settlement) does not charge it again. A tick with no settlement
     before it still charges, as it always did. */
  if (S.career?.employed && S.career?.job?.commute?.mode === 'taxi')
    S.money._taxiCommuteChargedAt = S.year * 12 + S.month;
  /* Weak20-B: the transport pass, charged whole at the quoted figure
     while it replaces the basket's transport part. It pauses while a
     usable car is kept here or the commute is by taxi (those already
     replace the transport part), and in jail, where the basket
     charges no transport either. */
  if (transportPassActive(S) && !isInJail(S) && !vcReplacesBasketTransport(S) /* Weak34-B: never beside a ticket, employer pass or vehicle commute */
      && !(S.career?.employed && S.career?.job?.commute?.mode === 'taxi')
      && !(S.cars || []).some(car => car.moveDecision !== 'store'
        && (!car.country || car.country === S.country) && carUsable(S, car))) {
    const pass = transportPassMonthly(S);
    monthlyLiving += pass;
    summary.transportPass = pass;
  }
  /* Recurring leisure memberships: charged monthly after the joining
     month already paid for, at the catalogue figure the join quote
     printed. Weak16-B: every catalogue kind, and a gym month keeps
     fitness only when the month was actually charged and the player
     could train (not jailed, not injured, health holding) — paying
     for a gym you cannot use does not make you fit. */
  {
    const monthIndex = S.year * 12 + S.month;
    let leisure = 0;
    for (const kind of SUBSCRIPTION_KINDS) {
      const rec = S.leisureMemberships?.[kind];
      if (!rec || !(Number(rec.monthlyUsd) > 0)) continue;
      /* Weak23-C: home-tied subscriptions pause for a solo care-home
         resident, the same list the quoted monthly total reads. */
      if (careHomeSoloHousehold(S) && CARE_HOME_PAUSED_SUBSCRIPTIONS.includes(kind)) continue;
      if ((Number(rec.paidThrough) || 0) >= monthIndex) continue;
      /* Weak29-B: a frozen month is not charged and does not stamp
         paidThrough, so billing resumes cleanly after the freeze. */
      if (contractFrozen(S, kind)) continue;
      leisure += leisureMembershipMonthlyLocal(S, kind);
      rec.paidThrough = monthIndex;
      /* Weak29-B: the named mid-contract rise and the out-of-contract
         price are journalled once, when first charged. */
      const contract = contractOf(S, kind);
      if (contract) {
        const terms = CONTRACT_TERMS[kind];
        if (terms?.midRise && !contract.riseNoted
            && monthIndex - Number(contract.startMonthIndex || monthIndex) >= 12
            && contractMonthsLeft(S, kind) > 0) {
          contract.riseNoted = true;
          recordJournal(S, `Your ${kind === 'mobile' ? 'mobile phone contract' : 'fast home internet'} price rose ${terms.midRise * 100}% after month 12, as the contract said (modelled terms). It is now ${formatMoney(leisureMembershipMonthlyLocal(S, kind), S.country)} a month.`, 'money');
        }
        if (!contract.outNoted && contractMonthsLeft(S, kind) <= 0) {
          contract.outNoted = true;
          recordJournal(S, `Your ${kind === 'gym' ? 'gym membership' : kind === 'sports_club' ? 'sports club membership' : kind === 'mobile' ? 'mobile phone contract' : 'fast home internet'} contract has ended, so it now rolls on at ${formatMoney(leisureMembershipMonthlyLocal(S, kind), S.country)} a month (modelled out-of-contract price). Renew for the contract price, or cancel free.`, 'money');
        }
      }
      const injured = Number(S.medical?.sportInjury?.untilMonthIndex) >= monthIndex;
      if (kind === 'gym' && !isInJail(S) && !injured && S.player.age < 70
          && (S.player.vitals.health ?? 70) >= 25 && (S.skills?.fitness ?? 50) < 90)
        S.skills.fitness = clamp((S.skills.fitness || 50) + 1);
    }
    if (leisure > 0) { monthlyLiving += leisure; summary.leisure = leisure; }
    /* Weak16-B rust: a hobby untouched for a year slips a point a
       month; a language untouched for six months slips a point.
       Once per settled month, stamped so a re-settle cannot double. */
    if (S.money._leisureDecayAt !== monthIndex) {
      S.money._leisureDecayAt = monthIndex;
      for (const rec of Object.values(S.hobbySkills || {})) {
        if (rec && Number.isFinite(Number(rec.lastMonthIndex))
            && monthIndex - Number(rec.lastMonthIndex) > 12 && Number(rec.level) > 0)
          rec.level = Math.max(0, Number(rec.level) - 1);
      }
      for (const rec of Object.values(S.languageLearning || {})) {
        if (rec && Number.isFinite(Number(rec.lastMonthIndex))
            && monthIndex - Number(rec.lastMonthIndex) > 6
            && Number(rec.points) > 0 && Number(rec.points) < 100)
          rec.points = Math.max(0, Number(rec.points) - 1);
      }
    }
  }
  /* Weak15-D: the lifestyle standard is a trade, not a free saving.
     Frugal while the money could plainly carry more wears a little;
     generous and lavish while the cash is actually there lift a
     little. Comfortable is neutral, and neither direction farms past
     its band. Modelled tuning, one point a month at most. */
  {
    const mode = S.money.lifestyleMode || 'comfortable';
    const v = S.player.vitals;
    if (mode === 'frugal' && S.money.cash > basket.total * 3 && v.happiness > 40)
      v.happiness = clamp(v.happiness - 1);
    else if ((mode === 'generous' || mode === 'lavish') && S.money.cash > 0) {
      if (v.happiness < 75) v.happiness = clamp(v.happiness + 1);
      if (v.stress > 35) v.stress = clamp(v.stress - 1);
    }
  }

  let carsHereIndex = 0;
  for (const car of S.cars) {
    if (car.moveDecision === 'store') continue; /* stored abroad: no upkeep and no fuel while it sits there */
    if (car.ledger) car.ledger.months += 1;
    /* Weak20-B: parking where the life lives, city-scaled, home
       spaces first (parkingMonthlyQuote — the garage card prints the
       same figure). A gifted or inherited car parks at the same
       price as a bought one; family-covered upkeep does not cover
       the space it sits in. */
    if ((car.country || S.country) === S.country) {
      const parking = parkingMonthlyQuote(S, car, carsHereIndex++);
      if (parking > 0) { monthlyLiving += parking; if (car.ledger) car.ledger.parking = (car.ledger.parking || 0) + parking; }
    }
    { const up = carMonthlyUpkeepLocal(S, car); if (!(car.familyCoversUpkeep && familyPaysCarUpkeep(S, up))) { monthlyLiving += up; if (car.ledger) car.ledger.upkeep += up; } } /* family-covered upkeep comes out of the fund, never from nowhere */
    /* v326 — fuel from the car's own mpg (monthlyCarFuelCost). Billed
       through its own bucket (not monthlyLiving) so the recap shows it
       once, matching v324/v325. The family fund covers it under the same
       rule as maintenance upkeep. */
    { const fuel = monthlyCarFuelCost(S, car); if (!(car.familyCoversUpkeep && familyPaysCarUpkeep(S, fuel))) { netDelta -= fuel; summary.carFuel += fuel; if (car.ledger) car.ledger.fuel += fuel; } }
  }

  // The funding shown before enrollment is the funding used for billing.
  settleFamilyUniversityMonth(S);
  monthlyLiving += monthlyUniversityTuition(S);
  monthlyLiving += settleChildCourses(S);
  monthlyLiving += settleMusicLessons(S);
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
  /* Weak34-A: spousal maintenance and pension attachment settle in
     the same month, after child support, from what is left. */
  const spousal=settleSpousalMaintenanceMonth(S,Math.max(0,S.money.cash+netDelta));
  netDelta+=spousal.incoming-spousal.outgoing;
  summary.support+=spousal.outgoing;
  if(spousal.incoming)addIncome(spousal.incoming,'Spousal maintenance received (order)');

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

  /* 13c. Weak30-A — FAMILY MONEY (familyMoney.js): kin repay you, you repay
     kin or their estate, guarantees are paid or called, standing support
     leaves with its remittance fee named. One tick, exact quoted amounts,
     posted into the same income/support/debt buckets as everything else. */
  {
    const fam = tickFamilyMoneyMonth(S, Math.max(0, (Number(S.money.cash) || 0) + netDelta));
    netDelta += fam.delta;
    summary.support += fam.supportOut;
    summary.debt += fam.debtOut;
    for (const part of fam.incomeParts) addIncome(part.amount, part.label);
  }

  /* 14. PERSONAL / CAR LOANS — one loop, one missed-payment chain (D14).
     A flat-markup loan (auto loan: balance already includes the 1.24x
     markup) accrues NO further interest; a rate loan accrues monthly. */
  repairExitDebtLabels(S);
  /* Weak11-A: an old save's duplicate overdraft plans fold into one
     before any of them bills, so the same debt is never charged or
     cleared twice in one month. */
  consolidateOverdraftCollectionsPlans(S);
  const remainingLoans = [];
  /* Weak30-B: permanent-disability discharge (modelled) — a year on
     disability benefit discharges the student loan before it bills. */
  if (S.disabilityBenefit?.active && (Number(S.disabilityBenefit.monthsPaid) || 0) >= 12
      && S.money.loans.some(l => l.narrativeKind === 'student')) dischargeStudentLoan(S, 'disability');
  for (const loan of S.money.loans) {
    if(studentLoanDeferred(S,loan)){remainingLoans.push(loan);continue;}
    /* Weak30-B: income-contingent loans never enter the fixed loop —
       no late fee, no collections for earning under the threshold.
       The quote in studentLoanRepayment is the deduction charged. */
    if (isIncomeLoan(loan)) {
      const r = settleIncomeStudentLoanMonth(S, loan, netDelta, summary);
      netDelta -= r.household;
      if (!r.closed) remainingLoans.push(loan);
      continue;
    }
    if (settleFixedStudentLoanWriteoff(S, loan)) continue;
    /* Weak37-B: breathing space freezes payment, interest, fees,
       misses and enforcement on covered consumer debt. Student and
       family-court debt keep their own owners above/beside this. */
    if (breathingActive(S) && breathingCoversLoan(loan)) { remainingLoans.push(loan); continue; }
    /* The loan's balance and payment are its own country's money; household
       cash pays the converted amount, as the property instalment already does. */
    const loanCountry = stampRecordCountry(S, loan);
    const scheduledInterest=loan.flatMarkup||loan.inCollections?0:Math.round(loan.balance*((loan.annualRate||0)/12));
    const payAmt = Math.min(loan.balance+scheduledInterest,loan.amortizedTerm&&loan.remainingMonths===1?loan.balance+scheduledInterest:loan.monthlyPayment);
    const payHousehold = householdAmount(S, payAmt, loanCountry);
    if (loan.inCollections) {
      // In collections: frozen balance, no interest, still payable.
      /* Weak37-B: an attachment order deducts its exact quoted
         figure from pay, even when cash could pay more. */
      if (debtCanPay(S, netDelta, payHousehold) && !loan.attachmentOrder) {
        netDelta -= payHousehold;
        summary.debt += payHousehold;
        if(loan.creditorPersonId&&S.people[loan.creditorPersonId]){const p=S.people[loan.creditorPersonId];p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(payAmt,loanCountry,p.residenceCountry||S.country,S.year);}
        loan.balance = Math.max(0, Math.round(loan.balance - payAmt));
        loan.missedMonths = 0;
        /* Frozen balance, so the term left is exactly what the payment
           still buys. It used to stay at its opening figure for life. */
        loan.remainingMonths = loan.balance > 0 ? Math.max(1, Math.ceil(loan.balance / Math.max(1, Number(loan.monthlyPayment) || 1))) : 0;
        if (loan.balance <= 0) {
          /* Weak37-B: enforcement fees beside the balance become the
             balance and stay owed; the debt ends only when both clear. */
          if (convertEnforcementFees(loan)) {
            recordJournal(S, `The collections balance on ${loan.label} cleared, but enforcement fees of ${formatMoney(loan.balance, loanCountry)} remain owed (modelled).`, 'money');
            remainingLoans.push(loan);
          } else closeCollectionsDebt(S, loan);
          continue;
        }
      } else {
        /* Collections does not sit silent for years. Each unpaid month
           counts, collectors garnish what cash stands above a protected
           floor of one month's modest rent and food, and a year of it
           becomes a court order with a yearly credit hit. The balance
           stays frozen and payable; it never quietly expires. */
        const attachPreQ = loan.attachmentOrder ? attachmentQuote(S, loan.id) : null;
        const attachPre = attachPreQ && attachPreQ.deductionLocal > 0
          ? Math.min(payHousehold, attachPreQ.deductionLocal) : 0;
        if (attachPre > 0) {
          /* Paying by attachment: the enforcement clock and the
             missed streak freeze while the deduction lands. */
          loan.missedMonths = 0;
        } else {
          loan.collectionsMonths = (Number(loan.collectionsMonths) || 0) + 1;
          /* Missed count is a streak signal, capped at a year; the true
             duration lives in collectionsMonths. Uncapped it read as
             hundreds of missed payments on one plan. */
          loan.missedMonths = Math.min(12, (Number(loan.missedMonths) || 0) + 1);
        }
        const floor = eraLocalCost((cObj.monthlyBasket2026.rentModest || 0) + (cObj.monthlyBasket2026.foodAdult || 0), S.country, S.year);
        /* Weak37-B: an attachment of earnings order replaces the cash
           garnish this month — one recovery route, never both. The
           deduction is attachmentQuote's exact figure: cap and
           protected floor read from the one owner. */
        const attachHousehold = attachPre;
        const available = Math.max(0, (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) + netDelta - floor);
        const garnishHousehold = attachHousehold > 0 ? attachHousehold
          : Math.min(payHousehold, Math.floor(available));
        if (garnishHousehold > 0) {
          const garnishAmt = Math.min(loan.balance, recordAmount(S, garnishHousehold, loanCountry));
          netDelta -= garnishHousehold;
          summary.debt += garnishHousehold;
          /* A garnished payment to a person-creditor reaches that person,
             exactly as a scheduled payment does; it used to vanish. */
          if(loan.creditorPersonId&&S.people[loan.creditorPersonId]){const p=S.people[loan.creditorPersonId];p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(garnishAmt,loanCountry,p.residenceCountry||S.country,S.year);}
          loan.balance = Math.max(0, Math.round(loan.balance - garnishAmt));
          loan.remainingMonths = loan.balance > 0 ? Math.max(1, Math.ceil(loan.balance / Math.max(1, Number(loan.monthlyPayment) || 1))) : 0;
          if (loan.balance <= 0) {
            if (convertEnforcementFees(loan)) {
              recordJournal(S, `The collections balance on ${loan.label} cleared, but enforcement fees of ${formatMoney(loan.balance, loanCountry)} remain owed (modelled).`, 'money');
              remainingLoans.push(loan);
              continue;
            }
            /* The clearing deduction names itself the last one, so it
               is the episode's end on the record, not a fourth saying
               of the monthly line above (weak37-on-main 2027-01-02). */
            recordJournal(S, attachHousehold > 0 ? `Attachment of earnings took the last ${formatMoney(garnishHousehold, S.country)} from your pay toward ${loan.label} (modelled) and cleared it, protected floor ${formatMoney(floor, S.country)} kept whole and no cash garnish beside it.` : `Collectors garnished the last ${formatMoney(garnishHousehold, S.country)} toward ${loan.label} and cleared it, leaving a protected floor of ${formatMoney(floor, S.country)}.`, 'money');
            closeCollectionsDebt(S, loan);
            continue;
          }
          /* Weak37-on-main landing fix 2027-01-02 (w386 repeat cap): an
             attachment order deducts the same figure every month for
             years; the deduction and the ledger keep running, but the
             journal says it three times per loan, like the court-order
             line below, not sixty. Same for a cash garnish. */
          recordJournalCapped(S, (attachHousehold > 0 ? 'attachment_earnings_' : 'collectors_garnish_') + loan.id, [attachHousehold > 0 ? `Attachment of earnings took ${formatMoney(garnishHousehold, S.country)} from your pay toward ${loan.label} (modelled), protected floor ${formatMoney(floor, S.country)} kept whole. ${formatMoney(loan.balance, loanCountry)} is still owed in collections (${loan.collectionsMonths} month${loan.collectionsMonths === 1 ? '' : 's'} there).` : `Collectors garnished ${formatMoney(garnishHousehold, S.country)} toward ${loan.label}, leaving a protected floor of ${formatMoney(floor, S.country)}. ${formatMoney(loan.balance, loanCountry)} is still owed in collections (${loan.collectionsMonths} month${loan.collectionsMonths === 1 ? '' : 's'} there).`], 'money', 3);
        } else if (loan.collectionsMonths === 12 || loan.collectionsMonths % 12 === 0) {
          adjustCreditScore(S, -15);
          recordJournalCapped(S, 'collections_court_order', [`${loan.label} has been in collections for ${loan.collectionsMonths} months with ${formatMoney(loan.balance, loanCountry)} still owed. A court order now stands against you and your credit score fell again; collectors will garnish any cash above the protected floor of ${formatMoney(floor, S.country)}.`], 'money', 3); /* credit still falls yearly; the journal does not repeat it for decades */
        } else if (loan.collectionsMonths === 1 || loan.collectionsMonths === 6) {
          recordJournalCapped(S, 'collections_notice', [`${loan.label} is in collections (${loan.collectionsMonths} month${loan.collectionsMonths === 1 ? '' : 's'}): ${formatMoney(loan.balance, loanCountry)} owed, balance frozen. Collectors garnish cash above a protected floor of ${formatMoney(floor, S.country)}; a year of this becomes a court order.`], 'money', 3);
        }
      }
      remainingLoans.push(loan);
      continue;
    }
    if (!debtCanPay(S, netDelta, payHousehold)) {
      loan.missedMonths = (loan.missedMonths || 0) + 1;
      /* Weak37-B: a direct-debit returned payment fee is bounded at
         the modelled cap, never the open-ended late fee. */
      const fee = loan.directDebit ? returnedPaymentFeeLocal(S, loan)
        : Math.max(feeFloorLocal(S, loanCountry, 10), Math.round(payAmt * 0.05));
      /* Weak9-C: a missed month still accrues interest. It used to
         capitalise only the late fee, so on a large balance missing
         was cheaper than the interest a paying month charges. The
         interest and the fee are separate ledger lines, one balance. */
      loan.balance = Math.round(loan.balance + scheduledInterest + fee);
      if (scheduledInterest > 0) recordLedgerEntry(S, householdAmount(S, scheduledInterest, loanCountry), `Interest on ${loan.label}`, 'debt', 'loan', householdAmount(S, loan.balance, loanCountry));
      recordLedgerEntry(S, householdAmount(S, fee, loanCountry), loan.directDebit ? `Returned payment fee on ${loan.label} (miss ${loan.missedMonths}, modelled cap)` : `Late fee on ${loan.label} (miss ${loan.missedMonths})`, 'debt', 'loan', householdAmount(S, loan.balance, loanCountry));
      adjustCreditScore(S, -12);
      recordCreditEntry(S, { kind: 'missed', label: `${loan.label} payment missed`, amountLocal: loan.balance, country: loanCountry, scoreDelta: -12, refId: loan.id }); /* Weak37-B */
      if (loan.missedMonths === 2) {
        debtMissedWarning(S, `missed_loan_${loan.id}`, `Second Missed Payment, ${loan.label}`,
          `You have missed two payments on ${loan.label}. One more and the lender moves to bank taking it back / collections.`);
      } else if (loan.missedMonths >= 3) {
        if (loan.assetKind === 'car' && loan.carId) {
          const car = S.cars.find(c => c.id === loan.carId);
          if (car) {
            S.cars = S.cars.filter(c => c.id !== loan.carId);
            const auction=Math.max(0,Math.round(carValueInPlayerMoney(S,car)*.70));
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
        recordCreditEntry(S, { kind: 'default', label: `${loan.label} sent to collections`, amountLocal: loan.balance, country: loanCountry, scoreDelta: -30, refId: loan.id }); /* Weak37-B */
        recordJournal(S, `${loan.label} was sent to collections after 3 missed payments. The balance is frozen, your credit score fell sharply, and collectors will pursue it.`, 'money');
      }
      remainingLoans.push(loan);
      continue;
    }
    netDelta -= payHousehold;
    summary.debt += payHousehold;
    loan.missedMonths = 0;
    if (loan.directDebit) loan.lastDdTaken = { abs: S.year * 12 + S.month, amountLocal: payAmt, scheduledLocal: Number(loan.monthlyPayment) || payAmt }; /* Weak37-B */
    if(loan.creditorPersonId&&S.people[loan.creditorPersonId]){const p=S.people[loan.creditorPersonId];p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(payAmt,loanCountry,p.residenceCountry||S.country,S.year);}
    // Interest accrues on the PRE-payment balance for rate loans only.
    const interest = loan.flatMarkup ? 0 : Math.round(loan.balance * ((loan.annualRate || 0) / 12));
    /* Full review A: the interest ledger line carries the balance AFTER
       this month's payment and interest, the same figure the loan record
       then holds. It carried the pre-payment balance, wrong by exactly
       one payment. */
    const newBalance = Math.max(0, Math.round(loan.balance - payAmt + interest));
    if (interest > 0) recordLedgerEntry(S, householdAmount(S, interest, loanCountry), `Interest on ${loan.label}`, 'debt', 'loan', householdAmount(S, newBalance, loanCountry));
    loan.balance = newBalance;
    if(loan.balance<=0){recordRepaidLoan(S,loan);if(loan.narrativeKind){S.money.narrativeLoanHistory??=[];S.money.narrativeLoanHistory.push({...loan,settled:true});}}
    loan.remainingMonths -= 1;
    if (loan.balance > 0) {
      loan.remainingMonths=Math.max(1,loan.remainingMonths);
      remainingLoans.push(loan);
    } else {
      recordJournal(S, `Cleared loan in full: ${loan.label}.`, 'money');
      adjustCreditScore(S, 18);
      recordCreditEntry(S, { kind: 'settled', label: `${loan.label} settled in full`, amountLocal: 0, country: loanCountry, scoreDelta: 18, refId: loan.id }); /* Weak37-B */
    }
  }
  S.money.loans = remainingLoans;

  /* Recurring household items (D3) — the second monthly pass, now inside the
     ONE settlement, so lastMonthSummary is written once and reconciles. */
  netDelta += settleRecurringHouseholdItems(S, summary, netDelta);

  /* 16. MONEY SINKS — the carrying cost of wealth (moneySinks.js):
     home upkeep reserve, wealth administration fees, a business
     equipment reserve from profitable months, family help a wealthy
     adult is expected to give, charitable giving the will already
     chose, and lifestyle creep beyond the chosen standard. Settled
     last, after rent, living costs and loan payments, and capped by
     the cash and savings actually there, so a sink never creates
     debt. Each line posts to the ledger by name below, so the
     statement net is still the sum of its rows. */
  {
    const available = Math.max(0, (Number(S.money.cash) || 0) + netDelta + Math.max(0, Number(S.money.savings) || 0));
    /* Creep and giving follow money the household actually keeps:
       a shop's gross takings and a maturing certificate's principal
       are not income to creep on. Business profit (takings less the
       costs and tax already settled) is. */
    const bizRevenue = (summary.incomeParts || [])
      .filter(p => String(p.label || '').startsWith('Money taken in by the business: '))
      .reduce((n, p) => n + (Number(p.amount) || 0), 0);
    const capitalBack = (summary.incomeParts || [])
      .filter(p => String(p.label || '').startsWith('Bank certificate matured, '))
      .reduce((n, p) => n + (Number(p.amount) || 0), 0);
    const bizProfit = Math.max(0, bizRevenue - (Number(summary.bizLiving) || 0) - (Number(summary.businessTax) || 0));
    const sinkIncome = Math.max(0, summary.income - bizRevenue - capitalBack + bizProfit);
    /* Liquid wealth is measured at the START of the month — cash and
       savings as they stood, certificates still held plus any that
       matured this month (their principal was liquid wealth all
       month, and is capitalBack above). Measuring after the month's
       net would let paying a loan, or an investor taking a share,
       shrink this same month's fees/family help/creep, and would
       break the settlement's own conservation identities by the
       sink difference. What is PAID is still capped by `available`
       after essentials, so a sink never creates debt. */
    const quote = moneySinkQuote(S, {
      incomeMonthly: sinkIncome,
      liquidLocal: Math.max(0, Number(S.money.cash) || 0)
        + Math.max(0, Number(S.money.savings) || 0)
        + (S.money.certificates || []).reduce((n, c) => n + Math.max(0, Number(c.principal) || 0), 0)
        + capitalBack,
      basketMonthly: livingBasketPreview(S, S.money.lifestyleMode),
      available,
      reserveBizIds: Object.keys(bizReserveCapById),
      reserveCapByBizId: bizReserveCapById,
    });
    if (quote.total > 0 || quote.unpaidMaintenance > 0) {
      applyMoneySinkEffects(S, quote);
      netDelta -= quote.total;
      summary.sinkTotal = quote.total;
      summary.moneySinks = quote.lines.map(l => ({ id: l.id, label: l.label, amount: l.amount, detail: l.detail }));
      if (quote.unpaidMaintenance > 0)
        summary.moneySinks.push({ id: 'maintenance_backlog', label: 'Repairs put off, carried to next month', amount: 0, detail: `${formatMoney(quote.unpaidMaintenance, S.country)} of upkeep could not be paid; the home's condition falls while it waits` });
    }
  }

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
  recordSelfTaxMonth(S, summary); /* Weak29-A: the year's self-employed income, before the summary is stored */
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
  /* Weak18-E: "Monthly housing" beside a family-home card that says
     board, or nothing, read as a contradiction. The ledger line names
     what the charge actually is, from the same parts the statement
     itemises: board to parents is never dressed as rent. */
  if (summary.housing) {
    const partNames = [...new Set((summary.housingParts || []).map(p => String(p.label || '').split(/[;(]/)[0].trim().toLowerCase()).filter(Boolean))];
    walletMove(S, -summary.housing, `Monthly housing${partNames.length ? `: ${partNames.join(', ')}` : ''} (${S.month}/${S.year})`, 'monthly_settlement');
  }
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
  for (const sink of (summary.moneySinks || [])) {
    if (sink.amount > 0) walletMove(S, -sink.amount, `${sink.label} (${S.month}/${S.year})`, 'monthly_settlement');
  }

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
  tickSelfTax(S); /* Weak29-A: January reminder; an August assessment for an unfiled return, its own ledger line */
  tickTenureAfterSettlement(S, summary); /* Weak30-D: ground rent, levy instalments, arrears, review, lease warnings, noise */
  tickHomeLeisureAfterSettlement(S); /* Weak32-A: holiday-club maintenance, guest money, lodger rent, plot rent, leisure-home fees */
  tickYouthPathwaysAfterSettlement(S); /* Weak33-A: home education, boarding terms, gap/working-holiday/au pair months, junior growth and payout */
  tickSchoolYouthAfterSettlement(S); /* Weak37-C: wraparound care, club terms, teen pay, September school-year effects and conduct */
  tickHomeRetrofitAfterSettlement(S); /* Weak33-C: retrofit savings capped under the bill, building work, enforcement, deposit penalties, licence warnings */
  tickNomadSecondHomeAfterSettlement(S); /* Weak34-D: nomad decision, stay living costs and tax-residence settlement, second-home standing lines */
  tickLuxuryAfterSettlement(S); /* Weak35-A: luxury upkeep, charter and prize income, drift, incidents, sales */
  tickFlatshareAfterSettlement(S); /* Weak35-C: housemate arrears and bounded joint cover, leavers and replacements, friction, sublet returns, notice */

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
    /* Weak10-B: the went-without forgiveness covers living costs past
       the limit, never the overdraft charges themselves. Charges
       already billed ride on top of the cap (overdraftChargesOwed),
       so sitting at the limit still costs interest every month
       instead of the charge being forgiven with the groceries. */
    const capWithCharges = cap + Math.max(0, Number(S.money.overdraftChargesOwed) || 0);
    if ((cap > 0 || creditBlocked) && monthlyLiving > 0 && S.money.cash < -capWithCharges) {
      const unpaid = Math.round((-capWithCharges - S.money.cash) * 100) / 100;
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
          : `You are ${formatMoney(cap, S.country)} in debt, the most lenders will allow. Past that you go without: skipped meals, unpaid bills, no repairs. It is wearing you down until you earn or sell something. Cash relief, when it is offered, clears the debt but blocks new credit for seven years; work and sales are in the Career and Finance tabs. The limit is 12 months of living costs.`;
        const _alt = creditBlocked
          ? [`Debt relief is still in force until ${S.money.bankruptUntilYear + 1}, so nobody will lend to you. What you cannot pay, you do without.`, `No credit is open to you until ${S.money.bankruptUntilYear + 1} because of your debt relief. Bills go unpaid and meals are skipped until you earn or sell something.`]
          : [`You are ${formatMoney(cap, S.country)} in debt, which is as far as lenders will go. Anything beyond that you do without.`, `Lenders have stopped at ${formatMoney(cap, S.country)} of debt. Meals, bills and repairs wait until you bring in money.`];
        recordJournalCapped(S, creditBlocked ? 'credit_limit_relief' : 'credit_limit_debt', [_t, ..._alt], 'money', 3); }
      }
    }
  }

  /* Weak10-B: THE OVERDRAFT IS PRICED, EVERY MONTH IT STANDS. Charged
     after the settlement rows and the credit-limit cap, before the
     insolvency block below, so the severe-month count and any
     collections plan conversion read a balance that already carries
     its interest and fee — the plan then freezes a true figure, it
     does not forgive the months before it. Interest and fee are
     separate ledger lines and sum exactly to the cash movement.
     Inside debt relief the charges freeze with everything else: no
     new credit runs there, and the relief block's one-month
     tolerance is not a priced facility. The savings buffer above
     already pulled savings before cash went negative, so a charge
     here means savings could not cover the month. */
  {
    const owedBefore = Math.max(0, Number(S.money.overdraftChargesOwed) || 0);
    if (S.money.cash >= 0) S.money.overdraftChargesOwed = 0;
    else if (owedBefore > -S.money.cash) S.money.overdraftChargesOwed = Math.round(-S.money.cash);
    if (S.money.cash < 0 && S.year > (S.money.bankruptUntilYear ?? -1)) {
      const q = overdraftQuote(S);
      const overdrawn = -S.money.cash;
      /* Weak29-D: arranged part at the agreed rate, no fee inside the
         limit; unarranged part at the weak10 rate plus bounded fee.
         With no arrangement this is exactly the old charge. */
      const charge = overdraftChargeFor(S, overdrawn);
      const interest = charge.interest;
      const fee = charge.fee;
      if (charge.arrangedInterest > 0) walletMove(S, -charge.arrangedInterest, `Arranged overdraft interest (modelled ${(charge.arrangedRate * 100).toFixed(1)}% a year on ${formatMoney(charge.arrangedUsed, S.country)} used) (${S.month}/${S.year})`, 'bank');
      if (charge.unarrangedInterest > 0) walletMove(S, -charge.unarrangedInterest, charge.arrangedUsed > 0 ? `Unarranged overdraft interest (modelled ${(q.annualRate * 100).toFixed(1)}% a year past your agreed limit) (${S.month}/${S.year})` : `Overdraft interest (modelled ${(q.annualRate * 100).toFixed(1)}% a year) (${S.month}/${S.year})`, 'bank');
      if (fee > 0) walletMove(S, -fee, `Overdraft fee (modelled) (${S.month}/${S.year})`, 'bank');
      if (interest + fee > 0) {
        S.money.overdraftChargesOwed = Math.max(0, Number(S.money.overdraftChargesOwed) || 0) + interest + fee;
        summary.overdraftCharge = { interest, fee, annualRate: q.annualRate, arrangedUsed: charge.arrangedUsed, unarranged: charge.unarranged, modelled: true };
        recordJournalCapped(S, 'overdraft_charge', [
          `Your cash is ${formatMoney(-S.money.cash, S.country)} below zero, and the overdraft is not free: interest at ${(q.annualRate * 100).toFixed(1)}% a year${fee > 0 ? ` plus a ${formatMoney(fee, S.country)} monthly fee` : ''} was charged this month. Clear it, or deep months in the red become a collections plan.`,
          `Still overdrawn by ${formatMoney(-S.money.cash, S.country)}: overdraft interest at ${(q.annualRate * 100).toFixed(1)}% a year${fee > 0 ? ` and the ${formatMoney(fee, S.country)} fee` : ''} landed again. Earning or selling something is what stops it.`,
        ], 'money', 3);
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
      /* Weak11-D: the warning names the court and the months left
         before the lease is lost, in the country's own eviction
         law, while there is still time to pay the arrears. */
      if (S.money.missedRentMonths < 3) {
        const law = evictionLawFor(S.country, S.year);
        const left = 3 - S.money.missedRentMonths;
        recordJournalCapped(S, 'evict_warning', [`Rent is ${S.money.missedRentMonths} month${S.money.missedRentMonths === 1 ? '' : 's'} unpaid at ${S.housing.currentHomeName}. ${left} more missed month${left === 1 ? '' : 's'} and your landlord can end the lease through ${law.court}. Paying the arrears stops it.`], 'money', 3);
      }
      if (S.money.missedRentMonths >= 3) {
        S.money.missedRentMonths = 0;
        const oldHome = S.housing.currentHomeName;
        closePlayerLease(S,{disputed:true});
        S.housing.evictionCount = (Number(S.housing.evictionCount) || 0) + 1;
        const again = S.housing.evictionCount > 1;
        S.housing.lastEviction = { year: S.year, month: S.month, from: oldHome, again };
        /* The lost lease is not still the current home: a stale id
           made every home reader resolve the evicted flat. */
        S.housing.currentHomeId = null;
        S.housing.currentHomeUnitId = null;
        const parentAliveHome = !!(S.people[S.relations.fatherId]?.alive || S.people[S.relations.motherId]?.alive);
        if (S.country === S.homeCountry && parentAliveHome) {
          S.housing.mode = 'parents';
          S.housing.currentHomeName = 'Family Home (After Forcing out)';
          S.housing.monthlyRent = 0;
          recordJournalCapped(S, again ? 'evict_again_lease' : 'evict_first_lease', again ? [`Three more months of unpaid rent, and you lost the lease at ${oldHome}. You went back to family again.`, `Another lease gone for unpaid rent. Family took you back in.`, `The rent was missed again and the lease at ${oldHome} ended.`] : [`After 3 months of unpaid rent, your landlord terminated your lease at ${oldHome}. You packed up and moved back in with family.`], 'money', again ? 3 : 99);
        } else if (S.country === S.homeCountry && !parentAliveHome) {
          /* Weak27-C: no living parent means no family home to fall
             back to; the shelter / social route is the way back. */
          S.housing.mode = 'homeless';
          S.housing.currentHomeName = 'No home after forcing out';
          S.housing.monthlyRent = 0;
          recordJournalCapped(S, 'evict_no_family', [`After 3 months of unpaid rent, your landlord terminated your lease at ${oldHome}. With no parent alive to take you in, you have no home now; the shelter and social housing routes are on the Home tab.`], 'money', 99);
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

    /* Slice C: deep insolvency resolves. Consecutive severe months are
       counted on the money record; the card returns (recurring, so caps
       cannot silence it), and after COURT_PLAN_SEVERE_MONTHS (24, the
       figure the card promises) below the line a
       court-ordered collections plan bites whether declined or not.
       Secured debts and assets are never erased by any of this. */
    const severeThreshold = -eraLocalCost(cObj.monthlyBasket2026.rentStandard * 4, S.country, S.year);
    if (S.money.cash <= severeThreshold) {
      S.money.insolventMonths = (S.money.insolventMonths || 0) + 1;
      if (S.money.insolventMonths >= COURT_PLAN_SEVERE_MONTHS) {
        applyCollectionsPlan(S, { courtOrdered: true });
      } else if (S.year > S.money.bankruptUntilYear && (S.cooldowns.formal_bankruptcy_filing||0)<=S.turn) {
        queueScene(S, buildInsolvencyScene(S));
      }
    } else {
      S.money.insolventMonths = 0;
    }
  } else {
    S.money.missedRentMonths = 0;
    if (S.legal.travelBanInCountry === S.country && S.money.loans.length === 0) {
      S.legal.travelBanInCountry = null;
    }
    /* Six-lives: the score must recover once the debt is gone. It only
       rose +8 each December, so a cleared collections plan left the
       score buried for decades. A clean month (cash not negative, no
       collections or arrears standing) rebuilds +3 toward 740; inside
       a debt-relief block it rebuilds +1. On-time payments still add
       their own rises on top. */
    {
      const dirty = (S.money.loans || []).some(l => (Number(l.balance) || 0) > 0 && (l.inCollections || (Number(l.missedMonths) || 0) > 0));
      const scoreNow = Number(S.money.creditScore) || 600;
      if (!dirty && scoreNow < 740) {
        const step = S.year > S.money.bankruptUntilYear ? 3 : 1;
        adjustCreditScore(S, Math.min(step, 740 - scoreNow));
      }
    }
  }

  /* Weak28-D: income payment order / discharge tick. */
  tickDebtReliefMonth(S);
  /* Weak37-B: disputes, breathing end, enforcement ladder,
     guarantor call, hire-purchase/logbook repossession. */
  tickCreditEnforcementMonth(S);

  /* Recovery, the other half of the floor: with no standing hardship this
     month (not in the red, no arrears, no crowding, not going without),
     happiness drifts back up 2 a month toward a resting 50, the mirror of
     stress easing toward 40 above. A loss or a bad year is not permanent
     just because the player cannot afford to buy the lift back. */
  const resting = happinessRestingFor(S);
  const goodLifeFloor = happinessFloorFor(S);
  if (S.player.age >= 18 && S.player.vitals.happiness < resting) {
    /* Recovery is faster the further below resting a stable life has
       fallen, and mild hardship (light crowding, cash negative beside
       savings) slows it instead of blocking it for years. */
    const gap = resting - S.player.vitals.happiness;
    let lift = 0;
    if (!hardshipThisMonth && S.money.cash >= 0 && !(summary.rentArrearsAdded > 0)) lift = gap > 25 ? 4 : 2;
    else if (goodLifeFloor > 0 && !(summary.rentArrearsAdded > 0)) lift = S.player.vitals.happiness < goodLifeFloor ? 3 : 1;
    else if (S.player.vitals.happiness < 20 && !hardshipThisMonth && S.money.cash >= 0 && !(summary.rentArrearsAdded > 0)) lift = 1; /* a settled life is never pinned at 0%; in hardship the floor holds and the screen says hard months are holding it down */
    if (lift > 0) S.player.vitals.happiness = Math.min(resting, clamp(S.player.vitals.happiness + lift));
  }
  /* The floor itself: a stable life knocked below it by events climbs back
     to it within the month, it does not live at 3%. */
  if (goodLifeFloor > 0 && S.player.vitals.happiness < goodLifeFloor && !(summary.rentArrearsAdded > 0)) {
    S.player.vitals.happiness = Math.min(goodLifeFloor, clamp(S.player.vitals.happiness + 4));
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
/* University pocket money is transport, food out and small things while the
   parents already pay fees and the home — not two-thirds of an adult food
   basket for a poor family, which paid 870 EGP a month at 19 and 1,050 at
   21 on top of everything else. Shares of the food basket by tier. */
const UNI_POCKET_SHARE = { struggling: 0.10, working: 0.15, middle: 0.35, upper_middle: 0.70, wealthy: 1.40, very_wealthy: 1.40 };

/* What the living parents actually bring in, in the player's money. Pocket
   money is capped by it, so a father losing his job cuts the allowance
   instead of inflation raising it through the job loss. */
export function parentsMonthlyIncomeLocal(S) {
  return [S.relations?.fatherId, S.relations?.motherId]
    .map(id => S.people?.[id])
    .filter(p => p && p.alive)
    .reduce((n, p) => n + convertCurrency(
      Math.max(0, Number(p.career?.monthlyIncomeNative) || 0) + Math.max(0, Number(p.career?.holdingsIncomeLocal) || 0),
      p.residenceCountry || S.country, S.country, S.year), 0);
}
function pocketCappedByIncome(S, basketAmount, incomeShare) {
  const income = parentsMonthlyIncomeLocal(S);
  if (!(income > 0)) return 0;
  return Math.max(0, Math.min(basketAmount, Math.round(income * incomeShare)));
}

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
  const basket = eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * share, S.country, S.year);
  return pocketCappedByIncome(S, basket, 0.03);
}

export function universityPocketMoneyMonthly(S) {
  if (!S || !S.player) return 0;
  const dad = S.relations?.fatherId ? S.people[S.relations.fatherId] : null;
  const mom = S.relations?.motherId ? S.people[S.relations.motherId] : null;
  if (!((dad && dad.alive) || (mom && mom.alive))) return 0;
  if (hasFortune(S)) {
    /* Two-lives Slice C: the child allowance ends at 18, so a fortune
       student got no pocket money at all. University pocket money is its
       own capped amount: the smaller of a quarter of the allowance cap
       and 1.4 adult food baskets, while fees and the home are paid. */
    const basketCap = eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * 1.4, S.country, S.year);
    return Math.max(0, Math.round(Math.min(allowanceCapMonthly(S, S.familyTier) * 0.25, basketCap)));
  }
  const share = UNI_POCKET_SHARE[S.familyTier] ?? 0.35;
  const basket = eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * share, S.country, S.year);
  return pocketCappedByIncome(S, basket, 0.06);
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
  const sourceNote = CHILDCARE_SOURCE_NOTE[S?.country] || 'a modelled typical cost, no country source read';
  if (!S || !S.player || !S.career?.employed || !S.career?.job) return { total: 0, kids: 0, sourceNote };
  /* Weak16-A: the FIRST co-resident spouse decided cover, so a working
     first wife billed full nursery while a second wife was home with the
     children. Any co-resident spouse out of work covers care. */
  const spouses = (S.relations?.spouseIds || [])
    .map(id => S.people?.[id])
    .filter(sp => sp && sp.alive && sp.relationshipProgress?.stage !== 'separated' && (sp.residenceCountry || S.country) === S.country);
  if (spouses.some(sp => !(Number(sp.career?.monthlyIncomeNative) > 0))) return { total: 0, kids: 0, sourceNote };
  /* A month of parental leave is a month at home: the bill does not
     charge for care the parent on leave is giving. */
  const leavePeriod = S.career.job.actionState?.parentalLeavePeriod;
  if (leavePeriod === S.year * 12 + S.month) return { total: 0, kids: 0, sourceNote };
  const allKids = (S.relations?.childIds || []).filter(id => {
    const c = S.people?.[id];
    return c && c.alive && c.age < 6 && (c.residenceCountry || S.country) === S.country;
  });
  /* A paid nursery place for this year already bought this care: the
     monthly bill charged for it a second time. */
  /* Weak37-C: a chosen childminder already buys this child's
     care, exactly as a paid nursery place does. */
  const kids = allKids.filter(id => S.people[id].nursery?.year !== S.year && !hasChildminder(S, id));
  const coveredKids = allKids.length - kids.length;
  if (!kids.length) return { total: 0, kids: 0, coveredKids, sourceNote };
  const per = childcareAnchorLocal(S.country, S.year);
  /* Weak15-D: nursery follows the nights the child is actually here
     and the days the parents actually work. Weak16-A: any recorded
     employment fraction counts, not only the one 0.45 shape, and a
     part-time spouse's fraction caps the care that must be bought. */
  const fracOf = job => {
    const f = Number(job?.employmentFraction);
    return Number.isFinite(f) && f > 0 ? Math.min(1, f) : 1;
  };
  const spouseFracs = spouses.map(sp => fracOf(sp.career)).filter(f => f < 1);
  const frac = Math.min(fracOf(S.career.job), ...(spouseFracs.length ? spouseFracs : [1]));
  const equivalents = kids.reduce((n, id) => {
    const c = S.people[id];
    if (!c.custody) return n + 1;
    const other = c.custody.otherParentId ? S.people[c.custody.otherParentId] : null;
    if (other && !other.alive) return n + 1;
    return n + Math.max(0, Math.min(14, c.custody.playerNightsPer14 || 0)) / 14;
  }, 0);
  return { total: Math.round(per * equivalents * frac), kids: kids.length, coveredKids, per,
    sourceNote };
}
/* Two-lives Slice C (2026-12-18): allowance is spending money. A rich
   child's whole allowance used to sit untouched in cash because housing,
   food and school were covered, so a wealthy teenager reached 18 holding
   millions. What a child can keep in a year is capped at six adult food
   baskets; the rest is spent on clothes, transport and social life, named
   in the ledger. The allowance paid is unchanged; the cash kept is sane. */
export function childAllowanceKeptCapYearly(S) {
  return Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * 6, S.country, S.year));
}
function spendAllowanceExcess(S, annual) {
  const keptCap = childAllowanceKeptCapYearly(S);
  const spent = Math.max(0, Math.round(annual) - keptCap);
  if (spent > 0) {
    walletMove(S, -spent, 'Clothes, transport and social spending from your allowance', 'allowance');
    if (!S.money._allowanceSpendExplained) {
      S.money._allowanceSpendExplained = true;
      recordJournal(S, `Your allowance is spending money, not a salary. Most of it goes on clothes, transport and going out; what you can keep in a year is about ${formatMoney(keptCap, S.country)}.`, 'money');
    }
  }
  return spent;
}

export function settleChildAllowanceYear(S) {
  /* Weak14-A: one yearly allowance per year, on the record. The yearly
     turn calls this once, but nothing stopped a second call in the same
     year paying the whole year again (measured: three calls, three
     years of pocket money). The settled year is the guard. */
  if (S?.money && S.money._allowanceSettledYear === S.year) return 0;
  if (S && S.player && S.player.age >= 6 && S.player.age < 18 && hasFortune(S)) { const paid = payFamilyAllowanceYear(S); if (paid != null) { if (paid > 0) S.money._allowanceSettledYear = S.year; spendAllowanceExcess(S, paid); return paid; } }
  const monthly = childPocketMoneyMonthly(S);
  if (monthly <= 0) return 0;
  S.money._allowanceSettledYear = S.year;
  const annual = Math.round(monthly * 12);
  walletMove(S, annual, `Pocket money from ${parentsWording(S)} (${formatMoney(monthly, S.country)}/month × 12)`, 'allowance');
  spendAllowanceExcess(S, annual);
  if (!S.money._allowanceExplained) {
    S.money._allowanceExplained = true;
    const tierLabel = (FAMILY_TIERS[S.familyTier]?.birth || 'your family');
    recordJournal(S, `${parentsSubjectVerb(S, 'give', 'gives').replace(/^your/, 'Your').replace(/^the family/, 'The family')} you ${formatMoney(monthly, S.country)} a month as pocket money. That is what ${tierLabel} can give, and it rises if the family does better. It is yours to spend or save; housing, food and school are still covered for you.`, 'money');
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
    !String(it.id).endsWith('_sig') && shopAvailableIn(it, year)
    && brandStockedIn(it.brand, S?.country, year) && predicate(it));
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
  /* A dated model does not hold its launch price beside its successor:
     each year past launch it is last year's model, priced down toward a
     clearance floor. Timeless rows keep their price. */
  if (!item.timeless && typeof item.yearFrom === 'number' && S.year > item.yearFrom)
    usd *= Math.max(0.35, Math.pow(0.82, S.year - item.yearFrom));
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
    /* Weak14-B: a second-hand buy resells below what was paid, like a
       new one (it used to resell at the full second-hand price, a
       free refund), and owned things are never silently deleted to
       make room: the old 60-item truncation dropped the oldest
       possessions with no record. */
    valueLocal: Math.round(priceLocal * 0.6),
    appreciates: !!item.appreciates
  });
  return { ok: true, priceLocal, item, msg: `Bought ${itemLabel} for ${formatMoney(priceLocal, S.country)}.` };
}

/* ============================================================================
   DIRECT PLAYER FINANCIAL, GOLD, REAL ESTATE & VEHICLE ACTIONS
   ========================================================================== */

/* What the 50% deposit button moves: half the cash, whole units. No raw minimum: the button works for any amount of at least 1 unit. */
export function halfDepositAmount(S) { return Math.max(0, Math.floor((Number(S.money.cash) || 0) * 0.5)); }
export function depositToSavings(S, amount) {
  const amt = Math.floor(Number(amount) || 0);
  if (amt <= 0 || S.money.cash < amt) return { ok: false, msg: 'Insufficient cash.' };
  walletMove(S, -amt, `Deposited into ${S.money.bankName || 'bank'} savings`, 'bank');
  moveBalance(S, 'savings', amt, `Deposited into ${S.money.bankName || 'bank'} savings`, 'bank');
  // v2.7 savings provenance: the Banks tab shows where the balance came from.
  S.money.savingsDepositsTotal = Math.round(((Number(S.money.savingsDepositsTotal) || 0) + amt) * 100) / 100;
  return { ok: true, msg: `Deposited ${formatMoney(amt, S.country)}.` };
}

export function withdrawFromSavings(S, amount) {
  /* Exact cents: flooring left 0.16 behind on withdraw-all. */
  const amt = Math.round((Number(amount) || 0) * 100) / 100;
  if (amt <= 0 || S.money.savings < amt) return { ok: false, msg: 'Insufficient savings balance.' };
  moveBalance(S, 'savings', -amt, `Withdrew from ${S.money.bankName || 'bank'} savings`, 'bank');
  walletMove(S, amt, `Withdrew from ${S.money.bankName || 'bank'} savings`, 'bank');
  S.money.savingsWithdrawalsTotal = Math.round(((Number(S.money.savingsWithdrawalsTotal) || 0) + amt) * 100) / 100;
  return { ok: true, msg: `Withdrew ${formatMoney(amt, S.country)}.` };
}

export function buyBankCertificate(S, amount, termYears = 1) {
  const amt = Math.floor(Number(amount) || 0);
  if(!Number.isInteger(termYears)||termYears<1||termYears>10)return{ok:false,msg:'Certificate term must be1to10whole years.'};
  if (!hasValidResidenceForBanking(S)) return { ok: false, msg: 'Opening a new bank product requires a valid residence status. Regularise your visa first.' };
  if (amt <= 0 || S.money.cash < amt) return { ok: false, msg: 'Insufficient cash for certificate.' };
  /* v2.15 W4 — a certificate opened while a world event is moving rates
     pays that moved rate for its whole term (the rate is locked at
     opening, like a real certificate). v2.48 — opened at YOUR bank, so
     its generosity factor prices it. Weak5-D: booked at exactly
     bankEffectiveCdRate, the figure the Lock button quotes. */
  const annualRate = Math.max(0.001, Number(bankEffectiveCdRate(S, termYears).toFixed(4)));
  { const paid = purchase(S, amt, `Opened ${termYears}-Year Bank Certificate (${(annualRate * 100).toFixed(1)}% APY)`, 'cash', { category: 'bank' }); if (!paid.ok) return paid; }
  S.money.certificates.push({
    id: nextId(S, 'cd'),
    bankName: S.money.bankName || 'National Bank',
    principal: amt,
    annualRate,
    openedYear: S.year,
    openedMonth: S.month,
    maturityYear: S.year + termYears,
    maturityMonth: S.month,
    country: S.country
  });
  recordJournal(S, `Locked ${formatMoney(amt, S.country)} in a ${termYears}-year ${S.money.bankName || 'bank'} certificate yielding ${(annualRate * 100).toFixed(1)}%/yr paid monthly.`, 'money');
  return { ok: true, msg: `Certificate opened at ${(annualRate * 100).toFixed(1)}%/yr.` };
}

/* Weak7-A: gold is priced to the piastre/cent, not rounded to whole
   pounds. In 1965 Egypt 10g cost 4 EGP rounded and sold back for 4 —
   the dealer's 1.5% spread rounded away to nothing. Buy and sell
   quotes below are fractional (two decimals), the button prints the
   quote, and the charge/payout is the quote exactly. */
const round2 = n => Math.round(n * 100) / 100;
export function goldBuyQuote(S, grams) {
  const g = Number(grams) || 0;
  const pricePerG = goldPricePerGram(S.country, S.year, 21);
  return { grams: g, pricePerG, total: round2(g * pricePerG) };
}
export function buyGold21k(S, grams) {
  const g=Number(grams);
  if(!Number.isSafeInteger(g)||g<=0)return{ok:false,msg:'Enter a positive whole number of grams.'};
  const { pricePerG, total: totalCost } = goldBuyQuote(S, g);
  if (!(totalCost > 0) || S.money.cash < totalCost) return { ok: false, msg: `Need ${formatMoney(totalCost, S.country)} for ${g}g of 21K gold.` };
  walletMove(S, -totalCost, `Purchased ${g}g of 21K gold (${formatMoney(pricePerG, S.country)}/g)`, 'investment');
  S.money.goldGrams21k = Math.round((goldGramsHeld(S) + g) * 10) / 10;
  /* Weak29-A: the basis record, so a later sale taxes the real gain.
     Grams that arrived another way (shabka, an old save) carry no
     basis and are not taxed on an invented gain. */
  S.money.goldBasisGrams = Math.round(((Number(S.money.goldBasisGrams) || 0) + g) * 10) / 10;
  S.money.goldBasisLocal = round2((Number(S.money.goldBasisLocal) || 0) + totalCost);
  recordJournal(S, `Bought ${g}g of 21K gold for ${formatMoney(totalCost, S.country)} as an inflation & currency hedge.`, 'money');
  return { ok: true, msg: `Bought ${g}g 21K gold.` };
}

/* One gold record: S.money.goldGrams21k, kept to a tenth of a gram
   (shabka arrives in tenths). Every screen reads that record, and the
   sale quote below is the exact amount the sale pays. */
export function goldGramsHeld(S) { return Math.round((Number(S.money.goldGrams21k) || 0) * 10) / 10; }
export function goldSaleQuote(S, grams) {
  const g = Math.round((Number(grams) || 0) * 10) / 10;
  const pricePerG = goldPricePerGram(S.country, S.year, 21);
  const gross = round2(g * pricePerG);
  /* The spread survives rounding and a sale can never print: proceeds
     sit at least one piastre/cent under the gross whenever the gross
     can carry it. */
  const grossProceeds = gross > 0.01 ? Math.min(round2(gross * 0.985), round2(gross - 0.01)) : 0;
  /* Weak29-A: capital gains tax on the gain over what the grams with a
     recorded basis cost, inside the quote, so the button prints what
     lands. Grams with no recorded basis pay none. */
  const basisGrams = Math.min(g, Math.max(0, Number(S.money?.goldBasisGrams) || 0));
  const basisShare = basisGrams > 0 && Number(S.money?.goldBasisGrams) > 0
    ? round2((Number(S.money.goldBasisLocal) || 0) * basisGrams / Number(S.money.goldBasisGrams)) : 0;
  const gainLocal = basisGrams > 0 ? round2(grossProceeds * basisGrams / Math.max(g, 0.1) - basisShare) : 0;
  const cgt = basisGrams > 0
    ? capitalGainsQuote(S, { country: S.country, gainLocal }) : null;
  const capitalGainsTax = cgt ? cgt.taxLocal : 0;
  const proceeds = round2(grossProceeds - capitalGainsTax);
  return { grams: g, pricePerG, gross, spread: round2(gross - grossProceeds),
    grossProceeds, capitalGainsTax, gainLocal, basisGrams, basisShare, proceeds };
}
export function sellGold21k(S, grams) {
  const asked = Math.round((Number(grams) || 0) * 10) / 10;
  if (!(asked > 0) || Math.abs(asked - Number(grams)) > 1e-9) return { ok: false, msg: 'Enter an amount of grams to sell, to a tenth of a gram.' };
  const q = goldSaleQuote(S, grams);
  const g = q.grams;
  if (g > goldGramsHeld(S)) return { ok: false, msg: 'Not enough gold for this order.' };
  const { pricePerG, proceeds } = q; // 1.5% dealer spread, in the quote the button printed
  S.money.goldGrams21k = Math.round((goldGramsHeld(S) - g) * 10) / 10;
  if (q.basisGrams > 0) {
    settleCapitalGain(S, { country: S.country, gainLocal: q.gainLocal });
    S.money.goldBasisGrams = Math.round(Math.max(0, (Number(S.money.goldBasisGrams) || 0) - q.basisGrams) * 10) / 10;
    S.money.goldBasisLocal = round2(Math.max(0, (Number(S.money.goldBasisLocal) || 0) - q.basisShare));
  }
  walletMove(S, proceeds, `Sold ${g}g of 21K gold`, 'investment');
  const taxNote = q.capitalGainsTax > 0 ? ` Capital gains tax of ${formatMoney(q.capitalGainsTax, S.country)} came off the gain (modelled).` : '';
  recordJournal(S, `Sold ${g}g of 21K gold at ${formatMoney(pricePerG, S.country)}/g less the dealer's 1.5% spread, for ${formatMoney(proceeds, S.country)}.${taxNote}`, 'money');
  return { ok: true, msg: `Sold ${g}g for ${formatMoney(proceeds, S.country)}.${taxNote}` };
}

/* v2.12 — the gates every personal loan passes (staff or standard): the
   bank checks age, residence, bankruptcy, credit score and the active-loan
   cap. Returns an error message or null. */
export function personalLoanGates(S) {
  if (S.player.age < 21) return 'Must be at least 21 for bank credit.';
  if (!hasValidResidenceForBanking(S)) return 'New bank credit requires a valid residence status. Regularise your visa first.';
  if (S.year <= S.money.bankruptUntilYear||S.money.creditBlocked) return `Debt-relief/credit block stops new credit until ${S.money.bankruptUntilYear}.`;
  if ((S.money.loans||[]).some(l=>l.inCollections)) return 'A loan is in collections. No new borrowing until it is cleared.';
  if ((S.money.loans||[]).some(l=>l.missedMonths>0)) return 'A loan payment is in arrears. Catch up before borrowing again.';
  const now=S.year*12+S.month;
  if (S.money.lastPersonalLoanAbs!=null&&now-S.money.lastPersonalLoanAbs<6) { const wait=6-(now-S.money.lastPersonalLoanAbs); return `Estimated cooling-off: wait ${wait} more month${wait===1?'':'s'} between personal loans.`; }
  if (S.rules?.creditLimit&&Number(S.money.creditCap)>0&&S.money.cash<=-Number(S.money.creditCap)+0.5) return 'You are at your credit limit. No new borrowing until cash is back above it.';
  if (S.money.cash<0) return `Cash is ${formatMoney(S.money.cash,S.country)}. Clear the overdraft before new borrowing.`;
  if (creditScore(S) < 560) return `Credit score (${creditScore(S)}) is too low for approval.`;
  if (S.money.loans.filter(l=>!['student'].includes(l.narrativeKind)).length >= 2) return 'Maximum active personal loans reached.';
  return null;
}
export function personalLoanAffordability(S,monthlyPayment){
 const gross=Math.max(0,Number(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal)||0);
 const net=Math.round(computeMonthlyNetPay(gross,S.country,S.year,true).net+creatorIncomeCountedLocal(S));
 const essentials=Math.round(livingBasketBreakdown(S,'modest').total);
 const rent=S.housing?.mode==='rent'?Math.round(Number(S.housing.monthlyRent)||0):0;
 const already=(S.money.loans||[]).reduce((n,l)=>n+Math.round(convertCurrency(Number(l.monthlyPayment)||0,l.country||S.country,S.country,S.year)),0); /* Weak9-C: converted, not relabelled */
 const residual=net-essentials-rent-already-Math.round(monthlyPayment);
 const liquid=Math.max(0,S.money.cash)+Math.max(0,S.money.savings||0);
 return {ok:residual>=0||liquid>=Math.round(monthlyPayment)*12,net,essentials,rent,already,residual,liquid};
}

/* v381 - one payment formula for the quote and the booking, so the number the
   Borrow card shows is the number the loan record is booked at. */
export function loanMonthlyPayment(amt, annualRate, years) {
  const months = years * 12;
  const r = annualRate / 12;
  return Math.max(1, Math.ceil(r === 0 ? amt / months : (amt * r) / (1 - Math.pow(1 + r, -months))));
}
/* v381 - the personal-loan rate for this year, moved by any world event active
   now. takePersonalLoan prices at exactly this rate. Weak5-D: floored
   1.5pp over the best certificate rate in the country (bestBankCdRate),
   so borrowing then switching banks to lock a certificate can never
   pocket a spread; where the old anchor + 5.5pp already prices over
   that floor, the rate is unchanged. Weak9-E: the score priced nothing
   — a 580 borrower paid a 850 borrower's rate, the score only gated
   approval. A weaker score now pays for its risk: +1pp per 100 points
   under the 680 a new life starts with, capped at +3pp. At or over
   680 the quoted rate is exactly what it was, so no existing quote
   moves and the arbitrage floor still binds underneath. */
export function personalLoanRate(S) {
  const rates = eraDepositRates(S.country, S.year);
  /* Weak9-C: the rate is priced for the borrower, not flat by country.
     700 is the pivot; roughly 2 points of APR per 100 score points,
     clamped to -2/+2.8. The Bank tab quotes this function and the
     booking charges it, so quote and charge move together. */
  const scoreSpread = Math.max(-0.02, Math.min(0.028, (700 - (creditScore(S) || 650)) * 0.0002));
  const anchored = rates.cd1Yr + 0.055 + scoreSpread + worldEventEffects(S, S.country).rateShift;
  /* Rounded up so the floor over the best certificate survives rounding. */
  return Math.ceil(Math.max(anchored, bestBankCdRate(S) + 0.015) * 10000) / 10000;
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
  /* Weak9-C: owed is converted into the player's money before it is
     read against a ceiling in the player's money. */
  const owed = (S?.money?.loans || []).reduce((a, l) => a + convertCurrency(Number(l.balance) || 0, l.country || S.country, S.country, S.year), 0);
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
  const afford=personalLoanAffordability(S,monthlyPayment);
  if(!afford.ok)return {ok:false,msg:`The bank said no: ${formatMoney(monthlyPayment,S.country)} a month on net income ${formatMoney(afford.net,S.country)}, essentials ${formatMoney(afford.essentials,S.country)}${afford.rent?`, rent ${formatMoney(afford.rent,S.country)}`:''} leaves ${formatMoney(afford.residual,S.country)} a month (estimated residual-budget test).`};

  S.money.loans.push({
    id: nextId(S, 'loan'),
    label: `${label} (${years}y)`,
    balance: amt,
    monthlyPayment,
    annualRate,
    remainingMonths: months,
    amortizedTerm:true,
    country: S.country,
    missedMonths: 0,
    takenAbs: S.year * 12 + S.month /* Weak28-D: recent-debt guard for debt relief */
  });
  S.money.lastPersonalLoanAbs=S.year*12+S.month;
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
  /* The standard rate is personalLoanRate itself (deposit anchor +
     margin + world-event shift): without the shift an Egyptian
     staff rate floored over the certificate rate read as above
     standard and the perk refused itself. */
  const standardRate = personalLoanRate(S);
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
  const monthlyRent = Math.round(eraLocalRentCost(item.monthlyRent2026, S.country, S.year) * worldEventEffects(S, S.country).housePrice);
  // New explicit leases: one setup fee, one refundable deposit, one rent reserve.
  const moveInFee = monthlyRent, deposit = monthlyRent, reserve = monthlyRent;
  return { monthlyRent, moveInFee, deposit, reserve, dueOnSigning: moveInFee + deposit, cashRequired: moveInFee + deposit + reserve };
}

export function rentHousingUnit(S, catalogId) {
  const kind = S.legal.residency.kind;
  if ((kind === 'grace_period' || kind === 'undocumented') && !S.legal.citizenships.includes(S.country)) {
    return { ok: false, msg: 'Landlords here require a valid residence permit. Your status is expired, so no new lease can be signed until it is regularised.' };
  }
  const list = getHousingFor(S.country, S.year);
  const item = list.find(h => h.id === catalogId);
  if (!item) return { ok: false, msg: 'Property unavailable.' };

  const { monthlyRent, moveInFee, deposit, cashRequired } = rentalMoveInQuote(S, item);
  if ((S.housing.playerLease?.status === 'active' && S.housing.playerLease.homeId === item.id)
    || (S.housing.mode === 'rent' && S.housing.currentHomeId === item.id))
    return { ok: false, msg: `You already live in ${item.name} on this lease. Signing it again would charge a second deposit, so nothing was charged.` };
  /* The old deposit comes back on the same move, so it counts toward
     what signing needs: lease-to-lease is not refused for money the
     refund is about to return. */
  const refundComing = playerLeaseRefundPreview(S).refundedLocal;
  if (S.money.cash + refundComing < cashRequired) {
    return { ok: false, msg: `Need ${formatMoney(cashRequired, S.country)} cash: ${formatMoney(moveInFee, S.country)} non-refundable setup fee, one refundable deposit and one month rent reserve. Rent is billed on the next monthly turn.` };
  }

  closePlayerLease(S);
  walletMove(S, -moveInFee, `Non-refundable move-in fee for ${item.name}`, 'housing');
  walletMove(S,-deposit,`Refundable rental deposit for ${item.name}`,'housing');
  S.housing.playerLease={id:nextId(S,'lease'),homeId:item.id,name:item.name,country:S.country,deposit,status:'active',startedAt:S.year*12+S.month,landlord:`Landlord of ${item.name}`};
  S.housing.mode = 'rent';
  S.housing.currentHomeId = item.id;
  S.housing.currentHomeName = item.name;
  recordMoveInPlace(S, item.name, item.city, item.district || districtFromHomeName(item.name, item.city));
  S.housing.monthlyRent = monthlyRent;
  S.housing.rentIndexedYear = S.year;
  S.housing.rentCountry = S.country;
  S.housing.landlordEntityId = null; /* a new lease, a new landlord */
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + item.happinessBoost);
  recordJournal(S, `Signed a lease on ${item.name} for ${formatMoney(monthlyRent, S.country)}/month.`, 'milestone');
  return { ok: true, msg: `Moved into ${item.name}!` };
}

/* Weak31-A: opts.finance 'murabaha' | 'musharaka' books Islamic home
   finance through the same deed core; opts.years picks the term. */
export function buyProperty(S, catalogId, countryId = S.country, useInstallments = false, moveIn = true, opts = {}) {
  const targetCountry = countryId || S.country;
  /* Review B: this route skipped the gates the compound route
     enforces — a 12-year-old could buy, and an Egyptian citizen
     bought a Saudi home the foreigner law reserves. Same gates,
     every route. */
  const ownBlock = propertyOwnershipBlock(S, targetCountry, null);
  if (ownBlock) return { ok: false, msg: ownBlock };
  const list = getHousingFor(targetCountry, S.year);
  const item = list.find(h => h.id === catalogId);
  if (!item) return { ok: false, msg: 'Property not found.' };

  /* v2.45: purchase prices scale with the BIS house-price factor (a 1989 UK
     home was ~20% of its 2026 price, not the CPI-implied ~35%).
     Weak9-D: rents ride the modelled rent factor (geometric mean of CPI
     and house prices, eraLocalRentCost), not CPI alone. */
  const nativePrice = Math.round(eraLocalHouseCost(item.price2026, targetCountry, S.year) * worldEventEffects(S, targetCountry).housePrice);
  const nativeRentYield = Math.round(eraLocalRentCost(item.monthlyRent2026, targetCountry, S.year) * worldEventEffects(S, targetCountry).housePrice);

  if (!useInstallments) {
    const costInPlayerLocal = Math.round(convertCurrency(nativePrice, targetCountry, S.country, S.year));
    return finalizePropertyPurchase(S, {
      catalogId: item.id,
      name: item.name,
      country: targetCountry,
      city: item.city,
      district: item.district || districtFromHomeName(item.name, item.city),
      tier: item.tier,
      rooms: item.rooms,
      /* The deed carries what the catalog says it is, so the elevation and
         the floor plan read the same shape the listing sold. */
      shape: shapeForKind(item.kind),
      areaM2: item.areaM2,
      nativeValue: nativePrice,
      nativeMonthlyRent: nativeRentYield,
      leaseYearsRemaining: item.leaseYearsRemaining || null, /* Weak30-D */
      downInPlayerLocal: costInPlayerLocal,
      happinessBoost: item.happinessBoost + 4
    }, null, { moveIn });
  }

  const islamicKind = ['murabaha', 'musharaka'].includes(opts.finance) ? opts.finance : null;
  if (islamicKind && item.offPlanAvailable)
    return { ok: false, msg: 'That home is sold on the builder\'s own instalment plan, not through a bank, so murabaha and musharaka are not offered on it. Nothing was bought and nothing was charged.' };
  if (islamicKind && !islamicOpen(S, targetCountry))
    return { ok: false, msg: `${islamicLockWords(S, targetCountry)} Nothing was bought and nothing was charged.` };
  const downPct = item.offPlanAvailable ? (item.downPaymentPct || 0.10) : 0.20;
  const years = islamicKind ? Math.max(5, Math.min(30, Math.round(opts.years) || 15))
    : item.offPlanAvailable ? (item.installmentYears || 7) : 15;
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
  let islamicQuote = null;
  if (islamicKind) {
    /* Weak31-A: priced by the one Islamic quote (profit/rent rate off
       this borrower's conventional rate plus the modelled spread, so
       the total sits above the conventional total it names). Egypt
       murabaha is open before the 2001 conventional mortgage law:
       the bank buys and resells, it does not lend. */
    islamicQuote = islamicHomeQuote(S, { kind: islamicKind, country: targetCountry,
      cashPriceNative: nativePrice, downNative: nativeDown, years });
    if (!islamicQuote.ok) return { ok: false, msg: islamicQuote.words };
    nativeMonthlyInst = islamicQuote.monthlyNative;
    nativeRemaining = islamicQuote.totalNative - nativeDown;
    planKind = `${years}-year ${islamicKind === 'musharaka' ? 'diminishing musharaka' : 'murabaha'} (modelled)`;
  } else if (item.offPlanAvailable) {
    /* Total repayments are the price at the term's modelled mark-up,
       less the down payment already paid — the compound plans'
       arithmetic, so both builder routes price credit the same. */
    const markup = developerPlanMarkup(years);
    nativeRemaining = Math.max(0, Math.round(nativePrice * markup) - nativeDown);
    nativeMonthlyInst = Math.round(nativeRemaining / months);
    planKind = `${years}-year developer Aqsat (modelled mark-up ${Math.round((markup - 1) * 100)}% over the cash price)`;
  } else if (targetCountry === 'egy' && S.year < 2001) {
    return { ok: false, msg: 'Egypt has no bank mortgage market before the 2001 mortgage law. Buy with cash or a builder instalment plan. Nothing was bought and nothing was charged.' };
  } else {
    /* Weak10-A: priced for this borrower (mortgageRateFor), and the
       approval below reads the monthly payment at that rate. */
    annualRate = mortgageRateFor(S, targetCountry);
    nativeMonthlyInst = monthlyMortgagePayment(nativePrice - nativeDown, years, annualRate);
    nativeRemaining = Math.round(nativeMonthlyInst * months);
    planKind = `${years}-year mortgage at ${(annualRate * 100).toFixed(1)}%/yr`;
  }
  /* No cash-only wall and no free credit either: the bank checks income
     and credit before a mortgage is signed. */
  const monthlyLocal = Math.round(convertCurrency(nativeMonthlyInst, targetCountry, S.country, S.year));
  let approval = bankLoanApproval(S, { monthlyLocal, amountLocal: Math.round(convertCurrency(nativePrice - nativeDown, targetCountry, S.country, S.year)) });
  if (!approval.ok && item.offPlanAvailable) {
    /* Same builder rule as the compound route: a developer plan is
       also affordable when money already held covers every remaining
       instalment after the down payment and closing costs. A bank
       mortgage keeps the bank's income rule either way. */
    const remainingInPlayer = Math.round(convertCurrency(nativeRemaining, targetCountry, S.country, S.year));
    const closingInPlayer = Math.round(convertCurrency(closingCostsQuote(S, nativePrice, targetCountry).native, targetCountry, S.country, S.year));
    const heldAfterFirst = (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) - downInPlayerLocal - closingInPlayer;
    if (heldAfterFirst >= remainingInPlayer && S.year > S.money.bankruptUntilYear) {
      approval = { ...approval, ok: true, msg: `The builder accepted it: the money you hold covers the ${formatMoney(remainingInPlayer, S.country)} of instalments left after the first payment.` };
    }
  }
  if (!approval.ok) return { ok: false, msg: approval.msg, approval };
  return finalizePropertyPurchase(S, {
    catalogId: item.id,
    name: item.name,
    country: targetCountry,
    city: item.city,
    district: item.district || districtFromHomeName(item.name, item.city),
    tier: item.tier,
    rooms: item.rooms,
    shape: shapeForKind(item.kind),
    areaM2: item.areaM2,
    nativeValue: nativePrice,
    nativeMonthlyRent: nativeRentYield,
    leaseYearsRemaining: item.leaseYearsRemaining || null, /* Weak30-D */
    downInPlayerLocal,
    happinessBoost: item.happinessBoost + 4
  }, islamicQuote ? islamicHomePlan(S, islamicQuote, approval)
    : { months, nativeRemaining, nativeMonthlyInst, planKind, annualRate, approval, bankKind: item.offPlanAvailable ? 'developer' : 'mortgage', lender: item.offPlanAvailable ? 'Developer' : 'Bank',
    /* Weak7-E: this route never passed markupShare, so the deed read
       the whole instalment total (future interest included) as
       principal: net-worth equity understated and early repayment
       saved no interest. Same share the compound route discloses:
       (total repayments - principal borrowed) / total repayments. */
    markupShare: nativeRemaining > 0 ? Math.min(0.9, Math.max(0, (nativeRemaining - (nativePrice - nativeDown)) / nativeRemaining)) : 0 }, { moveIn });
}

export function moveIntoOwnedProperty(S, propId) {
  migrateBuildingUnits(S);
  const prop = S.housing.properties.find(p => p.id === propId);
  if (prop?.units?.length) return { ok: false, msg: 'That is a building of flats. Open it and move into the flat you want; the others stay yours to let or sell.' };
  if (!prop || prop.country !== S.country) return { ok: false, msg: 'Property is in another country.' };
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
  S.housing.mode = 'owned';
  S.housing.currentHomeId = prop.id;
  S.housing.currentHomeName = prop.name;
  recordMoveInPlace(S, prop.name, prop.city, prop.district);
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
  prop.rentedOut = !prop.rentedOut;
  /* v2.15 W1 — listing it finds a named tenant at once (deposit
     posted now, at the player's own action); taking it off the
     market ends the tenancy and settles the deposit. */
  if (prop.rentedOut && prop.tenantMode !== 'short_term') {
    const found = findTenant(S, prop, { postNow: true });
    return { ok: true, msg: `Listed ${prop.name} for tenant rental income. ${found.msg}` };
  }
  if (!prop.rentedOut && prop.landlord && prop.landlord.tenant) {
    /* Taking it off the market is the stop path: teardown now, as
       stopUnitLease. Notice is "End the contract", a separate action. */
    const ended = endTenancy(S, prop, 'you stopped the rent');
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

/* Full review A: a modest car, priced for real. The cheapest car on
   sale this year, at the same price buyVehicle charges, plus
   registration. The spouse-wants-a-car card quotes this figure and
   the buy-outright choice charges it through the one purchase core,
   so the car registers in the garage like any bought car. */
export function modestCarQuote(S) {
  const avail = getCarsForYear(S.year);
  let best = null;
  for (const item of avail) {
    const localPrice = Math.round(convertCurrency(item.priceUsd2026, 'usa', S.country, S.year));
    const isLuxuryNonEv = item.tier === 'luxury' || item.tier === 'executive';
    const fullPrice = Math.round(localPrice * carImportDutyMult(S, isLuxuryNonEv));
    if (!(fullPrice > 0)) continue;
    if (!best || fullPrice < best.fullPrice) {
      best = { item, fullPrice,
        monthlyUpkeep: carUpkeepQuoteLocal(S, item.monthlyUpkeepUsd2026),
        registrationFee: carRegistrationQuote(S, fullPrice).feeLocal };
    }
  }
  if (!best) return null;
  return { ...best, cashTotal: best.fullPrice + best.registrationFee, name: best.item.name };
}

export function buyModestCarOutright(S) {
  const q = modestCarQuote(S);
  if (!q) return { ok: false, msg: 'No car is on sale this year.' };
  if ((Number(S.money?.cash) || 0) < q.cashTotal) {
    return { ok: false, msg: `Need ${formatMoney(q.cashTotal, S.country)} in cash for a ${q.name} with registration.` };
  }
  return finalizeCarPurchase(S, {
    catalogId: q.item.id, name: q.item.name, tier: q.item.tier, body: q.item.body,
    fullPrice: q.fullPrice, monthlyUpkeep: q.monthlyUpkeep,
    happinessBoost: q.item.prestige >= 8 ? 8 : 4
  }, { useAutoLoan: false });
}

export function buyVehicle(S, carCatalogId, opts = {}) {
  if (S.player.age < 18) return { ok: false, msg: 'Must be 18+ to purchase and register a car.' };
  const avail = getCarsForYear(S.year);
  const carItem = avail.find(c => c.id === carCatalogId);
  if (!carItem) return { ok: false, msg: 'Model not sold in this era.' };
  if ((S.cars || []).some(c => c.catalogId === carItem.id && c.boughtYear === S.year && c.boughtMonth === S.month))
    return { ok: false, msg: `You already bought a ${carItem.name} this month. Nothing was charged again.` };

  const localPrice = Math.round(convertCurrency(carItem.priceUsd2026, 'usa', S.country, S.year));
  const isLuxuryNonEv = carItem.tier === 'luxury' || carItem.tier === 'executive';
  const finalPrice = Math.round(localPrice * carImportDutyMult(S, isLuxuryNonEv));
  const monthlyUpkeep = carUpkeepQuoteLocal(S, carItem.monthlyUpkeepUsd2026);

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
  if ((car.country || S.country) !== 'egy') return { ok: false, msg: 'Repair prices here are the Egyptian parts sheet only.' };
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
  if ((car.country || S.country) !== 'egy') return { ok: false, msg: 'Comprehensive cover here is priced for Egypt only.' };
  /* Weak15-B: the premium is 2.5% of the car's value, and the value
     is what the car is worth now — it was priced off the purchase
     price forever, so a ten-year-old car paid a new car's premium
     (and in an old era, a price from a different money). The card
     quotes this same figure. */
  const value = Math.max(0, Math.round(carValueInPlayerMoney(S, car) || Number(car.ledger && car.ledger.price) || 0));
  if (!value) return { ok: false, msg: `No value recorded for the ${car.name}, so its premium cannot be worked out.` };
  if (Number(car.insurance && car.insurance.paidYear) === Number(S.year)) return { ok: false, msg: `Cover for the ${car.name} is already paid for ${S.year}.` };
  const prem = comprehensivePremiumFor(value);
  const cash = Number(S.money?.cash) || 0;
  if (cash < prem.premium) return { ok: false, msg: `Comprehensive cover on the ${car.name} costs ${formatMoney(prem.premium, S.country)} and you have ${formatMoney(cash, S.country)} in cash.` };
  walletMove(S, -prem.premium, `Comprehensive cover, ${car.name}`, 'lifestyle');
  car.insurance = { comprehensive: true, paidYear: S.year, premium: prem.premium };
  recordJournal(S, `Paid ${formatMoney(prem.premium, S.country)} for comprehensive cover on your ${car.name} for ${S.year}. Damage to the car itself is covered this year, and the monthly comprehensive premium does not bill this car again.`, 'money');
  return { ok: true, msg: `Comprehensive cover paid on the ${car.name}: ${formatMoney(prem.premium, S.country)} for ${S.year}. Damage to the car itself is covered, and the monthly comprehensive premium does not bill this car again this year.` };
}

export function payCarService(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  if ((car.country || S.country) !== 'egy') return { ok: false, msg: 'Service prices here are the Egyptian dealer sheet only.' };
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
  if (Number(car.registration?.paidYear) === Number(S.year)) return { ok: false, msg: `Registration on the ${car.name} is already paid for ${S.year}. Nothing was charged again.` };
  /* Weak23-C: the purchase year is covered by the registration paid
     at the sale (registrationCoveredThrough has always said so for
     the lapse clock); renewing in that year charged it twice. */
  if (Number(car.boughtYear) === Number(S.year)) return { ok: false, msg: `Registration on the ${car.name} is covered to ${S.year} by the registration paid at the sale. Nothing was charged again.` };
  /* Weak20-B: every country renews. Egypt keeps the sourced receipt
     below; the other seventeen pay the modelled anchor
     (registrationRenewalQuote), labelled modelled in the message,
     the journal and on the card — the same figure in all three. A
     car kept in another country renews in that country's money,
     converted once at the charge. */
  if ((car.country || S.country) !== 'egy') {
    const q = registrationRenewalQuote(S, car);
    if (!q) return { ok: false, msg: `No registration figure for the ${car.name} in ${getCountry(car.country || S.country).name}, so nothing was charged.` };
    /* Weak23-C: every year owed is charged, at the quoted total. */
    const feePlayer = Math.max(1, Math.round(convertCurrency(q.totalDue, q.country, S.country, S.year)));
    const yearsWords = q.backYears ? `, covering ${S.year} and the ${q.backYears} missed year${q.backYears === 1 ? '' : 's'} before it` : ` for ${S.year}`;
    const cashHere = Number(S.money?.cash) || 0;
    if (cashHere < feePlayer) return { ok: false, msg: `Renewing the registration on the ${car.name} costs ${formatMoney(feePlayer, S.country)}${yearsWords} (modelled figure) and you have ${formatMoney(cashHere, S.country)} in cash.` };
    walletMove(S, -feePlayer, `Registration renewal, ${car.name}`, 'lifestyle');
    car.registration = car.registration || { totalPaid: 0, renewals: 0 };
    car.registration.totalPaid = Math.round((car.registration.totalPaid || 0) + feePlayer);
    car.registration.renewals = (car.registration.renewals || 0) + 1;
    car.registration.paidYear = S.year;
    recordJournal(S, `Renewed the registration on your ${car.name} for ${formatMoney(feePlayer, S.country)}${yearsWords} (modelled figure for ${getCountry(q.country).name}, not a published fee). It falls due again in ${S.year + 1}.`, 'money');
    return { ok: true, msg: `Registration renewed on the ${car.name}: ${formatMoney(feePlayer, S.country)}${yearsWords} (modelled figure). Next due ${S.year + 1}.` };
  }
  const ccRow = engineCcForCar(car);
  if (!ccRow) return { ok: false, msg: `No Egyptian engine figure for the ${car.name}, so the registration charge cannot be worked out.` };
  const renewal = registrationRenewalFor({ engineCc: ccRow.cc, priceLocal: Math.max(0, Number(car.ledger?.price) || 0), modelYear: car.boughtYear || S.year, year: S.year });
  /* v670: the receipt is priced in the life's year by the same function the card renders, so the charge and the card can
     never show two numbers. A dated line keeps the law's own figure; a layer with no published figure for this year is
     left out of the charge and named in the message rather than filled with a scaled modern one. */
  /* Weak23-C: the receipt is Egyptian money priced in Egypt's year,
     wherever the player now lives. It was era-priced by the player's
     country and charged one-for-one in that money: a 1,060 EGP
     receipt left a German account as 1,060 EUR. Converted once, the
     same way the modelled countries already were, with both figures
     named when they differ. */
  const shown = renewalLinesInEra(renewal, priceFactor('egy', S.year));
  if (shown.total == null) return { ok: false, msg: 'No registration layer has a published figure for this car in this year, so it cannot be charged.' };
  renewal.lines = shown.lines;
  renewal.total = shown.total;
  const missing = shown.unpublished;
  const feePlayer = Math.max(1, Math.round(convertCurrency(renewal.total, 'egy', S.country, S.year)));
  const abroadWords = S.country === 'egy' ? '' : ` (${formatMoney(renewal.total, 'egy')} on the Egyptian receipt)`;
  const cash = Number(S.money?.cash) || 0;
  if (cash < feePlayer) return { ok: false, msg: `Renewing the registration on the ${car.name} costs ${formatMoney(feePlayer, S.country)}${abroadWords} and you have ${formatMoney(cash, S.country)} in cash.` };
  walletMove(S, -feePlayer, `Registration renewal, ${car.name}`, 'lifestyle');
  car.registration = car.registration || { totalPaid: 0, renewals: 0 };
  car.registration.totalPaid = Math.round((car.registration.totalPaid || 0) + feePlayer);
  car.registration.renewals = (car.registration.renewals || 0) + 1;
  car.registration.paidYear = S.year;
  recordJournal(S, `Renewed the registration on your ${car.name} for ${formatMoney(feePlayer, S.country)}${abroadWords}: ${renewal.lines.filter(l => Number.isFinite(l.amount)).map(l => `${l.label} ${formatMoney(l.amount, 'egy')}`).join(', ')}${missing ? ` (${missing} layer${missing === 1 ? '' : 's'} not published for ${S.year}, not charged)` : ''}.`, 'money');
  return { ok: true, msg: `Registration renewed on the ${car.name}: ${formatMoney(feePlayer, S.country)}${abroadWords}${missing ? `, with ${missing} layer${missing === 1 ? '' : 's'} of the receipt not published for ${S.year}` : ''}.` };
}

/* Early repayment of a home loan: cash pays principal, so the
   instalments still to pay fall by more than the cash handed over —
   the interest on the repaid part is never charged. Paying the whole
   principal clears the loan and the title. Amount is in the player's
   money; omitted amount pays as much principal as cash covers. */
export function repayPropertyDebtEarly(S, propId, amountLocal = null) {
  ensureExtendedState(S);
  const prop = (S.housing.properties || []).find(p => p.id === propId)
    || (S.housing.properties || []).flatMap(p => p.units || []).find(u => u.id === propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  /* Weak36-A: a bank mortgage overpays through the lifecycle owner,
     inside its allowance or with the modelled early-repayment
     charge, so this route cannot bypass the charge. Developer,
     Islamic and partial legacy records keep the path below. */
  if (prop.bankLoan && typeof prop.bankLoan === 'object'
      && (prop.bankLoan.kind === 'mortgage' || prop.bankLoan.kind === 'bridging') && !prop.bankLoan.islamic)
    return applyOverpay(S, propId, amountLocal);
  const principal = propertyDebtPrincipalLocal(prop);
  if (!(principal > 0)) return { ok: false, msg: `${prop.name || 'That home'} has no home loan left to repay.` };
  const cash = Math.max(0, Math.round(Number(S.money.cash) || 0));
  const asked = amountLocal == null ? Math.min(principal, cash) : Math.round(Number(amountLocal) || 0);
  if (!(asked > 0)) return { ok: false, msg: 'Put in an amount of principal to repay, more than nothing.' };
  if (asked > principal) return { ok: false, msg: `The principal still owed on ${prop.name || 'that home'} is ${formatMoney(principal, S.country)}; repaying more than that would overpay the bank. Nothing was paid.` };
  if (asked > cash) return { ok: false, msg: `Repaying ${formatMoney(asked, S.country)} of principal needs that much in cash; you hold ${formatMoney(cash, S.country)}. Nothing was paid.` };
  const share = Math.min(0.9, Math.max(0, Number(prop.installmentMarkupShare) || 0));
  const instalmentsBefore = Math.max(0, Math.round(Number(prop.installmentRemaining) || 0));
  const cleared = asked >= principal;
  const instalmentsAfter = cleared ? 0 : Math.max(0, instalmentsBefore - Math.round(asked / (1 - share)));
  const isl = prop.bankLoan?.islamic || null;
  walletMove(S, -asked, isl
    ? `Early settlement of ${isl.kind === 'musharaka' ? 'the bank\'s share' : 'murabaha price'}, ${prop.name || 'your home'}`
    : `Early repayment of principal, ${prop.name || 'home loan'}`, 'housing');
  prop.installmentRemaining = instalmentsAfter;
  if (prop.nativeInstallmentRemaining != null)
    prop.nativeInstallmentRemaining = Math.round(convertCurrency(instalmentsAfter, S.country, prop.country || S.country, S.year));
  if (isl?.kind === 'musharaka')
    isl.bankShareNative = cleared ? 0 : Math.max(0, Math.round(convertCurrency(propertyDebtPrincipalLocal(prop), S.country, prop.country || S.country, S.year)));
  if (cleared) { prop.monthsLeft = 0;
    /* Charity already owed survives settlement: the record stays
       until the settlement collects it for charity. */
    if (prop.bankLoan && !(Number(prop.bankLoan.islamic?.charityDueNative) > 0)) prop.bankLoan = null;
    else if (prop.bankLoan) prop.bankLoan.titleHeld = false; }
  else if (Number(prop.nativeMonthlyInstallment) > 0 && prop.nativeInstallmentRemaining != null)
    prop.monthsLeft = Math.max(1, Math.ceil(prop.nativeInstallmentRemaining / prop.nativeMonthlyInstallment));
  /* Weak31-A: early settlement of murabaha earns a modelled rebate
     (ibra') of the profit not yet due — the same arithmetic the
     mortgage path calls interest never charged, named honestly.
     Charity already owed stays owed to charity. */
  const rebate = Math.max(0, instalmentsBefore - instalmentsAfter - asked);
  const charityNote = isl && Number(isl.charityDueNative) > 0
    ? ` Late-payment charity of ${formatMoney(Math.round(convertCurrency(isl.charityDueNative, prop.country || S.country, S.country, S.year)), S.country)} is still owed to charity.` : '';
  recordJournal(S, isl
    ? (cleared
      ? `You settled ${prop.name || 'your home'} early for ${formatMoney(asked, S.country)}. The modelled rebate of profit not yet due was ${formatMoney(rebate, S.country)}, so the fixed price fell by that much and the home is wholly yours.${charityNote}`
      : `You paid ${formatMoney(asked, S.country)} early on ${prop.name || 'your home'}. Instalments still to pay fell from ${formatMoney(instalmentsBefore, S.country)} to ${formatMoney(instalmentsAfter, S.country)}: a modelled rebate of ${formatMoney(rebate, S.country)} of profit not yet due.${charityNote}`)
    : (cleared
      ? `You repaid the last ${formatMoney(asked, S.country)} of principal on ${prop.name || 'your home'} early. The loan is cleared and the title is yours; the interest that would have run on it is never charged.`
      : `You repaid ${formatMoney(asked, S.country)} of principal on ${prop.name || 'your home'} early. Principal still owed: ${formatMoney(propertyDebtPrincipalLocal(prop), S.country)}; instalments still to pay fell from ${formatMoney(instalmentsBefore, S.country)} to ${formatMoney(instalmentsAfter, S.country)}, so the interest on the repaid part is never charged.`), 'money');
  return { ok: true, paid: asked, principalLeft: propertyDebtPrincipalLocal(prop), instalmentsLeft: instalmentsAfter, cleared, rebateLocal: isl ? rebate : 0,
    msg: isl
      ? (cleared ? `${prop.name || 'Your home'} settled in full, with a modelled rebate of ${formatMoney(rebate, S.country)}.` : `Paid ${formatMoney(asked, S.country)} early; modelled rebate ${formatMoney(rebate, S.country)}.`)
      : (cleared ? `Home loan on ${prop.name || 'your home'} cleared in full.` : `Paid ${formatMoney(asked, S.country)} of principal early; ${formatMoney(propertyDebtPrincipalLocal(prop), S.country)} still owed.`) };
}

export function sellVehicle(S, carId) {
  const idx = S.cars.findIndex(c => c.id === carId);
  if (idx < 0) return { ok: false, msg: 'Vehicle not found.' };
  /* v494: the sale pays the published Egyptian asking-price median for the car's model year. Where the curve has no
     usable cell the car sells for its own book value, which the card labels as a book value and not a market price. */
  const resale = carResaleLocal(S, S.cars[idx]);
  if (!resale.ok) return { ok: false, msg: resale.msg };
  const [car] = S.cars.splice(idx, 1);
  const proceeds = Math.max(1, Math.round(convertCurrency(resale.value, car.country || S.country, S.country, S.year))); /* convert once, at sale */
  walletMove(S, proceeds, `Sold ${car.name}`, 'lifestyle');
  /* Review B: the sale settles the car's loan. Before, the full
     proceeds landed and the loan stayed whole on a car that no
     longer existed. The lender is paid from the proceeds first,
     then cash on hand; a shortfall stays owed and is named. A
     stored car's loan kept its own currency, so its balance
     converts once, here, at the same sale. */
  let loanPaid = 0;
  for (const loan of (S.money.loans || []).filter(l => l.carId === car.id)) {
    const loanCountry = loan.keepOriginalCurrency ? (loan.country || car.country || S.country) : S.country;
    const owedLocal = Math.max(0, Math.round(convertCurrency(Number(loan.balance) || 0, loanCountry, S.country, S.year)));
    const payLocal = Math.min(owedLocal, Math.max(0, Math.round(S.money.cash || 0)));
    if (payLocal > 0) {
      walletMove(S, -payLocal, `Settled the loan on ${car.name} from the sale`, 'debt');
      loanPaid += payLocal;
      loan.balance = Math.max(0, Math.round(convertCurrency(owedLocal - payLocal, S.country, loanCountry, S.year)));
      if (loan.balance === 0) loan.remainingMonths = 0;
    }
  }
  S.money.loans = (S.money.loans || []).filter(l => !(l.carId === car.id && (Number(l.balance) || 0) <= 0));
  const stillOwedLocal = (S.money.loans || []).filter(l => l.carId === car.id)
    .reduce((n, l) => n + Math.max(0, Math.round(convertCurrency(Number(l.balance) || 0, l.keepOriginalCurrency ? (l.country || S.country) : S.country, S.country, S.year))), 0);
  const loanWords = loanPaid > 0
    ? ` The sale settled ${formatMoney(loanPaid, S.country)} of its loan${stillOwedLocal > 0 ? `, and ${formatMoney(stillOwedLocal, S.country)} of the loan is still owed` : ''}.`
    : stillOwedLocal > 0 ? ` ${formatMoney(stillOwedLocal, S.country)} of its loan is still owed.` : '';
  const lg = car.ledger; /* v394: the whole ownership in one line, from the record */
  recordJournal(S, (lg ? `Sold your ${car.name} for ${formatMoney(proceeds, S.country)}. You paid ${formatMoney(lg.price, S.country)}, and fuel, running costs and repairs cost ${formatMoney(Math.round(lg.fuel + lg.upkeep + (lg.repairs || 0)), S.country)} over ${lg.months} month${lg.months === 1 ? '' : 's'}.` : `Sold your ${car.name} for ${formatMoney(proceeds, S.country)}.`) + loanWords, 'money');
  return { ok: true, msg: `Sold ${car.name} for ${formatMoney(proceeds, S.country)}.${loanWords}`, proceeds, loanPaid, stillOwedLocal };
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
    if(pension.paidOut)for(const key of ['pot','monthlyTopUp','remaining','annuityMonthly','annuityBeside','lumpTaken'])if(Number.isFinite(pension.paidOut[key]))pension.paidOut[key]=Math.max(0,Math.round(convertCurrency(pension.paidOut[key]||0,fromCountry,toCountry,S.year)));
    for(const row of pension.history||[])for(const key of ['employee','employer','growth','pot'])if(Number.isFinite(row[key]))row[key]=Math.round(convertCurrency(row[key],fromCountry,toCountry,S.year));
  }


  /* Weak18-C: mahr/qa'ima are live obligations, so their value converts
     with the household (a wedding/divorce in the new country settles the
     same value, not the same bare number) — but the figures as agreed are
     kept in originalMoney, in the money they were agreed in, and
     moneyCountry stamps the money the live figures are in now. The flat
     engagement view converts with the couple: it did not, so an Egyptian
     engagement read its EGP mahr as GBP after a move to the UK, and the
     wedding quote charged that bare number. Amounts already paid at the
     engagement (shabka/ring/screening) are history and are NOT converted:
     engagementCountry keeps them EGP, and a refund converts at refund. */
  const obligationKeys = ['mahrPrompt','mahrPromptPaid','mahrDeferred','mahrDeferredPaid','qaimaValueLocal'];
  const convertObligations = (rec, stamp) => {
    if (!rec) return;
    const from = rec.moneyCountry || fromCountry;
    if (from === toCountry) { rec.moneyCountry = toCountry; return; }
    if (!rec.originalMoney && obligationKeys.some(k => Number(rec[k]) > 0)) {
      rec.originalMoney = { country: from };
      for (const k of obligationKeys) rec.originalMoney[k] = Number(rec[k]) || 0;
    }
    for (const k of obligationKeys) if (Number.isFinite(rec[k])) rec[k] = Math.round(convertCurrency(rec[k], from, toCountry, S.year));
    rec.moneyCountry = toCountry;
    if (stamp) stamp(rec);
  };
  for (const couple of S.marriage?.couples || []) {
    if (couple.money && !couple.money.engagementCountry) couple.money.engagementCountry = couple.country || fromCountry;
    convertObligations(couple.money);
  }
  for (const contract of S.marriage?.contracts || []) convertObligations(contract);
  if (S.marriage?.engagement) {
    const eng = S.marriage.engagement;
    if (!eng.engagementCountry) eng.engagementCountry = eng.country || fromCountry;
    convertObligations(eng);
  }

  /* Weak9-C: breaking a certificate early on a move pays the break
     penalty a real desk charges — modelled at 2% of principal with
     over a year left, 1% inside the last year, nothing at maturity.
     It used to liquidate at par, so a 5-year lock was escapable free
     by moving country. The penalty is named on the ledger line. */
  for (const cd of S.money.certificates) {
    const monthsLeft = ((Number(cd.maturityYear) || S.year) - S.year) * 12 + ((Number(cd.maturityMonth) || S.month) - S.month);
    const penaltyPct = monthsLeft > 12 ? 0.02 : monthsLeft > 0 ? 0.01 : 0;
    const penalty = Math.round((Number(cd.principal) || 0) * penaltyPct);
    const valNew = Math.round(convertCurrency((Number(cd.principal) || 0) - penalty, cd.country || fromCountry, toCountry, S.year));
    moveBalance(S, 'savings', valNew, penalty > 0
      ? `Certificate broken on move (${cd.bankName}), ${formatMoney(penalty, cd.country || fromCountry)} early-break penalty`
      : `Certificate liquidated on move (${cd.bankName})`, 'bank');
  }
  S.money.certificates = [];

  /* A car the player chose to store abroad keeps its loan in that
     country's money too; every other loan converts with the wallet. */
  const storedCarIds = new Set((S.cars || []).filter(car => car.moveDecision === 'store').map(car => car.id));
  /* Weak9-C: a converted personal loan reprices to the destination's
     personal rate when that is dearer. The balance used to convert at
     mid-rate while the origin country's cheap rate travelled with it,
     so borrowing where money is cheap, moving, and locking a dear
     country's certificate pocketed the spread. Secured, business,
     student and person-to-person loans keep their own terms; a move
     to cheaper money never cuts a contracted rate. */
  const destPersonalRate = personalLoanRate({ ...S, country: toCountry });
  for (const loan of S.money.loans) {
    if (loan.carId && storedCarIds.has(loan.carId)) { loan.country = loan.country || fromCountry; loan.keepOriginalCurrency = true; continue; }
    loan.balance = Math.round(convertCurrency(loan.balance, fromCountry, toCountry, S.year));
    loan.monthlyPayment = Math.round(convertCurrency(loan.monthlyPayment, fromCountry, toCountry, S.year));
    loan.country = toCountry;
    const repriceable = !loan.flatMarkup && !loan.inCollections && !loan.carId && !loan.creditorPersonId
      && loan.purpose !== 'business' && loan.assetKind !== 'business' && !loan.narrativeKind && !loan.deferredEducation;
    if (repriceable && destPersonalRate > (Number(loan.annualRate) || 0)) {
      const was = Number(loan.annualRate) || 0;
      loan.annualRate = destPersonalRate;
      if (loan.remainingMonths > 0 && loan.balance > 0) {
        loan.monthlyPayment = loanMonthlyPayment(loan.balance, destPersonalRate, Math.max(1, Math.round(loan.remainingMonths / 12)));
      }
      recordJournal(S, `${loan.label} now sits in ${countryNameInSentence(toCountry)} money and repriced from ${(was * 100).toFixed(1)}% to ${(destPersonalRate * 100).toFixed(1)}% a year, the personal rate there. The payment is ${formatMoney(loan.monthlyPayment, toCountry)} a month.`, 'money');
    }
  }

  /* Cars on a move: a ship/store decision already made (move home) is
     the player's, and this conversion must not override it by
     force-selling the car. Shipped cars travel and convert; stored
     cars stay where they are, in that country's money, not driven.
     Only a car with no decision is sold cleanly on an overseas move
     (except overland Gulf <-> Gulf, where it drives across). */
  const bothGulf = ['sau', 'uae'].includes(fromCountry) && ['sau', 'uae'].includes(toCountry);
  {
    const kept = [];
    let carSaleNew = 0, soldCount = 0;
    for (const car of S.cars || []) {
      if (car.moveDecision === 'store') {
        car.country = car.country || fromCountry;
        car.storedIn = car.country;
        if (car.nativeValue == null) car.nativeValue = Math.round(car.valueLocal || 0);
        car.valueLocal = car.nativeValue; /* stays in the car's own money; converted once, at sale */
        kept.push(car);
      } else if (car.moveDecision === 'ship' || bothGulf) {
        car.country = toCountry;
        delete car.storedIn;
        if (car.moveDecision === 'ship') car.moveDecision = null;
        car.valueLocal = Math.round(convertCurrency(car.valueLocal, fromCountry, toCountry, S.year));
        car.monthlyUpkeep = Math.round(convertCurrency(car.monthlyUpkeep, fromCountry, toCountry, S.year));
        car.nativeValue = car.valueLocal;
        kept.push(car);
      } else {
        /* Review B: a car sold by the move settles its loan from the
           proceeds, like any sale. The loan was converted above, so
           both figures are already in the new money. */
        let proceedsNew = Math.round(convertCurrency(car.valueLocal, fromCountry, toCountry, S.year));
        for (const loan of (S.money.loans || []).filter(l => l.carId === car.id)) {
          const pay = Math.min(Math.max(0, Math.round(Number(loan.balance) || 0)), proceedsNew);
          loan.balance = Math.max(0, Math.round(Number(loan.balance) || 0) - pay);
          if (loan.balance === 0) loan.remainingMonths = 0;
          proceedsNew -= pay;
        }
        carSaleNew += proceedsNew;
        soldCount++;
      }
    }
    S.cars = kept;
    S.money.loans = (S.money.loans || []).filter(l => !((l.assetKind === 'car' || l.carId) && (Number(l.balance) || 0) <= 0));
    if (soldCount > 0 && carSaleNew > 0) {
      walletMove(S, carSaleNew, `Sold ${soldCount > 1 ? 'vehicles' : 'car'} before relocating abroad`, 'lifestyle');
      recordJournal(S, `Sold your ${soldCount > 1 ? 'vehicles' : 'car'} before relocating abroad (+${formatMoney(carSaleNew, toCountry)}).`, 'money');
    }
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
    if (prop.country !== toCountry && prop.id === S.housing.currentHomeId) {
      prop.rentedOut = true; // Automatically rent out your owned home back home while living abroad!
    }
  }
  S.country = playerCountryBeforeMove;

  /* FX-Convert ALL Extended Assets & Liabilities (Zero 50x Currency Drift Bug!) */
  for (const pos of (S.investments || [])) {
    pos.valueLocal = Math.max(1, Math.round(convertCurrency(pos.valueLocal, fromCountry, toCountry, S.year)));
    pos.costBasisLocal = Math.max(1, Math.round(convertCurrency(pos.costBasisLocal || pos.valueLocal, fromCountry, toCountry, S.year)));
    /* Weak15-A: the lots convert with the position. They did not, so
       a bond bought for 1,000,000 EGP paid its maturity lot of
       1,000,000 in whatever currency the player had moved to. */
    for (const lot of (pos.lots || [])) {
      if (Number.isFinite(lot.principal)) lot.principal = Math.max(0, Math.round(convertCurrency(lot.principal, fromCountry, toCountry, S.year)));
      if (Number.isFinite(lot.valueLocal)) lot.valueLocal = Math.max(0, Math.round(convertCurrency(lot.valueLocal, fromCountry, toCountry, S.year)));
    }
  }
  for (const inv of (S.inventory || [])) {
    inv.valueLocal = Math.max(1, Math.round(convertCurrency(inv.valueLocal, fromCountry, toCountry, S.year)));
  }
  /* Full review A: a card and a BNPL plan keep the money they were
     taken in. The move stamps a legacy record with the country being
     left and converts nothing; readers and settlement convert at read
     time, so a limit is never relabelled or converted twice. */
  for (const cc of (S.creditCards || [])) { if (!cc.country) cc.country = fromCountry; }
  for (const bp of (S.bnplPlans || [])) { if (!bp.country) bp.country = fromCountry; }
  /* Full review A: a tenant deposit held is cash the player received,
     converted above with the rest of the cash; the liability to give
     it back converts with it, once, and its country stamp moves. It
     is never left as the old figure relabelled in the new money.
     Arrears owed to the player were booked in the old money the same
     way and convert with their record. */
  for (const prop of (S.housing?.properties || []).flatMap(x => x?.units?.length ? x.units : [x])) {
    const dep = prop?.landlord?.deposit;
    if (dep && (!dep.country || dep.country === fromCountry)) {
      for (const k of ['amountLocal', 'returnedLocal', 'keptLocal', 'rentAtSigningLocal', 'arrearsKeptLocal']) {
        if (Number(dep[k]) > 0) dep[k] = Math.round(convertCurrency(dep[k], fromCountry, toCountry, S.year));
      }
      dep.country = toCountry;
    }
    const st = prop?.landlord?.depositSettlement;
    if (st && (!st.country || st.country === fromCountry)) {
      for (const k of ['depositLocal', 'totalLocal', 'remainderLocal']) {
        if (Number(st[k]) > 0) st[k] = Math.round(convertCurrency(st[k], fromCountry, toCountry, S.year));
      }
      st.country = toCountry;
    }
  }
  for (const r of (S.money?.personalReceivables || [])) {
    if (r && (!r.country || r.country === fromCountry)) {
      for (const k of ['balance', 'principal', 'repaid']) {
        if (Number(r[k]) > 0) r[k] = Math.round(convertCurrency(r[k], fromCountry, toCountry, S.year));
      }
      r.country = toCountry;
    }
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
  convertIslamicOnMove(S, fromCountry, toCountry); /* Weak31-A */
  if (S.creatorChannel && S.creatorChannel.monthlyIncomeLocal > 0) {
    S.creatorChannel.monthlyIncomeLocal = Math.max(5, Math.round(convertCurrency(S.creatorChannel.monthlyIncomeLocal, fromCountry, toCountry, S.year)));
  }
  /* Weak15-C: gig pay booked before the move is money of the country
     it was earned in. Was: the bare amount travelled, so 8,663 EGP of
     Cairo gig pay landed as 8,663 USD after a move. Converted here,
     beside every other stored amount; the record shape is unchanged. */
  if (S.money?.pendingGigPay && Number(S.money.pendingGigPay.amount) > 0) {
    S.money.pendingGigPay.amount = Math.max(1, Math.round(convertCurrency(S.money.pendingGigPay.amount, fromCountry, toCountry, S.year)));
  }
  S.housing.staff = [];
}

export function buyRuralCabin(S){
  if((S.housing?.properties||[]).some(p=>p.catalogId===RURAL_CABIN.id||p.ruralCabin))return{ok:false,msg:'You already own the Woodland Cabin. It is one listing, not a repeat purchase.'};
  if(S.player.age<18)return{ok:false,msg:'Property ownership opens at 18. Nothing was bought and nothing was charged.'};
  if(S.country!=='usa')return{ok:false,msg:'The rural cabin listing is available while living in the USA.'};
  const price=eraLocalHouseCost(RURAL_CABIN.price2026,'usa',S.year); // v2.45 house-price factor
  const result=finalizePropertyPurchase(S,{catalogId:RURAL_CABIN.id,name:RURAL_CABIN.name,shape:'cabin',country:'usa',city:'Rural Pennsylvania',tier:'modest',rooms:3,areaM2:109,nativeValue:price,nativeMonthlyRent:0,downInPlayerLocal:price},null,{moveIn:false});
  if(result.ok){result.prop.rentedOut=false;result.prop.ruralCabin=true;result.prop.styleId=RURAL_CABIN.id;result.prop.annualTaxNative=eraLocalCost(RURAL_CABIN.tax2026,'usa',S.year);result.prop.annualInsuranceNative=eraLocalCost(RURAL_CABIN.insurance2026,'usa',S.year);result.prop.maintenanceRate=.03;recordJournal(S,'Purchased a rural getaway, not a rental-income machine. Cabin property tax, insurance and maintenance are charged monthly. Prices and costs are estimates, not a current quote.','housing');}
  return result;
}

/* Slice C debt resolution: three real doors, all named.
   - Relief/bankruptcy: negative cash cleared, seven-year credit block,
     secured loans/cards/installments and assets survive.
   - Collections plan: negative cash becomes a collections loan paid
     monthly from income, credit hit, secured debts survive.
   - Family rescue: a living parent/sibling/spouse with recorded savings
     covers what they can; their savings fall by exactly that amount. */
export function familyRescueOffer(S) {
  if (!S || S.money.cash >= 0) return null;
  const ids = [S.relations?.motherId, S.relations?.fatherId, ...(S.relations?.siblingIds || []), ...(S.relations?.spouseIds || [])];
  const people = ids.map(id => S.people?.[id]).filter(p => p && p.alive && (Number(p.career?.savingsLocal) || 0) > 0);
  if (!people.length) return null;
  const rescuer = people.sort((a, b) => (b.career.savingsLocal || 0) - (a.career.savingsLocal || 0))[0];
  const amount = Math.min(-S.money.cash, Math.floor((Number(rescuer.career.savingsLocal) || 0) * 0.8));
  return amount > 0 ? { rescuer, amount } : null;
}
export function applyFamilyRescue(S) {
  const offer = familyRescueOffer(S);
  if (!offer) return { ok: false };
  offer.rescuer.career.savingsLocal -= offer.amount;
  walletMove(S, offer.amount, `Family rescue from ${offer.rescuer.fullName || offer.rescuer.firstName}`, 'family');
  if (offer.rescuer.rel) { offer.rescuer.rel.affection = Math.max(0, (offer.rescuer.rel.affection || 50) - 4); }
  if (S.money.cash > -1) S.money.insolventMonths = 0;
  recordJournalCapped(S, 'family_rescue', [`${offer.rescuer.fullName || offer.rescuer.firstName} covered ${formatMoney(offer.amount, S.country)} of your overdraft from their own savings. It is family money, and it will be remembered.`], 'money', 3);
  return { ok: true, amount: offer.amount };
}
export function applyCollectionsPlan(S, { courtOrdered = false } = {}) {
  if (!S || !(S.money.cash < 0)) return { ok: false };
  const amount = -S.money.cash;
  S.money.loans = S.money.loans || [];
  /* Weak11-A: ONE plan per real overdraft debt, recognised by purpose
     (legacy label), in any country's money, duplicates included. The
     quote the card showed is the quote charged here: same function.
     A standing plan absorbs the new overdraft — balance grows by
     exactly the new amount, no second credit hit, journal says it is
     the same plan. A fresh plan, and its -120 hit, happens only when
     no plan stands. The topup line is capped at three sayings with
     rotating wordings (journal census: the same line seven times in
     one life); the first court-ordered topup keeps its own cap key
     so voluntary topups can never cap the court line away. */
  const quote = collectionsPlanQuote(S, amount);
  if (quote.merged) {
    const standing = consolidateOverdraftCollectionsPlans(S);
    standing.balance = quote.balance;
    standing.monthlyPayment = quote.monthlyPayment;
    standing.remainingMonths = quote.remainingMonths;
    const firstCourtOrder = courtOrdered && !standing.courtOrdered;
    standing.courtOrdered = standing.courtOrdered || courtOrdered;
    walletMove(S, amount, 'Overdraft added to your collections repayment plan', 'bank');
    S.money.insolventMonths = 0;
    if (firstCourtOrder) {
      recordJournalCapped(S, 'overdraft_added_court_plan', [`After two years deep in the red, the court added this overdraft to your standing collections plan: ${formatMoney(amount, S.country)} overdraft was added to your standing collections plan, now ${formatMoney(standing.balance, S.country)} owed at ${formatMoney(quote.monthlyPayment, S.country)} a month. It is the same plan, not a new one, and there is no second credit hit.`], 'money', 3);
    } else {
      recordJournalCapped(S, 'overdraft_added_plan', [
        `Another ${formatMoney(amount, S.country)} overdraft was added to your standing collections plan, now ${formatMoney(standing.balance, S.country)} owed at ${formatMoney(quote.monthlyPayment, S.country)} a month. It is the same plan, not a new one, and there is no second credit hit.`,
        `${formatMoney(amount, S.country)} more overdraft was added to your standing collections plan. The plan now stands at ${formatMoney(standing.balance, S.country)} owed, paid at ${formatMoney(quote.monthlyPayment, S.country)} a month; still the one plan, with no second credit hit.`,
        `The bank added to your standing collections plan again: ${formatMoney(amount, S.country)} of overdraft, taking it to ${formatMoney(standing.balance, S.country)} owed at ${formatMoney(quote.monthlyPayment, S.country)} a month. No new plan, and no second credit hit.`,
      ], 'money', 3);
    }
    return { ok: true, amount, monthlyPayment: quote.monthlyPayment, merged: true, balance: standing.balance };
  }
  const plan = {
    id: nextId(S, 'collections'), label: OVERDRAFT_PLAN_LABEL, purpose: OVERDRAFT_PLAN_PURPOSE,
    balance: quote.balance, monthlyPayment: quote.monthlyPayment, annualRate: 0, remainingMonths: quote.remainingMonths,
    country: S.country, missedMonths: 0, inCollections: true, courtOrdered
  };
  S.money.loans.push(plan);
  walletMove(S, amount, 'Overdraft moved to a collections repayment plan', 'bank');
  adjustCreditScore(S, quote.creditHit);
  S.money.insolventMonths = 0;
  recordJournal(S, `${courtOrdered ? 'After two years deep in the red, the court ordered it: ' : ''}Your ${formatMoney(amount, S.country)} overdraft is now a collections debt, paid at ${formatMoney(quote.monthlyPayment, S.country)} a month from income. Your credit record carries it. Secured loans, cards and installments were not erased; they still have to be paid.`, 'money');
  return { ok: true, amount, monthlyPayment: quote.monthlyPayment, merged: false, balance: plan.balance };
}
export function buildInsolvencyScene(S){
 const rescue = familyRescueOffer(S);
 const months = S.money.insolventMonths || 0;
 return{key:`formal_bankruptcy_filing_${S.year}_${S.month}`,baseId:'formal_bankruptcy_filing',recurring:true,category:'money',title:'Deep in debt: choose how it resolves',text:`Cash: ${formatMoney(S.money.cash,S.country)}${months?`, ${months} month${months===1?'':'s'} deep in the red`:''}. Every door leaves secured loans, cards, property installments and assets as they are; none of this erases them. Declining is bounded: after ${COURT_PLAN_SEVERE_MONTHS} months this deep, a court-ordered collections plan applies anyway.`,choices:[
  {label:'Debt relief / bankruptcy · seven-year credit block',available:()=>S.money.cash<0&&S.year>S.money.bankruptUntilYear,effect:st=>applyCashShortfallRelief(st)},
  {label:(()=>{const q=collectionsPlanQuote(S,Math.max(0,-S.money.cash));return q.merged?`Add to your collections plan · ${formatMoney(q.monthlyPayment,S.country)} a month on ${formatMoney(q.balance,S.country)} owed, no new credit hit`:`Collections plan · ${formatMoney(q.monthlyPayment,S.country)} a month, credit record hit`;})(),available:()=>S.money.cash<0,effect:st=>applyCollectionsPlan(st)},
  ...(rescue?[{label:`Ask ${rescue.rescuer.firstName} for help · they can cover ${formatMoney(rescue.amount,S.country)} from savings`,available:()=>S.money.cash<0,effect:st=>applyFamilyRescue(st)}]:[]),
  {label:'Not yet: sell assets or earn cash first',effect:st=>{st.cooldowns.formal_bankruptcy_filing=st.turn+6;recordJournalCapped(st,'put_off_debt',['You put off resolving the debt. The overdraft, and the count of months deep in the red, remain.'],'money',3);}}
 ]};
}
export function applyCashShortfallRelief(S){if(S.money.cash>=0||S.year<=S.money.bankruptUntilYear)return{ok:false};const amount=-S.money.cash;S.money.bankruptUntilYear=S.year+7;S.money.creditScore=Math.min(S.money.creditScore,410);walletMove(S,amount,'Cash shortfall relief, seven-year new-credit block','bank');S.money.reliefHistory??=[];const receipt={id:nextId(S,'relief'),amount,country:S.country,year:S.year,creditBlockedUntilYear:S.money.bankruptUntilYear};S.money.reliefHistory.push(receipt);const cleared=formatMoney(amount,S.country);recordJournalCapped(S,'debt_relief_note',[`Debt relief covered the ${cleared} negative balance. Your other debts and your assets are as they were.`,`The ${cleared} overdrawn balance was cleared. Nothing else about your debts changed.`,`Relief cleared the ${cleared} overdrawn balance. The loans and the legal limits you had are still there.`],'money',3);return{ok:true,receipt};}

/* Fix-pass exports main.js/completeLifeSystems import; behaviour as in the stack, nothing else from the stack economy. */
export function carInsuranceQuoteMonthly(S, priceLocal, carClass, tierKey) {
  const t = CAR_INSURANCE_TIERS[tierKey];
  if (!t || !t.mult) return 0;
  const classAdj = (CAR_CLASSES[carClass]?.insurance || 0.035) / 0.035;
  /* The quote carries the same modelled minimum the settlement
     charges; a cheap car's quote used to sit far under its premium.
     Weak15-B: it also carried a silent 0.88 factor, so every quote
     above the floor sat 12% under the premium the settlement then
     charged on the same value. Quote and charge are one formula. */
  return Math.max(autoInsuranceFloorLocal(S, tierKey),
    Math.round((Number(priceLocal) || 0) * t.mult * classAdj * autoInsuranceDriverFactor(S) / 12));
}

export function licenceCountryOf(S) {
  return S.drivingLicence?.country || S.homeCountry || S.country;
}

export function licenceValidIn(S, country = S.country) {
  const lic = S.drivingLicence || {};
  /* Weak32-D: a banned licence is not valid anywhere, and a licence
     that owes a retest after its ban is not valid until the test is
     passed again. */
  if ((Number(S.drivingRecord?.banUntilIdx) || 0) > (Number(S.year) || 0) * 12 + (Number(S.month) || 1)) return false;
  if (S.drivingRecord?.retestRequired) return false;
  return !!(lic.valid && lic.expiresYear > S.year && licenceCountryOf(S) === country);
}

export function carRegistrationQuote(S, fullPrice, country = S.country) {
  const pct = { egy: 0.03, sau: 0.01, uae: 0.01, gbr: 0.02, usa: 0.04, deu: 0.02 }[country] ?? 0.025;
  const foreign = !(S.legal?.citizenships || []).includes(country); /* old/partial saves may carry no legal record */
  /* Phase A: registration and tax are charged to citizens too. They were
     a foreigner-only surcharge, so a citizen's quote and charge both
     pretended registering a car was free. Modelled rates, as before. */
  return { pct, foreign,
    feeLocal: Math.max(1, Math.round(fullPrice * pct)) };
}

/* Full review A: import duty on a shipped car, MODELLED rates (not a
   sourced tariff table): Egypt 40% of the car's value, Gulf 5%, UK/EU
   10%, USA 2.5%, elsewhere 10%. Named as modelled wherever quoted or
   charged, so no screen presents it as the real tariff. */
export function carImportDutyQuote(valueNative, destCountry) {
  const pct = { egy: 0.40, sau: 0.05, uae: 0.05, gbr: 0.10, deu: 0.10, fra: 0.10, nld: 0.10, ita: 0.10, usa: 0.025 }[destCountry] ?? 0.10;
  return { pct, modelled: true, feeNative: Math.max(0, Math.round((Number(valueNative) || 0) * pct)) };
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
  const citizen = (S.legal?.citizenships || []).includes(country);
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

export function closingCostsQuote(S, nativePrice, country, opts = {}) {
  const citizen = (S.legal.citizenships || []).includes(country);
  /* Phase A: closing costs are paid by citizens too, and every quote
     that names a first payment includes them, so the button never
     enables for a player who cannot pay. Weak29-A: the one flat
     percentage is now its real parts — stamp duty / transfer tax plus
     conveyancing and legal fees, with first-home relief where that is
     real (taxDepth owns the modelled table). The native total is the
     sum of the parts, quoted and charged here, once. */
  const q = stampDutyQuote(S, nativePrice, country, opts);
  return { pct: nativePrice > 0 ? q.native / nativePrice : 0, citizen, modelled: true,
    native: q.native, stampNative: q.stampNative, legalNative: q.legalNative,
    reliefNative: q.reliefNative, firstHome: q.firstHome, words: q.words };
}

/* Weak11-B/C: ONE ownership gate for every deed route — catalogue,
   compound, land plot, developer plot and cabin. Cash does not buy
   round it: a minor cannot sign, foreigner law applies to cash as
   much as to a plan, and a deed cannot be registered in the country
   you live in while your residence there is expired or undocumented
   (the same status that already blocks a lease and a bank loan).
   Buying in a country you are a citizen of, from abroad, is not
   blocked by residence where you currently live. Old saves with no
   legal record read as no citizenship and no expired status, never
   a crash. */
export function propertyOwnershipBlock(S, country, dev = null) {
  if ((Number(S.player?.age) || 0) < 18) return 'Property ownership opens at 18. Nothing was bought and nothing was charged.';
  const own = foreignerOwnershipBlock(S, country, dev);
  if (own) return own;
  const kind = S.legal?.residency?.kind;
  if (country === S.country && (kind === 'grace_period' || kind === 'undocumented')
      && !(S.legal?.citizenships || []).includes(country)) {
    return 'A deed cannot be registered here while your residence status is expired. Regularise your status first. Nothing was bought and nothing was charged.';
  }
  return '';
}

/* Weak11-B: a builder/developer plan's total mark-up by term, the
   same curve the compound payment plans disclose (2-3y at par, then
   rising with the years the builder waits). Modelled, and named as
   modelled wherever the plan is quoted or signed. The catalogue
   route used a flat 18% on the balance whatever the term, so a
   3-year and a 12-year plan cost the same. */
export function developerPlanMarkup(years) {
  const curve = [[2, 1], [3, 1], [4, 1.02], [5, 1.05], [6, 1.12], [7, 1.18], [8, 1.28], [9, 1.36], [10, 1.45], [12, 1.6]];
  const y = Math.max(1, Number(years) || 1);
  if (y <= 2) return 1;
  for (let i = 1; i < curve.length; i++) {
    if (y <= curve[i][0]) {
      const [x0, m0] = curve[i - 1], [x1, m1] = curve[i];
      return m0 + (m1 - m0) * (y - x0) / (x1 - x0);
    }
  }
  return Math.min(2.2, 1.6 + (y - 12) * 0.06);
}
