import { careFundingQuote } from './retirementMoney.js';
import { careFundingSplit } from './preventiveHealth.js'; /* Weak27-D */
import { childFoodEquivalent, residentAdultChildren } from './custodyCosts.js'; /* weak23-C */
import { INK_PORTRAIT_ARCHETYPES, inkArchetypeFits } from '../ui/portraits.js';
import { egyptHouseholdFor } from '../data/economy.js';
import { hajjSeasonMonth, nextHajjSeason } from '../data/feastDates.js';
import { weatherFor, climateHazards } from '../data/seasonCalendar.js';
import { normalizeLanguages, parentsWording, petAgeYears, petLifespanYears } from '../core/stateTruth.js';
import { SCHOLARSHIPS, scholarshipName } from '../data/educationExtras.js';
import { swissProcedureFeeLocal } from '../data/consultationFees.js';
import { specQuote, repriceInProgress, CONTRACTORS, zoningRefusal, specType, stagePayments, stageMonths, CONTRACTOR_RISK, BUILD_FAILURES, TENANT_ROUTES, PERMIT_MODEL, FINE_MODEL, permitQuoteFor, demolitionQuoteFor, elevatorQuote, elevatorModel, elevatorAgeYears, elevatorBreakdownYearly, elevatorMaintenanceNative, elevatorRepairNative, elevatorEndOfLife, ELEVATOR_ROUTES } from './landSpec.js';
import { cardsOnOffer, cardSpecById } from '../data/cardEra.js';
import { egyPriceForYear, egyPriceEgp } from '../data/egyCarListPrices.js';
import { creditScore } from './familyName.js';
import{careerHours}from'./careerSchedule.js';
import{recordCivilLoss,fileCivilClaim,tickCivilClaims}from './civilClaims.js';
import{personMind}from './personMind.js';
import {chargeFamilyEducation as chargeLivingParents,familyCoversUniversity as familyCoversTuition,familyCanCover,recordEducationFeeCharge,heldScholarshipLive} from './educationFunding.js';
import {propertyAreas,pricedPropertyArea,outdoorAnnualBudget} from '../data/propertyAreas.js';
/* ============================================================================
   World Life Complete Edition — Deep Systems & Causal Chain Wiring
   Connects 100% of v1 + 50% Web Expansion into live monthly simulation:
   - Compounds, Unit Shapes, Finishing Tiers, Room-by-Room Furnishing (Gehaz!),
     Upgrades, Household Staff, Land Purchase & Month-by-Month Construction
   - Bait Al-Watan (USD Expat), Sakan CBE 3%/8%, Saudi Sakani 150k SAR,
     Saudi 4M SAR Premium Residency & UAE 2M AED Golden Visa triggers
   - 1,111 Cars (Colors, Trims, Mods, Driving Licence), 1,293 Shop Items + BNPL
   - 8-Tier Credit Cards, Global/Regional Stocks/ETFs/Sukuk, Zakat & Hawala
   - International Licensing Boards (PLAB, USMLE, Approbation, SCFHS, DHA, SCE),
     Germany Chancenkarte (6-pt), UK £41,700 rule, UAE Nafis Top-Up
   - Surgeries (incl. LASIK), IVF/ICSI Fertility, 102 Vacations + Nusuk Hajj/Umrah,
     Habits/Activities, Civil Lawsuits & Criminal Courts
   ========================================================================== */

import { rand, randInt, chance, clamp, pick } from '../core/rng.js';
import { narrativeLoanQuote, postgradKey } from './narrativeLoans.js';
import { tickPostgradMonthly, tickTradesMonthly, postgradCooldownLine } from './tradesPostgrad.js';
import { tickAdultLearningMonthly } from './adultLearning.js'; /* Weak35-D */
import { nextId, recordJournal, walletMove, moveBalance, ensureExtendedState, computeNetWorthLocal, queueScene , propertyDebtPrincipalLocal, privateHealthCoverActive } from '../core/schema.js';
import { sendToPrison, isInJail, recordConviction, unspentConvictions, onProbation, monthIndexOf, monthIndexWords } from './jail.js';
import { closePlayerLease } from './playerTenancy.js';
import { holdsDegree, sameQualification } from './qualifications.js';
import { licenceById, licenceLabel, licenceLock, licenceFeeLocal, licenceCountsHere, recordLicenceEarned, registerCertificate, uaeTier1Exempt, languageExamById, languageExamLabel, languageExamLang, languageExamFeeLocal, languageExamLock, associationQuote, recognitionState, recognitionPapersFeeLocal, tickRecognitionMonthly, launchLicenceQuote } from './professionalLicences.js';
import { getCountry, countryNameInSentence, formatMoney, cashHoldWords, instalmentsWord, savingsCircleTierName, savingsCircleWord, aboutMoney } from '../data/countries.js';
import { egyLicenceCounterTotal } from '../data/egyptLicenceRenewal.js';
import { licenceRuleFor, licenceValidityYears, licenceRetestNeeded } from './transportMobility.js'; /* weak20-B */
import { eraLocalCost, eraLocalHouseCost, eraBuildCostPerM2, eraSalary, convertCurrency, eraUsdCost, goldPricePerGram, creditCardLimitLocal, inflationRate, vacationEntitlementDays,computeMonthlyNetPay } from '../data/economy.js';
import { setPropertyValueLocal, addPropertyGrowthNative, propertyValueLocal, scalePropertyValue } from './propertyValue.js';
import { NAME_POOLS } from '../data/names.js';
import { ONLINE_BIKE } from '../data/supermarketOnline.js';
import { findVentureRow, ventureRepriced } from './businessEngine.js';
import { usedListings } from './usedCars.js';
import { mortgageRateFor, monthlyMortgagePayment } from './worldEvents.js';
import {
  PROPERTY_UNITS,
  FINISHING_TIERS,
  COMPOUNDS_BY_COUNTRY,
  NEIGHBORHOODS_BY_COUNTRY,
  LAND_PLOTS,
  PAYMENT_PLANS,
  HOME_UPGRADES,
  ROOM_FURNITURE_CATALOG,
  HOUSEHOLD_STAFF_CATALOG,
  PROPERTY_DEV_SPECS,
  landNativeValueNow,
  setLandValueLocal,
  paymentPlanOnMarket,
  planDownPct,
  compoundOnMarket
} from '../data/megaRealEstate.js';
import {
  CAR_TRIMS,
  CAR_COLORS,
  CAR_MODS,
  CARS_MEGA_CATALOG, carSoldInCountry, carOnShowroomFloor,
  SHOP_MEGA_CATALOG, brandStockedIn,
  BNPL_PROVIDERS,
  CAR_LICENCE_RULES,
  shopAvailableIn,
} from '../data/megaCarsAndShop.js';
import {
  V1_CREDIT_CARDS,
  GLOBAL_MARKET_ASSETS,
  marketAssetName,
  marketAssetOnOffer,
  marketPositionName,
  marketAssetYield,
  investmentTaxRateFor,
  isCryptoAsset, cryptoBanNote, cryptoTradeFeeRate, cryptoAnnualReturn, cryptoCustodyRisk,
  REMITTANCE_CHANNELS
} from '../data/megaFinanceAndMarkets.js';
import {
  ALL_SURGERIES,
  V1_FERTILITY_TREATMENTS,
  ALL_VACATIONS,
  V1_ACTIVITIES,
  CIVIL_LAWSUITS,
  V1_CRIMES,
  V1_CRIME_LAW,
  V1_PARTTIME_JOBS,
  V1_CASH_JOBS
} from '../data/megaCareerEduMedical.js';
import { getEmployersFor, getUniversitiesFor, universityCity, MAJORS, majorLabelFor } from '../data/institutions.js';
import { annualUniversityBudget } from '../data/universityCosts.js';
import { hasCertifiedEnglish, canLegallyWorkInCurrentCountry, syncHealthCover, hasStaffTravel, degreeLabel, staffTreatmentEligible } from './careerEducationEngine.js';
import { healthCoverShareFor, lifeInsuranceQuote, lifePolicy, setLifeInsurance, LIFE_TIERS, disabilityBenefitQuote, criticalIllnessQuote, criticalPolicy, setCriticalIllness, CRITICAL_TIERS, incomeProtectionQuote, incomePolicy, setIncomeProtection, INCOME_TIERS, incomeProtectionQuoteMonth, deathInServiceQuote, petInsuranceQuote, petPolicy, setPetInsurance, PET_TIERS, petInsuranceClaimQuote, claimPetInsurance } from './insuranceCompletion.js';
export { lifeInsuranceQuote, lifePolicy, LIFE_TIERS, disabilityBenefitQuote, criticalIllnessQuote, criticalPolicy, CRITICAL_TIERS, incomeProtectionQuote, incomePolicy, INCOME_TIERS, incomeProtectionQuoteMonth, deathInServiceQuote, petInsuranceQuote, petPolicy, PET_TIERS };
import { runBusinessOp } from './businessEngine.js';
import { emitFact, rememberDeed } from './soulEngine.js';
import { tickHardLife } from '../data/eventsHardLife.js';
import { tickWorkplaceHard } from '../data/eventsWorkplaceHard.js';
import { tickCommute } from './commute.js';
import { tickCarBreakdowns } from './carBreakdowns.js';
/* v2.15 (coordinator merge fix): the plain Sell button must settle a
   tenant's deposit the same way "Sell with tenant in place" does. */
import { settleDepositOnSale, handDepositToNewOwner, notifyTenantOfSale, syncTenantName, coOwnerBlocker, homeSaleQuote, effectiveMonthlyRentNative, effectiveMonthlyRentLocal, writeStoredRent, ensureBuildingUnits, migrateBuildingUnits, syncBuildingTotals, completeUnitSale, tickPenthouseConversions, coOwnerSaleSplit, saleEstimate, saleRangeWords, saleLikeWords, makeSaleListing, tickSaleOffers, roundSaleMoney, saleStatePhrase, soldPlaceRefusal, convertingPlaceRefusal } from './propertyLandlord.js';
import { negativeEquityQuote } from './housingDistress.js';
import { flightDisruptionQuote, ensureDebtRelief } from './debtReliefTravel.js';
import { neighbourWorksQuote, startNeighbourWorks, tickNeighbourWorks } from './plotNeighbours.js';
import { FURNISHABLE_KEYS, layoutRoomsForHome } from '../ui/planRoomLookup.js';
import { executeCountryRelocation, checkCanCrossBorder, transitionResidency, grantGameGraduatePermit, needsTouristVisaFor, hasValidPassport, lodgeWaitingApplication, visaApplicationBlock, decisionDateWords, consularVisaFor, entryBanFor } from './visaMigrationEngine.js';
import { finalizePropertyPurchase, finalizeCarPurchase, hasValidResidenceForBanking, purchase, eraPriceLocal, loanMonthlyPayment, personalLoanRate, personalLoanGates, bankLoanApproval, cardMinimumDue, applyCardPayment, rentToOwnQuote, startRentToOwn, licenceValidIn, licenceCountryOf, foreignerOwnershipBlock, propertyOwnershipBlock, autoLoanTerms, carRegistrationQuote, closingCostsQuote, getAutoInsuranceTier, setAutoInsuranceTier, healthInsurancePremiumLocal, petUpkeepLocal, carUpkeepQuoteLocal, creatorIncomeTargetLocal } from './economyEngine.js';
import { rideHailFrom, deliveryAppFrom } from '../data/gigEra.js';
import { islamicHomeQuote, islamicHomePlan } from './islamicFinance.js'; /* Weak31-A */
import { LEISURE_ACTIVITIES, HABIT_SKILL, SKILL_LABEL, PHYSICAL_ACTIVITIES, activityLabelFor, hobbySkillOf, hobbyLevelWord, hobbyGain, injuryChance, activeInjury, LANGUAGE_NAMES, languageProgressOf, languageLevelWord, seededLanguagePoints, languageGain, languageExamPassChance, EXAM_LANGUAGE_CODE, subscriptionQuote, subscriptionCovers, leisureActivityUsd, CONTRACT_TERMS, contractOf, contractMonthsLeft, contractExitFeeLocal, contractFrozen, contractMonthIndex } from './leisureLife.js';
export { subscriptionQuote, activityLabelFor };
/* Weak25-B: dependence has one owner (habitDependence); the activity
   press notes a use and reads tolerance, the monthly tick charges
   the standing spend, and the panel prints the same quotes. */
import { capitalGainsQuote, settleCapitalGain } from './taxDepth.js'; /* Weak29-A */
import { habitKindFor, toleranceFactor, noteHabitUse, tickHabitDependenceMonthly, habitPanelRows, recoveryQuote, startRecovery, dependenceOf } from './habitDependence.js';
export { habitPanelRows, recoveryQuote, startRecovery, dependenceOf };
/* Weak17-D: reputation and civic rules have one owner (civicLife);
   the actions below charge money and write the journal, the owner
   decides eligibility, quotes and standing. Re-exported so the
   screens and main read the same predicates the presses enforce. */
import { tickFoundationDecember } from './givingLife.js';
import { tickProfessionalStandingMonthly } from './professionalStanding.js';
import { registerConsumerPurchase, warrantyKindForCategory, onlineShoppingAvailable, onlineShoppingFrom, onlineDeliveryQuote, tickConsumerMonthly } from './consumerRights.js';
import { tickRedressMonthly } from './redress.js'; /* Weak32-B */
import { tickCivicLocalMonthly } from './civicLocal.js'; /* Weak33-B */
import { tickFuneralWishesMonthly } from './funeralWishes.js';
import { tickDeathAdminMonthly } from './deathAdmin.js'; /* Weak37-D */
import { tickDigitalMonthly, gamblingGate, noteGamblingSpend } from './digitalLife.js'; /* Weak32-C */
import { tickCareFundingMonthly, recordCareFundingMonth, attorneyHomeSaleGate, settleDeferredOnSale } from './careFunding.js'; /* Weak31-B */
import { adjustReputation, reputationOf, sponsorsPaused, ensureCivic, voteBlock, VOTE_PRIORITIES, campaignQuote, loseOfficeToScandal, absenteeQuote, creatorPaperQuote, ensureCreatorPaper, sponsorWithholdReason, breachSponsorContract, sponsorContractOf, OFFICE_LEVELS, officeLevelOf, officeLevelIdOf, resignOfficeRecord, vacateOfficeRecord } from './civicLife.js';
export { voteBlock, VOTE_PRIORITIES, campaignQuote, reputationOf, sponsorsPaused, absenteeQuote, creatorPaperQuote, sponsorWithholdReason, sponsorContractOf, OFFICE_LEVELS, officeLevelOf, officeLevelIdOf };
/* Weak16-B: one activity list everywhere — the old 17 plus team
   sport, racket, martial arts, cycling, music, art, chess, garden,
   fishing, cinema, home screen, gaming and four language practices. */
export const ALL_ACTIVITIES = [...V1_ACTIVITIES, ...LEISURE_ACTIVITIES];
const activityById = id => ALL_ACTIVITIES.find(a => a.id === id);
export { petUpkeepLocal };
import { cardLimitInPlayerMoney, cardBalanceInPlayerMoney, cardAvailableInPlayerMoney, countryOfRecord } from './recordCountry.js';
import { effectiveResaleLocal, isConsumableItem, shopItemCondition, conditionWord } from './shopWearOut.js';
import { startPregnancy, motherRecoveryMonthsLeft, contraceptionFor, fertilityLegality } from './marriageFamilyEngine.js';
import { adjustCreditScore, cardPayoffScoreGain } from './creditScoreScale.js';
/* weak3 slice D: the furnishing styles catalogue is a pure leaf module
   (imports nothing, outside the systems import cycle). The public names
   are re-exported so every existing import from here is unchanged; the
   three formerly-private tables are imported for local use only and are
   deliberately not re-exported. */
import { FURNISHING_REFERENCE_M2, FURNISH_ROOM_M2_BY_SHAPE, FURNISHING_STYLE_KEYS, FURNISHING_LUX_DRAWING_STYLES, FURNISHING_STYLES, FURNISHING_QUALITY_ALIASES, FURNISHING_STYLE_FROM, furnishingStyleKey } from './furnishingStyles.js';
export { FURNISHING_REFERENCE_M2, FURNISHING_STYLE_KEYS, FURNISHING_STYLES, FURNISHING_STYLE_FROM, furnishingStyleKey };

/* ============================================================================
   1. DEEP REAL ESTATE: COMPOUNDS, UNIT SHAPES, FINISHING, ROOMS, STAFF & LAND
   ========================================================================== */

const HABIT_LINE_VARIANTS = {
  jog: ['A run round the block, and your legs feel stronger.', 'You ran further than last time without stopping.', 'A short run before the heat built, and the day started clearer.', 'Out early for a run. The first ten minutes were the hard part.'],
  gym: ['Two hours of weights and the mirror looks different by the end of the week.', 'A full session, and the lifts you dreaded felt lighter.', 'You kept to the plan at the gym and added a little weight.', 'The gym was quiet and you got through the whole routine.'],
  swim: ['Lanes, chlorine, and a proper appetite afterwards.', 'Forty lengths and a slow walk home.', 'You swam until your arms were tired, then lay in the sun.', 'A cold start in the pool, then it felt easy.'],
  read: ['Ninety pages read. Some of it stays.', 'You finished a book you had put off for months.', 'A few evenings with a good book and you lost track of the time.', 'You read slowly and underlined the parts you wanted to keep.'],
  meditate: ['Twenty quiet minutes. The noise in your head gets smaller.', 'You sat still and let the thoughts pass without chasing them.', 'A calm ten minutes before the day began.'],
  hangout: ['No plan, three hours, and a bond that got the exercise it needed.', 'You lost an afternoon talking about nothing and it did you good.', 'A long evening with friends, and the week felt lighter after.'],
  course: ['A certificate, some new people, and a thing you can now do.', 'Evenings of classes for a piece of paper that says you stuck with it.', 'The course ended. You know more than you did, and it shows in small ways.', 'Another course finished. The notes go on the shelf; the habit of learning stays.'],
  haircut: ['Fresh cut, and strangers treat you differently for a week.', 'A trim, a mirror check, and a quiet nod at the result.', 'The barber took a little off and you walked out lighter.', 'New cut. People notice for two days, then it is just your hair again.'],
  skincare: ['Clean face, no breakouts. It costs a little every month.', 'Ten minutes of routine and the mirror is a little kinder.', 'Kept up the routine, and your skin shows it.'],
  dentist: ['Scale and polish. A smile you do not think about is a smile that works.', 'The chair, the light, the rinse, and done for another six months.', 'Clean bill from the dentist. You hear the drill in your head anyway.'],
  club: ['A room of strangers who are not strangers by the second visit.', 'You showed up, joined in, and left with two new names in your phone.', 'Same people, same table, and the evening went too fast.'],
  volunteer: ['A morning you did not get paid for, and a reason to be up for it.', 'Hours given away, and you came home richer anyway.', 'You helped where help was short. Nobody clapped; it mattered anyway.'],
  drink: ['Two beers become a bottle and a taxi home at two in the morning.', 'A slow evening over drinks, and a head that knows it in the morning.', 'One drink became four. The wallet and the head both paid.'],
  smoke: ['Relief for four minutes, and a smell that stays on your coat.', 'A cigarette on the balcony, watching the street go by.', 'Another pack gone. The chest notices before the mind admits it.'],
  gamble: ["One day's pay on the table.", 'A night at the tables. The house won, as it usually does.', 'You chased a loss and found another one.'],
  lottery: ['A ticket, a number you will think about for six days.', 'Another ticket. The draw came and went without you.', 'You picked the same numbers again. Someone has to win, you tell yourself.'],
  party: ['Music until sunrise and a head that pays for it the next morning.', 'A loud night, sore feet, and a story you will retell badly.', 'You danced, you laughed, you slept until noon.']
};
/* v676m - ONE OWNER FOR A PROGRAM'S ELIGIBILITY (parent ruling, 5 Dec 2026). The card said "Citizens only" over a live Buy
   button, because the rule lived only here, inside the press: he was refused after he committed rather than before. The card
   and this function now read this one predicate, and it returns the words the card prints beside the disabled button. */
export function compoundProgramBlock(S, dev, targetCountry) {
  if (!dev) return '';
  const market = targetCountry || S.country;
  if (dev.program === 'expat_only' && !(S.homeCountry === 'egy' && S.country !== 'egy')) return 'Egyptian expats only';
  if (dev.program === 'citizen_subsidy' && !(S.legal && Array.isArray(S.legal.citizenships) && S.legal.citizenships.includes(market))) return 'Citizens only';
  if (market === 'sau' && dev.program === 'citizen_subsidy' && S.player.age < 20) return 'Saudi citizens, from 20';
  return '';
}

/* Full review A: the first-home state grant, one owner for the card
   quote and the charge. Saudi Sakani 150,000 SAR (citizen, first home,
   20+, from 2017, price floored at 40% of the raw price) and the UAE
   Sheikh Zayed Housing grant 350,000 AED (citizen, first home, 21+,
   floored at 35%). grantNative is what is actually taken off, which is
   less than the headline grant when the floor binds; the quote prints
   that figure and the charge takes off that figure. */
export function firstHomeGrantNative(S, targetCountry, rawNativePrice) {
  const raw = Math.max(0, Math.round(rawNativePrice || 0));
  const citizen = (c) => !!(S.legal && Array.isArray(S.legal.citizenships) && S.legal.citizenships.includes(c));
  const firstHome = !(S.housing?.properties || []).length;
  if (targetCountry === 'sau' && citizen('sau') && firstHome && S.player.age >= 20 && S.year >= 2017) {
    const priceNative = Math.max(Math.round(raw * 0.4), raw - Math.round(eraLocalCost(150000, 'sau', S.year)));
    return { grantNative: raw - priceNative, priceNative, label: 'Sakani first-home grant' };
  }
  if (targetCountry === 'uae' && citizen('uae') && firstHome && S.player.age >= 21) {
    const priceNative = Math.max(Math.round(raw * 0.35), raw - Math.round(eraLocalCost(350000, 'uae', S.year)));
    return { grantNative: raw - priceNative, priceNative, label: 'Sheikh Zayed Housing grant' };
  }
  return { grantNative: 0, priceNative: raw, label: null };
}

export function buyCompoundOrDistrictUnit(S, opts = {}) {
  ensureExtendedState(S);
  const targetCountry = opts.country || S.country;
  const compounds = COMPOUNDS_BY_COUNTRY[targetCountry] || [];
  const districts = NEIGHBORHOODS_BY_COUNTRY[targetCountry] || [];
  /* Full review A: a stale development id refuses and charges nothing.
     It never falls back to the first place in the catalogue and buys a
     different home. An omitted id keeps the old default for internal
     routes; a provided id must be the place that was quoted. */
  const dev = opts.devId
    ? (compounds.find(c => c.id === opts.devId) || districts.find(d => d.id === opts.devId) || null)
    : (compounds[0] || districts[0] || null);
  if (!dev) return { ok: false, msg: 'That place is not on the market any more. Nothing was bought and nothing was charged.' };
  if (compounds.includes(dev) && !compoundOnMarket(dev, targetCountry, S.year)) return { ok: false, msg: 'That place is not on the market yet. Nothing was signed and nothing was charged.' };
  /* Weak3 slice B: a district is era-gated in the charge the same way the
     list filters it; a stale district id from before its launch year
     refuses instead of buying a quarter that does not exist yet. */
  if (!compounds.includes(dev) && dev.launchYear && dev.launchYear > S.year) return { ok: false, msg: 'That place is not on the market yet. Nothing was signed and nothing was charged.' };

  /* Enforce Special National Program Eligibility Rules! */
  const programBlock = compoundProgramBlock(S, dev, targetCountry);
  if (programBlock) return { ok: false, msg: `${programBlock}. Nothing was signed and nothing was charged.` };
  const ownBlock = propertyOwnershipBlock(S, targetCountry, dev);
  if (ownBlock) return { ok: false, msg: ownBlock };

  /* A missing or stale unit id must never buy a different property. */
  const unit = PROPERTY_UNITS.find(u => u.id === opts.unitId);
  if (!unit) return { ok: false, msg: 'That property type is not on the market any more. Nothing was bought and nothing was charged.' };
  if(unit.countries&&!unit.countries.includes(targetCountry))return {ok:false,msg:'That property style is not offered in this country.'};
  /* A repeat press in the same month is the same purchase, not a second
     identical home: buying another like it is next month's decision. */
  if ((S.housing.properties || []).some(p => p.catalogId === dev.id && p.unitId === unit.id && p.boughtYear === S.year && p.boughtMonth === S.month))
    return { ok: false, msg: `You already bought a ${unit.name} at ${dev.name} this month. Nothing was signed and nothing was charged again.` };
  /* Full review A: stale finish and payment-plan ids refuse the same
     way; a plan from another country is not on this market. */
  const finish = opts.finishId ? FINISHING_TIERS.find(f => f.id === opts.finishId) : FINISHING_TIERS[2];
  if (!finish) return { ok: false, msg: 'That finishing tier is not on offer any more. Nothing was bought and nothing was charged.' };
  const plan = opts.planId ? PAYMENT_PLANS.find(p => p.id === opts.planId) : PAYMENT_PLANS[0];
  if (!plan) return { ok: false, msg: 'That payment plan is not on offer any more. Nothing was bought and nothing was charged.' };
  if (!paymentPlanOnMarket(plan, targetCountry, S.year)) return { ok: false, msg: 'That payment plan is not offered in this country. Nothing was signed and nothing was charged.' };

  /* v2.45: BIS house-price factor, not CPI (see economy.js HOUSE_PRICE_FACTOR_SERIES). */
  const basePpmLocal = eraLocalHouseCost(dev.ppm2026, targetCountry, S.year);
  let rawNativePrice = Math.round(basePpmLocal * pricedPropertyArea(unit) * unit.priceMult * finish.costMult * (plan.totalMarkup || 1.0));

  const grant = firstHomeGrantNative(S, targetCountry, rawNativePrice);
  rawNativePrice = grant.priceNative;
  const stateGrantNote = grant.grantNative > 0
    ? ` The ${grant.label} took ${formatMoney(grant.grantNative, targetCountry)} off the price.`
    : '';

  const downPct = planDownPct(plan);
  const nativeDown = Math.round(rawNativePrice * downPct);
  const downInPlayer = Math.round(convertCurrency(nativeDown, targetCountry, S.country, S.year));

  const months = (plan.years || 0) * 12;
  /* v2.45: bank-mortgage plans (aprModel) amortise at the era's real
     mortgage rate — the plan's aprModel field was dead data before, so a
     "25-year bank mortgage" charged 0% interest in every era. Developer
     plans keep their flat disclosed markup (Aqsat style). */
  let nativeRem = months > 0 ? (rawNativePrice - nativeDown) : 0;
  let nativeMonthlyInst = months > 0 ? Math.round(nativeRem / months) : 0;
  /* Weak10-A: one priced rate (mortgageRateFor — era, country, plan
     add-on, this borrower's score) feeds the monthly payment, the approval, the plan words and the bank record; the
     listing quoted the same function, so quote and charge agree. */
  const mortgageRate = months > 0 && plan.aprModel ? mortgageRateFor(S, targetCountry, plan) : null;
  if (mortgageRate != null) {
    nativeMonthlyInst = Math.round(monthlyMortgagePayment(rawNativePrice - nativeDown, plan.years, mortgageRate));
    nativeRem = Math.round(nativeMonthlyInst * months);
  }
  /* Weak31-A: murabaha/musharaka plans price through the one Islamic
     quote on the cash price (totalMarkup is 1 on these plans, so
     rawNativePrice is the cash price after any grant). The listing
     quotes the same function, so quote and charge agree. */
  let islamicQuote = null;
  if (months > 0 && plan.islamicKind) {
    islamicQuote = islamicHomeQuote(S, { kind: plan.islamicKind, country: targetCountry,
      cashPriceNative: rawNativePrice, downNative: nativeDown, years: plan.years });
    if (!islamicQuote.ok) return { ok: false, msg: islamicQuote.words };
    nativeMonthlyInst = islamicQuote.monthlyNative;
    nativeRem = islamicQuote.totalNative - nativeDown;
  }
  /* GAME DESIGN: an instalment plan's mark-up is the cost of credit, not a bigger house. The home is worth its cash price (the plan's mark-up removed); only the debt carries the mark-up. Cash discounts are unchanged. buyProperty already works this way. */
  const marketNative = (plan.totalMarkup || 1) > 1 ? Math.round(rawNativePrice / plan.totalMarkup) : rawNativePrice;
  /* v2.45: for an amortised mortgage the interest share of the debt is
     (total repayments - principal), disclosed on the deed as markupShare. */
  const mortgageInterestShare = months > 0 && plan.aprModel && nativeRem > 0
    ? Math.min(0.9, Math.max(0, (nativeRem - (rawNativePrice - nativeDown)) / nativeRem))
    : 0;

  /* Every instalment plan asks first, like every other loan: a bank
     mortgage and a developer/builder plan alike are checked against
     income, payments already owed, credit score and residence, so a
     builder plan is no way round affordability. */
  let approval = null;
  if (months > 0) {
    approval = bankLoanApproval(S, {
      monthlyLocal: Math.round(convertCurrency(nativeMonthlyInst, targetCountry, S.country, S.year)),
      amountLocal: Math.round(convertCurrency(rawNativePrice - nativeDown, targetCountry, S.country, S.year)) });
    if (!approval.ok && !plan.aprModel && !plan.islamicKind) { /* Weak31-A: Islamic bank finance keeps the bank income rule */
      /* A developer/builder plan is also affordable when the money
         already held covers every remaining instalment after the
         first payment: the builder is secured by the title, and a
         cash-rich buyer with no wage is not a credit risk. A bank
         mortgage keeps the bank's income rule either way. */
      const remainingInPlayer = Math.round(convertCurrency(nativeRem, targetCountry, S.country, S.year));
      const closingInPlayer = Math.round(convertCurrency(closingCostsQuote(S, marketNative, targetCountry).native, targetCountry, S.country, S.year));
      const heldAfterFirst = (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) - downInPlayer - closingInPlayer;
      if (heldAfterFirst >= remainingInPlayer && S.year > S.money.bankruptUntilYear) {
        approval = { ...approval, ok: true, msg: `The builder accepted it: the money you hold covers the ${formatMoney(remainingInPlayer, S.country)} of instalments left after the first payment.` };
      }
    }
    if (!approval.ok) return { ok: false, msg: approval.msg, approval };
  }
  // Pricing and state grants stay here; the purchase itself goes through the
  // ONE property-buy core (D1) — same ledger, same instalment chain, same
  // move-in rules as buyProperty. (Instalment plans are now blocked during
  // active bankruptcy, as with every other contract.)
  const res = finalizePropertyPurchase(S, {
    catalogId: dev.id,
    unitId: unit.id,
    styleId: unit.styleId || null,
    hasGarden: unit.hasGarden === true || /garden/i.test(unit.name),
    hasPool: unit.hasPool === true || /private.pool/i.test(unit.name),
    name: `${dev.name}, ${unit.name}`,
    country: targetCountry,
    city: dev.city || getCountry(targetCountry).cities[0],
    district: dev.district || dev.name,
    tier: dev.tier,
    rooms: unit.rooms,
    areaM2: unit.area,
    ...propertyAreas(unit),
    outdoorAnnualNative:outdoorAnnualBudget(unit,basePpmLocal),
    shape: unit.shape || 'apartment',
    finishing: finish.id,
    nativeValue: marketNative,
    nativeMonthlyRent: 0, /* v646 - set below from effectiveMonthlyRentNative, the one rent owner (it was a typed yield x the finish) */
    downInPlayerLocal: downInPlayer, dev,
    happinessBoost: Math.max(2, finish.hap + 4)
  }, months > 0 ? (islamicQuote ? islamicHomePlan(S, islamicQuote, approval)
    : { months, nativeRemaining: nativeRem, nativeMonthlyInst, planKind: plan.aprModel ? `${plan.label} at ${(mortgageRate * 100).toFixed(1)}%/yr` : plan.label, markupShare: plan.aprModel ? mortgageInterestShare : (nativeRem > 0 ? Math.min(0.9, Math.max(0, (rawNativePrice - marketNative) / nativeRem)) : 0), approval, bankKind: plan.aprModel ? 'mortgage' : 'developer', lender: plan.aprModel ? 'Bank' : 'Developer', annualRate: mortgageRate }) : null,
  { moveIn: finish.canLive && opts.moveIn !== false });
  if (!res.ok) return res;
  const prop = res.prop;
  writeStoredRent(S, prop); /* v676aw - one writer for the stored rent */

  /* Check Automatic Investor Golden Visa / Saudi 4M SAR Premium Residency Triggers! */
  checkRealEstateResidencyUnlocks(S, prop);

  recordJournal(
    S,
    `Acquired ${prop.name} (${unit.area} m², ${finish.label}) under ${plan.label}.${stateGrantNote}`,
    'milestone'
  );
  return { ok: true, msg: `Acquired ${prop.name}!`, prop, closingCostsLocal: res.closingCostsLocal, grantNative: grant.grantNative, grantLabel: grant.label };
}

/* v675 - exported so the thresholds can be tested directly against a home's grown value. */
export function checkRealEstateResidencyUnlocks(S, prop) {
  /* v675 - A THRESHOLD TESTS WHAT THE HOME IS WORTH NOW, NOT WHAT IT COST. Both golden-visa rules below used to read
     nativeValue, which is the price in valueYear's money: a home bought in 1995 was judged by its 1995 price for ever, so
     its appreciation never crossed the line, and a home that had fallen in value still qualified. The value the owner
     computes for this year, converted into the home's own country and including the improvements, is the number read. */
  const grownNativeValue = Math.round(convertCurrency(propertyValueLocal(S, prop), S.country, prop.country, S.year));
  /* Saudi Arabia 4,000,000 SAR Mortgage-Free Residential Property -> Real Estate Owner Premium Residency! */
  if (
    prop.country === 'sau' &&
    S.year >= 2024 &&
    !S.legal.citizenships.includes('sau') &&
    prop.monthsLeft === 0 &&
    grownNativeValue >= 4000000
  ) {
    if (S.country === 'sau') {
      transitionResidency(S, 'golden_visa', { permitName: 'Saudi Real-Estate Premium Residency (Iqama Mumayaza)', expiresYear: null, force: true });
      recordJournal(S, 'Your unencumbered home over 4,000,000 SAR qualified you for Saudi Premium Residency. It is granted.', 'visa');
    } else if (!prop.goldenEligibilityNoted) {
      prop.goldenEligibilityNoted = true;
      recordJournal(S, 'Your Saudi home is worth over 4,000,000 SAR with no loan on it. That can qualify you for Premium Residency if you live there; nothing is granted while you live elsewhere.', 'visa');
    }
  }

  /* UAE 2,000,000 AED Property Value -> 10-Year UAE Golden Visa! */
  if (
    prop.country === 'uae' &&
    S.year >= 2019 &&
    !S.legal.citizenships.includes('uae') &&
    grownNativeValue >= 2000000
  ) {
    if (S.country === 'uae') {
      transitionResidency(S, 'golden_visa', { permitName: '10-Year UAE Real-Estate Golden Visa', expiresYear: S.year + 10, force: true });
      recordJournal(S, 'Your UAE home over 2,000,000 AED qualified you for the 10-year Golden Visa. It is granted.', 'visa');
    } else if (!prop.goldenEligibilityNoted) {
      prop.goldenEligibilityNoted = true;
      recordJournal(S, 'Your UAE home is worth over 2,000,000 AED. That can qualify you for the 10-year Golden Visa if you live there; nothing is granted while you live elsewhere.', 'visa');
    }
  }
}

/* Batch26/27 — who lives in the home decides what work the owner can
   do inside it. A long-term tenant's home is their home while the
   lease runs: the owner does not walk in and furnish, remodel,
   refinish or take things out of it as if it stood empty. Batch27
   adds the way through that was missing: ask the named tenant first.
   The tenant says yes or no from how things stand between you, how
   much lease is left, and how much trouble the work makes; you can
   ask with no offer, offer money for the trouble, or offer a rent
   break. A yes is recorded on the tenancy and opens that one kind of
   work; the money or rent break is settled when the work is done,
   never on a refusal. With no yes recorded the plain answer stays a
   lock, shown on the button before any tap and refused again here
   before any charge. Landlord work stays allowed: repairing a thing
   that stopped working, renovating pipes/walls, outside walls, a
   wing and outside upgrades (solar, pool, generator). Holiday guests
   who are staying there now block inside work outright — short-stay
   guests are not asked; between guests the home furnishes to the
   standard below. An empty home and the home you live in need no
   consent and furnish as normal. A shop or office tenant is asked
   the same way before the owner fits the place out. */
export function homeWorkOccupancy(S, prop) {
  if (!prop || typeof prop !== 'object') return 'gone';
  const h = (S && S.housing) || {};
  if (prop.ownerOccupied) return 'lived-in';
  const tenantOf = (rec) => {
    const t = rec && rec.landlord && rec.landlord.tenant;
    if (!t || rec.tenantMode === 'short_term' || rec.ownerOccupied) return null;
    const leaseLeft = Number(rec.landlord.lease && rec.landlord.lease.monthsLeft) || 0;
    return (rec.rentedOut || leaseLeft > 0) ? t : null;
  };
  /* A tenant on a lease wins over a stale record that still points
     at this home as yours (you moved out, the pointer stayed). */
  if (tenantOf(prop)) return 'tenant';
  if (Array.isArray(prop.units) && prop.units.some(u => tenantOf(u))) return 'tenant';
  /* Guests staying there now (a named record on a short-stay home)
     block inside work; they are not asked for consent. */
  const guestsIn = (rec) => !!(rec && rec.tenantMode === 'short_term' && rec.landlord && rec.landlord.tenant && !rec.ownerOccupied);
  if (guestsIn(prop)) return 'guests';
  if (Array.isArray(prop.units) && prop.units.some(u => guestsIn(u))) return 'guests';
  if (h.mode === 'owned' && (h.currentHomeId === prop.id || h.currentHomeUnitId === prop.id)) return 'lived-in';
  if (prop.tenantMode === 'short_term') return 'holiday';
  if (prop.rentedOut) return 'listed'; /* let, no tenant yet: empty between tenants */
  return 'empty';
}

export function letHomeWorkLock(S, prop, workKind) {
  const occ = homeWorkOccupancy(S, prop);
  const name = (prop && (prop.unitLabel || prop.name)) || 'This home';
  if (occ === 'guests') {
    const reason = 'Holiday guests are staying there now, so no work goes on inside';
    const way = 'Furnish and do room work between guests. Guests are not asked for consent';
    return { ok: false, locked: true, guests: true, tenantName: null,
      reason, way, msg: `${name}: ${reason}. ${way}. Nothing was charged.` };
  }
  if (occ !== 'tenant') return null;
  /* A recorded yes from the tenant opens that one kind of work. */
  if (workKind && hasTenantWorkConsent(S, prop, workKind)) return null;
  const units = Array.isArray(prop.units) ? prop.units : [];
  const tenant = (prop.landlord && prop.landlord.tenant)
    || (units.find(u => u && u.landlord && u.landlord.tenant) || {}).landlord?.tenant
    || null;
  const commercial = ['shop', 'office'].includes(prop.kind || prop.shape);
  /* Batch45 playtest: a shop or office tenant does not live there. */
  const who = tenant && tenant.name
    ? `${tenant.name} ${commercial ? ((prop.kind || prop.shape) === 'office' ? 'works there' : 'trades there') : 'lives there'}`
    : commercial ? `A tenant ${(prop.kind || prop.shape) === 'office' ? 'works' : 'trades'} there` : 'A tenant lives there';
  const reason = commercial
    ? `${who} on a lease, so the inside is theirs to trade from for now`
    : `${who} on a lease, so the inside is their home for now`;
  const way = units.length
    ? 'Ask the tenant on that flat or shop itself, or wait until they move out. Repairs and outside work can still be done'
    : `Ask ${tenant && tenant.name ? tenant.name : 'the tenant'} first, with money for the trouble or a rent break, or wait until ${commercial ? 'the lease ends' : 'they move out'}. Repairs and outside work can still be done`;
  return { ok: false, locked: true, tenantName: (tenant && tenant.name) || null,
    reason, way, msg: `${name}: ${reason}. ${way}. Nothing was charged.` };
}

/* ---- Batch27: asking the tenant ------------------------------------
   One record per ask on prop.landlord.workConsent, so the answer,
   the offer and the terms stay with the tenancy. A yes opens that
   one kind of work for this month and the next two; the promised
   money or rent break settles only when the work is actually done.
   A no is recorded too: asking again the same month takes a better
   offer, not the same ask tapped again. */
export const TENANT_WORK_KINDS = {
  furnish: { label: 'Furnish a room', disruption: 10, benefit: 5,
    trouble: 'workers in one room for a day or two' },
  thing: { label: 'Buy or sell a thing in a room', disruption: 5, benefit: 0,
    trouble: 'a short visit to bring a thing in or take one out' },
  remodel: { label: 'Change what a room is for', disruption: 25, benefit: 0,
    trouble: 'building work inside for days, with noise and dust' },
  refinish: { label: 'Redo the inside finish', disruption: 20, benefit: 5,
    trouble: 'painters and workers through the home for days' },
  upgrade: { label: 'Put in an inside improvement', disruption: 15, benefit: 5,
    trouble: 'workers inside for a day or two' },
  fitout: { label: 'Fit out the place', disruption: 30, benefit: 5,
    trouble: 'the place shut or half shut while the work is done' }
};
const CONSENT_OFFERS = [
  { id: 'ask', rank: 0, lift: 0 },
  { id: 'pay', rank: 1, lift: 20 },
  { id: 'rent_break', rank: 2, lift: 30 }
];
const consentMonthIndex = (S) => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);

function tenantOnRecord(prop) {
  const t = prop && prop.landlord && prop.landlord.tenant;
  if (!t || prop.tenantMode === 'short_term' || prop.ownerOccupied) return null;
  const leaseLeft = Number(prop.landlord.lease && prop.landlord.lease.monthsLeft) || 0;
  return (prop.rentedOut || leaseLeft > 0) ? t : null;
}
function consentRecords(prop) {
  const list = prop && prop.landlord && prop.landlord.workConsent;
  return Array.isArray(list) ? list : [];
}
/* The recorded yes that opens this work, if there is one. It belongs
   to the tenant who gave it and goes stale after two months. */
export function hasTenantWorkConsent(S, prop, workKind) {
  const tenant = tenantOnRecord(prop);
  if (!tenant || !TENANT_WORK_KINDS[workKind]) return null;
  const now = consentMonthIndex(S);
  return consentRecords(prop).find(r => r && r.decision === 'yes' && !r.used
    && r.work === workKind && r.tenantName === tenant.name
    && (!r.tenantPersonId || !tenant.personId || r.tenantPersonId === tenant.personId)
    && now - ((Number(r.year) || 0) * 12 + (Number(r.month) || 1)) >= 0
    && now - ((Number(r.year) || 0) * 12 + (Number(r.month) || 1)) <= 2) || null;
}
function consentRentLocal(S, prop) {
  const lease = prop && prop.landlord && prop.landlord.lease;
  const native = (lease && Number(lease.rentNative) > 0)
    ? Number(lease.rentNative)
    : (Number(prop && prop.nativeMonthlyRent) || 0);
  if (!(native > 0)) {
    /* A lease with no rent on it: price the offers off the value,
       about money, rather than offering about nothing. */
    const value = Number(prop && prop.valueInPlayerMoney) || 0;
    return value > 0 ? Math.round(value * 0.004) : 0;
  }
  return Math.max(0, Math.round(convertCurrency(native, prop.country || S.country, S.country, S.year)));
}
/* What asking looks like before any tap: who is asked, why they must
   be asked, what each offer is worth about, and which way it will
   probably go. The score is the tenant's own facts — how things
   stand between you, lease left, trouble of the work, the offer —
   never a bare dice roll. */
export function tenantWorkConsentQuote(S, prop, workKind = 'furnish') {
  const kind = TENANT_WORK_KINDS[workKind] || TENANT_WORK_KINDS.furnish;
  const occ = homeWorkOccupancy(S, prop);
  const tenant = tenantOnRecord(prop);
  const name = (prop && (prop.unitLabel || prop.name)) || 'This place';
  const rentLocal = consentRentLocal(S, prop);
  const compLocal = roundSaleMoney(rentLocal / 4);
  const rentBreakLocal = roundSaleMoney(rentLocal / 2);
  const base = { work: workKind, label: kind.label, trouble: kind.trouble,
    occupancy: occ, tenantName: (tenant && tenant.name) || null,
    rentLocal, compLocal, rentBreakLocal, consent: null, offers: [] };
  if (occ === 'guests') return { ...base, needed: false, blocked: true,
    line: 'Holiday guests are staying there now, so no work goes on inside. Furnish between guests; guests are not asked for consent.' };
  if (!tenant || occ !== 'tenant') return { ...base, needed: false, blocked: false,
    line: occ === 'lived-in' ? 'You live there, so there is nobody to ask.'
      : occ === 'holiday' ? 'No guests are staying there now, so you can furnish between guests without asking anyone.'
      : 'Nobody lives there, so there is nobody to ask.' };
  const leaseLeft = Math.max(0, Math.round(Number(prop.landlord.lease && prop.landlord.lease.monthsLeft) || 0));
  const relationship = Number.isFinite(Number(tenant.relationship)) ? Math.round(Number(tenant.relationship)) : 60;
  const relWord = relationship >= 75 ? 'You get on well'
    : relationship >= 55 ? 'Things are fine between you'
    : relationship >= 35 ? 'Things are strained between you'
    : 'Things are bad between you';
  const leaseAdj = leaseLeft <= 2 ? -15 : leaseLeft <= 5 ? -5 : leaseLeft >= 12 ? 5 : 0;
  const leaseWord = leaseLeft <= 2
    ? `The lease ends in ${leaseLeft} month${leaseLeft === 1 ? '' : 's'}, so work now helps ${tenant.name} little`
    : `${leaseLeft} months left on the lease`;
  const scoreFor = (offer) => relationship + leaseAdj + kind.benefit - kind.disruption + offer.lift;
  const offers = CONSENT_OFFERS.map(o => ({ id: o.id, rank: o.rank,
    compLocal: o.id === 'pay' ? compLocal : 0,
    rentBreakLocal: o.id === 'rent_break' ? rentBreakLocal : 0,
    likely: scoreFor(o) >= 55 ? 'yes' : 'no',
    label: o.id === 'ask' ? 'Ask, no offer'
      : o.id === 'pay' ? `Offer about ${aboutMoney(compLocal, S.country)} for the trouble`
      : `Offer a rent break of about ${aboutMoney(rentBreakLocal, S.country)}` }));
  const firstYes = offers.find(o => o.likely === 'yes');
  const hint = offers[0].likely === 'yes'
    ? `${tenant.name} will probably say yes even with no offer.`
    : firstYes
      ? `Asking with no offer will probably get a no. ${firstYes.id === 'pay' ? 'Money for the trouble' : 'A rent break'} will probably get a yes.`
      : `${tenant.name} will probably say no, even with a rent break. Waiting until ${['shop', 'office'].includes(prop.kind || prop.shape) ? 'the lease ends' : 'they move out'} may be the only way.`;
  return { ...base, needed: true, blocked: false, leaseMonthsLeft: leaseLeft,
    relationship, relationshipWord: relWord, offers,
    consent: hasTenantWorkConsent(S, prop, workKind),
    reason: ['shop', 'office'].includes(prop.kind || prop.shape)
      ? `${tenant.name} ${(prop.kind || prop.shape) === 'office' ? 'works' : 'trades'} there on a lease, so the inside is theirs to trade from for now and work inside needs their yes first.`
      : `${tenant.name} lives there on a lease, so the inside is their home for now and work inside needs their yes first.`,
    line: `${name}: ${tenant.name} must say yes first. ${relWord}. ${leaseWord}. The work means ${kind.trouble}. ${hint}` };
}
/* The gate every inside-work action passes: guests and a tenant who
   has not said yes refuse plainly before any charge; a recorded yes
   carries what was promised, to settle when the work is done. */
function tenantWorkGate(S, prop, workKind) {
  const lock = letHomeWorkLock(S, prop, workKind);
  if (lock) return { lock };
  const consent = hasTenantWorkConsent(S, prop, workKind);
  return { consent, compLocal: consent ? (Number(consent.compLocal) || 0) : 0 };
}
function settleTenantWorkConsent(S, prop, workKind) {
  const consent = hasTenantWorkConsent(S, prop, workKind);
  if (!consent) return '';
  consent.used = true;
  consent.usedYear = S.year; consent.usedMonth = S.month;
  const tenant = tenantOnRecord(prop);
  const name = prop.unitLabel || prop.name || 'the place';
  let note = '';
  if (consent.compLocal > 0) {
    walletMove(S, -consent.compLocal, `Paid ${consent.tenantName} for the trouble of work inside ${name}`, 'housing');
    note = ` ${consent.tenantName} was paid about ${aboutMoney(consent.compLocal, S.country)} for the trouble, as agreed.`;
  } else if (consent.rentBreakLocal > 0) {
    prop.landlord.rentBreak = { amountLocal: consent.rentBreakLocal,
      tenantName: consent.tenantName, work: workKind,
      agreedYear: S.year, agreedMonth: S.month };
    note = ` The next rent ${consent.tenantName} pays is about ${aboutMoney(consent.rentBreakLocal, S.country)} less, as agreed.`;
  }
  if (tenant && Number.isFinite(Number(tenant.relationship))) {
    tenant.relationship = clamp(Number(tenant.relationship)
      + (consent.offer === 'rent_break' ? 4 : consent.offer === 'pay' ? 3 : -2));
  }
  recordJournal(S, `${consent.tenantName} had said yes to work inside ${name}, and it is done.${note}`, 'housing');
  return note;
}
function findOwnedPlace(S, propId) {
  for (const pr of (S.housing && S.housing.properties) || []) {
    if (pr.id === propId) return { prop: pr, building: null };
    const unit = (pr.units || []).find(u => u && u.id === propId);
    if (unit) return { prop: unit, building: pr };
  }
  return null;
}
export function askTenantWorkConsent(S, propId, workKind, offerId = 'ask') {
  ensureExtendedState(S);
  const found = findOwnedPlace(S, propId);
  if (!found) return { ok: false, msg: 'That place is not yours any more, so nothing was changed and nothing was charged.' };
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const kind = TENANT_WORK_KINDS[workKind];
  if (!kind) return { ok: false, msg: 'That work is not on the list, so nobody was asked and nothing was charged.' };
  const commercial = ['shop', 'office'].includes(prop.kind || prop.shape);
  if (commercial && workKind !== 'fitout') {
    return { ok: false, msg: `${prop.unitLabel || prop.name} is ${prop.kind === 'office' || prop.shape === 'office' ? 'an office' : 'a shop'}, not a home. Ask its tenant about fitting the place out instead. Nothing was charged.` };
  }
  if (!commercial && workKind === 'fitout') {
    return { ok: false, msg: `${prop.unitLabel || prop.name} is a home, not a shop or office. Ask about furnishing or room work instead. Nothing was charged.` };
  }
  const quote = tenantWorkConsentQuote(S, prop, workKind);
  if (quote.blocked) return { ok: false, blocked: true, guests: true, msg: `${quote.line} Nothing was charged.` };
  if (Array.isArray(prop.units) && prop.units.length && quote.occupancy === 'tenant') {
    return { ok: false, locked: true, msg: `${prop.name} holds more than one home or shop. Ask the tenant on that flat or shop itself. Nothing was charged.` };
  }
  if (!quote.needed) return { ok: true, needed: false, msg: `${quote.line} Nothing was charged.` };
  const tenant = tenantOnRecord(prop);
  const existing = hasTenantWorkConsent(S, prop, workKind);
  if (existing) {
    return { ok: true, needed: true, already: true, consent: existing,
      msg: `${tenant.name} already said yes to this work. It stays open this month and the next two, and what was promised is settled when the work is done.` };
  }
  const offer = quote.offers.find(o => o.id === offerId) || quote.offers[0];
  const refused = consentRecords(prop).filter(r => r && r.decision === 'no'
    && r.work === workKind && r.tenantName === tenant.name
    && Number(r.year) === Number(S.year) && Number(r.month) === Number(S.month));
  if (refused.some(r => (CONSENT_OFFERS.find(o => o.id === r.offer) || CONSENT_OFFERS[0]).rank >= offer.rank)) {
    return { ok: false, refused: true, alreadyRefused: true, tenantName: tenant.name,
      msg: `${tenant.name} already said no to this work this month. A better offer may change their mind, or ask again next month. Nothing was charged.` };
  }
  const yes = offer.likely === 'yes';
  const why = yes
    ? (offer.id === 'ask' ? 'the trouble is small and things are fine between you'
      : offer.id === 'pay' ? 'the money for the trouble makes it fair'
      : 'the rent break makes it worth the trouble')
    : (quote.leaseMonthsLeft <= 2 ? 'the lease ends soon, so the work helps them little'
      : quote.relationship < 35 ? 'things are bad between you'
      : 'the trouble is not worth it to them');
  if (!prop.landlord || typeof prop.landlord !== 'object') prop.landlord = {};
  if (!Array.isArray(prop.landlord.workConsent)) prop.landlord.workConsent = [];
  const record = { year: S.year, month: S.month, tenantName: tenant.name,
    tenantPersonId: tenant.personId || null, work: workKind, offer: offer.id,
    decision: yes ? 'yes' : 'no', compLocal: yes ? offer.compLocal : 0,
    rentBreakLocal: yes ? offer.rentBreakLocal : 0, used: false, why };
  prop.landlord.workConsent.push(record);
  if (prop.landlord.workConsent.length > 24) {
    prop.landlord.workConsent.splice(0, prop.landlord.workConsent.length - 24);
  }
  const name = prop.unitLabel || prop.name || 'the place';
  if (!yes) {
    /* A polite ask refused costs nothing and sours nothing: the
       offer ladder the card quoted stays true for the next offer. */
    recordJournal(S, `You asked ${tenant.name} about work inside ${name} and they said no: ${why}.`, 'housing');
    return { ok: false, refused: true, tenantName: tenant.name, consent: record,
      msg: `${tenant.name} said no to ${kind.label.toLowerCase()} at ${name}: ${why}. Nothing was charged. You can offer more, or wait until ${['shop', 'office'].includes(prop.kind || prop.shape) ? 'the lease ends' : 'they move out'}.` };
  }
  const terms = offer.id === 'pay'
    ? `You promised about ${aboutMoney(offer.compLocal, S.country)} for the trouble, paid when the work is done.`
    : offer.id === 'rent_break'
      ? `The next rent they pay will be about ${aboutMoney(offer.rentBreakLocal, S.country)} less, once the work is done.`
      : 'No payment was promised.';
  recordJournal(S, `${tenant.name} said yes to work inside ${name}: ${why}. ${terms}`, 'housing');
  return { ok: true, needed: true, tenantName: tenant.name, consent: record,
    msg: `${tenant.name} said yes to ${kind.label.toLowerCase()} at ${name}: ${why}. ${terms} The work is open now.` };
}
/* Fitting out a shop or office you own: empty, it just costs money;
   with a tenant trading there, their recorded yes comes first. The
   price is about money, rounded: a share of building cost for the
   floor, in the money of its own place and year. */
export function commercialFitOutQuote(S, prop) {
  const area = Math.max(10, Number(prop && prop.areaM2) || 60);
  const country = (prop && prop.country) || S.country;
  const native = area * eraBuildCostPerM2(country, S.year) * 0.15;
  const costLocal = roundSaleMoney(convertCurrency(native, country, S.country, S.year));
  return { areaM2: area, costLocal,
    line: `Fit out the place, about ${aboutMoney(costLocal, S.country)}.` };
}
export function fitOutCommercialUnit(S, propId) {
  ensureExtendedState(S);
  const found = findOwnedPlace(S, propId);
  if (!found) return { ok: false, msg: 'That place is not yours any more, so nothing was changed and nothing was charged.' };
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const kind = prop.kind || prop.shape;
  if (kind !== 'shop' && kind !== 'office') {
    return { ok: false, msg: `${prop.unitLabel || prop.name} is a home, not a shop or office. Furnish its rooms instead. Nothing was charged.` };
  }
  const name = prop.unitLabel || prop.name || 'The place';
  if (prop.fitOut && Number(prop.fitOut.year) === Number(S.year)) {
    return { ok: false, msg: `${name} was already fitted out this year. Nothing was charged.` };
  }
  const gate = tenantWorkGate(S, prop, 'fitout');
  if (gate.lock) return gate.lock;
  const quote = commercialFitOutQuote(S, prop);
  const due = quote.costLocal + gate.compLocal;
  if (S.money.cash < due) {
    return { ok: false, msg: `Need about ${aboutMoney(due, S.country)} to fit out ${name}${gate.compLocal ? `, counting what was promised to ${gate.consent.tenantName} for the trouble` : ''}. Nothing was charged.` };
  }
  const paid = purchase(S, quote.costLocal, `Fitted out ${name}`, 'cash', { category: 'housing' });
  if (!paid.ok) return paid;
  prop.fitOut = { year: S.year, month: S.month, costLocal: quote.costLocal };
  prop.conditionPct = Math.min(100, (Number(prop.conditionPct) || 0) + 20);
  addPropertyGrowthNative(S, prop, Math.round(convertCurrency(quote.costLocal * 0.5, S.country, prop.country || S.country, S.year)));
  if (found.building) syncBuildingTotals(S, found.building);
  const note = settleTenantWorkConsent(S, prop, 'fitout');
  recordJournal(S, `${name} was fitted out for about ${aboutMoney(quote.costLocal, S.country)}.${note}`, 'housing');
  return { ok: true, costLocal: quote.costLocal,
    msg: `${name} is fitted out, about ${aboutMoney(quote.costLocal, S.country)}.${note}` };
}

/* The furnished standard a holiday-guest home is held to. Three
   furnished rooms is the level holidayGuestsQuote already treats as
   fully furnished; fewer rooms book fewer nights, and the card says
   so before the owner chooses. One count, read by screen and test. */
export function holidayFurnishedStandard(prop) {
  const rooms = Object.keys((prop && prop.furnishedRooms) || {}).length;
  const need = 3;
  const met = rooms >= need;
  return { rooms, need, met,
    line: met
      ? `Furnished for guests: ${rooms} room${rooms === 1 ? '' : 's'} done. You can furnish more between guests.`
      : `Guests need a furnished home: ${rooms} of ${need} rooms done. Furnish ${need - rooms} more room${need - rooms === 1 ? '' : 's'} between guests or fewer nights will book.` };
}

/* One quote owner for a finishing upgrade: the button and the charge
   read the same figure. */
export function finishingUpgradeQuote(S, prop, targetFinishId) {
  const curIdx = FINISHING_TIERS.findIndex(f => f.id === (prop && prop.finishing));
  const nextIdx = FINISHING_TIERS.findIndex(f => f.id === targetFinishId);
  if (nextIdx < 0) return { ok: false, msg: 'That finish is not on the card. Nothing was charged.' };
  const nextF = FINISHING_TIERS[nextIdx];
  if (nextIdx <= curIdx) return { ok: false, msg: curIdx === nextIdx
    ? 'That is already the finish in this home. Nothing was charged.'
    : 'A lower finish is not an upgrade, so nothing was changed and nothing was charged.' };
  if (nextF.availableFrom && S.year < nextF.availableFrom)
    return { ok: false, msg: `That finish is not around yet in ${S.year}. Nothing was charged.` };
  const curF = FINISHING_TIERS[Math.max(0, curIdx)];
  const diffMult = Math.max(0.08, nextF.costMult - curF.costMult);
  return { ok: true, costLocal: Math.round((Number(prop.valueInPlayerMoney) || 0) * diffMult * 0.65),
    label: nextF.label, diffMult, nextF };
}

export function upgradePropertyFinishing(S, propId, targetFinishId) {
  const found = ownedPropertyOrRefusal(S, propId, 'Property not found.');
  if (!found.ok) return { ok: false, msg: 'Property not found.' };
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const gate = tenantWorkGate(S, prop, 'refinish'); if (gate.lock) return gate.lock;
  const quote = finishingUpgradeQuote(S, prop, targetFinishId);
  if (!quote.ok) return quote;
  const nextF = quote.nextF;
  const diffMult = quote.diffMult;
  const costPlayer = quote.costLocal;

  if (S.money.cash < costPlayer + gate.compLocal) return { ok: false, msg: `Need ${formatMoney(costPlayer + gate.compLocal, S.country)} for ${nextF.label} finishing works${gate.compLocal ? `, counting what was promised to ${gate.consent.tenantName} for the trouble` : ''}. Nothing was charged.` };
  { const paid = purchase(S, costPlayer, `Upgraded ${prop.name} to ${nextF.label}`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }

  prop.finishing = nextF.id;
  addPropertyGrowthNative(S, prop, Math.round((Number(prop.nativeValue) || 0) * diffMult * 0.85));
  writeStoredRent(S, prop); /* v676aw - one writer for the stored rent; was a typed 6.8% x the finish */
  if (found.building) syncBuildingTotals(S, found.building);

  /* Weak13-C: refinishing used to move the player in silently and
     close their rented lease, with nothing in the message saying so.
     A finish is work on a home, not a move: moving in stays its own
     button on the home's card. */

  if (homeWorkOccupancy(S, prop) === 'lived-in') S.player.vitals.happiness = clamp(S.player.vitals.happiness + 5);
  const note = settleTenantWorkConsent(S, prop, 'refinish');
  const moveNote = homeWorkOccupancy(S, prop) === 'lived-in' ? ''
    : ' You have not moved in; use Move In on its card when you are ready.';
  recordJournal(S, `Completed ${nextF.label} interior finishing on ${prop.name} for ${formatMoney(costPlayer, S.country)}.${moveNote}${note}`, 'milestone');
  return { ok: true, costLocal: costPlayer, msg: `Finished to ${nextF.label}, ${formatMoney(costPlayer, S.country)}.${moveNote}${note}` };
}

/* ============================================================================
   v2.4 FURNISHING — 11 STYLES, PRICED PER ROOM, PER m², PER YEAR
   ----------------------------------------------------------------------------
   Elsayed's rule (2026-11-19): a room costs more by the room, by the square
   metre, and by the year. The flat $780 / $1,850 / $4,200 for every room is
   gone. The price is three things at once:

   1. PER ROOM: the catalogue's real per-room prices (ROOM_FURNITURE_CATALOG
      in megaRealEstate.js, 2026 numbers for egy/usa/sau). A kitchen costs
      more than an office; a living room more than a bathroom.
   2. PER m²: scale by the room's real size from the plan. The reference
      size for each kind is the MEDIAN m² of rooms of that kind across all
      plans in A101_SCHEMATICS (visualEngine3d.js):
        living 57 · kitchen 25 · bedroom 40 · bathroom 18 · kids 32 · office 28
      (medians: living 24,42,44,46,52,62,68,74,88,96 → 57; kitchen
      9,18,20,20,24,26,30,32,36,58 → 25; bedroom 16,22,28,36,40,42,44,64,110
      → 40; bathroom 6,9,10,10,10,10,15,18,18,18,18,24,26,28,38,42,52 → 18;
      kids 18,24,24,32,32,38,46,48,120 → 32; office
      18,19,22,22,28,28,34,38,58,64,78 → 28.)
      Price = catalogue cost × (room_m² / reference_m² for that kind). The
      room's own m² is the FIRST room of that kind on its home's plan (plan
      order); a home shape with no room of that kind falls back to the
      reference median, so the scale is 1. A bigger room of the same kind
      costs more.
   3. PER YEAR, approximately: catalogue costs are 2026 numbers, run through
      the game's own year index (eraLocalCost / priceFactor in economy.js).
      A room furnished in 1970 costs 1970 money; one in 2025 costs 2025
      money. Order: m² scaling first, then the year adjustment, then
      eraLocalCost's own rounding. "Approximately" is Elsayed's word — no
      invented historical furniture prices. Prices are floored at 1 unit of
      local currency: the game's index makes a 1970 Turkish price round to
      0, and a price of 0 is not a real price.

   STYLES (11, Elsayed's list plus four in the same spirit): the 4 catalogue
   tiers anchor 4 styles at 1.0× — Budget tier → budget, Premium → modern,
   Luxury → luxury, Ultra → ultra. The other 7 derive from the nearest
   catalogue tier with a stated multiplier:
     minimalism 1.30× Premium · scandinavian 1.10× Budget · bohemian 1.10× Budget
     industrial 1.05× Premium · classic 1.10× Premium · vintage 1.15× Premium
     antique 1.35× Luxury (above Luxury, as Elsayed put it).
   Minimalism is NOT the cheap one: it is designer minimalism — a single
   Vitra or Cassina chair can cost more than a whole budget set — so it
   anchors to Premium at 1.30×, above Modern and Vintage, below Luxury.
   Budget is the cheapest style of all 11.
   Happiness is the anchor tier's moodBonus plus the style's moodDelta;
   home value is the anchor tier's valueAdd stretched by the multiplier
   (1 + (valueAdd − 1) × mult, no valueAdd on the Budget anchor → 1.0);
   upkeep is the anchor tier's maintenancePerYear, scaled the same way —
   and where the catalogue gives NO maintenance figure for a room
   (bedroom, kids, office have none), upkeep is 2% of the furnishing price
   per year.

   COUNTRIES WITHOUT CATALOGUE PRICES (only egy/usa/sau have them): the
   other 15 countries derive from the USD cost — local2026 =
   convertCurrency(usdCost, 'usa', country, 2026) — then the same m² scale
   and eraLocalCost year adjustment. Every one of the 18 countries gets a
   price; there is no missing-price error. Prices are charged in the
   player's own currency (S.country), the same money the Gehaz credit and
   the wedding charges use.

   WIRING: valueAdd has a clean place — the home's value, the same way a
   remodel lifts it (+4.5%). maintenancePerYear is stored on the home
   record (prop.furnishingUpkeepPerYear, and per room in
   prop.furnishingUpkeepByRoom), shown in the choices, and charged
   monthly by tickRoomItemsMonthly at a twelfth of the quoted year
   (Weak13-C; before that the quoted upkeep was never charged).
   ========================================================================== */

/* The furnishing styles catalogue (reference room sizes, the 11 styles,
   old-quality aliases, era gates) lives in ./furnishingStyles.js — a pure
   leaf module — and is re-exported above; pricing stays here. */

/* One shared helper for the six property actions (v2.4 item C): when the
   named home is not found, refuse and name it — never silently act on the
   first owned home. Returns { ok, prop } or { ok:false, msg }. */
function ownedPropertyOrRefusal(S, propId, noHomeMsg) {
  const list = (S.housing && S.housing.properties) || [];
  if (!list.length) return { ok: false, msg: noHomeMsg };
  const prop = list.find(p => p.id === propId);
  if (prop) return { ok: true, prop, building: null };
  /* A flat inside a building you own is a home of its own: furnishing,
     remodelling and finishing write to that flat, never to the building
     or to the flat next door. The building comes back alongside so its     totals can be re-added from its units afterwards. */
  for (const b of list) {
    const unit = (b.units || []).find(u => u && u.id === propId && u.kind !== 'shop');
    if (unit) return { ok: true, prop: unit, building: b };
  }
  return { ok: false, msg: 'That home is not yours any more, so nothing was changed and nothing was charged.' };
}

/* Single source of truth for furnishing prices: furnishingOptions (the UI)
   and furnishPropertyRoom (the charge) both read this. Returns null when
   the room kind has no catalogue entry. */
function furnishingStylePrice(S, prop, roomKey, styleKey) {
  /* Only the six rooms that exist on the home plans can be furnished —
     the catalogue also lists dining, art, flooring and the like, but no
     plan has a room of those kinds, so there is nothing to furnish. */
  if (!FURNISHABLE_KEYS.includes(roomKey)) return null;
  const style = FURNISHING_STYLES[styleKey] || FURNISHING_STYLES.budget;
  const roomCat = ROOM_FURNITURE_CATALOG[roomKey];
  const tiers = Array.isArray(roomCat?.tiers) ? roomCat.tiers : [];
  const tier = tiers[Math.min(style.anchorTier, Math.max(0, tiers.length - 1))];
  if (!tier) return null;
  const country = S.country;
  /* Batch40 playtest: a 30 m² studio flat (shape apartment, 0
     bedrooms) was priced and journalled as a 46 m² living room and a
     28 m² main bedroom. A studio uses the studio room sizes, and no
     room is bigger than the home it is in. */
  const shape = prop && Number(prop.bedrooms) === 0 && Number(prop.areaM2) > 0 && Number(prop.areaM2) < 35
    ? 'studio' : (prop && prop.shape) || 'apartment';
  const roomM2 = Math.min(
    (FURNISH_ROOM_M2_BY_SHAPE[shape] && FURNISH_ROOM_M2_BY_SHAPE[shape][roomKey]) || FURNISHING_REFERENCE_M2[roomKey],
    Number(prop?.areaM2) > 0 ? Number(prop.areaM2) : Infinity);
  const refM2 = FURNISHING_REFERENCE_M2[roomKey];
  const scale = roomM2 / refM2;
  const usdCost = Number(tier.cost?.usa) || 0;
  const base2026 = tier.cost && tier.cost[country] != null
    ? Number(tier.cost[country])
    : convertCurrency(usdCost, 'usa', country, 2026);
  const priceLocal = Math.max(1, eraLocalCost(base2026 * style.mult * scale, country, S.year));
  const anchorValueAdd = Number(tier.valueAdd) || 1;
  const valueAdd = Math.round((1 + (anchorValueAdd - 1) * style.mult) * 10000) / 10000;
  let maintenancePerYear;
  const maint = tier.maintenancePerYear;
  if (maint) {
    const baseMaint2026 = maint[country] != null
      ? Number(maint[country])
      : convertCurrency(Number(maint.usa) || 0, 'usa', country, 2026);
    maintenancePerYear = Math.max(0, eraLocalCost(baseMaint2026 * style.mult * scale, country, S.year));
  } else {
    maintenancePerYear = Math.max(1, Math.round(priceLocal * 0.02));
  }
  /* Batch31: brands and pieces follow the year too — no Etsy in
     1975, no 55-inch TV or smart fridge before they existed. */
  const eraBrands = (style.brands || []).filter(b =>
    !(b === 'Etsy' && S.year < 2005)
    && !((b === 'IKEA' || b === 'Home Centre') && S.year < 1990));
  if (S.year < 1990 && eraBrands.length < (style.brands || []).length) eraBrands.push('Local furniture shops');
  const brands = [...new Set([...eraBrands, ...((tier.brands) || [])])]
    .filter(b => !(b === 'Etsy' && S.year < 2005)
      && !((b === 'IKEA' || b === 'Home Centre') && S.year < 1990)).slice(0, 5);
  const eraPieces = ((style.pieces && style.pieces[roomKey]) || []).map(p => S.year >= 2010 ? p
    : p.replace(/\b(?:a|an) \d+-inch (?:OLED |8K )?TV/g, 'a colour TV')
       .replace(/\d+-inch (OLED |8K )?TV/g, 'a colour TV')
       .replace(/\d+-inch 8K display/g, 'a large colour TV')
       .replace(/Smart fridge/g, 'Fridge')
       .replace(/smart everything/g, 'the best fittings')
       .replace(/Electric sit-stand desk/g, 'Desk')
       .replace(/laptop riser/g, 'bookshelf')
       .replace(/laptop stand/g, 'desk tidy'));
  const drawing = roomKey === 'living'
    ? (styleKey === 'budget' ? 'assets/furniture/furn_living.jpg'
      : styleKey === 'luxury' ? 'assets/furniture/furn_living_lux.jpg'
      : `assets/furniture/furn_living_${styleKey}.jpg`)
    : FURNISHING_LUX_DRAWING_STYLES.has(styleKey)
      ? `assets/furniture/furn_${roomKey}_lux.jpg`
      : `assets/furniture/furn_${roomKey}.jpg`;
  return {
    key: styleKey, styleName: style.name, tierName: tier.name,
    description: style.description,
    pieces: eraPieces,
    materials: style.materials || [], colours: style.colours || [], brands,
    priceLocal, roomM2, referenceM2: refM2,
    moodBonus: Math.max(0, (Number(tier.moodBonus) || 0) + style.moodDelta),
    valueAdd, maintenancePerYear, eraNote: style.eraNote, drawing
  };
}

/* The 11 furnishing choices for one room of one home — the UI renders
   these and charges exactly the price shown here. */
export function furnishingOptions(S, prop, roomKey) {
  if (!ROOM_FURNITURE_CATALOG[roomKey]) return [];
  return FURNISHING_STYLE_KEYS
    .filter(k => !FURNISHING_STYLE_FROM[k] || S.year >= FURNISHING_STYLE_FROM[k])
    .map(k => furnishingStylePrice(S, prop, roomKey, k))
    .filter(Boolean);
}

/* Furnish a specific room -> Updates 3D Floorplan Blueprint AND builds Gehaz / Qa'ima value! */
/* A shop or office is not a home to furnish with a bedroom: the tenant
   fits out their own business. Plain refusal, no internal id shown. */
function commercialFurnishRefusal(S, propId, wholeBuilding = false) {
  for (const pr of S.housing?.properties || []) {
    const rec = pr.id === propId ? pr : (pr.units || []).find(u => u.id === propId);
    if (!rec) continue;
    const kind = rec.kind || rec.shape;
    if (kind === 'shop' || kind === 'office') {
      const name = rec.unitLabel || rec.name || 'That place';
      return { ok: false, msg: `${name} is ${kind === 'office' ? 'an office' : 'a shop'}, not a home, so there are no home rooms to furnish there. Fit the place out from its card instead; with a tenant trading there, ask them first. Nothing was charged.` };
    }
    /* Batch52 playtest: furnishing or buying a thing for the whole
       building record charged and stranded the room on the building,
       in no flat. Rooms belong to one home; name that home. Repair
       and sell still pass, so a stranded thing can be cleared. */
    if (wholeBuilding && rec === pr && (pr.units || []).length)
      return { ok: false, msg: `${pr.name} holds more than one home or shop. Furnish the home itself, from its own card. Nothing was charged.` };
    return null;
  }
  return null;
}
/* Batch38 playtest: the room key is not English — "Furnished living",
   "Furnished the living in Flat 1A", "in the living". One plain name
   for every room, used by every message that names one. */
const ROOM_WORDS = { living: 'living room', dining: 'dining room',
  bedroom: 'main bedroom', kids: "children's room", guest: 'guest bedroom',
  kitchen: 'kitchen', bathroom: 'bathroom', office: 'home office',
  art: 'art and collectibles', flooring: 'flooring', walls: 'walls and paint',
  lighting: 'lighting', curtains: 'curtains and blinds', rugs: 'rugs and carpets',
  outdoor: 'outdoor and garden', bedroom2: 'second bedroom',
  hall: 'hall', balcony: 'balcony', garden: 'garden',
  kids_room: "children's room", guest_room: 'guest bedroom',
  living_room: 'living room', dining_room: 'dining room',
  main_bedroom: 'main bedroom', study: 'study', garage: 'garage' };
/* Batch48 playtest: an unlisted room key leaked raw — "The bedroom1
   cannot be furnished." Numbered and underscored keys read as plain
   English too: bedroom1 is the main bedroom, bathroom2 the second
   bathroom, kids_room the children's room. */
const roomWords = key => {
  if (ROOM_WORDS[key]) return ROOM_WORDS[key];
  const raw = String(key || 'room');
  const m = raw.match(/^([a-z_]+?)(\d+)$/);
  if (m) {
    const base = ROOM_WORDS[m[1]] || m[1].replace(/_/g, ' ');
    const n = Number(m[2]);
    if (n === 1) return m[1] === 'bedroom' ? 'main bedroom' : base;
    const ord = { 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth' }[n] || `${n}th`;
    return `${ord} ${base.replace(/^main /, '')}`;
  }
  return raw.replace(/_/g, ' ');
};

/* Weak13-C: a furnished room's label, yearly upkeep and value rise
   belong to the things in it. Selling the last thing (or a core
   thing: the sofa, the fridge, the bed) ends the furnished state:
   the label and upkeep go, and the value rise furnishing added is
   taken back out. Before this, sell-everything then furnish again
   stacked the value rise every loop (measured: ultra living room,
   native 10,000,000 -> 11,200,000 -> 12,544,000 -> 14,049,280)
   while the card still called an empty room furnished and quoted
   upkeep for things that were gone. Old saves carry no recorded
   rise, so theirs is estimated from the stored style (modelled). */
function clearFurnishedRoomState(S, prop, roomId, roomKind) {
  const ids = [String(roomId)];
  if (roomKind && String(roomKind) !== String(roomId)) {
    /* A generic-kind entry may belong to another room of that kind
       that still has its things; only clear it when none does. */
    const otherHasThings = Object.entries(prop.roomItems || {}).some(([k, room]) =>
      k !== String(roomId) && room && room.roomKind === roomKind
      && Object.keys(room.slots || {}).length);
    if (!otherHasThings) ids.push(String(roomKind));
  }
  let reversed = 0, hadLabel = false;
  for (const id of ids) {
    const label = prop.furnishedRooms && prop.furnishedRooms[id];
    if (label) hadLabel = true;
    const recorded = Number(prop.furnishingValueByRoom && prop.furnishingValueByRoom[id]) || 0;
    if (recorded > 0) reversed += recorded;
    else if (label && label !== 'Custom') {
      const styleKey = Object.keys(FURNISHING_STYLES).find(k =>
        FURNISHING_STYLES[k].name.slice(0, 18) === label);
      const va = styleKey ? (furnishingStylePrice(S, prop, roomKind, styleKey)?.valueAdd || 1) : 1;
      if (va > 1) reversed += Math.round((Number(prop.nativeValue) || 0) * (va - 1) / va);
    }
    if (prop.furnishedRooms) delete prop.furnishedRooms[id];
    if (prop.furnishingUpkeepByRoom) delete prop.furnishingUpkeepByRoom[id];
    if (prop.furnishingValueByRoom) delete prop.furnishingValueByRoom[id];
  }
  prop.furnishingUpkeepPerYear = Object.values(prop.furnishingUpkeepByRoom || {})
    .reduce((a, b) => a + (Number(b) || 0), 0);
  if (reversed > 0) addPropertyGrowthNative(S, prop, -reversed);
  return { reversed, hadLabel };
}

export function furnishPropertyRoom(S, propId, roomKey, quality = 'standard', opts = {}) {
  ensureExtendedState(S);
  const commercial = commercialFurnishRefusal(S, propId, true);
  if (commercial) return commercial;
  const found = ownedPropertyOrRefusal(S, propId, 'Own a home first to furnish rooms permanently.');
  if (!found.ok) return found;
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const gate = tenantWorkGate(S, prop, 'furnish'); if (gate.lock) return gate.lock;

  /* Batch53 playtest: an unknown style word ("gold", "boho") quietly
     furnished Budget and charged for it, so the room the player
     asked for was never the room they got. Old quality words still
     map (standard, mid, premium, ultra); anything else is refused
     plainly, nothing charged. */
  const qualityWord = String(quality || '').toLowerCase();
  if (!FURNISHING_STYLES[qualityWord] && !FURNISHING_QUALITY_ALIASES[qualityWord])
    return { ok: false, msg: 'That furnishing style is not on the card. Choose one of the styles shown. Nothing was charged.' };
  const styleKey = furnishingStyleKey(quality);
  if (FURNISHING_STYLE_FROM[styleKey] && S.year < FURNISHING_STYLE_FROM[styleKey]) {
    return { ok: false, msg: `That style is not around yet in ${S.year}. Choose one of the styles on the card. Nothing was charged.` };
  }
  const priced = furnishingStylePrice(S, prop, roomKey, styleKey);
  if (!priced) return { ok: false, msg: `The ${roomWords(roomKey)} cannot be furnished.` };
  /* Batch39 playtest: furnishing a room that was already furnished
     charged the full style price again (a luxury re-furnish of a
     budget living room took 645,615 EGP), seeded no new things —
     the slots were full — and added the value rise again. A done
     room is done: change its things one by one, or sell them first. */
  const doneStyle = prop.furnishedRooms?.[roomKey]
    || (opts.roomNo != null ? prop.furnishedRooms?.[opts.roomNo] : null);
  const roomThings = roomItemsOf(prop, opts.roomNo != null ? opts.roomNo : roomKey);
  if (doneStyle && Object.keys(roomThings).length)
    return { ok: false, msg: `The ${roomWords(roomKey)} is already furnished (${doneStyle}). Nothing was charged. Replace its things one by one, or sell them first.` };

  const costLocal = priced.priceLocal;
  if (S.money.cash < costLocal + gate.compLocal) return { ok: false, msg: `Need ${formatMoney(costLocal + gate.compLocal, S.country)} to furnish the ${roomWords(roomKey)}${gate.compLocal ? `, counting what was promised to ${gate.consent.tenantName} for the trouble` : ''}. Nothing was charged.` };

  { const paid = purchase(S, costLocal, `Furnished the ${roomWords(roomKey)} in ${prop.name} (${priced.styleName}, ${priced.roomM2} m²)`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  /* A stale done label with no things (sold, or an old save) is
     cleared first, value rise and all, so this furnishing replaces
     it instead of stacking on it. Keyed by room number when the
     screen knows it, so two bedrooms keep separate state. */
  const roomId = opts.roomNo != null ? String(opts.roomNo) : roomKey;
  clearFurnishedRoomState(S, prop, roomId, roomKey);
  if (!prop.furnishedRooms) prop.furnishedRooms = {};
  prop.furnishedRooms[roomId] = priced.styleName.slice(0, 18);
  prop.gehazInvestedLocal = (prop.gehazInvestedLocal || 0) + costLocal;
  S.housing.gehazInvestedLocal = (S.housing.gehazInvestedLocal || 0) + costLocal;
  const growthNative = priced.valueAdd > 1
    ? Math.round((Number(prop.nativeValue) || 0) * (priced.valueAdd - 1)) : 0;
  if (growthNative > 0) addPropertyGrowthNative(S, prop, growthNative);
  if (!prop.furnishingValueByRoom) prop.furnishingValueByRoom = {};
  prop.furnishingValueByRoom[roomId] = growthNative;
  if (!prop.furnishingUpkeepByRoom) prop.furnishingUpkeepByRoom = {};
  prop.furnishingUpkeepByRoom[roomId] = priced.maintenancePerYear;
  prop.furnishingUpkeepPerYear = Object.values(prop.furnishingUpkeepByRoom).reduce((a, b) => a + (Number(b) || 0), 0);
  /* The style is real things now: fridge, dishwasher, sofa, bed, each with
     its own record, age and condition from today. */
  const seeded = seedRoomItemsFromStyle(S, prop, opts.roomNo != null ? opts.roomNo : roomKey, roomKey, styleKey, costLocal);
  if (found.building) syncBuildingTotals(S, found.building);
  if (homeWorkOccupancy(S, prop) === 'lived-in') S.player.vitals.happiness = clamp(S.player.vitals.happiness + priced.moodBonus);

  const note = settleTenantWorkConsent(S, prop, 'furnish');
  recordJournal(S, `Furnished the ${roomWords(roomKey)} in ${prop.name} in ${priced.styleName} style (${priced.roomM2} m², ${formatMoney(costLocal, S.country)}).${note}`, 'life');
  return { ok: true, msg: `Furnished the ${roomWords(roomKey)} (${priced.styleName}).${note}`, priceLocal: costLocal, style: styleKey, roomM2: priced.roomM2, items: seeded };
}


/* ============================================================================
   ROOM THINGS, ONE BY ONE (Elsayed: "every room furnish is generic").
   A furnished room is not one style word. It is real things: the fridge,
   the dishwasher, the sofa, the bed. Every thing is a Shopping catalogue
   item, at the Shopping price, with its own record on the home:
   bought month/year, price paid, age, condition, running cost a month.
   Condition wears with age against the catalogue working life (the same
   shopWearOut rule the inventory uses). A worn thing can be repaired,
   replaced (the old one is sold for what it is worth) or sold. Worn
   appliances cost more to run; a worn-out one in the home you live in
   drags happiness until you fix it.

   Furnishing a room in a style buys the room's things in one go: the style
   price is split across the things that style includes, each thing is a
   real catalogue item that was on sale in that country in that year, and
   its record says what part of the bill it was. After that, every thing
   can be changed on its own: buy a better dishwasher, repair the fridge,
   sell the rug. Buying a thing here costs exactly what Shopping charges
   for the same item in the same month (shopItemPriceLocal, one price).

   Slots are per room kind, because rooms are not the same: a kitchen has
   a fridge and a dishwasher, a bathroom has the washer and dryer, a
   bedroom has a bed and wardrobe, an office has a desk and a computer.
   runPct = running cost a month as % of the price paid (electricity and
   water, modelled, labelled an estimate on screen). Worn condition raises
   it: at 0% a thing costs double to run, if it runs at all.
   ========================================================================== */
export const ROOM_ITEM_SLOTS = {
  living: [
    { key: 'sofa', label: 'Sofa', subcats: ['sofa'], core: true, runPct: 0 },
    { key: 'tv', label: 'TV', categories: ['tv'], core: true, runPct: 0.35 },
    { key: 'rug', label: 'Rug', subcats: ['rug'], runPct: 0 },
    { key: 'lamp', label: 'Lamp', subcats: ['lamp'], runPct: 0.2 },
    { key: 'ac', label: 'Air conditioner', subcats: ['ac'], runPct: 2.2, minYear: 1960 },
    { key: 'heater', label: 'Heater', subcats: ['heater'], runPct: 1.8 },
    { key: 'fan', label: 'Fan', subcats: ['fan'], runPct: 0.3 },
    { key: 'vacuum', label: 'Vacuum cleaner', subcats: ['vacuum'], runPct: 0.25 }
  ],
  kitchen: [
    { key: 'fridge', label: 'Fridge', subcats: ['fridge'], core: true, runPct: 1.1 },
    { key: 'cooker', label: 'Cooker / oven', subcats: ['oven', 'stove'], core: true, runPct: 0.9 },
    { key: 'dishwasher', label: 'Dishwasher', subcats: ['dishwasher'], runPct: 0.8, minYear: 1970, styles: ['modern', 'luxury', 'ultra', 'minimalism', 'scandinavian', 'classic', 'industrial'] },
    { key: 'microwave', label: 'Microwave', subcats: ['microwave'], runPct: 0.4, minYear: 1975 },
    { key: 'kettle', label: 'Kettle', subcats: ['kettle'], runPct: 0.3 },
    { key: 'coffee', label: 'Coffee machine', subcats: ['coffee'], runPct: 0.3 },
    { key: 'dining', label: 'Dining table', subcats: ['dining'], runPct: 0 },
    { key: 'ac', label: 'Air conditioner', subcats: ['ac'], runPct: 2.2 }
  ],
  bedroom: [
    { key: 'bed', label: 'Bed', subcats: ['bed'], core: true, runPct: 0 },
    { key: 'wardrobe', label: 'Wardrobe', subcats: ['wardrobe'], core: true, runPct: 0 },
    { key: 'mirror', label: 'Mirror', subcats: ['mirror'], runPct: 0 },
    { key: 'ac', label: 'Air conditioner', subcats: ['ac'], runPct: 2.2 },
    { key: 'heater', label: 'Heater', subcats: ['heater'], runPct: 1.8 },
    { key: 'fan', label: 'Fan', subcats: ['fan'], runPct: 0.3 }
  ],
  bathroom: [
    { key: 'washer', label: 'Washing machine', subcats: ['washing'], core: true, runPct: 0.9 },
    { key: 'dryer', label: 'Dryer', subcats: ['dryer'], runPct: 1.0, minYear: 1970 },
    { key: 'cabinet', label: 'Bathroom cabinet', subcats: ['storage'], nameRe: /bathroom cabinet/i, runPct: 0 },
    { key: 'shower', label: 'Shower head', subcats: ['bathroom'], nameRe: /shower head/i, runPct: 0.15 },
    { key: 'heater', label: 'Heater', subcats: ['heater'], runPct: 1.8 }
  ],
  kids: [
    { key: 'bed', label: 'Bed', subcats: ['bed'], core: true, runPct: 0 },
    { key: 'desk', label: 'Desk', subcats: ['desk', 'furniture'], nameRe: /desk$/i, core: true, runPct: 0 },
    { key: 'storage', label: 'Storage', subcats: ['storage'], runPct: 0 },
    { key: 'rug', label: 'Rug', subcats: ['rug'], runPct: 0 },
    { key: 'lamp', label: 'Lamp', subcats: ['lamp'], runPct: 0.2 },
    { key: 'ac', label: 'Air conditioner', subcats: ['ac'], runPct: 2.2 },
    { key: 'heater', label: 'Heater', subcats: ['heater'], runPct: 1.8 }
  ],
  office: [
    { key: 'desk', label: 'Desk', subcats: ['desk', 'furniture'], nameRe: /desk$/i, core: true, runPct: 0 },
    { key: 'chair', label: 'Chair', subcats: ['chair'], core: true, runPct: 0 },
    { key: 'computer', label: 'Computer', categories: ['laptop', 'desktop'], runPct: 0.5, minYear: 1980 },
    { key: 'lamp', label: 'Lamp', subcats: ['lamp'], runPct: 0.2 },
    { key: 'storage', label: 'Storage', subcats: ['storage'], runPct: 0 },
    { key: 'ac', label: 'Air conditioner', subcats: ['ac'], runPct: 2.2 },
    { key: 'heater', label: 'Heater', subcats: ['heater'], runPct: 1.8 }
  ]
};

export function roomItemSlots(roomKind) { return ROOM_ITEM_SLOTS[roomKind] || []; }
function slotDef(roomKind, slotKey) { return roomItemSlots(roomKind).find(s => s.key === slotKey) || null; }

/* The Shopping items that fit one slot, on sale here in this year, cheapest
   first. Same shelf rules as Shopping: year and country brand presence. */
export function roomItemOptions(S, roomKind, slotKey) {
  const slot = slotDef(roomKind, slotKey);
  if (!slot) return [];
  if (slot.minYear && S.year < slot.minYear) return [];
  return SHOP_MEGA_CATALOG
    .filter(i => (slot.subcats ? slot.subcats.includes(i.subcat) : true)
      && (slot.categories ? slot.categories.includes(i.category) : true)
      && (!slot.nameRe || slot.nameRe.test(i.name))
      && shopAvailableIn(i, S.year) && brandStockedIn(i.brand, S.country, S.year))
    .map(i => ({ item: i, priceLocal: shopItemPriceLocal(S, i) }))
    .sort((a, b) => a.priceLocal - b.priceLocal);
}

/* One room's things on one home. Keyed by room number when the screen knows
   it (two bedrooms keep separate beds), else by room kind. */
export function roomItemsOf(prop, roomKey) {
  const room = prop && prop.roomItems && prop.roomItems[String(roomKey)];
  return (room && room.slots) || {};
}
function ensureRoomItems(prop, roomKey, roomKind) {
  if (!prop.roomItems) prop.roomItems = {};
  const k = String(roomKey);
  if (!prop.roomItems[k]) prop.roomItems[k] = { roomKind, slots: {} };
  if (roomKind) prop.roomItems[k].roomKind = roomKind;
  return prop.roomItems[k];
}

export function roomItemAgeMonths(S, rec) {
  if (!rec || !rec.boughtYear) return 0;
  return Math.max(0, (S.year - rec.boughtYear) * 12 + (S.month - (rec.boughtMonth || 1)));
}
export function roomItemCondition(S, rec) { return shopItemCondition(S, rec); }
export function roomItemConditionWord(S, rec) { return conditionWord(roomItemCondition(S, rec)); }

/* What the thing is worth now: 60% of what you paid when new (the same
   second-hand start Shopping gives inventory), scaled by condition. A
   worn-out thing sells for parts, 10% of today's price. */
export function roomItemResaleLocal(S, rec) {
  const cond = roomItemCondition(S, rec);
  if (cond <= 0) {
    const cat = SHOP_MEGA_CATALOG.find(i => i.id === rec.catalogId);
    return cat ? Math.max(1, Math.round(shopItemPriceLocal(S, cat) * 0.10)) : 0;
  }
  return Math.max(0, Math.round((rec.priceLocal || 0) * 0.6 * cond / 100));
}

/* Running cost a month (estimate): the slot's % of the price paid, rising
   as condition falls. A worn-out thing does not run, so it costs nothing
   until repaired or replaced. */
export function roomItemRunningLocal(S, roomKind, rec) {
  const slot = slotDef(roomKind, rec.slot);
  if (!slot || !slot.runPct) return 0;
  const cond = roomItemCondition(S, rec);
  if (cond <= 0) return 0;
  return Math.max(1, Math.round((rec.priceLocal || 0) * slot.runPct / 100 * (2 - cond / 100)));
}

export function furnishingUpkeepMonthlyLocal(prop) {
  const perYear = Number(prop && prop.furnishingUpkeepPerYear) || 0;
  if (perYear <= 0 || !Object.keys((prop && prop.furnishedRooms) || {}).length) return 0;
  return Math.round(perYear / 12);
}

export function roomItemsSummary(S, prop) {
  let count = 0, valueLocal = 0, runningLocal = 0, wornOut = 0, failing = 0;
  for (const room of Object.values((prop && prop.roomItems) || {})) {
    for (const rec of Object.values(room.slots || {})) {
      count += 1;
      valueLocal += roomItemResaleLocal(S, rec);
      runningLocal += roomItemRunningLocal(S, room.roomKind, rec);
      const c = roomItemCondition(S, rec);
      if (c <= 0) wornOut += 1; else if (c <= 25) failing += 1;
    }
  }
  /* One monthly bill, one quote: appliance running plus a twelfth of
     the quoted furnishing upkeep. tickRoomItemsMonthly charges
     exactly this figure for the lived home, never the two apart. */
  const upkeepMonthly = Object.keys((prop && prop.furnishedRooms) || {}).length
    ? Math.round((Number(prop.furnishingUpkeepPerYear) || 0) / 12) : 0;
  return { count, valueLocal, runningLocal: runningLocal + upkeepMonthly, wornOut, failing };
}

function makeRoomItemRecord(S, roomKind, slotKey, item, priceLocal, via) {
  return {
    id: nextId(S, 'ritem'), catalogId: item.id, slot: slotKey, roomKind,
    brand: item.brand, name: item.name,
    boughtYear: S.year, boughtMonth: S.month,
    priceLocal: Math.round(priceLocal), country: S.country, via: via || 'bought'
  };
}

/* Furnishing a room in a style buys its things. The style bill is split by
   each thing's share of the shelf prices, so the records add up to the bill
   the player paid. A thing already in the room stays: furnishing never
   throws away a dishwasher you chose yourself. */
export function seedRoomItemsFromStyle(S, prop, roomKey, roomKind, styleKey, totalLocal) {
  const layoutRoom = layoutRoomsForHome(prop, prop.country || S.country, S.year).find(r => r.no === String(roomKey));
  const slots = roomItemSlots(roomKind).filter(slot =>
    (!slot.minYear || S.year >= slot.minYear)
    && (!slot.styles || slot.styles.includes(styleKey))
    && (!layoutRoom || !layoutRoom.slotKeys || layoutRoom.slotKeys.includes(slot.key)));
  const room = ensureRoomItems(prop, roomKey, roomKind);
  const picks = [];
  for (const slot of slots) {
    if (room.slots[slot.key]) continue;
    const opts = roomItemOptions(S, roomKind, slot.key);
    if (!opts.length) continue;
    /* The style sets the level: budget takes a cheap one, luxury a dear
       one, by where the style sits among the 11. */
    const rank = FURNISHING_STYLE_KEYS.indexOf(styleKey);
    const frac = rank < 0 ? 0.2 : rank / (FURNISHING_STYLE_KEYS.length - 1);
    const idx = Math.min(opts.length - 1, Math.floor(frac * opts.length));
    picks.push({ slot, item: opts[idx].item, shelfLocal: opts[idx].priceLocal });
  }
  if (!picks.length) return [];
  const shelfTotal = picks.reduce((a, p) => a + p.shelfLocal, 0) || 1;
  let left = Math.round(totalLocal);
  const made = [];
  picks.forEach((p, i) => {
    const share = i === picks.length - 1 ? left : Math.max(1, Math.round(totalLocal * p.shelfLocal / shelfTotal));
    left -= share;
    const rec = makeRoomItemRecord(S, roomKind, p.slot.key, p.item, share, 'furnished');
    room.slots[p.slot.key] = rec;
    made.push(rec);
  });
  return made;
}

/* Buy one thing for one room, at the Shopping price. If the slot already
   has a thing, this replaces it and the old one is sold for what it is
   worth, said in the message with both figures. */
export function buyRoomItem(S, propId, roomKey, roomKind, slotKey, catalogId) {
  ensureExtendedState(S);
  const commercial = commercialFurnishRefusal(S, propId, true);
  if (commercial) return commercial;
  const found = ownedPropertyOrRefusal(S, propId, 'Own a home first to put things in its rooms.');
  if (!found.ok) return found;
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const gate = tenantWorkGate(S, prop, 'thing'); if (gate.lock) return gate.lock;
  const slot = slotDef(roomKind, slotKey);
  if (!slot) return { ok: false, msg: `A ${roomWords(roomKind)} has no place for that.` };
  const layoutRoom = layoutRoomsForHome(prop, prop.country || S.country, S.year).find(r => r.no === String(roomKey));
  if (layoutRoom && layoutRoom.slotKeys && !layoutRoom.slotKeys.includes(slotKey) && !roomItemsOf(prop, roomKey)[slotKey]) {
    return { ok: false, msg: `No room for ${/^[aeiou]/i.test(slot.label) ? 'an' : 'a'} ${slot.label.toLowerCase()} in the ${layoutRoom.name.toLowerCase()}: it is ${layoutRoom.areaM2} m² in this home. Nothing was bought.` };
  }
  const item = SHOP_MEGA_CATALOG.find(i => i.id === catalogId);
  if (!item) return { ok: false, msg: 'That item is not in Shopping.' };
  const fits = roomItemOptions(S, roomKind, slotKey).some(o => o.item.id === catalogId);
  if (!fits) return { ok: false, msg: `${item.brand} ${item.name} is not sold here in ${S.year}, or is not a ${roomWords(roomKind)} ${slot.label.toLowerCase()}.` };
  const priceLocal = shopItemPriceLocal(S, item);
  const room = ensureRoomItems(prop, roomKey, roomKind);
  const old = room.slots[slotKey] || null;
  const oldBack = old ? roomItemResaleLocal(S, old) : 0;
  if (S.money.cash + oldBack < priceLocal + gate.compLocal) {
    return { ok: false, msg: `Need ${formatMoney(priceLocal + gate.compLocal - oldBack, S.country)} in cash for the ${item.brand} ${item.name}${old ? ` after selling the old ${slot.label.toLowerCase()} for ${formatMoney(oldBack, S.country)}` : ''}${gate.compLocal ? `, counting what was promised to ${gate.consent.tenantName} for the trouble` : ''}. Nothing was charged.` };
  }
  /* Batch38 playtest: the gate counted the old thing's resale, then
     the purchase charged the full price first — cash between the
     net and the full price was refused. The old one is sold at the
     till, before the new one is paid for. */
  if (old && oldBack > 0) walletMove(S, oldBack, `Sold the old ${old.brand} ${old.name}`, 'housing');
  const paid = purchase(S, priceLocal, `Bought ${item.brand} ${item.name} for the ${roomWords(roomKind)}`, 'cash', { category: 'housing' });
  if (!paid.ok) {
    if (old && oldBack > 0) walletMove(S, -oldBack, `Sale of the old ${old.brand} ${old.name} called off`, 'housing');
    return paid;
  }
  const rec = makeRoomItemRecord(S, roomKind, slotKey, item, priceLocal, 'bought');
  room.slots[slotKey] = rec;
  prop.gehazInvestedLocal = (prop.gehazInvestedLocal || 0) + priceLocal;
  /* Core things in place means the room is furnished, your own way. */
  const core = roomItemSlots(roomKind).filter(s => s.core);
  if (core.length && core.every(s => room.slots[s.key])) {
    if (!prop.furnishedRooms) prop.furnishedRooms = {};
    if (!prop.furnishedRooms[String(roomKey)] && !prop.furnishedRooms[roomKind]) prop.furnishedRooms[String(roomKey)] = 'Custom';
  }
  if (found.building) syncBuildingTotals(S, found.building);
  if (homeWorkOccupancy(S, prop) === 'lived-in') S.player.vitals.happiness = clamp(S.player.vitals.happiness + Math.min(4, item.hap || 0));
  const note = settleTenantWorkConsent(S, prop, 'thing');
  recordJournal(S, `${old ? 'Replaced' : 'Bought'} the ${slot.label.toLowerCase()} in the ${roomWords(roomKind)}: ${item.brand} ${item.name}, ${formatMoney(priceLocal, S.country)}${old ? `, old one sold for ${formatMoney(oldBack, S.country)}` : ''}.${note}`, 'life');
  return { ok: true, msg: `${old ? 'Replaced' : 'Bought'}: ${item.brand} ${item.name}, ${formatMoney(priceLocal, S.country)}${old ? `, old one sold for ${formatMoney(oldBack, S.country)}` : ''}.${note}`, priceLocal, oldBack, record: rec };
}

/* One quote owner for a repair: the button and the charge read the
   same figure. Null when there is nothing to repair. */
export function repairRoomItemQuote(S, prop, roomKey, slotKey) {
  const rec = roomItemsOf(prop, roomKey)[slotKey];
  if (!rec) return null;
  const cond = roomItemCondition(S, rec);
  const cat = SHOP_MEGA_CATALOG.find(i => i.id === rec.catalogId);
  const todayLocal = cat ? shopItemPriceLocal(S, cat) : rec.priceLocal;
  return { rec, cond, costLocal: Math.max(5, Math.round(todayLocal * 0.30 * (70 - cond) / 70)) };
}

export function repairRoomItem(S, propId, roomKey, slotKey) {
  ensureExtendedState(S);
  /* Repair is landlord work, not inside work the tenant is asked
     about (batch26/27: the lock itself says "Repairs and outside
     work can still be done"; a broken fridge is the landlord's job
     to fix, and the tenant gains from it). Batch42 gated it behind
     consent, contradicting those words and the batch26 pin — gate
     red on batch42. A shop still reads as a shop, not "not yours". */
  const commercial = commercialFurnishRefusal(S, propId);
  if (commercial) return commercial;
  const found = ownedPropertyOrRefusal(S, propId, 'Own a home first.');
  if (!found.ok) return found;
  const prop = found.prop;
  const rec = roomItemsOf(prop, roomKey)[slotKey];
  if (!rec) return { ok: false, msg: 'Nothing there to repair.' };
  const cond = roomItemCondition(S, rec);
  if (cond > 50) return { ok: false, msg: `The ${rec.brand} ${rec.name} is still in good shape (${cond}%). No repair needed yet.` };
  /* Same repair rule as Shopping inventory: back to 70%, cost scales with
     the wear fixed, 30% of today's price at most. */
  const cost = repairRoomItemQuote(S, prop, roomKey, slotKey).costLocal;
  if (S.money.cash < cost) return { ok: false, msg: `Need ${formatMoney(cost, S.country)} to repair the ${rec.brand} ${rec.name}.` };
  const paid = purchase(S, cost, `Repaired ${rec.brand} ${rec.name}`, 'cash', { category: 'housing' });
  if (!paid.ok) return paid;
  rec.repairedYear = S.year; rec.repairedMonth = S.month; rec.repairs = (rec.repairs || 0) + 1;
  delete rec.notifiedBand;
  recordJournal(S, `Repaired the ${rec.brand} ${rec.name} for ${formatMoney(cost, S.country)}. It works again, back to about 70%, not brand new.`, 'life');
  return { ok: true, msg: `Repaired ${rec.brand} ${rec.name} for ${formatMoney(cost, S.country)}, back to about 70%.`, costLocal: cost };
}

export function sellRoomItem(S, propId, roomKey, slotKey) {
  ensureExtendedState(S);
  const commercial = commercialFurnishRefusal(S, propId);
  if (commercial) return commercial;
  const found = ownedPropertyOrRefusal(S, propId, 'Own a home first.');
  if (!found.ok) return found;
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const gate = tenantWorkGate(S, prop, 'thing'); if (gate.lock) return gate.lock;
  const room = prop.roomItems && prop.roomItems[String(roomKey)];
  const rec = room && room.slots[slotKey];
  if (!rec) return { ok: false, msg: 'Nothing there to sell.' };
  const payout = roomItemResaleLocal(S, rec);
  if (S.money.cash + payout < gate.compLocal) {
    return { ok: false, msg: `Need about ${aboutMoney(gate.compLocal, S.country)} for what was promised to ${gate.consent.tenantName} for the trouble. Nothing was sold and nothing was charged.` };
  }
  delete room.slots[slotKey];
  if (payout > 0) walletMove(S, payout, `Sold ${rec.brand} ${rec.name}`, 'housing');
  /* Selling the last thing, or a core thing, ends the furnished
     state: label, upkeep and the furnishing value rise go with it,
     so the room can be furnished again without stacking value. */
  const coreSold = !!(slotDef(room.roomKind, slotKey) || {}).core;
  const cleared = (!Object.keys(room.slots).length || coreSold)
    ? clearFurnishedRoomState(S, prop, roomKey, room.roomKind)
    : { hadLabel: false };
  const roomNote = cleared.hadLabel
    ? ` The ${roomWords(room.roomKind)} is no longer counted as furnished.` : '';
  if (found.building) syncBuildingTotals(S, found.building);
  const note = settleTenantWorkConsent(S, prop, 'thing');
  recordJournal(S, `Sold the ${rec.brand} ${rec.name} from the ${roomWords(room.roomKind)} for ${formatMoney(payout, S.country)}.${roomNote}${note}`, 'money');
  return { ok: true, msg: `Sold ${rec.brand} ${rec.name} for ${formatMoney(payout, S.country)}.${roomNote}${note}`, payoutLocal: payout };
}

/* Monthly: the things in the home you live in cost money to run, and a
   thing that stops working tells you once, by name, with its age. */
export function tickRoomItemsMonthly(S) {
  const props = (S.housing && S.housing.properties) || [];
  /* Weak13-C: the furnishing choices quote upkeep a year to keep,
     but nothing ever charged it. It is charged monthly now, a
     twelfth of the quoted year (estimate), on every owned home and
     flat that still has furnished rooms, once a month each. */
  let home = null;
  for (const p of props) {
    if (p.id === S.housing.currentHomeId) home = p;
    const unit = (p.units || []).find(u => u.id === S.housing.currentHomeUnitId);
    if (unit) home = unit;
  }
  const upkeepMonthKey = S.year * 12 + S.month;
  for (const pr of props) {
    for (const rec of [pr, ...((pr && pr.units) || [])]) {
      if (rec === home) continue; /* charged once, inside the summary bill below */
      const perYear = Number(rec && rec.furnishingUpkeepPerYear) || 0;
      if (perYear <= 0 || !Object.keys((rec && rec.furnishedRooms) || {}).length) continue;
      if (rec._furnishingUpkeepBilledMonth === upkeepMonthKey) continue;
      rec._furnishingUpkeepBilledMonth = upkeepMonthKey;
      const due = Math.round(perYear / 12);
      if (due > 0) walletMove(S, -due,
        `Furnished-room upkeep at ${rec.name || rec.unitLabel || 'your home'} (estimate)`, 'housing');
    }
  }
  if (!home || (!home.roomItems && !(Number(home.furnishingUpkeepPerYear) > 0))) return;
  const monthKey = S.year * 12 + S.month;
  if (home._roomItemsBilledMonth === monthKey) return;
  home._roomItemsBilledMonth = monthKey;
  const sum = roomItemsSummary(S, home);
  if (sum.runningLocal > 0) {
    walletMove(S, -sum.runningLocal, `Running your home things (${sum.count} thing${sum.count === 1 ? '' : 's'}, estimate)`, 'housing');
  }
  for (const room of Object.values(home.roomItems || {})) {
    for (const rec of Object.values(room.slots || {})) {
      const cond = roomItemCondition(S, rec);
      const band = cond <= 0 ? 'out' : cond <= 25 ? 'failing' : 'ok';
      if (band !== 'ok' && rec.notifiedBand !== band) {
        rec.notifiedBand = band;
        const years = Math.floor(roomItemAgeMonths(S, rec) / 12);
        recordJournal(S, band === 'out'
          ? `The ${rec.brand} ${rec.name} in the ${roomWords(room.roomKind)} has stopped working. It is ${years} year${years === 1 ? '' : 's'} old. Repair it, replace it, or sell it for parts from My Home.`
          : `The ${rec.brand} ${rec.name} in the ${roomWords(room.roomKind)} is failing (${cond}%, ${years} year${years === 1 ? '' : 's'} old). It costs more to run now. Repair or replace it from My Home.`, 'life');
        if (band === 'out') S.player.vitals.happiness = clamp(S.player.vitals.happiness - 1);
      }
    }
  }
}

const PROPERTY_UPGRADES = {
  solar: { label: 'Rooftop Solar & Battery Array (−40% utility bill)', usd: 5800, hap: 4, from: 2000 },
  pool: { label: 'Private Heated Swimming Pool', usd: 14500, hap: 8 },
  smart_security: { label: 'Smart Automation & CCTV Perimeter', usd: 2600, hap: 3, from: 2010 },
  home_gym: { label: 'Private Home Fitness Studio', usd: 3400, hap: 4 },
  generator: { label: 'Silent Backup Power Inverter/Generator', usd: 2200, hap: 3 }
};
/* One quote owner for a home improvement: the button and the charge
   read the same figure (modelled from a dollar price). */
export function propertyUpgradeQuote(S, prop, upgKey) {
  const spec = PROPERTY_UPGRADES[upgKey];
  if (!spec) return { ok: false, msg: 'That improvement is not on the card. Nothing was charged.' };
  if (spec.from && S.year < spec.from)
    return { ok: false, msg: `That is not around yet in ${S.year}. Nothing was charged.`, from: spec.from };
  return { ok: true, costLocal: Math.round(convertCurrency(spec.usd, 'usa', S.country, S.year)),
    label: spec.label, hap: spec.hap };
}

export function installPropertyUpgrade(S, propId, upgKey) {
  const found = ownedPropertyOrRefusal(S, propId, 'Own a property first.');
  if (!found.ok) return found;
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const gate = ['smart_security', 'home_gym'].includes(upgKey)
    ? tenantWorkGate(S, prop, 'upgrade') : { compLocal: 0 };
  if (gate.lock) return gate.lock;
  if (found.building && ['solar', 'pool', 'generator'].includes(upgKey)) {
    return { ok: false, msg: `That belongs to the whole building, not to ${prop.name} alone. The roof, garden and shared things stay on the building.` };
  }
  if (!prop.upgrades) prop.upgrades = [];
  if (prop.upgrades.includes(upgKey)) return { ok: false, msg: 'Upgrade already installed.' };

  /* Batch31: rooftop solar and smart automation are not 1975
     choices, on the card or through the engine. */
  const quote = propertyUpgradeQuote(S, prop, upgKey);
  if (!quote.ok) return quote;
  const spec = quote;
  const areas=propertyAreas(prop);
  if(upgKey==='pool'){
    if(prop.hasPool||areas.poolM2>0)return {ok:false,msg:'This home already has a private pool.'};
    if(['apartment','studio','penthouse','duplex','family_duplex'].includes(prop.shape))return {ok:false,msg:'Pool construction requires a ground-level private-house plot, not an apartment unit.'};
    if(areas.gardenM2<30)return {ok:false,msg:`A pool needs 30 m² of private garden: 24 m² of water and 6 m² clear around it. This home has ${Math.round(areas.gardenM2)} m². Nothing was charged.`};
  }
  const cost = quote.costLocal;
  if (S.money.cash < cost + gate.compLocal) return { ok: false, msg: `Need ${formatMoney(cost + gate.compLocal, S.country)}${gate.compLocal ? `, counting what was promised to ${gate.consent.tenantName} for the trouble` : ''}. Nothing was charged.` };

  { const paid = purchase(S, cost, `Installed ${spec.label} at ${prop.name}`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  const poolPpm=(prop.nativeValue||1)/Math.max(1,pricedPropertyArea(prop));
  const poolBudgetBefore=outdoorAnnualBudget(prop,poolPpm);
  prop.upgrades.push(upgKey);
  if(upgKey==='pool'){
    Object.assign(prop,areas,{hasPool:true,gardenM2:areas.gardenM2-24,poolM2:24});
    prop.outdoorAnnualNative=Math.max(0,(prop.outdoorAnnualNative||0)+outdoorAnnualBudget(prop,poolPpm)-poolBudgetBefore);
  }

  addPropertyGrowthNative(S, prop, convertCurrency(cost * 0.8, S.country, prop.country, S.year));
  if (found.building) syncBuildingTotals(S, found.building);
  if (homeWorkOccupancy(S, prop) === 'lived-in') S.player.vitals.happiness = clamp(S.player.vitals.happiness + spec.hap);
  const note = settleTenantWorkConsent(S, prop, 'upgrade');
  recordJournal(S, `Installed ${spec.label} at ${prop.name} for ${formatMoney(cost, S.country)}.${note}`, 'life');
  return { ok: true, costLocal: cost, msg: `Installed ${spec.label}, ${formatMoney(cost, S.country)}.${note}` };
}

export const HOUSEHOLD_STAFF_ROLES={cleaner:{catalog:'maid',label:'Cleaner',does:'keeps the home clean and slows wear'},cook:{catalog:'chef',label:'Cook',does:'cooks at home, better food and less stress'},guard:{catalog:'security',label:'Guard',does:'watches the door, far fewer break-ins'},driver:{catalog:'chauffeur',label:'Driver',does:'drives you, no licence needed'},gardener:{catalog:'gardener',label:'Gardener',does:'keeps the garden alive and the home looking cared for'},assistant:{catalog:'personal_assistant',label:'Assistant',does:'books, bills and errands handled, less stress'}};
const staffRoleKey=r=>({maid:'cleaner',chef:'cook',security:'guard',chauffeur:'driver',personal_assistant:'assistant'}[r]||r);
export function staffHome(S,homeId){
 const props=S.housing?.properties||[];
 if(homeId){for(const pr of props){if(pr.id===homeId)return pr;const u=(pr.units||[]).find(x=>x.id===homeId);if(u)return{...u,name:`${u.unitLabel||'Flat'}, ${pr.name}`,country:u.country||pr.country,_unit:u,_building:pr};}return null;}
 return props.find(pr=>pr.id===S.housing?.currentHomeId)||props[0]||null;
}
function staffPersonName(S,role,home){
 const pool=NAME_POOLS[home?.country||S.country]||NAME_POOLS.usa;
 const firsts=[...(pool.female||[]),...(pool.male||[])];
 /* FNV with a final mix: the old multiply-by-31 hash landed roles of
    similar length on the same person, so one name was offered as cleaner,
    guard and driver at once. The salt walks to the next name when the
    first is taken, so a fresh quote never collides with anyone employed
    at this home or with the person another role there would be offered;
    existing staff keep their stored names. */
 const candidate=(r,salt=0)=>{
  let seed=2166136261;
  for(const c of `${S.seed||''}|${home?.id||'home'}|${r}|${S.year}|${salt}`)seed=Math.imul(seed^c.charCodeAt(0),16777619);
  seed^=seed>>>15;seed=Math.imul(seed,2246822519);seed^=seed>>>13;
  const first=firsts[(seed>>>0)%firsts.length];
  let family=pool.family[((seed>>>8)>>>0)%pool.family.length];
  if(family===first)family=pool.family.find(n=>n!==first)||family;
  return `${first} ${family}`;
 };
 const buildingIds=new Set([home?.id,home?._building?.id,...((home?._building||home)?.units||[]).map(u=>u.id)].filter(Boolean));
 const taken=new Set((S.housing?.staff||[]).filter(x=>buildingIds.has(x.homeId))
  .filter(x=>staffRoleKey(x.roleKey)!==role).map(x=>x.personName).filter(Boolean));
 /* Assign in fixed role order so every role's offered person is
    distinct, whichever order they are hired in. */
 for(const r of Object.keys(HOUSEHOLD_STAFF_ROLES)){
  for(let salt=0;;salt++){const name=candidate(r,salt);if(taken.has(name))continue;
   if(r===role)return name;taken.add(name);break;}
 }
 for(let salt=0;;salt++){const name=candidate(role,salt);if(!taken.has(name))return name;}
}

/* Staff belong to a named home, and only roles that make sense there:
   no household staff at a shop or office, none where a tenant lives,
   a gardener only with a garden, and cook/driver/assistant serve you
   where you live. Cleaner and guard can look after an empty home. */
export function householdStaffEligible(S,roleKey,homeId){
 roleKey=staffRoleKey(roleKey);
 if(roleKey==='nanny'&&!(S.relations?.childIds||[]).some(id=>S.people?.[id]?.alive&&S.people[id].age<12))
  return{ok:false,msg:'Childcare needs a child under 12 in your home. You have none.'};
 /* Batch36: legacy catalogue roles (butler, nanny) skipped every home
    check below, so a Household Manager could be hired into a tenant's
    flat. The home checks are for every role; only the gardener and
    cook/driver/assistant lines further down are role-specific. */
 const home=staffHome(S,homeId);
 if(homeId&&!home&&homeId!==S.housing?.currentHomeId)return{ok:false,msg:'That home is not yours any more, so nobody can be hired there.'};
 if(!home){ /* where you live now, rented or family home */
  if(roleKey==='gardener'&&['apartment','studio','flat'].includes(S.housing?.currentShape))
   return{ok:false,msg:'Your home is a flat with no garden for a gardener to keep.'};
  return{ok:true};
 }
 const building=home._building||home, unit=home._unit||null;
 /* Batch54 playtest: a cleaner could be hired at a flat already sold
    to a buyer; the wage ran on after the sale under the building's
    name. A sold home takes no new staff. */
 if(unit?.salePending?.accepted||building.salePending?.accepted)
  return{ok:false,msg:`${home.name} is already sold and closes next month, so nobody new can be hired there.`};
 /* Batch57 playtest: a cleaner could be hired at a flat being made
    into a penthouse; the wage ran on for a flat that stops existing
    when the top floor joins. */
 if(unit&&(unit.convertingToPenthouse||(building.penthouseConversion?.topUnitIds||[]).includes(unit.id)))
  return{ok:false,msg:`${home.name} is part of the top floor being made into a penthouse, so nobody new can be hired there.`};
 if(unit&&(unit.kind==='shop'||unit.kind==='office'||unit.shape==='shop'||unit.shape==='office'))
  return{ok:false,msg:`${home.name} is ${(unit.kind||unit.shape)==='office'?'an office':'a shop'}. Household staff work in a home, not there.`};
 if(!unit&&(building.spec?.typeId==='office_building'||building.canLive===false||building.shape==='shop'||building.shape==='office'||((building.units||[]).length&&(building.units||[]).every(u=>u.kind==='shop'||u.kind==='office'))))
  return{ok:false,msg:`${building.name} is not a home you live in. Household staff are hired on a home card.`};
 /* Batch41 playtest: a holiday-let flat refused a cleaner as
    "rented out... work for the tenant", but holiday guests are not
    a tenant and a cleaner between guests is the normal hire. Only
    a long-term tenant makes staff there work for someone else. */
 const holidayLet=unit?unit.rentedOut&&unit.tenantMode==='short_term'&&!unit.landlord?.tenant
  :building.rentedOut&&building.tenantMode==='short_term'&&!building.landlord?.tenant;
 const rented=(unit?unit.rentedOut:building.rentedOut&&!(building.units||[]).some(u=>u.ownerOccupied))&&!holidayLet;
 if(rented)return{ok:false,msg:`${home.name} is rented out. Staff there would work for the tenant, not you.`};
 /* A cook, driver or assistant serves you where you live, not
    holiday guests (batch39 pin); cleaner and guard look after
    the place between guests. */
 if(holidayLet&&['cook','driver','assistant'].includes(roleKey))
  return{ok:false,msg:`A ${HOUSEHOLD_STAFF_ROLES[roleKey].label.toLowerCase()} works where you live, not for holiday guests. Hire one on your own home card.`};
 if(roleKey==='gardener'&&!(Number(home.gardenM2)>0||Number(building.gardenM2)>0))
  return{ok:false,msg:`${home.name} has no garden for a gardener to keep.`};
 if(['cook','driver','assistant'].includes(roleKey)){
  const here=S.housing?.currentHomeId===building.id||(unit&&S.housing?.currentHomeUnitId===unit.id)
   ||(building.units||[]).some(u=>u.ownerOccupied);
  if(!here)return{ok:false,msg:`A ${HOUSEHOLD_STAFF_ROLES[roleKey].label.toLowerCase()} works where you live. Hire one on your own home card.`};
 }
 return{ok:true};
}
export function householdStaffQuote(S,roleKey,homeId){
 roleKey=staffRoleKey(roleKey);const spec=HOUSEHOLD_STAFF_ROLES[roleKey];
 const legacy=!spec&&HOUSEHOLD_STAFF_CATALOG[roleKey];
 if(!spec&&!legacy)return{ok:false,msg:'Unknown household role.'};
 const elig=householdStaffEligible(S,roleKey,homeId);if(!elig.ok)return elig;
 const home=staffHome(S,homeId),country=home?.country||S.country;
 const cat=HOUSEHOLD_STAFF_CATALOG[spec?spec.catalog:roleKey],variant=cat.variants?.[0];
 const base2026=variant?.cost?.[country]??convertCurrency(variant?.cost?.usa||280,'usa',country,2026);
 const livedUnit=(home?._building||home)?.units?.find(u=>u.ownerOccupied||u.id===S.housing?.currentHomeUnitId);
 /* Staff are per named home or flat, not one set per building: a
    cleaner or guard hired on Flat 2B works at Flat 2B, and Flat 2A
    can hire its own. A cook, driver or assistant serves where you
    live, so that role belongs to the lived-in flat whichever flat
    card it was hired from. A building card with no flat lived in
    names the building itself. */
 const targetUnit=['cook','driver','assistant'].includes(roleKey)&&livedUnit?livedUnit
  :home?._unit||(!home?._unit&&livedUnit?livedUnit:null);
 const targetId=targetUnit?.id||home?.id||null;
 const targetName=targetUnit?`${targetUnit.unitLabel}, ${(home?._building||home).name}`:(home?.name||'your home');
 const area=Number(targetUnit?.areaM2||home?.areaM2)||100,garden=Number(home?.gardenM2)||0;
 const sizeFactor=roleKey==='gardener'?Math.min(2.2,Math.max(.7,Math.sqrt((garden||area*.3)/60))):Math.min(2.2,Math.max(.7,Math.sqrt(area/100)));
 const monthlyNative=eraLocalCost(Math.round(base2026*sizeFactor),country,S.year);
 const monthlyLocal=Math.round(convertCurrency(monthlyNative,country,S.country,S.year));
 return{ok:true,roleKey,label:spec?spec.label:(variant?.name||cat.label),catalogLabel:spec?spec.label:cat.label,does:spec?.does||'',homeId:targetId,homeName:targetName,personName:staffPersonName(S,roleKey,home),monthlyLocal,monthlyNative,country,sizeFactor};
}
/* Can this role be hired now? The hire buttons lock on this, so a wage
   the cash cannot cover is never a live button refused after the tap. */
export function householdStaffHireGate(S,roleKey,homeId){
 const q=householdStaffQuote(S,roleKey,homeId);if(!q.ok)return q;
 if((S.money?.cash??0)<q.monthlyLocal)
  return{ok:false,locked:'money',msg:`Not enough cash: one month of this wage is ${formatMoney(q.monthlyLocal,S.country)}. ${cashHoldWords(Math.round(S.money?.cash??0),S.country,true)}.`};
 return{ok:true,quote:q};
}
export function hireHouseholdStaff(S,roles,homeId){
 ensureExtendedState(S);const roleList=Array.isArray(roles)?roles:roles?[roles]:[];const unique=[...new Set(roleList.map(staffRoleKey))];if(!unique.length)return{ok:false,msg:'Choose a role first. Nobody was hired.'};
 const home=staffHome(S,homeId);
 /* Batch40 playtest: an unknown or sold home id fell through to the
    first property, so staff were hired at the wrong home. */
 if(homeId&&!home&&homeId!==S.housing?.currentHomeId)return{ok:false,msg:'That home is not yours any more, so nobody can be hired there.'};
 const fresh=unique.filter(role=>{const q=householdStaffQuote(S,role,home?.id);return !q.ok||!householdStaffForHome(S,q.homeId).some(x=>staffRoleKey(x.roleKey)===role);});
 /* Batch48 playtest: ticking cleaner, cook and childcare together
    hired nobody — the one blocked role refused the whole list and
    the message never said the other two had not started. Roles
    that can start, start; each blocked role is named with its
    reason. Only when none can start is the whole hire refused. */
 const quotes=[],refused=[];
 for(const role of fresh){
  const q=householdStaffQuote(S,role,home?.id);
  if(q.ok)quotes.push(q);
  else refused.push(q.msg||'Unknown household role.');
 }
 if(!quotes.length&&refused.length)return{ok:false,msg:refused.join(' ')};
 const total=quotes.reduce((sum,q)=>sum+q.monthlyLocal,0);
 if(S.money.cash<total)return{ok:false,msg:'Not enough cash to cover one month of the added wages.'};
 for(const q of quotes)S.housing.staff.push({id:nextId(S,'stf'),roleKey:q.roleKey,name:q.label,personName:q.personName,homeId:q.homeId,homeName:q.homeName,monthlyCostLocal:q.monthlyLocal,hiredYear:S.year,hiredMonth:S.month});
 if(quotes.length){
   const hired=quotes.map(q=>`${q.personName} as ${q.label} at ${q.homeName} for ${formatMoney(q.monthlyLocal,S.country)} a month`);
   recordJournal(S,`You hired ${hired.join(' and ')}. The wage joins the monthly household bill; the role's own button under Household Staff, in the Real Estate tab, or on that home's card, ends it.`,'life');
 }
 return{ok:true,totalMonthlyAdded:total,msg:quotes.length?[quotes.map(q=>`${q.personName} now works as ${q.label} at ${q.homeName}.`).join(' '),...refused].join(' '):'Already hired for that home.'};
}
export function toggleHouseholdStaff(S,roleKey,homeId){
 ensureExtendedState(S);roleKey=staffRoleKey(roleKey);const home=staffHome(S,homeId);
 if(homeId&&!home&&homeId!==S.housing?.currentHomeId)return{ok:false,msg:'That home is not yours any more, so nobody can be hired there.'};
 const q0=householdStaffQuote(S,roleKey,home?.id);
 const on=householdStaffForHome(S,q0.ok?q0.homeId:home?.id).find(x=>staffRoleKey(x.roleKey)===roleKey)
  ||householdStaffForHome(S,home?.id).find(x=>staffRoleKey(x.roleKey)===roleKey);
 const idx=on?S.housing.staff.indexOf(on):-1;
 if(idx>=0){const[removed]=S.housing.staff.splice(idx,1);
  recordJournal(S,`You ended the ${removed.name} role${removed.personName?' ('+removed.personName+')':''} at ${removed.homeName||home?.name||'your home'}, and its ${formatMoney(Number(removed.monthlyCostLocal)||0,S.country)} a month wage stops from next month.`,'money');
  /* Batch47 playtest: the toast said only "Household role
     dismissed" while the journal named the person, home and wage.
     The answer names them too. */
  return{ok:true,msg:`${removed.personName?removed.personName+' no longer works':'No longer working'} as ${removed.name} at ${removed.homeName||home?.name||'your home'}. The ${formatMoney(Number(removed.monthlyCostLocal)||0,S.country)} a month wage stops from next month.`};}
 const q=householdStaffQuote(S,roleKey,home?.id);if(!q.ok)return q;
 return hireHouseholdStaff(S,[roleKey],home?.id);
}
/* Staff belong to one named home or flat. An older save can hold a
   flat's staff on the building id with the flat named in homeName;
   that flat still sees them and can end the role, and no other flat
   in the building counts them as its own. */
export function householdStaffForHome(S,homeId){
 const staff=S.housing?.staff||[];
 if(!homeId)return staff.filter(x=>(x.homeId||null)===null);
 for(const pr of S.housing?.properties||[]){
  const u=(pr.units||[]).find(x=>x.id===homeId);
  if(u)return staff.filter(x=>x.homeId===homeId||(x.homeId===pr.id&&x.homeName===u.name));
  if(pr.id===homeId)return staff.filter(x=>x.homeId===homeId
   &&!(pr.units||[]).some(u2=>x.homeName===u2.name));
 }
 return staff.filter(x=>x.homeId===homeId);
}

/* Buy Land Plot & Custom-Build Your Own Villa / Apartment Block Month-by-Month! */
export function purchaseLandPlot(S, landId) {
  ensureExtendedState(S);
  const plot = LAND_PLOTS.find(l => l.id === landId);
  if (!plot) return { ok: false, msg: 'Land plot unavailable.' };
  /* Weak11-B/C: land is a deed like a home — age, foreigner law and
     residence gate it, and closing costs (modelled) are part of the
     first payment. This route charged the bare plot price, so a
     Saudi plot could be bought cash by a foreigner with no fees. */
  const ownBlock = propertyOwnershipBlock(S, plot.country, null);
  if (ownBlock) return { ok: false, msg: ownBlock };
  if (plot.launchYear && plot.launchYear > S.year) return { ok: false, msg: `${plot.name} is not on sale until ${plot.launchYear}.` };
  if ((S.housing.lands || []).some(l => l && l.catalogId === plot.id)) return { ok: false, msg: `You already own ${plot.name}.` };

  const area = plot.minArea || 400;
  const nativeCost = eraLocalHouseCost(plot.ppm2026 * area, plot.country, S.year); // v2.45: land scales with house prices, not CPI
  const costInPlayer = Math.round(convertCurrency(nativeCost, plot.country, S.country, S.year));
  const closingNative = closingCostsQuote(S, nativeCost, plot.country, { firstHome: false }).native; /* Weak29-A: land is not a first home */
  const closingInPlayer = Math.round(convertCurrency(closingNative, plot.country, S.country, S.year));
  if (S.money.cash < costInPlayer + closingInPlayer) return { ok: false, msg: `Need ${formatMoney(costInPlayer + closingInPlayer, S.country)} to buy ${plot.name} (${area} m²): ${formatMoney(costInPlayer, S.country)} price plus ${formatMoney(closingInPlayer, S.country)} closing costs (notary, transfer tax and registration, modelled).` };

  { const paid = purchase(S, costInPlayer, `Purchased ${area} m² land plot: ${plot.name}`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  if (closingInPlayer > 0) { const paid = purchase(S, closingInPlayer, `Closing costs on ${plot.name} (notary, transfer tax, registration, modelled)`, 'cash', { category: 'housing' }); if (!paid.ok) { walletMove(S, costInPlayer, `Plot price refunded: ${plot.name} purchase did not complete`, 'housing'); return paid; } }
  const rec = {
    id: nextId(S, 'lnd'),
    catalogId: plot.id,
    name: `${plot.name} (${area} m²)`,
    country: plot.country,
    city: plot.city || getCountry(plot.country).cities[0],
    areaM2: area, zoning: plot.zoning || null,
    nativeValue: nativeCost,
    valueInPlayerMoney: costInPlayer,
    closingCostsNative: closingNative, closingCostsPaidLocal: closingInPlayer, closingCostsModelled: true,
    buildProject: null
  };
  const history = plotHistoryForPlot(plot, area, S.year);
  if (history) rec.plotHistory = history;
  S.housing.lands.push(rec);
  setLandValueLocal(S, rec); /* v675 - the deed's stored value is the writer's output from the first day */
  recordJournal(S, `Bought the land deed: ${rec.name} for ${formatMoney(costInPlayer, S.country)} plus ${formatMoney(closingInPlayer, S.country)} closing costs (modelled).${rec.plotHistory ? ` An old building stands on it${rec.plotHistory.tenant ? ' with an old-law tenant at a frozen rent' : ''}.` : ' Ready to commission construction!'}`, 'milestone');
  return { ok: true, msg: `Purchased ${rec.name}!`, land: rec, closingCostsLocal: closingInPlayer };
}

/* v531 — A CUSTOM BUILD STARTS FROM A SPEC THE PLAYER CHOSE. landBuildQuote is the one function the screen, the ledger and
   the settlement read (specQuote does the arithmetic). The old call with a project id and a finish id still works: it is
   turned into a spec, so no path starts a build without one. */
/* v886 — AND IT IS PRICED WHERE IT IS BUILT, IN THE YEAR IT IS BUILT. The base rate is eraBuildCostPerM2 for the PLOT's
   country and the year being played, which is the same writer the Develop tab and the extensions use; only the currency
   changes when the player lives somewhere else. The old line here turned a US dollar rate into the player's money, so a
   Cairo villa was priced at a Washington rate and then carried by the exchange rate alone. */
const specRates = (S, land, spec) => {
  const country = (land && land.country) || S.country;
  const year = Number(spec?.catalogueYear) || S.year;
  const perM2 = eraBuildCostPerM2(country, year);
  return { perM2, year, country, moneyCountry: S.country, district: land?.district || land?.city, city: land?.city, dimensions: land?.dimensions,
    convert: n => (country === S.country ? n : convertCurrency(n, country, S.country, year)) };
};
export function landZoning(land){return land?.zoning || (LAND_PLOTS.find(l=>l.id===land?.catalogId)||{}).zoning || null;}
/* Why building cannot start on this plot yet, whatever the spec: an
   old-law tenant still in the old building, the old building itself
   still standing, or the plot still being cleared. One reader: the
   quote carries it as its refusal and starting the build reads the
   same words, so the screen never promises a start the ledger then
   refuses. */
function plotStartBlocker(land) {
  const hist = land?.plotHistory;
  if (hist && hist.tenant && !hist.tenant.resolved) return 'An old-law tenant is still in the old building. Settle the tenant first.';
  if (hist && hist.tenant && hist.tenant.resolved === 'court_pending') return 'The tenant forcing out is still in court.';
  if (hist && !hist.oldBuilding.demolished) return 'The old building still stands. Demolish it first.';
  if ((land?.clearingMonths || 0) > 0) return `The plot is still being cleared, ${land.clearingMonths} month${land.clearingMonths === 1 ? '' : 's'} left.`;
  return null;
}
export function landBuildQuote(S, landId, spec) {
  const land = S.housing.lands.find(l => l.id === landId);
  if (!land) return null;
  const q = specQuote(spec, Number(land.areaM2) || 0, specRates(S, land, spec));
  q.zoning = landZoning(land); q.zoningRefusal = land.buildProject ? null : zoningRefusal(q.type.id, q.zoning);
  q.history = plotHistoryQuote(S, land, spec);
  /* Batch13 slice B: every plot, bought empty or cleared, quotes its
     permit (country and era, small works exempt) and its neighbours
     from the same record the screen prints. */
  q.permit = q.refusal ? null : permitQuoteFor(q.spec, q.total, { country: land.country, year: S.year, builtArea: q.builtArea });
  q.permitState = land.permit || null;
  q.coOwnerBlocker = coOwnerBlocker(land, 'build');
  q.neighbours = q.refusal ? null : neighbourWorksQuote(S, land, { kind: 'build', months: q.months,
    plan: q.spec.workHours === 'careful' ? 'careful' : q.spec.workHours === 'long' ? 'rushed' : 'normal',
    contractorId: q.spec.contractorId, hours: q.spec.workHours, basePlayer: q.total, floors: q.spec.floors });
  /* The spec's own refusal stays apart: a permit can still be asked
     for while the old building stands or the plot is clearing, but
     building cannot start. A build already under way is not blocked
     by the plot it is already rising on. */
  q.specRefusal = q.refusal || null;
  q.startBlocker = land.buildProject ? null : plotStartBlocker(land);
  if (!q.refusal && q.startBlocker) q.refusal = q.startBlocker;
  return q;
}


/* Job B: a plot can arrive with a past. Only old-district plots carry plotHistory; a save
   without it quotes and builds exactly as before. */
const OLD_DISTRICT=/downtown|tahrir|zamalek|garden city|smouha|mahatet|fouad|stanley|gleem|korba|heliopolis/i;
export function plotHistoryForPlot(plot, area, year){
  if(!plot||plot.country!=='egy'||/new /i.test(plot.name)||!OLD_DISTRICT.test(`${plot.name} ${plot.city||''}`))return null;
  let h=0; for(const c of plot.id)h=(h*31+c.charCodeAt(0))>>>0;
  const oldBuilding={areaM2:Math.round(area*0.6),floors:2+(h%3),builtYear:1930+(h%30),demolished:false};
  const tenant=(h%2===0)?{frozenRentMonthlyNative:Math.max(5,Math.round(eraLocalCost(900,'egy',year))),sinceYear:1960+(h%20),resolved:null}:null;
  return{oldBuilding,tenant};
}
const toPlayer=(S,land,native)=>Math.round(convertCurrency(native,land.country,S.country,S.year));
export function plotHistoryQuote(S,land,spec){
  const hist=land?.plotHistory; if(!hist&&!land?.permit)return null;
  const perM2=eraBuildCostPerM2(land.country,S.year);
  const demo=hist&&!hist.oldBuilding.demolished?demolitionQuoteFor(hist.oldBuilding,perM2):null;
  const q=spec?specQuote(spec,Number(land.areaM2)||0,specRates(S,land,spec)):null;
  return{oldBuilding:hist?.oldBuilding||null,tenant:hist?.tenant||null,
    demolition:demo?{...demo,costPlayer:toPlayer(S,land,demo.cost),salvagePlayer:toPlayer(S,land,demo.salvage),netPlayer:toPlayer(S,land,demo.net)}:null,
    permit:q&&!q.refusal?permitQuoteFor(q.spec,q.total,{country:land.country,year:S.year,builtArea:q.builtArea}):null,permitState:land.permit||null,clearingMonths:land.clearingMonths||0};
}
export function chargeMunicipalFine(S,label,basePlayer){
  const amount=Math.max(1,Math.round(basePlayer*FINE_MODEL.fineRatio));
  walletMove(S,-amount,`Municipal fine: ${label}`,'housing');
  recordJournal(S,`Municipal fine at ${label}: ${formatMoney(amount,S.country)} (estimate).`,'housing');
  return amount;
}
export function rollMunicipalFine(S,{label,basePlayer,risk,force=false}){
  if(!force&&rand(S)>=risk)return 0;
  return chargeMunicipalFine(S,label,basePlayer);
}
export function resolvePlotHistory(S,landId,route){
  ensureExtendedState(S);const land=S.housing.lands.find(l=>l.id===landId),hist=land?.plotHistory;
  if(!land||!hist)return{ok:false,msg:'This plot has no old building on it.'};
  const charge=(amount,label)=>{if(S.money.cash<amount)return false;walletMove(S,-amount,label,'housing');return true;};
  if(route==='demolish'||route==='demolish_careful'||route==='demolish_rushed'){
    if(hist.oldBuilding.demolished)return{ok:false,msg:'The old building is already down.'};
    if(hist.tenant&&!hist.tenant.resolved)return{ok:false,msg:'The old-law tenant is still in the building. Settle the tenant first.'};
    const coBlock=coOwnerBlocker(land,'demolish'); if(coBlock)return{ok:false,msg:coBlock};
    const plan=route==='demolish_careful'?'careful':route==='demolish_rushed'?'rushed':'normal';
    const d=plotHistoryQuote(S,land,null).demolition;
    const nq=neighbourWorksQuote(S,land,{kind:'demolition',months:d.months,plan,basePlayer:Math.max(0,d.netPlayer),floors:hist.oldBuilding.floors});
    if(!charge(d.netPlayer+nq.upfrontPlayer,`Pulling down the old building at ${land.name}, after money from selling parts${nq.upfrontPlayer?', with dust screens and neighbours told first':''}`))return{ok:false,msg:`Not enough cash to pull the old building down: ${formatMoney(d.netPlayer+nq.upfrontPlayer,S.country)} in all. Nothing was pulled down.`};
    hist.oldBuilding.demolished=true;land.clearingMonths=nq.months;
    recordJournal(S,`Old building pulled down at ${land.name}: ${formatMoney(d.costPlayer,S.country)} less ${formatMoney(d.salvagePlayer,S.country)} money from selling parts, ${nq.months} month${nq.months===1?'':'s'} clearing, next to ${nq.neighbours.map(n=>n.name).join(' and ')}.`,'housing');
    startNeighbourWorks(S,land,nq,{journal:false});
    return{ok:true,msg:`Old building pulled down, ${formatMoney(d.netPlayer+nq.upfrontPlayer,S.country)} to pay after money from selling parts. ${nq.line}`};
  }
  const t=hist.tenant;
  if(!t||t.resolved)return{ok:false,msg:'No old-law tenant to settle.'};
  if(!TENANT_ROUTES[route])return{ok:false,msg:'That route does not settle the tenant.'};
  const rentPlayer=toPlayer(S,land,t.frozenRentMonthlyNative);
  if(route==='buy_out'){const amt=rentPlayer*60;if(!charge(amt,`Old-law tenant buy-out at ${land.name}`))return{ok:false,msg:'Not enough cash.'};t.resolved='buy_out';}
  else if(route==='offer_flat'){const amt=rentPlayer*36;if(!charge(amt,`Tenant rehousing until the new flat at ${land.name}`))return{ok:false,msg:'Not enough cash.'};t.resolved='offer_flat';t.promisedFlat=true;}
  else if(route==='court'){const amt=rentPlayer*12;if(!charge(amt,`Lawyer fee: tenant forcing out at ${land.name}`))return{ok:false,msg:'Not enough cash.'};t.courtMonthsLeft=6+Math.floor(rand(S)*7);t.resolved='court_pending';}
  else if(route==='wait'){t.resolved=null;t.waiting=true;recordJournal(S,`The old-law tenant stays at ${land.name} at ${formatMoney(rentPlayer,S.country)} a month, frozen.`,'housing');return{ok:true,msg:'Tenant stays. The frozen rent is yours; the building cannot come down.'};}
  recordJournal(S,`Old-law tenant at ${land.name}: ${TENANT_ROUTES[route]}${t.courtMonthsLeft?`, ${t.courtMonthsLeft} months in court`:''}.`,'housing');
  return{ok:true,msg:TENANT_ROUTES[route]+' done.'};
}
export function applyBuildingPermit(S,landId,spec,route='apply'){
  ensureExtendedState(S);const land=S.housing.lands.find(l=>l.id===landId);
  if(!land)return{ok:false,msg:'Land plot not found.'};
  /* No double permit: one plot, one permit. Asking again charges nothing. */
  if(land.permit?.state==='granted')return{ok:false,msg:`You already have the building permit for ${land.name}. You do not need a second one, and nothing was charged.`};
  if(land.permit?.state==='pending')return{ok:false,msg:`The permit for ${land.name} is already being decided, ${land.permit.monthsLeft} month${land.permit.monthsLeft===1?'':'s'} left. Nothing was charged.`};
  if(land.permit?.state==='exempt')return{ok:false,msg:`${land.name} needs no permit for small work. Nothing was charged.`};
  if(land.permit?.state==='without'&&route!=='apply'&&route!=='facilitate')return{ok:false,msg:`You already chose to build with no permit at ${land.name}. Nothing was charged.`};
  const coBlock=coOwnerBlocker(land,'build'); if(coBlock)return{ok:false,msg:coBlock};
  const q=landBuildQuote(S,landId,spec);
  const refusal=q.zoningRefusal||q.specRefusal; /* the spec check only: a permit can be asked for while the old building stands or the plot clears */
  if(refusal){land.permit={state:'refused',reason:refusal};recordJournal(S,`Building permit refused at ${land.name}: ${refusal}`,'housing');return{ok:false,msg:'Permit refused: '+refusal};}
  const pq=q.permit||permitQuoteFor(q.spec,q.total,{country:land.country,year:S.year,builtArea:q.builtArea});
  if(pq.exempt){land.permit={state:'exempt',builtArea:q.builtArea};recordJournal(S,`No building permit needed at ${land.name}: ${pq.exemptLine}`,'housing');return{ok:true,exempt:true,msg:pq.exemptLine+' You can start building.'};}
  if(route==='build_without'){land.permit={state:'without',fineRisk:FINE_MODEL.unpermittedBuildRisk};recordJournal(S,`Building without a permit at ${land.name}: a municipal fine can follow (estimate). The permit would have cost ${formatMoney(pq.fee,S.country)} and taken about ${pq.months} months.`,'housing');return{ok:true,msg:`Building with no permit. A fine can follow. The permit would have cost ${formatMoney(pq.fee,S.country)} and taken about ${pq.months} months.`};}
  const fee=pq.fee+(route==='facilitate'?pq.facilitationFee:0);
  const months=route==='facilitate'?pq.facilitationMonths:pq.months;
  if(S.money.cash<fee)return{ok:false,msg:`The permit fee at ${land.name} is ${formatMoney(fee,S.country)} and the answer takes about ${months} months. You have ${formatMoney(Math.round(S.money.cash),S.country)}. Nothing was charged.`};
  walletMove(S,-fee,`Building permit fee at ${land.name}${route==='facilitate'?' with extra pay to speed it up':''}`,'housing');
  land.permit={state:'pending',monthsLeft:months,fee,facilitated:route==='facilitate',country:land.country,year:S.year,
    spec:{typeId:q.spec.typeId,floors:q.spec.floors,coverage:q.spec.coverage,builtArea:q.builtArea}};
  recordJournal(S,`Building permit applied for at ${land.name}: fee ${formatMoney(fee,S.country)}, answer in about ${months} months (estimate). No building until it comes.`,'housing');
  return{ok:true,msg:`Waiting for the permit answer, about ${months} months. Fee ${formatMoney(fee,S.country)} paid at ${land.name}.`};
}

/* Elevators after handover: age, maintenance in the service charge, breakdowns, routes.
   Replacement finance uses the existing loan ledger (S.money.loans): a durable good for a
   building fits that record; property instalments belong to a home purchase, business
   loans to a business. The lender pays the supplier, the loan is billed monthly as usual. */
export function elevatorReplacementQuote(S,prop,elev){
  const perM2=eraBuildCostPerM2(prop.country||S.country,S.year);
  const q=elevatorQuote({liftCount:1,floors:elev.floors||prop.floors||2,liftCapacity:elev.capacity,elevatorModel:elev.model,elevatorFinish:elev.finish},perM2);
  const cashPlayer=Math.round(convertCurrency(q.eachNative,prop.country||S.country,S.country,S.year));
  const rate=personalLoanRate(S),months=36;
  const monthly=loanMonthlyPayment(cashPlayer,rate,months/12);
  return{eachNative:q.eachNative,cashPlayer,rate,months,monthly,financedTotal:monthly*months,
    repairPlayer:Math.round(convertCurrency(elevatorRepairNative(elev),prop.country||S.country,S.country,S.year)),
    scrapPlayer:Math.round(convertCurrency((elev.priceNative||0)*0.05,prop.country||S.country,S.country,S.year)),
    stripPlayer:Math.round(convertCurrency((elev.priceNative||0)*0.03,prop.country||S.country,S.country,S.year)),
    maintenancePlayer:Math.round(convertCurrency(elevatorMaintenanceNative(elev),prop.country||S.country,S.country,S.year))};
}
function elevatorRentFactor(S,prop,factor){
  if(!prop.specRentMult)prop.specRentMult=1;
  prop.specRentMult*=factor;
  if(prop.units?.length){for(const u of prop.units){u.specRentMult=(u.specRentMult||1)*factor;writeStoredRent(S,u);}syncBuildingTotals(S,prop);}
  else writeStoredRent(S,prop);
}
/* What one lift down costs the rent: the full 8% only where the lift is the way up
   (seven floors or more) and it is the only one. A villa's home lift or one of four
   tower lifts is a smaller loss, in proportion. Modelled. */
const elevatorWeight=prop=>{const floors=prop.floors||prop.spec?.floors||2;
  return floors>=7?1:floors>=5?0.8:floors>=3?0.55:0.3;};
export function elevatorDownFactor(prop){
  const total=Math.max(1,(prop.elevators||[]).length);
  return 1-0.08*elevatorWeight(prop)/total;
}
/* Losing a lift for good is on the same scale as one down, and strictly worse:
   half as much again, because broken can be repaired and gone cannot. */
export function elevatorGoneFactor(prop,remaining){
  const total=Math.max(1,(remaining||0)+1);
  return 1-0.12*elevatorWeight(prop)/total;
}
const appliedFactor=e=>typeof e.rentFactorApplied==='number'?e.rentFactorApplied:e.rentFactorApplied?0.92:null;
export function forceElevatorBreakdown(S,propId,elevatorId){
  const prop=(S.housing.properties||[]).find(x=>x.id===propId),e=prop?.elevators?.find(x=>x.id===elevatorId);
  if(!e||e.state!=='working')return{ok:false};
  e.state='broken';e.downMonths=0;
  if(!e.rentFactorApplied){const f=elevatorDownFactor(prop);elevatorRentFactor(S,prop,f);e.rentFactorApplied=f;}
  if(S.housing.currentHomeId===prop.id)S.player.vitals.happiness=clamp(S.player.vitals.happiness-3);
  recordJournal(S,`The lift at ${prop.name} has broken down. It is ${Math.floor(elevatorAgeYears(e))} year${Math.floor(elevatorAgeYears(e))===1?'':'s'} old and has been repaired ${e.repairs.length} time${e.repairs.length===1?'':'s'}; residents are unhappy and the rent feels it.`,'housing');
  return{ok:true};
}
export function resolveElevator(S,propId,elevatorId,route){
  ensureExtendedState(S);
  const prop=(S.housing.properties||[]).find(x=>x.id===propId),e=prop?.elevators?.find(x=>x.id===elevatorId);
  if(!prop||!e)return{ok:false,msg:'No lift there.'};
  if(!ELEVATOR_ROUTES[route])return{ok:false,msg:'That route does not resolve this.'};
  /* Batch58 playtest: the lift routes did not read the agreed sale
     or the penthouse work the other building actions refuse on. A
     building already sold could be given a new lift for 107,045 GBP
     cash or on finance secured on the building, and its lift sold
     for scrap or stripped out, all before it closed; the same went
     through over a top floor being made into a penthouse. Putting
     a new lift in and taking the old one out are refused like the
     other work; repairing the lift that is there makes good and
     stays open. */
  if(['replace_cash','replace_financed','scrap','strip'].includes(route)){
    const refusal=soldPlaceRefusal(S,prop)||convertingPlaceRefusal(S,prop);
    if(refusal)return refusal;
  }
  const q=elevatorReplacementQuote(S,prop,e);
  const charge=(amount,label)=>{if(S.money.cash<amount)return false;walletMove(S,-amount,label,'housing');return true;};
  const restoreRent=()=>{const f=appliedFactor(e);if(f){elevatorRentFactor(S,prop,1/f);e.rentFactorApplied=false;}};
  if(route==='repair'||route==='keep_repairing'){
    if(e.state!=='broken')return{ok:false,msg:'The lift is working.'};
    if(!charge(q.repairPlayer,`Lift repair at ${prop.name}`))return{ok:false,msg:'Not enough cash for the repair. It stays broken and the rent feels it.'};
    e.state='repairing';e.repairMonthsLeft=1;if(route==='keep_repairing')e.keepRepairing=true;
    e.repairs.push({year:S.year,month:S.month,costPlayer:q.repairPlayer,ageYears:Math.floor(elevatorAgeYears(e))});
    recordJournal(S,`Lift repair booked at ${prop.name}: ${formatMoney(q.repairPlayer,S.country)}, back in a month.`,'housing');
    return{ok:true,msg:'Repair booked, back in a month.'};
  }
  if(route==='wait_parts'){
    if(e.state!=='broken')return{ok:false,msg:'The lift is working.'};
    const amt=Math.round(q.repairPlayer*0.6);
    if(!charge(amt,`Lift parts at ${prop.name}`))return{ok:false,msg:'Not enough cash for the parts. It stays broken.'};
    e.state='repairing';e.repairMonthsLeft=3;
    e.repairs.push({year:S.year,month:S.month,costPlayer:amt,ageYears:Math.floor(elevatorAgeYears(e))});
    recordJournal(S,`Lift parts ordered at ${prop.name}: ${formatMoney(amt,S.country)}, three months with no lift.`,'housing');
    return{ok:true,msg:'Parts ordered, three months.'};
  }
  if(route==='replace_cash'||route==='replace_financed'){
    if(route==='replace_cash'){
      if(!charge(q.cashPlayer,`New lift at ${prop.name}`))return{ok:false,msg:`Not enough cash: ${formatMoney(q.cashPlayer,S.country)}. The monthly route is ${formatMoney(q.monthly,S.country)} for ${q.months} months.`};
    }else{
      const gate=personalLoanGates(S);
      if(gate)return{ok:false,msg:gate+' The lift stays broken and the rent feels it.'};
      /* supplier finance secured on the building, so the personal-loan ceiling does not apply; the loan record and monthly billing are the existing system */
      if(S.money.cash<q.monthly)return{ok:false,msg:'You cannot cover even the first monthly payment. The lift stays broken and the rent feels it.'};
      S.money.loans.push({id:nextId(S,'loan'),label:`Lift finance: ${prop.name}`,balance:q.cashPlayer,
        monthlyPayment:q.monthly,annualRate:q.rate,remainingMonths:q.months,amortizedTerm:true,
        country:S.country,missedMonths:0,purpose:'elevator',propertyId:prop.id});
      recordJournal(S,`New lift at ${prop.name} on finance: ${formatMoney(q.monthly,S.country)} a month for ${q.months} months, ${formatMoney(q.financedTotal,S.country)} in all against ${formatMoney(q.cashPlayer,S.country)} cash.`,'housing');
    }
    restoreRent();
    Object.assign(e,{ageMonths:0,repairs:[],state:'installing',repairMonthsLeft:1,keepRepairing:false,
      priceNative:q.eachNative,installedYear:S.year,installedMonth:S.month,downMonths:0});
    recordJournal(S,`New ${elevatorModel(e.model).label.toLowerCase()} going in at ${prop.name}, working next month.`,'housing');
    return{ok:true,msg:'New lift going in.'};
  }
  if(route==='scrap'||route==='strip'){
    if(route==='scrap'){walletMove(S,q.scrapPlayer,`Lift sold for scrap at ${prop.name}`,'housing');}
    else if(!charge(q.stripPlayer,`Lift stripped out at ${prop.name}`))return{ok:false,msg:'Not enough cash for the removal.'};
    e.state='removing';e.repairMonthsLeft=1;e.removeRoute=route;
    recordJournal(S,route==='scrap'
      ?`Lift at ${prop.name} sold for scrap: ${formatMoney(q.scrapPlayer,S.country)}, gone next month. The building has no lift after that.`
      :`Lift at ${prop.name} stripped out for ${formatMoney(q.stripPlayer,S.country)}, gone next month. The building has no lift after that.`,'housing');
    return{ok:true,msg:route==='scrap'?'Sold for scrap.':'Stripped out.'};
  }
  return{ok:false};
}
function tickElevatorsMonthly(S,prop){
  for(const e of [...(prop.elevators||[])]){
    e.ageMonths=(e.ageMonths||0)+1;
    if(e.state==='repairing'||e.state==='installing'){
      e.repairMonthsLeft-=1;
      if(e.repairMonthsLeft<=0){e.state='working';e.downMonths=0;
        const f=appliedFactor(e);if(f){elevatorRentFactor(S,prop,1/f);e.rentFactorApplied=false;}
        recordJournal(S,`The lift at ${prop.name} is working again.`,'housing');}
    }else if(e.state==='removing'){
      e.repairMonthsLeft-=1;
      if(e.repairMonthsLeft<=0){
        /* A broken lift's rent loss is temporary and comes back first; what stays is
           the permanent loss of the lift itself, on rent and on value alike. */
        const f=appliedFactor(e);if(f){elevatorRentFactor(S,prop,1/f);e.rentFactorApplied=false;}
        prop.elevators=prop.elevators.filter(x=>x!==e);
        const gone=elevatorGoneFactor(prop,prop.elevators.length);
        elevatorRentFactor(S,prop,gone);
        scalePropertyValue(S,prop,gone); writeStoredRent(S,prop);
        recordJournal(S,prop.elevators.length
          ?`The lift at ${prop.name} is gone. ${prop.elevators.length} still run${prop.elevators.length===1?'s':''}.`
          :`The lift at ${prop.name} is gone. The building has no lift, and the rent and value feel it.`,'housing');}
    }else if(e.state==='broken'){
      e.downMonths=(e.downMonths||0)+1;
      if(S.housing.currentHomeId===prop.id)S.player.vitals.happiness=clamp(S.player.vitals.happiness-1);
    }else if(rand(S)<elevatorBreakdownYearly(e)/12){
      forceElevatorBreakdown(S,prop.id,e.id);
    }
  }
  /* maintenance rises with age, billed through the service charge like the guard's wage */
  if(prop.serviceBaseNative!=null){
    const maint=(prop.elevators||[]).reduce((n,e)=>n+elevatorMaintenanceNative(e),0);
    prop.monthlyServiceNative=prop.serviceBaseNative+Math.round(maint/Math.max(1,prop.serviceHouseholds||1));
  }
}
export function buildStagesFor(total, months){const pays=stagePayments(total),mos=stageMonths(months);return pays.map((st,i)=>({...st,months:mos[i],monthsLeft:mos[i],paid:i===0,state:i===0?'active':'pending'}));}
function payBuildStage(S,land,bp,stage){if(stage.paid)return{ok:false,msg:'Stage already paid.'};
if(bp.loan){stage.paid=true;bp.remainingDrawPlayer=Math.max(0,(bp.remainingDrawPlayer||0)-stage.amount);recordJournal(S,`Bank paid build stage ${stage.label} at ${land.name}: ${formatMoney(stage.amount,S.country)} from the construction loan.`,'housing');return{ok:true};}if(S.money.cash<stage.amount&&S.money.savings>0){const pull=Math.min(S.money.savings,stage.amount-S.money.cash);moveBalance(S,'savings',-pull,'Savings transfer for construction stage','bank');walletMove(S,pull,'Savings transfer for construction stage','bank');}if(S.money.cash<stage.amount)return{ok:false,msg:'Not enough cash for the '+stage.label+' stage.'};walletMove(S,-stage.amount,`Build stage: ${stage.label} at ${land.name}`,'housing');stage.paid=true;bp.remainingDrawPlayer=Math.max(0,(bp.remainingDrawPlayer||0)-stage.amount);recordJournal(S,`Build stage ${stage.label} paid at ${land.name}: ${formatMoney(stage.amount,S.country)}.`,'housing');return{ok:true};}
function rollBuildFailure(S,land,bp,stage){const risk=CONTRACTOR_RISK[bp.spec?.contractorId]||CONTRACTOR_RISK.standard;let kind=null;if(rand(S)<risk.stop)kind='stopped';else if(stage.id==='structure'&&rand(S)<risk.badStructure)kind='bad_structure';else if(rand(S)<risk.late)kind='late';if(!kind)return null;bp.failure={kind,stageId:stage.id,advance:stage.amount,lateMonths:kind==='late'?1+Math.floor(rand(S)*3):0};recordJournal(S,`Build failure at ${land.name}: ${BUILD_FAILURES[kind].label} during ${stage.label}.`,'housing');return bp.failure;}
export function forceBuildFailure(S,landId,kind){const land=S.housing.lands.find(l=>l.id===landId),bp=land?.buildProject;if(!bp||!BUILD_FAILURES[kind])return{ok:false};const stage=bp.stages[bp.stageIndex];bp.failure={kind,stageId:stage.id,advance:stage.amount,lateMonths:kind==='late'?2:0};recordJournal(S,`Build failure at ${land.name}: ${BUILD_FAILURES[kind].label} during ${stage.label}.`,'housing');return{ok:true};}
export function resolveBuildFailure(S,landId,route){ensureExtendedState(S);const land=S.housing.lands.find(l=>l.id===landId),bp=land?.buildProject,f=bp?.failure;if(!f)return{ok:false,msg:'No build failure to resolve.'};if(!BUILD_FAILURES[f.kind].routes.includes(route))return{ok:false,msg:'That route does not resolve this failure.'};const stage=bp.stages[bp.stageIndex];const charge=(amount,label)=>{if(S.money.cash<amount)return false;walletMove(S,-amount,label,'housing');return true;};
 if(route==='replace'){const amt=bp.stages[0].amount;if(!charge(amt,`New builder starting work at ${land.name}`))return{ok:false,msg:'Not enough cash.'};bp.monthsLeft+=stage.months;stage.monthsLeft=stage.months;}
 else if(route==='top_up'){const amt=Math.round(f.advance*0.25);if(!charge(amt,`Contractor top-up at ${land.name}`))return{ok:false,msg:'Not enough cash.'};if(rand(S)<0.25){recordJournal(S,`The contractor took the top-up at ${land.name} and stopped again.`,'housing');return{ok:true,msg:'He took the money and stopped again.'};}}
 else if(route==='wait'){bp.monthsLeft+=1;stage.monthsLeft+=1;}
 else if(route==='court'){const fee=Math.round(f.advance*0.04);if(!charge(fee,`Lawyer fee: contractor case at ${land.name}`))return{ok:false,msg:'Not enough cash for the lawyer.'};bp.court={monthsLeft:3+Math.floor(rand(S)*4),advance:f.advance,fee,tier:bp.spec?.contractorId||'standard'};recordJournal(S,`Court case opened over the contractor at ${land.name}: lawyer fee ${formatMoney(fee,S.country)}, ${bp.court.monthsLeft} months (estimate).`,'housing');}
 else if(route==='accept_delay'){bp.monthsLeft+=f.lateMonths;stage.monthsLeft+=f.lateMonths;}
 else if(route==='penalty'){const rec=Math.round(stage.amount*0.03);walletMove(S,rec,`Penalty clause recovery at ${land.name}`,'housing');bp.monthsLeft+=1;stage.monthsLeft+=1;}
 else if(route==='extra_crews'){const amt=Math.round(stage.amount*0.08);if(!charge(amt,`Extra crews at ${land.name}`))return{ok:false,msg:'Not enough cash.'};bp.monthsLeft=Math.max(1,bp.monthsLeft+Math.max(0,f.lateMonths-1));stage.monthsLeft+=Math.max(0,f.lateMonths-1);}
 else if(route==='redo'){if(!charge(stage.amount,`Redo structure stage at ${land.name}`))return{ok:false,msg:'Not enough cash.'};bp.monthsLeft+=stage.months;stage.monthsLeft=stage.months;}
 else if(route==='accept_defect'){bp.defectAccepted=true;bp.qualityMult=(bp.qualityMult||1)*0.92;}
 bp.failure=null;recordJournal(S,`Build route taken at ${land.name}: ${route}.`,'housing');return{ok:true};}
export function startCustomConstructionOnLand(S, ownedLandId, spec = null, opts = {}) {
  ensureExtendedState(S);
  const land = S.housing.lands.find(l => l.id === ownedLandId);
  if (!land) return { ok: false, msg: 'Land plot not found.' };
  if (land.buildProject) return { ok: false, msg: 'Construction is already underway on this plot.' };
  if (!spec || typeof spec !== 'object') return { ok: false, msg: 'Choose the spec for this build first.' };
  const q = landBuildQuote(S, ownedLandId, spec);
  if (q.zoningRefusal) return { ok: false, msg: q.zoningRefusal };
  if (q.specRefusal) return { ok: false, msg: q.specRefusal };
  if (q.startBlocker) return { ok: false, msg: q.startBlocker };
  const hist = land.plotHistory;
  if (q.coOwnerBlocker) return { ok: false, msg: q.coOwnerBlocker };
  if (land.permit && land.permit.state === 'pending') { const ml = Math.max(0, Math.round(Number(land.permit.monthsLeft) || 0)); return { ok: false, msg: `You are still waiting for the building permit answer, ${ml} month${ml === 1 ? '' : 's'} left.` }; }
  if (land.permit && land.permit.state === 'refused') return { ok: false, msg: 'The building permit was refused: ' + land.permit.reason };
  /* Batch13 slice B: a normal bought empty plot needs its permit too.
     The screen passes requirePermit, the same way demolition passes
     settleTenants; old plots with an old building or a pulled-down
     building always needed one. Small work is exempt and says so. */
  if (q.permit?.exempt && !land.permit) land.permit = { state: 'exempt', builtArea: q.builtArea };
  if ((hist || land.redevelopment || opts.requirePermit) && !(land.permit && ['granted','without','exempt'].includes(land.permit.state))) {
    const pq = q.permit;
    return { ok: false, msg: pq ? `Ask for the building permit first: it costs ${formatMoney(pq.fee, S.country)} and the answer takes about ${pq.months} months (estimate), or choose to build with no permit and risk a fine. Nothing was charged.` : 'Apply for the building permit first, or build without one.' };
  }
  const neighbourUpfront = q.neighbours?.upfrontPlayer || 0;
  if (S.money.cash < q.upfront + neighbourUpfront) return { ok: false, msg: `Need ${formatMoney(q.upfront + neighbourUpfront, S.country)} (35% to the contractor${neighbourUpfront ? `, plus ${formatMoney(neighbourUpfront, S.country)} for dust screens and telling the neighbours` : ''}) to break ground.` };
  /* Construction loan: you pay the first 35% in cash, the bank pays the
     rest stage by stage and holds the title until you repay it with
     interest in monthly instalments after the building is finished.
     Approval reads income and credit, same as a mortgage. */
  let loan = null;
  if (opts.loanYears) {
    const years = Math.min(30, Math.max(1, Math.round(Number(opts.loanYears) || 15)));
    const amountLocal = Math.max(0, q.total - q.upfront);
    const rate = mortgageRateFor(S, land.country); /* Weak10-A: priced for this borrower, approval reads its monthly */
    const monthlyLocal = loanMonthlyPayment(amountLocal, rate, years);
    const approval = bankLoanApproval(S, { monthlyLocal, amountLocal });
    if (!approval.ok) return { ok: false, msg: approval.msg, approval };
    loan = { kind: 'construction', lender: 'Bank', annualRate: rate, years, months: years * 12,
      amountLocal, monthlyLocal, titleHeld: true, approvedYear: S.year, approvedMonth: S.month,
      incomeAtApprovalLocal: approval.incomeLocal, creditAtApproval: approval.creditScore };
  }
  { const paid = purchase(S, q.upfront, `Broke ground on ${q.type.label} at ${land.name}`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  if (neighbourUpfront) walletMove(S, -neighbourUpfront, `Dust screens and neighbours told first at ${land.name}`, 'housing');
  land.buildProject = {
    typeId: q.type.id, label: q.type.label, shape: q.type.shape, finishId: q.finish.id, spec: q.spec,
    builtArea: q.builtArea, monthsLeft: q.months + 1, totalMonths: q.months + 1, monthlyDrawPlayer: q.monthly,
    totalCostPlayer: q.total, remainingDrawPlayer: q.total - q.upfront,
    totalInvestedNative: Math.round(convertCurrency(q.total, S.country, land.country, S.year)), progressPct: 0, mobilisingMonthsLeft: 1, unpermitted: land.permit?.state==='without', fineBasePlayer: q.total, stages: buildStagesFor(q.total,q.months), stageIndex: 0, failure: null, court: null, defectAccepted: false, qualityMult: 1, loan
  };
  recordJournal(S, `Build stage Mobilisation paid at ${land.name}: ${formatMoney(q.upfront, S.country)}. The contractor is setting up the site; cranes and excavation follow once mobilisation is done.`,'housing');
  recordJournal(S, `Work is to start on ${land.name}: building a ${q.builtArea} m² ${q.type.label} (${q.months + 1} months including mobilisation).${loan ? ` Bank construction loan ${formatMoney(loan.amountLocal, S.country)} at ${(loan.annualRate * 100).toFixed(1)}%/yr: the bank pays each stage, you repay ${formatMoney(loan.monthlyLocal, S.country)} a month for ${loan.years} year${loan.years === 1 ? '' : 's'} after it is finished, and the bank holds the title until the last payment.` : ''}${q.neighbours ? ` Neighbours ${q.neighbours.neighbours.map(n => n.name).join(' and ')} hear noise and dust for about ${q.months + 1} months, ${q.neighbours.hours === 'long' ? 'long hours' : 'day hours only'}.` : ''}`, 'milestone');
  if (q.neighbours) startNeighbourWorks(S, land, q.neighbours, { journal: false });
  return { ok: true, msg: `Construction started (${q.months + 1} months including mobilisation)!${loan ? ` Bank loan approved: ${formatMoney(loan.monthlyLocal, S.country)} a month for ${loan.years} year${loan.years === 1 ? '' : 's'} after it is finished.` : ''}${q.neighbours ? ' ' + q.neighbours.line : ''}`, quote: q, loan };
}
/* A build already under way takes its spec here: what is paid stays paid, the rest is re-priced. */
export function respecLandBuild(S, ownedLandId, spec) {
  ensureExtendedState(S);
  const land = S.housing.lands.find(l => l.id === ownedLandId);
  const bp = land && land.buildProject;
  if (!bp) return { ok: false, msg: 'No build is under way on this plot.' };
  const old = landBuildQuote(S, ownedLandId, bp.spec || { typeId: bp.typeId === 'building' ? 'apartment_building' : 'detached_villa', floors: 2, coverage: 65 > 60 ? 60 : 60, finishId: bp.finishId });
  /* paid so far is the build's total less what the monthly draws have not yet taken, so it stays true as months pass; a build
     from before the spec has no stored total, so it is its invested cost in the player's money */
  const prevTotal = Number(bp.totalCostPlayer) || Math.round(convertCurrency(bp.totalInvestedNative || 0, land.country, S.country, S.year));
  const paid = Math.max(0, prevTotal - (Number(bp.remainingDrawPlayer) || 0));
  const r = repriceInProgress(old, spec, Number(land.areaM2) || 0, specRates(S, land, bp.spec || spec), bp.progressPct || 0, paid);
  const q = r.quote;
  Object.assign(bp, {
    typeId: q.type.id, label: q.type.label, shape: q.type.shape, finishId: q.finish.id, spec: q.spec, builtArea: q.builtArea,
    totalCostPlayer: q.total, remainingDrawPlayer: r.remaining, monthsLeft: r.monthsLeft,
    totalMonths: Math.max(bp.totalMonths || 0, q.months), monthlyDrawPlayer: r.monthly,
    totalInvestedNative: Math.round(convertCurrency(q.total, S.country, land.country, S.year))
  });
  recordJournal(S, `Spec set on the ${q.type.label} at ${land.name}: ${q.builtArea} m², ${q.finish.label}.`, 'milestone');
  return { ok: true, msg: 'Spec saved.', quote: q, locked: r.locked };
}

/* ============================================================================
   2. DRIVING LICENCE, 1,111-CAR SHOWROOM (COLORS/TRIMS/MODS) & 1,293 SHOP MALL
   ========================================================================== */

/* THE LICENCE FEE HAS ONE OWNER, AND THE BUTTON READS IT. A first licence is the country's whole bundle (Egypt: forms, medical, tax
   and insurance, costs.B); a renewal in Egypt is the counter total of the schedule in force that year. Every other country, and
   an Egyptian year with no schedule, keeps the bundle in that year's money. The screen prints exactly what the engine takes. */
export function drivingLicenceFee(S) {
  /* Weak20-B: licenceRuleFor carries che/swe/tur too; the flat 300
     fallback priced those three licences in pocket change. */
  const rule = licenceRuleFor(S.country);
  const renewal = !!(S.drivingLicence && S.drivingLicence.issuedYear);
  if (renewal && S.country === 'egy') {
    const total = egyLicenceCounterTotal(S.year);
    if (total != null) return { fee: Math.round(total), renewal, retest: false };
  }
  const bundle = Math.round(eraLocalCost(rule.costs.B, S.country, S.year));
  /* Weak20-B: a licence expired over five years is retested at the
     full bundle outside Egypt (licenceRetestNeeded); the button and
     the charge both read this, so the quote is the charge. */
  const retest = renewal && (licenceRetestNeeded(S) || !!S.drivingRecord?.retestRequired); /* Weak32-D: retest owed after a ban */
  /* A renewal is a counter fee, not the first licence's whole bundle of
     lessons, tests, medical and issuance again: a fifth of the bundle. */
  return { fee: renewal && !retest ? Math.max(1, Math.round(bundle * 0.2)) : bundle, renewal, retest };
}

/* Batch12: the minimum licence age has one owner, so the screen locks
   the button with the same figure the engine refuses with. */
export function drivingLicenceAgeMin(S) {
  return licenceRuleFor(S.country).ageMin?.B ?? 18;
}

/* Four-lives Slice A: women could not hold a Saudi driving licence
   before 24 June 2018. The ban is a refusal with its reason, on the
   button and at the counter, not a silent lock. */
export function drivingBanReason(S) {
  if (S.country === 'sau' && S.player?.gender === 'f'
      && (S.year < 2018 || (S.year === 2018 && (S.month || 1) < 6)))
    return 'Women cannot hold a driving licence in Saudi Arabia yet. The ban ends in June 2018.';
  return null;
}

/* What remains, in plain words, after any test outcome. The licence
   record's country is Phase 4's to add; this reads only the record that
   exists and never invents a second one. */
export function drivingLicenceNextStep(S) {
  const lic = S.drivingLicence || {};
  /* Weak32-D: a ban, and the retest some bans leave behind, come first. */
  if ((Number(S.drivingRecord?.banUntilIdx) || 0) > S.year * 12 + (S.month || 1))
    return `Your licence is banned${S.drivingRecord.banReason ? ` for ${S.drivingRecord.banReason}` : ''}. You cannot drive, renew or convert it until the ban is served; driving anyway risks a checkpoint fine, a longer ban and a criminal record (modelled).`;
  if (S.drivingRecord?.retestRequired)
    return `Your ban is served, but you must pass the test again before you drive. It costs ${formatMoney(drivingLicenceFee(S).fee, S.country)} a try (modelled retest rule).`;
  if (lic.valid && (lic.expiresYear == null || lic.expiresYear > S.year)) {
    /* gaps3-b: a licence is only valid where it was issued. A foreign
       licence still on record is not "nothing to do" here. */
    if (!licenceValidIn(S)) return `Your ${getCountry(licenceCountryOf(S)).name} licence runs to ${lic.expiresYear}, but it is not valid for driving in ${getCountry(S.country).name}. Convert it here before you drive; a checkpoint can fine you.`;
    return `Your licence is valid until ${lic.expiresYear}. Nothing to do until renewal.`;
  }
  const ban = drivingBanReason(S);
  if (ban) return ban;
  const ageMin = drivingLicenceAgeMin(S);
  if (S.player.age < ageMin) return `You can take the licence test at ${ageMin}. Until then, do not drive.`;
  const { fee, renewal } = drivingLicenceFee(S);
  const taken = lic.testsTaken || 0;
  if (renewal && licenceRetestNeeded(S)) return `Next step: your licence expired in ${lic.expiresYear}, over five years ago, so the test is taken again. It costs ${formatMoney(fee, S.country)} a try, and passing puts the expiry ${licenceValidityYears(S.country, S.year)} years out. Do not drive your own car until you pass: a checkpoint fine is the risk.`;
  if (renewal) return `Next step: renew the licence. It costs ${formatMoney(fee, S.country)} and puts the expiry ${licenceValidityYears(S.country, S.year)} years out.`;
  return taken > 0
    ? `Next step: book the road test again. You have taken it ${taken} time${taken === 1 ? '' : 's'}; each try costs ${formatMoney(fee, S.country)}, and passing issues the licence. Do not drive your own car until you pass: a checkpoint fine is the risk.`
    : `Next step: book the licence test. It costs ${formatMoney(fee, S.country)}; passing the road test issues the licence. Do not drive your own car until you pass: a checkpoint fine is the risk.`;
}

export function obtainOrRenewDrivingLicence(S) {
  ensureExtendedState(S);
  /* v325 — the catalogue's per-country CAR_LICENCE_RULES (fee, pass rate,
     minimum age for a class-B car licence) finally drive the exam; before
     this the function used one hardcoded 160-USD fee, 86% pass and age 18
     for the whole world. Countries without a row fall back to a disclosed
     GAME DESIGN default (300 local-2026 fee, 60% pass, age 18). */
  const rule = licenceRuleFor(S.country); /* weak20-B: che/swe/tur included */
  const ban = drivingBanReason(S);
  if (ban) return { ok: false, msg: ban };
  /* Weak32-D: no renewal or conversion inside a ban. */
  if ((Number(S.drivingRecord?.banUntilIdx) || 0) > S.year * 12 + (S.month || 1))
    return { ok: false, msg: `Your licence is banned${S.drivingRecord.banReason ? ` for ${S.drivingRecord.banReason}` : ''}. It cannot be renewed or converted until the ban is served, and nothing was charged.` };
  const ageMin = drivingLicenceAgeMin(S);
  if (S.player.age < ageMin) return { ok: false, msg: `Minimum driving licence age in ${countryNameInSentence(S.country)} is ${ageMin}.` };
  /* A LICENCE THAT IS STILL VALID IS NOT RENEWED, AND NOT CHARGED FOR. The Cars screen used to offer a button on it that
     took the fee again and moved the expiry ten years out from today. */
  if (licenceValidIn(S)) return { ok: false, msg: `Your licence is valid until ${S.drivingLicence.expiresYear}.` };
  const converting = !!(S.drivingLicence.valid && S.drivingLicence.expiresYear > S.year
    && licenceCountryOf(S) !== S.country);
  const { fee, renewal, retest } = drivingLicenceFee(S);
  if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for traffic department test & licence.` };

  walletMove(S, -fee, converting ? 'Driving licence conversion' : retest ? 'Driving licence retest & issuance' : renewal ? 'Driving licence renewal' : 'Driving licence exam & issuance', 'lifestyle');
  S.drivingLicence.testsTaken = (S.drivingLicence.testsTaken || 0) + 1; /* v392: the licence card shows tests taken, counted from here on */
  const passChance = converting && !S.drivingRecord?.retestRequired ? 0.9 : renewal && !retest ? 1 : (rule.passBase ?? 0.6); /* Weak32-D: conversion does not dodge an owed retest */
  if (!chance(S, passChance)) {
    S.drivingLicence.lastTest = { year: S.year, month: S.month, result: 'failed' };
    const fails = ['You rolled through a stop sign and the examiner ended the test.',
      'Parallel parking took too long and the examiner failed you.',
      'You missed a pedestrian at a crossing. The test ended there.',
      'Your hill start rolled back and the examiner failed you.'];
    const line = fails[Math.abs(S.year * 12 + S.month + (S.drivingLicence.testsTaken || 0)) % fails.length];
    const next = converting
      ? `Your ${getCountry(licenceCountryOf(S)).name} licence is still on record. Book the conversion again next month; do not drive on it here until it is converted.`
      : drivingLicenceNextStep(S);
    recordJournal(S, `${line} That was test ${S.drivingLicence.testsTaken}. ${next}`, 'life');
    return { ok: false, msg: `${line} ${next}` };
  }

  const fromCountry = converting ? licenceCountryOf(S) : null;
  /* Weak20-B: validity is the country's own span in this era
     (licenceValidityYears), not ten years everywhere. */
  const validity = licenceValidityYears(S.country, S.year, { first: !renewal && !converting });
  S.drivingLicence.valid = true;
  if (S.drivingRecord) S.drivingRecord.retestRequired = false; /* Weak32-D: the owed retest is passed */
  S.drivingLicence.country = S.country;
  S.drivingLicence.issuedYear = S.year;
  S.drivingLicence.expiresYear = S.year + validity;
  S.drivingLicence.lastTest = { year: S.year, month: S.month, result: 'passed' };
  recordJournal(S, converting
    ? `Converted your ${getCountry(fromCountry).name} licence to a ${getCountry(S.country).name} licence, valid through ${S.year + validity}.`
    : `Passed the road test. Issued a ${getCountry(S.country).name} driving licence, valid through ${S.year + validity}.`, 'life');
  return { ok: true, msg: converting
    ? `Licence converted. Valid here through ${S.year + validity}.`
    : `Driving licence valid through ${S.year + validity}!` };
}

export function showroomCarQuote(S,carId,trimId='base'){
 const car=CARS_MEGA_CATALOG.find(c=>c.id===carId),trim=S.country==='egy'?CAR_TRIMS[0]:CAR_TRIMS.find(t=>t.id===trimId); /* c34: Egypt has no percent trims */
 if(!car||!trim||S.year<car.yearFrom||S.year>car.yearTo)return{ok:false,msg:'Vehicle/trim unavailable in this year.'};
 if(!carSoldInCountry(car,S.country))return{ok:false,msg:'This model is not sold in your country.'};
 const egyListed=S.country==='egy'&&egyPriceEgp(egyPriceForYear(car.id,S.year))!=null; if(!carOnShowroomFloor(car,S.year)&&!egyListed)return{ok:false,msg:'Vehicle/trim unavailable in this year.'}; /* the row's list price is for another era; a sourced Egyptian list price replaces it */
 const dutyMult=S.country==='egy'&&!car.ev&&['lux','exec','sport','hyper'].includes(car.class)?1.75:1;
 const egyRow=S.country==='egy'?egyPriceForYear(car.id,S.year):null,egyEgp=egyPriceEgp(egyRow); /* c34: in Egypt the price on the card is the price charged, with no percent trim */
 const fullPrice=egyEgp!=null?egyEgp:Math.round(convertCurrency(car.priceUsd2026*trim.mult*dutyMult,'usa',S.country,S.year)),terms=autoLoanTerms(S),down=Math.round(fullPrice*terms.downPct),principal=fullPrice-down,balance=Math.round(principal*terms.markup);
 const monthlyUpkeep=carUpkeepQuoteLocal(S,75+car.priceUsd2026*.003);
 /* Phase A: the quote names registration and tax too, so the first
    payment on the card is the money that actually leaves the account. */
 const registrationFee=carRegistrationQuote(S,fullPrice).feeLocal;
 return{ok:true,car,trim,fullPrice,registrationFee,cashTotal:fullPrice+registrationFee,down:down+registrationFee,downBeforeFees:down,balance,monthlyPayment:Math.round(balance/terms.months),monthlyUpkeep,downPct:terms.downPct,months:terms.months,markup:terms.markup};
}
export function buyShowroomCar(S,carId,trimId='base',colorIdx=0,useAutoLoan=false){
 ensureExtendedState(S);if(S.player.age<18)return{ok:false,msg:'Must be 18+ to register a vehicle.'};
 const q=showroomCarQuote(S,carId,trimId);if(!q.ok)return q;
 const{car,trim,fullPrice,monthlyUpkeep}=q;
 const colorObj=CAR_COLORS[colorIdx%CAR_COLORS.length]||{name:'Midnight Blue',hex:'#1D3557'};
  // Trim, colour and duty stay here; payment, loan and the car record go
  // through the ONE car-buy core (D2) — the loan is now the honest
  // flat-markup record (1.24x, effective APR 12.9%) with the repossession
  // chain, not the old 11% label.
  const res = finalizeCarPurchase(S, {
    catalogId: car.id,
    name: `${car.brandName} ${car.model} (${trim.label})`,
    tier: car.tier,
    class: car.class,
    body: car.body,
    colorHex: colorObj.hex || '#1D3557',
    colorName: colorObj.label || colorObj.name || 'Metallic',
    trimLabel: trim.label,
    fullPrice,
    monthlyUpkeep,
    happinessBoost: car.hap + trim.hap + 2
  }, { useAutoLoan });
  if (!res.ok) return res;
  recordJournal(S, `Drove out of the showroom in ${/^[aeiou]/i.test(res.car.colorName) ? 'an' : 'a'} ${res.car.colorName} ${res.car.name} (${formatMoney(fullPrice, S.country)}).`, 'lifestyle');
  return { ok: true, msg: `Bought ${res.car.colorName} ${res.car.name}!`, car: res.car };
}

/* One shelf rule for every shop verb: buy, save, compare and ask all
   refuse the same rows. A retailer's rows are only on the shelf where
   and when that retailer traded (IKEA opened in Egypt in 2013, so a
   1997 Cairo shop cannot sell a MALM bed), and a row that does not
   exist yet is not sold, saved or compared. A discontinued row
   (yearTo past) stays buyable as old stock, as before. */
export function shopShelfRefusal(S, item) {
  if (!item) return 'Item not found.';
  if (!brandStockedIn(item.brand, S.country, S.year))
    return 'No shop here stocks ' + item.brand + ' in ' + S.year + '.';
  if (!item.timeless && (item.noDate === true || typeof item.yearFrom !== 'number' || item.yearFrom > S.year
      || (item.monthFrom && S.year === item.yearFrom && (S.month || 1) < item.monthFrom)))
    return item.brand + ' ' + item.name + ' is not sold yet in ' + S.year + '.';
  return null;
}

/* Buy from 1,293-Item Shopping Catalog via Cash, Credit Card, or Regional BNPL (ValU / Tabby / Tamara)! */
export function purchaseShopCatalogItem(S, itemId, payMethod = 'cash', opts = {}) {
  ensureExtendedState(S);
  const item = SHOP_MEGA_CATALOG.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'Item not found.' };
  /* v674g - THE SHOP STOCKS WHAT THE COUNTRY HAS. A retailer's rows are only on the shelf where and when that retailer traded:
     IKEA opened in Egypt in 2013, so a 1997 Cairo shop cannot sell a MALM bed. The guard is here as well as in the list, so a
     stale button or a direct call cannot buy what the shop does not stock. */
  const shelf = shopShelfRefusal(S, item);
  if (shelf) return { ok: false, msg: shelf };
  if(!['cash','card','bnpl','rto'].includes(payMethod))return {ok:false,msg:'Choose cash, card, BNPL or rent-to-own.'};
  /* Weak26-C: an online order is a channel, era-gated by country.
     Before online shopping reaches here there is no online order
     and so no cooling-off return on one. */
  const channel = opts.channel === 'online' ? 'online' : 'store';
  if (channel === 'online' && !onlineShoppingAvailable(S))
    return { ok: false, msg: `Online shopping has not reached here yet in ${S.year} (modelled from ${onlineShoppingFrom(S.country)}), so this can only be bought in a shop, with no cooling-off return.` };
  /* A durable already in the inventory is owned, not buyable again off
     the same row. Consumables are used up and may be restocked. */
  if (!isConsumableItem(item) && (S.inventory || []).some(inv => inv.catalogId === item.id))
    return { ok: false, msg: `You already own the ${item.brand} ${item.name}. It is in your possessions, so nothing was charged.` };
  if(payMethod!=='cash'&&S.player.age<18)return {ok:false,msg:'Credit purchases require an adult.'};
  if (S.player.age < 18 && item.category === 'fashion' && /suit|blazer|gala|evening gown|tuxedo|business/i.test(item.name))
    return { ok: false, msg: `${item.brand} ${item.name} is adult business clothing. It opens at 18; you are ${S.player.age}.` };

  /* v413: one era-aware price for card, charge and quotes (economyEngine) */
  const priceLocal = eraPriceLocal(S, item);
  /* Weak26-C: delivery rides on the same charge the button printed
     (price + delivery); the item price alone is what a cooling-off
     return refunds, less return postage. */
  const deliveryLocal = channel === 'online' ? onlineDeliveryQuote(S, priceLocal) : 0;
  let paidCardId = null;
  const totalLocal = priceLocal + deliveryLocal;

  if (payMethod === 'cash') {
    const paid = purchase(S, totalLocal, `Bought ${item.brand} ${item.name}${channel === 'online' ? ' online, delivery included' : ''}`, 'cash', { category: 'lifestyle' });
    if (!paid.ok) return paid;
  } else if (payMethod === 'card') {
    /* v2.12 W6: opts.cardId pays with ONE named card (Cards tab); opts.perk
       applies that card's once-a-year perk discount and names the saving. */
    const card = opts.cardId
      ? S.creditCards.find(c => c.id === opts.cardId)
      : S.creditCards.find(c => cardAvailableInPlayerMoney(S, c) >= totalLocal);
    if (!card) return { ok: false, msg: opts.cardId ? 'That card is no longer in your wallet.' : 'No active credit card has enough available limit!' };
    let charge = totalLocal;
    let saving = 0;
    let perkPct = 0;
    if (opts.perk) {
      if (card.perkUsedYear === S.year) return { ok: false, msg: `You already used the ${card.name} perk this year. It refreshes next year.` };
      perkPct = CARD_PERK_DISCOUNT_PCT[card.tier] ?? 5;
      saving = Math.round(priceLocal * perkPct / 100);
      charge = totalLocal - saving;
    }
    if ((card.limit - card.balance) < charge) return { ok: false, msg: `${card.name} has only ${formatMoney(card.limit - card.balance, S.country)} of limit left, need ${formatMoney(charge, S.country)}.` };
    const paid = purchase(S, charge, `Bought ${item.brand} ${item.name}${opts.perk ? ` (${card.name} perk −${perkPct}%)` : ''}`, 'card', { card, category: 'lifestyle' });
    if (!paid.ok) return paid;
    paidCardId = card.id;
    if (opts.perk) card.perkUsedYear = S.year;
    /* The perk saving is real money back on the card: the charge above is
       already discounted, so record the saving explicitly for the verify. */
    if (opts.perk) recordJournal(S, `${card.name} perk saved ${formatMoney(saving, S.country)} on ${item.brand} ${item.name}.`, 'money');
  } else if (payMethod === 'bnpl') {
    const bnpl = BNPL_PROVIDERS[S.country] || BNPL_PROVIDERS.default;
    if (S.year < bnpl.availableFrom) return { ok: false, msg: `${bnpl.name} did not exist in ${S.year}!` };
    if (S.bnplPlans.length >= 5) return { ok: false, msg: 'Too many active BNPL installment plans. Pay existing splits down first!' };
    const paid = purchase(S, totalLocal, `${item.brand} ${item.name}`, 'bnpl', { bnpl: { providerName: bnpl.name, markup: bnpl.markup, months: bnpl.months, availableFrom: bnpl.availableFrom }, category: 'lifestyle' });
    if (!paid.ok) return paid;
  } else if (payMethod === 'rto') {
    /* Weak29-D: rent-to-own, quoted before signing; the plan starts
       once the item record exists so repossession finds it. */
    const q = rentToOwnQuote(S, totalLocal);
    if (!q.ok) return { ok: false, msg: q.words };
    if (S.money.cash < q.monthlyLocal) return { ok: false, msg: `The first rent-to-own payment is ${formatMoney(q.monthlyLocal, S.country)} today and you hold ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)} in cash.` };
  }

  const invId = nextId(S, 'inv');
  S.inventory.unshift({
    id: invId,
    catalogId: item.id,
    name: `${item.brand} ${item.name}`,
    category: item.category,
    boughtYear: S.year,
    boughtMonth: S.month, /* v405 wear-out: condition ages from here */
    valueLocal: item.appreciates ? priceLocal : Math.round(priceLocal * 0.6),
    appreciates: !!item.appreciates
  });
  /* Weak26-C: the warranty / cooling-off / card record is stamped in
     the one buy core, whichever pay method or channel was used. */
  registerConsumerPurchase(S, { refId: invId, kind: warrantyKindForCategory(item.category), name: `${item.brand} ${item.name}`, priceLocal, channel, payMethod, cardId: paidCardId, deliveryLocal });
  if (payMethod === 'rto') {
    const started = startRentToOwn(S, { label: `${item.brand} ${item.name}`, priceLocal: totalLocal, itemInvId: invId });
    if (!started.ok) { S.inventory = S.inventory.filter(i => i.id !== invId); return started; }
  }
  // Owned assets are never silently deleted when the inventory grows.

  /* v405 revision: consumables deplete and get rebought, so their vitals
     bump applies only once per depletion window per product - otherwise a
     4-USD soap would farm happiness monthly. First buy (or a rebuy after the
     last one ran out) still feels good; restocking early does not. */
  const consumableWindow = isConsumableItem(item) ? Math.max(1, item.durabilityMonths) : 0;
  let skipVitalsBump = false;
  if (consumableWindow) {
    S._consumableBought = S._consumableBought || {};
    const monthKey = S.year * 12 + S.month;
    const last = S._consumableBought[item.id];
    skipVitalsBump = last != null && monthKey - last < consumableWindow;
    S._consumableBought[item.id] = monthKey;
  } else {
    /* Weak14-B: the same durable bought again inside a year is the same
       purchase, not a new lift. Buy, sell, buy again used to farm the
       happiness and looks bump at no net cost on a collectible. */
    S._durableBought = S._durableBought || {};
    const monthKey = S.year * 12 + S.month;
    const last = S._durableBought[item.id];
    skipVitalsBump = last != null && monthKey - last < 12;
    S._durableBought[item.id] = monthKey;
  }
  if (!skipVitalsBump) {
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + Math.min(8, item.hap));
    if (item.looks > 0) S.player.vitals.looks = clamp(S.player.vitals.looks + item.looks);
  }
  if (item.priceUsd2026 >= 4500) emitFact(S, 'LUXURY_PURCHASE', { itemName: `${item.brand} ${item.name}` });

  /* v2.12 W6: buying a wished item clears it from the wishlist. */
  S.shopWishlist = (S.shopWishlist || []).filter(w => w.catalogId !== item.id);
  const perkCard = opts.perk ? S.creditCards.find(c => c.id === opts.cardId) : null;
  const perkSaving = perkCard ? Math.round(priceLocal * (CARD_PERK_DISCOUNT_PCT[perkCard.tier] ?? 5) / 100) : 0;

  recordJournal(S, `Purchased ${item.brand} ${item.name} (${formatMoney(priceLocal, S.country)}${deliveryLocal ? ` plus ${formatMoney(deliveryLocal, S.country)} delivery` : ''} via ${payMethod.toUpperCase()}${channel === 'online' ? ', ordered online' : ''}${perkSaving > 0 ? `, perk saved ${formatMoney(perkSaving, S.country)}` : ''}).`, 'lifestyle');
  return { ok: true, msg: perkSaving > 0 ? `Bought ${item.brand} ${item.name} with the ${perkCard.name} perk, saved ${formatMoney(perkSaving, S.country)}!` : channel === 'online' ? `Ordered ${item.brand} ${item.name} online for ${formatMoney(totalLocal, S.country)} with delivery. You can send it back inside the cooling-off window (modelled 14 days) from Finance, under Consumer rights.` : `Bought ${item.brand} ${item.name}!` };
}

export function resellInventoryItem(S, invId) {
  ensureExtendedState(S);
  const idx = S.inventory.findIndex(x => x.id === invId);
  if (idx < 0) return { ok: false, msg: 'Item not found.' };
  /* v405 revision: consumables have no second-hand market - refuse here, at
     the function door, not only via a zero quote (used soap is thrown out by
     the depletion tick, never sold). */
  if (S.inventory[idx].rtoPlanId) return { ok: false, msg: `${S.inventory[idx].name} is not yours yet. It belongs to the rent-to-own shop until the last payment, so it cannot be sold.` };
  const catEntry = SHOP_MEGA_CATALOG.find(i => i.id === S.inventory[idx].catalogId);
  if (isConsumableItem(catEntry)) return { ok: false, msg: `${S.inventory[idx].name} is a consumable - nobody buys a used one. It gets used up and thrown out.` };
  const [it] = S.inventory.splice(idx, 1);
  /* v405 wear-out: a worn item resells for its condition-scaled value;
     appreciating assets ignore condition (shopWearOut.js). */
  const payout = effectiveResaleLocal(S, it);
  walletMove(S, payout, `Sold ${it.name}`, 'investment');
  recordJournal(S, `Sold your ${it.name} for ${formatMoney(payout, S.country)}.`, 'money');
  return { ok: true, msg: `Sold for ${formatMoney(payout, S.country)}!` };
}

/* ============================================================================
   v2.12 W6 — SHOP VERBS 2 & 3: Compare, Save for later, Ask about it.
   Every verb does something: Compare stores the side-by-side record and
   opens it as a scene; Save writes the wishlist (with an affordability
   reminder when the player can already afford it); Ask opens a scene with
   the shopkeeper's real verdict against the category's median price.
   ========================================================================== */

export function shopItemPriceLocal(S, item) {
  return eraPriceLocal(S, item); /* v413: era-aware single price (launch premium / final-year clearance) */
}

/* The wishlist price is today's shelf price, read at display time: the
   stored figure is the price when it was saved, and quoting it years
   later (or in another country's money) promised a charge the till
   would not take. One owner: the wishlist row, the card target and
   the save message all read this. */
export function wishlistPriceLocal(S, wish) {
  const item = SHOP_MEGA_CATALOG.find(i => i.id === wish?.catalogId);
  return item ? shopItemPriceLocal(S, item) : Math.max(0, Math.round(Number(wish?.priceLocal) || 0));
}

export function saveShopItemForLater(S, itemId) {
  ensureExtendedState(S);
  const item = SHOP_MEGA_CATALOG.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'Item not found.' };
  const shelf = shopShelfRefusal(S, item);
  if (shelf) return { ok: false, msg: shelf };
  if (!isConsumableItem(item) && (S.inventory || []).some(inv => inv.catalogId === item.id))
    return { ok: false, msg: `You already own the ${item.brand} ${item.name}. It is in your possessions, so there is nothing to save for.` };
  if ((S.shopWishlist || []).some(w => w.catalogId === item.id)) {
    return { ok: false, msg: `${item.brand} ${item.name} is already on your wishlist.` };
  }
  if ((S.shopWishlist || []).length >= 20) return { ok: false, msg: 'Your wishlist is full (20 items). Buy or remove one first.' };
  const priceLocal = shopItemPriceLocal(S, item);
  S.shopWishlist.push({ id: nextId(S, 'wish'), catalogId: item.id, name: `${item.brand} ${item.name}`, priceLocal, addedYear: S.year });
  recordJournal(S, `Saved ${item.brand} ${item.name} (${formatMoney(priceLocal, S.country)}) for later.`, 'lifestyle');
  /* The reminder: the wishlist section in the Shop render repeats it, and
     the save itself says so when the player can already afford it. */
  if (S.money.cash >= priceLocal) return { ok: true, msg: `Saved for later, and good news, you can already afford it (${formatMoney(priceLocal, S.country)} in cash).` };
  return { ok: true, msg: `Saved ${item.brand} ${item.name} for later. You need ${formatMoney(priceLocal - S.money.cash, S.country)} more to afford it.` };
}

export function removeShopWishlist(S, itemId) {
  ensureExtendedState(S);
  const before = (S.shopWishlist || []).length;
  S.shopWishlist = (S.shopWishlist || []).filter(w => w.catalogId !== itemId);
  if (S.shopWishlist.length === before) return { ok: false, msg: 'That item is not on your wishlist.' };
  return { ok: true, msg: 'Removed from your wishlist.' };
}

/* Weak8-B: the information panels carry their real next step. A
   compare/ask/card/trip panel used to be a one-button notice even
   though the thing it describes can be bought, saved, paid or
   planned from the same screen; the choices below run those exact
   functions, locked with the figures when they cannot run. The
   snapshot actions are what restoreInformationScene rebuilds after
   a reload, so a restored panel keeps its choices instead of
   collapsing to a dismissal. A refusal is journalled as the whole
   sentence the function returned; a success journals itself. */
function panelRefusal(st, r, category) {
  if (r && !r.ok && r.msg) recordJournal(st, /[.!?]$/.test(r.msg) ? r.msg : r.msg + '.', category);
  return r;
}
function shopPanelActions(S, item, priceLocal, dismissLabel) {
  return [
    { action: 'dismiss', label: dismissLabel },
    { action: 'buy', itemId: item.id, label: `Buy the ${item.brand} ${item.name} · ${formatMoney(priceLocal, S.country)}` },
    { action: 'save', itemId: item.id, label: `Save the ${item.brand} ${item.name} for later` },
  ];
}
function shopBuyLock(S, item, priceLocal) {
  if (!isConsumableItem(item) && (S.inventory || []).some(inv => inv.catalogId === item.id))
    return `You already own the ${item.brand} ${item.name}. It is in your possessions, so nothing would be charged.`;
  if (S.money.cash < priceLocal)
    return `The ${item.brand} ${item.name} is ${formatMoney(priceLocal, S.country)} and you hold ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)} in cash.`;
  return '';
}
function shopSaveLock(S, item) {
  /* The save verb refuses shelf rows and owned non-consumables;
     the panel lock names the same refusal at the choice instead of
     offering a save that journals a refusal. */
  const shelf = shopShelfRefusal(S, item);
  if (shelf) return shelf;
  if (!isConsumableItem(item) && (S.inventory || []).some(inv => inv.catalogId === item.id))
    return `You already own the ${item.brand} ${item.name}. It is in your possessions, so there is nothing to save for.`;
  if ((S.shopWishlist || []).some(w => w.catalogId === item.id))
    return `The ${item.brand} ${item.name} is already on your wishlist.`;
  if ((S.shopWishlist || []).length >= 20)
    return 'Your wishlist is full (20 items). Buy or remove one first.';
  return '';
}
function cardLimitLock(S, cc) {
  if (!cc) return 'That card is no longer in your wallet.';
  if (cc.limitRequestYear === S.year)
    return `${cc.name} already judged a limit request this year. Ask again next year.`;
  return '';
}
function cardPayLock(S, cc) {
  if (!cc) return 'That card is no longer in your wallet.';
  const balancePlayer = cardBalanceInPlayerMoney(S, cc);
  if (!(balancePlayer > 0)) return `${cc.name} has no balance to pay. The balance is already zero.`;
  if (S.money.cash < balancePlayer)
    return `Paying ${cc.name} in full needs ${formatMoney(balancePlayer, S.country)} and you hold ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)} in cash, so nothing would be paid.`;
  return '';
}
function tripPlanLock(S, dest) {
  if (!dest) return 'That destination is no longer on offer.';
  if (S.player.age < 18) return 'Trips are planned from age 18. Minors travel with family.';
  if ((S.tripPlans || []).some(pl => pl.destId === dest.id && pl.status === 'planned'))
    return `You already have a plan for ${eraTripName(dest.name, S.year)}. Take that trip instead of planning it twice.`;
  if (!tripOnOffer(S, dest)) return `The trip to ${eraTripName(dest.name, S.year)} is not on offer to you.`;
  return '';
}

function shopCompareLine(S, entry) {
  if (entry.kind === 'owned') {
    return `${entry.name} (yours), resale about ${aboutMoney(entry.priceLocal, S.country)}${entry.appreciates ? ' · ★ appreciating asset' : ''}`;
  }
  return `${entry.name}, ${formatMoney(entry.priceLocal, S.country)} · quality +${entry.quality} (mood + looks)`;
}

export function compareShopItems(S, itemId, otherRef) {
  ensureExtendedState(S);
  const item = SHOP_MEGA_CATALOG.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'Item not found.' };
  const shelf = shopShelfRefusal(S, item);
  if (shelf) return { ok: false, msg: shelf };
  let other = null;
  if (otherRef && String(otherRef).startsWith('inv:')) {
    const inv = (S.inventory || []).find(x => x.id === String(otherRef).slice(4));
    /* The owned side is priced at what a resell actually pays today
       (condition and dealer spread in), not the stored book figure. */
    if (inv) other = { kind: 'owned', name: inv.name, priceLocal: effectiveResaleLocal(S, inv), quality: 0, durabilityMonths: 0, appreciates: !!inv.appreciates };
  } else if (otherRef && otherRef !== item.id) {
    const o = SHOP_MEGA_CATALOG.find(i => i.id === otherRef);
    if (o && !shopShelfRefusal(S, o)) other = { kind: 'shop', name: `${o.brand} ${o.name}`, priceLocal: shopItemPriceLocal(S, o), quality: (o.hap || 0) + (o.looks || 0), durabilityMonths: o.durabilityMonths || 0 };
  }
  if (!other) {
    /* No explicit other: the next item in the same category, else the
       cheapest other item in the shop. Never compares an item with itself. */
    /* v674g on the noDate head: the year question is shopAvailableIn's, the country question is brandStockedIn's, and neither
       helper carries its own copy of the other. */
    const sameCat = SHOP_MEGA_CATALOG.filter(i => i.category === item.category && i.id !== item.id && shopAvailableIn(i, S.year) && brandStockedIn(i.brand, S.country, S.year));
    const pick2 = sameCat[0] || SHOP_MEGA_CATALOG.find(i => i.id !== item.id);
    if (!pick2) return { ok: false, msg: 'Nothing to compare it with.' };
    other = { kind: 'shop', name: `${pick2.brand} ${pick2.name}`, priceLocal: shopItemPriceLocal(S, pick2), quality: (pick2.hap || 0) + (pick2.looks || 0), durabilityMonths: pick2.durabilityMonths || 0 };
  }
  const a = { kind: 'shop', name: `${item.brand} ${item.name}`, priceLocal: shopItemPriceLocal(S, item), quality: (item.hap || 0) + (item.looks || 0), durabilityMonths: item.durabilityMonths || 0 };
  S.shopLastCompare = { a, b: other, cheaperId: a.priceLocal <= other.priceLocal ? item.id : (otherRef || null), year: S.year };
  const cheaperName = a.priceLocal <= other.priceLocal ? a.name : other.name;
  const actions = shopPanelActions(S, item, a.priceLocal, 'Done comparing');
  queueScene(S, {
    key: `shop_compare_${item.id}_${S.year}_${S.month}_${S.turn}`,
    baseId: 'shop_compare',
    maxPerLife: 99,
    category: 'lifestyle',
    infoSnapshot: { actions },
    title: `Compare: ${a.name} vs ${other.name}`,
    text: `Side by side:\n• ${shopCompareLine(S, a)}\n• ${shopCompareLine(S, other)}\n${cheaperName} is the cheaper of the two${a.quality !== other.quality ? `, and ${a.quality >= other.quality ? a.name : other.name} gives the better mood-and-looks lift (+${Math.max(a.quality, other.quality)} vs +${Math.min(a.quality, other.quality)})` : ''}.`,
    choices: [
      { label: actions[0].label, dismiss: true },
      { label: actions[1].label, available: st => !shopBuyLock(st, item, shopItemPriceLocal(st, item)), lockReason: () => shopBuyLock(S, item, a.priceLocal), effect: st => panelRefusal(st, purchaseShopCatalogItem(st, item.id, 'cash'), 'lifestyle') },
      { label: actions[2].label, available: st => !shopSaveLock(st, item), lockReason: () => shopSaveLock(S, item), effect: st => panelRefusal(st, saveShopItemForLater(st, item.id), 'lifestyle') },
    ]
  });
  return { ok: true, msg: `Compared ${a.name} with ${other.name}. ${cheaperName} is cheaper.` };
}

export function askShopkeeperAboutItem(S, itemId) {
  ensureExtendedState(S);
  const item = SHOP_MEGA_CATALOG.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'Item not found.' };
  const shelf = shopShelfRefusal(S, item);
  if (shelf) return { ok: false, msg: shelf };
  const priceLocal = shopItemPriceLocal(S, item);
  const sameCat = SHOP_MEGA_CATALOG
    .filter(i => i.category === item.category && shopAvailableIn(i, S.year) && brandStockedIn(i.brand, S.country, S.year))
    .map(i => i.priceUsd2026).sort((x, y) => x - y);
  const medianUsd = sameCat.length ? sameCat[Math.floor(sameCat.length / 2)] : item.priceUsd2026;
  const medianLocal = Math.max(5, Math.round(convertCurrency(medianUsd, 'usa', S.country, S.year)));
  const verdict=item.priceUsd2026<medianUsd?'below the catalog category median':item.priceUsd2026>medianUsd?'above the catalog category median':'at the catalog category median';
  const quality = (item.hap || 0) + (item.looks || 0);
  const actions = shopPanelActions(S, item, priceLocal, 'Thanks: I will think about it');
  queueScene(S, {
    key: `shop_ask_${item.id}_${S.year}_${S.month}_${S.turn}`,
    baseId: 'shop_ask',
    maxPerLife: 99,
    category: 'lifestyle',
    infoSnapshot: { actions },
    title: `Ask about the ${item.brand} ${item.name}`,
    text: `${formatMoney(priceLocal,S.country)} · +${item.hap||0} Mood${item.looks?` · +${item.looks} Looks`:''}\nCategory median: ${formatMoney(medianLocal,S.country)} · ${verdict}.${item.appreciates?' Collectible value can change.':''}`,
    choices: [
      { label: actions[0].label, dismiss: true },
      { label: actions[1].label, available: st => !shopBuyLock(st, item, shopItemPriceLocal(st, item)), lockReason: () => shopBuyLock(S, item, priceLocal), effect: st => panelRefusal(st, purchaseShopCatalogItem(st, item.id, 'cash'), 'lifestyle') },
      { label: actions[2].label, available: st => !shopSaveLock(st, item), lockReason: () => shopSaveLock(S, item), effect: st => panelRefusal(st, saveShopItemForLater(st, item.id), 'lifestyle') },
    ]
  });
  recordJournal(S, `Asked the shopkeeper about the ${item.brand} ${item.name}, ${verdict}.`, 'lifestyle');
  return { ok: true, msg: `The shopkeeper says it is ${verdict}.` };
}

/* ============================================================================
   3. 3D CREDIT CARDS, STOCK/ETF/SUKUK MARKETS, HAWALA & ANNUAL ZAKAT (2.5%)
   ========================================================================== */

export function openCreditCard(S, cardId) {
  ensureExtendedState(S);
  if (S.player.age < 21) return { ok: false, msg: 'Minimum age 21 for credit cards.' };
  if (!hasValidResidenceForBanking(S)) return { ok: false, msg: 'New credit cards require a valid residence status. Regularise your visa first.' };
  /* v423: a card is only openable when it is on offer in this year (same list the screen shows) */
  const cardsHere = cardsOnOffer(S, V1_CREDIT_CARDS);
  const spec = cardsHere.find(c => c.id === cardId);
  if (!spec) return { ok: false, msg: 'That card is not offered yet.' };
  if (S.creditCards.some(c => c.catalogId === spec.id)) return { ok: false, msg: 'You already hold this card.' };
  if (creditScore(S) < (spec.reqScore || 580)) {
    return { ok: false, msg: `Requires ${spec.reqScore} credit score (yours: ${creditScore(S)}).` };
  }
  /* Weak9-C: approval reads the same record every other lender reads.
     A card used to open during debt relief, with a loan in collections
     or in arrears, and with no income at all — the catalogue's
     reqIncome was written and never read, and the limit floor handed
     an unemployed applicant the card's minimum limit anyway. */
  if (S.year <= S.money.bankruptUntilYear || S.money.creditBlocked) return { ok: false, msg: `Debt relief blocks new credit until ${S.money.bankruptUntilYear}. No card opens inside it.` };
  if ((S.money.loans || []).some(l => l.inCollections)) return { ok: false, msg: 'A loan is in collections. No new card until it is cleared.' };
  if ((S.money.loans || []).some(l => l.missedMonths > 0)) return { ok: false, msg: 'A loan payment is in arrears. Catch up before a new card.' };
  const liquidLocal = Math.max(0, Number(S.money.cash) || 0) + Math.max(0, Number(S.money.savings) || 0);
  const monthlyIncomeLocal = Math.round(
    (Number(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal) || 0)
    + (S.relations?.spouseIds || []).reduce((n, id) => { const sp = S.people?.[id]; return n + convertCurrency(Number(sp?.career?.monthlyIncomeNative) || 0, sp?.residenceCountry || S.country, S.country, S.year); }, 0)
    + (Number(S.creatorChannel?.monthlyIncomeLocal) || 0)
    + (S.housing?.properties || []).reduce((n, pr) => n + (pr.rentedOut
      ? Math.round(convertCurrency(Number(pr.nativeMonthlyRent) || 0, pr.country || S.country, S.country, S.year)) : 0), 0));
  const reqIncomeLocal = spec.reqIncome ? eraLocalCost(spec.reqIncome, S.country, S.year) : 0;
  if (reqIncomeLocal > 0 && monthlyIncomeLocal * 12 < reqIncomeLocal && liquidLocal < reqIncomeLocal) {
    return { ok: false, msg: `${spec.name} needs ${formatMoney(reqIncomeLocal, S.country)} a year of income (yours: ${formatMoney(monthlyIncomeLocal * 12, S.country)}), or that much held in cash and savings.` };
  }

  const floorLocal = eraLocalCost(spec.minLimit || 5000, S.country, S.year);
  const capLocal = eraLocalCost(spec.maxLimit || 50000, S.country, S.year);
  let limitLocal = creditCardLimitLocal({ monthlyGross: S.career?.job?.monthlyGross || 0,
    age: S.player.age, score: creditScore(S), floor: floorLocal, cap: capLocal,
    liquidLocal });
  /* Weak9-C: limits aggregate. Each card used to size its limit off
     the same income in isolation, so opening every card in the
     catalogue multiplied one income into nine limits. The wallet's
     total limit is capped at six months of income or half the liquid
     money held, whichever is larger (modelled), never under this
     card's own floor for a first card. */
  const heldLimitLocal = (S.creditCards || []).reduce((n, c) => n + convertCurrency(Number(c.limit) || 0, c.country || S.country, S.country, S.year), 0);
  const walletCeilingLocal = Math.max(floorLocal, monthlyIncomeLocal * 6, Math.round(liquidLocal * 0.5));
  if (heldLimitLocal + floorLocal > walletCeilingLocal) {
    return { ok: false, msg: `Your cards already carry ${formatMoney(Math.round(heldLimitLocal), S.country)} of limit on ${formatMoney(monthlyIncomeLocal, S.country)} a month of income. The bank will not add another until income or savings rise, or a card closes.` };
  }
  limitLocal = Math.min(limitLocal, Math.max(floorLocal, walletCeilingLocal - Math.round(heldLimitLocal)));
  S.creditCards.push({
    id: nextId(S, 'cc'),
    catalogId: spec.id,
    name: spec.name,
    tier: spec.tier || 'classic',
    limit: limitLocal,
    limitFloor: floorLocal,
    limitCap: capLocal,
    openedYear: S.year, openedMonth: S.month,
    lastLimitReviewYear: S.year,
    balance: 0,
    country: S.country,
    apr: spec.apr || 0.24,
    /* Weak9-C: the card's own minimum-payment share travels with the
       record; the settlement reads it instead of a flat 5%. */
    minPaymentPct: Number(spec.minPaymentPct) > 0 ? Number(spec.minPaymentPct) : 0.05,
    cashbackRate: spec.cashbackRate ?? 0.01
  });
  recordJournal(S, `Approved for ${spec.name} (${spec.tier.toUpperCase()}) with a ${formatMoney(limitLocal, S.country)} limit, set from your pay, age and credit score. The bank reviews it each year and raises it as your income and record grow, up to ${formatMoney(capLocal, S.country)} on this card.`, 'money');
  return { ok: true, msg: `Approved for ${spec.name}!` };
}

export function payCreditCard(S, ccId, full = true) {
  const cc = S.creditCards.find(c => c.id === ccId);
  if (!cc || cc.balance <= 0) return { ok: false, msg: 'Card balance is already 0.' };
  /* Full review A: cash in the player's money pays a balance in the
     card's money, converted once each way. */
  const cardCountry = countryOfRecord(S, cc);
  /* Weak10-A: the manual minimum is the engine minimum
     (cardMinimumDue), the figure the button quoted. */
  const targetCard = full ? cc.balance : cardMinimumDue(S, cc, { country: cardCountry });
  const targetPlayer = Math.round(convertCurrency(targetCard, cardCountry, S.country, S.year));
  if (full && S.money.cash < targetPlayer) return { ok: false, msg: `Paying ${cc.name} in full needs ${formatMoney(targetPlayer, S.country)} and you hold ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)} in cash, so nothing was paid. Pay the minimum, or move money from savings first.` };
  const pay = Math.min(S.money.cash, targetPlayer);
  if (pay <= 0) return { ok: false, msg: 'Not enough cash to pay this bill.' };
  const payCard = Math.min(cc.balance, Math.round(convertCurrency(pay, S.country, cardCountry, S.year)));
  walletMove(S, -pay, `Credit card payment: ${cc.name}`, 'bank');
  applyCardPayment(cc, payCard); /* Weak29-D: dear part first, promo part last */
  if (cc.balance === 0) cardPayoffScoreGain(S);
  /* Weak10-A: cash short of the minimum is a part payment, and the
     message says so instead of calling it the minimum. */
  return { ok: true, msg: full ? `Paid ${cc.name} in full: ${formatMoney(pay, S.country)}, balance now ${formatMoney(0, S.country)}.` : pay < targetPlayer ? `Paid ${formatMoney(pay, S.country)} toward ${cc.name}, under the ${formatMoney(targetPlayer, S.country)} minimum: ${formatMoney(Math.round(convertCurrency(cc.balance, cardCountry, S.country, S.year)), S.country)} still owed.` : `Paid the minimum on ${cc.name}: ${formatMoney(pay, S.country)} toward it, ${formatMoney(Math.round(convertCurrency(cc.balance, cardCountry, S.country, S.year)), S.country)} still owed.` };
}

/* Closing a card needs a zero balance; the record goes, the score takes
   the small hit a closed account carries, and the same card can be
   applied for again later. */
export function closeCreditCard(S, ccId) {
  ensureExtendedState(S);
  const idx = S.creditCards.findIndex(c => c.id === ccId);
  if (idx < 0) return { ok: false, msg: 'Card not found in your wallet.' };
  const cc = S.creditCards[idx];
  if ((Number(cc.balance) || 0) > 0) return { ok: false, msg: `${cc.name} still owes ${formatMoney(Math.round(convertCurrency(cc.balance, countryOfRecord(S, cc), S.country, S.year)), S.country)}. Pay it in full first; a card with a balance cannot be closed.` };
  S.creditCards.splice(idx, 1);
  adjustCreditScore(S, -5);
  recordJournal(S, `Closed ${cc.name} at a zero balance. Its limit is gone and your credit score took the small dip a closed account carries.`, 'money');
  return { ok: true, msg: `Closed ${cc.name}.` };
}

/* Asking for a higher limit between yearly reviews: once a year, judged
   on the same pay, age and score the review uses, never above the cap. */
export function requestCardLimitIncrease(S, ccId) {
  ensureExtendedState(S);
  const cc = S.creditCards.find(c => c.id === ccId);
  if (!cc) return { ok: false, msg: 'Card not found in your wallet.' };
  if (cc.limitRequestYear === S.year) return { ok: false, msg: `${cc.name} already judged a limit request this year. Ask again next year.` };
  cc.limitRequestYear = S.year;
  const cardCountry = countryOfRecord(S, cc);
  const target = creditCardLimitLocal({ monthlyGross: Math.round(convertCurrency(S.career?.job?.monthlyGross || 0, S.country, cardCountry, S.year)),
    age: S.player.age, score: creditScore(S), floor: cc.limit, cap: cc.limitCap || Math.round(cc.limit * 2),
    liquidLocal: Math.round(convertCurrency(Math.max(0, Number(S.money.cash) || 0) + Math.max(0, Number(S.money.savings) || 0), S.country, cardCountry, S.year)) });
  if (!(target > cc.limit)) return { ok: false, msg: `${cc.name} kept your limit at ${formatMoney(Math.round(convertCurrency(cc.limit, cardCountry, S.country, S.year)), S.country)}: on your pay, age and credit score that is what it will carry today. The yearly review looks again.` };
  const was = cc.limit; cc.limit = target; cc.lastLimitReviewYear = S.year;
  recordJournal(S, `${cc.name} raised your credit limit from ${formatMoney(Math.round(convertCurrency(was, cardCountry, S.country, S.year)), S.country)} to ${formatMoney(Math.round(convertCurrency(target, cardCountry, S.country, S.year)), S.country)} on your request, on your income, age and payment record.`, 'money');
  return { ok: true, msg: `${cc.name} raised your limit to ${formatMoney(Math.round(convertCurrency(target, cardCountry, S.country, S.year)), S.country)}.` };
}

/* ============================================================================
   v2.12 W6 — CARD VERBS: Pay with this card, Check limit / benefit,
   Use the perk. Pay routes through the bank ledger (purchase() names the
   card on the ledger line); the perk is a once-a-year discount on a real
   purchase, with the saving shown; the limit check opens a scene with the
   card's real limit, rate and perks from its own record.
   ========================================================================== */

export const CARD_PERK_DISCOUNT_PCT = { classic: 5, gold: 8, platinum: 10, infinite: 12, islamic: 5 };

export function cardLimitBenefit(S, ccId) {
  ensureExtendedState(S);
  const cc = S.creditCards.find(c => c.id === ccId);
  if (!cc) return { ok: false, msg: 'Card not found in your wallet.' };
  const spec = cardSpecById(S, cc.catalogId, V1_CREDIT_CARDS);
  const perks = (spec && spec.perks && spec.perks.length ? spec.perks : [`${((cc.cashbackRate || 0.01) * 100).toFixed(1)}% cashback on purchases`]).join(' · ');
  const available = cardAvailableInPlayerMoney(S, cc);
  const limitPlayer = cardLimitInPlayerMoney(S, cc);
  const balancePlayer = cardBalanceInPlayerMoney(S, cc);
  const actions = [
    { action: 'dismiss', label: 'Done' },
    { action: 'cardLimit', ccId: cc.id, label: `Ask ${cc.name} for a higher limit` },
    { action: 'cardPay', ccId: cc.id, label: balancePlayer > 0 ? `Pay the ${cc.name} balance in full · ${formatMoney(balancePlayer, S.country)}` : `Pay the ${cc.name} balance in full` },
  ];
  queueScene(S, {
    key: `card_limit_${cc.id}_${S.year}_${S.month}_${S.turn}`,
    baseId: 'card_limit',
    maxPerLife: 99,
    category: 'money',
    infoSnapshot: { actions },
    title: `${cc.name}, limit & benefits`,
    text: `${cc.name} (${(cc.tier || 'classic').toUpperCase()}): limit ${formatMoney(limitPlayer, S.country)}, balance ${formatMoney(balancePlayer, S.country)}, so ${formatMoney(available, S.country)} is still available to spend. APR ${Math.round((cc.apr || 0.24) * 100)}% a year, cashback ${((cc.cashbackRate || 0.01) * 100).toFixed(1)}%. Perks: ${perks}.${cc.perkUsedYear === S.year ? ' You already used this year’s perk discount.' : ' This year’s perk discount is still unused. Use it on a wishlist item from this screen.'}`,
    choices: [
      { label: actions[0].label, dismiss: true },
      { label: actions[1].label, available: st => !cardLimitLock(st, st.creditCards.find(c => c.id === cc.id)), lockReason: () => cardLimitLock(S, cc), effect: st => panelRefusal(st, requestCardLimitIncrease(st, cc.id), 'money') },
      { label: actions[2].label, available: st => !cardPayLock(st, st.creditCards.find(c => c.id === cc.id)), lockReason: () => cardPayLock(S, cc), effect: st => { const r = payCreditCard(st, cc.id, true); if (r?.msg) recordJournal(st, /[.!?]$/.test(r.msg) ? r.msg : r.msg + '.', 'money'); return r; } },
    ]
  });
  return { ok: true, msg: `${cc.name}: ${formatMoney(available, S.country)} available of a ${formatMoney(limitPlayer, S.country)} limit.` };
}

export function payWithCard(S, ccId, itemId) {
  ensureExtendedState(S);
  const cc = S.creditCards.find(c => c.id === ccId);
  if (!cc) return { ok: false, msg: 'Card not found in your wallet.' };
  const item = SHOP_MEGA_CATALOG.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'Item not found, save it for later in the Shop first.' };
  const r = purchaseShopCatalogItem(S, itemId, 'card', { cardId: ccId });
  if (!r.ok) return r;
  return { ok: true, msg: `Paid for ${item.brand} ${item.name} with ${cc.name}. See the money line naming the card.` };
}

export function useCardPerk(S, ccId, itemId) {
  ensureExtendedState(S);
  const cc = S.creditCards.find(c => c.id === ccId);
  if (!cc) return { ok: false, msg: 'Card not found in your wallet.' };
  const item = SHOP_MEGA_CATALOG.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'Item not found, save it for later in the Shop first.' };
  return purchaseShopCatalogItem(S, itemId, 'card', { cardId: ccId, perk: true });
}

export const BOND_TERM_MONTHS={tbill_egy:12,bond_ust10:120,sukuk_sovereign:60};
export function settleBondMaturities(S){
 const now=S.year*12+S.month;let paid=0;
 for(const pos of [...(S.investments||[])]){
  const term=BOND_TERM_MONTHS[pos.assetId];if(!term)continue;
  if(!Array.isArray(pos.lots)||!pos.lots.length){pos.lots=[{principal:pos.costBasisLocal||pos.valueLocal,valueLocal:pos.valueLocal,boughtAbs:now,maturityAbs:now+term,couponPct:0,legacy:true}];continue;}
  for(const lot of [...pos.lots]){
   if(lot.maturityAbs==null||now<lot.maturityAbs)continue;
   const grossProceeds=Math.max(0,Math.round(lot.valueLocal??lot.principal));
   /* Weak15-A: a gain over the lot's principal is investment income
      like any other and is withheld at the country's modelled rate;
      the principal itself comes back whole. */
   const bondGain=grossProceeds-(lot.principal||grossProceeds);
   const gainTax=settleCapitalGain(S,{country:S.country,gainLocal:bondGain,rate:investmentTaxRateFor(S.country,S.year,pos.assetId)}).taxLocal; /* Weak29-A: allowance and losses carried forward apply, as on a sale */
   const proceeds=grossProceeds-gainTax;
   pos.lots.splice(pos.lots.indexOf(lot),1);
   pos.valueLocal=Math.max(0,Math.round(pos.valueLocal-grossProceeds));
   pos.costBasisLocal=Math.max(0,Math.round((pos.costBasisLocal||0)-(lot.principal||grossProceeds)));
   walletMove(S,proceeds,`Maturity proceeds: ${marketPositionName(S,pos)} (principal returned${gainTax>0?`, ${formatMoney(gainTax,S.country)} tax withheld on the gain`:''})`,'investment');
   recordJournal(S,`${marketPositionName(S,pos)} matured: ${formatMoney(proceeds,S.country)} returned${gainTax>0?` after ${formatMoney(gainTax,S.country)} tax on the gain over principal`:''}. Coupons on that lot stop.`,'money');
   paid+=proceeds;
  }
  if(!pos.lots.length&&pos.valueLocal<=0)S.investments.splice(S.investments.indexOf(pos),1);
 }
 return paid;
}
/* Weak25-D: one quote owner for a market trade, so the button, the
   charge and the journal agree. Crypto pays a modelled exchange
   fee and spread each way (the majors about 1%): you are charged
   the full amount, the position is credited what is left, and the
   cost basis is the full amount, so the fee is a real loss to earn
   back. Other assets keep their old no-fee shape. */
export function marketBuyQuote(S, assetId, amountLocal) {
  const asset0 = GLOBAL_MARKET_ASSETS.find(a => a.id === assetId);
  const amount = Math.floor(Number(amountLocal) || 0);
  if (!asset0) return { ok: false, msg: 'Market instrument not found.', amount, fee: 0, credited: 0 };
  const fee = Math.round(amount * cryptoTradeFeeRate(assetId));
  return { ok: amount > 0, asset: asset0, amount, fee, credited: amount - fee,
    feeRate: cryptoTradeFeeRate(assetId) };
}
export function marketSellQuote(S, assetId) {
  const pos = (S.investments || []).find(i => i.assetId === assetId);
  if (!pos) return { ok: false, msg: 'Holding not found.' };
  const gross = Math.max(0, Math.round(pos.valueLocal));
  const fee = Math.round(gross * cryptoTradeFeeRate(assetId));
  /* Weak29-A: the gain is taxed after the modelled yearly allowance
     and any losses carried forward; a loss on this sale is carried
     forward at completion (liquidateMarketAsset), except Indian
     crypto, whose losses shelter nothing (the Weak25-D rule). */
  const gainLocal = gross - fee - Math.max(0, Math.round(pos.costBasisLocal || 0));
  const noLossRelief = S.country === 'ind' && String(assetId || '').startsWith('cry_') && S.year >= 2022;
  const cgt = capitalGainsQuote(S, { country: S.country, gainLocal,
    rate: investmentTaxRateFor(S.country, S.year, assetId), noLossRelief });
  const gainTax = cgt.taxLocal;
  return { ok: true, pos, gross, fee, feeRate: cryptoTradeFeeRate(assetId),
    gainLocal, gainTax, gainWords: cgt.words, noLossRelief, proceeds: gross - fee - gainTax };
}
/* Moving coins between an exchange and your own wallet (modelled
   network/withdrawal fee 0.5% of the holding, paid in cash). The
   custody choice is the risk choice: exchange failure vs a lost
   seed phrase, priced in cryptoCustodyRisk. */
export function cryptoCustodyQuote(S, assetId) {
  const pos = (S.investments || []).find(i => i.assetId === assetId);
  if (!pos || !isCryptoAsset(pos)) return { ok: false, msg: 'No crypto holding to move.' };
  const from = pos.custody === 'self' ? 'self' : 'exchange';
  const to = from === 'self' ? 'exchange' : 'self';
  const fee = Math.max(1, Math.round(Math.max(0, pos.valueLocal) * 0.005));
  const q = { ok: false, pos, from, to, fee, lock: '' };
  if ((S.player?.age ?? 0) < 18) q.lock = 'Moving crypto opens at 18.';
  else if (num0(S.money?.cash) < fee)
    q.lock = `Moving it costs ${formatMoney(fee, S.country)} (modelled network fee). Your cash does not cover it.`;
  q.ok = !q.lock;
  return q;
}
const num0 = v => Math.max(0, Number(v) || 0);
export function moveCryptoCustody(S, assetId) {
  ensureExtendedState(S);
  const q = cryptoCustodyQuote(S, assetId);
  if (!q.ok) return { ok: false, msg: q.lock || q.msg };
  walletMove(S, -q.fee, `Moved ${marketPositionName(S, q.pos)} to ${q.to === 'self' ? 'your own wallet' : 'an exchange'} (modelled network fee)`, 'investment');
  q.pos.custody = q.to;
  const risk = cryptoCustodyRisk(q.to);
  recordJournal(S, q.to === 'self'
    ? `Moved ${marketPositionName(S, q.pos)} off the exchange into your own wallet for ${formatMoney(q.fee, S.country)} (modelled fee). No exchange can now fail with your coins on it; the risk is yours instead — a lost seed phrase is gone for good (modelled about 0.4% a year, 40% unrecoverable).`
    : `Moved ${marketPositionName(S, q.pos)} back onto an exchange for ${formatMoney(q.fee, S.country)} (modelled fee), ready to sell. While it sits there the exchange itself is a risk (modelled about 1.5% a year of failure or hack, 70% gone).`, 'money');
  return { ok: true, msg: `${marketPositionName(S, q.pos)} now sits in ${risk.label}.` };
}

export function investInMarketAsset(S, assetId, amountLocal) {
  ensureExtendedState(S);
  /* Weak15-A: the Markets card disables buying under 18; the charge
     itself now says the same, so a stale button cannot invest a
     child's cash (the December return tick already skips under-18s,
     which made a child's position a frozen, sellable-at-par loan). */
  if ((S.player?.age ?? 0) < 18) return { ok: false, msg: 'Investing opens at 18. Nothing was bought and nothing was charged.' };
  const asset0 = GLOBAL_MARKET_ASSETS.find(a => a.id === assetId);
  const asset = asset0 ? { ...asset0, name: marketAssetName(asset0, S.year) } : asset0;
  if (!asset) return { ok: false, msg: 'Market instrument not found.' };
  if (S.year < asset.availableFrom) return { ok: false, msg: `${asset.name} launched in ${asset.availableFrom}.` };
  /* Weak25-D: a banned/restricted country refuses with the reason,
     even from a stale button; selling to get out stays open. */
  if (isCryptoAsset(asset0) && cryptoBanNote(S.country, S.year))
    return { ok: false, msg: cryptoBanNote(S.country, S.year) };
  if (!marketAssetOnOffer(asset0, S)) return { ok: false, msg: `${asset.name} is not offered where you live.` };

  const amt = Math.floor(Number(amountLocal) || 0);
  if (amt <= 0 || S.money.cash < amt) return { ok: false, msg: 'Not enough cash.' };
  const quote = marketBuyQuote(S, assetId, amt);
  const credited = quote.credited;

  { const paid = purchase(S, amt, `Invested in ${asset.name}${quote.fee > 0 ? ` (${formatMoney(quote.fee, S.country)} exchange fee and spread, modelled)` : ''}`, 'cash', { category: 'investment' }); if (!paid.ok) return paid; }
  const termMonths=BOND_TERM_MONTHS[asset.id]||null;
  /* Weak15-A: every purchase is a dated lot, not only a bond's. The
     December return is earned over the months a lot was actually
     held; before, buying in November collected a full year's gain
     and payout at the December tick, one month later (measured:
     1,000,000 EGP of T-Bills bought in November paid a 260,000
     coupon in December). */
  const lot={principal:amt,valueLocal:credited,boughtAbs:S.year*12+S.month,
    ...(termMonths?{maturityAbs:S.year*12+S.month+termMonths,couponPct:asset.dividendPct||0}:{})};
  const existing = S.investments.find(i => i.assetId === asset.id);
  if (existing) {
    /* A position from an older save has no lots: its held value is
       one old lot, held long enough to earn a full year, so the new
       purchase beside it does not borrow its holding period. */
    if(!Array.isArray(existing.lots)||!existing.lots.length)
      existing.lots=[{principal:existing.costBasisLocal||existing.valueLocal,valueLocal:existing.valueLocal,boughtAbs:S.year*12+S.month-12,legacy:true,
        ...(termMonths?{maturityAbs:S.year*12+S.month+termMonths,couponPct:asset.dividendPct||0}:{})}];
    existing.valueLocal += credited;
    existing.costBasisLocal += amt;
    if (isCryptoAsset(asset0) && !existing.custody) existing.custody = 'exchange';
    existing.lots.push(lot);
  } else {
    S.investments.push({
      assetId: asset.id,
      name: asset.name,
      kind: asset.kind,
      shariaCompliant: asset.shariaCompliant,
      valueLocal: credited,
      costBasisLocal: amt,
      ...(isCryptoAsset(asset0) ? { custody: 'exchange' } : {}),
      lots:[lot]
    });
  }
  /* Weak25-D: this read `lot ?` — always true — so every non-bond
     purchase announced it "matures in null months". */
  const maturityNote=termMonths?` It matures in ${termMonths} months; principal is returned then, coupons stop after maturity.`:'';
  const feeNote=quote.fee>0?` The exchange fee and spread took ${formatMoney(quote.fee, S.country)} (modelled ${quote.feeRate*100}%), so ${formatMoney(credited, S.country)} of coins landed, held on the exchange.`:'';
  recordJournal(S, `Invested ${formatMoney(amt, S.country)} into ${asset.name}.${feeNote}${maturityNote}`, 'money');
  return { ok: true, msg: `Invested ${formatMoney(amt, S.country)} in ${asset.name}!${feeNote}${maturityNote}` };
}

export function liquidateMarketAsset(S, assetId) {
  ensureExtendedState(S);
  const idx = S.investments.findIndex(i => i.assetId === assetId);
  if (idx < 0) return { ok: false, msg: 'Holding not found.' };
  const quote = marketSellQuote(S, assetId);
  const [pos] = S.investments.splice(idx, 1);
  /* Weak15-A: the gain over cost basis is withheld at the country's
     modelled investment rate; a loss is not refunded (no loss relief
     is modelled, and the journal says what was actually received).
     Weak25-D: a crypto sale pays the modelled exchange fee first,
     and the tax is struck on what is left over the basis. */
  const { fee, gainTax, proceeds } = quote;
  settleCapitalGain(S, { country: S.country, gainLocal: quote.gainLocal,
    rate: investmentTaxRateFor(S.country, S.year, assetId), noLossRelief: quote.noLossRelief });
  const deductions = [fee > 0 ? `${formatMoney(fee, S.country)} exchange fee and spread (modelled)` : '',
    gainTax > 0 ? `${formatMoney(gainTax, S.country)} capital gains tax (modelled)` : ''].filter(Boolean).join(' and ');
  walletMove(S, proceeds, `Sold position in ${marketPositionName(S, pos)}${deductions ? ` (after ${deductions})` : ''}`, 'investment');
  recordJournal(S, `Closed ${marketPositionName(S, pos)} position for ${formatMoney(proceeds, S.country)}${deductions ? ` after ${deductions}` : ''} (cost basis ${formatMoney(pos.costBasisLocal, S.country)}).`, 'money');
  return { ok: true, msg: `Sold ${marketPositionName(S, pos)} for ${formatMoney(proceeds, S.country)}${deductions ? ` after ${deductions}` : ''}!` };
}

/* v2.42 — international remittance makes sense only when a living parent
   actually lives in another country; the Standing Parent Support row
   already covers same-country help. Channel availability follows the
   corridor: InstaPay is Egyptian rails, and the parallel-market hawala
   bonus models Egypt's official/parallel FX gap, so both are Egypt-bound
   only. SWIFT and a licensed exchange house work anywhere. */
export function remittanceRecipients(S) {
  const ids = [S?.relations?.motherId, S?.relations?.fatherId,
    ...(S?.relations?.spouseIds || []), ...(S?.relations?.siblingIds || []),
    ...(S?.relations?.childIds || [])];
  return [...new Set(ids)].map(id => S?.people?.[id])
    .filter(p => p?.alive && (p.age == null || p.age >= 18))
    .map(p => ({ parent: p, country: p.residenceCountry || p.nationality || S.homeCountry || S.country }));
}
export function remittanceRecipient(S, recipientId = null) {
  /* The transfer desk needs a named person, not only a parent abroad:
     a parent, spouse, sibling or adult child, abroad first, then at
     home. With nobody alive to receive it there is no transfer to sell,
     and the card says so instead of vanishing from the subtab. */
  const ids = [S?.relations?.motherId, S?.relations?.fatherId,
    ...(S?.relations?.spouseIds || []), ...(S?.relations?.siblingIds || []),
    ...(S?.relations?.childIds || [])];
  const people = [...new Set(ids)].map(id => S?.people?.[id])
    .filter(p => p?.alive && (p.age == null || p.age >= 18));
  const chosen = recipientId ? people.find(p => p.id === recipientId) : null;
  if (recipientId && !chosen) return null;
  /* Six-lives: an unset residence read as the player's new country, so
     parents who stayed home were quoted as living abroad with him.
     Fall back to their nationality, then the home country. */
  const countryOf = p => p.residenceCountry || p.nationality || S.homeCountry || S.country;
  const parent = chosen || people.find(p => countryOf(p) !== S.country) || people[0] || null;
  if (!parent) return null;
  return { parent, country: countryOf(parent) };
}
export function remittanceChannelsFor(S, recipientId = null) {
  const rec = remittanceRecipient(S, recipientId);
  if (!rec) return { show: false, recipient: rec, channels: [] };
  const channels = REMITTANCE_CHANNELS.filter(ch => {
    if (ch.availableFrom && S.year < ch.availableFrom) return false; /* Phase 6: do not list a channel before it exists */
    if (ch.id === 'instapay_official') return rec.country === 'egy' && S.country !== 'egy';
    /* Hawala is offered only on an Egypt/Gulf corridor or to a Muslim
       sender; elsewhere the licensed channels are the desk. */
    if (ch.id === 'informal_hawala') return ['egy', 'sau', 'uae'].includes(rec.country) || ['egy', 'sau', 'uae'].includes(S.country)
      || ['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase());
    return true;
  }).map(ch => {
    if (ch.id === 'exchange_house') return { ...ch, label: 'Licensed Exchange House / Western Union' };
    /* The parallel-market bonus is Egypt's official/parallel FX gap; a
       hawala transfer anywhere else, or at home, earns no bonus. */
    if (ch.id === 'informal_hawala' && rec.country !== 'egy')
      return { ...ch, label: 'Informal Hawala Broker (scam and legal risk)', fxBonusPct: 0 };
    return ch;
  });
  return { show: true, recipient: rec, channels };
}

export function remittanceQuote(S,channelId,amountLocal,recipientId=null){
  const ch=REMITTANCE_CHANNELS.find(c=>c.id===channelId),amount=Number(amountLocal);
  if(!ch||S.year<ch.availableFrom||!Number.isSafeInteger(amount)||amount<=0||S.money.cash<amount)return{ok:false,msg:'You cannot move that money, or there is not enough cash.'};
  const rec=remittanceRecipient(S,recipientId),recipient=rec?.parent;
  if(!recipient)return{ok:false,msg:'No living family member to receive the transfer.'};
  const recipientCountry=rec.country;
  /* v2.42 — corridor check: Egypt-only channels (InstaPay, parallel-market
     hawala) refuse non-Egypt-bound transfers, same rule as the panel. */
  if(!remittanceChannelsFor(S,recipientId).channels.some(c=>c.id===ch.id))return{ok:false,msg:'That channel does not serve this corridor.'};
  const fee=amount*ch.feePct;
  const fxBonus=ch.id==='informal_hawala'&&recipientCountry!=='egy'?0:ch.fxBonusPct;
  const received=Math.round(convertCurrency((amount-fee)*(1+fxBonus),S.country,recipientCountry,S.year));
  return{ok:true,amount,fee,received,recipientId:recipient.id,recipientName:recipient.firstName,recipientCountry,channelId:ch.id};
}
export function sendInternationalRemittance(S,channelId,amountLocal,recipientId=null){
  const q=remittanceQuote(S,channelId,amountLocal,recipientId);if(!q.ok)return q;
  const ch0=REMITTANCE_CHANNELS.find(c=>c.id===channelId),recipient=S.people[q.recipientId];
  const ch=ch0.id==='informal_hawala'&&q.recipientCountry!=='egy'?{...ch0,label:'Informal Hawala Broker'}:ch0;
  walletMove(S,-q.amount,'Money sent by '+ch.label,'family');
  S.money.remittanceHistory??=[];
  const receipt={...q,year:S.year,month:S.month,status:'delivered'};
  if(ch.scamRisk>0&&chance(S,ch.scamRisk)){
    receipt.status='lost';receipt.received=0;S.money.remittanceHistory.push(receipt);
    recordCivilLoss(S,'broker_fraud',q.amount,'remittance',{traceable:true,defendantName:ch.label});
    recordJournal(S,'The informal broker lost this transfer. No recipient balance was credited.','money');
    return{ok:false,msg:'Broker disappeared with the transfer.'};
  }
  recipient.career??={};recipient.career.savingsLocal=(Number(recipient.career.savingsLocal)||0)+q.received;
  S.money.remittedHomeEgpTotal=(Number(S.money.remittedHomeEgpTotal)||0)+Math.round(convertCurrency(q.amount,S.country,'egy',S.year));
  S.money.remittanceHistory.push(receipt);
  rememberDeed(S,recipient,'helped_money','Received a family transfer.',{affection:10,respect:10,resentment:-12});
  recordJournal(S,`Sent ${formatMoney(q.received,q.recipientCountry)} to ${q.recipientName} via ${ch.label}.`,'family');
  return{ok:true,msg:'Transfer delivered.',receipt};
}

/* 2.5% annual zakat above the 85g gold nisab, on a stated basis: cash,
   savings, certificates, gold and investments, less debts owed (loans,
   card balances, buy-now-pay-later and rent arrears). The home you live
   in, your car and business stock are not counted. This is the game's
   estimate, not a personal ruling; it does not track how long each
   amount has been held (hawl). One payment per calendar year, in any
   month you choose; the next falls due the following calendar year. */
export function computeZakatDueLocal(S) {
  const nisabLocal = Math.round(goldPricePerGram(S.country, S.year, 24) * 85);
  const basis = {
    cash: Math.round(Math.max(0, Number(S.money.cash) || 0)),
    savings: Math.round(Math.max(0, Number(S.money.savings) || 0)),
    islamicSavings: Math.round(Math.max(0, Number(S.money.islamic?.savingsBalance) || 0)), /* Weak31-A */
    certificates: Math.round((S.money.certificates || []).reduce((n, cd) => n + Math.max(0, Number(cd.principal) || 0), 0)),
    gold: Math.round(Math.max(0, Number(S.money.goldGrams21k) || 0) * goldPricePerGram(S.country, S.year, 21)),
    investments: Math.round((S.investments || []).reduce((sum, i) => sum + Math.max(0, Number(i.valueLocal) || 0), 0)),
  };
  const debts = Math.round(
    (S.money.loans || []).reduce((n, l) => n + Math.max(0, convertCurrency(Number(l.balance) || 0, l.country || S.country, S.country, S.year)), 0)
    + (S.money.creditCards || []).reduce((n, c) => n + Math.max(0, convertCurrency(Number(c.balance) || 0, c.country || S.country, S.country, S.year)), 0)
    + (S.money.instalments || []).reduce((n, i) => n + Math.max(0, convertCurrency(Number(i.remaining) || 0, i.country || S.country, S.country, S.year)), 0)
    + Math.max(0, Number(S.housing?.rentArrears) || 0));
  const zakatable = Math.max(0, basis.cash + basis.savings + basis.islamicSavings + basis.certificates + basis.gold + basis.investments - debts);
  const paidThisYear = S.credentials?.zakatLastYearPaid === S.year;
  /* Weak5-B: part of this year's estimate may already be paid. The
     remainder is what is still due; the part paid is never charged
     twice, and paying part does not mark the year fulfilled. */
  const partialPaid = S.credentials?.zakatPartial?.year === S.year ? Math.max(0, Math.round(Number(S.credentials.zakatPartial.amount) || 0)) : 0;
  const fullDue = zakatable >= nisabLocal ? Math.round(zakatable * 0.025) : 0;
  return { eligible: zakatable >= nisabLocal, nisabLocal, due: Math.max(0, fullDue - partialPaid), fullDue, partialPaid,
    basis, debts, zakatable, paidThisYear, nextDueYear: paidThisYear ? S.year + 1 : S.year };
}
export function zakatBasisLine(S, z = computeZakatDueLocal(S)) {
  const m = n => formatMoney(n, S.country);
  const partialLine = z.partialPaid > 0 ? ` ${m(z.partialPaid)} was already paid toward this year, so ${m(z.due)} remains due.` : '';
  return `Basis: cash ${m(z.basis.cash)}, savings ${m(z.basis.savings)}${z.basis.islamicSavings > 0 ? `, profit-share savings ${m(z.basis.islamicSavings)}` : ''}, certificates ${m(z.basis.certificates)}, gold ${m(z.basis.gold)}, investments ${m(z.basis.investments)}, less debts owed ${m(z.debts)} = ${m(z.zakatable)} zakatable; nisab ${m(z.nisabLocal)} (85g of 24K gold); 2.5% is ${m(z.fullDue ?? z.due)}. Paid once a calendar year, in any month you choose${z.paidThisYear ? `; paid for ${S.year}, next due in ${z.nextDueYear}` : ''}. The game does not track how long each amount has been held, so this is an estimate, not a personal ruling.${partialLine}`;
}

/* Weak14-D: the card and the event already show zakat only to an adult
   Muslim; the charge itself now says the same, so a stale button or an
   old scene cannot take it from anyone else. */
export function zakatPayBlock(S) {
  if (!['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase()))
    return 'Zakat is shown only where it is your own obligation. Nothing was charged.';
  if ((S.player?.age ?? 0) < 18) return 'Zakat is paid from your own wealth as an adult. Nothing was charged.';
  return '';
}
/* Mood follows the share of the year's estimate actually paid, so
   splitting one payment into many small ones cannot farm it: the
   parts together give about the same +8 / -10 as paying in full. */
function zakatMood(S, amount, fullDue) {
  const share = fullDue > 0 ? Math.min(1, Math.max(0, amount / fullDue)) : 0;
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + Math.round(8 * share));
  S.player.vitals.stress = clamp(S.player.vitals.stress - Math.round(10 * share));
}
export function payAnnualZakat(S) {
  ensureExtendedState(S);
  const block = zakatPayBlock(S); if (block) return { ok: false, msg: block };
  if (S.credentials.zakatLastYearPaid === S.year) return { ok: false, msg: `Already fulfilled annual Zakat for ${S.year}.` };
  const z = computeZakatDueLocal(S);
  if (!z.eligible || z.due <= 0) return { ok: false, msg: `Zakatable liquid wealth is below the 85g Gold Nisab (${formatMoney(z.nisabLocal, S.country)}).` };
  if (S.money.cash < z.due) return { ok: false, msg: `Need ${formatMoney(z.due, S.country)} liquid cash (withdraw savings if needed).` };

  walletMove(S, -z.due, `Paid 2.5% Annual Zakat Al-Mal (${S.year})`, 'family');
  delete S.credentials.zakatPartial;
  S.credentials.zakatLastYearPaid = S.year;
  S.credentials.zakatLastPaidAt = { year: S.year, month: S.month };
  zakatMood(S, z.due, z.fullDue);
  /* one clause, and only when an inheritance landed this year: the base is the
     wealth held now, which includes it, and saying so is what makes the figure read right. */
  const inheritedThisYear = (S.money.parentEstateReceipts || []).some(r => r && r.year === S.year && Number(r.amount) > 0);
  recordJournal(S, `Calculated and distributed ${formatMoney(z.due + (z.partialPaid || 0), S.country)} in 2.5% Zakat Al-Mal to families in need. ${zakatBasisLine(S, z)}`
    + (inheritedThisYear ? ' It was charged on the wealth you hold now, including what you inherited this year.' : ''), 'milestone');
  return { ok: true, msg: `Fulfilled Zakat (${formatMoney(z.due, S.country)})!` };
}

/* Weak5-B: pay half the estimate now and leave the rest due this
   year. The year is not marked fulfilled until the remainder is
   paid through payAnnualZakat, which charges only what remains. */
export function payPartialZakat(S) {
  ensureExtendedState(S);
  const block = zakatPayBlock(S); if (block) return { ok: false, msg: block };
  if (S.credentials.zakatLastYearPaid === S.year) return { ok: false, msg: `Already fulfilled annual Zakat for ${S.year}.` };
  const z = computeZakatDueLocal(S);
  if (!z.eligible || z.due <= 1) return { ok: false, msg: `Zakatable liquid wealth is below the 85g Gold Nisab (${formatMoney(z.nisabLocal, S.country)}).` };
  const amount = Math.round(z.due / 2);
  if (S.money.cash < amount) return { ok: false, msg: `Need ${formatMoney(amount, S.country)} liquid cash to pay half (withdraw savings if needed).` };
  walletMove(S, -amount, `Paid part of 2.5% Annual Zakat Al-Mal (${S.year})`, 'family');
  S.credentials.zakatPartial = { year: S.year, amount: (z.partialPaid || 0) + amount };
  zakatMood(S, amount, z.fullDue);
  const rest = computeZakatDueLocal(S).due;
  recordJournal(S, `Paid ${formatMoney(amount, S.country)} toward this year's Zakat Al-Mal. The year is not fulfilled yet: ${formatMoney(rest, S.country)} remains due in Finance.`, 'milestone');
  return { ok: true, msg: `Paid ${formatMoney(amount, S.country)} toward Zakat; ${formatMoney(rest, S.country)} remains due.`, amount, rest };
}

/* ============================================================================
   4. INTERNATIONAL LICENSING BOARDS, CHANCENKARTE (6-PT), PART-TIME & CASH JOBS
   ========================================================================== */

export function sitExamOrLicensingBoard(S, kind, examId) {
  ensureExtendedState(S);
  if(!['language','board'].includes(kind))return {ok:false,msg:'Exam type unavailable.'};
  if(S.player.age<17)return {ok:false,msg:'Exams open at age 17.'};
  const examPeriod=S.year*12+S.month;
  const examKey=`${kind}_${examId}`;
  if(S.credentials.examAttempts?.[examKey]===examPeriod)return {ok:false,msg:'Already sat this exam this month.'};
  if (kind === 'language') {
    const ex = languageExamById(examId);
    if (!ex) return { ok: false, msg: 'Exam not found.' };
    /* Batch19: name, language level and fee are the save's era, from
       professionalLicences.js. Screen locks the same way. */
    const lock = languageExamLock(S, ex);
    if (lock) return { ok: false, msg: lock };
    const label = languageExamLabel(ex, S.year);
    const lang = languageExamLang(ex, S.year);
    const fee = languageExamFeeLocal(ex, S);
    if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} exam fee.` };
    S.credentials.examAttempts={...S.credentials.examAttempts,[examKey]:examPeriod};
    walletMove(S, -fee, `Sat ${label}`, 'career');

    /* Weak16-B: the exam certifies what was learned. Was a flat 72%
       pass for anyone — no study, no language, still certified.
       Odds now follow language progress (practice, school, a held
       level) with smarts a small nudge; the card prints the level. */
    const code = EXAM_LANGUAGE_CODE[ex.id] || 'english';
    const pts = Math.max(languageProgressOf(S, code), seededLanguagePoints(S, code));
    const passed = chance(S, languageExamPassChance(S, code));
    if (!passed) {
      recordJournal(S, `Fell short on ${label}. Your ${LANGUAGE_NAMES[code]} is at ${languageLevelWord(pts)} level (${pts}/100); practise it and retake.`, 'career');
      return { ok: false, msg: `Missed target score on ${label}. Your ${LANGUAGE_NAMES[code]} is ${languageLevelWord(pts)} (${pts}/100) — practise the language, then retake.` };
    }
    S.credentials.languageCerts = S.credentials.languageCerts.filter(c => c.id !== ex.id);
    S.credentials.languageCerts.push({ id: ex.id, label, lang, expiresYear: S.year + ex.validityYears });
    S.education.languages = normalizeLanguages([...S.education.languages, lang]); /* one entry per language */
    recordJournal(S, `Passed ${label}. Your ${lang} is now on record.`, 'milestone');
    return { ok: true, msg: `You passed. Your ${lang} is now on record.` };
  }

  /* Professional licence: era, country and requirements from
     professionalLicences.js, the same lock the Education tab shows. */
  const lic = licenceById(examId);
  if (!lic) return { ok: false, msg: 'Licence not found.' };
  const label = licenceLabel(lic, S);
  if (S.credentials.licenses.includes(lic.id)) return { ok: false, msg: `You already hold ${label}.` };
  const lock = licenceLock(S, lic);
  if (lock) return { ok: false, msg: lock };

  /* Batch20: a foreign degree is recognised in steps, not in one
     click. Papers check first (fee, months), then the exam below,
     then supervised practice in that country. The licence itself is
     granted only at the end (tickRecognitionMonthly), so the player
     cannot practise on the foreign degree alone in between. */
  const recog = recognitionState(S, lic);
  if (recog.needed && recog.stage === 'none') {
    const papersFee = recognitionPapersFeeLocal(S, lic);
    if (S.money.cash < papersFee) return { ok: false, msg: `Need ${formatMoney(papersFee, S.country)} for the papers check for ${label}.` };
    walletMove(S, -papersFee, `Papers check for ${label}`, 'career');
    if (!S.credentials.recognition) S.credentials.recognition = {};
    S.credentials.recognition[lic.id] = {
      licenceId: lic.id, country: recog.route.country, degree: recog.route.degree,
      degreeCountry: recog.route.degreeCountry, stage: 'papers',
      startedYear: S.year, startedMonth: S.month,
      papersReadyAt: S.year * 12 + S.month + recog.route.papersMonths,
      supervisedMonthsDone: 0, supervisedMonthsNeeded: recog.route.supervisedMonths,
      papersFeeLocal: papersFee,
    };
    recordJournal(S, `Sent your papers for ${label}. The check takes ${recog.route.papersMonths} months. The exam comes after that.`, 'career');
    return { ok: true, stage: 'papers', feePaid: papersFee,
      msg: `Papers sent for ${label}. Check takes ${recog.route.papersMonths} months, then the exam${recog.route.supervisedMonths ? `, then ${recog.route.supervisedMonths} months supervised practice` : ''}.` };
  }
  if (recog.needed && recog.lock) return { ok: false, msg: recog.lock };

  /* UAE: a UK or US licence replaces the local exam only from 2014. */
  const tier1Exempt = lic.id === 'lic_uae_dha' && uaeTier1Exempt(S);
  const fee = licenceFeeLocal(lic, S);
  if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for the ${label} fee.` };

  S.credentials.examAttempts={...S.credentials.examAttempts,[examKey]:examPeriod};
  walletMove(S, -fee, `${label} fee`, 'career');
  const passProb = tier1Exempt ? 1.0 : Math.min(0.95, lic.passBase + (S.player.vitals.smarts - lic.minSmarts) * 0.01);
  if (!chance(S, passProb)) {
    S.player.vitals.stress = clamp(S.player.vitals.stress + 8);
    const levelWord = lic.id === 'lic_cfa_cpa' ? ` Level ${['I', 'II', 'III'][Math.min(2, Number(S.credentials.cfaLevelsPassed) || 0)]}` : '';
    recordJournal(S, `Did not pass ${label}${levelWord} this time (${formatMoney(fee, S.country)} spent).`, 'career');
    return { ok: false, msg: `Did not pass ${label}${levelWord} this time.` };
  }

  /* Exam passed is not licensed yet when supervised practice is
     still owed: the record moves to that stage and the licence is
     granted by the monthly tick when the months are done here. */
  if (recog.needed && recog.route.supervisedMonths > 0) {
    const rec = S.credentials.recognition[lic.id];
    rec.stage = 'supervised';
    rec.examPassedYear = S.year; rec.examPassedMonth = S.month;
    rec.supervisedMonthsDone = 0;
    recordJournal(S, `Passed the ${label} exam. Now ${recog.route.supervisedMonths} months supervised practice in ${countryNameInSentence(recog.route.country)} before you can practise alone.`, 'milestone');
    return { ok: true, stage: 'supervised', feePaid: fee,
      msg: `Exam passed. ${recog.route.supervisedMonths} months supervised practice in ${countryNameInSentence(recog.route.country)} still to do. Not licensed yet.` };
  }
  if (recog.needed && S.credentials.recognition?.[lic.id]) {
    S.credentials.recognition[lic.id].stage = 'done';
  }
  if (lic.id === 'lic_cfa_cpa') {
    const passed = Math.min(3, (Number(S.credentials.cfaLevelsPassed) || 0) + 1);
    S.credentials.cfaLevelsPassed = passed;
    if (passed < 3) {
      const roman = ['I', 'II', 'III'][passed - 1];
      const next = ['I', 'II', 'III'][passed];
      registerCertificate(S, { id: `cfa:level-${passed}`, label: `CFA Level ${roman} passed`, year: S.year, country: S.country, kind: 'exam' });
      recordJournal(S, `Passed CFA Level ${roman}. ${passed} of 3 levels done; Level ${next} is next, and the charter comes only after Level III.`, 'milestone');
      return { ok: true, stage: `cfa_level_${passed}`, feePaid: fee, msg: `Passed CFA Level ${roman} (${passed} of 3). The charter comes after Level III.` };
    }
  }
  S.credentials.licenses.push(lic.id);
  recordLicenceEarned(S, lic);
  /* The pay rise lands only where the licence counts: its own country
     (or anywhere for the CFA charter), on a matching job. */
  if (S.career.job && lic.reqDegree && sameQualification(S.career.job.track, lic.reqDegree)
      && licenceCountsHere(S, lic)) {
    S.career.job.monthlyGross = Math.round(S.career.job.monthlyGross * 1.18);
  }
  recordJournal(
    S,
    `Passed ${label}${tier1Exempt ? ' on your UK or US licence, no local exam needed' : ''}.`,
    'milestone'
  );
  return { ok: true, stage: 'licensed', feePaid: fee, msg: `Earned ${label}!` };
}

/* Germany Chancenkarte (Opportunity Card — Official 6-Point System from 2024+!) */
export function computeChancenkartePoints(S) {
  let pts = 0;
  if (S.education.degrees.length > 0) pts += 4; // Recognized/partial degree
  if (['cs', 'engineering', 'medicine', 'pharmacy'].some(d => S.education.degrees.includes(d))) pts += 1; // Shortage bottleneck sector
  if ((S.career.yearsExperience || 0) >= 5) pts += 3;
  else if ((S.career.yearsExperience || 0) >= 2) pts += 2;
  if (S.education.languages.includes('German B2')) pts += 3;
  if (S.education.languages.includes('English (C1)')) pts += 1;
  if (S.player.age < 35) pts += 2;
  else if (S.player.age <= 40) pts += 1;
  return pts;
}

export function applyGermanChancenkarte(S) {
  ensureExtendedState(S);
  if (S.year < 2024) return { ok: false, msg: 'Germany introduced the Chancenkarte (Opportunity Card) in June 2024.' };
  const border = checkCanCrossBorder(S);
  if (!border.ok) return { ok: false, msg: border.reason };
  if (S.country === 'deu') return { ok: false, msg: 'Already living in Germany.' };

  const pts = computeChancenkartePoints(S);
  if (pts < 6) {
    return { ok: false, msg: `Chancenkarte requires >= 6 points (yours: ${pts} pts). Earn a degree, 2+ yrs exp, IELTS C1, or Goethe B2. Language certificates are sat on the Education tab, under Language Certifications (IELTS / Goethe / FSP Medical C1 / TEF).` };
  }

  const blockedEur = eraLocalCost(12324, 'deu', S.year); // 1,027 EUR/mo blocked proof
  const neededLocal = Math.round(convertCurrency(blockedEur + 900, 'deu', S.country, S.year));
  if (S.money.cash < neededLocal) {
    return { ok: false, msg: `Need ${formatMoney(neededLocal, S.country)} for Sperrkonto living proof + flight.` };
  }

  const block = visaApplicationBlock(S, 'chancenkarte_deu', 'Chancenkarte');
  if (block) return { ok: false, msg: block };
  /* gaps3-b: the points and the blocked account are step one. The papers
     go to the embassy, the checks run, and the decision lands weeks
     later (grantChancenkarte in the visa engine). No move, no permit and
     no blocked account until then; the money comes back if the move
     cannot happen when the decision lands. */
  walletMove(S, -neededLocal, 'German Chancenkarte Sperrkonto & Flight', 'visa');
  const app = lodgeWaitingApplication(S, { key: 'chancenkarte_deu', kind: 'chancenkarte', destCountry: 'deu',
    label: 'Germany Chancenkarte', pts, blockedEur, chargeLocal: neededLocal, fromCountry: S.country, interviewChance: 0.3 });
  recordJournal(S, `Your Chancenkarte papers are in (${pts} points, blocked account paid). Next steps: the embassy checks the degree and the money${app.interview ? ', calls you to an interview,' : ''} then decides, due in about ${app.weeks} weeks (${decisionDateWords(app.readyMonth)}). You move only if it is approved.`, 'visa');
  return { ok: true, pending: true, msg: `Papers sent (${pts} points). The Chancenkarte decision is due in about ${app.weeks} weeks (${decisionDateWords(app.readyMonth)}).` };
}

/* ============================================================================
   5. SURGERIES (LASIK!), IVF/ICSI, 102 VACATIONS + NUSUK HAJJ/UMRAH, LAWSUITS & CRIME
   ========================================================================== */

/* v225: an operation for one sex is for that sex. The list on the Doctors screen and the booking both read this one table. Mastectomy is for both. */
export const SURGERY_ONLY_FOR={breast_aug:'f',ovarian_drill:'f',tube_surgery:'f',endo_surgery:'f',varicocele:'m'};
/* Weak12-B: an operation list must match the era in the engine, not
   only on one screen. A 1965 life could book LASIK (first done
   1990), a stent (1986) and a gastric sleeve because the only era
   table lived in the view and named one procedure. First years are
   when each reached ordinary clinics (modelled, not sourced dates
   of first experiment): bypass late 1960s, angioplasty late 1970s
   with stents from the late 1980s, laparoscopic gallbladder/hernia
   and shockwave lithotripsy 1980s, laser eye surgery 1990s,
   phaco lens implants and follicular hair transplants 1990s,
   sleeve gastrectomy 2000s. */
export const SURGERY_FIRST_YEAR={
 cabg:1968, angioplasty:1987, lasik:1991, lasik_eye:1991,
 cholecystectomy:1989, hernia_mesh:1989, lithotripsy:1984,
 cataract_phaco:1992, hair_transplant:1995, bariatric_sleeve:2002,
 ovarian_drill:1985, endo_surgery:1985, dental_veneers:1985,
 breast_aug:1963
};
export function surgeryEraLock(S,surg){
 const firstYear=surg&&SURGERY_FIRST_YEAR[surg.id];
 return firstYear&&S.year<firstYear
  ? `Not in ${S.year}: ${surg.label} reaches clinics from ${firstYear}`:'';
}
/* Weak12-B: one owner for the operation fee. The screen and the
   booking each carried the formula, and neither applied the cover
   the Medical tab promises cuts treatment bills: an insured
   gallbladder removal charged the full list fee. Cover pays the
   same shares as specialist treatment (private policy or staff
   treatment 75%, employer plan 45%) on an operation that treats a
   recorded condition. Cosmetic and elective work (appearance,
   hair, veneers, laser eye correction) is excluded, as real
   policies exclude it; the screen says so where it applies. */
export function surgeryQuoteLocal(S,surg){
 const full=(S.country==='che'?swissProcedureFeeLocal(surg,S.year)
  :eraLocalCost(Math.round(convertCurrency((surg.baseCostEGP||35000)/55.83,'usa',S.country,2026)),S.country,S.year));
 const elective=!!surg.cosmetic||!surg.cures?.length||surg.id==='lasik'||surg.id==='lasik_eye';
 let coverShare=0,coverLabel='';
 if(!elective){
  if(privateHealthCoverActive(S)){coverShare=0.75;coverLabel='your private health policy';} /* weak15-B: waiting month pays nothing */
  else if(staffTreatmentEligible(S)){coverShare=0.75;coverLabel='staff treatment at your own hospital';}
  else if(S.insurance?.employerHealth||(S.medical?.healthInsurance&&!S.insurance?.health)){coverShare=0.45;coverLabel='your health cover';}
 }
 const youPay=Math.round(full*(1-coverShare));
 return {full,youPay,coverPays:full-youPay,coverShare,coverLabel,elective};
}
export function surgeryCostLocal(S,surg){return surgeryQuoteLocal(S,surg).youPay;}
export function surgeryEligibility(S,surg){
 const eraLock=surgeryEraLock(S,surg);
 if(eraLock)return {ok:false,reason:eraLock+'.'};
 if(SURGERY_ONLY_FOR[surg.id]&&SURGERY_ONLY_FOR[surg.id]!==S.player.gender)return {ok:false,reason:'This procedure is not for you.'};
 if(surg.id==='ivf_icsi_cycle')return {ok:false,reason:'Use the chance of a baby clinic for conception treatment.'};
 if(S.medical.surgeryRecoveryUntil>S.year*12+S.month)return {ok:false,reason:'Finish recovery from the previous surgery first.'};
 if((surg.cosmetic||!surg.cures?.length)&&S.player.age<18)return {ok:false,reason:'Elective appearance surgery is adult-only.'};
 if(surg.cures?.length&&!S.medical.conditions.some(c=>surg.cures.includes(c.id)))return {ok:false,reason:'No matching active condition for this procedure.'};
 if(S.medical.surgeryYears?.[surg.id]===S.year)return {ok:false,reason:'This procedure was already performed this year.'};
 return {ok:true};
}

/* Modelled clinic budgets (not quotes): USD-2026 anchors scaled by local cost level, so Egypt stays near its EGP prices and the USA is not Egypt's price at FX. */
const FERTILITY_USD2026={fert_consult:280,iui_cycle:1500,clomid_course:1100,ivf_cycle:16000,icsi_cycle:26000};
export function fertilityCostLocal(S,ft){const usd=FERTILITY_USD2026[ft?.id]||Math.round((ft?.costEGP||0)/5.6);return Math.max(1,Math.round(eraUsdCost(usd,S.country,S.year)));}

/* Batch12: fertility treatment matches the era. The first IVF baby was
   born in 1978 and ICSI arrived in 1992; clomiphene reached clinics in
   1967. A 1970 clinic card offered all three. One table; screen and
   engine read it. */
export const FERTILITY_FIRST_YEAR = { clomid_course: 1967, iui_cycle: 1980, ivf_cycle: 1978, icsi_cycle: 1992 };
export function fertilityEraLock(S, id) {
  const firstYear = FERTILITY_FIRST_YEAR[id === 'ivf' ? 'ivf_cycle' : id];
  return firstYear && S.year < firstYear
    ? `Not in ${S.year}: this treatment reaches clinics from ${firstYear}` : '';
}
/* Weak16-A: the clinic rolled the catalogue percentage flat, so a
   45-year-old had the same IVF chance as a 28-year-old and the household
   score meant nothing here while meaning everything at home. One quote
   now: catalogue chance scaled by the mother's age band and the clamped
   household score, all MODELLED tuning, printed on the button and rolled
   by the engine. IUI joins the era table (modelled 1980: washed-sperm
   IUI as a clinic service, not the older insemination it grew from). */
export function fertilityQuote(S, ft, maternalAge = null) {
  /* Weak20-A: a fertility cycle read no cover at all beside a policy
     that discounted checkups, treatment and operations. The modelled
     partial share (private 40%, employer 20%, waiting month applies)
     is in the quote the button prints and the charge below reads the
     same quote, so quote = charge. */
  const full = fertilityCostLocal(S, ft);
  const cover = healthCoverShareFor(S, 'fertility');
  const cost = Math.round(full * (1 - cover.share));
  const coverFields = { full, coverShare: cover.share, coverLabel: cover.label,
    coverPays: full - cost };
  const base = Number(ft?.successPct) || 0;
  if (!(base > 0)) return { cost, ...coverFields, successChance: 0, modelled: true };
  const age = Number.isFinite(maternalAge) ? maternalAge : 30;
  const ageFactor = age < 35 ? 1 : age < 38 ? 0.8 : age < 41 ? 0.6 : age < 43 ? 0.4 : 0.25;
  const score = Number.isFinite(S.medical?.fertilityScore)
    ? Math.max(0, Math.min(100, S.medical.fertilityScore)) : 85;
  const scoreFactor = Math.max(0.5, Math.min(1.15, score / 85));
  return { cost, ...coverFields, modelled: true,
    successChance: Math.max(0, Math.min(0.85, base * ageFactor * scoreFactor)) };
}

export function undergoSurgeryOrFertility(S, kind, id) {
  ensureExtendedState(S);
  if (kind === 'surgery') {
    const surg = ALL_SURGERIES.find(s => s.id === id);
    if (!surg) return { ok: false, msg: 'Procedure not found.' };
    const eligible=surgeryEligibility(S,surg);if(!eligible.ok)return {ok:false,msg:eligible.reason};
    const quote = surgeryQuoteLocal(S, surg);
    const cost = quote.youPay;
    if (S.money.cash < cost) return { ok: false, msg: `Need ${formatMoney(cost, S.country)} for ${surg.label}.` };

    walletMove(S, -cost, `Surgical procedure: ${surg.label}`, 'medical');
    if (/lasik|laser/i.test(surg.id + ' ' + surg.label)) {
      S.medical.eyesight = { ...(S.medical.eyesight || {}), laserYear: S.year, needsGlasses: false };
      if (S.player.appearance) S.player.appearance.glasses = false;
    }
    S.medical.surgeryYears||={};S.medical.surgeryYears[surg.id]=S.year;
    S.medical.surgeryRecoveryUntil=S.year*12+S.month+Math.ceil(surg.recoveryMonths||0);
    if (surg.cures?.length) {
      if(surg.partial){for(const c of S.medical.conditions.filter(c=>surg.cures.includes(c.id))){c.managed=true;c.treatmentStatus='treated';c.yearsTreated=0;}}
      else S.medical.conditions=S.medical.conditions.filter(c=>!surg.cures.includes(c.id));
    }
    if (surg.looksBoost||surg.cosmetic) S.player.vitals.looks = clamp(S.player.vitals.looks + (surg.looksBoost||5));
    S.player.vitals.health = clamp(S.player.vitals.health + (surg.healthBoost || 6));
    const recMonths = Number(surg.recoveryMonths) || 0;
    const recWords = recMonths === 0 ? 'no recovery time' : recMonths === 0.5 ? 'half a month' : `${recMonths} month${recMonths === 1 ? '' : 's'}`;
    recordJournal(S, `Underwent ${surg.label} (${formatMoney(cost, S.country)}${quote.coverPays>0?`, ${quote.coverLabel} paid ${formatMoney(quote.coverPays, S.country)} of the ${formatMoney(quote.full, S.country)} fee`:''}), ${surg.partial?'condition managed, not a guaranteed cure':'procedure completed'}. Recovery: ${recWords}.`, 'health');
    return { ok: true, msg: `Completed ${surg.label}. ${surg.partial?'Condition remains under ongoing care. ':''}Recovery: ${recWords}.` };
  }

  if(kind!=='ivf')return {ok:false,msg:'Unknown medical treatment.'};
  if(S.player.age<18)return {ok:false,msg:'Chance of a baby treatment is available to adults.'};
  const eraLock=fertilityEraLock(S,id);
  if(eraLock)return {ok:false,msg:eraLock+'.'};
  if(S.marriage.pregnancy)return {ok:false,msg:'Already expecting. No further chance of a baby cycle is needed.'};
  const ivfSpouses=(S.relations.spouseIds||[]).map(pid=>S.people[pid]).filter(p=>p?.alive&&p.residenceCountry===S.country&&p.gender!==S.player.gender&&p.age>=18&&p.relationshipProgress?.stage!=='separated');
  const partner=ivfSpouses.find(p=>personMind(S,p).wantsChildren)||ivfSpouses[0];
  if(!partner)return {ok:false,msg:'This chance of a baby route requires a living co-resident spouse of the opposite sex. '+fertilityLegality(S).line};
  if(!personMind(S,partner).wantsChildren)return{ok:false,msg:partner.firstName+' does not want children.'};
  const contra = contraceptionFor(S, partner.id);
  if (contra?.method === 'sterilisation') return { ok: false, msg: 'Sterilisation was permanent, so the clinic cannot help this couple conceive.' };
  if (contra) return { ok: false, msg: 'A contraception decision is recorded with ' + partner.firstName + '. End it under Relationships & Marriage before a clinic cycle.' };
  const maternalAge=S.player.gender==='f'?S.player.age:partner.age;
  if(maternalAge>=46)return {ok:false,msg:'Own-egg chance of a baby cycles are covered only below age 46. '+(fertilityLegality(S).donorEgg?'A donor-egg cycle is a clinic route here for a married couple (modelled).':fertilityLegality(S).line)};
  /* The clinic waits for the same recovery as trying at home, and says so
     before any money moves. */
  const recoveryLeft=motherRecoveryMonthsLeft(S,S.player.gender==='f'?'player':partner.id);
  if(recoveryLeft>0)return {ok:false,msg:`Still recovering from the last birth. A cycle can start again in ${recoveryLeft} month${recoveryLeft===1?'':'s'}.`};
  if(S.medical.lastFertilityCycleYear===S.year&&S.medical.lastFertilityCycleMonth===S.month)return {ok:false,msg:'Wait until next month before another chance of a baby cycle.'};
  /* An assessment is an assessment: it could be bought monthly forever,
     charging each time and recording nothing. Once in 12 months. */
  if(id==='fert_consult'&&Number.isFinite(S.medical.lastFertilityConsultAt)
     &&(S.year*12+S.month)-S.medical.lastFertilityConsultAt<12)
    return {ok:false,msg:'The clinic already assessed you within the last year. A new assessment opens after 12 months; treatment cycles are not blocked by it.'};
  if(id!=='ivf'&&!V1_FERTILITY_TREATMENTS.some(f=>f.id===id))return {ok:false,msg:'Unknown chance of a baby treatment.'};
  /* IVF / ICSI Fertility Treatment */
  const ft = V1_FERTILITY_TREATMENTS.find(f => f.id === (id==='ivf'?'ivf_cycle':id));
  if (S.relations.spouseIds.length === 0) return { ok: false, msg: 'Requires a married spouse.' };
  const quote0 = fertilityQuote(S, ft, maternalAge);
  const cost = quote0.cost;
  if (S.money.cash < cost) return { ok: false, msg: `Need ${formatMoney(cost, S.country)} for IVF/ICSI cycle${quote0.coverPays>0?` after ${quote0.coverLabel} pays ${formatMoney(quote0.coverPays, S.country)} of the ${formatMoney(quote0.full, S.country)} fee (modelled share)`:''}.` };

  S.medical.lastFertilityCycleYear=S.year;S.medical.lastFertilityCycleMonth=S.month;
  if(id==='fert_consult')S.medical.lastFertilityConsultAt=S.year*12+S.month;
  walletMove(S, -cost, `Clinic for help having a baby cycle: ${ft?.label || 'IVF / ICSI'}${quote0.coverPays>0?` (${quote0.coverLabel} paid ${formatMoney(quote0.coverPays, S.country)} of ${formatMoney(quote0.full, S.country)}, modelled share)`:''}`, 'medical');
  /* A cycle used to add 28 to the household score for good, so paying for
     treatment permanently raised the chance of a baby at home too. The
     score is the couple's own; the cycle's chance is the cycle's. */
  const quote = fertilityQuote(S, ft, maternalAge);
  if (!S.marriage.pregnancy && quote.successChance>0 && chance(S, quote.successChance)) {
    const spId = partner.id;
    const started = startPregnancy(S, S.player.gender === 'f' ? 'player' : spId, { twinChance: 0.08 });
    if (started.ok) {
      recordJournal(S, `Joyful news from the chance of a baby clinic. The ${ft.label} worked! ${S.marriage.pregnancy.babyCount===2?'Twins due':'Baby due'} in 9 months!`, 'milestone');
      return { ok: true, msg: `${ft.label} succeeded: expecting in 9 months!` };
    }
  }
  recordJournal(S, ft.successPct>0?`Completed ${ft.label}; no pregnancy this cycle.`:`Completed ${ft.label}; assessment only, no procedure performed.`, 'health');
  return { ok: true, msg: ft.successPct>0?'Chance of a baby cycle completed. No pregnancy this cycle.':'Chance of a baby consultation completed. No procedure was performed.' };
}

/* Consular tourist visas live in visaMigrationEngine.js (D7 — one visa
   store, expired by the visa tick); re-exported here so main.js and the
   tests, which import them from this file, keep working unchanged. */
export { CONSULAR_TOURIST_VISAS, needsTouristVisaFor, applyConsularTouristVisa } from './visaMigrationEngine.js';

/* ============================================================================
   v2.12 W6 — TRAVEL VERBS 2 & 3: Plan it, Compare destinations.
   A plan is ONE record per journey (papers, money, dates) on S.tripPlans;
   planning creates it, taking the trip executes it (status planned -> taken).
   Compare stores the side-by-side record and opens it as a scene.
   ========================================================================== */

/* The same price takeVacationOrPilgrimage charges, so a plan's money line
   is the money the trip actually costs — never a second formula. */
export function tripCostLocal(S, dest) {
  dest = vacationFor(S, dest);
  if (dest.pilgrimage === 'hajj') {
    return S.country === 'sau'
      ? eraLocalCost(dest.domesticSar || 9500, 'sau', S.year)
      : Math.round(convertCurrency(dest.packageUsd || 8900, 'usa', S.country, S.year));
  }
  if (dest.pilgrimage === 'umrah') {
    return S.country === 'sau'
      ? eraLocalCost(1400, 'sau', S.year)
      : Math.round(convertCurrency(dest.packageUsd || 1250, 'usa', S.country, S.year));
  }
  const isStaffTravel = S.career?.employed && S.career?.job && hasStaffTravel(S.career.job);
  const flightUsd = isStaffTravel ? Math.round((dest.baseFlightUSD || 350) * 0.1) : (dest.baseFlightUSD || 350);
  /* Weak6-D: the daily rate reads the tier. Budget, mid and premium
     all charged 140/day, so a backpacker week in Dahab cost the same
     per day as the North Coast, and ten days staying with family
     (the 'home' trip, home cooking, no hotel) cost exactly a Dubai
     luxury break. Family stay pays food and gifts, not a room. */
  const dailyUsd = dest.id === 'home' ? 25
    : dest.tier === 'budget' ? 70
    : dest.tier === 'premium' ? 200
    : dest.tier === 'luxury' || dest.tier === 'ultra' ? 320
    : 140;
  const usdTrip = flightUsd + (dest.days_typical || 5) * dailyUsd;
  return Math.round(convertCurrency(usdTrip, 'usa', S.country, S.year));
}

export function tripLeaveImpact(S,dest) {
  dest = vacationFor(S, dest);
  const job=S.career?.employed&&S.career.job;
  if(!job)return {unpaidDays:0,lostPay:0};
  const annual=job.leave?.year===S.year?job.leave.annualDays:vacationEntitlementDays(S.country,Math.floor((job.monthsInRole||0)/12))+(job.leave?.extraDays||0); /* Weak13-A: negotiated extra days carry into the new year */
  const used=job.leave?.year===S.year?(job.leave.usedDays||0):0;
  const unpaidDays=Math.max(0,(dest.days_typical||5)-Math.max(0,annual-used));
  return {unpaidDays,lostPay:Math.round(computeMonthlyNetPay(job.monthlyGross,S.country,S.year,true,egyptHouseholdFor(S)).net/30*unpaidDays)};
}

/* v2.42 — the "Visit Family" trip goes to the player's home country, not
   a hardcoded Egypt (a German's family is not in Cairo). vacationFor
   patches that one row's country at quote/plan/book/render time; every
   consumer of ALL_VACATIONS rows for a specific life goes through it. */
export function vacationFor(S, v) {
  if (!v) return v;
  let out = v;
  if (v.id === 'home' && S?.homeCountry) out = { ...out, country: S.homeCountry };
  /* Nusuk is a 2023 platform: before it, name and description alike
     speak of the operator and the paper, never the platform. */
  if (S && S.year < NUSUK_YEAR && /Nusuk/.test(`${out.name} ${out.desc || ''}`))
    out = { ...out, name: eraTripName(out.name, S.year),
      desc: String(out.desc || '').replace(' via Nusuk', '').replace(/\bNusuk\b\s*/g, '') };
  return out;
}

/* Weak16-D: destination weather can disrupt a trip, by mechanism
   and in the quote. The roll is deterministic for this life,
   destination and month, so the quote knows whether the disruption
   lands and carries its rebooking fee (10% of the trip, modelled)
   in the total before the tap - quote equals charge, and waiting a
   month is a real choice. Pilgrimage packages are not disrupted. */
const DISRUPTIVE = ['storm', 'monsoon_rain', 'heavy_rain', 'cold_snap', 'dust_storm'];
export function tripWeatherDisruption(S, dest) {
  dest = vacationFor(S, dest);
  if (!dest || dest.pilgrimage) return null;
  const hazard = weatherFor(
    { seed: S.seed, year: S.year, month: S.month, country: dest.country },
    { id: `trip:${dest.id}`, country: dest.country });
  if (!hazard || !DISRUPTIVE.includes(hazard.id)) return null;
  return { id: hazard.id, label: hazard.label,
    feeLocal: Math.round(tripCostLocal(S, dest) * 0.10),
    basis: 'Modelled disruption: 10% of the trip cost to rebook around the weather.' };
}
export function tripExecutionQuote(S,dest){
 dest = vacationFor(S, dest);
 const now=S.year*12+S.month,days=dest.days_typical||5;
 const calendarDays=new Date(Date.UTC(S.year,S.month,0)).getUTCDate();
 const used=S.travelCalendar?.at===now?S.travelCalendar.daysUsed:0;
 const plan=(S.tripPlans||[]).find(p=>p.destId===dest.id&&p.status==='planned');
 const early=plan&&now<plan.departYear*12+plan.departMonth;
 const weather=tripWeatherDisruption(S,dest);
 const total=tripCostLocal(S,dest)+tripLeaveImpact(S,dest).lostPay+(weather?weather.feeLocal:0);
 /* Weak13-E: the quote is the button's gate, so it carries every
    refusal the tap would meet — age, a fulfilled Hajj, the border
    and the missing tourist visa — not only offer, season, plan,
    calendar and cash. A live Travel button that the tap then
    refuses for a visa is a quote that lied. */
 const border=dest.country!==S.country?checkCanCrossBorder(S):{ok:true};
 const missingVisa=dest.country!==S.country&&!dest.pilgrimage?needsTouristVisaFor(S,dest.country):null;
 const reason=!tripOnOffer(S,dest)?'That trip is not on offer to you.'
  :S.player.age<18?'Independent trips start at age 18. Minors travel with family.'
  :dest.pilgrimage==='hajj'&&S.credentials?.hajjCompleted?'You have already fulfilled your obligatory Hajj!'
  :dest.pilgrimage==='hajj'&&!hajjInSeasonNow(S)?hajjSeasonLine(S)
  :!border.ok?border.reason
  :missingVisa?'Passport requires a valid '+missingVisa.regionLabel+' foil first! Apply under Passport \u2192 Embassy Visa Desk.'
  :early?'Planned departure is '+plan.departYear+'/'+plan.departMonth+'.'
  :used+days>calendarDays?'Not enough travel days left this month.'
  :S.money.cash<total?'Need '+formatMoney(total,S.country)+' cash including unpaid leave.':null;
 return{ok:!reason,reason,total,days,daysLeft:Math.max(0,calendarDays-used),at:now,weather};
}

const MONTH_NAMES_HAJJ = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export function hajjSeasonLine(S) {
  const next = nextHajjSeason(S.year, S.month || 1);
  return next ? `Hajj falls in Dhu al-Hijjah: the next season is ${MONTH_NAMES_HAJJ[next.month - 1]} ${next.year}.` : 'Hajj falls in Dhu al-Hijjah each year.';
}
export function hajjInSeasonNow(S) {
  if (S.pacing === 'yearly') return true;
  const m = hajjSeasonMonth(S.year);
  return !m || m === (S.month || 1);
}

export function planTrip(S, destId) {
  ensureExtendedState(S);
  const dest = vacationFor(S, ALL_VACATIONS.find(v => v.id === destId));
  if (!dest) return { ok: false, msg: 'Destination not found.' };
  /* Weak5-E: planning enforced nothing the offer list hid — AlUla
     could be planned in 1965. The plan gate is the offer gate. */
  if (!tripOnOffer(S, dest)) return { ok: false, msg: 'That trip is not on offer to you.' };
  if (dest.pilgrimage === 'hajj' && S.credentials.hajjCompleted) return { ok: false, msg: 'You have already fulfilled your obligatory Hajj. There is nothing left to plan.' };
  if ((S.tripPlans || []).some(p => p.destId === destId && p.status === 'planned')) return { ok: false, msg: `You already have a plan for ${eraTripName(dest.name, S.year)}. Take that trip instead of planning it twice.` };
  if (S.player.age < 18) return { ok: false, msg: 'Trips are planned from age 18. Minors travel with family.' };

  const cost = tripCostLocal(S, dest);
  const days = dest.days_typical || 5;
  const visa = dest.country === S.country ? null : needsTouristVisaFor(S, dest.country);
  const papers = [];
  if (dest.country === S.country) {
    papers.push('National ID, a domestic trip, no passport needed.');
  } else {
    papers.push(hasValidPassport(S) ? 'Valid passport, yours is in date.' : 'Valid passport, yours is EXPIRED. Renew it on the Passport & World screen first.');
    const ban = entryBanFor(S, dest.country);
    if (ban) papers.push(`Entry ban: ${getCountry(ban.country).name} will not admit you until ${ban.untilYear}${ban.reason ? ` (${ban.reason})` : ''}. This trip cannot be taken until the ban ends.`);
    if (visa) {
      /* Weak13-D quote=charge: the plan quoted the modern dollar fee for
         every era; the desk charges the year's fee in the year's money. */
      const eraV = consularVisaFor(visa, S.year);
      let feeLocal; try { feeLocal = Math.round(convertCurrency(eraV.feeAmount, eraV.feeCur, S.country, S.year)); } catch (e) { feeLocal = Math.round(convertCurrency(eraV.feeAmount, 'usa', S.country, S.year)); }
      papers.push(`Tourist visa: ${eraV.label}, ${formatMoney(feeLocal, S.country)} embassy fee. Apply at Passport → Embassy Visa Desk.`);
    } else {
      papers.push('No tourist visa needed for your passport on this route.');
    }
  }
  if (dest.pilgrimage === 'hajj') papers.push(S.year >= NUSUK_YEAR ? 'Nusuk Hajj package, booked through the official Nusuk platform.' : 'Hajj place, arranged through your country\'s Hajj authority and a licensed operator, on paper.');
  if (dest.pilgrimage === 'umrah') papers.push(S.year >= NUSUK_YEAR ? 'Nusuk Umrah package, booked through the official Nusuk platform.' : 'Umrah package from a licensed operator, on paper.');
  const departHazards = climateHazards(dest.country, S.year)
    .filter(h => DISRUPTIVE.includes(h.id) && h.months.includes(S.month === 12 ? 1 : S.month + 1));
  if (!dest.pilgrimage && departHazards.length)
    papers.push(`Weather: departure month is ${departHazards.map(h => h.label.toLowerCase()).join(' / ')} season there (modelled). If it disrupts the trip, rebooking adds about 10% and is quoted before you pay.`);
  papers.push(`Money: ${formatMoney(cost, S.country)} travel cost, unpaid leave extra${S.money.cash >= cost ? ', you can afford it now.' : `, you still need ${formatMoney(cost - S.money.cash, S.country)}.`}`);
  if (S.career?.employed && S.career?.job) {
    const job = S.career.job;
    const yearsService = Math.floor((job.monthsInRole || 0) / 12);
    const annualDays = job.leave?.year===S.year?job.leave.annualDays:vacationEntitlementDays(S.country, yearsService)+(job.leave?.extraDays||0);
    const used = (job.leave && job.leave.year === S.year) ? (job.leave.usedDays || 0) : 0;
    const left = Math.max(0, annualDays - used);
    papers.push(`${days} days of leave. You have ${left} paid days left this year${left < days ? `, so ${days - left} day${days - left === 1 ? '' : 's'} would be unpaid (${formatMoney(tripLeaveImpact(S,dest).lostPay,S.country)} lost pay)` : ''}.`);
  } else {
    papers.push(`${days} days, no job leave to use, you travel on your own time.`);
  }

  let departMonth = S.month + 1;
  let departYear = S.year;
  if (departMonth > 12) { departMonth = 1; departYear += 1; }
  if (dest.pilgrimage === 'hajj') {
    /* Hajj is scheduled to its season, never the month after planning. */
    const season = nextHajjSeason(S.year, S.month || 1);
    if (season) { departYear = season.year; departMonth = season.month; }
    papers.push(hajjSeasonLine(S));
  }
  const plan = {
    id: nextId(S, 'tpl'), destId: dest.id, name: eraTripName(dest.name, S.year), country: dest.country,
    costLocal: cost, days, departYear, departMonth, papers,
    visaNeeded: !!visa, visaLabel: visa ? visa.regionLabel : null,
    status: 'planned', createdYear: S.year
  };
  S.tripPlans.push(plan);
  recordJournal(S, `Planned a ${days}-day trip to ${eraTripName(dest.name, S.year)} (${formatMoney(cost, S.country)}, departing ${departYear}/${departMonth}).`, 'lifestyle');
  return { ok: true, msg: `Trip planned: ${eraTripName(dest.name, S.year)}, ${days} days, ${formatMoney(cost, S.country)}, departing ${departYear}/${departMonth}.` };
}

/* Cancelling a plan closes it with no charge: planning never took money,
   so nothing is refunded and the destination can be planned again. */
export function cancelTripPlan(S, planId) {
  ensureExtendedState(S);
  const plan = (S.tripPlans || []).find(p => p.id === planId || (p.destId === planId && p.status === 'planned'));
  if (!plan || plan.status !== 'planned') return { ok: false, msg: 'That trip plan is no longer open, so there is nothing to cancel.' };
  plan.status = 'cancelled';
  plan.cancelledYear = S.year; plan.cancelledMonth = S.month;
  recordJournal(S, `Cancelled the planned trip to ${plan.name}. No money had been paid for the plan, so nothing was refunded.`, 'lifestyle');
  return { ok: true, msg: `Cancelled the planned trip to ${plan.name}. No money had been paid, so nothing was refunded.` };
}
export function compareTrips(S, destId, otherId) {
  ensureExtendedState(S);
  const dest = vacationFor(S, ALL_VACATIONS.find(v => v.id === destId));
  if (!dest) return { ok: false, msg: 'Destination not found.' };
  let other = otherId ? vacationFor(S, ALL_VACATIONS.find(v => v.id === otherId)) : null;
  if (!other || other.id === dest.id) {
    /* Next leisure destination after this one — a real second place, never
       the same row twice. */
    const leisure = ALL_VACATIONS.filter(v => !v.pilgrimage);
    const idx = leisure.findIndex(v => v.id === dest.id);
    other = leisure[(idx + 1) % leisure.length] || leisure[0];
    if (!other || other.id === dest.id) return { ok: false, msg: 'Nothing to compare it with.' };
  }
  const line = (d) => {
    const visa = d.country === S.country ? null : needsTouristVisaFor(S, d.country);
    return { id: d.id, name: d.name, country: d.country, costLocal: tripCostLocal(S, d), days: d.days_typical || 5, visaNeeded: !!visa, visaLabel: visa ? visa.regionLabel : null };
  };
  const a = line(dest);
  const b = line(other);
  S.tripLastCompare = { a, b, cheaperId: a.costLocal <= b.costLocal ? a.id : b.id, year: S.year };
  const cheaper = a.costLocal <= b.costLocal ? a : b;
  const side = (x) => `• ${x.name}, ${formatMoney(x.costLocal, S.country)} · ${x.days} days · ${x.visaNeeded ? `visa needed: ${x.visaLabel}` : 'no visa needed'}`;
  const actions = [
    { action: 'dismiss', label: 'Done comparing' },
    { action: 'planTrip', destId: a.id, label: `Plan the trip to ${a.name} · ${formatMoney(a.costLocal, S.country)}` },
    { action: 'planTrip', destId: b.id, label: `Plan the trip to ${b.name} · ${formatMoney(b.costLocal, S.country)}` },
  ];
  queueScene(S, {
    key: `trip_compare_${dest.id}_${S.year}_${S.month}_${S.turn}`,
    baseId: 'trip_compare',
    maxPerLife: 99,
    category: 'lifestyle',
    infoSnapshot: { actions },
    title: `Compare: ${a.name} vs ${b.name}`,
    text: `Side by side:\n${side(a)}\n${side(b)}\n${cheaper.name} is the cheaper trip${a.days !== b.days ? `, and ${a.days < b.days ? a.name : b.name} is the shorter one (${Math.min(a.days, b.days)} days vs ${Math.max(a.days, b.days)})` : ''}.`,
    choices: [
      { label: actions[0].label, dismiss: true },
      { label: actions[1].label, available: st => !tripPlanLock(st, vacationFor(st, ALL_VACATIONS.find(v => v.id === a.id))), lockReason: () => tripPlanLock(S, dest), effect: st => panelRefusal(st, planTrip(st, a.id), 'lifestyle') },
      { label: actions[2].label, available: st => !tripPlanLock(st, vacationFor(st, ALL_VACATIONS.find(v => v.id === b.id))), lockReason: () => tripPlanLock(S, other), effect: st => panelRefusal(st, planTrip(st, b.id), 'lifestyle') },
    ]
  });
  return { ok: true, msg: `Compared ${a.name} with ${b.name}. ${cheaper.name} is cheaper.` };
}

export function takeVacationOrPilgrimage(S, destId) {
  ensureExtendedState(S);
  const dest = vacationFor(S, ALL_VACATIONS.find(v => v.id === destId));
  if (!dest) return { ok: false, msg: 'Destination not found.' };
  if (!tripOnOffer(S, dest)) return { ok: false, msg: 'That trip is not on offer to you. Nothing was charged.' };
  if(S.player.age<18)return {ok:false,msg:'Independent trips start at age 18. Minors travel with family.'};
  if (dest.pilgrimage === 'hajj' && !S.credentials.hajjCompleted && !hajjInSeasonNow(S)) return { ok: false, msg: `Hajj is not this month. ${hajjSeasonLine(S)} Plan it and travel in its season.` };

  if (dest.country !== S.country) {
    const border = checkCanCrossBorder(S);
    if (!border.ok) return { ok: false, msg: border.reason };
    /* Weak13-D: an entry ban stops the trip itself, stamped visa or
       visa-free passport or pilgrimage package notwithstanding. */
    const ban = entryBanFor(S, dest.country);
    if (ban) return { ok: false, msg: `Entry ban: ${getCountry(ban.country).name} will not admit you until ${ban.untilYear}${ban.reason ? ` (${ban.reason})` : ''}. No trip money was taken.` };
    if (!dest.pilgrimage) {
      const missingVisa = needsTouristVisaFor(S, dest.country);
      if (missingVisa) {
        return {
          ok: false,
          msg: `Passport requires a valid ${missingVisa.regionLabel} foil first! Apply under Passport → Embassy Visa Desk.`
        };
      }
    }
  }

  if (dest.pilgrimage === 'hajj') {
    if (S.credentials.hajjCompleted) return { ok: false, msg: 'You have already fulfilled your obligatory Hajj!' };
    if (!hajjInSeasonNow(S)) return { ok: false, msg: `Hajj is not this month. ${hajjSeasonLine(S)} Plan it and travel in its season.` };
  }
  /* Weak6-D: one price owner. This branch re-derived the trip cost
     with its own copy of the formula, so when the quote learned
     tier daily rates the charge kept the old flat rate and
     quote != charge. tripCostLocal already carries the pilgrimage
     packages and the staff-travel flight discount. */
  const totalCostLocal = tripCostLocal(S, dest);
  const staffTravelApplied = !dest.pilgrimage && !!(S.career?.employed && S.career?.job && hasStaffTravel(S.career.job));

  if (S.money.cash < totalCostLocal) return { ok: false, msg: `Need ${formatMoney(totalCostLocal, S.country)} for ${eraTripName(dest.name, S.year)}.` };
  const execution=tripExecutionQuote(S,dest);if(!execution.ok)return{ok:false,msg:execution.reason};
  S.travelCalendar={at:execution.at,daysUsed:(S.travelCalendar?.at===execution.at?S.travelCalendar.daysUsed:0)+execution.days};
  walletMove(S, -totalCostLocal, `Trip: ${eraTripName(dest.name, S.year)}`, 'lifestyle');
  /* Weak28-D: a deterministic share of flights are disrupted; the
     record waits on Finance for the refund/voucher/compensation
     choice. No cash moves until the player chooses. */
  if (!dest.pilgrimage && dest.country !== S.country) {
    ensureDebtRelief(S);
    const h = Math.abs(Math.sin((Number(S.seed) || 1) * 7919 + S.year * 131 + S.month * 17 + dest.id.length * 31) * 10000) % 1;
    if (h < 0.22 && !S.travelProtection.pendingDisruption) {
      const cancelled = h < 0.07;
      const pd = { country: dest.country, cancelled, delayHours: cancelled ? 0 : 3 + Math.floor(h * 40),
        distanceKm: dest.country === S.country ? 800 : 2400, fareLocal: Math.round(totalCostLocal * 0.45),
        overnight: h >= 0.15 };
      pd.words = flightDisruptionQuote(S, pd).words;
      S.travelProtection.pendingDisruption = pd;
      recordJournal(S, `Your flight to ${eraTripName(dest.name, S.year)} was ${cancelled ? 'cancelled' : `delayed ${pd.delayHours} hours`} (modelled). Compensation, refund or voucher waits on the Finance tab; nothing is paid until you choose.`, 'lifestyle');
    }
  }
  const weatherFee = execution.weather ? execution.weather.feeLocal : 0;
  if (weatherFee > 0)
    walletMove(S, -weatherFee, `Weather rebooking (${execution.weather.label.toLowerCase()}): ${eraTripName(dest.name, S.year)}`, 'lifestyle');

  /* v2.12 W6: taking a planned trip executes the plan — one plan per journey. */
  const plan = (S.tripPlans || []).find(p => p.destId === dest.id && p.status === 'planned');
  if (plan) { plan.status = 'taken'; plan.takenYear = S.year; plan.takenMonth=S.month; }

  /* v2.8 — the trip spends the ONE leave balance (job.leave, owned by
     getJobContract in careerEducationEngine). The days come out of the same
     annual allowance the contract card shows. */
  let leaveNote = '';
  if (S.career?.employed && S.career?.job) {
    const job = S.career.job;
    const yearsService = Math.floor((job.monthsInRole || 0) / 12);
    if (!job.leave || job.leave.year !== S.year) { const extraDays = job.leave?.extraDays || 0; job.leave = { annualDays: vacationEntitlementDays(S.country, yearsService) + extraDays, usedDays: 0, year: S.year, extraDays }; }
    const tripDays = dest.days_typical || 5;
    const {unpaidDays:newUnpaid,lostPay}=tripLeaveImpact(S,dest);
    job.leave.usedDays += tripDays;
    if(lostPay>0)walletMove(S,-lostPay,`Unpaid vacation days (${newUnpaid})`,'career');
    const left = Math.max(0, job.leave.annualDays - job.leave.usedDays);
    leaveNote = job.leave.usedDays > job.leave.annualDays
      ? ` This used ${tripDays} days of leave, ${newUnpaid} unpaid day${newUnpaid === 1 ? '' : 's'}, reducing pay by ${formatMoney(lostPay,S.country)}.`
      : ` This used ${tripDays} days of your paid leave (${left} left this year).`;
  }
  const staffNote = staffTravelApplied ? ' Staff travel covered 90% of the flight.' : '';

  if (dest.pilgrimage === 'hajj') {
    S.credentials.hajjCompleted = true;
    /* The honorific is a title on its own record, never appended to the
       person's name: fullName stays exactly what it was. */
    S.credentials.hajjTitle = S.player.gender === 'f' ? 'Hajja' : 'Hajj';
    S.player.honorific = S.credentials.hajjTitle;
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 22);
    S.player.vitals.stress = clamp(S.player.vitals.stress - 35);
    for (const pid of [S.relations.fatherId, S.relations.motherId, ...S.relations.spouseIds]) {
      const p = pid && S.people[pid];
      if (p && p.alive) rememberDeed(S, p, 'proud_moment', 'Completed the sacred Hajj pilgrimage.', { affection: 12, respect: 16 });
    }
    recordJournal(S, `Stood on the plains of Arafat and completed the sacred Hajj pilgrimage${S.year >= NUSUK_YEAR ? ' via Nusuk' : ''} (${formatMoney(totalCostLocal, S.country)}), returning home renewed in spirit.`, 'milestone');
    return { ok: true, msg: `Hajj Mabroor! Lifelong spiritual milestone fulfilled!${leaveNote}` };
  }

  if (dest.pilgrimage === 'umrah') {
    S.credentials.umrahCount = (S.credentials.umrahCount || 0) + 1;
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 14);
    S.player.vitals.stress = clamp(S.player.vitals.stress - 22);
    recordJournal(S, `Performed Umrah in Makkah and visited Al-Masjid An-Nabawi in Madinah (${formatMoney(totalCostLocal, S.country)}).`, 'milestone');
    return { ok: true, msg: `Umrah Mabroor!${leaveNote}` };
  }

  const weatherNote = weatherFee > 0
    ? ` The ${execution.weather.label.toLowerCase()} disrupted the travel and rebooking cost ${formatMoney(weatherFee, S.country)} (modelled), as quoted.`
    : '';
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + (weatherFee > 0 ? 6 : 12));
  S.player.vitals.stress = clamp(S.player.vitals.stress - (weatherFee > 0 ? 9 : 18));
  recordJournal(S, `Enjoyed a ${dest.days_typical || 5}-day getaway to ${eraTripName(dest.name, S.year)} (${formatMoney(totalCostLocal, S.country)}).${weatherNote}${staffNote}${leaveNote}`, 'lifestyle');
  return { ok: true, msg: `Great trip to ${eraTripName(dest.name, S.year)}!${weatherNote}${staffNote}${leaveNote}` };
}

/* Weak15-D: activity prices are 2026 USD anchors at local cost of
   living (eraUsdCost, the same basis the leisure event cards use),
   not EGP amounts converted at the exchange rate — that priced a
   gym session at 900 EGP in Cairo and $16 in New York. Modelled
   anchors, disclosed. A gym member's session is inside the monthly
   membership already charged, so it is not charged twice. A bet
   stakes about a day's pay, as its label says; it used to be free. */
export const ACTIVITY_USD2026 = {
  jog: 0, gym: 60, swim: 75, read: 35, course: 400, meditate: 0,
  haircut: 60, skincare: 45, dentist: 200, hangout: 40, club: 150,
  volunteer: 0, drink: 120, smoke: 60, gamble: 0, lottery: 8, party: 200,
};
export function activityCostLocal(S, actOrId) {
  const act = typeof actOrId === 'string' ? activityById(actOrId) : actOrId;
  if (!act) return 0;
  /* Weak16-B: a session a running subscription covers is not charged
     again (gym, sports club, newspaper, streaming). */
  if (subscriptionCovers(S, act.id)) return 0;
  const leisureUsd = leisureActivityUsd(S, act);
  if (leisureUsd != null)
    return leisureUsd > 0 ? Math.round(eraUsdCost(leisureUsd, S.country, S.year)) : 0;
  if (act.id === 'gamble') {
    const gross = Number(S.career?.job?.monthlyGross) || 0;
    return gross > 0 ? Math.max(1, Math.round(gross / 30))
      : Math.round(eraUsdCost(40, S.country, S.year));
  }
  const usd = ACTIVITY_USD2026[act.id];
  if (usd == null) {
    const egp = eraLocalCost(Math.max(0, Number(act.costEgp) || 0), 'egy', S.year);
    return Math.round(convertCurrency(egp, 'egy', S.country, S.year));
  }
  return usd > 0 ? Math.round(eraUsdCost(usd, S.country, S.year)) : 0;
}

/* Weak15-D country/era gates for habits (modelled, disclosed):
   alcohol ages follow the country's own rule in broad shape and
   Saudi Arabia has no legal drink, bet or lottery to buy; the UAE
   lottery/gaming licence is a 2024 thing; state lotteries are not
   a 1960 habit. Smoking is an adult purchase. */
export function activityGate(S, act) {
  const age = S.player?.age ?? 0, country = S.country, year = S.year;
  if (S.gameOver) return { ok: false, reason: 'This life is over.', locked: 'over' };
  if (isInJail(S) && !['jog', 'read', 'meditate', 'chess'].includes(act.id)
      && !act.language)
    return { ok: false, reason: 'Not available while you are inside.', locked: 'jail' };
  const drinkAge = { usa: 21, egy: 21, uae: 21, ind: 21, jpn: 20 }[country] ?? 18;
  const smokeAge = { usa: 21, jpn: 20 }[country] ?? 18;
  const minAge = act.id === 'drink' ? drinkAge
    : act.id === 'smoke' ? smokeAge
    : act.id === 'party' ? Math.max(18, act.minAge || 0)
    : (act.minAge || 0);
  if (age < minAge) return { ok: false, reason: `Needs age ${minAge}.`, locked: 'age' };
  if (country === 'sau' && ['drink', 'gamble', 'lottery'].includes(act.id))
    return { ok: false, reason: 'Not legally available in Saudi Arabia.', locked: 'country' };
  if (country === 'uae' && ['gamble', 'lottery'].includes(act.id) && year < 2024)
    return { ok: false, reason: 'No licensed lottery or gaming here yet.', locked: 'era' };
  if (act.id === 'lottery' && year < 1970)
    return { ok: false, reason: 'No state lottery to buy a ticket for yet.', locked: 'era' };
  /* Weak32-C: self-exclusion and the deposit limit bind at the same
     gate the button shows (digitalLife owns both records). */
  if (act.id === 'gamble' || act.id === 'lottery') {
    const gg = gamblingGate(S, act.id);
    if (!gg.ok) return { ok: false, reason: gg.reason, locked: 'excluded' };
  }
  /* Weak16-B era/home/language/injury gates, same lock the button
     shows: no home video games in 1965, no garden with no home, no
     practising a language already held native/fluent, and a sport
     injury rests every physical habit until it heals. */
  if (act.availableFrom && year < act.availableFrom)
    return { ok: false, reason: `Not in ${year}. This starts in ${act.availableFrom}.`, locked: 'era' };
  if (act.needsHome && ['homeless', 'street', 'none'].includes(String(S.housing?.mode || '')))
    return { ok: false, reason: 'Needs a home with somewhere to plant.', locked: 'home' };
  if (act.language && Math.max(languageProgressOf(S, act.language),
      seededLanguagePoints(S, act.language)) >= 100)
    return { ok: false, reason: `You already hold ${LANGUAGE_NAMES[act.language]} at full strength.`, locked: 'fluent' };
  const injury = activeInjury(S);
  if (injury && PHYSICAL_ACTIVITIES.includes(act.id))
    return { ok: false, reason: `Resting a ${injury.label || 'sport injury'} until it heals.`, locked: 'injury' };
  if ([...PHYSICAL_ACTIVITIES, 'party'].includes(act.id)
      && (S.player?.vitals?.health ?? 70) < 25)
    return { ok: false, reason: 'Your health is too poor for this right now.', locked: 'health' };
  return { ok: true };
}

/* Habit cadence (game design, not a real-world rule). A habit declares how
   often it can count: once per calendar month ("month") or once per year
   ("year"). Adult turns are months, so "month" means once per month. A
   childhood turn is a whole year, so a "month" habit counts once per
   childhood turn (one use per real period, no hidden multiplier). Each
   habit also has a minAge. State lives in S.habitUse, part of the save. */
export const CHILD_YEAR_SESSIONS = 1;
export function activityAvailability(S, actOrId) {
  const act = typeof actOrId === 'string' ? activityById(actOrId) : actOrId;
  if (!act) return { ok: false, reason: 'Unknown activity.' };
  const gate = activityGate(S, act);
  if (!gate.ok) return gate;
  /* Weak15-D: a month has only so many evenings. Four distinct
     habits a month (a childhood year likewise) — stacking every
     button every month farmed every bar at once. */
  {
    const childYear = S.pacing === 'yearly';
    const usedThisPeriod = Object.entries(S.habitUse || {})
      .filter(([id, u]) => id !== act.id && u && u.year === S.year
        && (childYear || u.month === S.month)).length;
    const already = S.habitUse?.[act.id];
    const alreadyThisPeriod = already && already.year === S.year
      && (childYear || act.repeat === 'year' || already.month === S.month);
    if (!alreadyThisPeriod && usedThisPeriod >= 4)
      return { ok: false, reason: childYear
        ? 'Four habits already fill this year. Available again next year.'
        : 'Four habits already fill this month. Available again next month.', locked: 'time' };
  }
  /* Money gate, same rule doDailyActivity charges by: an adult pays cash,
     a child is covered by the parents. Locked on the face with figures,
     never a live button refused after the tap. */
  const cost = activityCostLocal(S, act);
  if (cost > 0 && (S.player?.age ?? 0) >= 18 && (S.money?.cash ?? 0) < cost)
    return { ok: false, reason: (S.money?.cash ?? 0) < 0 ? `Needs ${formatMoney(cost, S.country)}. Your cash is below zero.` : `Needs ${formatMoney(cost, S.country)}. You hold ${formatMoney(Math.round(S.money?.cash ?? 0), S.country)}.`, locked: 'money' };
  if (cost > 0 && (S.player?.age ?? 0) < 18 && !familyCanCover(S, cost))
    return { ok: false, reason: `Your parents cannot cover ${formatMoney(cost, S.country)}.`, locked: 'money' };
  const use = S.habitUse?.[act.id];
  if (!use) return { ok: true };
  const yearly = act.repeat === 'year';
  const childYear = S.pacing === 'yearly' && !yearly;
  if (yearly) {
    return use.year === S.year ? { ok: false, reason: 'Done this year. Available again next year.' } : { ok: true };
  }
  if (childYear) {
    return use.year === S.year && (use.count || 1) >= CHILD_YEAR_SESSIONS
      ? { ok: false, reason: 'Done this year. Available again next year.' } : { ok: true };
  }
  return use.year === S.year && use.month === S.month ? { ok: false, reason: 'Done this month. Available again next month.' } : { ok: true };
}

export function doDailyActivity(S, actId) {
  const act = activityById(actId);
  if (!act) return { ok: false, msg: 'Unknown activity.' };
  const gate = activityAvailability(S, act);
  if (!gate.ok) return { ok: false, msg: `${activityLabelFor(S, act)}: ${gate.reason}` };
  const cost = activityCostLocal(S, act);
  if(S.player.age<18&&cost>0&&!chargeLivingParents(S,cost))return {ok:false,msg:'Your parents cannot cover this activity from their savings. Try a free activity.'};
  if (S.player.age >= 18 && cost > 0) {
    if (S.money.cash < cost) return { ok: false, msg: `Need ${formatMoney(cost, S.country)}.` };
    walletMove(S, -cost, `Activity: ${activityLabelFor(S, act)}`, 'lifestyle');
  }

  /* Apply the activity's OWN effects, so each habit honestly does what its
     label says: reading and courses raise Smarts, gym/run/swim raise Health
     and Looks, meditation cuts stress, and so on. Before this fix every
     button applied the same hardcoded +Health/+Happiness, which is why
     Read a book gave Smarts +0. `deltas` records what actually moved
     (after clamping) so the UI can show exact numbers and flash the bars. */
  const fx = { ...(act.effects || { health: act.health ?? 3, happiness: act.hap ?? 4, stress: -5, looks: 1 }) };
  /* Weak15-D: gains diminish as the bar fills and exercise gains
     halve in old age — the same session does not add the same points
     at fitness 95 or age 85 as at fitness 50 and age 25. Losses
     (drink, smoke, party) are not softened. */
  const headroom = cur => Math.max(0.25, Math.min(1, (100 - (Number(cur) || 0)) / 50));
  const ageScale = PHYSICAL_ACTIVITIES.includes(actId) && S.player.age >= 75 ? 0.5 : 1;
  for (const k of ['health', 'smarts', 'happiness']) {
    if (Number(fx[k]) > 0)
      fx[k] = Math.max(1, Math.round(fx[k] * headroom(S.player.vitals[k]) * (k === 'health' ? ageScale : 1)));
  }
  if (Number(fx.social) > 0)
    fx.social = Math.max(1, Math.round(fx.social * headroom(S.skills?.charisma ?? 45)));
  /* Weak25-B tolerance: a dependence habit lifts less as the record
     grows (about half at a heavy dependence), so drink/smoke cannot
     farm the same happiness forever. Losses are not softened. */
  const habitKind = habitKindFor(actId);
  if (habitKind) {
    const tol = toleranceFactor(S, habitKind);
    if (Number(fx.happiness) > 0) fx.happiness = Math.max(0, Math.round(fx.happiness * tol));
    if (Number(fx.social) > 0) fx.social = Math.max(0, Math.round(fx.social * tol));
  }
  const deltas = [];
  const applyVital = (key, label, amount) => {
    let v = Math.round(Number(amount) || 0);
    if (key === 'looks' && v > 0)
      v = Math.max(1, Math.round(v * headroom(S.player.vitals.looks)));
    if (!v) return;
    const before = Number(S.player.vitals[key]) || 0;
    S.player.vitals[key] = clamp(before + v);
    const real = S.player.vitals[key] - before;
    if (real !== 0) deltas.push({ key, label, delta: real });
  };
  applyVital('health', 'Health', fx.health);
  applyVital('happiness', 'Happiness', fx.happiness);
  applyVital('smarts', 'Smarts', fx.smarts);
  applyVital('looks', 'Looks', (fx.looks || 0) + (act.effects ? (act.looks || 0) : 0));
  if (fx.stress) {
    const before = Number(S.player.vitals.stress) || 0;
    S.player.vitals.stress = clamp(before + Math.round(fx.stress));
    const real = S.player.vitals.stress - before;
    if (real !== 0) deltas.push({ key: 'stress', label: 'Peace of Mind', delta: -real });
  }
  if (fx.social) {
    if (!S.skills) S.skills = {};
    const before = Number(S.skills.charisma) || 45;
    S.skills.charisma = clamp(before + Math.round(fx.social));
    const real = S.skills.charisma - before;
    if (real !== 0) deltas.push({ key: 'charisma', label: 'Charisma', delta: real });
  }

  /* v2.6: gym / run / swim genuinely raise fitness — the aging model slows
     the yearly health decline for fit players, so this is the "hit the gym"
     path. (The wellness weekly focus already adds fitness monthly.) */
  if (PHYSICAL_ACTIVITIES.includes(actId)) {
    const beforeFit = Number(S.skills.fitness) || 50;
    const gain = Math.max(1, Math.round((['gym', 'football', 'martial'].includes(actId) ? 4 : 3)
      * headroom(beforeFit) * ageScale));
    S.skills.fitness = clamp(beforeFit + gain);
    const realFit = S.skills.fitness - beforeFit;
    if (realFit !== 0) deltas.push({ key: 'fitness', label: 'Fitness', delta: realFit });
    if (!S.medical) S.medical = {};
    S.medical.lastExerciseYear = S.year;
  }

  /* Weak16-B: a hobby is a skill, not only a bar bump. The named
     skill rises with diminishing room, creative hobbies feed the
     Creativity skill the creator channel reads, language practice
     moves real progress toward the exam levels, and crossing into
     advanced/expert is an amateur milestone people notice (a local
     competition, recital or exhibition — reputation, no cash farm). */
  let leisureNote = '';
  {
    const skill = act.skill || HABIT_SKILL[act.id];
    if (skill) {
      if (!S.hobbySkills) S.hobbySkills = {};
      const before = hobbySkillOf(S, skill);
      const gain = hobbyGain(S, act);
      const rec = S.hobbySkills[skill] || { level: before, sessions: 0 };
      rec.level = clamp(before + gain);
      rec.sessions = (Number(rec.sessions) || 0) + 1;
      rec.lastMonthIndex = S.year * 12 + S.month;
      S.hobbySkills[skill] = rec;
      if (rec.level !== before)
        deltas.push({ key: `hobby_${skill}`, label: `${SKILL_LABEL[skill] || skill} (${hobbyLevelWord(rec.level)})`, delta: rec.level - before });
      for (const mark of [65, 85]) {
        if (before < mark && rec.level >= mark && S.player.age >= 12) {
          adjustReputation(S, mark === 85 ? 2 : 1);
          const venue = ['football', 'tennis', 'martial', 'cycling', 'running', 'swimming', 'strength'].includes(skill)
            ? 'a local competition' : skill === 'music' ? 'a small recital'
            : skill === 'art' ? 'a local exhibition' : skill === 'chess' ? 'a club tournament' : 'a local showcase';
          recordJournal(S, `Your ${SKILL_LABEL[skill] || skill} reached ${hobbyLevelWord(rec.level)} level, and people at ${venue} knew your name.`, 'milestone');
          leisureNote += ` ${SKILL_LABEL[skill] || skill} is now ${hobbyLevelWord(rec.level)} (${rec.level}/100).`;
        }
      }
    }
    if (act.creative) {
      const before = Number(S.skills.creativity) || 44;
      const gain = Math.max(1, Math.round(2 * headroom(before)));
      S.skills.creativity = clamp(before + gain);
      if (S.skills.creativity !== before)
        deltas.push({ key: 'creativity', label: 'Creativity', delta: S.skills.creativity - before });
    }
    if (act.language) {
      if (!S.languageLearning) S.languageLearning = {};
      const before = Math.max(languageProgressOf(S, act.language),
        seededLanguagePoints(S, act.language));
      const gain = languageGain(S, act.language);
      const rec = S.languageLearning[act.language] || { points: before, sessions: 0 };
      rec.points = clamp(before + gain);
      rec.sessions = (Number(rec.sessions) || 0) + 1;
      rec.lastMonthIndex = S.year * 12 + S.month;
      S.languageLearning[act.language] = rec;
      deltas.push({ key: `lang_${act.language}`, label: `${LANGUAGE_NAMES[act.language]} ${languageLevelWord(rec.points)}`, delta: rec.points - before });
      leisureNote += ` ${LANGUAGE_NAMES[act.language]} progress ${rec.points}/100 (${languageLevelWord(rec.points)}).`;
      if (rec.points >= 75 && before < 75)
        recordJournal(S, `Your ${LANGUAGE_NAMES[act.language]} reached B2 level. An exam could now certify it.`, 'milestone');
    }
  }

  /* Weak16-B injury: a modelled knock, disclosed on the button.
     No surprise treatment charge rides on the session quote — the
     price printed is the price charged; the cost is rest, longer
     when health is already poor. Physical habits lock until healed. */
  let injuryNote = '';
  if (PHYSICAL_ACTIVITIES.includes(actId) && chance(S, injuryChance(S, act))) {
    const labels = { football: 'twisted ankle', tennis: 'strained shoulder', martial: 'bruised ribs', cycling: 'scraped knee from a fall', gym: 'pulled back muscle', jog: 'strained calf', swim: 'strained shoulder' };
    const label = labels[actId] || 'sport injury';
    const months = (S.player.vitals.health ?? 70) >= 50 ? 1 : 2;
    if (!S.medical) S.medical = {};
    S.medical.sportInjury = { label, fromActivity: actId,
      sinceMonthIndex: S.year * 12 + S.month,
      untilMonthIndex: S.year * 12 + S.month + months };
    const beforeHealth = S.player.vitals.health;
    S.player.vitals.health = clamp(beforeHealth - 4);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 4);
    if (S.player.vitals.health !== beforeHealth)
      deltas.push({ key: 'health', label: 'Health (injury)', delta: S.player.vitals.health - beforeHealth });
    recordJournal(S, `You picked up a ${label} doing ${activityLabelFor(S, act).toLowerCase()}. Physical habits rest for ${months} month${months === 1 ? '' : 's'} while it heals.`, 'medical');
    injuryNote = ` Injury: a ${label}. Physical habits rest ${months} month${months === 1 ? '' : 's'}.`;
  }

  {
    const prev = S.habitUse?.[act.id];
    S.habitUse = S.habitUse || {};
    const sameYear = prev && prev.year === S.year;
    S.habitUse[act.id] = { year: S.year, month: S.month, count: sameYear ? (prev.count || 1) + 1 : 1, total: ((prev && prev.total) || 0) + 1 };
  }
  /* The same sentence every year reads like a template, so the common habits rotate through a few plain lines by how often you have done them. */
  const variants = HABIT_LINE_VARIANTS[act.id];
  const lineNow = variants && act.line ? variants[((S.habitUse[act.id].total || 1) - 1) % variants.length] : act.line;
  if (lineNow) recordJournal(S, lineNow, 'lifestyle');

  /* Weak15-D: a bet can win, at odds that lose over time (45 in 100
     to get 1.8x the stake back). The stake was charged above. */
  let gambleNote = '';
  if (actId === 'gamble' && cost > 0) {
    if (chance(S, 0.45)) {
      const payout = Math.round(cost * 1.8);
      walletMove(S, payout, 'Winnings from a bet', 'lifestyle');
      /* Weak25-B: a win lifts less once betting has a hold. */
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + Math.max(1, Math.round(4 * toleranceFactor(S, 'gambling'))));
      gambleNote = ` You won ${formatMoney(payout, S.country)}.`;
    } else {
      S.player.vitals.happiness = clamp(S.player.vitals.happiness - 2);
      gambleNote = ' The house kept the stake.';
    }
  }
  /* Weak25-B: the press writes the dependence record (crossing into
     a standing spend, or a relapse after clean months/treatment,
     is said in the result and the journal). */
  /* Weak32-C: the stake counts toward the deposit limit the gate reads. */
  if (actId === 'gamble' && cost > 0) noteGamblingSpend(S, cost);
  const dependenceNote = habitKind ? noteHabitUse(S, actId) : '';
  const deltaTxt = deltas.length
    ? deltas.map(d => `${d.label} ${d.delta > 0 ? '+' : '−'}${Math.abs(d.delta)}`).join(', ')
    : 'no stat change (already maxed)';
  return { ok: true, msg: `${activityLabelFor(S, act)}: ${deltaTxt}. ${S.player.age < 18 && cost>0 ? `Paid from ${parentsWording(S, { possessive: true })} savings.` : cost > 0 ? `Paid ${formatMoney(cost, S.country)}.` : 'Free.'}${gambleNote}${leisureNote}${injuryNote}${dependenceNote}`, deltas, actLabel: activityLabelFor(S, act) };
}

/* Weak16-B subscriptions: join at the printed quote (first month
   paid now, settlement charges later months at the same figure),
   cancel any time. Era/country/age locks are the quote's own. */
export function joinLeisureSubscription(S, kind, termMonths = null) {
  ensureExtendedState(S);
  const q = subscriptionQuote(S, kind, termMonths);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (isInJail(S)) return { ok: false, msg: 'Not available while you are inside.' };
  if ((S.money?.cash ?? 0) < q.monthlyLocal)
    return { ok: false, msg: `Need ${formatMoney(q.monthlyLocal, S.country)} for the first month. You hold ${formatMoney(Math.round(S.money?.cash ?? 0), S.country)}.` };
  walletMove(S, -q.monthlyLocal, `First month: ${q.label}`, 'lifestyle');
  const now = contractMonthIndex(S);
  S.leisureMemberships[kind] = { monthlyUsd: q.monthlyUsd, country: S.country,
    sinceYear: S.year, sinceMonth: S.month, paidThrough: now,
    /* Weak29-B: contract kinds carry their term record; rolling
       subscriptions carry none and cancel free, as before. */
    ...(q.contract ? { contract: { termMonths: q.termMonths, startMonthIndex: now,
      endsMonthIndex: now + q.termMonths, frozenUntilMonthIndex: 0, freezeUsed: false } } : {}) };
  if (q.contract) {
    recordJournal(S, `You started ${q.label.toLowerCase()} at ${formatMoney(q.monthlyLocal, S.country)} a month (modelled price) on a ${q.termMonths}-month contract. ${q.contractNote}`, 'life');
    return { ok: true, msg: `${q.label} started: ${formatMoney(q.monthlyLocal, S.country)}/month (modelled) on a ${q.termMonths}-month contract. ${q.contractNote}` };
  }
  recordJournal(S, `You started ${q.label.toLowerCase()} at ${formatMoney(q.monthlyLocal, S.country)} a month (modelled price). It renews monthly until you cancel.`, 'life');
  return { ok: true, msg: `${q.label} started: ${formatMoney(q.monthlyLocal, S.country)}/month (modelled), charged monthly until you cancel.` };
}
export function cancelLeisureSubscription(S, kind) {
  const q = subscriptionQuote(S, kind);
  if (!S.leisureMemberships?.[kind]) return { ok: false, msg: 'That subscription is not running.' };
  /* Weak29-B: leaving a contract early charges exactly the printed
     exit fee; without the cash the contract stays. Out of contract
     (and every old rolling record) cancels free. */
  const fee = contractExitFeeLocal(S, kind);
  if (fee > 0 && (S.money?.cash ?? 0) < fee)
    return { ok: false, msg: `Leaving this contract now costs ${formatMoney(fee, S.country)}. You hold ${formatMoney(Math.round(S.money?.cash ?? 0), S.country)}, so the contract stays.` };
  if (fee > 0) {
    walletMove(S, -fee, `Early exit: ${q.label}`, 'lifestyle');
    S.leisureContractHistory = S.leisureContractHistory || {};
    S.leisureContractHistory[kind] = { lastEarlyExitMonthIndex: contractMonthIndex(S) };
  }
  delete S.leisureMemberships[kind];
  if (fee > 0) {
    recordJournal(S, `You left ${q.label.toLowerCase()} early and paid the ${formatMoney(fee, S.country)} exit fee (modelled terms). No further monthly charge.`, 'life');
    return { ok: true, exitFeeLocal: fee, msg: `${q.label} cancelled early. Exit fee paid: ${formatMoney(fee, S.country)}. No further monthly charge.` };
  }
  return { ok: true, exitFeeLocal: 0, msg: `${q.label || 'Subscription'} cancelled. No further monthly charge.` };
}
/* Weak29-B gym freeze: once per term, up to three months, no charge
   while frozen and the end date moves by the frozen months. */
export function freezeLeisureSubscription(S, kind, months = 2) {
  const q = subscriptionQuote(S, kind);
  const terms = CONTRACT_TERMS[kind];
  const c = contractOf(S, kind);
  if (!S.leisureMemberships?.[kind] || !c) return { ok: false, msg: 'That contract is not running.' };
  if (!terms?.freezable) return { ok: false, msg: `${q.label} cannot be frozen. Only a gym or sports club membership can.` };
  if (contractFrozen(S, kind)) return { ok: false, msg: `${q.label} is already frozen.` };
  if (c.freezeUsed) return { ok: false, msg: `You already froze this ${q.label.toLowerCase()} term once. One freeze per term (modelled terms).` };
  if (contractMonthsLeft(S, kind) <= 0) return { ok: false, msg: `${q.label} is out of contract. Renew it first, or cancel free.` };
  const n = Math.max(1, Math.min(3, Math.round(Number(months) || 2)));
  const now = contractMonthIndex(S);
  c.freezeUsed = true;
  c.frozenUntilMonthIndex = now + n - 1;
  c.endsMonthIndex = Number(c.endsMonthIndex) + n;
  recordJournal(S, `You froze ${q.label.toLowerCase()} for ${n} month${n === 1 ? '' : 's'} (modelled terms): no charge while frozen, and the contract end moved ${n} month${n === 1 ? '' : 's'} later.`, 'life');
  return { ok: true, msg: `${q.label} frozen for ${n} month${n === 1 ? '' : 's'}: no charge while frozen, and the contract end moved ${n} month${n === 1 ? '' : 's'} later.` };
}
/* Weak29-B renewal: near or past the end date, a fresh term at the
   contract price replaces the dearer out-of-contract price. */
export function renewLeisureContract(S, kind, termMonths = null) {
  const q = subscriptionQuote(S, kind, termMonths);
  const terms = CONTRACT_TERMS[kind];
  const c = contractOf(S, kind);
  if (!S.leisureMemberships?.[kind] || !c || !terms) return { ok: false, msg: 'That contract is not running.' };
  if (contractMonthsLeft(S, kind) > 2)
    return { ok: false, msg: `${q.label} still has ${contractMonthsLeft(S, kind)} months left. You can renew in the last two months, or after it ends.` };
  const now = contractMonthIndex(S);
  const term = terms.terms.includes(Number(termMonths)) ? Number(termMonths) : terms.terms[terms.terms.length - 1];
  S.leisureMemberships[kind].contract = { termMonths: term, startMonthIndex: now,
    endsMonthIndex: now + term, frozenUntilMonthIndex: 0, freezeUsed: false };
  recordJournal(S, `You renewed ${q.label.toLowerCase()} for ${term} months at ${formatMoney(q.monthlyLocal, S.country)} a month (modelled price). ${q.contractNote}`, 'life');
  return { ok: true, msg: `${q.label} renewed for ${term} months: ${formatMoney(q.monthlyLocal, S.country)}/month (modelled). ${q.contractNote}` };
}

export function launchCivilLawsuit(S, suitId) {
  const suit = CIVIL_LAWSUITS.find(s => s.id === suitId);
  if (!suit) return { ok: false, msg: 'Claim type not found.' };
  return fileCivilClaim(S,suit);
}

/* The price of a conviction, computed for the card so it is on screen before the
   button (play-test, deploy 16). The same numbers the conviction charges: the
   lawyer's and the plea's reductions come off this fine, so the card says
   "up to". Weak23-D: bail is quoted here too, so the charge scene can offer
   it at the printed figure. */
export function crimeConvictionPreview(S, crimeId) {
  const cr = V1_CRIMES.find(c => c.id === crimeId);
  if (!cr) return null;
  const sentence = crimeSentenceFor(S, crimeId);
  const rent = getCountry(S.country).monthlyBasket2026.rentStandard;
  return {
    baseFine: sentence.fine,
    months: sentence.months,
    lawyerFee: Math.round(eraLocalCost(rent * 1.5, S.country, S.year)),
    bail: sentence.months > 0 ? Math.round(sentence.fine * 0.25) : 0,
    priors: sentence.priors,
    repeatMultiplier: sentence.repeatMultiplier,
    restitutionFloor: sentence.restitutionFloor,
  };
}

/* The sentence ladder (deploy 17). Severity rises down the list, in both columns,
   so the fine and the months can never disagree about which crime is worse.
   U is one month of the country's standard rent that year, used as the price
   index for fines. It is a country price level, not the rent this character
   happens to pay, so a man living in his parents' flat is fined the same as a
   man renting next door. Grounded on the Penal Code as it stood in the 1990s:
   petty theft was a misdemeanour punished by a fine or a short term, and armed
   robbery under article 314 was hard labour, which is why the top of the ladder
   is time rather than money. */
export const CRIME_SENTENCE = {
  shoplift: { fineU: 2, months: 0 },
  pickpocket: { fineU: 2.5, months: 0 },
  bike: { fineU: 3, months: 0 },
  burgle: { fineU: 4, months: 2 },
  deal: { fineU: 5, months: 3 },
  car: { fineU: 6, months: 3 },
  fraud: { fineU: 7, months: 4 },
  hack: { fineU: 8, months: 6 },
  smuggle: { fineU: 9, months: 6 },
  assault: { fineU: 10, months: 12 },
  robbery: { fineU: 12, months: 36 },
};
export function crimeFineUnitLocal(S) {
  return Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year));
}
export function crimeSentenceFor(S, crimeId) {
  const t = CRIME_SENTENCE[crimeId];
  if (!t) return null;
  const unit = crimeFineUnitLocal(S);
  /* Weak14-D: V1_CRIME_LAW sat unused, so every country fined alike
     apart from its price level. Its severity now scales the fine
     (modelled, not a statute table); months stay on the ladder, so
     the sentence lengths the card prints do not drift. Countries
     the table does not name (che, swe, tur) use 1. */
  const severity = Number(V1_CRIME_LAW[S.country]?.severity) || 1;
  /* Weak23-D: crime was money-positive in expectation on the lawyer
     route (measured: hacking a bank in the USA in 2024 paid 19,149
     against an 18,722 fine at a 39% catch chance, a lawyer expected
     value of about +8,218 before any prison or job cost; a stolen
     motorbike in Egypt was about +4,891). Two modelled bounds, both
     inside the quoted figure so quote still equals charge:
     - Restitution: the fine never falls below two and a half times
       what the crime takes off the victim, the same haul figure the
       undetected route pays. A court ordering the victim repaid
       plus a fine is the shape of it; the multiple is modelled.
     - Repeat convictions: each unspent prior adds the fine again,
       capped at four times, so farming the same crime after a
       conviction stops paying in money alone within two priors. */
  const ladderFine = Math.round(unit * t.fineU * severity);
  const restitutionFloor = Math.round(crimeHaulLocal(S, crimeId) * 2.5);
  const priors = unspentConvictions(S).length;
  const repeatMultiplier = 1 + Math.min(priors, 3);
  const fine = Math.round(Math.max(ladderFine, restitutionFloor) * repeatMultiplier);
  return { fine, months: t.months, unit, severity, ladderFine, restitutionFloor, priors, repeatMultiplier };
}

/* Weak14-D: one owner for whether a crime can be tried now, read by
   the card and the charge alike. Before this the button ignored the
   data's own gates, prison, a pending charge and any cadence, so a
   player could shoplift fifty times in one month, hack a bank in
   1965 with smarts 10, and steal from inside a cell. */
export function crimeBlock(S, cr) {
  if (!cr) return 'Unknown action. Nothing happened.';
  if (S.player.age < (cr.minAge || 16)) return `This opens at ${cr.minAge || 16}. You are ${S.player.age}.`;
  if (isInJail(S)) return 'You are inside. Nothing on this card is available until you are out.';
  if ((S.legal?.cases || []).some(c => c.status === 'charged'))
    return 'You are already charged. Decide how to face that case first.';
  /* Modelled era floor: draining a bank account by computer needs
     bank computers and networks, not a 1965 branch ledger. */
  if (cr.id === 'hack' && S.year < 1990) return 'Banks do not run on computers you can reach yet. This opens in 1990 (modelled).';
  if (cr.gate) {
    const have = cr.gate.key === 'smarts' ? (Number(S.player.vitals?.smarts) || 0)
      : cr.gate.key === 'health' ? (Number(S.player.vitals?.health) || 0)
      : cr.gate.key === 'social' ? (Number(S.skills?.charisma) || 0)
      : cr.gate.key === 'passports' ? (hasValidPassport(S) ? 1 : 0) : 0;
    if (have < cr.gate.min) return `Not open to you: ${cr.gate.why}.`;
  }
  const now = S.year * 12 + S.month;
  const attempts = S.legal?.crimeAttempts || [];
  const thisPeriod = attempts.some(a => S.pacing === 'yearly' ? a.year === S.year : a.at === now);
  if (thisPeriod) return S.pacing === 'yearly'
    ? 'You already took that risk this year. Lying low is part of it.'
    : 'You already took that risk this month. Lying low is part of it.';
  return '';
}
/* Catch chance now: the crime's own risk, the country's police
   weight from V1_CRIME_LAW (modelled), and police attention after
   recent attempts — each attempt in the last year adds 5 points,
   capped, so a monthly crime spree gets harder, not routine. */
export function crimeRiskFor(S, cr) {
  const police = Number(V1_CRIME_LAW[S.country]?.police) || 1;
  const now = S.year * 12 + S.month;
  const recent = (S.legal?.crimeAttempts || []).filter(a => now - a.at < 12 && now - a.at >= 0).length;
  return Math.min(0.92, (cr.risk || 0.35) * police + recent * 0.05);
}

export const CRIME_NOUN = { shoplift: 'shoplifting', pickpocket: 'pickpocketing', bike: 'bike theft', burgle: 'burglary', car: 'car theft', deal: 'dealing', fraud: 'fraud', hack: 'hacking', assault: 'assault', smuggle: 'smuggling', robbery: 'armed robbery' };

/* ============================================================================
   THE HAUL (deploy 19). A crime used to pay a share of the country's mid annual
   salary, floored at five percent, so shoplifting, pickpocketing and bike theft all
   paid the identical number and a shoplift was worth more than a month of rent.
   A crime now pays what it takes off the victim, read from the table the game
   already uses for that thing: a shop's day from the same venture revenue the shop
   itself runs on, a car from the catalogue the player buys it at, a bike from the
   motorbike price list the delivery work already carries. So a haul and the price of
   what it took cannot drift apart. Multipliers that are a game design call and not a
   price are marked DESIGN CALL. Nothing here touches the fine ladder.
   ========================================================================== */
const ventureMonthLocal = (S, typeId) => {
  const row = findVentureRow(S, typeId);
  if (!row) return 0;
  const priced = ventureRepriced(S, {
    id: row.id,
    capitalUsd2026: row.capitalUsd2026 || 20000,
    monthlyRevUsd2026: row.monthlyRevUsd2026 || 3000,
    monthlyCostUsd2026: row.monthlyCostUsd2026 || 1500
  });
  return Number(priced && priced.revLocal) || 0;
};

/* A day's takings of a small shop, from the same retail_shop row the shop screen prices a shop from. */
export function shopDayTakingsLocal(S) {
  return Math.round(ventureMonthLocal(S, 'retail_shop') / 30);
}

/* The cheapest car on this month's used lot, the same number the used-car screen shows. A thief
   does not steal a new car off a forecourt; he takes one that is already on the street. */
function cheapestUsedCarLocal(S) {
  const prices = usedListings(S).map(li => Number(li.priceLocal) || 0).filter(p => p > 0);
  return prices.length ? Math.min(...prices) : 0;
}

/* A cheap motorbike: the delivery game's own price list (2026 Egyptian pounds), carried to this country and year. */
function cheapBikeLocal(S) {
  return Math.round(eraLocalCost(convertCurrency(ONLINE_BIKE.value, 'egy', S.country, 2026), S.country, S.year));
}

/* What one crime pays if nobody sees it. Zero is a real answer: assault takes nothing. */
export function crimeHaulLocal(S, crimeId) {
  const country = getCountry(S.country);
  const entryDay = Math.round(eraSalary(country.annualSalaryTiers2026.entry, S.country, S.year) / 365);
  const midMonth = Math.round(eraSalary(country.annualSalaryTiers2026.mid, S.country, S.year) / 12);
  const shopDay = shopDayTakingsLocal(S);
  switch (crimeId) {
    case 'shoplift': return shopDay;                        /* a shop's day */
    case 'pickpocket': return entryDay;                     /* a day of the victim's pay, the smallest crime in the set */
    case 'bike': return Math.round(cheapBikeLocal(S) / 2);  /* DESIGN CALL: sold on at half, which is what the crime says it does */
    case 'burgle': return midMonth;                         /* a household's valuables, a month of the victim's income */
    case 'deal': return Math.round(ventureMonthLocal(S, 'fruit_stall') / 30 * 7); /* DESIGN CALL: a week of a stall's takings */
    case 'car': return Math.round(cheapestUsedCarLocal(S) / 2); /* half its value, as the crime's own line says */
    case 'fraud': return midMonth * 2;                      /* DESIGN CALL: the victim's savings, two months of pay */
    case 'hack': return midMonth * 3;                       /* DESIGN CALL: a drained account, three months of pay */
    case 'assault': return 0;                               /* taking nothing is the point of it */
    case 'smuggle': return shopDay * 7;                     /* DESIGN CALL: a week of a shop's stock, through customs */
    case 'robbery': return shopDay * 9 + entryDay;          /* DESIGN CALL: the till (a week), the counter (two days) and the pocket */
    default: return 0;
  }
}
/* Weak23-D court process. Was: one instant card, a lawyer only for
   those who could pay, a plea and a lawyer that cut the fine but
   never the months, no bail and no hearing date. Now the charge
   scene quotes the whole sentence, a player who cannot pay gets a
   court-appointed lawyer (free, weaker, modelled), a plea and a
   lawyer cut time as well as money, and an imprisonable charge can
   be bailed to a hearing next month at the quoted deposit, refunded
   when he appears. The figures are stored on the case at charge, so
   the hearing charges what the charge quoted. All chances and cuts
   are modelled design calls, none sourced as law. */
const FINANCIAL_CRIMES = ['shoplift', 'pickpocket', 'bike', 'burgle', 'deal',
  'car', 'fraud', 'hack', 'smuggle', 'robbery'];

function queueLeaseWhileInsideScene(S, kase) {
  /* Rent keeps running inside and unpaid rent becomes arrears that
     can end the lease through the court. A man living alone for a
     longer sentence gets the choice before that happens to him; a
     family home is not his to give up, so no scene there. */
  if (S.housing?.mode !== 'rent' || !(Number(S.housing.monthlyRent) > 0)) return;
  if ((kase.months || 0) < 3) return;
  const familyAtHome = [...(S.relations?.spouseIds || []), ...(S.relations?.childIds || [])]
    .some(id => { const p = id && S.people?.[id];
      return p && p.alive && p.residenceCountry === S.country
        && ((S.relations?.spouseIds || []).includes(id) || (Number(p.age) || 0) < 18); });
  if (familyAtHome) return;
  const rent = Math.round(Number(S.housing.monthlyRent) || 0);
  queueScene(S, {
    key: `legal_lease_${kase.id}`, baseId: 'legal_lease', maxPerLife: 99,
    category: 'life', title: 'The Flat While You Are Inside',
    text: `Your rent of ${formatMoney(rent, S.country)} a month keeps running while you are inside, and unpaid rent becomes arrears. You live there alone, so the lease is yours to keep or give up.`,
    choices: [
      { label: 'Keep the lease and carry the rent', effect(st) {
        if (kase.leaseDecided) return; kase.leaseDecided = true;
        recordJournal(st, `You kept the lease at ${formatMoney(rent, st.country)} a month while inside. The rent keeps falling due with no pay coming in.`, 'housing');
      } },
      { label: 'Give up the lease before arrears build', effect(st) {
        if (kase.leaseDecided) return; kase.leaseDecided = true;
        closePlayerLease(st);
        st.housing.mode = 'none'; st.housing.monthlyRent = 0;
        st.housing.currentHomeId = null; st.housing.currentHomeName = null;
        recordJournal(st, 'You gave up the lease before arrears built up. You will need a new home when you are released.', 'housing');
      } },
    ],
  }, true);
}

export function buildChargeScene(S, kase, hearing = false) {
  const cr = V1_CRIMES.find(c => c.id === kase.crimeId) || { id: kase.crimeId, label: kase.charge };
  const baseFine = kase.baseFine, lawyerFee = kase.lawyerFee, ladderMonths = kase.ladderMonths || 0;
  const refundBail = (st) => {
    if (kase.bailPaid > 0) {
      const back = kase.bailPaid; kase.bailPaid = 0;
      walletMove(st, back, 'Bail returned', 'legal');
      recordJournal(st, `You appeared for the hearing, so your bail of ${formatMoney(back, st.country)} came back in full.`, 'life');
    }
  };
  const convict = (st, fineFactor, monthsFactor, how) => {
    if (kase.status !== 'charged') return; /* a parked card restored beside its hearing must not convict twice */
    refundBail(st);
    kase.status = 'closed'; kase.outcome = 'convicted';
    /* The fine describes the crime, not his wallet: it is charged in full, and
       whatever he cannot pay becomes a negative cash balance, which the game
       already reads as debt. (Deploy 17: the old cap made the fine equal to his
       cash, which is why armed robbery came out cheaper than shoplifting.) */
    const fine = Math.round(baseFine * fineFactor);
    kase.fine = fine;
    walletMove(st, -fine, `Criminal fine & defence: ${cr.label}`, 'legal');
    let months = ladderMonths > 0
      ? Math.max(1, Math.floor(ladderMonths * monthsFactor)) : 0;
    /* A new imprisonable conviction on probation lengthens the next
       sentence by half (modelled). */
    const breach = months > 0 && onProbation(st);
    if (breach) months = Math.ceil(months * 1.5);
    kase.months = months;
    const hadJob = !!st.career.employed;
    const entry = recordConviction(st, { charge: kase.charge, crimeId: cr.id,
      months, fine, violent: !!cr.violent, financial: FINANCIAL_CRIMES.includes(cr.id) });
    if (months > 0) sendToPrison(st, months, kase.charge);
    if (hadJob) { st.career.employed = false; st.career.job = null; }
    /* Weak17-D: a conviction is a scandal with a price in standing.
       Modelled: -12 standing, the seat goes, and below 35 the
       sponsors pause (civicLife / economyEngine). */
    adjustReputation(st, -12);
    const lostOffice = loseOfficeToScandal(st);
    st.player.vitals.happiness = clamp(st.player.vitals.happiness - 24);
    st.player.vitals.stress = clamp(st.player.vitals.stress + 25);
    let shookFamily = false;
    for (const pid of [st.relations.fatherId, st.relations.motherId, ...st.relations.spouseIds]) {
      const p = pid && st.people[pid];
      if (p && p.alive) { rememberDeed(st, p, 'insulted', `Convicted of ${kase.charge}.`, { respect: -22, trust: -18, resentment: 20 }); shookFamily = true; }
    }
    /* Say only what happened. A retired or jobless character loses no job, and a
       character with no family left has nobody to shake. (Play-test, deploy 16.
       Weak23-D: hadJob is read before sendToPrison clears it, so an
       imprisonable conviction now says the job is gone too.) */
    const jobLine = hadJob ? ' Your job is gone.' : (st.career.retired ? ' You were already retired, so no job went with it.' : '');
    const officeLine = lostOffice?.country
      ? (officeLevelIdOf(lostOffice) === 'council'
        ? ' Your council seat is gone with it.'
        : ` Your seat as ${officeLevelOf(officeLevelIdOf(lostOffice)).label} is gone with it.`)
      : '';
    const pensionLine = lostOffice?.pensionForfeitedLocal > 0
      ? ` Your former-office pension of ${formatMoney(lostOffice.pensionForfeitedLocal, st.country)} a month is forfeited with the conviction (modelled).` : '';
    const breachLine = breach ? ` The conviction came on probation, so the sentence lengthened to ${months} months (modelled).` : '';
    const rentLine = months > 0 && st.housing?.mode === 'rent' && Number(st.housing.monthlyRent) > 0
      ? ` Rent of ${formatMoney(Math.round(st.housing.monthlyRent), st.country)} a month keeps running while you are inside, and unpaid rent becomes arrears.` : '';
    const debtLine = months > 0 && (st.money.loans || []).some(l => (Number(l.balance) || 0) > 0)
      ? ' Loan payments keep falling due while you are inside.' : '';
    recordJournal(st, `${how} You were convicted of ${kase.charge}. The record is on file and your reputation took the hit.${jobLine}${officeLine}${pensionLine}${shookFamily ? ' Your family is shaken.' : ''}${breachLine}${rentLine}${debtLine} The record stays unspent until after ${monthIndexWords(entry.spentAt)} (modelled).`, 'life');
    queueLeaseWhileInsideScene(st, kase);
  };
  const dropped = (st, how) => {
    if (kase.status !== 'charged') return;
    refundBail(st);
    kase.status = 'closed'; kase.outcome = 'dropped';
    st.player.vitals.stress = clamp(st.player.vitals.stress + 8);
    recordJournal(st, how, 'life');
  };
  const canPayLawyer = S.money.cash >= lawyerFee;
  const choices = [
    canPayLawyer
      ? { label: `Pay for a lawyer (${formatMoney(lawyerFee, S.country)})`,
          available: () => S.money.cash >= lawyerFee,
          effect(st) {
            if (kase.status !== 'charged') return;
            kase.lawyer = true; walletMove(st, -lawyerFee, `Lawyer: ${cr.label}`, 'legal');
            if (chance(st, 0.25)) dropped(st, `Your lawyer got the charge of ${kase.charge} dropped. You paid ${formatMoney(lawyerFee, st.country)} and kept a clean record.`);
            else convict(st, 0.6, 0.5, 'You paid for a lawyer and it was not enough.');
          } }
      : { label: 'Take the court-appointed lawyer (free, modelled)',
          effect(st) {
            if (kase.status !== 'charged') return;
            kase.lawyer = true; kase.legalAid = true;
            if (chance(st, 0.15)) dropped(st, `The court-appointed lawyer got the charge of ${kase.charge} dropped. You paid nothing and kept a clean record.`);
            else convict(st, 0.8, 0.75, 'The court-appointed lawyer did what a free defence can do.');
          } },
    { label: 'Plead guilty and have it over with',
      effect(st) { convict(st, 0.75, 0.75, 'You pleaded guilty straight away.'); } },
    { label: 'Face it without a lawyer',
      effect(st) { convict(st, 1, 1, 'You went to court without a lawyer.'); } },
  ];
  if (!hearing && kase.bail > 0 && !kase.bailPaid) {
    choices.push({
      label: `Post bail of ${formatMoney(kase.bail, S.country)} and wait for next month's hearing (modelled)`,
      available: () => S.money.cash >= kase.bail,
      effect(st) {
        if (kase.status !== 'charged' || kase.bailPaid) return;
        walletMove(st, -kase.bail, `Bail: ${cr.label}`, 'legal');
        kase.bailPaid = kase.bail;
        kase.hearingAt = monthIndexOf(st) + 1;
        recordJournal(st, `You posted bail of ${formatMoney(kase.bail, st.country)} on the charge of ${kase.charge}. The hearing is next month, the deposit comes back when you appear, and no new crime is open to you while the case waits.`, 'life');
      } });
  }
  const kinAlive = [['mother', S.relations.motherId], ['father', S.relations.fatherId]]
    .map(([w, id]) => [w, id && S.people[id]]).find(([, x]) => x && x.alive);
  const parentLine = kinAlive ? `Your ${kinAlive[0]} is in the hallway and nobody is saying anything.` : 'The flat is very quiet afterwards.';
  const sentenceLine = `A conviction means a fine and restitution of up to ${formatMoney(baseFine, S.country)}${ladderMonths > 0 ? ` and up to ${ladderMonths} months inside` : ''}, and a criminal record (modelled figures).`;
  const defenceLine = canPayLawyer
    ? 'A lawyer sometimes gets a charge dropped and otherwise cuts the fine and the time; pleading guilty cuts both by less; facing it alone risks the full sentence (modelled).'
    : 'You cannot pay for a lawyer, so the court appoints one free; a free defence is weaker than a paid one (modelled).';
  return {
    key: hearing ? `legal_hearing_${kase.id}` : `legal_charge_${kase.id}`,
    baseId: 'legal_charge', maxPerLife: 99, category: 'life',
    title: hearing ? 'The Hearing' : 'The Charge',
    text: hearing
      ? `The hearing on the charge of ${kase.charge} is called in ${monthIndexWords(monthIndexOf(S))}. ${sentenceLine} ${defenceLine}`
      : `You are charged with ${kase.charge}. ${parentLine} ${sentenceLine} ${defenceLine} You have to decide how to face it.`,
    choices,
  };
}

/* Bail hearings fall due, and a charge scene lost to a reload is
   rebuilt from the case record instead of leaving the case charged
   forever with no way to answer it. */
export function tickLegalCases(S) {
  let queued = 0;
  const now = monthIndexOf(S);
  const openKeys = new Set([S.activeScene?.key,
    ...(S.sceneQueue || []).map(sc => sc?.key)].filter(Boolean));
  for (const kase of S.legal?.cases || []) {
    if (kase.status !== 'charged') continue;
    const dueHearing = kase.hearingAt && kase.hearingAt <= now;
    const orphaned = !kase.hearingAt
      && (Number(kase.year) || 0) * 12 + (Number(kase.month) || 1) < now
      && !openKeys.has(`legal_charge_${kase.id}`);
    if (!dueHearing && !orphaned) continue;
    if (openKeys.has(`legal_hearing_${kase.id}`)) continue;
    if (kase.baseFine == null) {
      /* A case from before figures were stored: quote it now, once. */
      const price = crimeConvictionPreview(S, kase.crimeId);
      if (!price) continue;
      kase.baseFine = price.baseFine; kase.lawyerFee = price.lawyerFee;
      kase.bail = price.bail; kase.ladderMonths = price.months;
    }
    if (queueScene(S, buildChargeScene(S, kase, true), true)) queued++;
  }
  return queued;
}

export function commitRiskyCrime(S, crimeId) {
  const cr = V1_CRIMES.find(c => c.id === crimeId);
  if(!cr)return {ok:false,msg:'Unknown action. Nothing happened.'};
  const block = crimeBlock(S, cr);
  if (block) return { ok: false, msg: block };
  const risk = crimeRiskFor(S, cr);
  S.legal.crimeAttempts ??= [];
  S.legal.crimeAttempts.push({ id: cr.id, at: S.year * 12 + S.month, year: S.year, month: S.month, country: S.country });

  if (chance(S, risk)) {
    S.legal.cases ??= [];
    const price = crimeConvictionPreview(S, crimeId);
    const kase = { id: nextId(S, 'case'), crimeId: cr.id,
      charge: CRIME_NOUN[cr.id] || 'a crime', year: S.year, month: S.month,
      country: S.country, status: 'charged', lawyer: false, outcome: null,
      baseFine: price.baseFine, lawyerFee: price.lawyerFee, bail: price.bail,
      ladderMonths: price.months, priors: price.priors };
    S.legal.cases.push(kase);
    queueScene(S, buildChargeScene(S, kase), true);
    return { ok: false, msg: `Arrested and charged with ${CRIME_NOUN[cr.id] || 'a crime'}. Decide how to face it.` };
  } else {
    /* The haul is what the crime takes off the victim, never a share of a salary. A crime that
       takes nothing, like assault, pays nothing. */
    const haul = crimeHaulLocal(S, cr.id);
    walletMove(S, haul, `Illicit proceeds (${cr.label})`, 'money');
    S.player.vitals.stress = clamp(S.player.vitals.stress + 9);
    recordJournal(S, `Slipped away undetected with ${formatMoney(haul, S.country)} from ${CRIME_NOUN[cr.id] || 'a crime'}.`, 'money');
    return { ok: true, msg: `Got away with ${formatMoney(haul, S.country)}.` };
  }
}

/* ============================================================================
   v2.8 §4 — PART-TIME & CASH GIGS, RECONSTRUCTED AS A REAL SYSTEM
   Was: one flat payment (food basket x 0.65) for ANY gig, no gates, no
   consequences. Now: every gig states what the work is, who pays, how much,
   how many hours, when, what it needs and what it risks — and the take
   function enforces the same evaluation the tab shows (one evaluator, used
   by both the render and the handler, so the button never promises what the
   handler refuses).
   - Pay follows the country's real wage: a part-time gig pays its data
     monthlyEGP as a share of Egypt's 2026 entry wage, scaled to the local
     entry wage (so in Egypt 2026 a barista pays exactly its data value
     5,000 EGP). A cash gig pays the game's own undocumented-hustle
     benchmark (modest rent x 0.85 a month, the same figure
     visaMigrationEngine.js pays undocumented lives), scaled by the gig's
     daily rate against the $20/day midpoint of the data's $10-45 range.
     The data's dailyRateUSD is NOT converted at market FX: that would pay
     an Egyptian dishwasher 750 EGP/day (1.70x a graduate's hourly wage)
     and an American one $120 a month — both absurd. The old flat formula
     (2,275 EGP for any gig in Egypt 2026) is gone.
   - Student visa: the visa system's real rule is part-time-only
     (canLegallyWorkInCurrentCountry). The 20h/week term-time cap — the
     standard limit on UK/US/Canada/Germany student visas — lives here as
     ONE constant; no numeric 20h rule existed in the visa system to read.
   - Undocumented cash work plugs into the real risk the visa system already
     carries (monthly raid / deportation, visaMigrationEngine.js:753); a
     student caught working cash-in-hand twice loses the visa to the
     existing grace_period via transitionResidency.
   - Age floor is per gig (the data's own minAge, 12-18), not a flat 16:
     a 12-year-old paperboy in 1970 is real; a 15-year-old cannot drive Uber.
   ========================================================================== */

/* Student-visa term-time work cap (UK / USA / Canada / Germany standard).
   Single place this number lives; the visa system itself holds only the
   part-time-only rule this cap hangs from. */
export const STUDENT_VISA_MAX_HOURS_PER_WEEK = 20;
/* A cash hustle is occasional day work, not a full month: 8 paid days. */
export const GIG_CASH_DAYS_PER_MONTH = 8;
const GIG_FULL_TIME_HOURS_PER_WEEK = 40;

function gigState(S) {
  ensureExtendedState(S);
  if (!S.career.gigs) S.career.gigs = { byId: {}, warnings: 0 };
  if (!S.career.gigs.byId) S.career.gigs.byId = {};
  if (typeof S.career.gigs.warnings !== 'number') S.career.gigs.warnings = 0;
  return S.career.gigs;
}

/* Weak15-C: history is per kind and gig. 'delivery' is both a part-time
   app gig and a cash gig; one shared record meant cash complaints
   lowered the app gig's reputation and the months added together.
   A pre-split record under the bare id is still read, so an old save
   keeps its history until the gig is next worked. */
function gigHistoryRead(S, gigId, kind = 'parttime') {
  const byId = S.career?.gigs?.byId || {};
  const rec = byId[`${kind}:${gigId}`] || byId[gigId] || { months: 0, reputation: 50, complaints: 0 };
  /* Weak17-D: clients forget. A gig reputation used to freeze at
     its peak (or its floor) for decades away from the work, so a
     name built at 25 paid its premium at 60 and a complaint lock
     never lifted. Modelled: after six months away it drifts one
     point a month back toward the starting 50, both ways. A record
     from before the stamp existed does not decay — its age is
     unknown, not proof of absence. Read-only: renders never write. */
  const last = Number(rec.lastWorkedMonthIndex) || null;
  if (last == null) return rec;
  const away = Math.max(0, (S.year * 12 + S.month) - last - 6);
  if (!away) return rec;
  const rep = Number(rec.reputation) || 50;
  const effective = rep > 50 ? Math.max(50, rep - away) : Math.min(50, rep + away);
  return { ...rec, reputation: effective };
}

function gigHistory(S, gigId, kind = 'parttime') {
  const st = gigState(S);
  const key = `${kind}:${gigId}`;
  if (!st.byId[key]) st.byId[key] = st.byId[gigId] || { months: 0, reputation: 50, complaints: 0 };
  /* Store the decayed figure the card quoted, then stamp the month
     worked, so the next absence decays from here. */
  st.byId[key].reputation = gigHistoryRead(S, gigId, kind).reputation;
  st.byId[key].lastWorkedMonthIndex = S.year * 12 + S.month;
  return st.byId[key];
}

/* Monthly pay for a gig in the player's own currency. Part-time: the gig's
   own monthlyEGP (Egypt 2026) as a share of Egypt's 2026 entry wage,
   applied to the local entry wage — so pay tracks the country's real wage
   for that work. Cash: the game's own undocumented-hustle benchmark
   (modest rent x 0.85 a month, era-adjusted), scaled by the gig's daily
   rate against the $20/day midpoint of the data's $10-45 range. Market-FX
   conversion of the day rate is deliberately NOT used: it pays an Egyptian
   dishwasher 1.70x a graduate's hourly wage and an American one $120 for
   a month of hustling. */
export function gigMonthlyPayLocal(S, gig, kind = 'parttime') {
  const cObj = getCountry(S.country);
  let raw;
  if (kind === 'cash') {
    const benchmark = eraLocalCost(cObj.monthlyBasket2026.rentModest * 0.85, S.country, S.year);
    raw = benchmark * ((Number(gig.dailyRateUSD) || 0) / 20);
  } else {
    const egyEntryMonthly = getCountry('egy').annualSalaryTiers2026.entry / 12;
    const ratio = (Number(gig.monthlyEGP) || 0) / egyEntryMonthly;
    raw = (eraSalary(cObj.annualSalaryTiers2026.entry, S.country, S.year) / 12) * ratio;
  }
  /* Modelled hourly cap: skilled gigs at most 1.6x the local entry hourly wage, ordinary gigs 1.1x. A 15h/week tutor no longer out-earns a full-time entry job.
     Weak15-C: the same flat cap flattened every cash gig to one figure
     (4,331 EGP in Egypt 2026 for a dishwasher and an underground casino
     dealer alike), so the safest cash work paid exactly what the
     riskiest paid and risk bought nothing. Cash work now carries a
     modelled risk premium in the cap itself: 1.1x plus 0.3x per risk
     level, so the data's day-rate order survives into the pay. */
  const skilled=['tutor','language_tutor_online','freelance_dev','translator','graphic_pt','photographer_pt'].includes(gig.id);
  const hours=gigHoursPerWeek(gig,kind)*4.33;
  const capMult = kind === 'cash' ? 1.1 + 0.3 * (Number(gig.riskLevel) || 0) : (skilled ? 1.6 : 1.1);
  const cap=entryHourlyWageLocal(S)*capMult*hours;
  /* A reputation clients ask for by name pays more (modelled +10% at
     75+); the starting reputation of 50 pays the plain rate, so a new
     gig's quoted pay is unchanged. Below 35 the gig stops being
     offered at all (evaluateGig), rather than paying less forever. */
  const rep = gigHistoryRead(S, gig.id || '', kind).reputation;
  const repMult = rep >= 75 ? 1.1 : 1;
  return Math.max(1,Math.round(Math.min(raw,cap)*repMult));
}

/* c35: the Nusuk platform exists from 2023 (era agent, 4 Dec 2026). Before that a Hajj place went through the country's Hajj authority and a licensed operator, on paper. */
export const NUSUK_YEAR = 2023;
export function eraTripName(name, year) {
  if (year >= NUSUK_YEAR) return name;
  return String(name)
    .replace(' (Nusuk)', '')
    .replace('Official Nusuk Hajj Package', 'Hajj Package')
    .replace('Official Nusuk Umrah Package', 'Umrah Package')
    .replace('Nusuk Umrah', 'Umrah')
    .replace('Nusuk Hajj', 'Hajj')
    .replace(/\bNusuk\b\s*/g, '');
}
/* c35: places that were not holidays yet. AlUla opened to tourists in 2019; Ras El Hekma in 1997 was a remote Matrouh beach, not a resort (era agent). The hide date for Ras El Hekma is a conservative gate, not a sourced opening year.
   Weak5-E: the same leak at catalogue scale — Dubai, Maldives
   overwater villas, El Gouna, Sharm, Marsa Alam and the Red Sea
   overwater resorts were all on offer in 1965. Gates below are
   conservative resort-era starts (named, not sourced opening days):
   El Gouna founded 1989, Marsa Alam's airport 2001, Sharm/Hurghada/
   Dahab Red Sea tourism after Sinai's 1982 return, Dubai as a
   holiday city from the mid-1980s, the UAE/Qatar states themselves
   from 1971, Maldives overwater villas from 1990, Bali tourism from
   1970, Vietnam tourism from 1990, Seoul as a holiday city from the
   1988 Olympics, Sentosa from 1972, the Saudi Red Sea overwater
   resorts from 2023. */
const TRIP_ERA_FROM = {
  gouna: 1989, el_gouna_kitesurf: 1989, marsa_alam: 2001, vac_exp_2: 2001,
  sharm: 1982, dahab: 1985, hurghada: 1984, dubai: 1985, abudhabi: 1971,
  hatta_mountains: 1971, vac_exp_5: 1971, vac_exp_6: 1971, doha: 1971,
  maldives: 1990, maldives_honeymoon: 1990, bali: 1970, vietnam: 1990,
  korea: 1988, vac_dom_sgp_sentosa: 1972, red_sea_ummahat: 2023,
  siwa_oasis: 2000, antalya: 1985
};
export function tripOnOffer(S, v) {
  /* Weak14-D: Hajj and Umrah are Muslim pilgrimages. The card hid them
     from other players, but planning and the Gulf scene did not, so a
     Christian expat could plan Umrah. The offer gate is the one owner. */
  if (v.pilgrimage && !['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase())) return false;
  if (/^alula/.test(v.id) && S.year < 2019) return false;
  if (v.id === 'ras_el_hekma_summer' && S.year < 2000) return false;
  if (TRIP_ERA_FROM[v.id] && S.year < TRIP_ERA_FROM[v.id]) return false;
  /* Visiting family is a trip for someone who lives away from them. */
  if (v.id === 'home' && S.country === S.homeCountry) return false;
  return true;
}
export function gigHoursPerWeek(gig, kind = 'parttime') {
  if (kind === 'cash') return Math.round((GIG_CASH_DAYS_PER_MONTH * 8) / 4.33);
  return Number(gig.hoursPerWeek) || 15;
}

/* Entry-level full-time hourly wage here — the benchmark a gig must not
   beat for no reason (verification check (d)). */
export function entryHourlyWageLocal(S) {
  const cObj = getCountry(S.country);
  return (eraSalary(cObj.annualSalaryTiers2026.entry, S.country, S.year) / 12) / (GIG_FULL_TIME_HOURS_PER_WEEK * 4.33);
}

function gigWhenLabel(gig, kind) {
  const hay = `${gig.id || ''} ${gig.label || ''}`.toLowerCase();
  if (kind === 'cash') {
    if (/night/.test(hay)) return 'Nights';
    return 'Day work, paid daily';
  }
  if (/night/.test(hay)) return 'Nights';
  if (/wedding|event_steward|steward/.test(hay)) return 'Weekends';
  return 'Evenings & weekends';
}

function gigPayerLabel(S, gig, kind) {
  if (kind === 'cash') return 'Cash in hand, no employer on record';
  const id = gig.id || '';
  const hay = `${id} ${gig.label || ''}`.toLowerCase();
  /* c39: say who pays, never a placeholder ("the shop that hires you"), and never a named client the game made up. */
  if (id === 'tutor') return `Families in ${S.city}, paid per lesson`;
  if (id === 'language_tutor_online') return 'Families who book lessons online, paid per lesson';
  /* Weak15-C: who pays follows the era. An app rider is paid by the app;
     before the app reached this country the same work was a restaurant's
     or a shop's own delivery round. A ride-hail driver is paid through
     the app, never by 'a shop or business'. Content work is hired by
     brands and channels, not by a shop. */
  if (id === 'uber') return 'Riders who book through the app, paid per trip';
  if (id === 'content') return 'Brands and channels that hire you to make posts and videos, paid per job';
  if (id === 'delivery') return S.year >= deliveryAppFrom(S.country)
    ? 'A food delivery app, paid per delivery'
    : `A restaurant or shop in ${S.city}, paid per delivery`;
  if (id === 'courier_scooter' || id === 'pharmacy_delivery' || /courier|delivery/.test(hay)) return `A pharmacy or shop in ${S.city}, paid per delivery`;
  if (['freelance_dev', 'translator', 'graphic_pt', 'photographer_pt'].includes(id)) return `Private clients in ${S.city}, paid per job`;
  if (/barista|caf[eé]/.test(hay)) return `A café in ${S.city}`;
  if (/waiter|kitchen|restaurant|cook|chef/.test(hay)) return `A restaurant in ${S.city}`;
  if (/security|guard/.test(hay)) return `A security company or building in ${S.city}`;
  if (/warehouse|porter|loader/.test(hay)) return `A warehouse or market in ${S.city}`;
  if (/receptionist|data entry|office|clerk|typist/.test(hay)) return `An office in ${S.city}`;
  if (/dog|pet|babysit|nanny/.test(hay)) return `Neighbours in ${S.city}`;
  if (/darkroom|photo/.test(hay)) return `A photo lab in ${S.city}`;
  return `A shop or business in ${S.city}`;
}

function gigRiskLines(S, gig, kind, hoursPerWeek, expenses = 0) {
  const risks = [];
  const hay = `${gig.id || ''} ${gig.label || ''}`.toLowerCase();
  const employed = !!(S.career.employed && S.career.job);
  const inSchool = ['primary', 'middle', 'high'].includes(S.education.stage) || !!S.education.university;
  const res = S.legal.residency.kind;
  if (/night/.test(hay)) risks.push('Night shifts: tired days, worse sleep, worse health over time.');
  if (expenses > 0) risks.push(`Fuel and wear on your own ${gig.requiresCar ? 'car' : 'bicycle or scooter'} come out of the pay: ${formatMoney(expenses, S.country)} a month is already taken off the figure shown.`);
  else if (gig.requiresCar) risks.push('Fuel and wear on your own car come out of your pocket.');
  if (gig.requiresBike) risks.push('Delivery on a bicycle or scooter in traffic. A fall is on you.');
  if (employed) risks.push('Your manager may hear you are working a second job. It can count against you at review time.');
  if (inSchool && gig.affectsGrades !== false && hoursPerWeek >= 20) risks.push('These hours eat into study time. Your grades will slip if you keep this up.');
  if (employed && hoursPerWeek + careerHours(S) > 60) risks.push('60+ hour weeks will hurt your health and your job performance.');
  if (kind !== 'cash') risks.push('Gig pay lands gross, with no tax taken off. It goes on your yearly tax return, due by the end of April (modelled).');
  if (kind === 'cash') {
    const rl = Number(gig.riskLevel) || 0;
    if (rl === 0) risks.push('Low risk, honest cash work, but no contract and no protection if you are hurt.');
    else if (rl <= 2) risks.push('Off the books: no contract, no sick pay, and if you are hurt nobody pays.');
    else if (rl <= 4) risks.push('High risk: undeclared work, no safety net, and the police do check.');
    else risks.push('Very high risk: raids, violence, and arrest are real possibilities here.');
    if (rl >= 3 && S.player.age < 18) risks.push(`You are ${S.player.age}, under 18. This work is not legal at your age. Police and family may step in.`);
    if (res === 'student_visa') risks.push('Cash work is NOT covered by your student visa. If you are caught you can be fined, and a second offence can cost you the visa itself.');
    else if (res === 'undocumented' || res === 'grace_period') risks.push('You have no valid status. An inspection can mean a fine and being sent out of the country back home.');
    else risks.push('If the authorities catch undeclared cash work, expect a fine.');
  }
  if (gig.requiresPhysical) risks.push('Heavy lifting with no safety net. A bad back or a fall is on you.');
  if (!risks.length) risks.push('Low risk, steady hours, but the time still comes out of your evenings.');
  return risks;
}

/* One evaluator for a gig: what it is, who pays, how much, how many hours,
   when, every requirement with met / not-met and the reason, and every risk
   — stated BEFORE the player takes it. The tab renders this; the take
   function enforces it. Never consumes RNG (render-safe). */
/* Weak15-C: the costs of gig work are charged, not just warned about.
   Was: the card said fuel and wear 'come out of your pocket' and then
   paid the gross figure in full. Modelled shares of gross pay: a car
   gig 25% (fuel, tyres, servicing at delivery mileage), a bicycle or
   scooter gig 10%. The evaluator quotes net pay and names the amount
   taken off, so the figure on the card is the figure that lands. */
export function gigExpensesLocal(gig, grossPay) {
  const share = gig?.requiresCar ? 0.25 : gig?.requiresBike ? 0.10 : 0;
  return Math.round(Math.max(0, Number(grossPay) || 0) * share);
}
export function gigOfferedHere(S, gig) {
  return !Array.isArray(gig?.countries) || gig.countries.includes(S.country);
}
export function evaluateGig(S, kind = 'parttime', idx = 0) {
  ensureExtendedState(S);
  const list = kind === 'cash' ? V1_CASH_JOBS : V1_PARTTIME_JOBS;
  const gig = list[idx % list.length] || { label: 'Weekend Shift' };
  const label = gig.label || gig.title || gig.name || 'Part-time Shift';
  const hoursPerWeek = gigHoursPerWeek(gig, kind);
  const grossPay = gigMonthlyPayLocal(S, gig, kind);
  const expenses = gigExpensesLocal(gig, grossPay);
  const pay = Math.max(1, grossPay - expenses);
  const requirements = [];
  const addReq = (reqLabel, met, reason) => requirements.push({ label: reqLabel, met, reason });

  const eraMet = (!gig.from || S.year >= gig.from) && (!gig.until || S.year <= gig.until);
  /* Four-lives Slice A: paid dog walking is a gig of some places, not
     1998 Cairo or Riyadh. The catalogue row carries its countries. */
  if (Array.isArray(gig.countries) && !gig.countries.includes(S.country))
    addReq('Offered here', false, `${label} is not offered in ${countryNameInSentence(S.country)}`);
  addReq('Available in this era', eraMet, eraMet
    ? `Offered in ${S.year}`
    : (gig.from && S.year < gig.from ? `Did not exist yet in ${S.year} (from ${gig.from})` : `Ended by ${gig.until}`));
  /* Weak15-C: ride-hailing reached each country in its own year
     (gigEra.js). The catalogue's global 2009 put an app driver in
     2010 Cairo, four years before Uber Egypt. */
  if (gig.id === 'uber') {
    const from = rideHailFrom(S.country);
    addReq('Ride-hailing apps here', S.year >= from, S.year >= from
      ? `Ride-hailing apps operate in ${countryNameInSentence(S.country)}`
      : `Ride-hailing apps had not launched in ${countryNameInSentence(S.country)} yet in ${S.year} (from ${from})`);
  }

  const minAge = Number(gig.minAge) || 16;
  addReq(`Age ${minAge}+`, S.player.age >= minAge, S.player.age >= minAge
    ? `You are ${S.player.age}`
    : `You are ${S.player.age}: this gig needs ${minAge}+`);

  if (gig.requiresCar) {
    const ownsCar = (S.cars || []).length > 0;
    const licenceOk = licenceValidIn(S); /* gaps3-b: the licence must be valid in this country, not just unexpired somewhere */
    addReq('Own car', ownsCar, ownsCar ? 'You own a car' : 'Needs your own car. You own none');
    addReq('Valid driving licence', licenceOk, licenceOk ? 'Your licence is valid' : 'Needs a valid driving licence');
  }
  if (gig.requiresBike) {
    /* Weak15-C: a scooter does this work too, and both are sold in the
       shops now. Was: the card itself said no bicycle was sold anywhere,
       so every delivery gig was locked for every life, forever. */
    const ownsBike = (S.inventory || []).some(it => /bicycle|bike|scooter|motorcycle/i.test(`${it.catalogId || ''} ${it.name || ''}`));
    addReq('Bicycle or scooter', ownsBike, ownsBike ? 'You own a bicycle or scooter' : 'Needs your own bicycle or scooter. You own none; both are sold in Shopping');
  }
  /* Weak15-C: unlicensed cab driving needs a cab. Was: it asked for
     nothing at all, so a carless 16-year-old could take it. No licence
     is asked for: that is what makes it unlicensed. */
  if (gig.id === 'unlicensed_taxi') {
    const ownsCar = (S.cars || []).length > 0;
    addReq('Own car', ownsCar, ownsCar ? 'You own a car' : 'Needs your own car to drive. You own none');
  }
  /* Weak15-C: online work needs a machine to do it on. Was: an online
     language tutor, a content creator and (from the web years) a
     freelance developer needed no computer, phone or tablet at all.
     A landline or pager does not count. */
  const needsDevice = gig.id === 'language_tutor_online' || gig.id === 'content'
    || (gig.id === 'freelance_dev' && S.year >= 1995)
    || (gig.id === 'graphic_pt' && S.year >= 1990);
  if (needsDevice) {
    const ownsDevice = (S.inventory || []).some(it => ['laptop', 'tablet', 'desktop'].includes(it.category)
      || (gig.id === 'content' && it.category === 'phone'
        && /iphone|galaxy|pixel|oneplus|xiaomi|smartphone|razr\+/i.test(`${it.name || ''}`)));
    addReq('Computer or smartphone', ownsDevice, ownsDevice
      ? 'You own a computer or smartphone to work on'
      : 'Needs your own computer or smartphone to work on. You own none; both are sold in Shopping');
  }
  if (gig.id === 'photographer_pt') {
    const ownsCamera = (S.inventory || []).some(it => /camera/i.test(`${it.catalogId || ''} ${it.name || ''}`));
    addReq('Camera', ownsCamera, ownsCamera ? 'You own a camera' : 'Needs your own camera. You own none; cameras are sold in Shopping');
  }
  if (gig.id === 'content') {
    const creativity = S.skills?.creativity ?? 44;
    addReq('Creativity 40+', creativity >= 40, creativity >= 40
      ? `Your creativity is ${creativity}`
      : `Needs Creativity 40, yours is ${creativity}. Clients hire people who can make something worth watching`);
  }
  if (gig.requiresSmart) {
    const smarts = S.player.vitals.smarts || 0;
    addReq(`Smarts ${gig.requiresSmart}+`, smarts >= gig.requiresSmart, `Needs Smarts ${gig.requiresSmart}, yours is ${smarts}`);
  }
  if (gig.requiresEnglish) {
    const ok = hasCertifiedEnglish(S);
    addReq(`English (IELTS ${gig.requiresEnglish})`, ok, ok ? 'Your English is certified (IELTS C1 / Fluent)' : `Needs certified English (IELTS ${gig.requiresEnglish}), school "English (Basic)" is not enough. Sit IELTS on the Education tab, under Language Certifications.`);
  }
  if (gig.requiresDegree) {
    const ok = (S.education.degrees || []).includes(gig.requiresDegree);
    addReq(`Degree in ${degreeLabel(gig.requiresDegree)}`, ok, ok ? `You hold ${degreeLabel(gig.requiresDegree)}` : `Needs a ${degreeLabel(gig.requiresDegree)} degree`);
  }
  if (gig.reqSocial) {
    const social = S.skills?.charisma || 45;
    addReq(`People skills ${gig.reqSocial}+`, social >= gig.reqSocial, `Needs Charisma ${gig.reqSocial}, yours is ${social}`);
  }
  if (gig.requiresPhysical) {
    const fit = S.skills?.fitness || 50;
    addReq('Fitness 50+', fit >= 50, `Needs Fitness 50, yours is ${fit}`);
  }
  if (gig.reqSmarts) {
    const smarts = S.player.vitals.smarts || 0;
    addReq(`Smarts ${gig.reqSmarts}+`, smarts >= gig.reqSmarts, `Needs Smarts ${gig.reqSmarts}, yours is ${smarts}`);
  }

  const res = S.legal.residency.kind;
  if (kind === 'parttime') {
    const auth = canLegallyWorkInCurrentCountry(S);
    if (!auth.allowed || auth.sponsorSearch) {
      addReq('Work permit', false, auth.sponsorSearch
        ? 'Grace period covers a full-time sponsor job only. Formal part-time work needs a permit first.'
        : `${auth.reason} Formal part-time work needs a permit. Cash gigs are the only option without one.`);
    } else if (auth.partTimeOnly) {
      const otherHours=careerHours(S),ok = hoursPerWeek+otherHours <= STUDENT_VISA_MAX_HOURS_PER_WEEK;
      addReq(`Student visa: ${STUDENT_VISA_MAX_HOURS_PER_WEEK}h/week max`, ok, ok
        ? `This gig plus existing employment is ${hoursPerWeek+otherHours}h/week, inside the student work cap`
        : `A student visa allows ${STUDENT_VISA_MAX_HOURS_PER_WEEK} hours of work a week. Your job already takes ${otherHours} and this gig would add ${hoursPerWeek}.`);
    } else {
      addReq('Work permit', true, 'You may work here');
    }
  } else {
    addReq('Work permit', true, 'Cash work asks no papers, but it carries the risks below, not a permit.');
  }

  /* Weak15-C: reputation bites. Complaints used to lower a number
     nothing read, so a gig could be farmed monthly forever however
     badly it went. Under 35, clients stop calling for this gig. */
  const hist0 = gigHistoryRead(S, gig.id || label, kind);
  if (hist0.months > 0 && hist0.reputation < 35)
    addReq('Reputation with clients', false, `Your reputation for this gig is ${hist0.reputation}/100 after ${hist0.complaints} complaint${hist0.complaints === 1 ? '' : 's'}. Clients have stopped calling for this work`);
  const lock = requirements.find(r => !r.met);
  const hist = hist0;
  const key = `side_gig_${S.year}_${S.month}`;
  return {
    gig, kind, label, pay, grossPay, expenses, hoursPerWeek,
    when: gigWhenLabel(gig, kind),
    payer: gigPayerLabel(S, gig, kind),
    requirements,
    risks: gigRiskLines(S, gig, kind, hoursPerWeek, expenses),
    available: !lock,
    lockReason: lock ? lock.reason : null,
    monthsWorked: hist.months,
    reputation: hist.reputation,
    complaints: hist.complaints,
    alreadyWorkedThisMonth: !!S.cooldowns[key],
    /* The month's one gig is named on the record, so only that gig reads
       WORKED; every other gig is simply closed until next month. */
    workedThisGig: !!(S.gigWorked && S.gigWorked.year === S.year && S.gigWorked.month === S.month
      && S.gigWorked.kind === kind && S.gigWorked.idx === idx)
  };
}

export function takeSideOrStudentGig(S, kind = 'parttime', idx = 0) {
  ensureExtendedState(S);
  const ev = evaluateGig(S, kind, idx);
  if (!ev.available) return { ok: false, msg: ev.lockReason };
  const key = `side_gig_${S.year}_${S.month}`;
  if (S.cooldowns[key]) return { ok: false, msg: 'You already worked a gig this month. One gig at a time. Come back next month.' };
  S.cooldowns[key] = 999999;
  S.gigWorked = { kind, idx, label: ev.label, year: S.year, month: S.month };

  const paid = ev.pay;
  S.money.pendingGigPay={amount:ev.pay,label:ev.label,payer:ev.payer,dueAbs:S.year*12+S.month+1};

  const hist = gigHistory(S, ev.gig.id || ev.label, kind);
  hist.months += 1;

  /* The hours come from somewhere: study, the full-time job, sleep, health. */
  const inSchool = ['primary', 'middle', 'high'].includes(S.education.stage) || !!S.education.university;
  const employed = !!(S.career.employed && S.career.job);
  let stressAdd = 3 + Math.floor(ev.hoursPerWeek / 10);
  let healthCost = 0;
  if (/night/i.test(`${ev.gig.id || ''} ${ev.label}`)) healthCost += 2;
  if (ev.gig.requiresPhysical) healthCost += 2;
  if (inSchool && ev.gig.affectsGrades !== false) {
    S.education.academicSkill = clamp((S.education.academicSkill ?? 55) - (ev.hoursPerWeek >= 20 ? 4 : 2));
  }
  if (employed) {
    S.career.job.performance = clamp((S.career.job.performance ?? 70) - (ev.hoursPerWeek >= 20 ? 4 : 2));
    if (ev.hoursPerWeek + careerHours(S) > 60) {
      S.career.job.performance = clamp(S.career.job.performance - 2);
      stressAdd += 3;
    }
  }
  S.player.vitals.stress = clamp(S.player.vitals.stress + stressAdd);
  if (healthCost) S.player.vitals.health = clamp(S.player.vitals.health - healthCost);
  /* Weak17-D: no +1 global reputation for showing up. Measured:
     24 gig months took standing 55 -> 79, complaint or caught
     included, and it never decayed. The gig's own client
     reputation below is the record of the work; global standing
     moves only when something is actually noticed — a complaint
     (-2) or being caught off the books (-3), modelled. */

  /* Reputation builds: a reliable worker gets recommended; complaints hurt. */
  let complaintNote = '';
  const complaintChance = kind === 'cash'
    ? 0.05 + (Number(ev.gig.riskLevel) || 0) * 0.02
    : ['uber', 'delivery', 'courier_scooter'].includes(ev.gig.id) ? 0.10 : 0.04;
  if (chance(S, complaintChance)) {
    hist.complaints += 1;
    hist.reputation = clamp(hist.reputation - 8);
    adjustReputation(S, -2);
    complaintNote = ' A customer complained, your reputation for this gig fell.';
  } else {
    hist.reputation = clamp(hist.reputation + 2);
  }

  /* Cash work can get you caught: a fine, and worse on a student visa. */
  let caughtNote = '';
  if (kind === 'cash') {
    /* v398 UNDER-18 DARK WORK. DESIGN CALL (mine, TUNING, no source): the risk line tells a minor "the police and your family get involved", so it
       has to be true. For risk level 3 or more and age under 18 the catch chance is 1.5x (a minor off the books on a risky site is easier to
       spot), and a catch also costs the parents' trust (-10) and affection (-5) and 6 more stress. The fine itself is unchanged. */
    const minorDark = S.player.age < 18 && (Number(ev.gig.riskLevel) || 0) >= 3;
    const catchChance = (0.03 + (Number(ev.gig.riskLevel) || 0) * 0.03) * (minorDark ? 1.5 : 1);
    if (chance(S, catchChance)) {
      adjustReputation(S, -3);
      const fine = Math.min(Math.max(0, S.money.cash), Math.round(ev.pay * 2));
      if (fine > 0) walletMove(S, -fine, `Fine, caught working ${ev.label} without papers`, 'legal');
      S.player.vitals.stress = clamp(S.player.vitals.stress + 12);
      const res = S.legal.residency.kind;
      if (res === 'student_visa') {
        const st = gigState(S);
        st.warnings += 1;
        if (st.warnings >= 2) {
          transitionResidency(S, 'grace_period', { permitName: 'Student Visa Revoked, 60-Day Grace', graceMonthsLeft: 2 });
          caughtNote = ` Caught working cash-in-hand on a student visa, fined ${formatMoney(fine, S.country)}. This was your second offence: your student visa was revoked and you have a 60-day grace period to fix your status or leave.`;
          recordJournal(S, `Caught working ${ev.label} cash-in-hand on a student visa, fined ${formatMoney(fine, S.country)} and your visa was revoked (60-day grace).`, 'visa');
        } else {
          caughtNote = ` Caught working cash-in-hand on a student visa, fined ${formatMoney(fine, S.country)} and warned. One more offence and the visa is revoked.`;
          recordJournal(S, `Caught working ${ev.label} cash-in-hand on a student visa, fined ${formatMoney(fine, S.country)} and warned by the authorities.`, 'visa');
        }
      } else if (res === 'undocumented' || res === 'grace_period') {
        caughtNote = ` Caught by an inspection, fined ${formatMoney(fine, S.country)}. With no valid status, the next raid can mean being sent out of the country.`;
        recordJournal(S, `Caught working ${ev.label} without papers, fined ${formatMoney(fine, S.country)}.`, 'visa');
      } else {
        caughtNote = ` Caught working off the books, fined ${formatMoney(fine, S.country)}.`;
        recordJournal(S, `Caught working ${ev.label} off the books, fined ${formatMoney(fine, S.country)}.`, 'legal');
      }
    }
  }

  if (caughtNote && S.player.age < 18 && (Number(ev.gig.riskLevel) || 0) >= 3) {
    let hurt = 0;
    for (const pid of [S.relations?.fatherId, S.relations?.motherId]) {
      const par = pid && S.people?.[pid]; if (!par || !par.rel || par.alive === false) continue;
      par.rel.trust = clamp((par.rel.trust ?? 60) - 10); par.rel.affection = clamp((par.rel.affection ?? 60) - 5); hurt++;
    }
    S.player.vitals.stress = clamp(S.player.vitals.stress + 6);
    if (hurt) { caughtNote += ' Your parents were told. They trust you less.'; recordJournal(S, `Caught working ${ev.label} while under 18. Your parents were told and trust you less.`, 'family'); }
  }
  recordJournal(S, `Booked ${ev.label} for this month (${ev.hoursPerWeek}h/week, estimated pay ${formatMoney(paid, S.country)} from ${ev.payer}, paid at month end).`, 'career');
  return { ok: true, msg: `${formatMoney(paid, S.country)} booked for month end (${ev.label}, ${ev.hoursPerWeek}h/week, estimated pay).${complaintNote}${caughtNote} Stress +${stressAdd}${healthCost ? `, Health −${healthCost}` : ''}.` };
}

/* ============================================================================
   5B. GAM'IYA (ROSCA), SYNDICATE, POSTGRAD & CREATOR
   ========================================================================== */

/* Authentic Gam'iya (Rotating Savings & Credit Circle — ROSCA / MoneyFellows) */
/* v223 ONE OWNER FOR THE CIRCLE'S FIGURES. The monthly share, the pot and the payout month were worked out inside
   joinGamiyaCircle, so a button could not tell the player what joining would cost. Joining and the buttons both read this. */
export function gamiyaQuote(S, tier = 'standard', slotType = 'early') {
  const cObj = getCountry(S.country);
  const mult = tier === 'property' ? 3.2 : tier === 'wedding' ? 1.4 : 0.55;
  const monthly = Math.max(50, eraLocalCost(cObj.monthlyBasket2026.rentModest * mult, S.country, S.year));
  return { monthly, pot: monthly * 10, slotMonth: slotType === 'early' ? 2 : 10 };
}

export function joinGamiyaCircle(S, tier = 'standard', slotType = 'early') {
  ensureExtendedState(S);
  if (!['standard', 'wedding', 'property'].includes(tier) || !['early', 'late'].includes(slotType))
    return { ok: false, msg: 'That savings circle is not on offer any more. Nothing was joined and nothing was charged.' };
  if (S.player.age < 18) return { ok: false, msg: `Must be 18+ to join a ${savingsCircleWord(S.country)} savings circle.` };
  if (S.gamiya && S.gamiya.active) return { ok: false, msg: `Finish your current 10-month ${S.gamiya.name} first (${10 - S.gamiya.currentMonth}m left).` };

  const quote = gamiyaQuote(S, tier, slotType);
  const monthlyContrib = quote.monthly;
  if (S.money.cash < monthlyContrib) {
    return { ok: false, msg: `Need first monthly share (${formatMoney(monthlyContrib, S.country)}) in cash to join.` };
  }

  const potTotal = quote.pot;
  const slotMonth = quote.slotMonth;
  const circleName = savingsCircleTierName(S.country, tier);

  walletMove(S, -monthlyContrib, `Month 1/10 contribution: ${circleName}`, 'bank');
  S.gamiya = {
    active: true,
    name: circleName,
    monthlyContribution: monthlyContrib,
    potTotal,
    slotMonth,
    currentMonth: 1,
    totalMonths: 10,
    receivedPot: false,paidTotal:monthlyContrib,arrears:0,contributionHistory:[{year:S.year,month:S.month,due:monthlyContrib,paid:monthlyContrib}]
  };
  recordJournal(
    S,
    `Joined a 10-member ${circleName} (${formatMoney(monthlyContrib, S.country)}/mo → ${formatMoney(potTotal, S.country)} interest-free payout in Month ${slotMonth}).`,
    'money'
  );
  return { ok: true, msg: `Joined ${circleName} (Payout Month ${slotMonth}: ${formatMoney(potTotal, S.country)})!` };
}

/* Professional association: the Egyptian syndicate for the degree,
   in Egypt, from the year it exists. One quote owner with the screen.
   Membership is not a licence to work. */
export function registerProfessionalSyndicate(S) {
  ensureExtendedState(S);
  const quote = associationQuote(S);
  if (!quote.ok) return { ok: false, msg: quote.lock };
  walletMove(S, -quote.fee, `Syndicate registration: ${quote.name}`, 'career');
  S.syndicate = { registered: true, name: quote.name, joinedYear: S.year };
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 4);
  recordJournal(S, `Joined ${quote.name}. Membership helps with health cover and pays a retirement supplement. It is not a licence to work.`, 'milestone');
  return { ok: true, msg: `Registered in ${quote.name}!` };
}

/* Local study after a first degree is one named programme at one named
   institution the player picks, not a generic button: the subject is the
   degree the player holds; the institution is the one they chose in the
   picker, and with no choice (including every old save) it stays the
   university that gave that degree when it is in the country they live in
   now, else a public university in their city, else the first public
   university in the country. A picked id that is not a local institution
   in this era falls back to that same default, never a refusal. The city
   is that institution's real city. Duration follows the country (a taught
   master's is one year in the UK, Netherlands, Singapore and UAE, two
   years elsewhere; a doctorate is three). The fee is the institution's
   own yearly study budget for that subject times the years, with a
   modelled minimum: study after a first degree costs more than a public
   first degree, so the fee never goes below that minimum. The quote
   names which of the two set the fee (feeSource/feeNote); either way it
   is modelled, not a fee the institution published, and the screen says
   so once. Old saves keep the programme they are already on; nothing
   here rewrites a running or finished record. */
const LOCAL_MASTERS_YEARS = { gbr: 1, nld: 1, sgp: 1, uae: 1 };
export function localPostgradQuote(S, tier = 'masters_mba', uniId = null, subjectId = null) {
  const isDoc = tier === 'fellowship_phd';
  const records = Array.isArray(S?.education?.degreeRecords) ? S.education.degreeRecords : [];
  const last = [...records].reverse().find(r => r && r.majorId) || null;
  /* Two-lives Slice C: the subject is the player's choice, not silently
     their first degree. An MBA is the business subject; any other
     subject is a master's in that subject. No pick keeps the degree
     subject, as before. */
  const picked = subjectId && MAJORS.some(m => m.id === subjectId) ? subjectId : null;
  const majorId = picked || last?.majorId || S?.education?.degrees?.[0] || null;
  const major = MAJORS.find(m => m.id === majorId) || null;
  const subject = major ? majorLabelFor(major, S.year).replace(/\s*\([^)]*\)\s*$/, '') : null;
  const unis = getUniversitiesFor(S.country, S.year).filter(u => universityCity(u));
  const degreeUni = last?.university ? unis.find(u => u.name === last.university) : null;
  const defaultUni = degreeUni
    || unis.find(u => u.sector === 'public' && universityCity(u) === S.city)
    || unis.find(u => u.sector === 'public')
    || unis[0] || null;
  const uni = (uniId ? unis.find(u => u.id === uniId) : null) || defaultUni;
  const years = isDoc ? 3 : (LOCAL_MASTERS_YEARS[S.country] || 2);
  const label = isDoc
    ? (majorId === 'medicine' ? 'Clinical Specialty Fellowship' : subject ? `Doctorate in ${subject}` : 'Doctoral Research Degree (PhD)')
    : (majorId === 'business' ? 'Executive MBA' : subject ? `Master's in ${subject}` : 'Master of Science (MSc)');
  /* Weak17-B: the modelled minimum is priced off the country's own
     living basket, era-scaled, not converted at market FX. The FX
     floor made a Cairo public master's EGP 346,146 upfront and a 1965
     German one EUR 12,369; the USA figure is unchanged by
     construction (basket sum 1155 = the old dollar anchor). */
  const basket = getCountry(S.country).monthlyBasket2026;
  const basketSum = basket.foodAdult + basket.utilities + basket.transport + basket.phoneInternet;
  const floor = Math.round(eraLocalCost(basketSum * (isDoc ? 8500 : 6200) / 1155, S.country, S.year));
  const budgetFee = uni ? Math.round(annualUniversityBudget(S, uni, majorId) * years) : 0;
  const fee = Math.max(floor, budgetFee);
  const feeSource = budgetFee > floor ? 'budget' : 'minimum';
  const feeNote = feeSource === 'budget'
    ? `Modelled fee: ${uni.name}'s yearly study budget for ${years} year${years === 1 ? '' : 's'}. It is not a fee ${uni.name} published.`
    : `Modelled minimum fee: study after a first degree costs more than a first degree, so the fee does not go below this.${uni ? ` It is not a fee ${uni.name} published.` : ''}`;
  /* Weak20-C: the extension and corrections fees are quoted before
     enrolment, so a repeat year never charges an unquoted amount. */
  const extensionFee = Math.round(fee / years);
  const correctionsFee = Math.round(extensionFee / 4);
  return { tier, label, subject, majorId, subjectPicked: !!picked, uniId: uni?.id || null, uniName: uni?.name || null,
    sector: uni?.sector || null, isDefault: !!uni && uni.id === defaultUni?.id,
    city: uni ? universityCity(uni) : null, years, totalMonths: years * 12, fee, feeSource, feeNote,
    extensionFee, correctionsFee,
    /* Weak22-B: a one-year programme has no warning year to spare —
       a weak final year repeats at once, and the quote now says so
       instead of promising a warning the tick never gives. */
    standingLine: `Standing is reviewed every year (modelled): ${years === 1 ? 'a weak final year repeats the year' : 'under 40% warns, a second weak year repeats a year'} at ${formatMoney(extensionFee, S.country)}, and a third weak year ends the place with no qualification. Research milestones (proposal, data, draft, ${isDoc ? 'viva' : 'submission'}) must be signed off by your supervisor; a final standing under 45% needs three months of corrections at ${formatMoney(correctionsFee, S.country)}. A loan or family funding is asked first for a repeat year or corrections; a scholarship pays the course fee only, so that bill is yours.`,
    feeLine: `${label}${uni ? ` at ${uni.name}, ${universityCity(uni)}` : ''} · ${years} year${years === 1 ? '' : 's'} · ${formatMoney(fee, S.country)} upfront (modelled estimate, not a fee quote)` };
}
/* Every local institution the picker can offer for this tier, as quotes:
   the default first, then cheapest first. One quote owner, so a fee on a
   picker card is the fee enrolment charges at that institution. */
export function localPostgradOptions(S, tier = 'masters_mba', subjectId = null) {
  return getUniversitiesFor(S.country, S.year)
    .filter(u => universityCity(u))
    .map(u => localPostgradQuote(S, tier, u.id, subjectId))
    .sort((a, b) => (b.isDefault - a.isDefault) || (a.fee - b.fee) || a.uniName.localeCompare(b.uniName));
}
export function postgradFee(S, tier, uniId = null, subjectId = null) { return localPostgradQuote(S, tier, uniId, subjectId).fee; }
/* Parents may pay for postgraduate tuition only while the student is still young (30 or under), at home, and their finite family funds cover the fee at the picked institution. */
export function postgradParentsCanPay(S, tier, uniId = null, subjectId = null) {
  if (!S?.player || S.player.age > 30) return false;
  return familyCoversTuition(S, postgradFee(S, tier, uniId, subjectId), S.country);
}
/* A won postgraduate (or any-stage) award pays the postgrad fee in full.
   One award, one programme: it is spent on enrolment. */
export function postgradScholarshipAward(S) {
  const held = S?.education?.awardedScholarship;
  if (!held || !heldScholarshipLive(S) || !['full','partial'].includes(held.coverage)) return null;
  const sch = SCHOLARSHIPS.find(x => x.id === held.schId);
  if (!sch || sch.level === 'undergrad') return null;
  if (sch.country !== 'eu' && sch.country !== S.country) return null;
  return sch;
}
export function enrollPostgraduateProgram(S, tier = 'masters_mba', funding = 'cash', uniId = null, subjectId = null) {
  ensureExtendedState(S);
  if(S.pendingRelocation)return {ok:false,msg:'Finish your pending move first.'};
  if (S.education.degrees.length === 0) return { ok: false, msg: 'Complete a bachelor’s degree before enrolling in after your first degree study.' };
  if (S.education.university) return { ok: false, msg: 'Finish first-degree university first.' };
  if (S.postgrad.active) return { ok: false, msg: `Already enrolled in ${S.postgrad.active.label}.` };
  if (S.postgrad.completed.some(p => p.tier === tier)) return { ok: false, msg: 'You already hold this after your first degree qualification!' };

  if(!['masters_mba','fellowship_phd'].includes(tier))return {ok:false,msg:'Unknown after your first degree programme.'};
  const isDoc = tier === 'fellowship_phd';
  if(isDoc&&!S.postgrad.completed.some(p=>p.tier==='masters_mba'))return {ok:false,msg:'Complete the master’s qualification first.'};
  const cooldown = postgradCooldownLine(S, tier);
  if (cooldown) return { ok: false, msg: cooldown };
  const quote = localPostgradQuote(S, tier, uniId, subjectId);
  const label = quote.label;
  const totalMonths = quote.totalMonths;
  const feeLocal = quote.fee;
  let paidBy = 'you';
  let partialRest = 0;
  if (funding === 'scholarship') {
    const award = postgradScholarshipAward(S);
    if (!award) return { ok: false, msg: 'No after your first degree scholarship award held. Apply under Scholarships first.' };
    if (award.coverage === 'partial') {
      const rest = Math.round(feeLocal / 2);
      if (S.money.cash < rest) return { ok: false, msg: `Your ${scholarshipName(award, S.year)} pays half. You still need ${formatMoney(rest, S.country)}.` };
      walletMove(S, -rest, `After your first degree signing up: ${label}`, 'career');
      partialRest = rest;
      paidBy = scholarshipName(award, S.year) + ' and you';
    } else paidBy = scholarshipName(award, S.year);
    S.education.awardedScholarship = null;
  } else if (funding === 'family') {
    if (!postgradParentsCanPay(S, tier, quote.uniId, quote.majorId)) return { ok: false, msg: S.player.age > 30 ? 'Your parents no longer pay for study after age 30.' : 'Your parents cannot cover this university fees from their funds.' };
    if (!chargeLivingParents(S, feeLocal)) return { ok: false, msg: 'Your parents cannot cover this university fees from their funds.' };
    paidBy = 'your parents';
  } else if (funding === 'loan') {
    if (S.player.age < 18) return { ok: false, msg: 'Loans open at 18.' };
    if (S.money.loans.some(l => l.narrativeKind === 'student')) return { ok: false, msg: 'Clear your existing student loan before taking another.' };
    const q = narrativeLoanQuote(S, 'student', feeLocal);
    if (!q) return { ok: false, msg: `There is no student-loan product in ${countryNameInSentence(S.country)} in ${S.year}. Pay from cash, family or a scholarship.` };
    S.money.loans.push({ ...q, id: nextId(S, 'narrloan'), label: q.label, country: S.country, narrativeKind: 'student', missedMonths: 0, deferredPostgrad: true, deferredEducation: true,
      deferredPostgradFor: postgradKey({ tier, uniId: quote.uniId, majorId: quote.majorId, startedMonth: S.year * 12 + S.month }) });
    /* The loan is paid straight to the university: the money never touches the player's cash. */
    paidBy = 'a student loan';
  } else {
    if (S.money.cash < feeLocal) return { ok: false, msg: `Need ${formatMoney(feeLocal, S.country)} upfront university fees for ${label}.` };
    walletMove(S, -feeLocal, `After your first degree signing up: ${label}`, 'career');
  }
  if (funding === 'family') recordEducationFeeCharge(S, { amount: feeLocal, payer: 'family', institution: quote.uniName || label, period: label });
  else if (funding === 'scholarship') recordEducationFeeCharge(S, { amount: feeLocal - partialRest, payer: 'scholarship', institution: quote.uniName || label, period: label });
  S.postgrad.active = { tier, label, monthsLeft: totalMonths, totalMonths, feePaid:feeLocal, feeSource: quote.feeSource, country:S.country, paidBy, funding, uniId: quote.uniId, uniName: quote.uniName, city: quote.city, majorId: quote.majorId, startedMonth: S.year * 12 + S.month, elapsedMonths: 0, standing: Math.max(20, Math.min(97, Math.round(S.education.academicSkill ?? 55))), weakYears: 0, milestones: [], extensionFee: quote.extensionFee, correctionsFee: quote.correctionsFee };
  /* Six-lives Slice A: a Sorbonne student lives in Paris, not Toulouse.
     Postgraduate enrolment moves the player to the university's city,
     as first-degree enrolment already did. */
  const moveNote = quote.city && quote.city !== S.city ? ` You moved from ${S.city} to ${quote.city} for university.` : '';
  if (quote.city) S.city = quote.city;
  recordJournal(S, `Enrolled in ${quote.feeLine}. Fees paid by ${paidBy}.${moveNote}`, 'education');
  return { ok: true, msg: `Enrolled in ${label}${partialRest ? ` (partial award: half the fee is covered, you pay ${formatMoney(partialRest, S.country)})` : ''}!` };
}

/* Creator / expert channel. Sponsorship income is priced where the
   audience lives (creatorIncomeTargetLocal, economyEngine), decays in
   the monthly settlement while the channel is silent, and is not
   passive: a post costs time and stress every month it is made. */
/* Weak17-D: one block predicate for the creator buttons and the
   press. Was: the buttons were always live and the handler refused
   after the tap — and it never refused a prisoner, who could post
   monthly from a cell and keep sponsors paying. */
export function creatorPostBlock(S, niche = 'tech_finance') {
  if (!S || S.gameOver) return 'This life is over.';
  if (S.player.age < 16) return 'Available from age 16+.';
  if (S.year < 2006) return 'Online creator & video channels emerged from 2006 onward!';
  if (isInJail(S)) return 'Not available while you are inside.';
  if (niche === 'medical_edu'
      && !(S.education.degrees || []).some(d => ['medicine', 'dentistry', 'pharmacy', 'nursing'].includes(d)))
    return 'Health videos need a health degree (medicine, dentistry, pharmacy or nursing). Sponsors and viewers will not take medical advice from an unqualified channel, and neither will the platform for long.';
  if (S.cooldowns?.[`creator_post_${S.year}_${S.month}`])
    return 'Already published content this month, advance to next month!';
  return '';
}
export function growCreatorOrExpertChannel(S, niche = 'tech_finance') {
  ensureExtendedState(S);
  const block = creatorPostBlock(S, niche);
  if (block) return { ok: false, msg: block };
  const labels = {
    tech_finance: 'Tech, Career & Finance Breakdown Channel',
    medical_edu: 'Health and Wellness Videos Channel',
    architecture_re: 'Real Estate, Architecture & Interiors Channel',
    lifestyle_food: 'Culinary, Travel & Lifestyle Vlog'
  };
  const picked = labels[niche] ? niche : 'tech_finance';
  /* Health-degree gate: creatorPostBlock above (weak15-C rule). */
  /* Weak16-B: the living basket already charges phone/internet, so
     a basic post is possible — but a real device and fast home
     internet are what reach is made of. Without them the upload is
     borrowed, slow and reaches half as far (modelled); a computer,
     tablet or smartphone from Shopping and a broadband subscription
     each lift it. */
  const ownsDevice = (S.inventory || []).some(it =>
    ['laptop', 'tablet', 'desktop'].includes(it.category)
    || (it.category === 'phone'
      && /iphone|galaxy|pixel|oneplus|xiaomi|smartphone|razr\+/i.test(`${it.name || ''}`)));
  const key = `creator_post_${S.year}_${S.month}`;
  S.cooldowns[key] = 999999;
  /* Weak17-D: an old save already past 100,000 followers has had
     its fame moment (or farmed it); mark it awarded before this
     post moves the audience, so no retroactive grant and no
     drop-and-regrow farm. A channel still under the line keeps
     its one genuine crossing. */
  if (S.creatorChannel.fameMilestoneAwarded === undefined)
    S.creatorChannel.fameMilestoneAwarded = (S.creatorChannel.followers || 0) >= 100000;

  /* Weak15-C: changing niche does not carry the audience with it. Was:
     one click relabelled a food vlog as a health channel with every
     follower kept. Modelled: 40% of the audience stays for the person,
     the rest came for the subject and leaves. */
  let nicheNote = '';
  const prevNicheId = S.creatorChannel.nicheId || null;
  if (prevNicheId && prevNicheId !== picked && S.creatorChannel.followers > 0) {
    const lost = Math.round(S.creatorChannel.followers * 0.6);
    S.creatorChannel.followers -= lost;
    nicheNote = ` Changing subject cost you ${lost.toLocaleString()} followers who came for the old videos, not for you.`;
    recordJournal(S, `You changed your channel from ${S.creatorChannel.niche} to ${labels[picked]} and lost ${lost.toLocaleString()} followers who had come for the old subject.`, 'career');
    /* Weak22-D: the sponsor bought the old subject. Changing it
       mid-contract is breach: the contract ends and half a month's
       rate is clawed back as one named charge (civicLife). */
    const breach = breachSponsorContract(S);
    if (breach && breach.clawbackLocal > 0) {
      walletMove(S, -breach.clawbackLocal, 'Sponsor contract breach clawback: channel changed subject mid-contract', 'career');
      nicheNote += ` Your sponsor contract ended with the old subject; ${formatMoney(breach.clawbackLocal, S.country)} was clawed back (modelled).`;
      recordJournal(S, `Your sponsor ended the contract when the channel changed subject mid-term and clawed back ${formatMoney(breach.clawbackLocal, S.country)} (modelled). The sponsor had bought the old subject, not the new one.`, 'career');
    }
  }
  /* Weak22-D: a channel already earning before this post keeps
     the paper it is deemed to hold; stamp it so an annual licence
     can expire. Income this post creates does not grandfather
     itself. */
  ensureCreatorPaper(S, { grandfatherIncome: Number(S.creatorChannel.monthlyIncomeLocal) || 0 });
  S.creatorChannel.nicheId = picked;
  S.creatorChannel.niche = labels[picked];
  const activeHome = S.housing.properties.find(p => p.id === S.housing.currentHomeId);
  const studioMult = (activeHome?.remodeledRooms || []).includes('creator_studio') ? 2.2 : 1.0;
  /* Slice C: an audience is built, not granted. A first post reaches a
     handful of people; growth compounds from the audience already there
     (capped), and a long silence loses followers for a named reason.
     Income is smoothed toward its target, so it cannot collapse from a
     sponsorship month to nothing in one step. */
  const nowIdx = S.year * 12 + S.month;
  const lastIdx = Number(S.creatorChannel.lastPostMonthIndex) || null;
  let churnNote = '';
  if (lastIdx != null && nowIdx - lastIdx > 3 && S.creatorChannel.followers > 0) {
    const silentMonths = nowIdx - lastIdx - 1;
    /* The monthly settlement already decayed the audience for the
       silent months it settled; this catch-up takes only the rest, so
       one silence is never charged twice. */
    const decayedMonths = Math.max(0, (Number(S.creatorChannel.lastDecayMonthIndex) || 0) - (lastIdx + 2));
    const unchargedMonths = Math.max(0, silentMonths - decayedMonths);
    const lost = Math.min(S.creatorChannel.followers, Math.round(S.creatorChannel.followers * Math.min(0.5, 0.05 * unchargedMonths)));
    if (lost > 0) {
      S.creatorChannel.followers -= lost;
      churnNote = ` ${lost.toLocaleString()} followers drifted away during ${silentMonths} quiet month${silentMonths === 1 ? '' : 's'} with no posts.`;
      recordJournal(S, `Your ${S.creatorChannel.niche} lost ${lost.toLocaleString()} followers after ${silentMonths} months with no posts. Sponsors pay for a living audience, not a silent one.`, 'career');
    }
  }
  /* Weak16-B: a real creative hobby (music/art level) and fast home
     internet feed reach; neither is granted by the button alone. */
  const creativeHobby = Math.max(hobbySkillOf(S, 'music'), hobbySkillOf(S, 'art'));
  const quality = (S.player.vitals.smarts * 0.6 + S.player.vitals.looks * 0.3 + (S.skills?.creativity || 40) * 0.5 + creativeHobby * 0.2);
  const baseReach = (8 + quality * 0.35) * (ownsDevice ? 1 : 0.5) * (S.leisureMemberships?.broadband ? 1.15 : 1);
  const audienceBoost = Math.min(4000, S.creatorChannel.followers * 0.06);
  const gain = Math.max(1, Math.round((baseReach + audienceBoost) * studioMult));
  S.creatorChannel.followers += gain;
  S.creatorChannel.posts = (S.creatorChannel.posts || 0) + 1;
  S.creatorChannel.lastPostMonthIndex = nowIdx;
  const targetIncome = creatorIncomeTargetLocal(S);
  const prevIncome = Number(S.creatorChannel.monthlyIncomeLocal) || 0;
  let incomeNote = '';
  /* Weak17-D: sponsors pause under a scandal (reputation below 35,
     modelled) — the target is already 0 there, but the smoothing
     floor below would have kept paying 80% of the old figure to a
     convicted creator. A pause is a pause, not a step-down. */
  if (sponsorsPaused(S)) {
    S.creatorChannel.monthlyIncomeLocal = 0;
    S.creatorChannel.sponsorsPaused = true;
    incomeNote = ' Sponsors are paused while your reputation is below 35; they return when your name recovers.';
  } else if (prevIncome > 0 && targetIncome < prevIncome) {
    const floor = Math.round(prevIncome * 0.8);
    S.creatorChannel.monthlyIncomeLocal = Math.max(targetIncome, floor);
    incomeNote = ` Sponsorship income eased to ${formatMoney(S.creatorChannel.monthlyIncomeLocal, S.country)}/month as the audience shrank; it steps down gradually, not all at once.`;
  } else if (prevIncome > 0 && targetIncome > prevIncome) {
    S.creatorChannel.monthlyIncomeLocal = Math.min(targetIncome, Math.round(prevIncome * 1.25) + 1);
  } else {
    S.creatorChannel.monthlyIncomeLocal = targetIncome;
  }
  if (!sponsorsPaused(S)) S.creatorChannel.sponsorsPaused = false;
  /* Weak22-D: the rate can be real while the money cannot land —
     missing licence or tax registration, or no work rights here.
     Say so on the post instead of letting the figure imply pay. */
  if (!sponsorsPaused(S) && S.creatorChannel.monthlyIncomeLocal > 0) {
    const withhold = sponsorWithholdReason(S);
    if (withhold) incomeNote += ` ${withhold}`;
  }

  /* A post is work: filming, editing, answering comments. It costs
     stress every month, and a full-time job feels it at review time. */
  S.player.vitals.stress = clamp(S.player.vitals.stress + 3);
  if (S.career.employed && S.career.job)
    S.career.job.performance = clamp((S.career.job.performance ?? 70) - 1);

  if (S.creatorChannel.followers >= 25000 && S.creatorChannel.followers - gain < 25000) {
    recordJournal(S, `Your ${S.creatorChannel.niche} crossed 25,000 subscribers, brand sponsorships now bring in ${formatMoney(S.creatorChannel.monthlyIncomeLocal, S.country)}/month!`, 'milestone');
  }
  /* Fame bites as well as pays: at 100,000 followers strangers know
     your face, which lifts your name and costs you privacy. */
  /* Once ever, not once per crossing: dropping the audience (niche
     change, silence) and regrowing across the line farmed +5 a
     cycle. An old save already past the line is treated as awarded
     — no retroactive grant, no farm. */
  if (!S.creatorChannel.fameMilestoneAwarded
      && S.creatorChannel.followers >= 100000 && S.creatorChannel.followers - gain < 100000) {
    S.creatorChannel.fameMilestoneAwarded = true;
    adjustReputation(S, 5);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 5);
    recordJournal(S, `Your ${S.creatorChannel.niche} crossed 100,000 followers. Strangers recognise you now; your name carries further, and so does every mistake.`, 'milestone');
  }
  return {
    ok: true,
    msg: `+${gain.toLocaleString()} followers (${S.creatorChannel.followers.toLocaleString()} total${S.creatorChannel.monthlyIncomeLocal > 0 ? ` · ${formatMoney(S.creatorChannel.monthlyIncomeLocal, S.country)}/mo` : ''}).${nicheNote}${churnNote}${incomeNote} Stress +3.`
  };
}

/* Weak17-D civic actions. Rules and quotes live in civicLife; here
   is the press: charge exactly the quoted campaign cost, record
   the deed, journal it. Voting pays no stat — it is a duty with a
   record, not a reputation farm — and one election is one vote /
   one candidacy, however often the button is pressed. */
export function castVote(S, priority = 'economy') {
  ensureExtendedState(S);
  const block = voteBlock(S);
  if (block) return { ok: false, msg: block };
  const picked = VOTE_PRIORITIES.find(p => p.id === priority) || VOTE_PRIORITIES[0];
  const civic = ensureCivic(S);
  civic.votes.push({ country: S.country, year: S.year, month: S.month, priority: picked.id });
  recordJournal(S, `Voted in the ${S.year} national election in ${countryNameInSentence(S.country)}, with ${picked.label.toLowerCase()} first in mind.`, 'life');
  return { ok: true, msg: `Vote cast in the ${S.year} election. One person, one vote; the next election here is ${S.year + 4}.` };
}

/* Weak22-D: the absentee press. Quote = charge: the postage figure
   on the button is the figure taken, the vote is recorded under
   the home country, and one home election is one vote wherever
   the ballot was posted from. */
export function castAbsenteeVote(S, priority = 'economy') {
  ensureExtendedState(S);
  const q = absenteeQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const picked = VOTE_PRIORITIES.find(p => p.id === priority) || VOTE_PRIORITIES[0];
  walletMove(S, -q.feeLocal, `Absentee ballot postage for ${countryNameInSentence(q.home)}`, 'life');
  const civic = ensureCivic(S);
  civic.votes.push({ country: q.home, year: S.year, month: S.month, priority: picked.id, absentee: true, fromCountry: S.country });
  recordJournal(S, `Posted an absentee ballot for the ${S.year} national election in ${countryNameInSentence(q.home)} from ${countryNameInSentence(S.country)}, with ${picked.label.toLowerCase()} first in mind. Postage and consulate travel cost ${formatMoney(q.feeLocal, S.country)} (modelled).`, 'life');
  return { ok: true, msg: `Absentee ballot posted for the ${S.year} election in ${countryNameInSentence(q.home)}. Postage ${formatMoney(q.feeLocal, S.country)} as quoted; one person, one vote.` };
}

/* Weak22-D: the licence / tax-registration press. Quote = charge,
   the record is per country, and an annual licence carries its
   renewal month on its face. */
export function registerCreatorPaper(S) {
  ensureExtendedState(S);
  ensureCreatorPaper(S);
  const q = creatorPaperQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -q.feeLocal, `Creator ${q.label}`, 'career');
  if (!S.creatorChannel.paper || typeof S.creatorChannel.paper !== 'object'
      || Array.isArray(S.creatorChannel.paper)) S.creatorChannel.paper = {};
  const nowIdx = S.year * 12 + S.month;
  S.creatorChannel.paper[S.country] = {
    kind: q.kind, sinceMonthIndex: nowIdx,
    expiresMonthIndex: q.annual ? nowIdx + 12 : null,
  };
  recordJournal(S, `Registered your ${q.label} in ${countryNameInSentence(S.country)} for ${formatMoney(q.feeLocal, S.country)} (modelled).${q.annual ? ' It runs for a year and then comes up for renewal.' : ' Sponsors can pay the channel here now.'}`, 'career');
  return { ok: true, msg: `${q.label.charAt(0).toUpperCase()}${q.label.slice(1)} registered for ${formatMoney(q.feeLocal, S.country)} as quoted.${q.annual ? ' It runs for a year.' : ''}` };
}

/* Weak25-C: one press for every elected level. Quote = charge at
   every level; the record names the level so service, term limits
   and re-election read it back. Full-time office (mayor and above)
   ends the day job on winning; council service is part-time.
   Losing a re-election for the seat held passes that seat on. */
export function runCampaign(S, levelId = 'council') {
  ensureExtendedState(S);
  const q = campaignQuote(S, levelId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const spec = officeLevelOf(q.level);
  /* Quote = charge: the figure on the button is the figure taken. */
  walletMove(S, -q.costLocal, `${spec.label.charAt(0).toUpperCase()}${spec.label.slice(1)} campaign in ${S.city}`, 'life');
  const civic = ensureCivic(S);
  const heldBefore = civic.office;
  const won = chance(S, q.winChance);
  civic.campaigns.push({ country: S.country, year: S.year, month: S.month, level: spec.id, costLocal: q.costLocal, won });
  const stress = { council: 8, mayor: 12, regional: 16, national: 20 }[spec.id];
  S.player.vitals.stress = clamp(S.player.vitals.stress + stress);
  /* Campaigning takes evenings a job feels, like a creator post. */
  if (S.career.employed && S.career.job)
    S.career.job.performance = clamp((S.career.job.performance ?? 70) - 3);
  if (won) {
    if (heldBefore) vacateOfficeRecord(S); /* prior term's pension is stamped, not dropped */
    const leftJob = spec.fullTime && !!(S.career.employed && S.career.job);
    if (leftJob) { S.career.employed = false; S.career.job = null; }
    civic.office = {
      country: S.country, city: S.city, level: spec.id,
      sinceYear: S.year, sinceMonth: S.month,
      sinceMonthIndex: S.year * 12 + S.month,
      allowanceLocal: q.allowanceLocal,
      termEndsMonthIndex: (S.year + spec.termYears) * 12 + S.month,
    };
    adjustReputation(S, spec.id === 'council' ? 2 : 4);
    if (spec.id === 'council') {
      recordJournal(S, `Won a seat on the local council in ${S.city} after a campaign that cost ${formatMoney(q.costLocal, S.country)} (modelled). The seat pays ${formatMoney(q.allowanceLocal, S.country)} a month for the term.`, 'milestone');
      return { ok: true, msg: `You won the council seat in ${S.city}. Campaign cost ${formatMoney(q.costLocal, S.country)} as quoted; allowance ${formatMoney(q.allowanceLocal, S.country)}/month for the term. Stress +${stress}.` };
    }
    recordJournal(S, `Won ${spec.seat} in ${countryNameInSentence(S.country)} after a campaign that cost ${formatMoney(q.costLocal, S.country)} (modelled). The office pays ${formatMoney(q.allowanceLocal, S.country)} a month for the ${spec.termYears}-year term${spec.maxTerms ? `, and the modelled limit is ${spec.maxTerms} terms` : ''}.${leftJob ? ' It is full-time work, so the day job ended with the win.' : ''}`, 'milestone');
    return { ok: true, msg: `You won ${spec.seat}. Campaign cost ${formatMoney(q.costLocal, S.country)} as quoted; pay ${formatMoney(q.allowanceLocal, S.country)}/month for the ${spec.termYears}-year term.${leftJob ? ' The day job ended: the office is full-time.' : ''} Stress +${stress}.` };
  }
  const lostSeat = heldBefore && heldBefore.country === S.country
    && officeLevelIdOf(heldBefore) === spec.id;
  if (lostSeat) vacateOfficeRecord(S); /* the finished term still earns its pension */
  if (spec.id === 'council') {
    recordJournal(S, `Stood for the local council in ${S.city} and lost. The campaign cost ${formatMoney(q.costLocal, S.country)} (modelled), and the name is known a little better for having stood.${lostSeat ? ' The seat you held passes to the winner.' : ''}`, 'life');
    return { ok: true, msg: `You stood and lost. The campaign cost ${formatMoney(q.costLocal, S.country)} as quoted, and the next election here is ${S.year + 4}.${lostSeat ? ' The seat you held passes to the winner.' : ''} Stress +${stress}.` };
  }
  recordJournal(S, `Stood for ${spec.seat} in ${countryNameInSentence(S.country)} and lost. The campaign cost ${formatMoney(q.costLocal, S.country)} (modelled).${lostSeat ? ' The seat you held passes to the winner.' : ''}`, 'life');
  return { ok: true, msg: `You stood for ${spec.seat} and lost. The campaign cost ${formatMoney(q.costLocal, S.country)} as quoted, and the next modelled election here is ${S.year + 4}.${lostSeat ? ' The seat you held passes to the winner.' : ''} Stress +${stress}.` };
}
export function runLocalCampaign(S) { return runCampaign(S, 'council'); }

/* Weak25-C: resigning is a choice with a record, not a vanished
   seat. Two years served at mayor level or above keeps the
   modelled pension; less, or council service, earns none. */
export function resignOffice(S) {
  ensureExtendedState(S);
  const left = resignOfficeRecord(S);
  if (!left) return { ok: false, msg: 'You hold no elected office to resign.' };
  const spec = officeLevelOf(officeLevelIdOf(left.office));
  const pensionLine = left.pensionLocal > 0
    ? ` A former-office pension of ${formatMoney(left.pensionLocal, left.office.country)} a month follows while you live there (modelled).`
    : '';
  recordJournal(S, `Resigned ${spec.seat} in ${countryNameInSentence(left.office.country)} after ${left.monthsServed} month${left.monthsServed === 1 ? '' : 's'} in office.${pensionLine}`, 'life');
  return { ok: true, msg: `You resigned ${spec.seat} after ${left.monthsServed} month${left.monthsServed === 1 ? '' : 's'}.${pensionLine}` };
}

export const PET_CATALOG = [
  { id: 'cat_mau', label: 'Egyptian Mau / Shirazi Cat', usd: 140, upkeepUsd: 22, hap: 7 },
  { id: 'dog_golden', label: 'Golden Retriever', usd: 650, upkeepUsd: 48, hap: 9 },
  { id: 'dog_shepherd', label: 'German Shepherd Guard Dog', usd: 780, upkeepUsd: 55, hap: 8 },
  { id: 'bird_parrot', label: 'African Grey Talking Parrot', usd: 480, upkeepUsd: 18, hap: 6 },
  { id: 'horse_arabian', label: 'Purebred Arabian Horse (Stabled)', usd: 14500, upkeepUsd: 380, hap: 15 },
  { id: 'falcon_saker', label: 'Peregrine / Saker Falcon', usd: 6800, upkeepUsd: 190, hap: 12 }
];
/* Four-lives Slice A: the pet shelf speaks the local language. An
   Egyptian Mau is the cat in Egypt; elsewhere it is a cat. A falcon
   is a Gulf bird, not a Chicago pet. Names follow the country too:
   no Faris the cat in Ohio. */
export function petCatalogFor(S) {
  const arab = ['egy', 'sau', 'uae'].includes(S.country);
  return PET_CATALOG
    .filter(p => p.id !== 'falcon_saker' || arab)
    .map(p => p.id === 'cat_mau' && S.country !== 'egy'
      ? { ...p, label: 'Domestic Cat' }
      : p.id === 'horse_arabian' && !arab
        ? { ...p, label: 'Horse (Stabled)' }
        : p);
}
export function petNamesFor(S) {
  if (['egy', 'sau', 'uae'].includes(S.country))
    return ['Sultan', 'Luna', 'Zaki', 'Simba', 'Noor', 'Bella', 'Faris', 'Milo'];
  return ['Luna', 'Milo', 'Bella', 'Max', 'Ruby', 'Oliver', 'Daisy', 'Leo'];
}

/* v321 GAME DESIGN: a new animal lifts the household less when the home
   already has animals: 1st pet the full boost, 2nd half, 3rd and 4th a
   quarter (at least 1). Stress relief steps down with it: -8/-4/-2/-2.
   Numbers are a game call, not a study. One rule, read by both the
   adoption itself and the catalogue's boost preview. */
export function petAdoptionBoost(S, spec) {
  const nth = (S.pets || []).length;
  const dim = nth === 0 ? 1 : nth === 1 ? 0.5 : 0.25;
  return { nth, dim, hapBoost: Math.max(1, Math.round(spec.hap * dim)), stressRelief: [8, 4, 2, 2][Math.min(nth, 3)] };
}

export function adoptCompanionPet(S, petId, customName = '') {
  ensureExtendedState(S);
  const spec = petCatalogFor(S).find(p => p.id === petId);
  if (!spec) return { ok: false, msg: 'Pet species unavailable.' };
  /* The button has always locked under 18 (the family decides about a
     pet in their home); the engine now refuses the same way. */
  if (S.player.age < 18) return { ok: false, msg: 'Adopt your own pet from 18. Until then the family decides about a pet in their home.' };
  /* Weak23-C: an animal needs a home and a person in it. Adoption
     went through in a prison cell, on the street and into a care
     home, and the upkeep and happiness ran as if nothing differed. */
  if (isInJail(S)) return { ok: false, msg: 'You cannot adopt an animal while you are inside. The shelter will still be there when you are out.' };
  if (['homeless', 'street', 'none'].includes(String(S.housing?.mode || ''))) return { ok: false, msg: 'You have no home to bring an animal to. Get housed first, then adopt.' };
  if (S.oldAgeCare?.kind === 'care_home') return { ok: false, msg: 'The care home does not take residents\' pets. An animal already with family at home stays theirs to care for.' };
  if (S.pets.length >= 4) return { ok: false, msg: 'Your household already cares for 4 animals.' };
  /* Weak20-D: a surrendered animal is on the shelter's record. Adopting
     again at once would turn rehoming into a free swap; the modelled
     three-month wait is named, and no money ever comes back. */
  if ((S.petRehomeWaitUntilTurn || 0) > S.turn) return { ok: false, msg: 'You surrendered an animal recently. The shelter asks you to wait three months before adopting again.' };

  const cost = Math.round(convertCurrency(spec.usd, 'usa', S.country, S.year));
  if (S.money.cash < cost) return { ok: false, msg: `Need ${formatMoney(cost, S.country)} adoption & vet setup fee.` };

  { const paid = purchase(S, cost, `Adopted ${spec.label}`, 'cash', { category: 'lifestyle' }); if (!paid.ok) return paid; }
  /* v321: computed BEFORE the push, from the animals already home. */
  const { nth, dim, hapBoost, stressRelief } = petAdoptionBoost(S, spec);
  const petName = (customName && customName.trim()) || pick(S, petNamesFor(S));
  S.pets.push({
    id: nextId(S, 'pet'),
    specId: spec.id,
    name: petName.charAt(0).toUpperCase() + petName.slice(1),
    species: spec.label,
    upkeepUsd: spec.upkeepUsd,
    adoptedYear: S.year, adoptedMonth: S.month || 1, adoptedAgeYears: 1,
    /* v2.12 W5 — pets now carry their own condition (older saves lack it;
       petStats() fills the defaults). */
    health: 80, happiness: 75, obedience: 45
  });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + hapBoost);
  S.player.vitals.stress = clamp(S.player.vitals.stress - stressRelief);
  recordJournal(S, `Welcomed ${petName} (${spec.label}) into your home!`, 'life');
  return { ok: true, msg: `Adopted ${petName} (${spec.label})!${dim < 1 ? ` A smaller lift than your first. The house already has ${nth === 1 ? 'an animal' : nth + ' animals'}.` : ''}` };
}

/* ============================================================================
   v2.12 W5 — Pets verbs (item 6). The audit counted ONE verb on this
   screen (adopt-pet, 5x). These four are DISTINCT data-actions; each moves
   a number on the pet record (health / happiness / obedience) or money.
   No vet price table exists in the game data, so the vet visit is a plain
   visit with a real price (scaled to the animal's upkeep) and a real effect.
   ========================================================================== */
/* Pet condition, with defaults for pets adopted before v2.12. */
/* Pets age on the record and die at their species' span. Old saves age
   from adoptedYear; a dead pet leaves the active list, its upkeep and
   its verbs with it, and the journal says so once. */
/* A home lived in for years is not pristine and empty: condition wears
   with residence and the basic rooms carry lived-in furniture on the
   record (no resale value is invented for it). Only the current home,
   only after two years there. */
export function saneHomeAfterResidence(S) {
  const home = (S.housing?.properties || []).find(p => p.id === S.housing?.currentHomeId);
  if (!home) return null;
  home.conditionPct = clamp(Number(home.conditionPct ?? 100), 0, 100);
  const since = Number(home.movedInYear || home.purchaseYear || home.boughtYear || 0);
  const years = since > 0 ? Math.max(0, (Number(S.year) || 0) - since) : 0;
  if (years >= 2) {
    if (home.conditionPct >= 98) home.conditionPct = Math.max(72, 100 - 2 * years);
    const furnishedCount = Object.values(home.furnishedRooms || {}).filter(Boolean).length;
    if (!furnishedCount) {
      home.furnishedRooms = { ...(home.furnishedRooms || {}), living: 'Basic, lived-in', bedroom: 'Basic, lived-in', kitchen: 'Basic, lived-in' };
      home.furnishedBasicsYear = S.year;
    }
    if (home.conditionPct < 40 && home.conditionNoteYear !== S.year) {
      home.conditionNoteYear = S.year;
      recordJournal(S, `${home.name} is worn down to ${Math.round(home.conditionPct)}% condition after years of living there. Repairs on the Real Estate tab bring it back; left alone it keeps wearing.`, 'housing');
    }
  }
  return home;
}

/* Old-age care: a real choice with a monthly price, not a thin text.
   Family care needs family in the country; a home carer comes to you;
   a care home is full board. Charged monthly, lapses honestly when
   the money runs out, and the record says which you chose. */
/* Weak20-D: a family carer is a person, not a free flag. Capacity is
   modelled from the carer's own age and health: full daily care under
   75 with health at least 50; part care at 75-84 or health 35-49,
   topped up by paid visits; no daily care at 85+ or health under 35,
   when the would-be carer needs care themselves. Modelled shares,
   labelled as modelled wherever the price is printed. */
export function familyCarerCapacity(person) {
  const age = Number(person?.age) || 0;
  const health = Number(person?.vitals?.health ?? person?.health ?? 70);
  if (!person?.alive || age < 18) return { level: 'none', age, health, reason: 'not an adult who can give daily care' };
  if (age >= 85 || health < 35) return { level: 'none', age, health, reason: `at ${age} with health ${Math.round(health)}% they need care themselves` };
  if (age >= 75 || health < 50) return { level: 'part', age, health, reason: `at ${age} with health ${Math.round(health)}% they can help part of the day` };
  return { level: 'full', age, health, reason: `at ${age} with health ${Math.round(health)}% they can help daily` };
}
function careBreakdown(monthly, shares) {
  let left = monthly;
  return shares.map(([label, share], i) => {
    const amount = i === shares.length - 1 ? left : Math.round(monthly * share);
    left -= amount;
    return { label, amount };
  });
}
export function oldAgeCareQuote(S) {
  const rent = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year);
  const homeCarerMonthly = Math.round(rent * 0.8);
  const careHomeMonthly = Math.round(rent * 1.6);
  const candidates = [...(S.relations.spouseIds || []), ...(S.relations.childIds || []), ...(S.relations.siblingIds || [])]
    .map(id => S.people?.[id])
    .filter(x => x?.alive && x.age >= 18 && (x.residenceCountry || S.country) === S.country)
    /* Weak23-C: a separated spouse is not daily care. The basket and
       the IVF door already exclude a separated spouse; the care quote
       offered one free, at full capacity, for ever. The block is
       named, not hidden, so the card can say why. */
    .map(x => ({ person: x, capacity: x.relationshipProgress?.stage === 'separated'
      ? { level: 'none', age: x.age, health: Number(x.vitals?.health ?? 70), reason: 'you are separated, so daily care from them is not on offer' }
      : familyCarerCapacity(x) }));
  const able = candidates.filter(c => c.capacity.level !== 'none')
    .sort((a, b) => (a.capacity.level === 'full' ? 0 : 1) - (b.capacity.level === 'full' ? 0 : 1))[0];
  const blocked = !able && candidates.length ? candidates[0] : null;
  /* Part capacity is topped up by paid visits at a modelled 40% of the
     home-carer price; the quote is the charge, month by month. */
  const topUp = able?.capacity.level === 'part' ? Math.round(homeCarerMonthly * 0.4) : 0;
  return {
    /* Weak14-A: the poor-health route is for an adult. A child with
       health under 40 was offered a care home and a home carer. */
    eligible: S.player.age >= 65 || (S.player.age >= 18 && (S.player.vitals?.health ?? 100) < 40),
    basis: 'modelled',
    basisLabel: 'Modelled from the local standard rent, not a sourced care price.',
    family: able ? {
      personId: able.person.id, name: able.person.firstName, monthly: topUp,
      capacity: able.capacity.level, capacityReason: able.capacity.reason,
      breakdown: topUp > 0 ? [{ label: 'Paid visits topping up family care', amount: topUp }] : [],
      basis: 'modelled'
    } : null,
    familyBlocked: blocked ? { personId: blocked.person.id, name: blocked.person.firstName, reason: blocked.capacity.reason } : null,
    homeCarer: {
      monthly: homeCarerMonthly, basis: 'modelled',
      breakdown: careBreakdown(homeCarerMonthly, [['Daily carer visits', 0.7], ['Carer travel', 0.15], ['Agency and cover', 0.15]])
    },
    careHome: {
      monthly: careHomeMonthly, basis: 'modelled',
      breakdown: careBreakdown(careHomeMonthly, [['Room', 0.45], ['Meals', 0.25], ['Nursing and care', 0.2], ['Utilities and laundry', 0.1]]),
      replacesHomeBasket: true
    }
  };
}
function careBreakdownWords(S, breakdown) {
  return (breakdown || []).map(p => `${p.label} ${formatMoney(p.amount, S.country)}`).join(', ');
}
/* Weak23-C: family actually living in the home, the same shape the
   settlement's rent rule reads — a spouse who is not separated, an
   adult child resident, or minor children eating here. */
function familyAtHome(S) {
  const spouseHome = (S.relations?.spouseIds || [])
    .map(id => S.people?.[id])
    .some(sp => sp && sp.alive && sp.relationshipProgress?.stage !== 'separated' && sp.residenceCountry === S.country);
  return spouseHome || residentAdultChildren(S).length > 0 || childFoodEquivalent(S) > 0;
}
export function chooseOldAgeCare(S, kind) {
  const q = oldAgeCareQuote(S);
  if (!q.eligible) return { ok: false, msg: 'Care plans open at 65, or sooner for an adult whose health falls below 40%.' };
  /* Weak23-C: no care arrangement is chosen from a cell, a home carer
     needs a home to come to, and a pet cannot be left alone in the
     empty house when its person moves into a care home — rehome it
     first, or family at home keep it. Ending care stays open. */
  if (kind !== 'none' && isInJail(S)) return { ok: false, msg: 'Care arrangements wait until you are out. Inside, the prison houses and feeds you.' };
  if (kind === 'home_carer' && ['homeless', 'street', 'none'].includes(String(S.housing?.mode || '')))
    return { ok: false, msg: 'A home carer comes to a home, and you have none just now. Choose family care or a care home.' };
  if (kind === 'care_home' && (S.pets || []).length && !familyAtHome(S)) {
    const names = S.pets.map(p => p.name).join(', ');
    return { ok: false, msg: `${names} cannot come to the care home and nobody is at home to care for ${S.pets.length === 1 ? 'the animal' : 'them'}. Rehome ${S.pets.length === 1 ? 'the animal' : 'them'} via the shelter first, on the Pets screen.` };
  }
  if (kind === 'none') {
    /* Weak14-A: ending care that does not exist journalled a change
       that never happened, as often as it was pressed. */
    if (!S.oldAgeCare) return { ok: false, msg: 'No care arrangement to end.' };
    S.oldAgeCare = null;
    recordJournal(S, 'You ended your care arrangement and manage on your own again.', 'health');
    return { ok: true, msg: 'Care arrangement ended.' };
  }
  if (kind === 'family' && !q.family) return { ok: false, msg: q.familyBlocked
    ? `${q.familyBlocked.name} cannot give daily care: ${q.familyBlocked.reason}. Choose a home carer or a care home.`
    : 'No adult spouse, child or sibling lives in this country to care for you.' };
  const monthly = kind === 'family' ? q.family.monthly : kind === 'home_carer' ? q.homeCarer.monthly : kind === 'care_home' ? q.careHome.monthly : null;
  if (monthly == null) return { ok: false, msg: 'Choose family care, a home carer, or a care home.' };
  /* Choosing the arrangement already running is not a new arrangement:
     no fresh journal line and the start date stands. */
  if (S.oldAgeCare?.kind === kind && (kind !== 'family' || S.oldAgeCare.carerId === q.family.personId)) {
    return { ok: true, msg: 'That care is already arranged.' };
  }
  if (monthly > 0 && S.money.cash < monthly) return { ok: false, msg: `That care costs ${formatMoney(monthly, S.country)} a month. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  const chosen = kind === 'family' ? q.family : kind === 'home_carer' ? q.homeCarer : q.careHome;
  S.oldAgeCare = { kind, monthly, sinceYear: S.year, sinceMonth: S.month, priceYear: S.year, carerId: kind === 'family' ? q.family.personId : null, capacity: kind === 'family' ? q.family.capacity : null, breakdown: chosen.breakdown, basis: 'modelled' };
  /* Weak21-D: the funding gap is named when care is chosen, not
     discovered when the bill lapses: pension after tax against the
     care price, and how many months liquid money covers the gap. */
  const funding = careFundingQuote(S, monthly);
  recordJournal(S, kind === 'family'
    ? (monthly > 0
      ? `${q.family.name} helps part of the day (${q.family.capacityReason}); paid visits top it up for ${formatMoney(monthly, S.country)} a month, modelled.`
      : `${q.family.name} now looks in on you every day and helps with meals, medicine and appointments (${q.family.capacityReason}).`)
    : kind === 'home_carer'
    ? `A home carer now comes daily, ${formatMoney(monthly, S.country)} a month (${careBreakdownWords(S, chosen.breakdown)}; modelled), so you can stay in your own home.`
    : `You moved into a care home, ${formatMoney(monthly, S.country)} a month (${careBreakdownWords(S, chosen.breakdown)}; modelled). The fee replaces your own rent, food and utilities while you live there alone; family still at home keep their own costs. ${funding.words}`, 'health');
  return { ok: true, msg: 'Care arranged.' };
}
export function tickOldAgeCareMonthly(S) {
  const care = S.oldAgeCare;
  if (!care) return;
  /* Weak23-C: inside, the state houses and feeds you. The care fee
     and the family visits pause rather than billing full board on
     top of a cell; the arrangement stands and resumes on release.
     Journalled once per spell inside. */
  if (isInJail(S)) {
    if (!care.jailPaused) {
      care.jailPaused = true;
      recordJournal(S, 'Your care arrangement is paused while you are inside, so no care fee is charged. It resumes when you are out.', 'health');
    }
    return;
  }
  care.jailPaused = false;
  if (care.kind === 'family') {
    const carer = S.people?.[care.carerId];
    if (!carer?.alive) {
      S.oldAgeCare = null;
      recordJournal(S, 'Your family carer is gone, so the daily care has ended. Choose a new arrangement on the Medical tab.', 'health');
      return;
    }
    /* Weak14-A: daily family care needs the carer in this country,
       the same rule the quote used to offer it. A carer who moved
       abroad kept caring daily, free, for ever. */
    if ((carer.residenceCountry || S.country) !== S.country) {
      S.oldAgeCare = null;
      recordJournal(S, `${carer.firstName || 'Your family carer'} no longer lives in this country, so the daily family care has ended. Choose a new arrangement on the Medical tab.`, 'health');
      return;
    }
    /* Weak23-C: separation ends daily care from that spouse, the same
       rule the quote now uses to offer it. */
    if (carer.relationshipProgress?.stage === 'separated') {
      S.oldAgeCare = null;
      recordJournal(S, `You and ${carer.firstName || 'your spouse'} are separated, so the daily family care has ended. Choose a new arrangement on the Medical tab.`, 'health');
      return;
    }
    /* Weak20-D: capacity is re-read every month. A carer who turns 85
       or whose health falls under 35 stops being daily care; a carer
       who slips to part capacity is topped up at the quoted modelled
       price, and the arrangement lapses if that top-up cannot be paid. */
    const capacity = familyCarerCapacity(carer);
    if (capacity.level === 'none') {
      S.oldAgeCare = null;
      recordJournal(S, `${carer.firstName || 'Your family carer'} can no longer give daily care (${capacity.reason}), so the family care has ended. Choose a new arrangement on the Medical tab.`, 'health');
      return;
    }
    const q = oldAgeCareQuote(S);
    const topUp = capacity.level === 'part' ? Math.round(q.homeCarer.monthly * 0.4) : 0;
    const topUpSplit = careFundingSplit(S, topUp); /* Weak27-D: state/policy shares are not the player's cash */
    if (topUpSplit.youPay > 0 && S.money.cash < topUpSplit.youPay) {
      S.oldAgeCare = null;
      recordJournal(S, `The paid visits topping up ${carer.firstName || 'family'} care cost ${formatMoney(topUp, S.country)} a month and could not be paid, so the arrangement ended.`, 'health');
      return;
    }
    if (care.capacity !== capacity.level || care.monthly !== topUp) {
      care.capacity = capacity.level;
      care.monthly = topUp;
      care.breakdown = topUp > 0 ? [{ label: 'Paid visits topping up family care', amount: topUp }] : [];
      recordJournal(S, topUp > 0
        ? `${carer.firstName || 'Your family carer'} can now help only part of the day (${capacity.reason}); paid visits top it up for ${formatMoney(topUp, S.country)} a month, modelled.`
        : `${carer.firstName || 'Your family carer'} can give full daily care again (${capacity.reason}), so the paid top-up has ended.`, 'health');
    }
    if (topUpSplit.youPay > 0) walletMove(S, -topUpSplit.youPay, 'Paid visits topping up family care', 'health');
    recordCareFundingMonth(S, topUpSplit); /* Weak31-B: family top-up / deferred accrual, once */
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 1);
    return;
  }
  /* Weak14-A: the price follows the quote. It was frozen at the year
     care was chosen, so a home carer quoted at 1,288 a month in 2036
     still charged the 2026 price of 1,056. Each January the bill is
     repriced from the same quote the card prints, and the change is
     journalled. An old save with no price year takes this year as
     its baseline, like the pension, and reprices next January. */
  if (care.priceYear == null) care.priceYear = S.year;
  else if (S.month === 1 && care.priceYear < S.year) {
    const q = oldAgeCareQuote(S);
    const fresh = care.kind === 'care_home' ? q.careHome.monthly : q.homeCarer.monthly;
    care.priceYear = S.year;
    if (fresh > 0 && fresh !== care.monthly) {
      care.monthly = fresh;
      care.breakdown = (care.kind === 'care_home' ? q.careHome : q.homeCarer).breakdown;
      recordJournal(S, `The ${care.kind === 'care_home' ? 'care home' : 'home carer'} now costs ${formatMoney(fresh, S.country)} a month.`, 'health');
    }
  }
  const monthly = Math.max(0, Number(care.monthly) || 0);
  const split = careFundingSplit(S, monthly); /* Weak27-D: claimed state share and LTC policy pay their parts; unclaimed, youPay is the whole quoted price as before */
  if (split.youPay > 0 && S.money.cash < split.youPay) {
    S.oldAgeCare = null;
    recordJournal(S, `The ${care.kind === 'care_home' ? 'care home' : 'home carer'} bill of ${formatMoney(monthly, S.country)} could not be paid, so the arrangement ended.`, 'health');
    return;
  }
  if (split.youPay > 0) walletMove(S, -split.youPay, care.kind === 'care_home' ? 'Care home, room meals and nursing' : 'Home carer, daily visits', 'health');
  recordCareFundingMonth(S, split); /* Weak31-B: family top-up / deferred accrual, once */
  S.player.vitals.health = clamp(S.player.vitals.health + 1);
  S.player.vitals.stress = clamp(S.player.vitals.stress - 1);
}

export function tickPetsYearly(S) {
  if (!Array.isArray(S.pets) || !S.pets.length) return;
  const survivors = [];
  for (const pt of S.pets) {
    petStats(pt);
    /* A pet with no adoptedYear was immortal (age never moved). Age it
       from when this record first saw it, at a grown animal's age. */
    if (!pt.adoptedYear) { pt.adoptedYear = S.year; if (pt.adoptedAgeYears == null) pt.adoptedAgeYears = 5; }
    const age = petAgeYears(S, pt);
    const span = petLifespanYears(pt);
    if (pt.lastAgedYear !== S.year) {
      pt.lastAgedYear = S.year;
      if (age >= span - 2) pt.health = clamp(pt.health - 12);
      else if (age >= span / 2) pt.health = clamp(pt.health - 4);
    }
    if (age >= span || pt.health <= 0) {
      const ageWhole = Math.floor(age);
      S.petMemorials = [...(S.petMemorials || []), { name: pt.name, species: pt.species, adoptedYear: pt.adoptedYear, diedYear: S.year, diedMonth: S.month || null, ageYears: ageWhole, cause: pt.health <= 0 && age < span ? 'ill health' : 'old age' }];
      recordJournal(S, `${pt.name} died this year, aged about ${ageWhole}. ${pt.name} had been with you since ${pt.adoptedYear}.`, 'family');
      S.player.vitals.happiness = clamp(S.player.vitals.happiness - 6);
      continue;
    }
    survivors.push(pt);
  }
  S.pets = survivors;
}
export function petStats(pt) {
  if (pt.health == null) pt.health = 80;
  if (pt.happiness == null) pt.happiness = 75;
  if (pt.obedience == null) pt.obedience = 45;
  return pt;
}
export function petFeedCostLocal(S, pt) {
  return Math.max(5, Math.round(eraUsdCost((pt.upkeepUsd || 25) * 0.25, S.country, S.year)));
}
export function petVetCostLocal(S, pt) {
  return Math.max(10, Math.round(eraUsdCost(30 + (pt.upkeepUsd || 25) * 0.5, S.country, S.year)));
}
function findPet(S, petId) {
  return (S.pets || []).find(p => p.id === petId || p.specId === petId);
}
function petOncePerTurn(S, key, pt) {
  if (!S.cooldowns) S.cooldowns = {};
  if ((S.cooldowns[key] || 0) > S.turn) return `${pt.name} already had your full attention this month.`;
  S.cooldowns[key] = S.turn + 1;
  return null;
}

/* Feed: a small money cost, health and happiness up. */
export function feedPet(S, petId) {
  const pt = findPet(S, petId);
  if (!pt) return { ok: false, msg: 'Pet not found.' };
  petStats(pt);
  const cost = petFeedCostLocal(S, pt);
  if (S.money.cash < cost) return { ok: false, msg: `Feeding ${pt.name} costs ${formatMoney(cost, S.country)}. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  const usedFeed = petOncePerTurn(S, `pet_feed_${pt.id}`, pt);
  if (usedFeed) return { ok: false, msg: usedFeed };
  walletMove(S, -cost, `Fed ${pt.name} (${pt.species})`, 'lifestyle');
  pt.health = clamp(pt.health + 6);
  pt.happiness = clamp(pt.happiness + 4);
  recordJournal(S, `Fed ${pt.name} properly, good food, fresh water, a full belly.`, 'life');
  return { ok: true, msg: `Fed ${pt.name} (+6 Health, +4 Happiness)!` };
}

/* Play: happiness up for the pet and for you. Free, once per month. */
export function playWithPet(S, petId) {
  const pt = findPet(S, petId);
  if (!pt) return { ok: false, msg: 'Pet not found.' };
  petStats(pt);
  const used = petOncePerTurn(S, `pet_play_${pt.id}`, pt);
  if (used) return { ok: false, msg: used };
  pt.happiness = clamp(pt.happiness + 8);
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 3);
  S.player.vitals.stress = clamp(S.player.vitals.stress - 3);
  recordJournal(S, `Played with ${pt.name} until you were both tired out. Fetch, fuss, and a happy animal.`, 'life');
  return { ok: true, msg: `Played with ${pt.name} (+8 Happiness)!` };
}

/* Train: obedience up. A horse learns the stable routine, a parrot learns
   words, a dog learns to heel — the same verb, the animal's own record. */
export function trainPet(S, petId) {
  const pt = findPet(S, petId);
  if (!pt) return { ok: false, msg: 'Pet not found.' };
  petStats(pt);
  const used = petOncePerTurn(S, `pet_train_${pt.id}`, pt);
  if (used) return { ok: false, msg: used };
  pt.obedience = clamp(pt.obedience + 8);
  pt.happiness = clamp(pt.happiness + 2);
  recordJournal(S, `Trained with ${pt.name}, patient repetition, a treat for every step done right (+8 Obedience).`, 'life');
  return { ok: true, msg: `Trained ${pt.name} (+8 Obedience)!` };
}

/* Take to the vet: a real price, health up a lot. Refused, with a reason,
   when the animal is already in perfect health. */
export function takePetToVet(S, petId) {
  const pt = findPet(S, petId);
  if (!pt) return { ok: false, msg: 'Pet not found.' };
  petStats(pt);
  if (pt.health >= 95) return { ok: false, msg: `${pt.name} is in perfect health. No vet visit needed.` };
  const cost = petVetCostLocal(S, pt);
  /* Weak29-C: the pet policy's claim is quoted off this bill before
     money moves, so the player needs only their own share in cash
     (the home-repair shape) and the settlement pays the quote. A
     refused claim — waiting period, claims used up — is named in
     the message, never silently dropped. */
  const claimQ = petPolicy(pt) ? petInsuranceClaimQuote(S, pt, cost) : null;
  const claimPays = claimQ?.ok ? claimQ.payout : 0;
  if (S.money.cash < cost - claimPays) return { ok: false, msg: `A vet visit for ${pt.name} costs ${formatMoney(cost, S.country)}${claimPays ? `, ${formatMoney(cost - claimPays, S.country)} of it yours after the pet insurance claim` : ''}. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  const usedVet = petOncePerTurn(S, `pet_vet_${pt.id}`, pt);
  if (usedVet) return { ok: false, msg: usedVet };
  walletMove(S, -cost, `Vet visit for ${pt.name} (${pt.species})`, 'health');
  pt.lastVetBill = { idx: S.year * 12 + S.month, amount: cost, claimed: false };
  const claim = petPolicy(pt) ? claimPetInsurance(S, pt) : null;
  pt.health = clamp(pt.health + 20);
  pt.happiness = clamp(pt.happiness + 3);
  recordJournal(S, `Took ${pt.name} to the vet, checkup, treatment, and a clean bill of health (${formatMoney(cost, S.country)}).`, 'health');
  return { ok: true, msg: `Vet visit for ${pt.name} (+20 Health)!${claim ? ` ${claim.msg}` : ''}` };
}

/* Weak20-D: rehoming/surrender. There was no way to give an animal
   up, so upkeep ran until the pet died. The shelter fee is modelled
   from the animal's upkeep, quoted on the button and charged exactly;
   no money ever comes back, and adoption waits three months after a
   surrender, so adopt-surrender cannot farm the adoption lift. */
export function petRehomeQuote(S, pt) {
  const fee = Math.max(10, Math.round(eraUsdCost(40 + (pt?.upkeepUsd || 25) * 1.5, S.country, S.year)));
  return { fee, basis: 'modelled', basisLabel: 'Modelled shelter surrender fee from the animal\'s upkeep, not a sourced price.' };
}
export function rehomePet(S, petId) {
  ensureExtendedState(S);
  const pt = findPet(S, petId);
  if (!pt) return { ok: false, msg: 'Pet not found.' };
  if (S.player.age < 18) return { ok: false, msg: 'The family decides about a pet in their home until you are 18.' };
  const { fee } = petRehomeQuote(S, pt);
  if (S.money.cash < fee) return { ok: false, msg: `The shelter surrender fee for ${pt.name} is ${formatMoney(fee, S.country)}. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  walletMove(S, -fee, `Shelter surrender fee for ${pt.name} (${pt.species})`, 'lifestyle');
  S.pets = (S.pets || []).filter(p => p !== pt);
  S.petRehomings = [...(S.petRehomings || []), { name: pt.name, species: pt.species, adoptedYear: pt.adoptedYear || null, surrenderedYear: S.year, surrenderedMonth: S.month || null, fee }];
  S.petRehomeWaitUntilTurn = S.turn + 3;
  S.player.vitals.happiness = clamp(S.player.vitals.happiness - 4);
  S.player.vitals.stress = clamp(S.player.vitals.stress + 3);
  recordJournal(S, `You surrendered ${pt.name} (${pt.species}) to the shelter and paid the ${formatMoney(fee, S.country)} surrender fee, modelled. ${pt.name} will be rehomed; the upkeep stops and no money comes back.`, 'family');
  return { ok: true, msg: `${pt.name} surrendered to the shelter for rehoming (${formatMoney(fee, S.country)} fee).` };
}

/* Weak29-C: pet cover rides its own door because it is per animal;
   pressing the held tier again cancels, another tier switches. */
export function togglePetInsurance(S, petId, tierKey) {
  ensureExtendedState(S);
  const pt = findPet(S, petId);
  if (!pt) return { ok: false, msg: 'Pet not found.' };
  if (petPolicy(pt)?.tier === tierKey) return setPetInsurance(S, pt, 'none');
  return setPetInsurance(S, pt, tierKey);
}

/* Batch18: one owner for the monthly premium (the settlement's own figures),
   so the Finance button locks with the figure and the engine refuses the
   same way. Turning cover off is always free. */
export function insurancePremiumLocal(S, policyKey) {
  const basket = getCountry(S.country).monthlyBasket2026;
  if (policyKey === 'health') return healthInsurancePremiumLocal(S);
  if (policyKey === 'home') return eraLocalCost(basket.utilities * 0.28, S.country, S.year);
  if (policyKey === 'life') return lifePolicy(S)?.monthlyPremium || 0;
  if (policyKey.startsWith('life_')) return lifeInsuranceQuote(S, policyKey.slice(5))?.monthlyPremium || 0;
  if (policyKey === 'critical') return criticalPolicy(S)?.monthlyPremium || 0;
  if (policyKey.startsWith('critical_')) return criticalIllnessQuote(S, policyKey.slice(9))?.monthlyPremium || 0;
  if (policyKey === 'income') return incomePolicy(S)?.monthlyPremium || 0;
  if (policyKey.startsWith('income_')) return incomeProtectionQuote(S, policyKey.slice(7))?.monthlyPremium || 0;
  return 0;
}
export function toggleInsurancePolicy(S, policyKey) {
  ensureExtendedState(S);
  if (S.player.age < 18) return { ok: false, msg: 'Adults 18+ only.' };
  /* Weak20-A: life cover tiers ride the same toggle door; pressing
     the held tier again cancels, pressing another tier switches. */
  if (policyKey === 'life' || policyKey.startsWith('life_')) {
    const tier = policyKey === 'life' ? 'none' : policyKey.slice(5);
    if (tier !== 'none' && lifePolicy(S)?.tier === tier) return setLifeInsurance(S, 'none');
    return setLifeInsurance(S, tier);
  }
  /* Weak29-C: critical illness and income protection ride the same
     toggle door, same press-again-to-cancel rule. */
  if (policyKey === 'critical' || policyKey.startsWith('critical_')) {
    const tier = policyKey === 'critical' ? 'none' : policyKey.slice(9);
    if (tier !== 'none' && criticalPolicy(S)?.tier === tier) return setCriticalIllness(S, 'none');
    return setCriticalIllness(S, tier);
  }
  if (policyKey === 'income' || policyKey.startsWith('income_')) {
    const tier = policyKey === 'income' ? 'none' : policyKey.slice(7);
    if (tier !== 'none' && incomePolicy(S)?.tier === tier) return setIncomeProtection(S, 'none');
    return setIncomeProtection(S, tier);
  }
  if (!['health', 'auto', 'home'].includes(policyKey)) return { ok: false, msg: 'Invalid policy.' };
  /* Batch13: an owner chooses cover per home on the Real Estate tab;
     this flat policy is only for a player who owns no home. */
  if (policyKey === 'home' && (S.housing.properties || []).length) {
    return { ok: false, msg: 'Home cover is chosen for each home you own, on the Real Estate tab under Tax and insurance on homes you own.' };
  }
  /* Weak6-D: car cover is the tier, not this boolean. Toggling the
     flag alone said "Car cover: on" while the tier stayed 'none'
     and the premium stayed 0 (and toggling off left a comprehensive
     tier billing). Route through the tier setter, which mirrors
     the boolean and refuses cancelling compulsory cover. */
  if (policyKey === 'auto') {
    const on = getAutoInsuranceTier(S) !== 'none';
    const r = setAutoInsuranceTier(S, on ? 'none' : 'compreh');
    return r.ok ? { ok: true, msg: `Car cover: ${on ? 'off' : 'on'}` } : r;
  }
  const period = S.year * 12 + S.month;
  if (!S.insurance[policyKey]) {
    const premium = insurancePremiumLocal(S, policyKey);
    if (premium > 0 && S.money.cash < premium) {
      return { ok: false, msg: `This cover costs ${formatMoney(premium, S.country)} a month. ${cashHoldWords(S.money.cash, S.country, true)} in cash.` };
    }
    S.insurance[`${policyKey}SinceIdx`] = period;
  } else if (S.insurance[`${policyKey}SinceIdx`] === period
      && Number(S.insurance[`${policyKey}PaidThroughIdx`] || 0) < period) {
    /* Weak12-B: cover taken out and cancelled inside one month was
       free — buy the policy, take the discounted treatment, cancel
       before the settlement ever billed a premium. The month the
       cover was held is charged on cancellation; a policy held
       into a settlement is billed there as before, never twice. */
    const premium = Math.round(insurancePremiumLocal(S, policyKey));
    if (premium > 0) {
      walletMove(S, -premium, `${policyKey === 'health' ? 'Private health' : 'Home and plumbing'} insurance premium for the month cover was held`, 'money');
      S.insurance[`${policyKey}PaidThroughIdx`] = period;
    }
  }
  S.insurance[policyKey] = !S.insurance[policyKey];
  /* v2.9 — S.medical.healthInsurance is the ONE cover flag, derived from
     the private policy and employer cover by syncHealthCover(): toggling
     the private policy on adds cover; cancelling it leaves employer cover
     alone, so cover only disappears when neither source remains. */
  if (policyKey === 'health') syncHealthCover(S);
  const label = policyKey === 'health' ? 'Private health cover'
    : policyKey === 'auto' ? 'Car cover'
    : 'Home and plumbing cover';
  /* Weak15-B: the waiting month is said at purchase, not discovered
     at the till: a policy bought today pays from next month. */
  const waitNote = policyKey === 'health' && S.insurance[policyKey]
    ? ' It starts paying toward bills from next month; this first month is the waiting month every policy carries.'
    : '';
  recordJournal(S, `${S.insurance[policyKey] ? 'Started' : 'Stopped'} ${label}.${waitNote}`, 'money');
  return { ok: true, msg: `${label}: ${S.insurance[policyKey] ? 'on' : 'off'}.${waitNote}` };
}

export function setEstateWillPlan(S, charityPct = 0) {
  ensureExtendedState(S);
  /* Weak14-A: a child cannot notarize a will. At 10 this paid the
     reputation award and the legacy charity points for a bequest no
     child can make. */
  if ((S.player?.age ?? 0) < 18) return { ok: false, msg: 'A will is for an adult. Your parents hold what is yours until you are 18.' };
  const pct = clamp(Number(charityPct) || 0, 0, 33); // Sharia Wasiyyah cap 1/3 (33%)!
  /* Pressing the share already in the will changes nothing, so it
     writes no new journal line. The answer still says the share. */
  if (S.willPlan.draftedYear && S.willPlan.charityPct === pct) {
    const sharia = ['egy', 'sau', 'uae', 'mys'].includes(S.country) && S.player.religion === 'muslim';
    return { ok: true, msg: sharia ? `Will / Wasiyyah updated (${pct}% charitable bequest)!` : `Will updated (${pct}% charitable bequest)!` };
  }
  /* GAME DESIGN (mine, unsourced) v2.27: Wasiyyah/Sadaqah wording only for Muslim
     players in countries whose estate explainer uses Sharia Al-Fara'id. */
  const shariaEstate = ['egy', 'sau', 'uae', 'mys'].includes(S.country) && S.player.religion === 'muslim'; /* Turkey divides by civil law */
  const prevCharityPct = Number(S.willPlan.charityPct) || 0;
  S.willPlan.charityPct = pct;
  S.willPlan.draftedYear = S.year;
  /* Weak17-D: standing follows the bequest, not the paperwork. A
     will naming 0% to charity paid +2, and marking it awarded then
     would have blocked the real award later.
     Weak20-D: it also follows the bequest DOWN. Naming 10% paid +6
     and then quietly setting 0% kept the name for a gift that no
     longer exists. The points actually applied are stored, taken
     back on the next edit, and the new share's modelled award
     (+6 at 10%+, +2 above 0%, nothing at 0%) is applied instead, so
     toggling cannot farm and 0% keeps nothing. An old save that
     only carries the awarded flag infers its points from the share
     it replaces. */
  {
    const prevPct = prevCharityPct;
    const held = Number.isFinite(S.willPlan.reputationAwardPoints)
      ? S.willPlan.reputationAwardPoints
      : (S.willPlan.reputationAwarded && prevPct > 0 ? (prevPct >= 10 ? 6 : 2) : 0);
    if (held) adjustReputation(S, -held);
    const award = pct >= 10 ? 6 : pct > 0 ? 2 : 0;
    S.willPlan.reputationAwardPoints = award ? adjustReputation(S, award) : 0;
    S.willPlan.reputationAwarded = pct > 0;
  }
  recordJournal(
    S,
    pct > 0
      ? (shariaEstate
        ? `Notarized your Will / Wasiyyah allocating ${pct}% to charitable Sadaqah Jariyah / endowment alongside set by law heirs.`
        : `Notarized your will allocating ${pct}% to charity alongside set by law heirs.`)
      : `Notarized your Will consolidating 100% of assets cleanly for set by law family heirs.`,
    'milestone'
  );
  return { ok: true, msg: shariaEstate ? `Will / Wasiyyah updated (${pct}% charitable bequest)!` : `Will updated (${pct}% charitable bequest)!` };
}

/* ============================================================================
   5B. ARCHITECTURAL ASSET MAINTENANCE, FIX-AND-FLIP, MACRO CYCLES & TIME FOCUS
   ========================================================================== */

export function getMacroEconomicRegime(country, year) {
  if (year === 2008 || year === 2009) {
    return { label: 'Global Financial Crisis & Credit Freeze', propDelta: -0.04, note: 'Tight credit; distressed property bargains', tone: 'bad' };
  }
  if (year === 2020) {
    return { label: 'Global Pandemic Supply Shock', propDelta: 0.01, note: 'Remote-work surge & healthcare strain', tone: 'gold' };
  }
  if (country === 'egy' && (year === 2016 || year === 2017 || (year >= 2022 && year <= 2025))) {
    return { label: 'FX Devaluation & Hard-Asset Hedge Supercycle', propDelta: 0.16, note: 'Compound brick-and-mortar & 21K gold shield purchasing power', tone: 'gold' };
  }
  if ((country === 'sau' || country === 'uae') && year >= 2021) {
    return { label: 'Gulf Vision 2030 & Prime Owning the land and building Boom', propDelta: 0.09, note: 'Strong expat inflows, mega-projects & Golden Visa demand', tone: 'good' };
  }
  if (year >= 2023) {
    return { label: 'AI & Frontier Compute Cycle', propDelta: 0.05, note: 'High premium on STEM, medical specialists & scarce land', tone: 'good' };
  }
  return { label: 'Balanced Secular Growth Cycle', propDelta: 0.04, note: 'Steady rental yields & wage progression', tone: 'neutral', generic: true };
}

/* A sitting long-term tenant keeps the rent signed on the lease; the work only raises what the home would let for at renewal. */
function sittingTenantRentNote(prop) {
  return prop && prop.landlord && prop.landlord.tenant && prop.tenantMode !== 'short_term' ? ' It raises the rent you can ask at renewal; your tenant keeps the rent signed.' : '';
}
/* v223 A - THE RENOVATION PRICE HAS ONE OWNER. The property card's button and the charge that press
   actually makes both read this: the old button said only "Renovate (+5.5%)", so the price arrived
   after the press (317,749 EGP for 136,965 of value on the tester's villa). The formula is unchanged. */
export function renovationCost(prop) {
  const deficit = 100 - (Number(prop?.conditionPct ?? 85));
  return Math.max(250, Math.round((Number(prop?.valueInPlayerMoney) || 0) * (deficit * 0.0022)));
}

export function renovateProperty(S, propId) {
  ensureExtendedState(S);
  const found = ownedPropertyOrRefusal(S, propId, 'No owned property found.');
  if (!found.ok) return found;
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  if ((prop.conditionPct ?? 100) >= 98) return { ok: false, msg: `${prop.name} is already in pristine 100% structural condition.` };

  const repairCost = renovationCost(prop);
  if (S.money.cash < repairCost) {
    return { ok: false, msg: `Need ${formatMoney(repairCost, S.country)} for structure, pipes and wires, outside walls and waterproofing repair.` };
  }

  { const paid = purchase(S, repairCost, `Architectural renovation: ${prop.name}`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  migrateBuildingUnits(S);
  let reno;
  if (prop.units?.length) {
    const before = prop.valueInPlayerMoney;
    for (const u of prop.units) { u.conditionPct = 100; u.nativeValue = Math.round((Number(u.nativeValue) || 0) * 1.055); }
    syncBuildingTotals(S, prop);
    reno = { before, after: prop.valueInPlayerMoney };
  } else {
    prop.conditionPct = 100;
    reno = scalePropertyValue(S, prop, 1.055);
    if (found.building) syncBuildingTotals(S, found.building);
  }
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 5);
  recordJournal(S, `Completed full pipes, wires, outside walls and inside repair on ${prop.name} (${formatMoney(repairCost, S.country)}), condition restored to 100%. It is now worth about ${aboutMoney(reno.after, S.country)}, up from about ${aboutMoney(reno.before, S.country)} (+5.5%).${sittingTenantRentNote(prop)}`, 'housing');
  return { ok: true, msg: `Restored ${prop.name} to 100% for ${formatMoney(repairCost, S.country)}. It is now worth about ${aboutMoney(reno.after, S.country)}, up from about ${aboutMoney(reno.before, S.country)} (+5.5%).` };
}

export function sellOwnedProperty(S, propId, {complete=false,asking}={}) {
  /* v519b - THE PRICE THE CARD PRINTED IS THE PRICE THE BUYER PAYS. The card prints homeSaleQuote(S, prop) from the home as the
     save holds it. ensureExtendedState below is a load repair: it re-derives every home's valueInPlayerMoney from its stored
     nativeValue, so a home whose stored value and nativeValue disagree is revalued the moment this action runs. Quoting after
     that repair locked a different price from the one on the screen (a home printed at 11,282,044 gross / 10,999,993 net at 66%
     condition was listed at 1,628,640 / 1,587,924 once the repair had reset its value to the 1,800,000 nativeValue held). The
     quote is taken from the home as the screen shows it, before the repair; the listing stores that figure and the completion
     reads the stored figure, so the cash that lands is the figure printed at listing. */
  const stored = ((S && S.housing && S.housing.properties) || []).find(p => p && p.id === propId) || null;
  const printedQuote = stored ? homeSaleQuote(S, stored, { withTenant: !!stored.landlord?.tenant && !stored.units?.length }) : null; /* same tenant discount the sale card's range uses, so listing range and offers share one market */
  ensureExtendedState(S);
  const idx = S.housing.properties.findIndex(p => p.id === propId);
  if (idx < 0) return { ok: false, msg: 'Property not found.' };
  const prop = S.housing.properties[idx];
  if(!complete){
    if(prop.salePending)return{ok:false,msg:prop.salePending.accepted?`${prop.name} is already sold and closes next month. It cannot be sold twice.`:`${prop.name} is already listed for sale. It cannot be sold twice.`};
    const coBlock=coOwnerBlocker(prop,'sell'); if(coBlock)return{ok:false,msg:coBlock};
    const attBlock=attorneyHomeSaleGate(S,prop.id); if(attBlock)return{ok:false,msg:attBlock}; /* Weak31-B */
    if(prop.penthouseConversion){const ml=Math.max(1,Math.round(Number(prop.penthouseConversion.monthsLeft)||1));return{ok:false,msg:`The top floor of ${prop.name} is being made into a penthouse, about ${ml} month${ml===1?'':'s'} left. Let that finish, then list the building with its penthouse.`};}
    const hadUnits=!!stored?.units?.length;
    migrateBuildingUnits(S);
    const listedUnit=(prop.units||[]).find(u=>u.salePending);
    if(listedUnit)return{ok:false,msg:listedUnit.salePending.accepted?`${listedUnit.unitLabel} is already sold on its own and closes next month. Let that sale close first, then list the rest of the building.`:`${listedUnit.unitLabel} is already listed for sale on its own. Let that sale close first, then list the rest of the building.`};
    /* An old save with no units yet was quoted as one empty home. Once it
       opens into flats, the exact price is the units added together,
       rented flats and shops about 10% less because their tenants stay. */
    const grossSale = !hadUnits && prop.units?.length ? homeSaleQuote(S, prop).grossSale
      : printedQuote ? printedQuote.grossSale : homeSaleQuote(S, prop).grossSale;
    /* A shop being sold with the building is not also taking a tenant. */
    const cancelledOffers=(prop.units||[]).filter(u=>u.landlord?.shopOffer).map(u=>({label:u.unitLabel,name:u.landlord.shopOffer.fullName,trade:String(u.landlord.shopOffer.tradeLabel||'business').toLowerCase()}));
    for(const u of (prop.units||[])) if(u.landlord?.shopOffer) u.landlord.shopOffer=null;
    prop.salePending=makeSaleListing(S,prop,asking,grossSale);
    if (prop.landlord?.tenant) notifyTenantOfSale(S, prop);
    for (const u of prop.units || []) if (u.landlord?.tenant) notifyTenantOfSale(S, u);
    const tenants=(prop.units||[]).filter(u=>u.landlord?.tenant);
    const tenantNote=tenants.length
      ? ` ${tenants.length} tenant${tenants.length===1?'':'s'} stay${tenants.length===1?'s':''}: the new owner takes over ${tenants.length===1?'the contract and deposit':'their contracts and deposits'}, so rented flats and shops are priced about 10% less.`
      : '';
    const offerNote=cancelledOffers.length?` ${cancelledOffers.map(o=>`${o.name} wanted to rent ${o.label} and open ${/^[aeiou]/i.test(o.trade) ? 'an' : 'a'} ${o.trade}`).join('; ')}; ${cancelledOffers.length===1?'that offer is':'those offers are'} ended, nothing was signed.`:'';
    const est=saleEstimate(S,prop,grossSale);const negEq=negativeEquityQuote(S,prop);return{ok:true,msg:`Listed for sale, asking about ${aboutMoney(prop.salePending.asking, S.country)}. ${saleLikeWords(prop)} sell for ${saleRangeWords(S,est)} (${est.factors.join(', ')}). After the 2.5% closing fee and any capital gains tax (modelled)${est.debtPayoff>0?` and ${formatMoney(est.debtPayoff,S.country)} still owed`:''} ${est.netHigh<0?`this home is in negative equity: the shortfall of about ${formatMoney(-est.netHigh,S.country)} to ${formatMoney(-est.netLow,S.country)} becomes a modelled loan at ${Math.round(negEq.annualRate*100)}%/yr over ${negEq.months} months when it closes; the debt does not vanish with the deed`:`you would keep roughly ${aboutMoney(roundSaleMoney(est.netLow), S.country)} to ${aboutMoney(roundSaleMoney(est.netHigh),S.country)}`}. Buyers offer over the coming months; asking above the market slows them. Rent and loan payments continue until closing.${tenantNote}${offerNote}`};
  }

  const saleQ = homeSaleQuote(S, prop);
  const { grossSale, closingFee, debtPayoff, netProceeds } = saleQ;

  /* Weak27-C: a negative-equity sale closes; the shortfall the
     seller cannot cover in cash becomes the modelled loan the
     listing named, instead of a bare refusal. */
  const negEq = negativeEquityQuote(S, prop);
  const shortfallLoan = netProceeds < 0 && S.money.cash + netProceeds < 0 && !coOwnerBlocker(prop, 'sell')
    ? negEq : null;

  /* A building sale is its units sold together: a sitting tenant stays
     and their deposit goes to the new owner, exactly as a single flat
     sale. Only a tenancy that has already ended is settled here
     (documented damage kept, the rest back). A single home sold plain
     still ends its tenancy, as before. */
  const stayingTenants=[]; let depositHanded=0;
  for (const u of (prop.units || [])) {
    if (u.landlord?.tenant) { if (!u.landlord.tenant.saleNoticeAt) notifyTenantOfSale(S, u); stayingTenants.push(syncTenantName(S, u)); depositHanded += handDepositToNewOwner(S, u); }
    else settleDepositOnSale(S, u, 'sold');
  }
  let depNote='';
  if (prop.units?.length && prop.landlord?.tenant) {
    stayingTenants.push(prop.landlord.tenant.name);
    depositHanded += handDepositToNewOwner(S, prop);
  } else {
    const dep = settleDepositOnSale(S, prop, 'sold');
    depNote = dep.tenantName
      ? `, ${dep.tenantName}'s deposit settled (${formatMoney(dep.kept, S.country)} kept for damage, ${formatMoney(dep.returned, S.country)} returned)`
      : '';
  }
  if (stayingTenants.length) {
    depNote += `. ${stayingTenants.join(', ')} stay${stayingTenants.length===1?'s':''} there under the new owner${depositHanded>0?`, and ${formatMoney(depositHanded,S.country)} in deposits was handed to the new owner`:''}`;
  }

  { const gone=new Set([prop.id,...(prop.units||[]).map(u=>u.id)]);
    for(const st of [...(S.housing.staff||[])])if(gone.has(st.homeId)){
      S.housing.staff=S.housing.staff.filter(x=>x!==st);
      recordJournal(S,`The ${st.name||'staff'} role${st.personName?` (${st.personName})`:''} at ${st.homeName||prop.name} ended: that home was sold, so the ${formatMoney(st.monthlyCostLocal||0,S.country)} a month wage stops.`,'housing');} }
  S.housing.properties.splice(idx, 1);
  if ((prop.units||[]).some(u=>u.id===S.housing.currentHomeUnitId)) S.housing.currentHomeUnitId=null;
  if (S.housing.currentHomeId === prop.id) {
    const fallback = S.housing.properties.find(p => p.country === S.country);
    if (fallback) {
      S.housing.currentHomeId = fallback.id;
      S.housing.currentHomeName = fallback.name;
      S.housing.currentShape = fallback.shape || 'apartment';
    } else {
      S.housing.currentHomeId = null;
      S.housing.mode = 'rent';
      S.housing.currentHomeName = `${S.city} Leased Apartment`;
      S.housing.currentShape = 'apartment';
      S.housing.monthlyRent = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year);
    }
  }

  if (saleQ.basisKnown) settleCapitalGain(S, { country: prop.country || S.country, gainLocal: saleQ.gainLocal, mainHome: saleQ.mainHome }); /* Weak29-A: losses used or added, exactly as quoted */
  const split = coOwnerSaleSplit(prop, netProceeds);
  if (shortfallLoan && !split.others.length) {
    S.money.loans.push({ id: nextId(S, 'negEq'), label: `Negative equity shortfall: ${prop.name}`,
      balance: shortfallLoan.shortfallLocal, monthlyPayment: shortfallLoan.monthlyLocal,
      annualRate: shortfallLoan.annualRate, remainingMonths: shortfallLoan.months,
      country: S.country, missedMonths: 0 });
  } else {
    walletMove(S, split.playerNet, `Sold real estate deed: ${prop.name}`, 'housing');
  }
  settleDeferredOnSale(S, prop.id, split.playerNet); /* Weak31-B: exact charge out of the proceeds, once */
  S.skills.financialIq = clamp((S.skills.financialIq || 40) + 3);
  const splitNote = split.others.length ? ` Your ${Math.round(split.playerSharePct)}% share is ${formatMoney(split.playerNet, S.country)}; ${split.others.map(o => `${o.name} got ${formatMoney(o.amount, S.country)} for their ${Math.round(o.sharePct)}%`).join(', ')}.` : '';
  recordJournal(
    S,
    `Closed the sale of ${prop.name} at ${formatMoney(grossSale, S.country)}, netting ${formatMoney(netProceeds, S.country)} cash after 2.5% transfer fees${saleQ.capitalGainsTax > 0 ? ` and ${formatMoney(saleQ.capitalGainsTax, S.country)} capital gains tax (modelled)` : ''}${debtPayoff > 0 ? ` and ${formatMoney(debtPayoff, S.country)} ${instalmentsWord(S.country)} settlement` : ''}${depNote}.${splitNote}${shortfallLoan && !split.others.length ? ` The ${formatMoney(shortfallLoan.shortfallLocal, S.country)} negative-equity shortfall became a modelled loan at ${Math.round(shortfallLoan.annualRate * 100)}%/yr over ${shortfallLoan.months} months; it did not vanish with the deed.` : ''}`,
    'milestone'
  );
  return { ok: true, msg: shortfallLoan && !split.others.length ? `Sold ${prop.name}. The ${formatMoney(shortfallLoan.shortfallLocal, S.country)} negative-equity shortfall is now a modelled loan at ${Math.round(shortfallLoan.annualRate * 100)}%/yr over ${shortfallLoan.months} months.` : `Sold ${prop.name}! Netted ${formatMoney(split.playerNet, S.country)}.${splitNote}` };
}


/* ============================================================================
   REDEVELOPMENT: pull your own villa or building down and build again on
   the same plot - a villa lived in for years becomes a tower covering
   80-90% of the plot. The plot, the permit and the build are the same
   records a bought plot uses: demolition is priced by country and year
   (eraBuildCostPerM2 through demolitionQuoteFor, salvage sold against
   it), clearing takes months, a permit is needed for the new building,
   then startCustomConstructionOnLand builds it and the finished tower
   arrives as flats and shops. Tenants and loans block it unless they
   are settled first, at a price named before anything is pulled down.
   Tenant settlement is modelled: deposit back (less documented damage)
   plus up to six months of the rent left on the lease, so a tenant near
   the end of a lease costs little and a fresh lease costs real money.
   ========================================================================== */
export function redevelopmentQuote(S, propId, { neighbourPlan = 'normal' } = {}) {
  ensureExtendedState(S); migrateBuildingUnits(S);
  const prop = (S.housing.properties || []).find(p => p && p.id === propId) || null;
  if (!prop) return { ok: false, blockers: ['That home is not yours.'], msg: 'That home is not yours.' };
  const areas = propertyAreas(prop);
  const plotM2 = Math.round(Number(areas.plotM2) || 0);
  const blockers = [];
  if (!plotM2) blockers.push('You own this flat, not the land under it, so you cannot pull the building down.');
  if (prop.ruralCabin) blockers.push('This is a cabin, not a building plot.');
  const coBlock = coOwnerBlocker(prop, 'demolish'); if (coBlock) blockers.push(coBlock);
  if (prop.salePending) blockers.push(prop.salePending.accepted ? `${prop.name} is already sold and closes next month. Let that sale close before pulling it down.` : `${prop.name} is listed for sale. Let that sale close, or call it off, before pulling it down.`);
  if (prop.penthouseConversion) { const ml = Math.max(1, Math.round(Number(prop.penthouseConversion.monthsLeft) || 1)); blockers.push(`The top floor of ${prop.name} is being made into a penthouse, about ${ml} month${ml === 1 ? '' : 's'} left. Let that finish first.`); }
  const listedUnit = (prop.units || []).find(u => u.salePending);
  if (listedUnit) blockers.push(listedUnit.salePending.accepted ? `${listedUnit.unitLabel} is already sold on its own and closes next month. Let that sale close first.` : `${listedUnit.unitLabel} is listed for sale on its own. Let that sale close first.`);
  /* Batch53 playtest: a flat rented to holiday guests pulled down
     with no word — guests booked, then the building was gone. A
     holiday let has no tenant to settle, so it blocks like a
     listing: stop the holiday rent first, then pull it down. */
  const holidayUnit = (prop.units || []).find(u => u.rentedOut && u.tenantMode === 'short_term' && !u.landlord?.tenant);
  if (holidayUnit) blockers.push(`${holidayUnit.unitLabel} is rented to holiday guests. Stop the holiday rent first, then pull the building down.`);
  else if (!prop.units?.length && prop.rentedOut && prop.tenantMode === 'short_term' && !prop.landlord?.tenant)
    blockers.push(`${prop.name} is rented to holiday guests. Stop the holiday rent first, then pull it down.`);
  const biz = [...(S.career?.businesses || []), S.career?.business].filter(Boolean)
    .find(b => b.premises && (b.premises.unitId === `prop:${prop.id}` || (prop.units || []).some(u => b.premises.unitId === `prop:${u.id}`)));
  if (biz) blockers.push(`Your business ${biz.name || ''} uses this building. Move the business out first.`);
  /* every tenant in the building, flat and shop alike */
  const homes = prop.units?.length ? prop.units : [prop];
  const tenants = [];
  for (const h of homes) {
    const t = h.landlord?.tenant;
    if (!t) continue;
    const rentLocal = Math.max(0, Math.round(effectiveMonthlyRentLocal(S, h)));
    const monthsLeft = Math.max(0, Math.round(Number(h.landlord.lease?.monthsLeft) || 0));
    const compensation = rentLocal * Math.min(6, monthsLeft);
    const depositHeld = h.landlord.deposit?.held ? Math.max(0, Math.round(Number(h.landlord.deposit.amountLocal) || 0)) : 0;
    tenants.push({ home: h, name: t.name, label: h.unitLabel || prop.name, rentLocal, monthsLeft, compensation, depositHeld,
      commercial: h.kind === 'shop' || h.kind === 'office' || h.shape === 'shop' || h.shape === 'office' });
  }
  if (prop.units?.length && prop.landlord?.tenant && !tenants.some(x => x.name === prop.landlord.tenant.name)) {
    tenants.push({ home: prop, name: prop.landlord.tenant.name, label: prop.name, rentLocal: 0, monthsLeft: 0, compensation: 0,
      depositHeld: prop.landlord.deposit?.held ? Math.round(Number(prop.landlord.deposit.amountLocal) || 0) : 0 });
  }
  const tenantCost = tenants.reduce((n, x) => n + x.compensation + x.depositHeld, 0);
  const loanPayoff = propertyDebtPrincipalLocal(prop)
    + (prop.units || []).reduce((n, u) => n + propertyDebtPrincipalLocal(u), 0)
    + (S.money.loans || []).filter(l => l.propertyId === prop.id).reduce((n, l) => n + Math.max(0, Math.round(l.balance || 0)), 0);
  const country = prop.country || S.country;
  const perM2 = eraBuildCostPerM2(country, S.year);
  const footprintM2 = Math.max(1, Math.round(areas.footprintM2 || prop.footprintM2 || plotM2 * 0.4));
  const floors = Math.max(1, Math.round(Number(prop.floors || prop.spec?.floors) || (prop.units?.length ? 4 : 2)));
  const demo = demolitionQuoteFor({ areaM2: footprintM2, floors }, perM2);
  const toP = n => Math.round(convertCurrency(n, country, S.country, S.year));
  const demolition = { ...demo, footprintM2, floors, costPlayer: toP(demo.cost), salvagePlayer: toP(demo.salvage), netPlayer: toP(demo.net) };
  const neighbours = neighbourWorksQuote(S, prop, { kind: 'demolition', months: demo.months,
    plan: neighbourPlan, basePlayer: Math.max(0, demolition.netPlayer), floors });
  demolition.months = neighbours.months;
  const totalToClear = demolition.netPlayer + neighbours.upfrontPlayer + tenantCost + loanPayoff;
  return { ok: blockers.length === 0, prop, plotM2, footprintM2, floors, blockers, tenants, tenantCost,
    loanPayoff, demolition, neighbours, totalToClear,
    livesHere: S.housing.currentHomeId === prop.id || (prop.units || []).some(u => u.id === S.housing.currentHomeUnitId) };
}
export function demolishOwnedProperty(S, propId, { settleTenants = false, payLoan = false, neighbourPlan = 'normal' } = {}) {
  const q = redevelopmentQuote(S, propId, { neighbourPlan });
  if (!q.prop) return { ok: false, msg: q.msg };
  if (q.blockers.length) return { ok: false, msg: q.blockers[0], quote: q };
  const prop = q.prop;
  if (q.tenants.length && !settleTenants) {
    const names = q.tenants.map(x => `${x.name} (${x.label}, ${x.monthsLeft} month${x.monthsLeft === 1 ? '' : 's'} left)`).join(', ');
    /* Batch53 playtest: a shop or office tenant was said to "still
       live there". Homes live, shops and offices are in the
       building; a mixed list takes the building words. */
    const verb = q.tenants.some(x => x.commercial)
      ? `still in the building`
      : `still live${q.tenants.length === 1 ? 's' : ''} there`;
    return { ok: false, quote: q, msg: `${q.tenants.length} tenant${q.tenants.length === 1 ? '' : 's'} ${verb}: ${names}. Settling ${q.tenants.length === 1 ? 'them' : 'them all'} costs ${formatMoney(q.tenantCost, S.country)} (deposits back, plus up to six months of rent left). Nothing was pulled down.` };
  }
  if (q.loanPayoff > 0 && !payLoan) {
    return { ok: false, quote: q, msg: `You still owe ${formatMoney(q.loanPayoff, S.country)} on ${prop.name}. Pay it off first, then pull the building down. Nothing was pulled down.` };
  }
  if (S.money.cash < q.totalToClear) {
    return { ok: false, quote: q, msg: `Pulling ${prop.name} down and clearing the plot costs ${formatMoney(q.totalToClear, S.country)} in all (${formatMoney(q.demolition.netPlayer, S.country)} demolition after selling parts${q.tenantCost ? `, ${formatMoney(q.tenantCost, S.country)} to settle tenants` : ''}${q.loanPayoff ? `, ${formatMoney(q.loanPayoff, S.country)} loan payoff` : ''}). You have ${formatMoney(Math.round(S.money.cash), S.country)}. Nothing was pulled down.` };
  }
  /* settle in the open: loan, tenants, then demolition */
  if (q.loanPayoff > 0) {
    walletMove(S, -q.loanPayoff, `Loan paid off before demolition: ${prop.name}`, 'housing');
    prop.installmentRemaining = 0; prop.nativeInstallmentRemaining = 0; prop.monthsLeft = 0;
    for (const u of (prop.units || [])) { u.installmentRemaining = 0; u.nativeInstallmentRemaining = 0; }
    S.money.loans = (S.money.loans || []).filter(l => l.propertyId !== prop.id);
    recordJournal(S, `Paid off the ${formatMoney(q.loanPayoff, S.country)} still owed on ${prop.name}, so the plot is clear to build on.`, 'money');
  }
  for (const x of q.tenants) {
    if (x.compensation > 0) walletMove(S, -x.compensation, `Tenant settlement: ${x.name} leaves ${x.label}`, 'housing');
    const dep = settleDepositOnSale(S, x.home, 'demolished for redevelopment');
    recordJournal(S, `${x.name} left ${x.label} before demolition: ${formatMoney(x.compensation, S.country)} settlement${dep.returned ? ` and ${formatMoney(dep.returned, S.country)} deposit back` : ''}${dep.kept ? `, ${formatMoney(dep.kept, S.country)} kept for damage` : ''}.`, 'housing');
  }
  walletMove(S, -(q.demolition.netPlayer + q.neighbours.upfrontPlayer), `Demolition at ${prop.name}, net of money from selling parts${q.neighbours.upfrontPlayer ? ', with dust screens and neighbours told first' : ''}`, 'housing');
  const land = {
    id: nextId(S, 'land'), catalogId: null,
    name: `Plot at ${prop.name} (${q.plotM2} m²)`,
    country: prop.country || S.country, city: prop.city || S.city, district: prop.district || prop.city || null,
    areaM2: q.plotM2, dimensions: prop.dimensions || null, zoning: null,
    nativeValue: 0, valueInPlayerMoney: 0, buildProject: null,
    clearingMonths: q.demolition.months, permit: null,
    /* Co-owners who agreed to the demolition still own their share of
       the plot; building on it is a new question to ask them. */
    coOwners: prop.coOwners || [], ownershipSharePct: prop.ownershipSharePct,
    redevelopment: { fromPropId: prop.id, fromName: prop.name, demolishedYear: S.year, demolishedMonth: S.month,
      footprintM2: q.footprintM2, floors: q.floors, salvagePlayer: q.demolition.salvagePlayer }
  };
  S.housing.properties = S.housing.properties.filter(p => p.id !== prop.id);
  S.housing.lands.push(land);
  setLandValueLocal(S, land);
  let homeNote = '';
  if (q.livesHere) {
    /* Batch41 playtest: the fallback was any other property, so
       pulling your building down "moved you into" a second building
       with no flat chosen — one flat let to a tenant, none marked
       as yours to live in. Move into a free flat there (not let,
       not holiday guests, not listed, not a shop); a building with
       no free flat is not a home to move into. */
    let fallback = null, fallbackUnit = null;
    for (const p of S.housing.properties) {
      if (p.country !== S.country || p.canLive === false || p.salePending) continue;
      if (Array.isArray(p.units) && p.units.length) {
        const free = p.units.find(u => u.kind !== 'shop' && u.kind !== 'office'
          && u.canLive !== false && !u.rentedOut && !u.salePending && !u.landlord?.tenant);
        if (free) { fallback = p; fallbackUnit = free; break; }
        continue;
      }
      if (!p.rentedOut && !p.landlord?.tenant) { fallback = p; break; }
    }
    S.housing.currentHomeUnitId = null;
    if (fallback) {
      S.housing.mode = 'owned'; S.housing.currentHomeId = fallback.id;
      if (fallbackUnit) {
        for (const u of fallback.units) if (u.id !== fallbackUnit.id) u.ownerOccupied = false;
        fallbackUnit.ownerOccupied = true;
        S.housing.currentHomeUnitId = fallbackUnit.id;
        S.housing.currentHomeName = fallbackUnit.name;
        for (const st of (S.housing.staff || []))
          if (st.homeId === fallback.id) st.homeName = fallbackUnit.name;
        homeNote = ` You moved into ${fallbackUnit.name}.`;
      } else {
        S.housing.currentHomeName = fallback.name;
        homeNote = ` You moved into ${fallback.name}.`;
      }
      S.housing.currentShape = fallback.shape || 'apartment';
      S.housing.monthlyRent = 0;
    } else {
      S.housing.mode = 'rent'; S.housing.currentHomeId = null;
      S.housing.currentHomeName = `${S.city} Leased Apartment`; S.housing.currentShape = 'apartment';
      S.housing.monthlyRent = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year);
      homeNote = ` You rent a flat in ${S.city} while the new building goes up.`;
    }
  }
  /* Batch42 playtest: the cleaner stayed employed at the demolished
     flat, wage running while you rented elsewhere. Staff of the
     pulled-down building follow you to the owned home you now live
     in (unless that role already works there); with no owned home,
     the role ends and the wage stops, as on a sale closing. */
  {
    const unitIds = new Set((prop.units || []).map(u => u.id));
    const mine = (S.housing.staff || []).filter(st => st.homeId === prop.id || unitIds.has(st.homeId));
    if (mine.length) {
      const livedProp = (S.housing.properties || []).find(p => p.id === S.housing.currentHomeId);
      const livedName = S.housing.mode === 'owned' && livedProp ? (S.housing.currentHomeName || livedProp.name) : null;
      for (const st of mine) {
        const duplicate = livedProp && (S.housing.staff || []).some(x => x !== st
          && x.homeId === livedProp.id && staffRoleKey(x.roleKey) === staffRoleKey(st.roleKey));
        if (livedProp && !duplicate) { st.homeId = livedProp.id; st.homeName = livedName; }
        else {
          S.housing.staff = S.housing.staff.filter(x => x !== st);
          recordJournal(S, `The ${st.name || 'staff'} role${st.personName ? ` (${st.personName})` : ''} at ${st.homeName || prop.name} ended: that home is no longer yours, the building was pulled down, so the ${formatMoney(st.monthlyCostLocal || 0, S.country)} a month wage stops.`, 'housing');
        }
      }
    }
  }
  recordJournal(S, `Pulled down ${prop.name} on its ${q.plotM2} m² plot: demolition ${formatMoney(q.demolition.costPlayer, S.country)} less ${formatMoney(q.demolition.salvagePlayer, S.country)} from selling steel, doors and rubble, ${q.demolition.months} month${q.demolition.months === 1 ? '' : 's'} clearing the plot. The empty plot is yours to build on again - a tower, building or office can cover 80-90% of it. You need a building permit for the new building.${homeNote} Neighbours ${q.neighbours.neighbours.map(n => n.name).join(' and ')} hear the noise and dust, ${q.neighbours.hours === 'long' ? 'long hours' : 'day hours only'}${q.neighbours.plan === 'careful' ? ', told first with dust screens up' : q.neighbours.plan === 'rushed' ? ', rushed with no warning' : ''}.`, 'milestone');
  startNeighbourWorks(S, land, q.neighbours, { journal: false });
  return { ok: true, land, quote: q,
    msg: `${prop.name} is down. The ${q.plotM2} m² plot is yours, clearing for ${q.demolition.months} month${q.demolition.months === 1 ? '' : 's'}. Apply for a permit, then choose the new building - a tower, building or office can cover 80-90% of the plot.${homeNote} ${q.neighbours.line}` };
}

export function togglePropertyTenantMode(S, propId) {
  ensureExtendedState(S); migrateBuildingUnits(S);
  const prop = S.housing.properties.find(p => p.id === propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  if (prop.units?.length) return { ok: false, msg: 'That is a building of flats. Rent each flat to holiday guests on its own row.' };
  if(prop.ruralCabin)return{ok:false,msg:'Personal-use cabin.'};
  if(prop.landlord?.tenant||prop.landlord?.deposit?.held||prop.landlord?.depositSettlement?.status==='pending')return{ok:false,msg:'End the existing rental contract and settle its deposit before changing lease type.'};
  /* Batch55 playtest: a standalone home listed or already sold
     could still be switched to holiday guests, a new letting the
     flat rows refuse. The sale state is read here too. */
  if(prop.salePending)return{ok:false,msg:`${prop.name} ${saleStatePhrase(prop)}. Its letting cannot be changed now. Nothing was changed.`};
  prop.tenantMode = prop.tenantMode === 'short_term' ? 'long_term' : 'short_term';
  prop.rentedOut = S.housing.currentHomeId !== prop.id;
  writeStoredRent(S, prop); /* v676aw - one writer for the stored rent (the short-let premium is inside it) */
  return {
    ok: true,
    msg: `${prop.name}: ${prop.tenantMode === 'short_term' ? `Rent to holiday guests. Short stays${S.year >= 2008 ? ', like Airbnb' : ' through a local agency'}: empty nights, cleaning, fees and wear come out of the rent, so the net can be less than a long rent.` : 'Long-term rent (less wear)'}`
  };
}

export const WEEKLY_FOCUS_MODES = [
  { id: 'balanced', label: 'Balanced week (42h work · 14h health · 20h family)', desc: 'Steady work, health and home' },
  { id: 'career_surge', label: 'Long hours (62h work · meeting people)', desc: 'Better at work, more people you know, more stress' },
  { id: 'wellness_longevity', label: 'Health and sport (gym · 8h sleep · good food)', desc: 'Better health and fitness, less stress' },
  { id: 'family_harmony', label: 'Family time (more hours at home)', desc: 'Closer family, children learn more, more peace' },
  { id: 'mastery_iq', label: 'Study and money (15h reading and code)', desc: 'More smarts, money skills and creativity' }
];

/* Weak15-D: the weekly focus is an adult schedule, it is stamped
   with the month it was set (the December payoff is prorated by
   months actually lived that way, so switching in November no
   longer collects a full year), and its label is era-true. */
export function weeklyFocusLabel(S, spec) {
  if (spec.id === 'mastery_iq' && S.year < 1990)
    return 'Study and money (15h reading and study)';
  if (spec.id === 'balanced' && !(S.career?.employed))
    return 'Balanced week (14h health · 20h family)';
  return spec.label;
}
export function setWeeklyTimeFocus(S, focusId) {
  ensureExtendedState(S);
  if ((S.player?.age ?? 0) < 16)
    return { ok: false, msg: 'A weekly schedule of your own starts at 16.' };
  const spec = WEEKLY_FOCUS_MODES.find(m => m.id === focusId) || WEEKLY_FOCUS_MODES[0];
  if (S.timeBudget.focus !== spec.id) {
    S.timeBudget.focus = spec.id;
    S.timeBudget.focusSince = S.year * 12 + S.month;
  }
  return { ok: true, msg: `Weekly schedule set: ${weeklyFocusLabel(S, spec).split('(')[0].trim()}` };
}

/* v2.11 W1 — the 3 run ops now live in businessEngine.runBusinessOp
   (industry labels, caps + cooldowns, temporary buffs, never a
   permanent ratchet). This keeps its old name and call shape so the
   main.js biz-op handler does not change; bizId selects which of the
   player's businesses the op runs on (no bizId = the first business). */
export function manageBusinessOperation(S, opKind, bizId) {
  return runBusinessOp(S, bizId, opKind);
}

/* ============================================================================
   5C. CUSTOM ARCHITECTURAL STUDIO (FACADES, ROOM REMODELING, EXTENSIONS) &
       BESPOKE CHARACTER / TAILOR CUSTOMIZATION
   ========================================================================== */

export const FACADE_PALETTE_OPTIONS = [
  { id: 'limestone_classic',        label: 'Cream stone' },
  { id: 'najdi_sandstone',          label: 'Sand-coloured stone' },
  { id: 'mediterranean_terracotta', label: 'Red-brown tiles' },
  { id: 'modern_travertine_glass',  label: 'Dark stone and glass' },
  { id: 'georgian_heritage_brick',  label: 'Old red brick' }
];

export const ROOM_SPECIALTY_REMODELS = [
  { id: 'private_clinic',    label: 'Private Medical / Consulting Clinic', usd: 4200, benefit: '+Monthly private practice fees (Med/Law/Eng)' },
  { id: 'creator_studio',    label: 'Acoustic Creator & Broadcast Studio', usd: 2600, benefit: '2.2× Creator Channel subscriber & sponsor growth' },
  { id: 'diplomatic_majlis', label: 'Formal Diplomatic Majlis Salon',      usd: 3500, benefit: '+3 Wasta & reputation from hosting, every year (modelled; standing still fades without deeds)' },
  { id: 'montessori_lab',    label: 'Montessori & Olympiad Study Lab',     usd: 2200, benefit: '+4/yr Child Smarts & exam readiness' },
  { id: 'hammam_spa',        label: 'Private Hammam & Recovery Spa',       usd: 3800, benefit: '+5 Health & −8 Stress every year' }
];

export function setPropertyFacadePalette(S, propId, facadeId) {
  ensureExtendedState(S);
  const found = ownedPropertyOrRefusal(S, propId, 'Own a property first to customize its outside front.');
  if (!found.ok) return found;
  const prop = found.prop;
  if (found.building) return { ok: false, msg: `The outside walls belong to the whole building, not to ${prop.name} alone.` };
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const spec = FACADE_PALETTE_OPTIONS.find(f => f.id === facadeId);
  if (!spec) return { ok: false, msg: 'Unknown outside material.' };
  /* Weak13-E: the current finish's button reads ticked but stayed
     live, and tapping it charged the full cladding price again for
     the walls already on the house. */
  if (prop.facadeStyle === spec.id) return { ok: false, msg: `${prop.name} already wears the ${spec.label} outside finish. Nothing was charged.` };

  const cost = Math.round(eraUsdCost(950, S.country, S.year));
  if (S.money.cash < cost) return { ok: false, msg: `Need ${formatMoney(cost, S.country)} for exterior cladding & stonework.` };
  { const paid = purchase(S, cost, `Outside wall cover: ${spec.label}`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  prop.facadeStyle = spec.id;
  prop.conditionPct = 100;
  return { ok: true, msg: `Applied ${spec.label} outside finish to ${prop.name}!` };
}

export function remodelPropertyRoomPurpose(S, propId, specialtyId) {
  ensureExtendedState(S);
  const found = ownedPropertyOrRefusal(S, propId, 'Own a property first to remodel interior rooms.');
  if (!found.ok) return found;
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const gate = tenantWorkGate(S, prop, 'remodel'); if (gate.lock) return gate.lock;
  const spec = ROOM_SPECIALTY_REMODELS.find(r => r.id === specialtyId);
  if (!spec) return { ok: false, msg: 'Specialty room spec not found.' };

  if (!Array.isArray(prop.remodeledRooms)) prop.remodeledRooms = [];
  if (prop.remodeledRooms.includes(spec.id)) {
    return { ok: false, msg: `${spec.label} is already built in ${prop.name}!` };
  }

  const cost = Math.round(convertCurrency(spec.usd, 'usa', S.country, S.year));
  if (S.money.cash < cost + gate.compLocal) return { ok: false, msg: `Need ${formatMoney(cost + gate.compLocal, S.country)} for ${spec.label}${gate.compLocal ? `, counting what was promised to ${gate.consent.tenantName} for the trouble` : ''}. Nothing was charged.` };
  { const paid = purchase(S, cost, `Remodeled room: ${spec.label}`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  prop.remodeledRooms.push(spec.id);
  prop.conditionPct = Math.min(100, Math.max(Number(prop.conditionPct ?? 100), 0) + 5);
  /* Weak13-E: a flat +4.5% of the home's value for a fixed-price
     room printed money on a dear home (the five rooms cost 16,300
     on the cheapest US home and added 64,562 of value). The gain
     is the smaller of that share and 80% of what was spent, the
     same recovery the property upgrades already use, recorded as
     an improvement through the value owner. */
  const before = propertyValueLocal(S, prop);
  const gainLocal = Math.min(Math.round(before * 0.045), Math.round(cost * 0.8));
  addPropertyGrowthNative(S, prop, Math.round(convertCurrency(gainLocal, S.country, prop.country || S.country, S.year)));
  const after = setPropertyValueLocal(S, prop);
  if (found.building) syncBuildingTotals(S, found.building);
  S.housing.gehazInvestedLocal = (S.housing.gehazInvestedLocal || 0) + cost;
  const note = settleTenantWorkConsent(S, prop, 'remodel');
  recordJournal(S, `Converted an interior wing of ${prop.name} into ${/^[aeiou]/i.test(spec.label) ? 'an' : 'a'} ${spec.label} (${spec.benefit}). ${prop.name} is now worth about ${aboutMoney(after, S.country)}, up from about ${aboutMoney(before, S.country)}.${sittingTenantRentNote(prop)}${note}`, 'housing');
  return { ok: true, msg: `Built ${spec.label}!${note}` };
}

export function expandPropertyFootprint(S, propId) {
  ensureExtendedState(S);
  const found = ownedPropertyOrRefusal(S, propId, 'Own a property first.');
  if (!found.ok) return found;
  const prop = found.prop;
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  if (found.building) return { ok: false, msg: `You cannot build a wing onto ${prop.name}. It is a flat inside a building; the building and its plot stay as they are.` };
  if (prop.hasExtension) return { ok: false, msg: `${prop.name} already has the biggest allowed +45 m² extra wing.` };
  const areas=propertyAreas(prop);
  if(['apartment','studio','penthouse','duplex','family_duplex','commercial','land'].includes(prop.shape))return {ok:false,msg:'A ground wing extension needs a private-house plot, not this unit type.'};
  if(areas.gardenM2<45)return {ok:false,msg:'A45m²wing needs at least45m²of private planted garden within the existing plot.'};
  /* v2.45: priced as construction (45 m2 x era build cost per m2), never as a share of the home's market value. */
  const cost = Math.max(1500, Math.round(45 * eraBuildCostPerM2(S.country, S.year)));
  if (S.money.cash < cost) {
    return { ok: false, msg: `Need ${formatMoney(cost, S.country)} for the building permit and the +45 m² extra wing.` };
  }
  { const paid = purchase(S, cost, `+45 m² architectural wing extension (${prop.name})`, 'cash', { category: 'housing' }); if (!paid.ok) return paid; }
  const ppm=(prop.nativeValue||1)/Math.max(1,pricedPropertyArea(prop));
  const outdoorBefore=outdoorAnnualBudget(prop,ppm);
  Object.assign(prop,areas,{gardenM2:areas.gardenM2-45,footprintM2:areas.footprintM2+45});
  prop.outdoorAnnualNative=Math.max(0,(prop.outdoorAnnualNative||0)+outdoorAnnualBudget(prop,ppm)-outdoorBefore);
  prop.hasExtension = true;
  prop.areaM2 = (prop.areaM2 || 140) + 45;
  prop.indoorM2=prop.areaM2;
  prop.rooms = (prop.rooms || 3) + 1;
  const ext = scalePropertyValue(S, prop, 1.19);
  recordJournal(S, `Got the building permit and built a +45 m² extra wing onto ${prop.name} (now ${prop.areaM2} m²). It is now worth about ${aboutMoney(ext.after, S.country)}, up from about ${aboutMoney(ext.before, S.country)} (+19%).${sittingTenantRentNote(prop)}`, 'milestone');
  return { ok: true, msg: `Expanded ${prop.name} to ${prop.areaM2} m² (+19% value)!` };
}

export function customizePlayerAppearance(S, field, rawVal) {
  ensureExtendedState(S);
  if (!S.player.appearance) S.player.appearance = { seed: S.seed || 17 };
  const app = S.player.appearance;

  if (field === 'headwearMode') {
    const mode = String(rawVal || 'auto');
    const fits = mode === 'auto' || mode === 'none'
      || (mode === 'hijab' && S.player.gender === 'f' && S.player.age >= 12)
      || ((mode === 'shemagh' || mode === 'ghutra') && S.player.gender === 'm' && S.player.age >= 14);
    if (!fits) return { ok: false, msg: `That headwear does not fit you at ${S.player.age}. Pick one that matches your age.` };
    app.headwearMode = mode;
    return { ok: true, msg: 'Updated cultural headwear style.' };
  }
  if (field === 'inkArchetype') {
    /* Batch18: the drawing must fit the person (age and sex), same bands the
       Looks screen offers. 'auto' always fits. */
    const ia = INK_PORTRAIT_ARCHETYPES.find(x => x.id === String(rawVal || 'auto'));
    if (!ia) return { ok: false, msg: 'That drawing is not on the list.' };
    if (!inkArchetypeFits(ia, S.player)) return { ok: false, msg: `That drawing does not fit you at ${S.player.age}. Pick one that matches your age.` };
    app.portraitMode = 'ink';
    app.inkArchetype = ia.id;
    return { ok: true, msg: 'Drawing chosen.' };
  }
  if (field === 'portraitMode') {
    app.portraitMode = rawVal === 'vector' ? 'vector' : 'ink';
    return { ok: true, msg: `Portrait style: ${app.portraitMode === 'ink' ? 'ink and watercolor drawing' : 'drawn portrait you can adjust'}` };
  }

  const numVal = Number(rawVal || 0);
  const allowedNumeric = new Set(['skinToneIdx', 'faceShapeIdx', 'hairStyleIdx', 'hairColorIdx', 'irisIdx', 'beardStyleIdx', 'eyewearIdx', 'wardrobeIdx']);
  if (!allowedNumeric.has(field)) return { ok: false, msg: 'Invalid appearance attribute.' };
  if (field === 'beardStyleIdx' && numVal > 0 && !(S.player.gender === 'm' && S.player.age >= 18)) {
    return { ok: false, msg: `A beard does not fit you at ${S.player.age}. Pick a look that matches your age.` };
  }

  if (field === 'wardrobeIdx' && S.player.age >= 18) {
    const fee = Math.round(convertCurrency(180, 'usa', S.country, S.year));
    if (!app.tailored && S.money.cash >= fee) {
      walletMove(S, -fee, 'Tailor wardrobe fitting', 'lifestyle');
      app.tailored = true;
      S.player.vitals.looks = clamp((S.player.vitals.looks || 65) + 4);
      S.skills.charisma = clamp((S.skills.charisma || 45) + 3);
      return { ok: true, msg: 'Tailored clothes made to measure (+4 Looks, +3 Charisma, +Interview Edge).' };
    }
  }
  app[field] = numVal;
  return { ok: true, msg: 'Appearance updated!' };
}

/* ============================================================================
   v2.12 W6 — APPEARANCE VERBS: a haircut and an outfit are REAL choices,
   not another free portrait toggle. Each states its price and its looks /
   charisma change, charges money, writes the change onto the person record,
   and a haircut makes a real person react (affection moves on their record).
   The free portrait toggles above (edit-appearance) stay untouched.
   ========================================================================== */

export const HAIRCUT_STYLES = [
  { id: 'classic_trim', label: 'Classic Trim', priceUsd: 15, looks: 1, charisma: 0 },
  { id: 'fade', label: 'Skin Fade', priceUsd: 25, looks: 2, charisma: 1 },
  { id: 'executive', label: 'Cut and shave', priceUsd: 45, looks: 3, charisma: 2 },
  { id: 'salon_restlye', label: 'Salon restyle', priceUsd: 70, looks: 4, charisma: 2 },
  { id: 'celebrity', label: 'Top salon, full restyle', priceUsd: 150, looks: 5, charisma: 3 }
];

export const OUTFIT_STYLES = [
  { id: 'thrift', label: 'Vintage Thrift Fit', priceUsd: 40, looks: 1, charisma: 1 },
  { id: 'street', label: 'Streetwear Drop', priceUsd: 120, looks: 2, charisma: 2 },
  { id: 'smart', label: 'Smart Casual Set', priceUsd: 250, looks: 3, charisma: 2, minAge: 14 },
  { id: 'power', label: 'Business Power Suit', priceUsd: 600, looks: 4, charisma: 3, minAge: 18 },
  { id: 'gala', label: 'Designer Evening Look', priceUsd: 1500, looks: 5, charisma: 4, minAge: 18 }
];

export function getHaircut(S, styleId) {
  ensureExtendedState(S);
  const style = HAIRCUT_STYLES.find(s => s.id === styleId);
  if (!style) return { ok: false, msg: 'Haircut not offered.' };
  /* Weak5-E: a second cut in the same month charged again and farmed
     looks/charisma/affection. One cut a month; the repeat is free. */
  const lastCut = S.player.appearance?.haircut;
  if (lastCut && lastCut.year === S.year && lastCut.month === S.month)
    return { ok: false, msg: 'You already had a haircut this month. It still looks fresh.' };
  const fee = Math.round(eraUsdCost(style.priceUsd, S.country, S.year));
  if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for a ${style.label}.` };
  walletMove(S, -fee, `Haircut: ${style.label}`, 'lifestyle');
  S.player.vitals.looks = clamp((S.player.vitals.looks || 65) + style.looks);
  if (style.charisma) S.skills.charisma = clamp((S.skills.charisma || 45) + style.charisma);
  if (!S.player.appearance) S.player.appearance = { seed: S.seed || 17 };
  S.player.appearance.haircut = { styleId: style.id, label: style.label, year: S.year, month: S.month };
  /* A real person reacts: spouse first, then a parent, then anyone close
     who is alive. Their affection moves on their own record. */
  const candidates = [
    ...(S.relations.spouseIds || []), S.relations.fatherId, S.relations.motherId,
    ...(S.relations.childIds || []),
    ...Object.keys(S.people || {}).filter(id => id !== 'player')
  ];
  let reactor = null;
  for (const pid of candidates) {
    const p = pid && S.people[pid];
    if (p && p.alive && p.rel && pid !== 'player') { reactor = p; break; }
  }
  let reaction = '';
  if (reactor) {
    rememberDeed(S, reactor, 'proud_moment', `Loved your new ${style.label} haircut.`, { affection: 3, respect: 1 });
    reaction = ` ${reactor.firstName || 'Someone close'} loved it (+3 affection).`;
  }
  recordJournal(S, `Got a ${style.label} haircut (${formatMoney(fee, S.country)}), looks ${Math.round(S.player.vitals.looks)}%.${reaction}`, 'lifestyle');
  return { ok: true, msg: `Fresh ${style.label}! Looks +${style.looks}${style.charisma ? `, Charisma +${style.charisma}` : ''}.${reaction}` };
}

export function buyOutfit(S, styleId) {
  ensureExtendedState(S);
  const style = OUTFIT_STYLES.find(s => s.id === styleId);
  if (!style) return { ok: false, msg: 'Outfit not offered.' };
  if (style.minAge && S.player.age < style.minAge)
    return { ok: false, msg: `The ${style.label} is adult clothing. It opens at ${style.minAge}; you are ${S.player.age}.` };
  /* Weak5-E: same-month outfit repeats farmed looks/charisma. */
  const lastOutfit = S.player.appearance?.outfit;
  if (lastOutfit && lastOutfit.year === S.year && lastOutfit.month === S.month)
    return { ok: false, msg: 'You already bought a new outfit this month. Wear it first.' };
  const fee = Math.round(eraUsdCost(style.priceUsd, S.country, S.year));
  if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for the ${style.label}.` };
  walletMove(S, -fee, `Outfit: ${style.label}`, 'lifestyle');
  S.player.vitals.looks = clamp((S.player.vitals.looks || 65) + style.looks);
  S.skills.charisma = clamp((S.skills.charisma || 45) + style.charisma);
  if (!S.player.appearance) S.player.appearance = { seed: S.seed || 17 };
  S.player.appearance.outfit = { styleId: style.id, label: style.label, year: S.year, month: S.month };
  recordJournal(S, `Bought the ${style.label} (${formatMoney(fee, S.country)}), looks ${Math.round(S.player.vitals.looks)}%, charisma ${Math.round(S.skills.charisma)}.`, 'lifestyle');
  return { ok: true, msg: `New look: ${style.label}! Looks +${style.looks}, Charisma +${style.charisma}.` };
}

/* ============================================================================
   6. MONTHLY & ANNUAL MEGA-SYSTEMS TICK (Called from gameLoop.js!)
   ========================================================================== */
export function tickMegaSystemsMonthly(S) {
  settleBondMaturities(S);
  /* Batch20: supervised practice months count here; finishing grants
     the licence and is journalled once, at the deed. */
  for (const done of tickRecognitionMonthly(S)) {
    recordJournal(S, `Supervised practice done. You now hold ${done.label} and can practise in ${countryNameInSentence(S.country)}.`, 'milestone');
  }
  /* Batch20: a clinic or law firm premises licence runs three
     years. Renewal is charged when it runs out, on the business
     record, so an open practice is never trading unlicensed. */
  for (const biz of S.career?.businesses || []) {
    const pl = biz && !biz.dead && biz.premisesLicence;
    if (!pl || pl.validUntilYear >= S.year) continue;
    const quote = launchLicenceQuote(S, biz.typeId, biz.country || S.country);
    const fee = quote?.premisesFeeLocal || pl.feeLocal || 0;
    if (fee > 0) walletMove(S, -fee, `${pl.label} renewal for ${biz.name}`, 'business');
    pl.feeLocal = fee; pl.issuedYear = S.year; pl.issuedMonth = S.month;
    pl.validUntilYear = S.year + 3;
    recordJournal(S, `${pl.label} for ${biz.name} renewed for ${formatMoney(fee, S.country)}, current until ${pl.validUntilYear}.`, 'business');
  }
  tickCivilClaims(S);
  tickHardLife(S);
  tickWorkplaceHard(S);
  tickCommute(S);
  tickCarBreakdowns(S);
  migrateBuildingUnits(S);
  tickSaleOffers(S);
  /* A sale closes only on an accepted offer. An old save can carry a
     closing month with no offer accepted; that date is not a buyer,
     so the listing waits for one instead of closing on its own. */
  for(const prop of [...(S.housing.properties||[])])for(const u of [...(prop.units||[])])if(u.salePending&&S.year*12+S.month>=u.salePending.dueAt){if(!u.salePending.accepted){u.salePending.dueAt=S.year*12+S.month+999;continue;}const res=completeUnitSale(S,u.id);if(!res.ok){u.salePending.dueAt++;recordJournal(S,`Sale of ${u.unitLabel} delayed: ${res.msg}`,'housing');}}
  for(const prop of [...(S.housing.properties||[])])if(prop.salePending&&S.year*12+S.month>=prop.salePending.dueAt){if(!prop.salePending.accepted){prop.salePending.dueAt=S.year*12+S.month+999;continue;}const res=sellOwnedProperty(S,prop.id,{complete:true});if(!res.ok){prop.salePending.dueAt++;recordJournal(S,`Sale of ${prop.name} delayed: ${res.msg}`,'housing');}}

  ensureExtendedState(S);
  tickPetsYearly(S);
  saneHomeAfterResidence(S);
  tickOldAgeCareMonthly(S);
  tickRoomItemsMonthly(S);
  /* Weak25-B: standing spend, withdrawal, treatment progress and
     the family/work drag run here, before the adult-only return so
     a young painkiller reliance is not frozen until 18. */
  tickHabitDependenceMonthly(S);
  /* Weak26-B: licence lapse/grace/suspension warnings and the
     negligence-claim roll for a practising professional. */
  tickProfessionalStandingMonthly(S);
  /* Weak26-C: protection subscriptions, warranty faults and scams. */
  tickConsumerMonthly(S);
  /* Weak32-B: firm answers, ombudsman decisions, class payouts,
     disclosure fallout, mediation/court hearings, rare generation. */
  tickRedressMonthly(S);
  /* Weak33-B: party dues/expulsion, jury fines and summonses,
     recall drives, banded local tax top-up/rebate and arrears. */
  tickCivicLocalMonthly(S);
  /* Weak32-C: privacy answers, breach fraud/compensation, clone
     takedowns, child purchases, limit cooling, breach/clone rolls. */
  tickDigitalMonthly(S);
  /* Weak26-D: prepaid funeral instalments and grave upkeep. */
  tickCareFundingMonthly(S); /* Weak31-B: capacity, attorney bills, assessments, deferred interest — before the care bill */
  tickFuneralWishesMonthly(S);
  tickDeathAdminMonthly(S); /* Weak37-D: grant issue, survivor pay, headstone upkeep, anniversary */
  S.money._lastGoldUnitPrice = goldPricePerGram(S.country, S.year, 21);
  /* Weak20-C: an apprenticeship can start at 16, so its monthly tick
     runs before the adult-only return below. */
  tickTradesMonthly(S);
  tickAdultLearningMonthly(S); /* Weak35-D: module fees, standing, basic-skills completion, sponsorship clawback */
  if (S.player.age < 18) return;

  /* 1. UAE Nafis top-up now runs inside the ONE monthly settlement
     (economyEngine settleRecurringHouseholdItems) — removed here (D3). */

  /* 2. Saudi Special Talent / Executive Premium Residency Automatic Check (2024+!) */
  if (
    S.country === 'sau' &&
    S.year >= 2024 &&
    !S.legal.citizenships.includes('sau') &&
    S.legal.residency.kind !== 'golden_visa' &&
    S.career.employed &&
    S.career.job
  ) {
    const gross = S.career.job.monthlyGross;
    const medTalent = S.career.job.track === 'medicine' && S.credentials.licenses.includes('lic_sau_scfhs') && gross >= 35000;
    const execTalent = gross >= 80000;
    if (medTalent || execTalent) {
      transitionResidency(S, 'golden_visa', { permitName: 'Saudi Special Talent Premium Residency (Iqama Mumayaza)', expiresYear: S.year + 5, force: true });
      recordJournal(S, `Qualified for Saudi Special Talent Premium Residency (Iqama Mumayaza). Exempt from Kafala & Nitaqat!`, 'visa');
    }
  }

  /* 3. Staff wages & solar savings now run inside the ONE monthly
     settlement — removed here (D3). */

  /* 3B. Gam'iya now runs inside the ONE monthly settlement — removed
     here (D3). The settlement's version also puts the contribution and the
     payout into the monthly summary buckets, which this tick never did. */

  /* 3C. Postgraduate and apprenticeship progression. Weak20-C: neither
     is elapsed time any more — standing reviews, thesis/training
     milestones, repeat years and dismissal live in tradesPostgrad.js;
     the award below runs only when that tick says the programme is
     ready to award. */
  if (S.postgrad && S.postgrad.active) {
    if (tickPostgradMonthly(S) === 'ready') {
      const done = S.postgrad.active;
      S.postgrad.active = null;
      S.postgrad.completed.push({ tier: done.tier, label: done.label, year: S.year,country:done.country,uniId:done.uniId,uniName:done.uniName||null,city:done.city||null,majorId:done.majorId||null });
      registerCertificate(S, { id: `postgrad:${done.tier}`, label: done.label, institution: done.uniName || null, year: S.year, country: done.country, kind: 'postgraduate' });
      if(done.international)grantGameGraduatePermit(S,done.tier==='fellowship_phd'?'phd':'masters',done.majorId);
      S.player.vitals.smarts = clamp(S.player.vitals.smarts + (done.tier === 'fellowship_phd' ? 9 : 6));
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 12);
      if (S.career.employed && S.career.job) {
        /* v2.19 W5 — the enrol buttons promise +26% (MSc/MBA) and +42%
           (Fellowship/PhD), and the market/ladder pay uses the same
           1.26/1.42 boost (careerEducationEngine pgBoost). The completion
           raise here used 1.22/1.32, so a player who finished while
           employed got less than the button promised. Now it matches. */
        const mult = done.tier === 'fellowship_phd' ? 1.42 : 1.26;
        S.career.job.monthlyGross = Math.round(S.career.job.monthlyGross * mult);
      }
      recordJournal(S, `Awarded your ${done.label}! ${S.career.employed && S.career.job ? `Your pay rose to ${formatMoney(S.career.job.monthlyGross, S.country)} a month.` : 'Recruiters can now see the qualification on your record.'}`, 'milestone');
    }
  }

  /* Creator income, home-clinic fees and the syndicate pension now run
     inside the ONE monthly settlement — removed here (D3). */

  /* 3D. Insurance premiums & pet care now run inside the ONE monthly
     settlement — removed here (D3). */

  /* 4–5. BNPL splits and credit-card minimums/interest now run inside the
     ONE monthly settlement with the shared missed-payment chain (D3/D14):
     late fee -> score hit -> warning -> plan cancelled / limit cut. The
     old tick paid BNPL even when broke and accrued card interest silently. */

  /* 6a. Plot history: permit, clearing, tenant court, frozen rent, municipal fines. */
  for (const land of [...S.housing.lands]) {
    if (land.permit?.state === 'pending') { land.permit.monthsLeft -= 1; if (land.permit.monthsLeft <= 0) { land.permit = { state: 'granted' }; recordJournal(S, `Building permit granted at ${land.name}.`, 'housing'); } }
    if ((land.clearingMonths || 0) > 0) land.clearingMonths -= 1;
    const t = land.plotHistory?.tenant;
    if (t && !t.resolved) walletMove(S, toPlayer(S, land, t.frozenRentMonthlyNative), `Frozen old-law rent at ${land.name}`, 'housing');
    if (t?.resolved === 'court_pending') { t.courtMonthsLeft -= 1; if (t.courtMonthsLeft <= 0) { t.resolved = 'court'; recordJournal(S, `Tenant forcing out decided at ${land.name}: the building is empty.`, 'housing'); } }
    const bp0 = land.buildProject;
    if (bp0?.unpermitted) rollMunicipalFine(S, { label: land.name, basePlayer: bp0.fineBasePlayer || bp0.totalCostPlayer || 0, risk: FINE_MODEL.unpermittedBuildRisk });
    tickNeighbourWorks(S, land);
  }
  for (const prop of [...(S.housing.properties || [])]) {
    if (prop.spec?.roofRoom === 'unpermitted') rollMunicipalFine(S, { label: prop.name, basePlayer: prop.valueInPlayerMoney || 0, risk: 0.08 });
    if (prop.elevators?.length) tickElevatorsMonthly(S, prop);
  }
  tickPenthouseConversions(S); /* permit, then work, then the penthouse is a unit like any other */
  /* 6. Active Custom Land Construction Month-by-Month Progress! */
  for (const land of [...S.housing.lands]) {
    const bp = land.buildProject;
    if (!bp) continue;
    if (bp.stages) {
      if (bp.court) { bp.court.monthsLeft-=1; if(bp.court.monthsLeft<=0){const risk=CONTRACTOR_RISK[bp.court.tier]||CONTRACTOR_RISK.standard;const won=rand(S)<risk.courtWin;const rec=won?Math.round(bp.court.advance/2):0;if(rec)walletMove(S,rec,`Court recovery: contractor case at ${land.name}`,'housing');recordJournal(S,`Court case decided at ${land.name}: ${won?'won':'lost'}, recovered ${formatMoney(rec,S.country)}.`,'housing');bp.court=null;} continue; }
      if (bp.failure) { bp.failure.ageMonths=(bp.failure.ageMonths||0)+1; if(bp.failure.kind==='late'&&bp.failure.ageMonths>1) resolveBuildFailure(S,land.id,'accept_delay'); continue; }
      const stage=bp.stages[bp.stageIndex];
      if(bp.mobilisingMonthsLeft>0){bp.mobilisingMonthsLeft-=1;bp.progressPct=0;if(bp.mobilisingMonthsLeft<=0)recordJournal(S,`Mobilisation finished at ${land.name}: cranes are up and excavation has started.`,'housing');continue;}
      stage.monthsLeft-=1; bp.monthsLeft-=1;
      bp.progressPct=Math.min(100,Math.round(((bp.totalMonths-bp.monthsLeft)/Math.max(1,bp.totalMonths))*100));
      if(stage.monthsLeft>0) continue;
      stage.state='done';
      if(bp.stageIndex>=bp.stages.length-1){ bp.monthsLeft=0; }
      else { bp.stageIndex+=1; const next=bp.stages[bp.stageIndex]; next.state='active'; const paidStage=payBuildStage(S,land,bp,next); if(!paidStage.ok){bp.stageIndex-=1;stage.state='active';stage.monthsLeft=1;bp.monthsLeft+=1;continue;} rollBuildFailure(S,land,bp,next); continue; }
      if(!(bp.monthsLeft<=0&&bp.remainingDrawPlayer<=0)) continue;
      var draw=0;
    } else {
    var draw=Math.min(bp.monthlyDrawPlayer,bp.remainingDrawPlayer??bp.monthlyDrawPlayer*bp.monthsLeft);
    }
    if (S.money.cash < draw && S.money.savings > 0) {
      const pull = Math.min(S.money.savings, draw - S.money.cash);
      moveBalance(S, 'savings', -pull, 'Savings transfer for construction draw', 'bank');
      walletMove(S, pull, 'Savings transfer for construction draw', 'bank');
    }
    if (S.money.cash >= draw) {
      walletMove(S, -draw, `Construction draw: ${bp.label}`, 'housing');
      if(!bp.stages){bp.remainingDrawPlayer=Math.max(0,(bp.remainingDrawPlayer??bp.monthlyDrawPlayer*bp.monthsLeft)-draw);bp.monthsLeft -= 1;}
      bp.progressPct = Math.min(100, Math.round(((bp.totalMonths - bp.monthsLeft) / bp.totalMonths) * 100));
      if (bp.monthsLeft <= 0 && bp.remainingDrawPlayer<=0) {
        /* Construction Completed -> Converts into high-equity finished Property! */
        /* v531: the development equity is the old 28% scaled by the contractor's quality, and the cost already carries the finish, the floors and the coverage */
        const sp = bp.spec || null;
        const qual = (sp ? (CONTRACTORS.find(c => c.id === sp.contractorId) || { quality: 1 }).quality : 1) * (bp.qualityMult||1);
        const fin = FINISHING_TIERS.find(f => f.id === bp.finishId) || { rentMult: 1, canLive: true };
        const footprintBuilt = sp ? specQuote(sp, land.areaM2, specRates(S, land, sp)).footprintM2 : Math.round(land.areaM2 * .65);
        const finishedNativeVal = Math.round((landNativeValueNow(S, land) + bp.totalInvestedNative) * (1 + 0.28 * qual));
        const newProp = {
          id: nextId(S, 'prop'),
          catalogId: land.catalogId,
          name: `Custom-Built ${bp.label} (${land.city})`,
          shape: bp.shape,
          finishing: bp.finishId,
          furnishedRooms: {},
          upgrades: [],
          country: land.country,
          city: land.city,
          /* A villa/chalet keeps the spec's bedrooms and bathrooms exactly;
             rooms counts both, plus living room and kitchen. */
          rooms: sp && sp.bedrooms ? sp.bedrooms + (sp.bathrooms || 0) + 2 : (bp.shape === 'apartment' ? 8 : 5), spec: sp, bedrooms: sp ? sp.bedrooms : undefined, bathrooms: sp ? sp.bathrooms : undefined, floors: sp ? sp.floors : undefined,
          areaM2: bp.builtArea,
          indoorM2:bp.builtArea,
          plotM2:land.areaM2,
          footprintM2:footprintBuilt,
          gardenM2:Math.max(0,land.areaM2-footprintBuilt),
          hasGarden:land.areaM2-footprintBuilt>0,poolM2:sp&&sp.pool?30:0,terraceM2:sp&&sp.terrace!=='none'?Math.round(footprintBuilt*0.25):0,shops:sp?sp.shops:0,districtStanding:sp?specQuote(sp,land.areaM2,specRates(S,land,sp)).standingLabel:null,burglaryMult:sp?specQuote(sp,land.areaM2,specRates(S,land,sp)).burglaryMult:1,courtyardM2:0,parkingM2:0,
          outdoorAnnualNative:Math.round(finishedNativeVal/Math.max(1,bp.builtArea)*Math.max(0,land.areaM2-footprintBuilt)*.001),
          nativeValue: finishedNativeVal,
          purchaseYear: S.year, purchaseMonth: S.month, boughtYear: S.year, boughtMonth: S.month, valueYear: S.year,
          valueInPlayerMoney: Math.round(convertCurrency(finishedNativeVal, land.country, S.country, S.year)),
          nativeMonthlyRent: 0, canLive: !!fin.canLive && specType(bp.typeId).livable !== false, monthlyServiceNative: sp ? specQuote(sp, land.areaM2, specRates(S, land, sp)).serviceMonthlyNative : 0,
          contractorQuality: qual, defectAccepted: !!bp.defectAccepted,
          elevators: sp&&sp.liftCount?Array.from({length:sp.liftCount},(_,i)=>{const eq=elevatorQuote(sp,eraBuildCostPerM2(land.country,S.year));return{id:nextId(S,'elev'),model:sp.elevatorModel,capacity:sp.liftCapacity,finish:sp.elevatorFinish,floors:sp.floors,installedYear:S.year,installedMonth:S.month,ageMonths:0,priceNative:eq.eachNative,repairs:[],state:'working',downMonths:0};}):[],
          serviceBaseNative: sp?specQuote(sp,land.areaM2,specRates(S,land,sp)).serviceMonthlyNative-Math.round(specQuote(sp,land.areaM2,specRates(S,land,sp)).elevatorMonthlyNative/Math.max(1,specQuote(sp,land.areaM2,specRates(S,land,sp)).households)):0,
          serviceHouseholds: sp?specQuote(sp,land.areaM2,specRates(S,land,sp)).households:1, buildingStaff: sp ? (()=>{const q=specQuote(sp, land.areaM2, specRates(S, land, sp));const out=[];const bawab=land.country==='egy';if(q.guardWageNative)out.push({roleKey:'security',name:bawab?'Gate Guard (Bawab)':'Gate guard',monthlyCostNative:q.guardWageNative});if(q.doormanWageNative)out.push({roleKey:'security',name:bawab?'Man at the door (Bawab)':'Man at the door',monthlyCostNative:q.doormanWageNative});return out;})() : [],
          specRentMult: sp ? (specQuote(sp, land.areaM2, specRates(S, land, sp)).rentMult / Math.max(0.0001, fin.rentMult || 1)) : 1, /* v646 - set below from the one rent owner; was a typed 7.5% x the finish */
          rentedOut: land.country !== S.country,
          nativeInstallmentRemaining: bp.loan ? Math.round(convertCurrency(bp.loan.monthlyLocal * bp.loan.months, S.country, land.country, S.year)) : 0,
          installmentRemaining: bp.loan ? bp.loan.monthlyLocal * bp.loan.months : 0,
          nativeMonthlyInstallment: bp.loan ? Math.round(convertCurrency(bp.loan.monthlyLocal, S.country, land.country, S.year)) : 0,
          monthsLeft: bp.loan ? bp.loan.months : 0,
          bankLoan: bp.loan ? { ...bp.loan, monthlyNative: Math.round(convertCurrency(bp.loan.monthlyLocal, S.country, land.country, S.year)) } : null,
          coOwners: land.coOwners || [], ownershipSharePct: land.ownershipSharePct
        };
        if ((fin.rentMult || 0) > 0) writeStoredRent(S, newProp); /* v676aw - one writer for the stored rent */
        ensureBuildingUnits(S, newProp); /* a block of flats is handed over as flats, each lettable/sellable/liveable on its own */
        S.housing.properties.push(newProp);
        land.buildProject = null;
        S.housing.lands = S.housing.lands.filter(x => x.id !== land.id);
        checkRealEstateResidencyUnlocks(S, newProp);
        const liftNote=newProp.elevators.length?(()=>{const e0=newProp.elevators[0];return `, with ${newProp.elevators.length} ${elevatorModel(e0.model).label.toLowerCase()}${newProp.elevators.length===1?'':'s'} at ${newProp.name} carrying ${e0.capacity} persons, serving ${e0.floors} floors, running costs in the service charge`;})():'';
        recordJournal(S, `Construction completed! Handed keys to your custom-built ${newProp.name}, valued at about ${aboutMoney(newProp.valueInPlayerMoney, S.country)} (+${Math.round(28 * qual)}% over the land and what you spent)${newProp.units?.length?`. It is ${newProp.units.length} flats: open the building to let, holiday-let, sell or move into each flat on its own`:''}${liftNote}!`, 'milestone');
      }
    }
  }

  /* 7. Annual Investment Returns & Collectible Watch/Jewelry Appreciation (December rollover) */
  if (S.month === 12) {
    const iqAlpha = Math.max(0, ((S.skills?.financialIq || 42) - 50) * 0.0005);
    for (const pos of S.investments) {
      const spec = GLOBAL_MARKET_ASSETS.find(a => a.id === pos.assetId);
      if (!spec) continue;
      /* Weak15-A: one December return per position per year. The
         yearly turn calls this once, but nothing stopped a second
         December tick paying a second full year. */
      if (pos.lastReturnYear === S.year) continue;
      pos.lastReturnYear = S.year;
      const shock = (rand(S) - 0.5) * 2 * spec.volatility;
      /* The year's yield, not the modern row figure (T-Bills 2005). */
      const meanRet = marketAssetYield(spec, S.year);
      /* Weak25-D: Ethereum pays no "dividend"; staking yield exists
         only from the 2022 merge era (modelled), and a player's
         financial IQ does not move Bitcoin. Crypto takes its own
         crash-shaped return and its own floor. */
      const divPct = spec.id === 'tbill_egy' ? meanRet
        : spec.id === 'cry_eth' ? (S.year >= 2022 ? (spec.dividendPct || 0) : 0)
        : (spec.dividendPct || 0);
      const totalRet = isCryptoAsset(spec)
        ? cryptoAnnualReturn(spec, S.year, rand(S), rand(S))
        : Math.max(-0.42, meanRet + iqAlpha + shock);
      /* Weak15-A: the return is earned lot by lot over the months
         each lot was held into December. Buying in November used to
         collect a full year's gain and payout one month later, and a
         position under 10 was floored back up to 10 every December
         (measured: 1 invested became 10). A lot from an older save
         with no date is treated as held the full year. The payout
         is withheld at the country's modelled investment rate. */
      const decAbs = S.year * 12 + 12;
      if (!Array.isArray(pos.lots) || !pos.lots.length)
        pos.lots = [{ principal: pos.costBasisLocal || pos.valueLocal, valueLocal: pos.valueLocal, boughtAbs: decAbs - 12, legacy: true,
          ...(BOND_TERM_MONTHS[spec.id] ? { maturityAbs: decAbs + BOND_TERM_MONTHS[spec.id], couponPct: spec.dividendPct || 0 } : {}) }];
      const lotSum = pos.lots.reduce((n, l) => n + Math.max(0, Number(l.valueLocal ?? l.principal) || 0), 0);
      if (lotSum > 0 && Math.abs(lotSum - pos.valueLocal) > pos.lots.length)
        for (const lot of pos.lots) lot.valueLocal = Math.round(Math.max(0, Number(lot.valueLocal ?? lot.principal) || 0) * pos.valueLocal / lotSum);
      let divGross = 0;
      for (const lot of pos.lots) {
        const held = Math.max(0, Math.min(12, decAbs - (Number(lot.boughtAbs) || decAbs - 12))) / 12;
        const lotValue = Math.max(0, Number(lot.valueLocal ?? lot.principal) || 0);
        divGross += Math.round(lotValue * divPct * held);
        lot.valueLocal = Math.max(0, Math.round(lotValue * (1 + (totalRet - divPct) * held)));
      }
      pos.valueLocal = pos.lots.reduce((n, l) => n + Math.max(0, Math.round(l.valueLocal || 0)), 0);
      const divTax = Math.round(divGross * investmentTaxRateFor(S.country, S.year, pos.assetId));
      const divCash = divGross - divTax;
      if (divCash > 0) {
        walletMove(S, divCash, `${spec.id === 'cry_eth' ? 'Staking rewards (modelled)' : 'Annual share of profit paid to owners/coupon'}: ${marketPositionName(S, pos)}${divTax > 0 ? ` (${formatMoney(divTax, S.country)} tax withheld)` : ''}`, 'investment');
      }
      /* Weak25-D custody: where the coins sit can lose them. One
         roll a year, stamped with the return year above, so a
         second December tick cannot take them twice. */
      if (isCryptoAsset(spec) && pos.valueLocal > 0) {
        const risk = cryptoCustodyRisk(pos.custody);
        if (rand(S) < risk.chance) {
          const lost = Math.round(pos.valueLocal * risk.lossPct);
          for (const lot of pos.lots) lot.valueLocal = Math.max(0, Math.round((lot.valueLocal || 0) * (1 - risk.lossPct)));
          pos.valueLocal = pos.lots.reduce((n, l) => n + Math.max(0, Math.round(l.valueLocal || 0)), 0);
          recordJournal(S, pos.custody === 'self'
            ? `Part of the seed phrase for your ${marketPositionName(S, pos)} wallet was lost and could not be recovered: ${formatMoney(lost, S.country)} of coins is gone for good (modelled custody risk). ${formatMoney(pos.valueLocal, S.country)} remains.`
            : `The exchange holding your ${marketPositionName(S, pos)} failed and withdrawals froze: ${formatMoney(lost, S.country)} of coins is gone (modelled custody risk, the Mt. Gox / FTX shape). ${formatMoney(pos.valueLocal, S.country)} was recovered.`, 'money');
        }
      }
    }
    /* Weak25-D: the family foundation grants once each December. */
    tickFoundationDecember(S);

    const localInf = Math.max(0, inflationRate(S.country, S.year) / 100);
    for (const inv of S.inventory) {
      /* Weak14-B: a collectible bought this December has not held a
         year of value growth. Appreciation is for items owned through
         the year, once a year; buying in December and selling in
         January used to collect a full year of it in a month. */
      if (inv.appreciates && Number(inv.boughtYear) < S.year
          && inv.lastAppreciatedYear !== S.year) {
        inv.lastAppreciatedYear = S.year;
        inv.valueLocal = Math.round(inv.valueLocal * (1 + localInf + 0.03));
      }
    }

    /* 8. Architectural Wear, Macro Appreciation, School-District Impact & Weekly Focus Evolution */
    for (const pr of (S.housing.properties || [])) {
      const wear = pr.rentedOut && pr.tenantMode === 'short_term' ? 4 : 2;
      pr.conditionPct = clamp((pr.conditionPct ?? 100) - wear, 35, 100);
      /* No growth is added here. Each December this multiplied the price by the era's property share (up to +16%) on top of the
         country's house-price history that the value owner already applies, so a home gained twice. Its value is the owner's. */
      setPropertyValueLocal(S, pr);
    }

    const curHome = S.housing.properties.find(p => p.id === S.housing.currentHomeId);
    if (curHome) {
      if (['villa', 'mansion', 'twin_house', 'townhouse', 'penthouse', 'duplex'].includes(curHome.shape)) {
        S.player.vitals.stress = clamp(S.player.vitals.stress - 4);
        S.skills.wasta = clamp((S.skills.wasta || 35) + 1);
        for (const cid of S.relations.childIds) {
          const ch = S.people[cid];
          if (ch && ch.alive && ch.age >= 5 && ch.age <= 18) ch.vitals.smarts = clamp(ch.vitals.smarts + 2);
        }
      }
      const rem = curHome.remodeledRooms || [];
      if (rem.includes('diplomatic_majlis')) {
        S.skills.wasta = clamp((S.skills.wasta || 35) + 3);
        adjustReputation(S, 2); /* through the owner: gains shrink as the name grows, and monthly decay means a room alone cannot hold a name up */
      }
      if (rem.includes('montessori_lab')) {
        for (const cid of S.relations.childIds) {
          const ch = S.people[cid];
          if (ch && ch.alive && ch.age >= 3 && ch.age <= 18) ch.vitals.smarts = clamp(ch.vitals.smarts + 4);
        }
      }
      if (rem.includes('hammam_spa')) {
        S.player.vitals.health = clamp(S.player.vitals.health + 5);
        S.player.vitals.stress = clamp(S.player.vitals.stress - 8);
      }
    }

    const foc = S.timeBudget?.focus || 'balanced';
    /* Weak15-D: prorated by months lived in this focus during the
       year (an old save with no stamp keeps the full year), and each
       focus needs its subject: long hours need a job, family time
       needs living family, sport needs health to spend. */
    const focusMonths = S.timeBudget?.focusSince
      ? Math.max(0, Math.min(12, S.year * 12 + 12 - S.timeBudget.focusSince + 1)) : 12;
    const fscale = n => Math.round(n * focusMonths / 12);
    if (foc === 'career_surge' && S.career?.employed && S.career.job) {
      S.career.job.performance = clamp(S.career.job.performance + fscale(6));
      S.skills.wasta = clamp((S.skills.wasta || 35) + fscale(3));
      S.player.vitals.stress = clamp(S.player.vitals.stress + fscale(6));
    } else if (foc === 'wellness_longevity' && !isInJail(S)
        && (S.player.vitals.health ?? 70) >= 25) {
      S.player.vitals.health = clamp(S.player.vitals.health + fscale(4));
      S.skills.fitness = clamp((S.skills.fitness || 50) + fscale(4));
      S.player.vitals.stress = clamp(S.player.vitals.stress - fscale(7));
    } else if (foc === 'family_harmony') {
      const family = [...S.relations.spouseIds, ...S.relations.childIds]
        .map(pid => S.people[pid]).filter(np => np && np.alive);
      if (family.length) {
        S.player.vitals.happiness = clamp(S.player.vitals.happiness + fscale(4));
        S.values.familyDevotion = clamp((S.values.familyDevotion || 65) + fscale(2));
        for (const np of family) if (np.rel) np.rel.affection = clamp(np.rel.affection + fscale(3));
      }
    } else if (foc === 'mastery_iq') {
      S.player.vitals.smarts = clamp(S.player.vitals.smarts + fscale(3));
      S.skills.financialIq = clamp((S.skills.financialIq || 40) + fscale(4));
      S.skills.creativity = clamp((S.skills.creativity || 40) + fscale(3));
    }

    /* 9. Record 4D Life Telemetry Snapshot */
    const kinshipAvg = (() => {
      const close = Object.values(S.people).filter(p => p && p.alive && p.id !== 'player' && p.rel);
      if (!close.length) return 60;
      return Math.round(close.reduce((s, p) => s + (p.rel.affection || 50), 0) / close.length);
    })();
    S.telemetryHistory.push({
      age: S.player.age,
      year: S.year,
      netWorth: computeNetWorthLocal(S),
      vitality: Math.round((S.player.vitals.health + (100 - S.player.vitals.stress)) / 2),
      intellect: Math.round((S.player.vitals.smarts + (S.skills.financialIq || 40)) / 2),
      kinship: kinshipAvg
    });
    if (S.telemetryHistory.length > 80) S.telemetryHistory.shift();
  }
}

export function restoreInformationScene(S,saved){
 const labels={business_quit_notice:'Acknowledge',shop_compare:'Done comparing',shop_ask:'Thanks, close advice',card_limit:'Done',trip_compare:'Done comparing'};
 if(!Object.prototype.hasOwnProperty.call(labels,saved?.baseId)||typeof saved.title!=='string'||typeof saved.text!=='string')return null; /* v2.33: hasOwnProperty.call form, absent-ES2022-safe for iOS Safari <15.4 */
 /* Weak8-B: a panel saved with its snapshot actions restores with
    the same real next steps it was queued with, judged against the
    record as it stands now. An old save without a snapshot keeps
    the one dismissal it always had. */
 const actions=Array.isArray(saved.infoSnapshot?.actions)?saved.infoSnapshot.actions.filter(a=>a&&typeof a.label==='string'):[];
 if(!actions.length)return{...saved,choices:[{label:labels[saved.baseId],effect:()=>{}}]};
 const lockFor=(st,a)=>{
  if(a.action==='buy'||a.action==='save'){const item=SHOP_MEGA_CATALOG.find(i=>i.id===a.itemId);if(!item)return 'That item is no longer in the shop.';return a.action==='buy'?shopBuyLock(st,item,shopItemPriceLocal(st,item)):shopSaveLock(st,item);}
  if(a.action==='cardLimit')return cardLimitLock(st,(st.creditCards||[]).find(c=>c.id===a.ccId));
  if(a.action==='cardPay')return cardPayLock(st,(st.creditCards||[]).find(c=>c.id===a.ccId));
  if(a.action==='planTrip')return tripPlanLock(st,vacationFor(st,ALL_VACATIONS.find(v=>v.id===a.destId)));
  return '';
 };
 const run=(st,a)=>{
  if(a.action==='buy')return panelRefusal(st,purchaseShopCatalogItem(st,a.itemId,'cash'),'lifestyle');
  if(a.action==='save')return panelRefusal(st,saveShopItemForLater(st,a.itemId),'lifestyle');
  if(a.action==='cardLimit')return panelRefusal(st,requestCardLimitIncrease(st,a.ccId),'money');
  if(a.action==='cardPay'){const r=payCreditCard(st,a.ccId,true);if(r?.msg)recordJournal(st,/[.!?]$/.test(r.msg)?r.msg:r.msg+'.','money');return r;}
  if(a.action==='planTrip')return panelRefusal(st,planTrip(st,a.destId),'lifestyle');
  return undefined;
 };
 return{...saved,choices:actions.map(a=>({label:a.label,dismiss:a.action==='dismiss',available:st=>!lockFor(st,a),lockReason:()=>lockFor(S,a),effect:st=>run(st,a)}))};
}
