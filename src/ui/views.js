import { swissProcedureFeeLocal } from '../data/consultationFees.js';
import { cardsOnOffer, cardTierHeader } from '../data/cardEra.js';
import { creditScore, familyNameCreditPoints, familyNameInterviewPoints } from '../systems/familyName.js';
import { holdsDegree } from '../systems/qualifications.js';
import { discretionaryLock } from '../core/discretionary.js';
import { listPhrase } from '../core/listPhrase.js';
import { faraidSentence } from '../systems/estateShares.js';
import { whoLivesHere } from '../systems/housingTenancy.js';
import { siblingCompanyLine } from '../systems/siblingCompanies.js';
import { hasFortune, syncParentHoldings, isFortuneParent, familyLedgerView, siblingStakeLine, siblingAssetsLine, parentAssetsLine, siblingEmployerLine, parentsHoldLocal, familyTrustRecord } from '../systems/familyFortune.js';
import { parentsHomeGiftOptions } from '../systems/parentHousing.js';
import { retirementSupportQuote } from '../systems/parentRetirement.js';
import {courtshipMonthsApart} from '../systems/courtshipLife.js';
import{personalLoanGates,loanMonthlyPayment,personalLoanRate,hasValidResidenceForBanking,getAutoInsuranceTier,monthlyAutoInsurancePremium,carInsuranceQuoteMonthly,carRegistrationQuote,closingCostsQuote,autoLoanTerms,monthlyCarFuelCost,carDepreciationPct,autoInsuranceDriverFactor,carCatalogRow,housingMarketLabel}from'../systems/economyEngine.js';
import{renderLicenceRenewalHtml,renderVehicleRegistrationHtml,renderRegistrationCostsHtml,renderRunningCostsHtml,renderRepairsHtml,canRenewRegistration,birthDateText}from'./carDocuments.js';
import{carResaleLocal,carResaleNote}from'../systems/carResale.js';
import{egyAvailabilityFor}from'../data/egyptShowroomAvailability.js';
import{isTrimRow,variantsForBase}from'../data/carVariants.js';
import{egyPriceFor,egyPriceForYear,egyPriceEgp,egyPriceLabel,EGY_CURRENT_LIST_YEAR}from'../data/egyCarListPrices.js';
import { sectorIconHtml, gigIconHtml } from './jobIcons.js';
import { commuteMinutes, commuteModes, COMMUTE_LABEL, licenceOk as commuteLicenceOk } from '../systems/commute.js';
import{renderHiring}from'../systems/companyHiring.js';
import{renderCustomers}from'../systems/companyCustomers.js';
import{renderCompliance}from'../systems/companyCompliance.js';
import{renderContracts}from'../systems/companyContracts.js';
import{renderLots}from'../systems/companyLots.js';
import{renderCompetition}from'../systems/companyCompetition.js';
import{renderNpcCompanyControls}from'../systems/companyNpcControls.js';
import{renderEstateReviews}from'../systems/companyEstateReview.js';
import{renderNpcCompanyEstates}from'../systems/companyEstate.js';
import{renderCompanyTrusts}from'../systems/companyTrust.js';
import{renderCompanyMarital}from'../systems/companyMarital.js';
import{renderBranches}from'../systems/companyBranches.js';
import{renderMigration}from '../systems/companyMigration.js';
import{renderFamilyRota}from '../systems/companyRota.js';
import{renderFamilyOwnership}from '../systems/companyOwnership.js';
import{renderEstateRecord}from '../systems/companyEstate.js';
import{renderDivorceShares}from'../systems/companyDivorceShares.js';
import{renderFamily}from'../systems/companyFamily.js';
import{operatingBase}from'../systems/companyOperatingContent.js';
import{renderEquipment}from'../systems/companyEquipment.js';
import{renderSpace}from'../systems/companySpace.js';
import{renderInputs}from '../systems/companyInputUI.js';
import{renderCatalog}from '../systems/companyCatalog.js';
import{renderOperating}from '../systems/companyOperatingContent.js';
import{renderCompany,companyOpenBlocker,companyOutOfStock}from '../systems/companyLifecycle.js';
import{renderTech}from '../systems/techStartup.js';
import{businessRunway,businessRunwayText}from '../systems/businessGrowth.js';
import{businessSector,businessIllustration,businessHistoryChart}from './businessVisuals.js';
import{shopCategoryIcon}from './shopVisuals.js';
/* v224: ONE LABEL FOR A SHOP CATEGORY. The filter select printed the id upper-cased, the chips printed the raw id and CSS capitalised it,
   so one category read "TV" in one place and "Tv" in the next. Every place asks here; ids stay lower-case for the data. */
/* Batch24: a shelf of many things is named in the plural, the same way
   every time: Phones and Watches beside Furniture and Appliances, never
   Phone / Watch / Laptop / Tablet / Desktop / TV as if one were sold. */
const SHOP_CATEGORY_WORDS = { all: 'All', tv: 'TVs', tvs: 'TVs', phone: 'Phones',
  watch: 'Watches', laptop: 'Laptops', tablet: 'Tablets', desktop: 'Desktops',
  appliance: 'Appliances' };
const selCatOf = (uiState) => String((uiState && uiState.shopCat) || 'all');
export function shopCategoryLabel(id) { const k = String(id ?? ''); return SHOP_CATEGORY_WORDS[k] || (k.charAt(0).toUpperCase() + k.slice(1)); }
import{civilClaimQuote}from '../systems/civilClaims.js';
import{retirementIncomePreview}from '../systems/usRetirement.js';
import{PEOPLE_REQUESTS,peopleRequestAmount}from '../systems/peopleAutonomy.js';
import{personMind,canContactPerson,ensureTryingBySpouse,tryingWithSpouse}from '../systems/personMind.js';
import{spouseMind,SPOUSE_DECISIONS,spouseRequestCost}from '../systems/spouseAutonomy.js';
import{flyingDutyStatus}from '../systems/dutyEligibility.js';
import {RURAL_CABIN} from '../data/ruralCabin.js';
import {hasCurrentLanguage,languageCertStatus} from '../data/languageQualifications.js';
import {ABROAD_LEVELS,ABROAD_SUBJECTS,abroadUniversities,studyAbroadQuote} from '../systems/studyAbroadPlanning.js';
import {propertyAreas,pricedPropertyArea,outdoorAnnualBudget,outdoorAreaSummary} from '../data/propertyAreas.js';
import {familyCoversUniversity,childSchoolQuote,childCourseQuote} from '../systems/educationFunding.js';
import {annualUniversityBudget,universityBudgetRange} from '../data/universityCosts.js';
import {degreeProgramFor,programsForCountry} from '../data/degreePrograms.js';
import {universitySectorLabel} from '../data/institutions.js';
import {LOCAL_PROPERTY_STYLES} from '../data/localPropertyStyles.js';
import {renderHomeTypeArt} from './homeTypeArt.js';
/* ============================================================================
   World Life Complete Edition — 7-Pillar Sub-Tabbed UI & 3D Scene Renderer
   100% of V1's Deep Catalogs + 50% Researched Expansion + 3D & BitLife Visuals.
   ========================================================================== */

import { computeLifeReflection } from '../systems/lifeReflection.js';
import { JOURNAL_KEEP, MONTH_NAMES, FAMILY_TIERS, WEALTH_CLASSES, WEALTH_CLASS_OF_TIER, wealthClassOf, LIFE_AMBITIONS, computeNetWorthLocal, netWorthChangeBreakdown, netWorthLines, receivableCountedLocal, ensureExtendedState, liquidFundsLocal, JOURNAL_REACTIONS, hasHonoredParents, studentDefermentLapsed, isRepairEntry } from '../core/schema.js';
import { fitBannerToCountry, MED_PLACES } from './countryArt.js';
import { COUNTRIES, COUNTRY_IDS, getCountry, countryNameInSentence, formatMoney, aboutMoney, cashHoldWords, isArabMarket, instalmentsWord, savingsCircleWord, savingsCircleTierName, currencyUnitWord, cityLabel, missingCountry } from '../data/countries.js';
import { supportEligible, supportDurationText } from '../data/childSupportTables.js';
import { renderDevelopSubtabHtml } from './propertyDevView.js';
import { renderSiteTabHtml, renderPropertyCompaniesHtml } from './companyConstructionView.js';
import { isConstructionCompany, isPropertyCompany } from '../systems/companyConstruction.js';
import { entryDelta, entryCurrencyIsCurrent } from '../core/ledgerCurrency.js';
import {
  eraLocalCost,
  eraSalary,
  eraDepositRates,
  goldPricePerGram,
  convertCurrency,
  computeMonthlyNetPay,
  incomeTaxNote,
  isNoPersonalIncomeTaxCountry,
  inflationRate,
  eraUsdCost,
  eraLocalHouseCost, eraBuildCostPerM2, statutoryRetirementAge
} from '../data/economy.js';
import { eraLoanRates, monthlyMortgagePayment } from '../systems/worldEvents.js';
import {
  MAJORS,
  EMPLOYERS,
  getSchoolsFor,
  getUniversitiesFor,
  getHousingFor,
  getHospitalsFor,
  getBanksFor
} from '../data/institutions.js';
import { SCHOLARSHIPS, scholarshipName, INTERNSHIPS, CLUBS, clubsOpenIn, SCHOOL_TRACKS, TRACK_SYSTEM_INFO } from '../data/educationExtras.js';
import {
  GULF_ENTRY_CHANNELS, gulfChannelLabel,
  STUDY_ABROAD_PIPELINES,
  SKILLED_MIGRATION_RULES,
  getMarriageProfile, custodyDefaultFor} from '../data/visasAndMarriage.js';
import {
  PROPERTY_UNITS,
  getPropertyUnits,
  FINISHING_TIERS,
  finishTierLabel,
  COMPOUNDS_BY_COUNTRY,
  NEIGHBORHOODS_BY_COUNTRY,
  LAND_PLOTS,
  landPlotsOnMarket,
  PAYMENT_PLANS,
  paymentPlanOnMarket,
  planDownPct,
  compoundOnMarket,
  homeUnitOnMarket,
  HOUSEHOLD_STAFF_CATALOG,
  PROPERTY_DEV_SPECS,
  landValueNow,
  landPriceIsEstimate
} from '../data/megaRealEstate.js';
import {
  CAR_TRIMS,
  CAR_COLORS,
  CARS_MEGA_CATALOG, carSoldInCountry, carOnShowroomFloor,
  SHOP_MEGA_CATALOG, shopLaunchedIn,
  BNPL_PROVIDERS,
  CAR_INSURANCE_TIERS, carInsuranceLaw, carInsuranceLawSentence, carInsuranceHistoryLine,
  CAR_LICENCE_RULES,
  shopAvailableIn, brandStockedIn,
} from '../data/megaCarsAndShop.js';
import { shopItemCondition, conditionWord, effectiveResaleLocal, repairCostLocal, partsPayoutLocal, isConsumableItem, repairScarcityFactor } from '../systems/shopWearOut.js';
import {
  V1_CERTIFICATES,
  V1_CREDIT_CARDS,
  V1_LOAN_PRODUCTS,
  GLOBAL_MARKET_ASSETS,
  marketAssetName,
  marketAssetsFor,
  marketPositionName
} from '../data/megaFinanceAndMarkets.js';
import {
  PROFESSIONAL_LICENSES,
  LANGUAGE_EXAMS,
  V1_PARTTIME_JOBS,
  V1_CASH_JOBS,
  V1_CHILD_NURSERIES,
  V1_CHILD_ACTIVITIES,
  V1_MED_TESTS,
  V1_MED_MEDICATIONS,
  ALL_SURGERIES,
  V1_FERTILITY_TREATMENTS,
  ALL_VACATIONS,
  V1_ACTIVITIES,
  CIVIL_LAWSUITS,
  V1_CRIMES
} from '../data/megaCareerEduMedical.js';
import { countryInSentence, generateContextualLine, visitTripCostLocal, giftableShopItems, cashGiftAmountLocal, relationLabelText } from '../systems/soulEngine.js';
import { childOutingCostLocal } from '../systems/marriageFamilyEngine.js';
import { renderEmployerCompanyHtml } from '../systems/npcCompanies.js';
import { listAvailableJobs, listAllBusinessVentures, getMergedCareerTracks, describeJobOffer, jobEligibility, getJobContract, getLadderForJob, employerHealthCover, syncEmployerBenefits, degreeLabel, hasStaffTravel, staffLoanTerms, staffTreatmentEligible, computeEndOfService, uniSupportsMajor, eligibleMajorsFor, schoolAnnualFee, schoolFeePayer, familyCanAffordSchool, examProjection, hasExamResult, tansikCutoffFor, scholarshipLockReason, internshipLockReason, schoolAffordability, universityAffordability, schoolSystemFor, trackSystemFor, trackSystemInfo, trackNeedsOwnSchool, cheapestSchoolForSystem, schoolYearlyBoost, schoolGrowthCauseRows, stageSchoolFits } from '../systems/careerEducationEngine.js';
import { additionalSpousePath, marriageReadinessChecks, weddingCostQuote, engagementQuote, qaimaQuote, gehazCreditLocal, engagementConsentStanding, motherRecoveryMonthsLeft } from '../systems/marriageFamilyEngine.js';
import { actionPreviews, securitySummary, licenceStatus } from '../systems/careerActions.js';
import { licenceLabel, licenceLock, licenceNeedText, licenceFeeLocal, uaeTier1Exempt, languageExamLabel, languageExamLang, languageExamFeeLocal, languageExamLock, associationQuote, recognitionState, recognitionPapersFeeLocal, practiceLicenceFor, licenceCountsHere, pilotLicenceFor } from '../systems/professionalLicences.js';
import { permitRenewalQuote, activeEntryBans, hasValidPassport, consularVisaFor, consularVisasForYear, consularTripFunds, sponsorLetterAsk, sponsorNeed, bestSponsor, gulfChannelLock, overseasScholarshipLock, skilledVisaLock, visaFreeForSpec, pendingApplicationsView } from '../systems/visaMigrationEngine.js';
import { medicalPeriodLabel, diagnosticLock, diagnosticEraLock, buildLegacySummary, computeLiveLegacyScore, legacyScoreReasons, prescriptionDeskRows, hospitalVisitCost } from '../systems/healthDirectorEngine.js';
/* v2.13 Worker 1 — progress system + stakes dashboard (Timeline panel). */
import { getProgress, computeStakes } from '../systems/progressEngine.js';
import { getCurrentChapter, noteChapterChange, ambitionStatus, careerRankPct, noteAmbitionOutcome, LIFE_CHAPTERS } from '../systems/storyLibrary.js';
import { goalProgressDetail, goalStageProgress, goalIsComplete, completedGoalCount } from '../systems/goalFacts.js';
/* Re-exported so a view keeps its own import surface; the one implementation is goalFacts.js. */
export { goalProgressDetail, goalStageProgress };
import { halfDepositAmount, rentalMoveInQuote, childPocketMoneyMonthly, childcareMonthlyCost, resolveCurrentHome, livingBasketPreview, livingBasketBreakdown, canLegallyEarnSalary, bankRateFactor, bankEffectiveSavingsRate, bankEffectiveCdRate, savingsRateCauseRows } from '../systems/economyEngine.js';
import { vitalCauseRows, rentCauseRows, salaryCauseRows, relationshipCauseRows } from '../systems/causeChains.js';
import { storyLines } from '../systems/lifeStory.js';
import { castMembers } from '../systems/worldRoster.js';
import { ensureTeacherRecord, latestSchoolReview } from '../systems/schoolReview.js';
import { migrateBusinesses, evaluateBusinessLaunch, computeWorkload, ventureViabilityWarningHtml, BUSINESS_FULL_TIME_HOURS, BUSINESS_PART_TIME_HOURS, eligibleFronters } from '../systems/businessEngine.js';
/* v2.14 — management capacity (W1), manager (W2), per-industry decisions
   (W3), buying + branches (W4), exits + cash (W5). The hard cap is gone:
   the limit is hours + manager salaries now, not a number. */
import { managementCapacityInfo, businessIsManaged } from '../systems/businessCapacity.js';
import { renderManagerSectionHtml } from '../systems/businessManager.js';
import { renderDecisionsHtml } from '../systems/businessDecisions.js';
import { renderForSaleHtml } from '../systems/businessAcquisitions.js';
import { renderBranchesHtml, listBranches } from '../systems/businessBranches.js';
import { renderBusinessesScreen, renderBusinessHomeScreen, renderBranchScreen, renderBusinessPlanScreen, renderBusinessWorkspace, renderStartScreen, renderLaunchScreen } from './businessScreens.js';
import { renderBrandHtml, renderGroupCashLinesHtml, renderGroupSupplyLineHtml } from '../systems/businessGrowth.js';
import { renderStaffListHtml } from '../systems/businessRoles.js';
import { renderOperationsMenuHtml } from '../systems/businessOperations.js';
/* v2.18 W1 (§1) — real work inside the job: the Current Work card. */
import { renderCareerWorkHtml } from '../systems/careerWork.js';
import { SECOND_LOSS_KIND_WORDS } from '../systems/careerConsequences.js';
import { renderExitsHtml } from '../systems/businessExits.js';
/* v2.11 W3: premises link on the property card — one line only. */
import { businessUsingProperty, renderBusinessPremisesSection, businessLevelCap } from '../systems/businessPremises.js';
/* v2.15 W1 — landlord cards (named tenants, deposits, leases, damage,
   market) on the Real Estate tab. */
import { renderLandlordSectionHtml } from './propertyLandlord.js';
import { homeSaleQuote, saleEstimate, saleRangeWords, roundSaleMoney, tenantArrearsLocal, tenancyArrearsPaceLocal, tenancyArrearsReceivable, migrateBuildingUnits, buildingMonthlyIncomeLocal, effectiveMonthlyRentLocal, effectiveMonthlyRentNative, holidayGuestsQuote, flatPhrase, shopOfferFor, shopDeclinedThisMonth, propertyChargesForMonth, allLettableHomes, insuranceClaimFor, normalizePropertyInsurance, penthouseConversionQuote, coOwnerBlocker, coOwnerConsentQuote } from '../systems/propertyLandlord.js';/* v2.15 W3 — social energy meter + drift warnings on the People tab. */
import { renderSocialEnergyHtml, renderDriftWarningHtml, socialEnergyCostLabel } from './socialEnergy.js';
/* v2.12 W6: haircut / outfit tables (priced choices with real effects). */
import { HAIRCUT_STYLES, OUTFIT_STYLES, activityAvailability, landBuildQuote, plotHistoryQuote, redevelopmentQuote, elevatorReplacementQuote, drivingLicenceFee, drivingLicenceAgeMin, crimeConvictionPreview, NUSUK_YEAR, eraTripName, tripOnOffer, gamiyaQuote, compoundProgramBlock, insurancePremiumLocal } from '../systems/completeLifeSystems.js';
import { isInJail, jailMonthsLeft } from '../systems/jail.js';
import { SPEC_TYPES, SPEC_FINISH_IDS, SPEC_FINISH_LABELS, CONTRACTORS, lockedFields, defaultSpec, normaliseSpec, typesForZoning, zoningRefusal, specType, LIFT_CAPACITIES, LIFT_SPEEDS, LIFT_MAKES, WINDOWS, FACADES, GARDEN_LEVELS, PARKING, SERVICE_OPTIONS, AMENITY_OPTIONS, POOL_SIZES, optionsForYear, BOUNDARIES, BOUNDARY_HEIGHTS, GATE_TYPES, GATE_MOTOR, SHOP_TRADES, SHOP_TYPES, DESIGN_STYLES, STRUCTURES, CEILINGS, STAIRS, STAIR_FINISH, KITCHENS, HOBS, PIPES, ROOF_WP, LIFT_ROOMS, TERRACES, BALCONIES, ROOF_ROOMS, WARDROBES, DESIGN_CHOICES, LOBBY_SIZES, LOBBY_FINISHES, bedroomOptions, bathroomOptions, BUILD_ROUTES, BUILD_FAILURES, ELEVATOR_MODELS, ELEVATOR_CAPACITIES, ELEVATOR_FINISHES, ELEVATOR_ROUTES, FIRE_SAFETY, LOBBY_TYPES, PENTHOUSE_TYPES, elevatorModel, elevatorAgeYears, elevatorEndOfLife, maxElevatorsFor, DOORS, doorsForType, finishesForType, contractorsForType, liftsRequiredFor, fireSafetyRequired, lobbySizesForType, specRowVisible, stylesForType, serviceVisible, ELEVATOR_CAPACITY_TIERS, specUnitAreaM2, farCap } from '../systems/landSpec.js';
/* v2.11 merge: business card sections (staff + loan by W2, will by W4). */
import { renderBusinessLoanSection, repairExitDebtLabels } from '../systems/businessLoans.js';
import { renderBusinessWillSection, renderWillHeirSection } from '../systems/businessLegacy.js';
import { isSeriousCondition, treatmentOptions, oddsInWords } from '../systems/mortalityModel.js';
const monthNameOf = (m) => MONTH_NAMES[(Number(m) || 1) - 1] || '';
import {
  surgeryEligibility, SURGERY_ONLY_FOR, fertilityCostLocal, fertilityEraLock, tripCostLocal, tripLeaveImpact, tripExecutionQuote,
  activityCostLocal,
  computeZakatDueLocal,
  evaluateGig,
  PET_CATALOG,
  petStats,
  petFeedCostLocal,
  petVetCostLocal,
  petAdoptionBoost,
  WEEKLY_FOCUS_MODES,
  CONSULAR_TOURIST_VISAS,
  FACADE_PALETTE_OPTIONS,
  ROOM_SPECIALTY_REMODELS,
  furnishingOptions,
  roomItemSlots, roomItemOptions, roomItemsOf, roomItemCondition, roomItemResaleLocal, roomItemRunningLocal, roomItemAgeMonths,
  postgradFee,
  postgradParentsCanPay,
  postgradScholarshipAward,
  remittanceChannelsFor,
  vacationFor,
  shopItemPriceLocal,
  renovationCost,
  householdStaffQuote, HOUSEHOLD_STAFF_ROLES, householdStaffForHome, householdStaffEligible, householdStaffHireGate,
  letHomeWorkLock, homeWorkOccupancy, holidayFurnishedStandard,
  tenantWorkConsentQuote, hasTenantWorkConsent, commercialFitOutQuote
} from '../systems/completeLifeSystems.js';
import { icon } from './icons.js';
/* v2.15 W4 — the world & markets panel on the Finance tab. */
import { renderWorldMarketPanelHtml } from './worldEvents.js';
import { NAME_POOLS } from '../data/names.js';
/* v2.15 W2 — career market (headhunters, dashboard, pension, mentor /
   rival) on the Career tab's current-job card. */
import { renderCareerMarketHtml } from './careerMarket.js';
/* v2.18 W2 — one source of truth for the numbers the player sees:
   businessLastMonthNet (the one folded P&L) and salaryNetFor (the
   settlement's own salary arithmetic). Every render site below reads
   these — no site recomputes a net. */
import { businessLastMonthNet, businessesLastMonthNet, bookMoneyText, salaryNetFor, financeSalaryLine } from '../systems/moneyTruth.js';
/* v2.12 Worker 3 — the one central disabled-button reason helper. Re-exported
   so the other v2.12 workers (and any render file) can use it too. */
import { lockReason } from './lockReason.js';
import { actionRowHtml } from './actionRow.js';
export { lockReason };
import {
  renderPortraitSvg,
  SKIN_PALETTES,
  HAIR_COLORS,
  IRIS_COLORS,
  FACE_SHAPES,
  HAIR_STYLES,
  BEARD_STYLES,
  EYEWEAR_STYLES,
  HEADWEAR_STYLES,
  WARDROBE_STYLES,
  INK_PORTRAIT_ARCHETYPES, inkArchetypeFits
} from './portraits.js';
import { renderEditorialSketchSvg, renderSocialConstellationSvg } from './editorialSketches.js';
import {
  renderPassportDocumentHtml,
  renderMarriageContractHtml,
  renderMonthlyCashflowSlipHtml,
  renderMonthlyStatementHtml,
  computeMonthlyStatement
} from './documents.js';
import { heldStatements, describeHeldMonths } from '../systems/householdStatements.js';
import {
  renderBitlifePropertyShapeSvg,
  renderAllPropertyFloorsHtml,
  renderHome3dAndFloorplanHtml,
} from './visualEngine3d.js';
/* v399 - used-car lot, per-listing price note and household fit. v463: no car pictures anywhere (the user dropped car art and photos); every car is a name-and-specs row. */
import { usedListings, usedPriceNote, householdRidingSize } from '../systems/usedCars.js';
import {
  furnishablePlanRooms,
  layoutRoomsForHome,
  isPlanRoomFurnished,
  furnishedLabelFor,
  roomInfoMessage
} from './planRoomLookup.js';

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Batch47 audit: a search typed without accents found nothing —
   "cafe" missed every Café business and "citroen" missed every
   Citroën car, because only the typed word was lowercased and the
   names kept their accents. Every search on these pages folds
   accents on both sides; the word the player typed still prints
   as typed where a page quotes it back. */
const foldSearch = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const searchHit = (haystack, q) => foldSearch(haystack).includes(foldSearch(q));

/* ============================================================================
   v2.16 Worker 1 — LIGHT/DARK THEME. The saved theme is the single source
   of truth: localStorage key 'world_life_2_theme', 'light' | 'dark'.
   A new player starts in light mode — getSavedTheme() returns 'light'
   for anything missing, unknown or unreadable, so the game never opens
   dark by surprise. main.js applies the saved theme to #app (and <html>)
   at boot, before the first render, and re-renders on toggle; the header
   reads the same key so the toggle always marks the active theme.
   No filter/invert is used anywhere in this theme: dark mode redefines
   the colour variables, it does not restyle the light theme.
   ========================================================================== */
export const THEME_STORAGE_KEY = 'world_life_2_theme';
export function getSavedTheme() {
  try {
    if (typeof localStorage === 'undefined') return 'light';
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch (_) { return 'light'; }
}
export function saveTheme(theme) {
  const t = theme === 'dark' ? 'dark' : 'light';
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_STORAGE_KEY, t);
  } catch (_) {}
  return t;
}
/* Segmented Light / Dark control in the header (renderHudHtml): both
   labels always visible, the active one marked. */
function renderThemeToggleHtml() {
  const theme = getSavedTheme();
  return `
    <span class="theme-toggle" role="group" aria-label="Theme">
      <button type="button" class="theme-toggle-btn ${theme === 'light' ? 'active' : ''}" data-action="toggle-theme" data-theme="light" aria-pressed="${theme === 'light'}">Light</button>
      <button type="button" class="theme-toggle-btn ${theme === 'dark' ? 'active' : ''}" data-action="toggle-theme" data-theme="dark" aria-pressed="${theme === 'dark'}">Dark</button>
    </span>`;
}

/* v2.33 — responsive banner art (iPhone memory fix). srcset points phones
   at the -w640 / -w1280 variants generated by scripts/make_responsive_images.py
   (manifest in responsiveArt.js); originals stay byte-identical and remain
   the fallback in `src`. sizes must reflect the real rendered width of each
   slot, so the browser only downloads the pixels it will actually decode. */
import { BANNER_ART_MANIFEST } from './responsiveArt.js';

function bannerSrcsetAttr(imgFile, sizes) {
  const m = BANNER_ART_MANIFEST[imgFile];
  if (!m) return '';
  const stem = imgFile.replace(/\.jpg$/i, '');
  const cands = [];
  if (m.v640) cands.push(`assets/banners/${stem}-w640.jpg 640w`);
  if (m.v1280) cands.push(`assets/banners/${stem}-w1280.jpg 1280w`);
  if (!cands.length) return '';
  cands.push(`assets/banners/${imgFile} ${m.w}w`);
  return ` srcset="${cands.join(', ')}" sizes="${sizes}"`;
}

function renderEditorialBannerHtml(imgFile, caption) {
  return `
    <div class="editorial-banner">
      <img decoding="async" src="assets/banners/${imgFile}"${bannerSrcsetAttr(imgFile, '(max-width: 1100px) 100vw, 1040px')} alt="${esc(caption)}" loading="eager">
      <span class="editorial-banner-caption">${esc(caption)}</span>
    </div>
  `;
}

// Country-level scenery, fictional illustrations rather than a claimed city/address.
export const COUNTRY_SCENES = {
  can:{since:1990,scene:'canada_toronto_neighborhood_ink.jpg'},
  deu:{since:1995,scene:'germany_berlin_neighborhood_ink.jpg'},
  usa:{since:1990,scene:'usa_chicago_neighborhood_ink.jpg'},
  gbr:{since:1990,scene:'uk_terraced_neighborhood_ink.jpg'},
  uae:{since:2010,scene:'uae_apartment_home_ink.jpg'},
  sau:{since:2005,scene:'saudi_family_home_ink.jpg'},
  egy:{since:1980,scene:'egypt_apartment_evening_ink.jpg'},
  jpn:{since:1990,scene:'japan_neighborhood_ink.jpg'}
};

/* v223 - older saves hold lines that begin "1998: ..." under a 1998 heading. The row already says the year, so the line does not say it again. Display only. */
export function ownYearOff(entry){ const t=String(entry?.text??''); const y=entry?.year; return y!=null&&t.startsWith(String(y)+': ')?t.slice(String(y).length+2):t; }
export function countryLevelNarrative(text,S){
  let out=String(text??'');
  /* ONE OWNER FOR A BUSINESS NAME. A shop called "Second shop Edinburgh" is a name, not a place: its tokens are set aside before the
     city rewrite and put back after, so a card's title and its body print the same name. */
  const kept=[];
  /* v223 - a property's name is a name too: "Custom-Built Villa (Katameya / Eastern Cairo)" read "Eastern Egypt" in the journal and "Eastern Cairo" on Real Estate. */
  { const names=new Set();
    /* v676d - A BRANCH NAMED WITH A DASH IS STILL THE SAME NAME. The current spelling separates a branch from its parent with a
       comma, and older journal lines wrote the same branch with a dash, so the exact-name guard missed and the city inside the
       name was rewritten to its country: his feed read "Second shop United Kingdom" for a branch that is "Second shop
       Manchester". Every separator spelling of a live name is guarded, so the name prints whole and the city inside it is never
       read as a place. */
    const seps=[', ',' — ',' - '];
    for(const b of S?.career?.businesses||[]){
      const n=typeof b?.name==='string'?b.name.trim():''; if(n.length<=2)continue; names.add(n);
      for(const s of seps){ const at=n.indexOf(s); if(at<1)continue;
        for(const o of seps){ if(o===s)continue; names.add(n.slice(0,at)+o+n.slice(at+s.length)); } break; }
    }
    for(const pr of S?.housing?.properties||[]){ const n=typeof pr?.name==='string'?pr.name.trim():''; if(n.length>2)names.add(n); }
    for(const n of [...names].sort((x,y)=>y.length-x.length)){ if(!out.includes(n))continue; const tok='\uE000'+kept.length+'\uE001'; kept.push(n); out=out.split(n).join(tok); } }
  const entries=Object.values(COUNTRIES).flatMap(c=>(c.cities||[]).map(city=>[city,c.name]));
  /* v2.24 proper fix: a city token that is the first name of anyone the
     player knows (S.people is the canonical directory) is a person in the
     journal, never the place — 'met Austin at work', 'Austin called', any
     sentence shape. A real place mention sharing a family name (living in
     Austin with a father named Austin) keeps the city name instead of
     rewriting to the country: safe direction, disclosed. */
  const personNames=new Set();
  for(const p of Object.values(S?.people||{})){ const n=typeof p?.firstName==='string'?p.firstName.trim():''; if(n) personNames.add(n); }
  if(S.city&&!entries.some(([city])=>city===S.city))entries.push([S.city,getCountry(S.country).name]);
  entries.sort((a,b)=>b[0].length-a[0].length);
  /* Only a place is rewritten. A city inside a proper name (an institution, employer or person: "Cairo University", "Cairo Steel", "American University in Cairo") stays whole,
     decided by shape rather than by a list of nouns: a city directly followed by another capitalised word is part of a name, and so is "<Capitalised word> in/of/at <City>" in mid-sentence. */
  const isCap=w=>/^\p{Lu}/u.test(w||'');
  /* v676f - ONE LINE, ONE LEVEL (play tester, 5 Dec 2026). The guard below keeps a city that is part of a name, and the rewrite
     turned the SAME city into its country two words later: "Your expat contact in London Freya was promoted to senior operations
     coordinator in United Kingdom". A line that keeps the city anywhere keeps it everywhere, so a sentence names one place one
     way. A line with no name-shaped mention still reads at country level, as before. */
  const isNameOccurrence = (str, start, city) => {
    const after = str.slice(start + city.length);
    if (/^\s*\(/.test(after)) return true;
    if (/^(?:['\u2019]s)?\s+[\p{Lu}&]/u.test(after.replace(/^,/, '\u0000')) && !/^,/.test(after)) return true;
    const before = str.slice(0, start);
    if (/(?:father|mother|brother|sister|sibling|son|daughter|wife|husband|uncle|aunt|grandmother|grandfather|grandma|grandpa|cousin|nephew|niece|friend|partner|colleague|boss|neighbou?r|Dr|Mr|Ms|Mrs)\s+$/i.test(before)) return true;
    const pm = before.match(/(\p{L}[\p{L}.'&-]*)\s+(in|of|at)\s+$/u);
    if (pm) { const wb = before.slice(0, before.length - pm[0].length); const sentenceStart = !/\p{L}/u.test(wb.slice(-2).replace(/\s/g, '')) || /[.!?:\u2014\u2013]\s*$/.test(wb) || wb.trim() === ''; if (isCap(pm[1]) && !sentenceStart) return true; }
    return false;
  };
  for(const [city,country] of entries){
    if(personNames.has(city))continue;
    const esc=city.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const re=new RegExp(`(^|[^\\p{L}])${esc}(?![\\p{L}])`,'gu');
    let keptHere=false;
    for(const m of out.matchAll(re)){ const start=(m.index||0)+m[1].length; if(isNameOccurrence(out,start,city)){ keptHere=true; break; } }
    if(keptHere)continue;
    out=out.replace(re,(m,pre)=>pre+country);
  }
  /* "Istanbul, Turkey" became "Turkey, Turkey": keep one country name when the stored text already named it after the city. */
  for(const country of new Set(entries.map(e=>e[1]))){
    const esc=country.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    out=out.replace(new RegExp(`(${esc}),\\s*${esc}(?![\\p{L}])`,'gu'),'$1');
  }
  return kept.length?out.replace(/\uE000(\d+)\uE001/g,(m,i)=>kept[+i]):out;
}

function pickDynamicBannerRaw(S, section = 'life', sub = '') {
  const c = String(S?.country || missingCountry()).toLowerCase();
  const month = Number(S?.month || 1);
  const age = Number(S?.player?.age ?? 22);
  const rot = (((Number(S?.turn || 0) * 2654435761) ^ (month * 374761393) ^ (Number(S?.year || 2000) * 668265263) ^ Math.trunc(Number(S?.seed || 17))) >>> 0) % 100003;

  const isMenaGulf = ['egy', 'sau', 'uae', 'qat', 'kwt', 'tur', 'mys'].includes(c);
  const isEastAsia = ['jpn', 'sgp', 'mys'].includes(c);
  const regionalSkyline = c === 'egy'
    ? (rot % 2 === 0 ? 'city_mena_cairo.jpg' : 'cairo_nile_felucca_ink.jpg')
    : (c === 'sau' || c === 'uae' || c === 'qat' || c === 'kwt')
    ? 'city_gulf_skyline.jpg'
    : c === 'che'
    ? 'switzerland_alps_lake_ink.jpg'
    : c === 'swe'
    ? 'sweden_stockholm_archipelago_ink.jpg'
    : c === 'tur'
    ? 'turkey_istanbul_bosphorus_ink.jpg'
    : isEastAsia
    ? 'east_asia_skyline_ink.jpg'
    : (month >= 9 && month <= 11 ? 'autumn_park_boulevard_ink.jpg' : 'city_europe_west.jpg');

  const scenery=COUNTRY_SCENES[c];
  if(scenery && section==='life') {
    return Number(S.year||2000)<scenery.since?'era_vintage_street_ink.jpg':scenery.scene;
  }
  if(section==='realestate') {
    const interiors={can:'canada_home_evening_ink.jpg',deu:'germany_flat_evening_ink.jpg',usa:'usa_apartment_evening_ink.jpg',uae:'uae_apartment_home_ink.jpg',sau:'saudi_family_home_ink.jpg'};
    if(interiors[c])return interiors[c];
    if(c==='gbr') {
      const shape=resolveCurrentHome(S)?.shape || S.housing?.currentShape || 'apartment';
      return ['studio','apartment','duplex','penthouse'].includes(shape)?'uk_flat_evening_ink.jpg':'uk_terraced_neighborhood_ink.jpg';
    }
  }
  if (c === 'egy' && section === 'realestate') {
    const selectedHome = resolveCurrentHome(S);
    const shape = selectedHome?.shape || S.housing?.currentShape || 'apartment';
    if (shape === 'chalet') return 'coastal_summer_chalet_ink.jpg';
    if (['villa','mansion','twin_house','townhouse'].includes(shape)) return 'home_villa_compound.jpg';
    return 'egypt_apartment_evening_ink.jpg';
  }
  if (c === 'jpn' && section === 'realestate') return 'tokyo_apartment_evening_ink.jpg';

  if (section === 'life') {
    if (S?.education?.degrees?.length && rot % 2 === 0) return 'graduation_ceremony_ink.jpg';
    if (S?.education?.university && rot % 3 === 0) return 'uni_campus_courtyard_ink.jpg';
    if (age < 13) {
      const childPool = ['life_stages_ink.jpg', 'family_kinship_ink.jpg', regionalSkyline];
      return childPool[rot % childPool.length];
    }
    if ((month === 7 || month === 8) && rot % 3 === 1) return rot % 2 === 0 ? 'coastal_summer_chalet_ink.jpg' : 'red_sea_beach_vacation_ink.jpg';
    if ((month === 3 || month === 9) && isMenaGulf && rot % 3 === 2) return 'ramadan_lantern_courtyard_ink.jpg';
    if (c === 'egy') {
      const egyPool = ['city_mena_cairo.jpg', 'cairo_nile_felucca_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
      return egyPool[rot % egyPool.length];
    }
    if (c === 'sau' || c === 'uae' || c === 'qat' || c === 'kwt') {
      const gulfPool = ['city_gulf_skyline.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'home_villa_compound.jpg', 'pilgrimage_travel.jpg'];
      return gulfPool[rot % gulfPool.length];
    }
    if (c === 'che') {
      const chPool = ['switzerland_alps_lake_ink.jpg', 'switzerland_alps_lake_ink.jpg', 'winter_city_ink.jpg', 'era_vintage_street_ink.jpg'];
      return chPool[rot % chPool.length];
    }
    if (c === 'swe') {
      const sePool = ['sweden_stockholm_archipelago_ink.jpg', 'sweden_stockholm_archipelago_ink.jpg', 'winter_city_ink.jpg', 'era_vintage_street_ink.jpg'];
      return sePool[rot % sePool.length];
    }
    if (c === 'tur') {
      const trPool = ['turkey_istanbul_bosphorus_ink.jpg', 'turkey_istanbul_bosphorus_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
      return trPool[rot % trPool.length];
    }
    if (isEastAsia) {
      const eaPool = ['east_asia_skyline_ink.jpg', 'autumn_park_boulevard_ink.jpg', 'uni_campus_courtyard_ink.jpg'];
      return eaPool[rot % eaPool.length];
    }
    const westPool = ['city_europe_west.jpg', 'autumn_park_boulevard_ink.jpg', 'uni_campus_courtyard_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
    return westPool[rot % westPool.length];
  }

  if (section === 'education') {
    /* v445 (design call, mine): Education had no pool and fell through to the regional skyline, which for most countries was swapped for the country street.
       v445 follow-up (design call, mine, from the reviewer's realism note): the only campus and graduation pictures are
       Mediterranean and Gulf courtyards, so they now serve only the countries they fit. Every other country gets the study
       shelf (books, a stethoscope, scales), which has no identifiable place. No campus art exists for the rest of the world. */
    const degree = !!(S?.education?.degrees?.length);
    if (MED_PLACES.includes(c)) return degree ? 'graduation_ceremony_ink.jpg' : 'uni_campus_courtyard_ink.jpg';
    return 'career_enterprise_ink.jpg';
  }

  if (section === 'people') {
    /* v445 follow-up (design call, mine, from the reviewer's realism note): the family courtyard (mashrabiya, floor
       cushions) and the Tuscan villa are tagged to the countries they draw, so People picks a pool that fits the save.
       Outside the Arab world and the Mediterranean the only region-neutral family picture is the newborn family interior;
       it rotates with two untagged generic scenes (a garden table at dusk, a wedding courtyard) so the tab is not one photo. */
    const mena = isMenaGulf, med = c === 'ita' || c === 'fra';
    if (sub === 'marriage') {
      const mPool = mena ? ['wedding_courtship_ink.jpg', 'wedding_courtship_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg'] : ['wedding_courtship_ink.jpg', 'wedding_courtship_ink.jpg', 'family_hearth_home_ink.jpg'];
      return mPool[rot % mPool.length];
    }
    if (sub === 'children') {
      const chPool = mena ? ['newborn_family_ink.jpg', 'family_kinship_ink.jpg', 'life_stages_ink.jpg'] : ['newborn_family_ink.jpg', 'newborn_family_ink.jpg', med ? 'life_stages_ink.jpg' : 'family_hearth_home_ink.jpg'];
      return chPool[rot % chPool.length];
    }
    const pPool = mena ? ['family_kinship_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'life_stages_ink.jpg']
      : med ? ['life_stages_ink.jpg', 'wedding_courtship_ink.jpg', 'family_hearth_home_ink.jpg']
      : ['newborn_family_ink.jpg', 'family_hearth_home_ink.jpg', 'wedding_courtship_ink.jpg']; /* v445 (design call, mine): People no longer borrows the Cairo skyline pictures, which Finance rotates through, so the two tabs cannot show the same photo. */
    return pPool[rot % pPool.length];
  }

  if (section === 'work') {
    if (sub === 'boards' || age < 21) {
      if (S?.education?.degrees?.length) return rot % 2 === 0 ? 'graduation_ceremony_ink.jpg' : 'uni_campus_courtyard_ink.jpg';
      return rot % 2 === 0 ? 'uni_campus_courtyard_ink.jpg' : 'career_enterprise_ink.jpg';
    }
    if (S?.career?.business) return 'business_office_ink.jpg';
    if (S?.career?.job?.track === 'medicine' || S?.career?.job?.track === 'law') {
      return rot % 2 === 0 ? 'medical_courts_ink.jpg' : 'career_enterprise_ink.jpg';
    }
    const wPool = ['career_enterprise_ink.jpg', 'business_office_ink.jpg', regionalSkyline, 'uni_campus_courtyard_ink.jpg'];
    return wPool[rot % wPool.length];
  }

  if (section === 'realestate') {
    if (sub === 'compounds') {
      const cPool = ['home_villa_compound.jpg', 'architecture_studio_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
      return cPool[rot % cPool.length];
    }
    return rot % 2 === 0 ? 'architecture_studio_ink.jpg' : 'home_villa_compound.jpg';
  }

  if (section === 'finance') {
    const fPool = ['finance_vault_ink.jpg', 'finance_vault_ink.jpg', regionalSkyline];
    return fPool[rot % fPool.length];
  }

  if (section === 'lifestyle') {
    if (sub === 'travel') {
      if (month === 12 && rot % 2 === 0) return 'winter_city_ink.jpg';
      const trPool = ['pilgrimage_travel.jpg', 'airport_departure_terminal_ink.jpg', 'coastal_summer_chalet_ink.jpg', 'desert_road_trip_ink.jpg', 'red_sea_beach_vacation_ink.jpg', 'winter_city_ink.jpg'];
      return trPool[rot % trPool.length];
    }
    if (sub === 'appearance') return rot % 2 === 0 ? 'life_stages_ink.jpg' : 'family_kinship_ink.jpg';
    if (sub === 'pets') return rot % 2 === 0 ? 'family_kinship_ink.jpg' : 'autumn_park_boulevard_ink.jpg';
    if (sub === 'shop') return rot % 2 === 0 ? 'finance_vault_ink.jpg' : regionalSkyline;
    if (sub === 'medical' || sub === 'legal') return 'medical_courts_ink.jpg';
    return rot % 3 === 0 ? regionalSkyline : 'showroom_automotive.jpg';
  }

  if (section === 'world') {
    if (sub === 'gulf') {
      const gPool = ['city_gulf_skyline.jpg', 'passport_world_ink.jpg', 'airport_departure_terminal_ink.jpg'];
      return gPool[rot % gPool.length];
    }
    if (sub === 'global') {
      const glPool = ['airport_departure_terminal_ink.jpg', 'passport_world_ink.jpg', 'east_asia_skyline_ink.jpg', 'city_europe_west.jpg'];
      return glPool[rot % glPool.length];
    }
    return rot % 2 === 0 ? 'passport_world_ink.jpg' : 'airport_departure_terminal_ink.jpg';
  }

  return regionalSkyline;
}

export function pickDynamicBanner(S, section = 'life', sub = '') {
  const raw = pickDynamicBannerRaw(S, section, sub);
  const c = String(S?.country || missingCountry()).toLowerCase();
  const sc = COUNTRY_SCENES[c];
  const own = sc && Number(S?.year || 2000) >= sc.since ? sc.scene : null;
  const muslim = ['muslim', 'islam'].includes(String(S?.player?.religion || '').toLowerCase());
  const fitted = fitBannerToCountry(raw, c, section, own, Number(S?.turn || 0) + Number(S?.month || 0), { muslim });
  /* v446 (design call, mine, reviewer item 1): Work and Education must never wear the same picture. Education is the study shelf
     outside the Mediterranean and Gulf, and Work used to draw it too (135 of 180 US/DE samples). When they collide, Work takes
     the office picture, or the modern city picture on the next turn so Work is not one photo. Both are untagged, so they fit every country. */
  if (section === 'work' && fitted === pickDynamicBanner(S, 'education')) {
    /* v446 follow-up (reviewer): the tie-break uses turn alone, because turn and month rise together and (turn+month) never flips in adult play. Up to 1985 the modern city would be an era mismatch, so the office picture is used alone. */
    return eraBanner(S, (Number(S?.year || 2000) <= 1985 || Number(S?.turn || 0) % 2 === 0) ? 'business_office_ink.jpg' : 'era_modern_city_ink.jpg');
  }
  return eraBanner(S, fitted);
}

/* c40: the painted banners that show laptops, glass offices, glass towers and a modern terminal are not used for an Egyptian life before 2000.
   Existing painted pictures stand in. No new art. */
const MODERN_BANNER_STANDIN = {
  'business_office_ink.jpg': 'career_enterprise_ink.jpg',
  'era_modern_city_ink.jpg': 'career_enterprise_ink.jpg',
  'passport_world_ink.jpg': 'cairo_nile_felucca_ink.jpg',
  'airport_departure_terminal_ink.jpg': 'cairo_nile_felucca_ink.jpg',
  'city_gulf_skyline.jpg': 'cairo_nile_felucca_ink.jpg',
  'showroom_automotive.jpg': 'egypt_apartment_evening_ink.jpg'
};
function eraBanner(S, file) {
  if (String(S?.country || missingCountry()).toLowerCase() === 'egy' && Number(S?.year || 2000) < 2000 && MODERN_BANNER_STANDIN[file]) return MODERN_BANNER_STANDIN[file];
  return file;
}

/* Counts computed from the live data, never hand-typed: merged career tracks
   for the year, and distinct employer names in the EMPLOYERS table. */
function countEmployerNames() {
  const names = new Set();
  for (const byCountry of Object.values(EMPLOYERS || {})) {
    for (const list of Object.values(byCountry || {})) {
      for (const n of list || []) names.add(n);
    }
  }
  return names.size;
}


function renderSubtabs(tabId, subtabs, currentSub) {
  return `
    <div class="subtab-bar" role="tablist">
      ${subtabs.map(st => `
        <button type="button" class="subtab-pill ${currentSub === st.id ? 'active' : ''}" data-action="switch-subtab" data-tab="${tabId}" data-sub="${st.id}" aria-pressed="${currentSub === st.id}">
          ${esc(st.label)}
        </button>
      `).join('')}
    </div>
  `;
}

/* ONE CAREER STATE, ONE PLACE. The header pill reads this and nothing else decides it, so a man between jobs cannot read one
   state in the header and another on the Career tab, and a retired man is not still Founder of anything. The order is the
   order of the world: prison, a soldier, a man in work is his post, a retired man is retired even if the company he founded
   still trades under his name, and only then a founder, a student, a schoolchild, and a man looking for work. */
/* v223 - "Seeking Work" is the stored title that logic keys on; the player reads the same wording as his own chip. Display only. */
export function workTitleWord(title) { return title === 'Seeking Work' ? 'No work right now' : title; }
export function careerStatusWord(S) {
  const c = S?.career || {};
  if (isInJail(S)) return `In prison until ${S.legal.jail.untilYear}`;
  if (S?.legal?.military?.status === 'active_duty') return `Military Service (${S.legal.military.monthsRemaining}m left)`;
  if (c.employed && c.job) return `${c.job.title} · ${c.job.employer}`;
  if (c.retired) return 'Retired';
  /* v223 T10 - A FOUNDER OF A BUSINESS THAT TRADES. career.business keeps pointing at the first company he ever opened, so the
     header read "Founder · Hawaa Tech" for a company that closed for want of funding while the Businesses list showed
     only Specialty and its branches. The header reads the same live top-level list the Businesses screen draws. */
  const liveBiz = Array.isArray(c.businesses) && c.businesses.length
    ? c.businesses.find(b => b && !b.isBranch && !b.dead)
    : (c.business && !c.business.dead ? c.business : null);
  if (liveBiz) return `Founder · ${liveBiz.name}`;
  if (S?.education?.university) return `Student · ${S.education.university.name}`;
  if (Number(S?.player?.age) < 18) return Number(S?.player?.age) < 6 ? 'Before school' : `${S.education.schoolName || 'School Student'}`;
  /* v223 S14 - one wording for an adult with no work: the Today card says "No work right now", so the chip says the same. */
  return 'No work right now';
}

export function renderHudHtml(S, flashKeys) {
  ensureExtendedState(S);
  const p = S.player;
  /* Habit feedback: keys of stats that just changed (health, happiness,
     smarts, stress) — those bars render with a flash animation. */
  const flashSet = Array.isArray(flashKeys) && flashKeys.length ? new Set(flashKeys) : null;
  const cObj = getCountry(S.country);
  const netWorth = computeNetWorthLocal(S);
  const dateStr = S.pacing === 'monthly'
    ? `${MONTH_NAMES[(S.month - 1) % 12].slice(0, 3)} ${S.year}`
    : `Year ${S.year}`;

  const statusPill = careerStatusWord(S);

  const calmScore = Math.max(0, 100 - (p.vitals.stress || 0));

  return `
    <header class="hud-card">
      <div class="hud-tools">${renderThemeToggleHtml()}<button type="button" class="hud-tool-link" data-save="open">Save &amp; export</button></div>
      <div class="hud-top">
        <div class="hud-identity">
          ${renderPortraitSvg(p, 64, { isMilitaryActive: S.legal.military.status === 'active_duty' })}
          <div class="hud-identity-text">
            <h1>${esc(p.fullName)} ${S.generation > 1 ? `<span class="hud-pill">Gen ${S.generation}</span>` : ''} ${S.credentials?.hajjCompleted ? `<span class="hud-pill" style="background:#EAF6F0;color:#186A47">Hajj</span>` : ''}</h1>
            <div class="hud-subline">
              <span class="hud-pill">${esc(cObj.flagCode)} ${esc(cObj.name)}</span>
              <span class="figs">Age ${p.age} · ${esc(dateStr)}</span>
              <span>${esc(statusPill)}</span>
            </div>
          </div>
        </div>

        <div class="hud-wealth-box">
          ${(S.player.age >= 16 || S.money.cash !== 0 || netWorth !== 0) ? `
          <div class="hud-wealth-label">Liquid Cash</div>
          <div class="hud-wealth-val mono ${S.money.cash < 0 ? 'text-bad' : 'text-good'}">${esc(formatMoney(S.money.cash, S.country))}</div>
          <div class="muted mono" style="font-size:0.76rem">Net worth: ${esc(formatMoney(netWorth, S.country))}</div>
          ` : ''}
          <button class="btn btn-sm ui-mt-2" data-action="open-new-life">${icon('refresh', 13)} New Life</button>
        </div>
      </div>

      <div class="hud-vitals">
        ${vitalBarHtml('Health', p.vitals.health, '#186A47', flashSet && flashSet.has('health'))}
        ${vitalBarHtml('Happiness', p.vitals.happiness, '#C84B31', flashSet && flashSet.has('happiness'))}
        ${vitalBarHtml('Smarts', p.vitals.smarts, '#1D3557', flashSet && flashSet.has('smarts'))}
        ${vitalBarHtml('Peace of Mind', calmScore, '#A97115', flashSet && flashSet.has('stress'))}
      </div>
    </header>
  `;
}

function vitalBarHtml(label, val, color, flash) {
  const v = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
  return `
    <div class="vital-item${flash ? ' vital-flash' : ''}">
      <div class="vital-head"><span>${esc(label)}</span><span class="figs">${v}%</span></div>
      <div class="vital-track"><div class="vital-fill" style="width:${v}%;background:${color}"></div></div>
    </div>
  `;
}

/* Age-appropriate surface: a young child is not shown the job market, banking, car showroom, shop or courts. Nothing is deleted; each appears at its age. */
const TAB_MIN_AGE = { work: 14, finance: 14 };
const LIFESTYLE_SUB_MIN_AGE = { cars: 18, shop: 14, legal: 16, travel: 18 };
export function tabVisibleForAge(tabId, age) { return (age ?? 0) >= (TAB_MIN_AGE[tabId] || 0); }

export function renderNavTabsHtml(S, activeTab) {
  ensureExtendedState(S);
  const openPromises = Object.values(S.people).reduce(
    (sum, p) => sum + (p && p.alive && p.rel?.promises ? p.rel.promises.filter(pr => pr.status === 'open').length : 0),
    0
  );
  const expiredPass = S.legal.passports.every(p => p.expiresYear <= S.year);
  const charged = (S.legal.cases || []).some(c => c.status === 'charged');
  const untreated = (S.medical?.conditions || []).length;
  const visaAlert = (S.player?.age ?? 0) >= 18 && (expiredPass || ['grace_period', 'undocumented'].includes(S.legal.residency.kind));
  const buildActive = (S.housing.lands || []).some(l => !!l.buildProject);

  const tabs = [
    { id: 'life',       label: 'Timeline',    iconName: 'life',       badge: S.activeScene ? '!' : '' },
    { id: 'education',  label: 'Education',   iconName: 'graduation', badge: '' },
    { id: 'people',     label: 'People',      iconName: 'people',     badge: openPromises > 0 ? String(openPromises) : '' },
    { id: 'work',       label: 'Career',      iconName: 'work',       badge: '' },
    { id: 'realestate', label: (S.player?.age ?? 0) < 18 ? 'Home' : 'Real Estate', iconName: 'realestate', badge: buildActive ? 'Building' : '' },
    { id: 'finance',    label: 'Finance',     iconName: 'finance',    badge: S.money.cash < 0 ? '!' : '' },
    { id: 'medical',    label: 'Medical',     iconName: 'hospital',   badge: untreated ? String(untreated) : '' },
    { id: 'lifestyle',  label: 'Lifestyle',   iconName: 'lifestyle',  badge: '' },
    { id: 'world',      label: 'Passport',    iconName: 'world',      badge: (visaAlert || charged) ? '!' : '' }
  ].filter(tb => tabVisibleForAge(tb.id, S.player?.age));

  const navArt = {
    life: 'life_stages_ink.jpg',
    education: 'uni_campus_courtyard_ink.jpg',
    people: 'family_kinship_ink.jpg',
    work: 'career_enterprise_ink.jpg',
    realestate: 'architecture_studio_ink.jpg',
    finance: 'finance_vault_ink.jpg',
    medical: 'medical_courts_ink.jpg',
    lifestyle: 'family_hearth_home_ink.jpg',
    world: 'passport_world_ink.jpg'
  };
  return `
    <nav class="nav-tabs nav-tabs-illustrated" aria-label="Primary sections">
      ${tabs.map(t => `
        <button type="button" class="nav-tab-btn ${activeTab === t.id ? 'active' : ''}" data-action="switch-tab" data-tab="${t.id}" aria-pressed="${activeTab === t.id}">
          <img decoding="async" class="nav-tile-art" src="assets/banners/${esc(navArt[t.id])}"${bannerSrcsetAttr(navArt[t.id], '(max-width: 600px) 23vw, 128px')} alt="" width="128" height="62" loading="eager">
          <span>${t.label}</span>
          ${t.badge ? `<span class="tab-badge">${t.badge}</span>` : ''}
        </button>
      `).join('')}
    </nav>
  `;
}

/* v2.46 W119 — STORYBOOK HERO (part of the W119 visual makeover; every
   design call here is mine, disclosed, unsourced):
   - The Timeline opens like a book chapter title page: the home country's
     painted banner full-bleed on top, melting into the page paper, with the
     current chapter as a large display-serif title (Fraunces, vendored in
     fonts/ under the OFL). The art is PROMOTED from the nav thumbnails, not
     newly generated: no new assets, free.
   - Countries without a mapped banner fall back to the existing
     life_stages_ink.jpg art — never a missing image.
   - The kicker line restates facts already on screen (place, date, age) plus
     the chapter's ordinal word ("Chapter Three") — nothing invented.
   - chapterAccentCssVar gives each chapter one ink accent colour, set as a
     CSS variable on the app shell so the hero kicker, the active nav tab and
     choice numerals share one quiet thread of colour. Palette reuses the
     existing brand inks (contrast-checked in v2.16 W3 for light mode).
   - Shown on the Timeline tab only, never over the legacy (game-over)
     screen — that screen keeps its own closing design. */
const CHAPTER_WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const CHAPTER_ACCENTS = {
  childhood: '#8A5C0E',
  school: '#1D3557',
  first_steps: '#186A47',
  building: '#A63820',
  family: '#B42318',
  long_middle: '#1D3557',
  twilight: '#8A5C0E'
};
export function chapterAccentCssVar(S) {
  const ch = getCurrentChapter(S);
  return CHAPTER_ACCENTS[ch.id] || '#A63820';
}
export function renderStorybookHeroHtml(S) {
  const chapter = getCurrentChapter(S);
  const cObj = getCountry(S.country);
  const img = NL_COUNTRY_BANNER[S.homeCountry] || NL_COUNTRY_BANNER[S.country] || NL_NEUTRAL_BANNER;
  const idx = LIFE_CHAPTERS.findIndex(c => c.id === chapter.id);
  const word = CHAPTER_WORDS[idx >= 0 ? idx : 0] || 'One';
  const dateStr = S.pacing === 'monthly'
    ? `${MONTH_NAMES[(S.month - 1) % 12]} ${S.year}`
    : `Year ${S.year}`;
  return `
    <div class="sb-hero" data-chapter="${esc(chapter.id)}">
      <img decoding="async" class="sb-hero-art" src="assets/banners/${esc(img)}"${bannerSrcsetAttr(img, '(max-width: 1100px) 100vw, 1400px')} alt="" loading="eager">
      <div class="sb-hero-scrim" aria-hidden="true"></div>
      <div class="sb-hero-text">
        <div class="sb-hero-kicker">Chapter ${esc(word)} &middot; ${esc(cObj.name)} &middot; ${esc(eraNameForYear(S.year))} &middot; ${esc(dateStr)} &middot; Age ${S.player.age}</div>
        <h1 class="sb-hero-title">${esc(chapter.name)}</h1>
        <!-- The chapter's own line comes from the record (getCurrentChapter
             returns place); the library's meaning stands in until it ships. -->
        <div class="sb-hero-sub">${esc(chapter.place || chapter.meaning)}</div>
      </div>
    </div>
  `;
}

/* ============================================================================
   TAB 1: TIMELINE, DAILY ACTIVITIES, GOALS & MEMOIR JOURNAL
   ========================================================================== */

/* v2.12 — journal filter types. A journal entry's stored `category` is
   mapped onto one of these six types; categories that do not belong to any
   of them (life, milestone, lifestyle, friends, housing, …) are NOT forced
   into a wrong type — they fall under "Other", labelled as such. */
export const JOURNAL_FILTER_TYPES = [
  { id: 'all', label: 'All entries' },
  { id: 'family', label: 'Family' },
  { id: 'money', label: 'Money' },
  { id: 'health', label: 'Health' },
  { id: 'career', label: 'Career' },
  { id: 'business', label: 'Business' },
  { id: 'world', label: 'World' },
  { id: 'other', label: 'Other' }
];

const JOURNAL_CATEGORY_MAP = {
  family: ['family', 'relationship', 'marriage', 'children'],
  money: ['money', 'bank', 'investment'],
  health: ['health'],
  career: ['career', 'school', 'work'],
  business: ['business'],
  world: ['world', 'visa']
};

export function journalFilterCategory(entry) {
  const cat = String((entry && entry.category) || '').toLowerCase();
  for (const [type, cats] of Object.entries(JOURNAL_CATEGORY_MAP)) {
    if (cats.includes(cat)) return type;
  }
  return 'other';
}

/* v2.12 — pure journal filtering, shared by the render and the tests.
   type: one of JOURNAL_FILTER_TYPES (or 'all'); query: a word matched
   against the entry text (case-insensitive); year: a year number, or 'all'. */
export function applyJournalFilters(entries, { type = 'all', query = '', year = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const y = year === 'all' || year == null || year === '' ? 'all' : String(year);
  return (entries || []).filter(e => {
    if (!e) return false;
    /* v676 - THE FEED REFUSES A REPAIR (parent ruling, 5 Dec 2026): a migration's own bookkeeping is not a page of his life,
       and a save written before the repair stopped journalling still holds those sentences. */
    if (isRepairEntry(e)) return false;
    if (type && type !== 'all' && journalFilterCategory(e) !== type) return false;
    if (q && !searchHit(e.text || '', q)) return false;
    if (y !== 'all' && String(e.year) !== y) return false;
    return true;
  });
}


/* W123 — the Timeline's shelf of chapters: every life chapter a book on a
   shelf, the current one standing open with its recorded pages.
   GAME DESIGN CALLS (mine, unsourced):
   - A "page" is one journal entry: the shelf counts and shows only
     recorded entries, text verbatim through countryLevelNarrative.
   - Chapter membership comes from the journal's own "A new chapter
     begins:" milestone lines (written by noteChapterChange when a chapter
     actually changed). Entries older than the first such line belong to
     the first chapter, since every life starts there. Nothing about a
     past chapter is reconstructed or guessed.
   - Spines are a map, not navigation: they are not buttons and clicking
     does nothing (no fake affordance). Spine heights vary by a fixed
     decorative pattern, never by data.
   - Future chapters are closed, dimmed spines with no page count — the
     record holds nothing for them yet. */
function renderChapterShelfHtml(S, chapter) {
  const journal = (S.journal || []).filter(j => j && j.text && !isRepairEntry(j));
  const BEGIN = /^A new chapter begins: ([^.]+)\./;
  /* v676e - THE SHELF STILL FINDS ITS BOUNDARY WHEN THE LINE IS A MIGRATION. A chapter caught up on a render is not a moment in
     his feed, so its line lives in the repair log; the shelf reads the begin lines from both, and counts its pages from the
     journal alone, so the book keeps its chapter boundary without the feed carrying the migration. */
  const chapterLines = [...journal, ...((S.repairLog || []).filter(r => r && r.text && BEGIN.test(String(r.text))))];
  const nameToId = new Map(LIFE_CHAPTERS.map(c => [c.name, c.id]));

  /* Page counts per chapter, walked oldest to newest; a begin line opens
     the chapter it names and counts as that chapter's first page. When the
     journal holds no begin line at all, every recorded entry belongs to
     the chapter the player is in: that is exactly true for a life still in
     its first chapter (the first chapter is recorded silently), and the
     most the record can honestly say for an older save that predates
     chapter lines. */
  /* v675 - A PAGE BELONGS TO THE CHAPTER IT WAS LIVED IN, NOT TO THE LINE ABOVE IT IN THE FILE (parent ruling, 5 Dec 2026).
     The counts were walked in write order and reset at the newest begin line, so an entry written before that line but dated
     inside the chapter fell outside it: a tester's diary showed 27 entries from May 1998 on, the book counted 17, and it was
     short by the same ten every month. A page is now bucketed by its own date against the date of each chapter's begin line,
     in one walk that feeds the spine, the book and nothing else, so the three cannot disagree. */
  const dateKey = (e) => { const y = Number(e && e.year); return y ? y * 12 + (Number(e && e.month) || 0) : null; };
  const begins = [];
  const begunIds = new Set();
  let firstBeginId = null;
  for (const j of [...chapterLines].reverse()) {
    const m = BEGIN.exec(j.text);
    if (!m || !nameToId.has(m[1])) continue;
    const id = nameToId.get(m[1]);
    begunIds.add(id);
    if (!firstBeginId) firstBeginId = id;
    begins.push({ id, key: dateKey(j) });
  }
  const anyBegin = begins.length > 0;
  const counts = new Map(LIFE_CHAPTERS.map(c => [c.id, 0]));
  let carried = anyBegin ? LIFE_CHAPTERS[0].id : chapter.id;
  for (const j of [...journal].reverse()) {
    const k = dateKey(j);
    let bucket = carried;
    if (!anyBegin) bucket = chapter.id;
    else if (k != null) {
      bucket = LIFE_CHAPTERS[0].id; /* before the first begin line: the chapter the record opened in */
      for (const b of begins) if (b.key != null && b.key <= k) bucket = b.id;
    }
    carried = bucket;
    counts.set(bucket, (counts.get(bucket) || 0) + 1);
  }

  /* The open book: the current chapter's pages, oldest first so it reads
     like a chapter, opening on its begin line when one is recorded. */
  const latestBegin = chapterLines.findIndex(j => BEGIN.test(String(j.text)));
  const beginEntry = latestBegin === -1 ? null : chapterLines[latestBegin];
  /* P4c - THE OPEN BOOK DOES NOT REPRINT WHAT THE DIARY PRINTS BELOW IT. It used to show the chapter's first six
     pages, which were also the diary's pages: one recorded page read twice on one screen, and the six never moved,
     so a chapter opened in June still showed June's lines and June's takings in August. The open book now says where
     the chapter stands - its begin line and how many pages it holds - and the diary below is the only place a page
     is printed. One fact, once per screen. */
  /* v675 - THE BOOK PRINTS NO PAGE AT ALL (parent ruling, 5 Dec 2026): its header keeps the chapter, the place, the age, the
     month and the count, and the begin line's sentence is dropped because the diary below prints it as its own dated entry.
     The count is the chapter's own, from the same walk as the spine, so the two figures on this card agree. */
  const chapterPages = counts.get(chapter.id) || 0;
  const morePages = chapterPages;
  const beginKey = dateKey(beginEntry);
  const startYear = beginKey == null ? null : Math.floor(beginKey / 12);
  /* a journal entry keeps the year and the age it was written at; the month is not always recorded, and the header prints the
     month only where the record has one rather than inventing January. */
  const startMonth = beginEntry && Number(beginEntry.month) ? Number(beginEntry.month) : null;
  const startAge = beginEntry && beginEntry.age != null && Number.isFinite(Number(beginEntry.age)) ? Number(beginEntry.age)
    : (startYear == null ? null : Math.max(0, startYear - Number((S.player && S.player.birthYear) || S.birthYear || startYear)));

  const currentIdx = Math.max(0, LIFE_CHAPTERS.findIndex(c => c.id === chapter.id));
  /* Batch29: the chapter shelf folds; the chapter you are in and its
     place in the book stay on the head, the spines stay inside. */
  return `
    <details class="card card-elevated shelf-card tap-section" data-panel="life-so-far">
      <summary><span>${icon('life', 18)} Your life so far</span><span class="hud-pill">${esc(chapter.name)} · chapter ${currentIdx + 1} of ${LIFE_CHAPTERS.length}</span></summary>
      <div class="shelf-row" aria-label="The chapters of this life">
        ${LIFE_CHAPTERS.map((c, i) => {
          const state = i < currentIdx ? 'past' : i === currentIdx ? 'current' : 'future';
          const pages = counts.get(c.id) || 0;
          /* Without any begin line the record cannot say how the pages
             split across past chapters, so only the current chapter prints
             a count; a spine never claims a zero the record cannot prove. */
          /* v223 S15 - a chapter this life passed without living (no spouse or children, so no Family Years) holds no pages; "0 pages" under it is a statement about nothing. Past chapters print a count only when they have pages. */
          /* v223 shelf ruling (on top of S15) - a past chapter also needs the record to place it: a begin line names it, or it is the first chapter and the first begin line is for the second (so everything before it really was childhood). Entries before a later first begin line sit in the first bucket only by the fallback, and "349 pages" under Early Childhood is false. */
          const provable = begunIds.has(c.id) || (i === 0 && firstBeginId === LIFE_CHAPTERS[1].id);
          const showCount = anyBegin ? (state === 'current' || (state === 'past' && provable && pages > 0)) : state === 'current';
          return `<div class="shelf-spine spine-${state} spine-h${i % 4}">
            <span class="spine-name">${esc(c.name)}</span>
            ${showCount ? `<span class="spine-pages">${pages} page${pages === 1 ? '' : 's'}</span>` : ''}
          </div>`;
        }).join('')}
      </div>
      <div class="shelf-board" aria-hidden="true"></div>
      <div class="shelf-open">
        <div class="shelf-open-kicker">Now reading</div>
        <h3 class="shelf-open-title">${esc(chapter.name)}</h3>
        <p class="shelf-open-meaning">${esc(chapter.place || chapter.meaning)}</p>
        ${/* v676i - ONE LINE SAYS WHERE AND WHEN (parent ruling, 5 Dec 2026). The card printed "Cairo, 1998. You are 27."
             and then a meta line under it, "May 1998 · age 28", which said the year twice and the age twice, and disagreed
             with the first line about the age. The place line stays; the meta line under it is gone. */''}
        <div class="shelf-pages">
          ${morePages > 0 ? `<div class="muted shelf-more">… and ${morePages} more page${morePages === 1 ? '' : 's'} in the record below.</div>`
            : '<div class="muted" style="padding:6px 0">This chapter has just opened. Its first page is still being written.</div>'}
        </div>
      </div>
    </details>
  `;
}

export function renderLifeTabHtml(S, uiState = {}) {
  ensureExtendedState(S);
  const cObj = getCountry(S.country);

  /* v2.10 — the Timeline is headed by the current chapter, not a month
     label. The chapter is derived from live state every render, and a
     change writes one milestone journal line (noteChapterChange).
     W108: this runs BEFORE topHtml is built because a chapter change can
     queue the reflection scene (noteChapterChange -> queueReflectionScene);
     detecting the change after topHtml rendered an empty scene frame for
     one paint (played defect in QA). */
  const chapter = getCurrentChapter(S);
  noteChapterChange(S, chapter, { fromRender: true });
  let topHtml = '';
  if (!S.gameOver && S.activeScene) settleActiveScene(S, true); /* v658: nothing is drawn with every choice locked */
  if (S.gameOver) {
    topHtml = renderLegacyScreenHtml(S);
  } else if (S.activeScene) {
    topHtml = renderActiveSceneHtml(S);
  }

  /* Quick Daily Routine strip. Zakat has one owner on this tab: the dashboard decision item. */
  const zakat = S.player.age >= 18 && ['muslim', 'islam'].includes(String(S.player.religion || '').toLowerCase()) ? computeZakatDueLocal(S) : { eligible: false, due: 0 };
  /* Habits the character is too young for are not listed at all (no "Needs age N" chips). Underlying data is untouched; they appear when the age is reached. */
  const quickActs = (V1_ACTIVITIES || []).slice(0, 5).filter(a => activityAvailability(S, a).locked !== 'age');
  const routineHtml = (!S.gameOver && (quickActs.length > 0 || S.player.age >= 12 || zakat.eligible)) ? `
    <div class="card">
      <div class="section-head">
        <h3>${icon('heart', 17)} Habits</h3>
        ${S.player.age >= 13 ? `<span class="muted">Looks: <strong class="figs">${Math.round(S.player.vitals.looks || 65)}%</strong> · Reputation: <strong class="figs">${Math.round(S.reputation || 50)}/100</strong></span>` : ''}
      </div>
      ${S.pacing === 'yearly' ? '<p class="habit-pacing-hint">One habit tap counts for the whole year.</p>' : ''}
      <div class="ui-cluster">
        ${quickActs.map(a => `
          <button type="button" class="btn btn-sm habit-btn" data-action="do-activity" data-id="${esc(a.id)}" ${activityAvailability(S, a).ok ? '' : 'disabled'}>
            ${esc(a.id === 'jog' && S.player.age < 10 ? 'Play outside' : (a.label || a.name))}${activityAvailability(S, a).ok ? '' : lockReason(activityAvailability(S, a).reason, '')}${activityAvailability(S, a).ok ? `<span class="muted"> · ${activityCostLocal(S, a) > 0 ? esc(formatMoney(activityCostLocal(S, a), S.country)) : 'Free'}</span>` : ''}
          </button>
        `).join('')}
      </div>
      ${/* Batch21: habits stay on the open card; skills, values and the
            week choices fold into one tap menu under them. */''}
      <details class="tap-section" data-panel="life-skills-week" style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--line-soft)">
        <summary><span>Your skills${S.player.age >= 16 ? ' and how you spend your week' : ''}</span><span class="hud-pill">${(() => { const shown = [['People skills', S.skills?.charisma || 30], ...(S.player.age >= 12 ? [['Money skills', S.skills?.financialIq || 25]] : []), ['Fitness', S.skills?.fitness || 45], ['Creativity', S.skills?.creativity || 30], ...(S.player.age >= 12 ? [['People you know', S.skills?.wasta || 15]] : [])]; const top = shown.reduce((a, b) => b[1] > a[1] ? b : a); const week = S.player.age >= 16 ? (WEEKLY_FOCUS_MODES.find(fm => fm.id === (S.timeBudget?.focus || 'balanced')) || WEEKLY_FOCUS_MODES[0]).label.split('(')[0].trim() : ''; return `best: ${top[0]} ${Math.round(top[1])}${week ? ` · ${esc(week)}` : ''}`; })()}</span></summary>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <span class="hud-pill">People skills <strong>${Math.round(S.skills?.charisma || 30)}</strong></span>
        ${S.player.age >= 12 ? `<span class="hud-pill">Money skills <strong>${Math.round(S.skills?.financialIq || 25)}</strong></span>`: ''}
        <span class="hud-pill">Fitness <strong>${Math.round(S.skills?.fitness || 45)}</strong></span>
        <span class="hud-pill">Creativity <strong>${Math.round(S.skills?.creativity || 30)}</strong></span>
        ${S.player.age >= 12 ? `<span class="hud-pill">People you know <strong>${Math.round(S.skills?.wasta || 15)}</strong></span>`: ''}
        ${S.player.age >= 12 ? `<span class="muted" style="font-size:0.75rem;margin-left:auto">Values: Integrity: <strong>${Math.round(S.values?.integrity || 60)}</strong> · Family: <strong>${Math.round(S.values?.familyDevotion || 65)}</strong> · Ambition: <strong>${Math.round(S.values?.ambitionDrive || 60)}</strong></span>` : ''}
      </div>

      ${S.player.age >= 16 ? `
        <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--line-soft)">
          <div class="muted" style="font-size:0.76rem;margin-bottom:5px"><strong>How you spend your week</strong></div>
          <div class="ui-cluster ui-cluster-tight">
            ${WEEKLY_FOCUS_MODES.map(fm => `
              <button type="button" class="btn btn-sm ${(S.timeBudget?.focus || 'balanced') === fm.id ? 'btn-navy' : ''}" data-action="set-time-focus" data-id="${fm.id}" title="${esc(fm.desc)}">
                ${esc(fm.label.split('(')[0].trim())}
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
      </details>
    </div>
  ` : '';

  /* v2.12 — journal controls: filter by type, search by word, jump to a
     year. The filter/search/year live in uiState (session-only); reactions
     are data on the entry itself (see setJournalReaction in schema.js). */
  const jType = uiState.journalType || 'all';
  const jQueryRaw = String(uiState.journalQuery || '');
  const jYear = uiState.journalYear == null || uiState.journalYear === '' ? 'all' : String(uiState.journalYear);
  const journalYears = [...new Set((S.journal || []).map(e => e.year).filter(y => y != null))].sort((a, b) => b - a);
  const filteredJournal = applyJournalFilters(S.journal || [], { type: jType, query: jQueryRaw, year: jYear });
  /* v676 - the count on the diary is the count of pages it prints: a repair the save still holds is not one of them. */
  const journalTotal = applyJournalFilters(S.journal || [], {}).length;
  const journalFiltered = jType !== 'all' || jQueryRaw.trim() !== '' || jYear !== 'all';

  const groups = [];
  let lastKey = null;
  /* v676f - THE FEED PRINTS EVERY PAGE IT COUNTS (play tester, 5 Dec 2026). The header counted the whole journal while the feed
     printed only its first 140 entries, so one diary showed four different totals: 321 in the header, 140 rows, 302 across the
     year chips and 143 across the sections. Every filtered entry is printed now, so the header, the year chips and the sections
     are three views of one list and cannot disagree. */
  for (const entry of filteredJournal) {
    const k = `${entry.year}_${entry.age}`;
    if (k !== lastKey) {
      groups.push({ year: entry.year, age: entry.age, items: [] });
      lastKey = k;
    }
    groups[groups.length - 1].items.push(entry);
  }

  /* W134 — Diary pages: the journal becomes a ruled diary. The year headers
     are tabs now; they drive uiState.journalYear, the same state the old
     year <select> used, and combine with the unchanged type filters and
     search. Every entry line stays verbatim. */
  const journalHtml = `
    <div class="card card-elevated dj-book">
      <div class="section-head">
        <h2>${icon('life', 18)} Life Journal</h2>
        <span class="muted mono">${journalFiltered ? `${filteredJournal.length} of ${journalTotal} moment${journalTotal === 1 ? '' : 's'} shown` : (journalTotal >= JOURNAL_KEEP ? `The latest ${JOURNAL_KEEP} moments` : `${journalTotal} moments recorded`)}</span>
      </div>
      ${/* Batch28: a long journal is a tap card, not the rest of the page.
           Every entry stays in the card (the counts still agree), a search
           or filter opens it, and a short journal stays open. Short is read
           in words, not only in moments: a child with 30 long entries
           opened at about 1,231 visible words, most of it journal. */
        `<details class="journal-fold" data-panel="life-journal"${journalFiltered || (journalTotal <= 40
          && filteredJournal.reduce((n, e) => n + String(e.text || '').split(/\s+/).filter(Boolean).length, 0) <= 250) ? ' open' : ''}><summary>Open your journal</summary>`}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px" role="group" aria-label="Filter journal by type">
        ${JOURNAL_FILTER_TYPES.map(f => `
          <button type="button" class="btn btn-sm ${jType === f.id ? 'btn-navy' : ''}" data-action="set-journal-filter" data-filter="${f.id}">
            ${esc(f.label)}
          </button>
        `).join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;align-items:center">
        <input type="text" class="text-input" style="flex:1;min-width:160px" placeholder="Search your journal…" value="${esc(jQueryRaw)}" data-filter="journalQuery" aria-label="Search journal" />
        ${journalFiltered ? `
          <button type="button" class="btn btn-sm" data-action="clear-journal-filters">Clear filters</button>
        ` : ''}
      </div>
      ${journalYears.length ? `
      <div class="dj-tabs" role="group" aria-label="Jump to a year">
        <button type="button" class="dj-tab ${jYear === 'all' ? 'active' : ''}" data-action="set-journal-year" data-year="all">All years</button>
        ${journalYears.map(y => `<button type="button" class="dj-tab ${jYear === String(y) ? 'active' : ''}" data-action="set-journal-year" data-year="${y}">${y}</button>`).join('')}
      </div>` : ''}
      ${filteredJournal.length === 0 ? `
        <div class="muted" style="padding:8px 0">No moments match this filter yet. Try another type, word or year.</div>
      ` : ''}
      ${groups.map(g => `
        <section class="dj-page">
          <button type="button" class="dj-ribbon mono" data-action="set-journal-year" data-year="${g.year}">${g.year} · Age ${g.age}</button>
          ${g.items.map(it => `
            <div class="dj-entry cat-${esc(it.category || 'life')}">
              <span class="dj-date mono">${it.month ? MONTH_NAMES[(it.month - 1) % 12].slice(0, 3) : '·'}</span>
              <span class="dj-dot" aria-hidden="true"></span>${esc(countryLevelNarrative(ownYearOff(it),S))}
              <span style="display:flex;flex-wrap:wrap;gap:4px;margin-top:2px;align-items:center">
                ${JOURNAL_REACTIONS.map(r => `
                  <button type="button" class="btn btn-sm ${it.reaction === r ? 'btn-navy' : ''}" data-action="journal-react" data-id="${esc(it.id || '')}" data-reaction="${r}">${r}</button>
                `).join('')}
                ${it.reaction ? `<span class="muted ui-note-xs">You felt: ${esc(it.reaction)}</span>` : ''}
              </span>
            </div>
          `).join('')}
        </section>
      `).join('')}
      </details>
    </div>
  `;

  const hist = S.telemetryHistory || [];
  let trajectoryHtml = '';
  if (hist.length >= 2) {
    /* THE TRAJECTORY IS FOUR SMALL CHARTS, NOT ONE. Vitality, Intellect and Kinship all live between 0 and 100 and sat a few
       pixels apart on one 96-pixel strip with no text on it, and net worth is a different unit altogether. Each measure now
       has its own row with its own axis: a labelled floor and ceiling, a dashed midline for the 0 to 100 measures, the age
       under every year the record holds, the latest figure beside its name, and a title on every point for the reader who
       hovers. Layout and colours are the page's own. */
    const wSvg = 340, hRow = 52, padL = 34, padR = 10, padT = 6, padB = 8;
    const n = hist.length;
    const xAt = (i) => padL + (i / (n - 1)) * (wSvg - padL - padR);
    const compact = (v) => {
      const a = Math.abs(v), sg = v < 0 ? '-' : '';
      if (a >= 1e9) return `${sg}${(a / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '')}B`;
      if (a >= 1e6) return `${sg}${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M`;
      if (a >= 1e3) return `${sg}${Math.round(a / 1e3)}K`;
      return `${sg}${Math.round(a)}`;
    };
    /* NET WORTH HAS ONE HISTORY: S.financeHistory (the same record the Finance tab charts), with the current year read live, so the
       last point here is the header's number. telemetryHistory is written mid-turn, before the year settles, and is not read for money. */
    const nwSrc = [...(Array.isArray(S.financeHistory) ? S.financeHistory : [])
      .filter(h => h && Number(h.year) >= Number(hist[0].year) && Number(h.year) < Number(S.year))
      .sort((a, b) => Number(a.year) - Number(b.year)).map(h => ({ year: Number(h.year), age: Number(h.age), v: Number(h.netWorth) || 0 })),
      { year: Number(S.year), age: Number(S.player.age), v: computeNetWorthLocal(S) }];
    const nwVals = nwSrc.map(h => h.v);
    const nwMin = Math.min(0, ...nwVals), nwMax = Math.max(1000, ...nwVals);
    const row = (label, color, vals, lo, hi, fmt, last, dashMid, srcIn) => {
      const hist = srcIn || (S.telemetryHistory || []), n = hist.length;
      const xAt = (i) => padL + (i / Math.max(1, n - 1)) * (wSvg - padL - padR);
      const every = n > 9 ? Math.ceil(n / 9) : 1;
      const axis = hist.map((h, i) => (i % every === 0 || i === n - 1)
        ? `<text x="${xAt(i).toFixed(1)}" y="${hRow + 11}" text-anchor="middle" class="traj-tick">${esc(String(h.age))}</text>` : '').join('');
      const yAt = (v) => padT + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / Math.max(1e-9, hi - lo)) * (hRow - padT - padB);
      const pts = vals.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`);
      const zeroY = yAt(Math.max(lo, 0)).toFixed(1);
      const dots = vals.map((v, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="${i === n - 1 ? 3.2 : 2}" style="fill:${color}"><title>${esc(label)}, age ${esc(String(hist[i].age))} (${esc(String(hist[i].year))}): ${esc(fmt(v))}</title></circle>`).join('');
      return `<div class="traj-row">
        <div class="traj-head"><span class="traj-name" style="color:${color}">${esc(label)}</span><span class="traj-now mono">${esc(fmt(vals[0]))} to ${esc(fmt(vals[n - 1]))}<br><span class="muted traj-at">${vals[n - 1] === vals[0] ? 'no change' : `${vals[n - 1] > vals[0] ? '+' : '-'}${esc(fmt(Math.abs(vals[n - 1] - vals[0])))}`}, age ${esc(String(hist[0].age))} to ${esc(String(hist[n - 1].age))}</span></span></div>
        <svg viewBox="0 0 ${wSvg} ${hRow + (last ? 14 : 0)}" width="100%" role="img" aria-label="${esc(label)} by age" class="traj-svg">
          <line x1="${padL}" y1="${yAt(hi).toFixed(1)}" x2="${wSvg - padR}" y2="${yAt(hi).toFixed(1)}" class="traj-grid"/>
          ${dashMid ? `<line x1="${padL}" y1="${yAt((lo + hi) / 2).toFixed(1)}" x2="${wSvg - padR}" y2="${yAt((lo + hi) / 2).toFixed(1)}" class="traj-grid" stroke-dasharray="3 3"/>` : ''}
          <line x1="${padL}" y1="${zeroY}" x2="${wSvg - padR}" y2="${zeroY}" class="traj-zero"/>
          <text x="${padL - 5}" y="${(yAt(hi) + 3).toFixed(1)}" text-anchor="end" class="traj-tick">${esc(dashMid ? '100' : compact(hi))}</text>
          <text x="${padL - 5}" y="${(yAt(lo) + 3).toFixed(1)}" text-anchor="end" class="traj-tick">${esc(lo < 0 ? compact(lo) : '0')}</text>
          ${lo < 0 ? `<text x="${padL - 5}" y="${(yAt(0) + 3).toFixed(1)}" text-anchor="end" class="traj-tick">0</text>` : ''}
          <polyline fill="none" style="stroke:${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}"/>
          ${dots}
          ${last ? axis : ''}
        </svg>
      </div>`;
    };
    const pct = (v) => `${Math.round(v)}`;
    /* Batch29: four charts printed straight made the Life page long for
       every adult. History folds; the head carries the ages and what you
       are worth now, about, and the charts (exact figures) stay inside. */
    trajectoryHtml = `
      <details class="card tap-section traj" data-panel="life-by-age">
        <summary><span>Your life by age (${hist[0].age} to ${hist[n - 1].age})</span><span class="hud-pill">Worth about ${esc(aboutMoney(nwVals[nwVals.length - 1], S.country))} now</span></summary>
        ${row('Health', 'var(--chart-green)', hist.map(h => Number(h.vitality) || 0), 0, 100, pct, false, true)}
        ${row('Smarts', 'var(--chart-navy)', hist.map(h => Number(h.intellect) || 0), 0, 100, pct, false, true)}
        ${row('Family & friends', 'var(--chart-terracotta)', hist.map(h => Number(h.kinship) || 0), 0, 100, pct, false, true)}
        ${row('Net worth', 'var(--chart-gold)', nwVals, nwMin, nwMax, (v) => aboutMoney(v, S.country), true, false, nwSrc)}
        <div class="muted traj-note">Age along the bottom, one point a year. The figures beside each name are the first and last year recorded.</div>
      </details>
    `;
  }

  /* v2.49 W117 — LIFE-AT-A-GLANCE DASHBOARD (GAME DESIGN, all mine,
     disclosed): the Timeline's first card answers two questions at a
     glance: "where am I in my life?" (country, year, chapter, the next
     unfinished beat) and "what needs my decision now?" — a short ordered
     list of RECORDED, actionable states: an overdue or missing licence,
     a residency permit due for renewal, zakat due, no work at 18+. Every
     item is read from live recorded state (licenceStatus,
     permitRenewalQuote, computeZakatDueLocal, career/education flags),
     never invented; each button goes to the screen that resolves it.
     Design calls: an open scene is NOT listed (the decision-focus view
     already owns it); max 3 items with an overflow count; order is fixed
     by urgency (blocked work > legal status > duties > no work); the
     HUD's portrait/vitals are not duplicated (the HUD owns identity and
     vitals; this card owns orientation and decisions); there is no score
     and no judgement wording. */
  const dashboardDecisions = (() => {
    const items = [];
    if (S.gameOver) return items;
    const ls = licenceStatus(S);
    if (ls.lapsed) items.push({ label: 'Licence check overdue, promotion and overtime are blocked', tab: 'work', cta: 'Train & Licences' });
    else if (ls.required && !ls.held) items.push({ label: `Your job needs ${ls.required.label}, you do not hold it yet`, tab: 'work', cta: 'Train & Licences' });
    try { const prq = permitRenewalQuote(S); if (prq.ok) items.push({ label: `${prq.permitName} is due for renewal`, tab: 'world', cta: 'Passport' }); } catch (_) {}
    if ((S.legal.cases || []).some(c => c.status === 'charged')) items.push({ label: 'A charge is waiting on your decision', tab: 'world', sub: 'legal', cta: 'Courts & the law' });
    if ((S.medical?.conditions || []).length) items.push({ label: `${S.medical.conditions.length} condition${S.medical.conditions.length === 1 ? '' : 's'} on your medical record`, tab: 'medical', cta: 'Doctors & hospitals' });
    if (S.money.cash < 0) items.push({ label: 'Your cash is below zero', tab: 'finance', cta: 'Finance' });
    if (zakat.eligible && S.credentials.zakatLastYearPaid !== S.year) items.push({ label: `Zakat for ${S.year} is due (${formatMoney(zakat.due, S.country, true)})`, action: 'pay-zakat', cta: 'Pay now' });
    /* A FOUNDER IS NOT OUT OF WORK. The card said "No work right now" on a screen whose header said Founder and
       whose next block said "Running Hawaa Tech with 7 employees": two answers to one question, three lines apart. */
    const runsABusiness = ((S.career && S.career.businesses) || []).some(b => b && !b.dead);
    const noWork = S.player.age >= 18 && !S.career?.employed && !S.career?.job && !S.education?.university && !S.postgrad?.active && !S.career?.retired && !runsABusiness;
    if (noWork) items.push({ label: 'No work right now', tab: 'work', cta: 'Job market' });
    return items;
  })();
  const nextBeat = chapter.beats.find(b => b.state !== 'done');
  const dashboardHtml = !S.gameOver ? `
    <div class="card card-elevated glance-card">
      <div class="glance-grid${dashboardDecisions.length ? '' : ' glance-solo'}">
        <div class="glance-left">
          <div class="glance-beat">${nextBeat ? `Next: ${esc(countryLevelNarrative(nextBeat.text, S))}` : 'Every beat of this chapter is behind you.'}</div>
        </div>
        ${dashboardDecisions.length === 0 ? '' : `<div class="glance-right">
          <div class="glance-decisions-head">Needs your decision</div>
          ${dashboardDecisions.slice(0, 3).map(d => `
              <div class="glance-decision">
                <span>${esc(d.label)}</span>
                ${d.action ? `<button type="button" class="btn btn-primary btn-sm" data-action="${esc(d.action)}">${esc(d.cta)}</button>` : `<button type="button" class="btn btn-sm" data-action="switch-tab" data-tab="${esc(d.tab)}"${d.sub ? ` data-sub="${esc(d.sub)}"` : ''}>${esc(d.cta)} &rsaquo;</button>`}
              </div>`).join('')
              + (dashboardDecisions.length > 3 ? `<div class="muted ui-note-xs">+${dashboardDecisions.length - 3} more</div>` : '')}
        </div>`}
      </div>
    </div>
  ` : '';

  /* v2.46 W119 (design call, mine, disclosed): the storybook hero above the
     HUD now owns the Timeline's painted slot and its place/era/date caption,
     so the old editorial banner is not repeated here. Other tabs keep their
     editorial banners. */
  const bannerHtml = '';
  /* v2.46 W119 (design call, mine): the storybook hero now carries the
     chapter's name and meaning as the title page, so this card keeps only
     the working part — where the player stands against the chapter's beats. */
  /* Batch32 audit: the beats printed straight under the glance card,
     which already names the next one. The list folds; Next stays above. */
  const chapterHtml = !S.gameOver ? `
    <details class="card tap-section" data-panel="life-where-you-stand">
      <summary><span>${icon('life', 18)} Where you stand</span><span class="hud-pill">tap to open</span></summary>
      <div class="ui-mt-2">
        ${chapter.beats.map(b => `
          <div style="display:flex;gap:9px;align-items:flex-start;font-size:0.85rem;padding:5px 0;border-top:1px solid var(--line-soft)">${jobReqIcon(b.state === 'done' ? 'met' : 'later')}<div>${esc(countryLevelNarrative(b.text,S))}</div></div>
        `).join('')}
      </div>
    </details>
  ` : '';
  /* v2.18 W2 — "Last month at a glance" on the Timeline: the salary
     net and each business's last-month net, read from the one source
     of truth (salaryNetFor / businessLastMonthNet) the Career and
     Finance tabs read. The Timeline used to never state the business
     net at all, so the three screens could not be compared. */
  const glanceHtml = (!S.gameOver && S.player.age >= 18) ? (() => {
    const sal = salaryNetFor(S);
    const bizNet = businessesLastMonthNet(S);
    if (!sal.hasJob && !bizNet.perBusiness.length) return '';
    const salLine = sal.hasJob
      ? (sal.withheld
        ? `<span>Salary: <strong class="figs" data-salary-net="0">no pay, kept back</strong></span>`
        : `<span>Salary take-home last month: <strong class="figs" data-salary-net="${sal.net}">${esc(formatMoney(sal.net, S.country))}</strong>/mo</span>`)
      : '';
    const bizLine = bizNet.settledCount
      ? `<span>Businesses last month: ${bizNet.perBusiness.filter(b => b.hasPL).map(b => `${esc(b.name)} net <strong class="figs ui-nowrap" data-biz-net="${b.net}" data-biz-name="${esc(b.name)}">${esc(bookMoneyText(S, b.net, b.book))}</strong>`).join(' · ')}</span>`
      : (bizNet.perBusiness.length ? '<span>Businesses: no month settled yet.</span>' : '');
    return `
    <div class="card">
      <div class="section-head"><h3>Last month</h3><span class="muted"></span></div>
      <div class="muted" style="display:flex;flex-wrap:wrap;gap:14px">${salLine}${bizLine}</div>
    </div>`;
  })() : '';
  if (S.activeScene) {
    return `<div class="decision-focus">${topHtml}<details class="decision-background"><summary>Your life in short</summary>${chapterHtml}${glanceHtml}</details></div>`;
  }
  /* v3 S2 — "This month in your life": the story before the dashboard.
     Lines are honest derivations (journal entries + live world state);
     each carries a Why path to the card that owns its cause chain. */
  const storyHtml = !S.gameOver ? (() => {
    const lines = storyLines(S);
    if (!lines.length) return '';
    return `
    <div class="card card-elevated life-story">
      <div class="section-head">
        <h2>${icon('life', 18)} This ${S.pacing === 'monthly' ? 'month' : 'year'} in your life</h2>
      </div>
      ${lines.map(l => `
        <div class="story-line">${esc(l.text)} <button type="button" class="story-why" data-action="switch-tab" data-tab="${esc(l.tab)}">Why &rsaquo;</button></div>
      `).join('')}
    </div>`;
  })() : '';

  /* v3 S3 — "Your world": the cast of the story, one honest state line
     each, every card a roster entity linked to the player. */
  const castHtml = !S.gameOver ? (() => {
    const cast = castMembers(S);
    if (cast.length < 2) return '';
    /* Batch29: the cast chips repeat the People tab; tap card, count on head. */
    return `
    <details class="card tap-section world-cast" data-panel="life-world">
      <summary><span>${icon('people', 18)} Your world</span><span class="hud-pill">${cast.length} in your life · tap to open</span></summary>
      <div class="cast-row">
        ${cast.map(c => {
          /* v619 - THE CHIP READS THE AGE THE PEOPLE CARD READS. worldRoster built its own age by subtracting the birth year
             from the year, so the father printed 62 on this card and 61 on his own card (born August 1935, it is April 1997).
             p.age is the engine's one ageing site (ageForBirthYear in the loop) and the two screens cannot disagree while the
             chip reads it. The number also carries its word, and the chip opens the person instead of the tab. */
          const pid = String(c.id || '').startsWith('person:') ? String(c.id).slice(7) : null;
          const person = pid ? S.people?.[pid] : null;
          /* only the chips whose state IS an age (the family's bare number) are rebuilt here; a friend's line is a
             relationship and a neighbour's is a trade, and neither is an age to correct */
          const ageOnly = /^\d/.test(String(c.state || ''));
          const state = person && ageOnly && person.alive !== false && person.age != null
            ? `Age ${person.age}${person.residenceCountry && person.residenceCountry !== S.country ? ` · in ${String(person.residenceCountry).toUpperCase()}` : ''}`
            : c.state;
          return `
          <button type="button" class="cast-chip" ${pid && person ? `data-action="cast-open" data-id="${esc(pid)}"` : `data-action="switch-tab" data-tab="${esc(c.tab)}"`}>
            <span class="cast-name">${esc(c.name)}</span>
            <span class="cast-role">${esc(c.role)}</span>
            ${state ? `<span class="cast-state">${esc(state)}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
    </details>`;
  })() : '';

  /* v3 S5a — "Your numbers": every vital chip answers what caused it,
     one tap, same cause-chain pattern as the employer/school/bank cards. */
  const numbersHtml = !S.gameOver ? (() => {
    const vitals = [
      ['health', 'Health', S.player.vitals.health],
      ['happiness', 'Happiness', S.player.vitals.happiness],
      ['smarts', 'Smarts', S.player.vitals.smarts],
      ['peace', 'Peace of Mind', Math.max(0, 100 - (S.player.vitals.stress || 0))],
    ];
    return `
    <div class="card your-numbers">
      <div class="section-head"><h2>${icon('life', 18)} Your numbers</h2></div>
      ${vitals.map(([key, label, val]) => `
        <details class="cause-block"><summary>${esc(label)}: <strong class="figs">${Math.round(Math.max(0, Math.min(100, val || 0)))}%</strong>, what moves it</summary>${vitalCauseRows(S, key).map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}</details>`).join('')}
      <p class="muted">These are rough numbers. Tap one to see what moves it.</p>
    </div>`;
  })() : '';

  /* W108 prototype — "Looking back": a read-only mirror of the recorded
     life for players 40+. Every line comes from computeLifeReflection's
     evidence counts (deed memories, contact/drift stamps, household); the
     card appears only when records exist, and never scores the life. */
  const reflectionHtml = !S.gameOver && S.player.age >= 40 ? (() => {
    const { threads, hasRecords } = computeLifeReflection(S);
    if (!hasRecords || !threads.length) return '';
    return `
    <details class="card tap-section life-reflection" data-panel="life-looking-back">
      <summary><span>${icon('life', 18)} Looking back</span><span class="hud-pill">Age ${S.player.age} · ${threads.length} thread${threads.length === 1 ? '' : 's'} · tap to open</span></summary>
      ${threads.map(t => `<div class="story-line"><strong>${esc(t.title)}</strong> <span class="muted">${esc(t.detail)}</span></div>`).join('')}
      <p class="muted ui-note-xs">Read from your recorded history only. What happened, not a judgement of your life.</p>
    </details>`;
  })() : '';
  return `${dashboardHtml}${bannerHtml}${topHtml}${chapterHtml}${storyHtml}${castHtml}${numbersHtml}${routineHtml}${glanceHtml}${reflectionHtml}${renderGoalsCardHtml(S)}${renderProgressPanelHtml(S)}${renderStakesDashboardHtml(S)}${trajectoryHtml}${S.gameOver ? '' : renderChapterShelfHtml(S, chapter)}${journalHtml}`;
}

/* v2.13 Worker 1 — Progress panel. Shows the level, the XP progress to
   the next level, the next milestone (and what would earn it, in plain
   words), and every achievement earned with the date it was earned. The
   Legacy Score pill and its reasons live only in the goals card above,
   not twice. Dates are when the game first noticed each
   milestone: achievements already true on an old save are dated to when
   they were first noticed, never backdated. */
function renderProgressPanelHtml(S) {
  if (S.gameOver || (S.player?.age ?? 0) < ADULT_PANEL_MIN_AGE) return '';
  /* v2.13 coordinator fix — renders must be READ-ONLY. evaluateProgress()
     used to run here, and granting an achievement writes a journal line,
     which consumes S.seq; every person created after that render then got
     an id one higher, and npcBondDriftAndDivorce compares spouse ids as
     STRINGS ('p_4' > 'p_39' but 'p_4' < 'p_40'), so the drift ran for a
     different partner and the NPC stream shifted — one render changed
     which NPC baby was born. Progress is evaluated on real actions only
     (main.js hooks: every action, advance, fast-forward, scene choice);
     this panel only reads it via getProgress(). */
  const prog = getProgress(S);
  const barPct = prog.total > 0 ? Math.round(100 * prog.earned.length / prog.total) : 0;
  /* Batch25: progress is a tap card — the count and the next milestone
     on the head, the earned list inside. */
  return `
    <details class="card tap-section" data-panel="life-progress">
      <summary><span>${icon('life', 17)} Your Progress</span><span class="hud-pill">${prog.earned.length} of ${prog.total} milestones earned</span></summary>
      <div class="ui-progress"><div class="ui-progress-fill" style="width:${barPct}%"></div></div>
      ${prog.next ? `
        <div class="ui-note ui-mb-2"><strong>Next milestone: ${esc(prog.next.label)}</strong>${milestoneDescRestatesLabel(prog.next.label, prog.next.desc) ? '' : `, ${esc(prog.next.desc)}`}</div>
      ` : `
        <div class="ui-note ui-mb-2"><strong>Every big moment earned.</strong></div>
      `}
      <div class="ui-note ui-mb-1"><strong>Milestones earned (${prog.earned.length}/${prog.total}):</strong></div>
      ${prog.earned.length === 0 ? `
        <div class="muted ui-note-sm ui-mb-2">No milestones yet. A first job, home or goal starts them.</div>
      ` : prog.earned.map(a => `
        <div class="ui-note-sm">✓ ${esc(a.label)}${a.year ? `, ${esc(MONTH_NAMES[((a.month || 1) - 1) % 12])} ${a.year}` : ''}</div>
      `).join('')}
      ${/* v2.19 W5, the "Why your Legacy Score is" reasons used to print
             here AND in the Life Goals card above, word for word. The
             goals card owns the pill and the reasons now; this panel
             keeps the milestone ladder only. */''}

    </details>
  `;
}

/* v2.13 Worker 1 — Stakes dashboard. Every stake comes from a real
   record (loans, instalments, businesses, the marriage, parents' and
   children's health, untreated conditions, checkups). Nothing is
   invented: with no real stake the card says so plainly. */
function renderStakesDashboardHtml(S) {
  if (S.gameOver) return '';
  const stakes = computeStakes(S);
  if (stakes.length === 0) return ''; /* an empty "nothing at risk" card is boilerplate */
  const order = ['Money', 'Relationships', 'Health', 'Business'];
  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h3>${icon('life', 17)} What Is At Stake Right Now — what you could lose</h3>
        <span class="muted mono">${stakes.length === 0 ? 'Nothing at risk' : `${stakes.length} thing${stakes.length > 1 ? 's' : ''} at risk`}</span>
      </div>
      ${stakes.length === 0 ? `
        <div class="muted" style="font-size:0.9rem">Nothing is at risk right now.</div>
      ` : order.filter(sec => stakes.some(s => s.section === sec)).map(sec => `
        <div class="ui-mb-2">
          <div class="ui-note ui-mb-1"><strong>${esc(sec)}</strong></div>
          ${stakes.filter(s => s.section === sec).map(s => `
            <div style="font-size:0.85rem;padding:4px 0;border-top:1px dashed var(--line-soft)">
              <div><strong>${esc(s.title)}</strong></div>
              <div>${esc(s.detail)}</div>
              ${s.consequence ? `<div class="muted ui-note-sm">If it goes wrong: ${esc(s.consequence)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `).join('')}
    </div>
  `;
}

/* v2.9 (B3) — S.goals was written and never shown. The Timeline now renders
   every goal with live progress, plus the Legacy Score while still alive
   (the same score the death summary computes). */

/* Adult life goals, the Legacy Score and the milestone ladder (first job, first home) are not shown to a child. Data keeps accruing underneath. */
const ADULT_PANEL_MIN_AGE = 16;

/* v223 S7 - a milestone's description is written for the earned list ("Got your first car."), so under its own label on a
   milestone not yet reached it only said the label twice. It stays when it adds something ("Saved 1,000,000 EGP.") and goes
   when every word of the label already appears in it (compared on the first five letters, so "Promotion" meets "Promoted"). */
export function milestoneDescRestatesLabel(label, desc) {
  const stems = w => String(w || '').toLowerCase().match(/[a-z]+/g) || [];
  const d = stems(desc).map(w => w.slice(0, 5));
  const l = stems(label);
  if (!l.length || !d.length) return !d.length;
  return l.every(w => d.includes(w.slice(0, 5)));
}

function renderGoalsCardHtml(S) {
  if (S.gameOver || !Array.isArray(S.goals) || S.goals.length === 0 || (S.player?.age ?? 0) < ADULT_PANEL_MIN_AGE) return '';
  const doneCount = completedGoalCount(S);
  const score = computeLiveLegacyScore(S);
  const reasons = legacyScoreReasons(S);
  /* v2.10 — the ambition is tracked during life, not only picked at birth.
     Its ending (achieved or failed, with the reason) is journalled once. */
  const amb = ambitionStatus(S);
  noteAmbitionOutcome(S, amb);
  /* Batch25: goals are a tap card — done count and score on the head,
     every goal card and the score reasons inside. */
  return `
    <details class="card tap-section" data-panel="life-goals">
      <summary><span>${icon('life', 17)} Life Goals (${doneCount}/${S.goals.length} done)</span><span class="hud-pill mono">Legacy Score: ${score}/100</span></summary>
      <div class="muted ui-note-sm ui-mb-2">Your goals, and your Legacy Score as it stands today.</div>
      ${S.goals.some(g => g.label === amb.label) ? '' : `<div style="margin-bottom:10px;padding:10px 12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;color:#141413">
        <div class="ui-note"><strong>Your ambition: ${esc(amb.label)}</strong>, ${amb.state === 'achieved' ? 'Achieved' : amb.state === 'failed' ? 'Ended' : 'In progress'} (${amb.pct}%)</div>
        <div class="ui-note-sm ui-ink-2">${esc(amb.reason)}</div>
        ${amb.failNote ? `<div class="ui-note-xs ui-ink-2">${esc(amb.failNote)}</div>` : ''}
      </div>`}
      ${S.goals.map(g => {
        const d = goalProgressDetail(S, g);
        const stages = goalStageProgress(S, g);
        /* v399 GOAL CARDS. DESIGN CALL (mine): each goal is a cream paper card: title and a Done or percent chip, the engine's own progress line, the
           bar, then one row per step with an icon (green check done, amber arrow current, grey dash locked or still ahead). Every word is the
           engine's, including "locked until the step before is done". */
        const ink = 'color:#141413', sub = 'color:#524C43', chipC = goalIsComplete(S, g) ? '#2F6B4F' : '#524C43';
        return `
          <div class="goal-card" style="margin:10px 0;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%">
            <div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between">
              <div style="${ink};font-weight:800;font-size:0.95rem;line-height:1.25">${esc(g.label)}</div>
              <span class="figs" style="flex:none;padding:3px 9px;border-radius:999px;font-size:0.72rem;font-weight:800;border:1.4px solid ${chipC};color:${chipC}">${goalIsComplete(S, g) ? 'DONE' : `${d.pct}%`}</span>
            </div>
            ${goalIsComplete(S, g) && d.text === 'Done' ? '' : `<div style="${sub};font-size:0.8rem;padding-top:4px">${esc(d.text)}</div>`}
            <div style="height:6px;background:rgba(20,20,19,0.14);border-radius:3px;margin:8px 0;overflow:hidden"><div style="height:100%;width:${d.pct}%;background:${g.done ? '#2F6B4F' : '#141413'};border-radius:3px"></div></div>
            ${stages.map(st => `<div style="display:flex;gap:9px;align-items:flex-start;padding:6px 0;border-top:1px solid rgba(20,20,19,0.12);font-size:0.8rem;${st.state === 'locked' ? sub : ink}">${jobReqIcon(st.state === 'done' ? 'met' : st.state === 'current' ? 'missing' : 'later')}<div>${esc(st.label)}${st.state === 'locked' ? ', locked until the step before is done' : ''}</div></div>`).join('')}
          </div>
        `;
      }).join('')}
      <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--line-soft)">
        <div class="ui-note ui-mb-1"><strong>Why your Legacy Score is ${score}/100:</strong></div>
        ${reasons.map(r => `
          <div style="font-size:0.82rem;padding:1px 0">${r.points > 0 ? `+${r.points}` : '0'}, ${esc(r.text)}${r.open && !(r.points > 0) ? ' (still open)' : ''}</div>
        `).join('')}
      </div>
    </details>
  `;
}

/* v2.12 Worker 3 — a disabled scene choice states why. Choice objects
   carry no lock text, so: use ch.lockReason when present; else, when the
   label names a price the player cannot afford, name the shortfall; else
   a plain generic lock line (never a silent disabled button). */
export function sceneChoiceLockReason(S, ch, lbl) {
  const explicit = typeof ch.lockReason === 'function' ? ch.lockReason(S) : ch.lockReason;
  if (explicit) return lockReason(String(explicit), '');
  /* Batch 11: a locked choice says why, from the record. Most locked
     choices are priced in their own label ("Buy a new kettle (27 USD)"),
     so the shortfall is read from that price and the cash on hand —
     never the old vague "needs something you do not have yet". */
  const cash = Number(S.money?.cash) || 0;
  const priced = [...String(lbl || '').matchAll(/([\d][\d,]*(?:\.\d+)?)\s*(?:EGP|USD|GBP|EUR|SAR|AED|KWD|QAR|CAD|AUD|CHF|SEK|TRY|BRL)\b/g)]
    .map(m => Number(m[1].replace(/,/g, ''))).filter(n => n > cash);
  if (priced.length) {
    const need = Math.max(...priced);
    return lockReason('Not enough cash', `This needs ${formatMoney(need, S.country)}. You have ${formatMoney(cash, S.country)} in cash`);
  }
  if (/landlord/i.test(lbl || '') && S.housing?.mode !== 'rent')
    return lockReason('You do not rent this home', 'There is no landlord to ask');
  return lockReason('This does not fit your life right now', 'Another choice on this card is open');
}

function renderActiveSceneHtml(S) {
  const sc = S.activeScene;
  const speaker = sc.speakerId ? S.people[sc.speakerId] : null;
  /* v2.10 — the scene kicker names the chapter the player is in. */
  const chapter = getCurrentChapter(S);
  /* The body's newlines are line breaks. Only the two comparison cards (the shop compare and the
     trip compare) put a newline in a scene text, and both are bullet lists: collapsing them printed
     the comparison as one run-together paragraph. Every other scene text is a single line. */
  const sceneText = countryLevelNarrative(sc.text, S);

  /* W122 — the decision scene as an illuminated storybook spread.
     GAME DESIGN CALLS (mine, unsourced):
     - A full-bleed painted banner (the same recorded country/city art the
       year review uses) replaces the small editorial sketch in the header;
       one strong image per spread, not two competing ones.
     - The speaker's portrait sits in an ink medallion overlapping the
       banner's lower edge, the way an illuminated initial frames a figure.
       No speaker, no medallion — never an empty frame.
     - The scene text opens with a drop cap in the chapter accent colour;
       the text itself is verbatim from the recorded scene, as always.
     - Choices keep the W119 numbering but in roman numerals set in
       Fraunces, like lettered chapter options.
     All copy (kicker, title, speaker line, body, choices) is unchanged. */
  const banner = pickDynamicBanner(S, 'life');

  return `
    <section class="scene-card spread" aria-live="polite" tabindex="-1">
      <div class="sp-banner"><img decoding="async" src="assets/banners/${banner}"${bannerSrcsetAttr(banner, '(max-width: 700px) 100vw, 850px')} alt="" loading="eager"></div>
      ${speaker ? `<div class="sp-medallion">${renderPortraitSvg(speaker, 76)}</div>` : ''}
      <div class="sp-inner">
      <div class="scene-kicker">${sc.major ? 'MAJOR LIFE EVENT' : sc.urgent ? 'URGENT CROSSROADS' : `CHAPTER: ${esc(chapter.name.toUpperCase())}: A DECISION`}</div>
      <h2 class="sp-title">${esc(sc.title)}</h2>
      ${speaker ? `<div class="muted sp-speaker">${esc(speaker.fullName)} · ${esc(relationLabelText(S, speaker))} (${esc(speaker.traitTags.join(', '))})</div>` : ''}
      ${Array.isArray(sc.people) && sc.people.length ? `<div class="muted scene-people" style="font-size:0.85rem;margin:2px 0 6px">${sc.people.map(x => `${esc(x.label.charAt(0).toUpperCase() + x.label.slice(1))}, ${esc(x.name)}`).join(" · ")}</div>` : ""}
      <p class="scene-body${sceneBodyDropCapClass(sceneText)}">${esc(sceneText).replace(/\n/g, '<br>')}</p>
      ${sc.amountInput ? `<label class="muted" style="display:block;margin:8px 0">${esc(sc.amountInput.label || 'Amount')} <input type="number" id="${esc(sc.amountInput.id || 'scene-amount-input')}" min="1" step="1" inputmode="numeric" style="width:150px"></label>` : ''}
      ${sc.details?.text?`<details class="scene-details"><summary>${esc(sc.details.label||'Details')}</summary><p class="muted">${esc(sc.details.text)}</p></details>`:''}
      <div class="scene-choices">
        ${(() => {
          const choiceHtml = (ch, idx) => {
          const limitLock = discretionaryLock(S, sc, ch);
          const avail = !limitLock && (typeof ch.available !== 'function' || ch.available(S));
          const lbl = typeof ch.label === 'function' ? ch.label(S) : ch.label;
          return `
            <button type="button" class="choice-btn" data-action="choose-scene" data-idx="${idx}" ${avail ? '' : 'disabled'}>
              ${esc(lbl)}
            </button>
            ${avail ? '' : (limitLock ? lockReason('Credit limit reached', limitLock) : sceneChoiceLockReason(S, ch, lbl))}
          `;
          };
          if (sc.choices.length <= 6) return sc.choices.map(choiceHtml).join('');
          /* Exit/navigation choices (ch.exit) always stay visible so the way out is never hidden inside the fold. */
          const idxAll = sc.choices.map((ch, i) => i), idxExit = idxAll.filter(i => sc.choices[i].exit), idxRest = idxAll.filter(i => !sc.choices[i].exit);
          const shown = idxRest.slice(0, 5), folded = idxRest.slice(5);
          return shown.map(i => choiceHtml(sc.choices[i], i)).join('') +
            (folded.length ? `<details class="scene-more-choices"><summary>All other options (${folded.length})</summary>${folded.map(i => choiceHtml(sc.choices[i], i)).join('')}</details>` : '') +
            idxExit.map(i => choiceHtml(sc.choices[i], i)).join('');
        })()}
      </div>
      </div>
    </section>
  `;
}

/* The cause field is a noun phrase ("natural causes", "old age", "a heart attack"), so the sentence supplies its own
   preposition and never glues one on twice when the field already carries it ("peacefully of natural causes"). */
function causePhrase(cause) {
  const t = String(cause == null ? '' : cause).trim();
  if (!t) return 'peacefully';
  return /^(of|from|in|after|during|with|without)\b/i.test(t) ? t : `of ${t}`;
}

/* v721 WHO HAS A MINOR CHILD, IN THE COUNTRY'S OWN WORDS. Custody is not modelled here, so the
   will panel and the last page print the default the bundle already sources, labelled as a default.
   Nothing here invents a rule and nothing here claims it is enforced. */
function minorCustodyNoteHtml(S) {
  const kids = (S.relations?.childIds || []).map(id => S.people?.[id]).filter(c => c && c.alive && (Number(c.age) || 0) < 18);
  if (!kids.length) return '';
  const cd = custodyDefaultFor(S.country, S.year);
  if (!cd) return '';
  const names = kids.map(c => `${esc(c.fullName || c.firstName)}, ${Number(c.age) || 0}`).join('; ');
  return `<p class="muted ui-mt-2">Your children under 18: ${names}. By default in ${esc(countryNameInSentence(S.country))}: ${esc(cd.text)}.${cd.source ? ` Source: ${esc(cd.source)}.` : ''} That is the default, not a choice: nobody here picks who has the child, and no guardian is appointed.</p>`;
}

export function renderLegacyScreenHtml(S) {
  const sum = buildLegacySummary(S);

  /* W124 — THE LAST PAGE: the legacy screen as the closing page of the
     book. GAME DESIGN CALLS (mine, unsourced):
     - The kicker reads THE LAST PAGE, not "end of a chapter": a death
       closes the book, and the shelf metaphor ends here. Generation is
       kept. The banner sits under a quiet scrim.
     - "The closing lines" are recorded journal entries only: the life's
       first recorded line (the birth), up to four recorded milestones
       evenly spaced across the life (deterministic stride, no picking by
       sentiment), and the final recorded line. All verbatim through
       countryLevelNarrative, each dated.
     - The estate, passports and legacy score move into a colophon block;
       the simplified estate-tax game-rule note is kept verbatim as fine
       print — it is a rules disclosure and must survive every redesign.
     - The heir choices are introduced as "the shelf continues"; the
       buttons and actions (continue-as-child, open-new-life) are
       unchanged, including their labels. */
  const journal = (S.journal || []).filter(j => j && j.text);
  const closingLines = [];
  const seenLines = new Set();
  const pushLine = (e) => {
    if (!e || seenLines.has(e.text)) return;
    seenLines.add(e.text);
    closingLines.push(e);
  };
  const milestones = journal.filter(j => j.category === 'milestone').slice().reverse(); /* oldest first */
  pushLine(journal[journal.length - 1]); /* the first recorded line */
  if (milestones.length <= 4) milestones.forEach(pushLine);
  else for (let k = 0; k < 4; k++) pushLine(milestones[Math.round(k * (milestones.length - 1) / 3)]);
  pushLine(journal[0]); /* the final recorded line */
  closingLines.sort((a, b) => (a.year - b.year) || ((a.month || 0) - (b.month || 0)));

  const banner = pickDynamicBanner(S, 'life');
  return `
    <section class="scene-card spread last-page">
      <div class="sp-banner lp-banner"><img decoding="async" src="assets/banners/${banner}"${bannerSrcsetAttr(banner, '(max-width: 700px) 100vw, 850px')} alt="" loading="eager"></div>
      <div class="sp-inner">
      <div class="scene-kicker lp-kicker">THE LAST PAGE · GENERATION ${sum.generation}</div>
      <h2 class="sp-title">${esc(sum.fullName)}</h2>
      <div class="muted lp-lifespan mono">${esc(sum.lifespan)}</div>
      <p class="scene-body lp-passed">Passed away ${esc(causePhrase(sum.cause))} in ${esc(sum.finalCountry)}.</p>
      ${closingLines.length ? `
        <div class="lp-lines">
          <div class="lp-lines-label">The closing lines</div>
          ${closingLines.map(e => `
            <div class="lp-line">
              <span class="muted mono lp-line-date">${e.month ? `${esc(MONTH_NAMES[(e.month - 1) % 12].slice(0, 3))} ` : ''}${e.year}</span>
              <span>${esc(countryLevelNarrative(ownYearOff(e), S))}</span>
            </div>`).join('')}
        </div>
      ` : ''}
      ${(() => {
        /* v705 - THE ESTATE PAGE. The will panel promises Sharia Al-Fara'id
           shares and a charity bequest of up to a third; this prints what the
           will system actually divides, one line per heir, with the charity
           shown as taken and a column that adds to the estate. */
        const st = sum.estate;
        const money = (v) => formatMoney(v, S.country);
        if (!st) return '';
        if (!st.ok) {
          return `<div class="lp-estate">
            <div class="lp-lines-label">The estate — what you leave behind</div>
            <div class="lp-line"><span>Estate</span><span class="figs">${esc(money(st.estate?.total || 0))}</span></div>
            <div class="lp-line"><span>${esc(st.reason || 'The heirs are not recorded in this save.')}</span><span class="figs">no shares</span></div>
          </div>`;
        }
        const parts = st.estate.parts.map(x => `<div class="lp-line"><span>${esc(x.label)}</span><span class="figs">${esc(money(x.amount))}</span></div>`).join('');
        const charity = st.charity > 0
          ? `<div class="lp-line"><span>Charitable bequest (${esc(String(st.charityPct))}% of ${st.mahr && st.mahr.owed > 0 ? 'what is left after the mahr' : 'the estate'}, taken first)</span><span class="figs">−${esc(money(st.charity))}</span></div>`
          : '';
        /* v721 a share that goes to a child under 18 says so on the line: the money is theirs, and
           the game puts it in their own savings because it has no trustee. */
        const heirAge = (id) => { const p = S.people?.[id]; return p ? Number(p.age) || 0 : 99; };
        const heirs = st.lines.map(l => `<div class="lp-line"><span>${esc(l.name)}, ${esc(l.relation)} (${(l.fraction * 100).toFixed(2)}%)${heirAge(l.id) < 18 ? ', under 18' : ''}${l.legacy ? ' including the fixed sum' : ''}${l.lifeInterest ? ', plus the income of the half held for the children for life' : ''}</span><span class="figs">${esc(money(l.amount))}</span></div>`).join('');
        /* The wife's deferred mahr is a debt on the estate and leaves it before
           the shares, so it prints above them; her total is the debt plus her
           share, on one line, so nobody has to add two numbers to check it. */
        const mahrWives = st.mahr && st.mahr.owed > 0 ? (st.mahr.wives || []).map(w => st.lines.find(l => l.id === w.wifeId)).filter(Boolean) : [];
        const mahrWife = mahrWives[0] || null;
        const mahrRow = st.mahr && st.mahr.owed > 0
          ? `<div class="lp-line"><span>Deferred mahr to ${esc(mahrWives.length > 1 ? 'his wives' : mahrWife ? mahrWife.name : 'his wife')}, paid before the shares</span><span class="figs">−${esc(money(st.mahr.owed))}</span></div>`
          : '';
        const widowRow = st.mahr && st.mahr.owed > 0
          ? `<div class="lp-line"><span><strong>${esc(mahrWives.length > 1 ? "His wives' total (mahr and their shares)" : (mahrWife ? mahrWife.name : 'His wife') + "'s total (mahr and her share)")}</strong></span><span class="figs"><strong>${esc(money(st.widowTotal))}</strong></span></div>`
          : '';
        /* A death before 1 October 2014 in England and Wales leaves the
           survivor half the residue as income for life; the capital is not paid
           at this death, so it prints as a line of its own instead of landing
           in the rounding line as if it were paid to someone. */
        const life = st.lifeInterest && st.lifeInterest.amount > 0 ? st.lifeInterest : null;
        const lifeNames = life ? life.forIds.map(id => (st.lines.find(l => l.id === id) || {}).name).filter(Boolean) : [];
        const lifeOwner = life ? ((st.lines.find(l => l.id === life.ownerId) || {}).name || 'the survivor') : '';
        const lifeRow = life
          ? `<div class="lp-line"><span>Held for ${esc(lifeNames.join(' and '))} (${(st.distributable ? life.amount / st.distributable * 100 : 0).toFixed(2)}%), the income of it to ${esc(lifeOwner)} for life; the capital is not paid now</span><span class="figs">${esc(money(life.amount))}</span></div>`
          : '';
        /* The mahr and the held capital both leave the estate without going to
           an heir line, so the column check counts them too. */
        const check = st.lines.reduce((n, l) => n + l.amount, 0) + st.charity
          + (st.mahr && st.mahr.owed > 0 ? st.mahr.owed : 0) + (life ? life.amount : 0);
        return `<div class="lp-estate">
          <div class="lp-lines-label">The estate — what you leave behind</div>
          ${parts}
          <div class="lp-line"><span><strong>Estate</strong></span><span class="figs"><strong>${esc(money(st.estate.total))}</strong></span></div>
          ${/* v642 - THE LINES PRINT IN THE ORDER THE ARITHMETIC USES. The mahr is a debt that leaves the estate before
               anything else, and the charity is a share of what is left after it; the charity line printed first, under a
               caption that said the mahr came first. */''}
          ${mahrRow}
          ${charity}
          ${heirs}
          ${lifeRow}
          ${widowRow}
          ${/* Batch35 audit: with nothing taken out first, this total
               repeated the Estate line above it to the pound. It prints
               only when it is a different sum from the estate. */''}
          ${st.distributable === st.estate.total ? '' : `<div class="lp-line"><span><strong>${st.charity > 0 ? 'Divided among the heirs' : 'Total to the heirs'}</strong></span><span class="figs"><strong>${esc(money(st.distributable))}</strong></span></div>`}
          ${check === st.estate.total ? '' : `<div class="lp-line"><span class="muted">Rounding</span><span class="figs">${esc(money(st.estate.total - check))}</span></div>`}
        </div>`;
      })()}
      ${minorCustodyNoteHtml(S)}
      <div class="lp-colophon">
        <div class="lp-colophon-row">Final Estate: <strong class="figs">${esc(sum.netWorthFormatted)}</strong> · Passports: ${esc(sum.citizenships.join(', '))} · Legacy Score: <strong class="figs">${sum.score}/100</strong></div>
        ${(() => {
          /* The page states the rule it divided by and prints the numbers. It does not tell the player which allowances it
             left out, which laws it did not model, or that the figures are an approximation: the shares on the page are the
             answer, and a note about what is missing is a note to the developer. */
          const st = sum.estate;
          if (!st || !st.ok) return '';
          if (st.law === 'will') {
            const named = st.lines.find(l => l.byWill && l.fraction === 1);
            if (named) return `<p class="lp-fineprint">The estate is divided by your will: ${esc(named.name)} takes it.</p>`;
            const rels = new Set(st.lines.map(l => l.relation));
            let text = 'You named no heir, so the estate is divided among your family';
            if (rels.has('wife') || rels.has('husband')) text += ': half to your spouse, and the other half shared equally among your children';
            else if (rels.has('son') || rels.has('daughter')) text += ': your children share it equally';
            else text += ': your parents share it equally';
            return `<p class="lp-fineprint">${esc(text)}.</p>`;
          }
          if (st.law === 'england_wales') {
            /* v636 - THE NOTE NAMES THE HEIRS THE ESTATE ACTUALLY HAS. It used to say "the children share the estate
               equally" whenever no spouse legacy was recorded, which printed that line on a childless life whose heirs
               were his two parents at 50% each. The relations come from the division itself, not from a guess. */
            const fixed = st.lines.find(l => l.legacy);
            const rels = new Set(st.lines.map(l => String(l.relation || '')));
            const heirs = rels.has('son') || rels.has('daughter') ? 'your children share the rest equally'
              : rels.has('father') || rels.has('mother') || rels.has('parent') ? 'your parents share the estate equally'
              : rels.has('wife') || rels.has('husband') ? 'your spouse takes it'
              : rels.has('brother') || rels.has('sister') ? 'your brothers and sisters share it equally'
              : 'your family share it equally';
            return `<p class="lp-fineprint">${fixed
              ? `The shares are England and Wales: ${esc(formatMoney(fixed.legacy, S.country))} and half of the rest to your ${esc(fixed.relation)}, the other half shared equally by the children.`
              : `The shares are England and Wales, the law of the country of the death: ${heirs}.`}</p>`;
          }
          if (st.law !== 'faraid') return '';
          return `<p class="lp-fineprint">${esc(faraidSentence(st))}</p>`;
        })()}
      </div>
      ${sum.estate && sum.estate.ok === false ? `
        <p class="muted lp-no-heir">${esc(sum.estate.reason || 'This estate cannot be divided, so the life cannot continue.')}</p>
      ` : sum.livingChildren.length > 0 ? `
        <div class="lp-continues">
          <div class="lp-continues-label">The shelf continues, choose who carries the story:</div>
          <div class="scene-choices">
            ${sum.livingChildren.map(ch => `
              <button type="button" class="choice-btn" data-action="continue-as-child" data-id="${ch.id}">
                Continue as ${esc(ch.fullName)} (Age ${ch.age}, ${esc(workTitleWord(ch.career.title))} in ${esc(countryInSentence(ch.residenceCountry))}) →
              </button>
            `).join('')}
          </div>
        </div>
      ` : `<p class="muted lp-no-heir">No surviving children to carry on after you.</p>`}
      <button type="button" class="btn btn-primary lp-new-life" data-action="open-new-life">Start a Brand-New Life</button>
      </div>
    </section>
  `;
}

/* ============================================================================
   TAB 2: PEOPLE (Sub-tabs: Circle & Soul | Relationships & Marriage | Children & Nurseries)
   ========================================================================== */
/* v2.46 W120 — THE PORTRAIT WALL (design calls, all mine, disclosed,
   unsourced): the people in the player's life as a gallery of framed
   portraits instead of rows of text.
   - One frame per LIVING person, ordered by recorded closeness (the people
     the life is closest to lead the wall). The departed keep the separate,
     quieter In Memoriam list — no greyed frames.
   - Every word on a frame comes from recorded state: the generated portrait,
     name, relation label, a bond band computed from the recorded rel
     channels (affection, trust, respect, chemistry — plain average, no
     hidden weighting) and the recorded last-contact year. Flat bands, no
     praise or blame: very close >= 75, close >= 55, cordial >= 35, else
     distant. "In touch this year" vs "not seen since YYYY" reads
     rel.lastContactYear exactly.
   - Frames are decorative: the existing cards below still carry every
     action. No new systems, no invented text. */
export function portraitWallCloseness(p) {
  const r = p.rel || {};
  const vals = ['affection', 'trust', 'respect', 'chemistry'].map(k => Number(r[k]) || 0);
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}
export function portraitWallBondLabel(c) {
  return c >= 75 ? 'very close' : c >= 55 ? 'close' : c >= 35 ? 'cordial' : 'distant';
}
/* A person who shares the player's home is not "not seen since" anyone: the
   record's lastContactYear only counts trips and calls, so a parent at the
   same table read as a stranger. Parents with no home of their own live in the
   family home (see familyFortune.parentAssetsLine), so the frame says so. */
export function portraitWallTouchLabel(S, p) {
  const lastYear = Number(p?.rel?.lastContactYear) || 0;
  const birthY = Number(S.player?.birthYear) || 0;
  const atParentsHome = S?.housing?.mode === 'parents';
  const sharesHome = (p?.role === 'mother' || p?.role === 'father') && (atParentsHome || !p?.assets?.home);
  if (sharesHome) return 'Lives with you';
  return lastYear >= S.year ? 'In touch this year' : (lastYear > birthY ? `Not seen since ${lastYear}` : '');
}

export function renderPortraitWallHtml(S, livingPeople) {
  if (!livingPeople || !livingPeople.length) return '';
  const frames = livingPeople
    .map(p => ({ p, c: portraitWallCloseness(p) }))
    .sort((a, b) => b.c - a.c)
    .map(({ p, c }) => {
      /* v341 (parent-approved change): a last-contact year that only records
         the player's BIRTH year (the initialization for people present at
         birth) is not a real recorded contact — the "not seen since" part is
         omitted rather than accusing a bond the record knows nothing about. */
      const touch = portraitWallTouchLabel(S, p);
      return `
        <figure class="pw-frame">
          <span class="pw-mat">${renderPortraitSvg(p, 72)}</span>
          <figcaption>
            <span class="pw-name">${esc(p.fullName)}</span>
            <span class="pw-rel">${esc(relationLabelText(S, p))}</span>
            <span class="pw-bond">Bond: ${esc(portraitWallBondLabel(c))}${touch ? ` · ${esc(touch)}` : ''}</span>
          </figcaption>
        </figure>`;
    }).join('');
  /* v223 - THE WALL CARRIES NO HEADING OF ITS OWN. The People tab list below it already reads
     "People in Your Life (N)" with the count; a second heading on the wall printed the same fact twice.
     The wall is the frames, nothing more. */
  /* Batch28: the wall repeats every name and role the cards above already
     print, so the frames fold into one tap card. No count on the head:
     the list heading owns the count (v223). Bond and last-seen stay inside. */
  return `
    <div class="card pw-wall">
      <details class="tap-section" data-panel="portrait-wall"><summary><span>Portraits</span><span class="hud-pill">Tap to open</span></summary>
      <div class="pw-grid">${frames}</div>
      </details>
    </div>`;
}

/* v2.46 W125 — THE MEMORIAL GARDEN (design calls, all mine, disclosed,
   unsourced): the departed get pages of their own instead of flat text
   lines. v341's Portrait Wall is the living; this garden is the dead.
   - One small framed stone per departed person, in the record's own order
     (the relations order the tab already used — no re-ranking).
   - Every word is recorded state: generated portrait (sepia-toned, a CSS
     filter only), name, relation label, and the recorded birth-death
     years. If deathYear is not recorded it is left blank, never guessed.
   - The one line under each stone is VERBATIM from the journal: the
     earliest recorded entry that names them and records the death
     ("passed away" / "died"), through countryLevelNarrative like every
     other reading surface. With no such line, the earliest recorded entry
     that names them at all; with none, NO line — the garden never writes
     a word the record does not hold.
   - Stones are decorative: no actions, no clicks, no new systems. */
export function memorialGardenLine(S, p) {
  const name = p && p.fullName;
  if (!name || !Array.isArray(S.journal)) return '';
  const oldestFirst = S.journal.slice().reverse();
  const named = oldestFirst.filter(e => e && typeof e.text === 'string' && e.text.includes(name));
  const death = named.find(e => /passed away|\bdied\b|death of/i.test(e.text));
  const entry = death || named[0];
  return entry ? countryLevelNarrative(entry.text, S) : '';
}
export function renderMemorialGardenHtml(S, departedPeople) {
  if (!departedPeople || !departedPeople.length) return '';
  const stones = departedPeople.map(p => {
    const years = p.deathYear ? `${p.birthYear}\u2013${p.deathYear}` : `${p.birthYear}\u2013`;
    const line = memorialGardenLine(S, p);
    return `
      <figure class="mg-stone">
        <span class="pw-mat mg-mat">${renderPortraitSvg(p, 64)}</span>
        <figcaption>
          <span class="pw-name">${esc(p.fullName)}</span>
          <span class="pw-rel">${esc(relationLabelText(S, p))}</span>
          <span class="mg-years">${esc(years)}</span>
          ${line ? `<span class="mg-line">${esc(line)}</span>` : ''}
          ${S.extendedKin?.shopUncle?.personId === p.id && S.extendedKin.shopUncle.outcome ? `<span class="mg-line">Your shop stake: ${esc(S.extendedKin.shopUncle.outcome)}${Number(S.extendedKin.shopUncle.returned) > 0 ? `, ${esc(formatMoney(S.extendedKin.shopUncle.returned, S.extendedKin.shopUncle.country || S.country))} back` : ''} (${S.extendedKin.shopUncle.settledYear}).</span>` : ''}
        </figcaption>
      </figure>`;
  }).join('');
  /* Batch29: tap card, remembered count on the head, stones inside. */
  return `
    <details class="card tap-section mg-garden" data-panel="people-died">
      <summary><span>${icon('people', 18)} People who have died</span><span class="hud-pill">${departedPeople.length} remembered · tap to open</span></summary>
      <div class="mg-grid">${stones}</div>
    </details>`;
}

/* The people who rent one of the player's homes. They are real person records; People lists them here, with the pay the Career board gives their job. */
function renderTenantsCardHtml(S) {
  const rows = []; let owedTotal = 0, forcingOut = 0;
  for (const prop of (S.housing && S.housing.properties) || []) {
    const t = prop && prop.landlord && prop.landlord.tenant;
    const person = t && S.people && S.people[t.personId];
    if (!t || !person) continue;
    const cid = prop.country || person.residenceCountry || S.country;
    const pay = Number(person.career && person.career.monthlyIncomeNative) || 0;
    /* P4 item 3 - THE LATE COUNT IS CARRIED BESIDE THE BALANCE. It printed only when nothing was owed ("3 late payments, paid up"), so
       a tenant 536,702 behind read as "owes 536,702" with no count of the months behind it, and the diary is deliberately quiet about a
       run of misses at the cap. The count is the counter that silence belongs to. */
    const lateBit = t.lateMonths > 0 ? `${t.lateMonths} late payment${t.lateMonths === 1 ? '' : 's'}` : '';
    /* v676bk - THE ROW SAID OUT OF WORK TWICE. The job line already reads "out of work, was a Driver at NHS Guy's & St Thomas'",
       and the standing then said "out of work, 6 late payments" in the same sentence: "out of work, was a Driver ... 56 months,
       out of work, 6 late payments". The job line carries the job; the standing carries the money, for a tenant with a job and
       for one without. */
    /* v676cu - A SCREEN THAT STOPS SAYING WHAT A TENANT OWES THE MOMENT YOU START CHASING IT IS BACKWARDS. While an eviction ran
       the standing read "eviction running" and the row lost the balance with it: Karim's 446,698 was gone from People for the two
       months of his case while Finance and Real Estate both still showed it. The case is a state of the tenancy, not a replacement
       for the money, so the row says both. */
    const arrearsWords = tenantArrearsLocal(S, prop, t) > 0 ? (() => {
      const gross = tenantArrearsLocal(S, prop, t);
      const held = Math.round(Number(prop.landlord && prop.landlord.deposit && prop.landlord.deposit.held ? prop.landlord.deposit.amountLocal : 0) || 0);
      /* v676cs - THE DEPOSIT IS HELD AGAINST THE DEBT, NOT INSIDE IT. The row said "owes 446,698 EGP, including the 140,086
         deposit you hold against it", which says the deposit is part of the rent owed. It is not: the arrears balance is rent
         and only rent - his villa's journal adds one month's rent at a time, 57,370 then 113,271 then 169,006 up to 446,698
         over eight months - and the deposit is a separate pot the engine pays the arrears out of when the tenancy ends
         (propertyLandlord.js, endTenancy: arrears first, then damage, then the rest returns). So the row says what the
         deposit is: held against the debt, and what it would leave if they went. */
      const share = held <= 0 ? ''
        : held >= gross ? `, and the ${formatMoney(held, S.country)} deposit you hold covers it`
          : `, with the ${formatMoney(held, S.country)} deposit you hold against it, which would leave ${formatMoney(gross - held, S.country)} if they went`;
      return `owes ${formatMoney(gross, S.country)}${share}${lateBit ? `, ${lateBit}` : ''}`;
    })()
      : lateBit ? `${lateBit}, paid up` : 'pays on time';
    owedTotal += Math.max(0, tenantArrearsLocal(S, prop, t)); if (t.eviction) forcingOut += 1;
    const standing = t.eviction ? `forcing out running, ${arrearsWords}` : arrearsWords;
    /* v676ay - A TENANT OUT OF WORK IS NOT NAMED WITH AN EMPLOYER. The row read "Nurse at Dar Al Fouad Hospital, out of work",
       which says two things at once and reads as though the job were still there. The job is named as what it was. */
    const jobBit = t.jobLost
      ? `out of work${t.jobTitle ? `, was ${/^[aeiou]/i.test(t.jobTitle) ? 'an' : 'a'} ${t.jobTitle}` : ''}${t.employer ? ` at ${t.employer}` : ''}`
      : `${t.jobTitle} at ${t.employer}`;
    rows.push(`<div class="item-row"><div class="item-row-main"><strong>${esc(person.fullName)}</strong> <span class="muted">· ${esc(person.age)} · ${esc(getCountry(cid).name)}</span><span class="ui-block">${esc(jobBit)}${pay > 0 ? `, ${esc(formatMoney(pay, cid, true))}/mo` : ''}. Rents ${esc(prop.name)}, ${t.monthsHere} month${t.monthsHere === 1 ? '' : 's'}, ${esc(standing)}.</span></div></div>`);
  }
  if (!rows.length) return '';
  /* People page opens short: tenant rows fold, rent owed and forcing-out
     stay on the closed head, and forcing-out opens it. */
  return `<details class="card tap-section" id="people-tenants" data-panel="people-tenants"${forcingOut ? ' open' : ''}><summary><span>Your tenants ${rows.length}</span><span class="hud-pill">${owedTotal > 0 ? `owes ${esc(formatMoney(owedTotal, S.country))} in rent${forcingOut ? ` · ${forcingOut} being forced out` : ''} · ` : ''}tap to open</span></summary>${rows.join('')}<div class="muted ui-note-sm ui-mt-2">Rent, deposits and rent owed are handled on the Real Estate tab.</div></details>`;
}

/* v676co - A FORMER TENANT IS NOT DELETED FOR ACCOUNTING REASONS. When the court evicted Sophie, the tenancy was dropped and she
   vanished from People in the same month her debt became a receivable, while Karim's row in the same list still carried his arrears.
   The person left the screen because the accounting moved. Former tenants now have their own block under the current ones, carrying
   the tenancy_arrears record, what they actually hold, and the same two controls the Finance card gives: Request repayment and Write
   it off. The current-tenant count counts current tenants only, so "Your tenants 3" stays true while she stays visible, and both
   screens print one figure for her debt. */
function renderFormerTenantsHtml(S) {
  const out = []; let owedTotal = 0;
  for (const r of (S.money && S.money.personalReceivables) || []) {
    if (!r || r.kind !== 'tenancy_arrears' || r.status !== 'open' || !(Number(r.balance) > 0)) continue;
    const prop = ((S.housing && S.housing.properties) || []).find(p => p && p.id === r.propId);
    const live = !!(prop && prop.landlord && prop.landlord.tenant && prop.landlord.tenant.personId === r.personId);
    if (live) continue; /* a standing tenancy's debt belongs to the tenants row */
    const person = S.people && S.people[r.personId];
    const name = person ? person.fullName : 'A former tenant';
    const cid = r.country || S.country;
    const counted = receivableCountedLocal(S, r);
    const face = Math.round(Number(r.balance) || 0);
    owedTotal += Math.round(convertCurrency(face, cid, S.country, S.year));
    /* v676dg - the same words as the Finance row: the deposit paid the rent owed first, and the row says so. */
    const keptLocal = Math.max(0, Math.round(Number(prop && prop.landlord && prop.landlord.deposit && prop.landlord.deposit.arrearsKeptLocal) || 0));
    const depMonths = Math.max(1, Math.round(Number(prop && prop.landlord && prop.landlord.deposit && prop.landlord.deposit.months) || 1));
    /* v676dp - the same words as the Finance row: the signing rent when the save holds it, said to be unrecorded when it does not. */
    const depSignedRent = Math.max(0, Math.round(Number(prop && prop.landlord && prop.landlord.deposit && prop.landlord.deposit.rentAtSigningLocal) || 0));
    const depWords = depSignedRent > 0
      ? (depMonths === 1 ? `a month's rent at the ${formatMoney(depSignedRent, cid)} it was signed at` : `${depMonths} months' rent at the ${formatMoney(depSignedRent, cid)} it was signed at`)
      : (depMonths === 1 ? 'one month, taken against a rent that was never recorded' : `${depMonths} months, taken against a rent that was never recorded`);
    const keptClause = keptLocal > 0 ? ` · the ${formatMoney(keptLocal, cid)} deposit you held (${depWords}) came off it, from ${formatMoney(face + keptLocal, cid)}` : '';
    const holds = counted < face ? ` · they hold ${formatMoney(counted, cid)}, which is all that can be collected` : '';
    out.push(`<div class="item-row"><div class="item-row-main"><strong>${esc(name)}</strong> <span class="muted">· former tenant${prop ? ` at ${esc(prop.name)}` : ''}</span><span class="ui-block">Owed ${esc(formatMoney(face, cid))} in rent${esc(keptClause)} · counted in your net worth at ${esc(formatMoney(counted, cid))}${esc(holds)}</span></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-sm" data-action="collect-personal-loan" data-id="${esc(r.id)}">Request repayment</button><button class="btn btn-sm" data-action="write-off-tenant-debt" data-id="${esc(r.id)}">Give up on it</button></div></div>`);
  }
  if (!out.length) return '';
  return `<details class="card tap-section" id="people-former-tenants" data-panel="people-former-tenants"><summary><span>Former tenants who still owe you ${out.length}</span><span class="hud-pill">owes ${esc(formatMoney(owedTotal, S.country))} · tap to open</span></summary>${out.join('')}<div class="muted ui-note-sm ui-mt-2">The debt stays on your books after the rental contract ends. The same figures are on the Finance tab.</div></details>`;
}

export function renderPeopleTabHtml(S, uiState = {}) {
  ensureExtendedState(S);
  /* The parents' savings and the family cash fund are one sum; spending from the fund in the middle of a month leaves the two
     apart until the next month's tick, so they are brought back together before anything prints. */
  try { if (S.familyFortune && hasFortune(S)) syncParentHoldings(S, S.familyFortune); } catch (_) {}
  const ageP = S.player?.age ?? 0;
  /* Marriage and nurseries are not offered to a young child; they appear from 16, or earlier if a child already exists. */
  const peopleSubs = [
    { id: 'circle', label: 'Family & friends' },
    ...(ageP >= 16 || S.relations.spouseIds.length ? [{ id: 'marriage', label: 'Relationships & Marriage' }] : []),
    ...(ageP >= 16 || S.relations.childIds.length ? [{ id: 'children', label: `Children (${S.relations.childIds.length})` }] : [])
  ];
  const sub = peopleSubs.some(s => s.id === uiState.peopleSub) ? uiState.peopleSub : 'circle';
  const nav = peopleSubs.length > 1 ? renderSubtabs('people', peopleSubs, sub) : '';

  if (sub === 'marriage') {
    return renderEditorialBannerHtml(pickDynamicBanner(S, 'people', 'marriage'), 'Relationships & Marriage') + nav + renderMarriageSubtabHtml(S);
  }
  if (sub === 'children') {
    return renderEditorialBannerHtml(pickDynamicBanner(S, 'people', 'children'), 'Children & family') + nav + renderChildrenSubtabHtml(S);
  }

  const orderedIds = [
    ...S.relations.spouseIds,
    ...(S.relations.partnerId ? [S.relations.partnerId] : []),
    ...S.relations.childIds,
    S.relations.fatherId,
    S.relations.motherId,
    ...S.relations.siblingIds,
    ...(S.relations.extendedKinIds || []),
    ...S.relations.friendIds,
    ...(S.relations.colleagueIds||[]),
    ...(S.relations.bossId ? [S.relations.bossId] : []),
    ...S.relations.inLawIds,
    /* Partners/spouses on a child's or sibling's own record and
       grandchildren are family on record, so they stand in this list even
       when an older save never put them in inLawIds. */
    ...[...S.relations.childIds, ...S.relations.siblingIds].flatMap(id => {
      const p = S.people[id];
      if (!p) return [];
      /* Only a live couple's partner stands here; an ex from an ended
         record is history, not family on the tab. */
      const activePartnerId = p.partnerRecord
        && ['introduced', 'engaged', 'married'].includes(p.partnerRecord.stage)
        ? p.partnerRecord.partnerId : null;
      return [...(p.spouseIds || []), ...(activePartnerId ? [activePartnerId] : [])];
    }),
    ...Object.values(S.people).filter(p => p && p.role === 'grandchild').map(p => p.id),
    /* A person waiting on an answer stands in this list even when no
       relation list names them; otherwise their ask cannot be reached. */
    ...Object.values(S.people).filter(p => p && p.alive && p.mind?.pending).map(p => p.id)
  ].filter(Boolean);

  const seen = new Set();
  const livingPeople = [];
  const departedPeople = [];
  for (const id of orderedIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const p = S.people[id];
    if (!p) continue;
    if (p.alive) livingPeople.push(p);
    else departedPeople.push(p);
  }

  /* v2.46 W126 (parent-directed): a late spouse leads the Memorial Garden.
     closeCouple moves a widowed spouse out of spouseIds into
     relations.widowedSpouseIds, which the ordered relations above never
     list, so the person the life was married to was invisible among the
     departed. Prepend them - first stone. Recorded state only; ex-spouses
     and managers stay out, as before. */
  const widowedDeparted = (S.relations.widowedSpouseIds || [])
    .map(id => S.people[id])
    .filter(p => p && !p.alive && !seen.has(p.id));
  for (const p of widowedDeparted) seen.add(p.id);
  const departedAll = [...widowedDeparted, ...departedPeople];
  /* The heading counts the person cards this tab draws, so the number a player reads is the
     number of people below it. It read "People in Your Life (N)" until bcf5a159 replaced the
     heading with "Catch up with them" and the count went with it; w452 pins the count to the
     cards actually drawn, so the cards are built once, here, and the heading reads their length. */
  const personCards = livingPeople.map(p => renderNpcCardHtml(S, p)).filter(Boolean);
  /* Batch29: the drawn closeness map printed straight above the cards
     and repeated every name the cards carry; it is a tap card now. */
  const constellationSvg = renderSocialConstellationSvg(S, { dark: getSavedTheme() === 'dark' });
  /* Batch32 audit: twelve-plus person heads printed straight, like the
     builder heads before batch31. Ten stay in sight and the rest fold
     under More people; a person waiting on an answer (their card starts
     open) always stays in sight, wherever they sit in the list. */
  const openCardIdx = personCards.map((c, i) => /data-panel="person-[^"]+" open>/.test(c) ? i : -1).filter(i => i >= 0);
  /* Ten heads stay in sight, full stop: an open card sitting past the
     tenth swaps into the ten (the last shut heads fold instead), so a
     waiting person is in sight and the cap still reads ten. */
  const peopleCut = 10;
  const foldPeople = personCards.length >= 12 && personCards.length - peopleCut >= 2;
  const visiblePeople = foldPeople ? personCards.slice(0, peopleCut) : personCards;
  const morePeople = foldPeople ? personCards.slice(peopleCut) : [];
  if (foldPeople) {
    for (const idx of openCardIdx.filter(i => i >= peopleCut)) {
      const swapAt = visiblePeople.map((c, i) => /data-panel="person-[^"]+" open>/.test(c) ? -1 : i)
        .filter(i => i >= 0).pop();
      if (swapAt === undefined) break;
      const folded = visiblePeople[swapAt];
      visiblePeople[swapAt] = personCards[idx];
      morePeople[morePeople.indexOf(personCards[idx])] = folded;
    }
  }
  const constellationHtml = constellationSvg ? `<details class="tap-section" data-panel="people-closeness"><summary><span>How close you are, drawn</span><span class="hud-pill">${personCards.length} ${personCards.length === 1 ? 'person' : 'people'} · tap to open${(() => { const top = livingPeople.reduce((a, p) => (p.rel?.affection || 0) > (a?.rel?.affection || 0) ? p : a, null); return top ? ` · closest: ${esc(top.firstName)} ${Math.round(top.rel.affection)}%` : ''; })()}</span></summary>${constellationSvg}</details>` : '';

  return `
    ${renderEditorialBannerHtml(pickDynamicBanner(S, 'people', 'circle'), `${getCountry(S.country).name} · People`)}
    ${nav}
    ${/* v452 PEOPLE ROWS CARDING (design call, mine, disclosed): the rows used to sit inside one big elevated
         card, so every person card was a card inside a card with a near-identical fill, and the list read as
         flat rows divided by hairlines rather than as separate people. The wrapper is now a plain section: the
         heading sits on the page and each person card stands on the canvas, the same way the listing and
         insurance cards do. No row's content, order, buttons or numbers changed, only what surrounds them. */ ''}
    <section class="people-life">
      <div class="section-head">
        <h3>${icon('people', 18)} Family and friends (${personCards.length})</h3>
      </div>
      ${/* v2.15 W3, the social-energy budget, stated on the screen. */ renderSocialEnergyHtml(S)}
      ${livingPeople.filter(p=>p.role!=='spouse'&&p.mind?.pending).map(p=>`<div class="card"><strong>${esc(p.firstName)}</strong>${renderPersonRequest(S,p)}</div>`).join('')}
      ${renderTenantsCardHtml(S)}
      ${renderFormerTenantsHtml(S)}
      ${constellationHtml}
      <div class="npc-grid">
        ${visiblePeople.join('')}
      </div>
      ${morePeople.length ? `<details class="tap-section" data-panel="people-more"><summary><span>More people (${morePeople.length})</span><span class="hud-pill">tap to open</span></summary><div class="npc-grid">${morePeople.join('')}</div></details>` : ''}
    </section>
    ${renderPortraitWallHtml(S, livingPeople)}
    ${renderMemorialGardenHtml(S, departedAll)}
  `;
}

/* v647 - askLabelSuffix deleted. It was never called: nothing on a person screen printed "(about X to Y)". The ask button's label lives with the button. */

/* Family ledger: the trust fund and the fortune behind the family, in the
   money of the year being played. It lives in the Finance tab (Money in
   and out, and Banks), not in People: People is relationships, money is
   money. Amount set aside, payouts and conditions are shown here. */
export function renderFamilyLedgerCardHtml(S) {
  /* Batch46 playtest: with both parents dead the card still said
     "Your parents can help... Mother or father: same answer" and a
     trust paying out at 18/21/25 with nothing set aside. The record
     says who is alive; the card reads it. */
  const parentRecords = Object.values(S.people || {})
    .filter(x => x && (x.role === 'father' || x.role === 'mother'));
  const parentsAlive = parentRecords.filter(x => x.alive !== false);
  const noParents = parentsAlive.length === 0;
  const oneParent = parentsAlive.length === 1 ? parentsAlive[0] : null;
  const askLine = noParents ? 'Neither parent is alive to ask.'
    : oneParent ? `Your ${oneParent.role} is the parent to ask.`
    : 'Mother or father: same answer, one pot of money.';
  const lv = familyLedgerView(S);
  if (!lv) {
    const tr = familyTrustRecord(S);
    const cls = WEALTH_CLASSES[tr.cls];
    const m = (n) => esc(formatMoney(Math.round(n), S.country));
    const payouts = (tr.payouts || []).map(x => `at ${x.age}: ${m(x.amountLocal)} (${x.year})`).join(' · ');
    /* Parents' money prints on two Finance pages; straight, it was
       most of both. It folds with the trust state on the head. */
    return `<details class="card tap-section" id="family-ledger" data-panel="fin-parents"><summary><span>Parents' money</span><span class="hud-pill">${esc(cls.label)} · ${tr.kind === 'none' ? 'no trust fund' : tr.fundedLocal > 0 ? `trust fund ${m(tr.fundedLocal)} set aside` : payouts ? 'trust fund paid out in full' : 'trust fund: nothing set aside yet'}</span></summary>
      <div class="muted" style="font-size:0.88rem">${noParents ? (parentRecords.length ? 'Both of your parents have died.' : 'Neither parent is alive to ask.') : esc(cls.note)}</div>
      <div class="muted" style="font-size:0.88rem;margin-top:4px">${tr.kind === 'none' ? 'There is no spare money to set aside for you.'
        : tr.fundedLocal > 0 ? `Your trust fund: ${m(tr.fundedLocal)} still set aside for you. ${esc(tr.conditions)}${payouts ? ` Paid so far: ${esc(payouts)}.` : ''}`
        : payouts ? `Your trust fund has paid out in full. Paid so far: ${esc(payouts)}. Conditions: ${esc(tr.conditions)}`
        : noParents ? 'Your trust fund: nothing was set aside.'
        : `Your trust fund: nothing set aside yet. ${esc(tr.conditions)}`}</div>
      <div class="muted" style="font-size:0.88rem;margin-top:4px">${askLine}</div></details>`;
  }
  const { f } = lv;
  const m = (n) => esc(formatMoney(Math.round(n), S.country));
  const row = (label, n) => `<tr><td>${label}</td><td class="figs">${m(n)}</td></tr>`;
  const rowAbout = (label, n) => `<tr><td>${label}</td><td class="figs">about ${esc(aboutMoney(n, S.country))}</td></tr>`;
  const age = S.player.age;
  /* THE STAKE ON THIS CARD IS THE NET-WORTH LINE, not a second valuation: the same 'familyStake' figure the header sums, so the card and the net-worth list cannot drift apart. */
  const stakeLine = netWorthLines(S).find(l => l.id === 'familyStake');
  const tr = f.trust, rel = tr.released;
  const schedule = [[18, 'at18', 0.25], [21, 'at21', 0.25], [25, 'at25', 0.5]].map(([a, k, sh]) => `${a}: ${rel[k] ? 'paid' : 'due'}`).join(' · ');
  const recent = (f.grants || []).slice(-5).reverse().map(g => `<div class="muted" style="font-size:0.82rem;display:flex;gap:6px;align-items:baseline"><span class="ui-nowrap">${g.year} · ${esc(g.kind)} · ${m(g.amountLocal)}</span>${g.note ? `<span class="ui-shrink">${esc(g.note)}</span>` : ''}</div>`).join('');
  return `<details class="card tap-section" id="family-ledger" data-panel="fin-parents"><summary><span>Parents' money</span><span class="hud-pill">${esc(WEALTH_CLASSES[wealthClassOf(S)]?.label || '')} · parents hold about ${esc(aboutMoney(parentsHoldLocal(S), S.country))}${age < 18 && lv.allowance > 0 ? ` · pocket money ${m(lv.allowance)} a month` : tr.fundedLocal > 0 ? ` · trust fund ${m(tr.fundedLocal)} set aside` : (tr.payouts || []).length ? ' · trust fund paid out in full' : ''}</span></summary>
    ${f.company?.sold ? `<div class="muted" style="font-size:0.88rem">The family company, ${esc(f.company.name)}, was sold${f.company.soldYear ? ' in ' + f.company.soldYear : ''}. No shares, dividends or company income remain.</div>` : f.company ? `<div class="muted" style="font-size:0.88rem">The family company: ${esc(f.company.name)}, ${esc(f.company.sector)}${f.company.sites.length > 1 ? `, ${f.company.sites.length} sites in ${[...new Set(f.company.sites.map(s => getCountry(s.country).name))].join(', ')}` : ''}.</div>` : ''}
    <table style="width:100%;margin:8px 0;font-size:0.9rem"><tbody>
      ${row('Your net worth (as in the header)', computeNetWorthLocal(S))}${row('Family net worth (the company, the cash fund and the rest of the estate)', (Number(f.netWorthLocal) || 0) + Math.max(0, parentsHoldLocal(S) - (Number(f.fundLocal) || 0)))}${row('Your parents hold (the family cash fund, split between them)', parentsHoldLocal(S))}${f.company?.sold ? '' : rowAbout('Money coming in each year', f.yearlyInflowLocal)}${row('Gifts to you this year (cash help, car)', Math.max(0, f.yearGifts - (f.yearEducation || 0)))}${(() => { const h = (f.grants || []).filter(g => g.kind === 'home' && g.year === S.year).reduce((a, g) => a + g.amountLocal, 0); return h > 0 ? row('Home put in your name (from the estate)', h) : ''; })()}${(() => { const t = (f.grants || []).filter(g => g.kind === 'trust' && g.year === S.year).reduce((a, g) => a + g.amountLocal, 0); return t > 0 ? row('Trust released to you this year', t) : ''; })()}${(f.yearEducation || 0) > 0 ? row('Fees the family paid this year', f.yearEducation) : ''}${f.shares && !f.company?.sold ? `<tr><td>Your stake in ${esc(f.company.name)}</td><td class="figs" colspan="1">${Math.round((Number(f.own?.player) || Number(f.shares.pct) || 0) * 100) / 100} percent${stakeLine ? ', worth about ' + esc(aboutMoney(stakeLine.value, S.country)) : ''}${(f.yearDividend || 0) > 0 ? ' · share of profit paid to owners this year ' + m(f.yearDividend) : ''}</td></tr>` : ''}${(f.yearUpkeep || 0) > 0 ? row('Car running costs the family paid', f.yearUpkeep) : ''}
    </tbody></table>
    ${f.yearState && f.yearState.year === S.year ? `<div class="muted" style="font-size:0.88rem;margin-bottom:6px">${f.yearState.kind === 'record' ? esc(f.company.name) + ' had a record year: ' + (f.yearState.outcome === 'allowance' && lv.allowance > 0 ? 'the allowance is higher.' : (f.yearState.outcome === 'allowance' || f.yearState.outcome === 'fund') ? 'the family fund is fuller.' : f.yearState.outcome === 'gift' ? 'a one-time gift was sent.' : 'profit went into family property.') : esc(f.company.name) + (f.tier === 'very_wealthy' ? ' had a tight year: your allowance and asks do not change, the fortune is far more than a fair ask.' : lv.allowance > 0 ? ' had a tight year: allowance cut, asks capped at half, planned gifts waiting.' : ' had a tight year: asks capped at half, planned gifts waiting.')}</div>` : ''}
    ${f.inherited ? `<div class="muted" style="font-size:0.88rem;margin-bottom:6px">Your parents' estate has been settled. Family allowance, asks, car and home gifts have ended: what you inherited replaces them. ${f.company && !f.company.sold ? esc(f.company.name) + ' still pays dividends from its own profit to the children who own shares.' : ''}</div>` : ''}
    ${familyNameCreditPoints(S) > 0 ? `<div class="muted" style="font-size:0.88rem;margin-bottom:6px">Your family name is known here: lenders read your credit score ${familyNameCreditPoints(S)} points higher and employers add ${familyNameInterviewPoints(S)} to your interview score. It does not help abroad.</div>` : ''}
    ${`<div class="muted" style="font-size:0.88rem">${tr.fundedLocal > 0
      ? `Your trust fund: ${m(tr.fundedLocal)} still set aside for you. Pays out ${esc(schedule)}.`
      : (tr.payouts || []).length ? 'Your trust fund has paid out in full.'
      : noParents ? 'Your trust fund: nothing was set aside.' : 'Your trust fund: nothing set aside yet.'} ${noParents && !(tr.fundedLocal > 0) && !(tr.payouts || []).length ? '' : esc(tr.conditions || 'No other condition: it is yours at those ages.')}${(tr.payouts || []).length ? ' Paid so far: ' + esc(tr.payouts.map(x => `at ${x.age}: ${formatMoney(x.amountLocal, S.country)} (${x.year})`).join(' · ')) + '.' : ''}${age < 18 && !noParents ? ' Pocket money: ' + m(lv.allowance) + ' a month.' : ''} ${noParents ? askLine : oneParent ? askLine : 'Asking your mother or your father gets the same answer.'}</div>`}
    ${recent ? `<div class="ui-mt-2"><strong class="ui-note">Recent gifts and help</strong>${recent}</div>` : ''}
  </details>`;
}

function renderMarriageSubtabHtml(S) {
  /* THE WEDDING NEEDS A HOME OF HIS OWN where the engine says so (marriageFamilyEngine celebrateWedding); the panel names it and the venue buttons are off until he has one. */
  const weddingNeedsHome = ['egy', 'sau', 'uae'].includes(S.country) && S.housing && S.housing.mode === 'parents';
  /* A requirement with no price on it is a wall. When the wedding waits on an
     independent home, the panel names the cheapest home on the market with its
     rent and the cash due at signing, and gives one tap to the Real Estate tab
     where the lease is signed. Same quote the Real Estate card and
     rentHousingUnit read, so the numbers cannot drift apart. */
  const cheapestHome = (() => {
    if (!weddingNeedsHome) return null;
    const rows = getHousingFor(S.country, S.year).map(h => ({ h, q: rentalMoveInQuote(S, h) }));
    if (!rows.length) return null;
    rows.sort((a, b) => a.q.monthlyRent - b.q.monthlyRent || String(a.h.name).localeCompare(String(b.h.name)));
    return rows[0];
  })();
  if (S.player.age < 18) {
    return `<div class="card"><p class="muted">Relationships open at age 18.</p></div>`;
  }
  const prof = getMarriageProfile(S.country, S.year);
  const partner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  const spouses = S.relations.spouseIds.map(id => S.people[id]).filter(p => p && p.alive);
  const activeContracts = S.marriage.contracts.filter(c => c.active);
  /* v2.12 — the second-wife path is decided by the engine from the
     country's own marriage profile (additionalSpousePath): married and
     the law allows this player another spouse, the buttons say so
     plainly; married and it does not, no second-wife path is offered. */
  const spousePath = additionalSpousePath(S, prof);
  const canPolygamy = spousePath.allowed;
  /* THE SWITCH REFUSES WHEN THE SPOUSE AT HOME DOES NOT WANT CHILDREN, and the
     refusal used to exist only in a toast: the tap looked like nothing
     happened, and the Children tab kept saying "switch it on". The reason now
     sits beside the switch, and the Children tab prints the same sentence. */
  const homeSpouse = spouses.find(sp => sp.relationshipProgress?.stage !== 'separated' && sp.residenceCountry === S.country && sp.gender !== S.player.gender && sp.age >= 18) || null;
  const homeMind = homeSpouse ? spouseMind(S, homeSpouse) : null;
  ensureTryingBySpouse(S);
  const babySwitchRefused = !S.marriage.tryingForBaby && !!homeSpouse && !spouses.some(sp=>sp.relationshipProgress?.stage!=='separated'&&sp.residenceCountry===S.country&&sp.gender!==S.player.gender&&sp.age>=18&&spouseMind(S,sp).wantsChildren);
  /* Recovery after a birth waits beside the switch too, so "Trying" never
     reads as a monthly chance that is not being rolled yet. */
  const recoveryLeft = homeSpouse && !S.marriage.pregnancy ? motherRecoveryMonthsLeft(S, S.player.gender === 'f' ? 'player' : homeSpouse.id) : 0;
  const recoveryLine = recoveryLeft > 0
    ? `${S.player.gender === 'f' ? 'You are' : `${homeSpouse.firstName} is`} still recovering from the last birth, so the chance starts again in ${recoveryLeft} month${recoveryLeft === 1 ? '' : 's'}`
    : '';
  const gehazCredit = gehazCreditLocal(S);

  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('ring', 18)} Relationships & Marriage (${esc(getCountry(S.country).name)})</h2>
        <span class="hud-pill">${esc(String(S.marriage.status || '').replace(/_/g, ' ').replace(/^./, ch => ch.toUpperCase()))}</span>
      </div>

      ${/* v2.13 Worker 2, spouse portrait(s): the same deterministic ink
           portrait person cards use (renderPortraitSvg / resolveInkPortraitFile).
           Married: every living spouse, each with her/his name. Dating: the
           partner, labelled as such. Single/divorced/widowed: nothing. */
        spouses.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:14px;margin:2px 0 12px">
          ${spouses.map(sp => `
            <div style="display:flex;gap:10px;align-items:center;background:var(--bg-canvas);padding:10px 12px;border-radius:10px">
              ${renderPortraitSvg(sp, 96)}
              <div><strong>${esc(sp.fullName)}</strong><br><span class="muted">Your spouse · Age ${sp.age}${sp.career?.title ? ` · ${esc(workTitleWord(sp.career.title))}` : ''}${sp.nationality ? ` · ${esc(getCountry(sp.nationality).adjective)}` : ''}</span></div>
            </div>`).join('')}
        </div>` : (partner ? `
        <div style="display:flex;gap:10px;align-items:center;background:var(--bg-canvas);padding:10px 12px;border-radius:10px;margin:2px 0 12px">
          ${renderPortraitSvg(partner, 96)}
          <div><strong>${esc(partner.fullName)}</strong><br><span class="muted">${S.marriage.engagement ? 'Engaged' : 'Seeing'} · Age ${partner.age}${partner.career?.title ? ` · ${esc(workTitleWord(partner.career.title))}` : ''}</span></div>
        </div>` : '')}

      ${gehazCredit > 0 ? `
        <div class="muted" style="margin-bottom:10px;padding:8px 10px;background:#EAF6F0;border-radius:8px;color:#1B734E">
          ✓ <strong>Furniture already in your home:</strong> worth about ${esc(aboutMoney(gehazCredit, S.country))}. It lowers the wedding home-setup cost and counts in the Qa'ima list.
        </div>
      ` : ''}

      ${activeContracts.map(c => renderMarriageContractHtml(S, c)).join('')}

      ${/* v372: Design call (mine, unsourced): before the two "meet" doors, a
           ruled readiness list of what the family checks (work, military
           certificate, standing). Same conditions proposeEngagement refuses
           on. Only for a single player; states facts, no scolding. */''}
      ${(!partner && spouses.length === 0) ? (() => {
        const rc = marriageReadinessChecks(S, prof);
        return rc.length ? `<div class="ready-list"><div class="ready-kicker">What a family looks at first</div>${rc.map(c => `<div class="ready-row ${c.ok ? 'is-ok' : 'is-open'}"><span class="ready-mark" aria-hidden="true">${c.ok ? '✓' : '○'}</span><span class="ready-main"><strong>${esc(c.label)}</strong><span>${esc(c.detail)}</span></span></div>`).join('')}</div>` : '';
      })() : ''}

      ${(!partner && (spouses.length === 0 || canPolygamy)) ? `
        ${spouses.length > 0 ? `<p class="muted ui-mb-2">You are already married to ${esc(spousePath.firstSpouse?.fullName || 'your spouse')}. These meetings are for a second wife. The law here allows it if you can afford it, but your first wife will learn of it and can ask for a divorce.</p>` : ''}
        <div class="ui-cluster ui-cluster-loose">
          <button class="btn btn-primary" data-action="meet-partner" data-channel="social">${spouses.length > 0 ? (S.career.employed ? 'Meet a second wife, through work or friends' : 'Meet a second wife, through friends') : (S.career.employed ? 'Meet through work or friends' : 'Meet through friends')}</button>
          <button class="btn" data-action="meet-partner" data-channel="family_intro">${/* Batch43 audit: Salonat is the Arab family-introduction custom; outside the Arab markets the same door is plain family introduction. */ isArabMarket(S.country) ? (spouses.length > 0 ? 'Meet a second wife, traditional family / Salonat match' : 'Traditional Family / Salonat Match') : (spouses.length > 0 ? 'Meet a second wife, through family' : 'Meet through family')}</button>
        </div>
      ` : ''}

      ${(partner && !S.marriage.engagement) ? `
        <div style="background:var(--bg-canvas);padding:12px;border-radius:8px;margin-top:8px">
          <p class="muted">${(() => { const m = Number(courtshipMonthsApart(S,partner)) || 0; return m === 0 ? 'Last time together: this month' : `Last time together: ${m} month${m === 1 ? '' : 's'} ago`; })()}</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <button class="btn btn-sm" data-action="courtship-action" data-id="${partner.id}" data-kind="time">Make time</button>
            <button class="btn btn-sm" data-action="courtship-action" data-id="${partner.id}" data-kind="later">${S.career.employed&&S.career.job?'Work first · performance +2, stress +3':'Not ready yet'}</button>
            <button class="btn btn-sm" data-action="courtship-action" data-id="${partner.id}" data-kind="end">End dating</button>
          </div>
          ${prof.hasShabkaGold ? `<div class="muted ui-mt-1">21K gold today: <strong class="figs">${esc(formatMoney(goldPricePerGram(S.country, S.year, 21), S.country))}/g</strong>. ${S.country === 'egy' ? 'The wali checks your job, your military papers & the Qa\'ima.' : ''}</div>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center">
            ${(() => {
              /* v701 - THE BUTTON PRINTS WHAT THE TAP TAKES. The grams were the
                 only number on the button while the tap spent money, and the
                 money it spent included a medical screening the button never
                 named: 22g at 272 EGP/g is 5,984, the tap took 6,318, and the
                 334 difference looked like a gold price that did not exist.
                 Each tier prints gold at the same per-gram price the panel
                 above shows, the screening fee, and the total. */
              const tiers = [['modest', 'modest', ''], ['standard', 'standard', 'btn-primary'], ['generous', 'generous', '']];
              return tiers.map(([tier, label, cls]) => {
                const q = engagementQuote(S, tier);
                const parts = [];
                if (q.shabkaGrams > 0) parts.push(`${q.shabkaGrams}g gold ${formatMoney(q.shabkaCost, S.country)}`);
                if (q.ringCost > 0) parts.push('ring');
                if (q.medicalFee > 0) parts.push(`screening ${formatMoney(q.medicalFee, S.country)}`);
                return `<button class="btn ${cls} btn-sm" data-action="propose-engagement" data-tier="${tier}" data-qaima="1">Propose ${label} · ${formatMoney(q.upfrontPlayerCost, S.country)}${parts.length ? ` (${parts.join(' + ')})` : ''}</button>`;
              }).join('');
            })()}
            ${S.country === 'egy' ? `<button class="btn btn-sm" data-action="propose-engagement" data-tier="standard" data-qaima="0">Propose with no qa'ima list</button>` : ''}
            ${prof.cohabitationAllowedNow ? `<button class="btn btn-sm" data-action="cohabit">Move in together</button>` : ''}
          </div>
        </div>
      ` : ''}

      ${Object.values(S.people).filter(p=>p?.alive&&p.role==='ex_partner'&&p.courtship).map(p=>`<details class="card"><summary>${esc(p.fullName)} · Former partner${p.maritalStatus==='married'?' · Married':''}</summary><p class="muted">${p.courtship.endedReason==='stopped_waiting'?'Ended after months without time together.':String(p.courtship.endedReason||'').startsWith('consent_withdrawn')?'The wedding was called off before it happened.':'You chose to end the courtship.'}${p.courtship.deferrals?' Plans put off '+p.courtship.deferrals+' times.':''}</p>${!partner&&!spouses.length&&!S.marriage.engagement?`<button class="btn btn-sm" data-action="courtship-reconnect" data-id="${p.id}">Ask to meet again</button>`:''}</details>`).join('')}
      ${S.marriage.engagement ? `
        <div style="background:var(--bg-accent-warm);border:1px solid var(--brand-gold);padding:12px;border-radius:8px;margin-top:8px">
          <strong>Engaged to ${esc(S.people[S.marriage.engagement.partnerId]?.fullName || '')}</strong>
          ${(() => { const consent = engagementConsentStanding(S); return consent?.strained && !consent.collapsed ? `<div class="muted" style="margin:4px 0">This engagement is under strain: ${esc(consent.strongest.line)}. Left as it is, consent will not survive to the wedding.</div>` : ''; })()}
          <div class="muted" style="margin:4px 0 10px">
            ${weddingNeedsHome
              ? (cheapestHome
                  ? `An independent home comes first. The cheapest on the market is <strong>${esc(cheapestHome.h.name)}</strong> at <strong class="figs">${esc(formatMoney(cheapestHome.q.monthlyRent, S.country))}/mo</strong>, with <strong class="figs">${esc(formatMoney(cheapestHome.q.cashRequired, S.country))}</strong> in cash to sign (${esc(formatMoney(cheapestHome.q.moveInFee, S.country))} setup, ${esc(formatMoney(cheapestHome.q.deposit, S.country))} refundable deposit, ${esc(formatMoney(cheapestHome.q.reserve, S.country))} rent reserve). You have <strong class="figs">${esc(formatMoney(S.money?.cash || 0, S.country))}</strong> in cash. <button type="button" class="btn btn-sm" data-action="switch-tab" data-tab="realestate">Find a home</button>`
                  : 'Rent or buy an independent home on the Real Estate tab before the wedding.')
              : `Choose your wedding ceremony venue (guests will also gift ${S.country === 'egy' ? 'Noqta / wedding cash envelopes' : 'wedding cash gifts'}!):`}
          </div>
          ${/* v376: THE VENUE IS A DRAWN CHOICE WITH ITS REAL TOTAL ON IT (GAME
               DESIGN CALLS, mine, unsourced):
               - Three bare primary buttons used to say "Label (~64,865 EGP)",
                 and that number was venue + prompt Mahr only: the Gehaz home
                 setup the same tap charges was missing, so the button never
                 showed the price it took. Each card now prints the TOTAL the
                 tap charges, itemised on its own line, from
                 weddingCostQuote(), the same function celebrateWedding()
                 reads, so the screen and the wallet cannot drift apart.
               - Every venue was btn-primary, so the styling claimed all three
                 were equally the recommended one. The cards are neutral and
                 the amount is what tells them apart.
               - The card is still ONE tap that commits the wedding: there is
                 no confirm step, so the card says "Celebrate here" in the same
                 breath as the price instead of looking like a radio choice
                 that waits for a Continue.
               - Venue prestige is NOT shown: the field exists in the data but
                 no engine code reads it, so printing it would promise an
                 effect the does not have. */ ''}
          <div class="wed-venues">
            ${weddingCostQuote(S).venues.map(v => {
              /* Amounts keep their currency code on one line: the money is
                 escaped first, then its space becomes a non-breaking space,
                 so a narrow card can never split "43,795" from "EGP". */
              const money = (x) => esc(formatMoney(x, S.country)).replace(/ /g, '&nbsp;');
              return `
              <button type="button" class="wed-venue" data-action="celebrate-wedding" data-venue="${v.id}"${weddingNeedsHome ? ' disabled aria-disabled="true"' : ''}>
                <span class="wed-venue-name">${esc(v.label)}</span>
                <span class="wed-venue-total">${money(v.totalDue)}</span>
                <span class="wed-venue-parts">${[
                  `venue ${money(v.venueCost)}`,
                  v.mahrPromptDue > 0 ? `prompt Mahr ${money(v.mahrPromptDue)}` : '',
                  v.furnishCost > 0 ? `home setup ${money(v.furnishCost)}` : '',
                  v.familyShare > 0 ? `your family covers ${money(v.familyShare)}, you need ${money(v.cashNeeded)} in cash` : ''
                ].filter(Boolean).map(part => `<span class="wed-part">${part}</span>`).join('')}</span>
                ${weddingNeedsHome ? '' : '<span class="wed-venue-go">Celebrate here</span>'}
              </button>`; }).join('')}
          </div>
          ${(() => {
            /* The contract agrees two more amounts that are NOT paid at the
               ceremony: the deferred Mahr (due on divorce or death) and the
               Qa'ima inventory, which is her protection, not a payment. Both
               were invisible on every screen before the wedding. */
            const eng = S.marriage.engagement || {};
            /* v714 THE WEDDING PAGE COULD NOT RENDER. `money` was defined inside the venue
               list's own closure, so this block threw ReferenceError for any engagement with
               a deferred Mahr or a Qa'ima: the page he opens the moment a wedding is on. The
               helper is defined here, in the block that uses it. The two amounts are the
               engine's own: the deferred Mahr and the Qa'ima are the figures the
               engagement recorded when it was agreed (engagement.qaimaValueLocal), so the page cannot
               print a second number, and a Modest engagement is not re-priced as Standard. */
            const money = (x) => esc(formatMoney(x, S.country)).replace(/ /g, '&nbsp;');
            const bits = [];
            if (eng.mahrDeferred > 0) bits.push(`deferred Mahr ${money(eng.mahrDeferred)} is agreed in the contract and comes due only on divorce or death, not today`);
            if (S.country === 'egy') {
              /* the recorded figure; only a record that never stored one (hand-built, or from before the field) is re-quoted at its tier */
              const rq = qaimaQuote(S, eng.tier || 'standard', true), qv = eng.qaimaValueLocal > 0 ? eng.qaimaValueLocal : (eng.qaimaSigned === false || !rq.signed ? 0 : rq.value);
              if (qv > 0) bits.push(`the Qa'ima inventory is signed at ${money(qv)}, a list of her household goods, not a payment`);
            }
            return bits.length ? `<p class="muted" style="margin:6px 0 0;font-size:0.82rem">Also agreed: ${bits.join('; ')}.</p>` : '';
          })()}
          ${!prof.hasMahr ? `<div class="ui-cluster ui-cluster-loose"><button class="btn btn-sm" data-action="toggle-prenup">${S.marriage.engagement.prenupSigned ? '✓ Prenup Signed' : 'Draft Prenup Agreement'}</button></div>` : ''}
        </div>
      ` : ''}

      ${spouses.map(sp=>{const r=sp.relationshipProgress;const m=spouseMind(S,sp);return `<div class="card"><strong>${esc(sp.firstName)} · ${r?.stage==='separated'?'Separated':'Together'}</strong><div class="muted">${m.ambition>65?'Ambitious · ':''}${m.thrift>65?'Careful with money · ':''}${m.independence>55?'Independent · ':''}${m.wantsChildren?'Wants children':'Does not want children'}</div>${m.pending?`<p>${esc(SPOUSE_DECISIONS[m.pending.kind])}${m.pending.kind==='spending'?` · ${esc(formatMoney(spouseRequestCost(S,'spending'),S.country))}`:''}</p><button class="btn btn-sm" data-action="spouse-decision" data-spouse="${sp.id}" data-accept="yes">Agree</button> <button class="btn btn-sm" data-action="spouse-decision" data-spouse="${sp.id}" data-accept="no">Not now</button>`:''}${r?.affair&&r.affair.status!=='hidden'?'<p>Affair confirmed</p>':''}${r?.courtCase?`<p>${esc(r.courtCase.stage)} · ${Math.max(0,r.courtCase.dueAt-S.year*12-S.month)} mo</p>`:''}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn btn-sm" data-action="relationship-step" data-spouse="${sp.id}" data-step="counsel">Talking help</button>${r?.stage==='separated'?`<button class="btn btn-sm" data-action="relationship-step" data-spouse="${sp.id}" data-step="reconcile" ${r?.courtCase?'disabled':''}>Make peace</button>`:`<button class="btn btn-sm" data-action="relationship-step" data-spouse="${sp.id}" data-step="separate">Separate</button>`}${r?.affair?.status==='discovered'?`<button class="btn btn-sm" data-action="relationship-step" data-spouse="${sp.id}" data-step="discuss">Discuss affair</button>`:''}</div></div>`;}).join('')}
      ${spouses.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line-soft)">
          ${S.marriage.pregnancy
            ? `<span class="hud-pill" style="background:#EAF6F0;color:#1B734E">Expecting baby in ${S.marriage.pregnancy.dueMonths} month${S.marriage.pregnancy.dueMonths === 1 ? '' : 's'}</span>`
            : spouses.filter(sp=>sp.relationshipProgress?.stage!=='separated').map(sp=>`<button class="btn btn-primary btn-sm" data-action="toggle-baby" data-spouse="${sp.id}">${tryingWithSpouse(S,sp.id) ? (spouses.length>1 ? `✓ Trying with ${esc(sp.firstName)} (Pause)` : '✓ Trying for Baby (Pause)') : spouses.length>1 ? `Try for a Baby with ${esc(sp.firstName)}` : 'Try for a Baby'}</button>`).join('')
          }
          ${babySwitchRefused ? `<span class="muted" style="font-size:0.82rem;align-self:center">${esc(homeSpouse.firstName)} does not want children, so this switch will not turn on</span>` : spouses.length>1 && homeSpouse && !homeMind.wantsChildren ? `<span class="muted" style="font-size:0.82rem;align-self:center">${esc(homeSpouse.firstName)} does not want children. Trying is set with each wife separately.</span>` : ''}
          ${recoveryLine ? `<span class="muted" style="font-size:0.82rem;align-self:center">${esc(recoveryLine)}</span>` : ''}
          <button class="btn btn-sm" data-action="cycle-split">Finances: ${S.marriage.householdSplit === 'traditional_provider' ? 'One pays for all' : S.marriage.householdSplit === 'shared_50_50' ? 'Shared 50/50' : 'Share by income'}</button>
          ${spouses.some(sp => sp.residenceCountry !== S.country) ? `<button class="btn btn-navy btn-sm" data-action="reunify-family">Bring your family to live in ${esc(countryNameInSentence(S.country))}</button>` : ''}
          <button class="btn btn-sm" data-action="divorce" data-mode="standard">Divorce and sell what you own together</button><button class="btn btn-sm" data-action="divorce" data-mode="standard" data-assets="buyout">Talk about keeping the home and car (pay cash for their share)</button>
          ${(S.player.gender === 'f' && prof.hasMahr) ? `<button class="btn btn-sm" data-action="divorce" data-mode="khula">Ask for khula divorce</button>` : ''}
        </div>
      ` : ''}
    </div>
  `;
}

function divorceSummaryHtml(S){
  /* v376 — THE SETTLEMENT IS A RULED RECORD, NOT A 2x2 OF BARE NUMBERS (GAME
     DESIGN CALLS, mine, unsourced):
     - Every number was a bare value under a bare label in an inline grid, with
       the units ("/mo") glued into the value and one stat reading "Paid by"
       over "You" with nothing saying what is paid. The same four facts are now
       ruled label/value rows: "Support / 3,200 EGP a month", "Paid by / You".
     - The card had no heading level at all (a <strong> with an unlabelled
       information glyph). It now uses the game's section head, with the
       divorce year as the pill, and the ⓘ becomes a plain sentence at the
       bottom: "Simplified game rules; local law varies." A glyph nobody can
       read is not a disclosure.
     - Nothing is recalculated here. Support still prorates the order's monthly
       support by the minor children, and every figure still comes from the
       order the engine wrote. */
  return (S.marriage.divorceOrders||[]).map(o=>{
    const kids=o.childIds.filter(id=>{try{return supportEligible(o.country,S.people[id],{year:S.year,month:S.month});}catch{return S.people[id]?.alive&&S.people[id].age<(o.supportAgeLimit??18);}}).length;
    const money=x=>esc(formatMoney(convertCurrency(x||0,o.country,S.country,S.year),S.country));
    const row=(label,value)=>`<div class="settle-row"><span>${esc(label)}</span><strong>${value}</strong></div>`;
    const mainRows=[
      row('Support', `${money(o.monthlySupport*kids/Math.max(1,o.childIds.length))} a month`),
      row('Support still owed', money(o.arrears)),
      row('Who the children live with', esc(`${o.custody==='spouse'?'Other parent':o.custody==='player'?'With you':'Shared'} · ${kids} ${kids===1?'child':'children'}`)),
      row('Paid by', esc(o.payer==='player'?'You':'Other parent'))
    ].join('');
    const detailRows=[
      row('Legal fees', money(o.legalFees)),
      row('Share paid to former spouse', money(o.spouseAward)),
      row('Sold', esc((o.soldAssets||[]).map(p=>p.name).join(', ')||'None')),
      row('Kept', esc((o.keptAssets||[]).map(p=>p.name).join(', ')||'None')),
      row('Also given to former spouse', esc((o.financialTransfers||[]).map(a=>{const what=a.name||({investment:'Investments','business-equity':'A share of the business','private-pension':'Private pension'}[a.kind]||'Money');return what+' '+(a.percent!=null?a.percent+'%':money(a.value));}).join(', ')||'None'))
    ].join('');
    return `<div class="card settle-card">
      <div class="section-head">
        <h2>Family agreement</h2>
        <span class="hud-pill">Ended ${esc(String(o.year))}</span>
      </div>
      <p class="settle-who">${esc(S.people[o.spouseId]?.fullName||'Former spouse')}</p>
      <div class="settle-list">${mainRows}</div>
      <button class="btn btn-sm" data-action="support-review" data-id="${o.id}" ${o.reviewPending?'disabled':''}>${o.reviewPending?'Review pending':'Review support'}</button>
      <details class="settle-details"><summary>Agreement details · legal fees ${money(o.legalFees)}</summary><div class="settle-list">${detailRows}</div></details>
      <p class="settle-note">${esc(o.supportBasisLabel?`Simplified; real rules vary by country. How the support was worked out: ${o.supportBasisLabel}, ${supportDurationText(o)}.`:'Simplified; real rules vary by country.')}</p>
    </div>`;
  }).join('');
}

/* v373 — a childless household, told straight.
   The card used to be one muted sentence with a stale pointer ("Lifestyle →
   Medical"; the tab is called "Hospitals, LASIK & IVF") and a
   "Fertility: 82%" pill that read like an 82% chance each try. The engine
   (tickMarriageAndFamilyMonthly) uses the score as a MULTIPLIER on an
   age-banded monthly chance, needs a co-resident spouse of the other sex who
   wants children, and stops modelling own-egg conception at 46; IVF has the
   same spouse requirement. So the empty state now states the chain instead of
   pointing at a screen that would refuse. GAME DESIGN (mine, unsourced): say
   what the number is and what has to be true first — no percentage that is
   not a percentage. Same ruled index component as v372. */
function renderChildrenReadinessHtml(S) {
  /* Batch45 audit: a 16-year-old was walked through a spouse, Try for
     a Baby, an 82-of-100 chance and the IVF price, while the
     Relationships page beside it says relationships open at 18. The
     readiness chain is an adult chain; under 18 the page says so
     plainly. A teen who already has a child never reaches this list:
     the children themselves print instead. */
  if (S.player.age < 18) {
    return `<p class="ready-lead">No children yet.</p><p class="muted">Having children opens at age 18.</p>`;
  }
  const spouses = S.relations.spouseIds.map(id => S.people[id]).filter(p => p && p.alive);
  ensureTryingBySpouse(S);
  const atHomeAll = spouses.filter(sp => sp.residenceCountry === S.country && sp.gender !== S.player.gender && sp.relationshipProgress?.stage !== 'separated');
  const atHome = atHomeAll.find(sp => spouseMind(S, sp).wantsChildren) || atHomeAll[0] || spouses.find(sp => sp.residenceCountry === S.country && sp.gender !== S.player.gender);
  const mind = atHome ? spouseMind(S, atHome) : null;
  /* NO MEASUREMENT, NO NUMBER. The card printed 82 as a measurement when the save held no score at all. */
  const fertRaw = S.medical?.fertilityScore;
  const fert = fertRaw != null ? Math.round(Number(fertRaw)) : null;
  const ivf = (V1_FERTILITY_TREATMENTS || []).find(f => f.id === 'ivf_cycle');
  const ivfCost = ivf ? fertilityCostLocal(S, ivf) : 0;
  const rows = [];

  rows.push({
    state: atHome ? 'ok' : 'open',
    label: 'A spouse living with you',
    detail: atHome ? `Married to ${atHome.fullName}`
      : spouses.length ? 'Your spouse lives in another country'
      : 'Not yet, you are single'
  });

  if (atHome) {
    rows.push({
      state: mind?.wantsChildren ? 'ok' : 'open',
      label: `Whether ${atHome.firstName} wants children`,
      detail: mind?.wantsChildren ? 'Says yes, the household plans for it'
        : `${atHome.firstName} does not want children`
    });
  }

  /* THE ROW MUST AGREE WITH THE SWITCH IT POINTS AT. When she does not want
     children the switch refuses every tap, so "Off, switch it on under
     Relationships & Marriage" was an instruction that could not be followed. */
  const babySwitchRefused = !S.marriage.tryingForBaby && !!atHome && !!mind && !mind.wantsChildren;
  const recoveryLeft = atHome ? motherRecoveryMonthsLeft(S, S.player.gender === 'f' ? 'player' : atHome.id) : 0;
  const recovering = recoveryLeft > 0
    ? `${S.player.gender === 'f' ? 'you are' : `${atHome.firstName} is`} still recovering from the last birth, so the chance starts again in ${recoveryLeft} month${recoveryLeft === 1 ? '' : 's'}`
    : '';
  rows.push({
    state: S.marriage.tryingForBaby ? 'ok' : 'open',
    label: 'Try for a Baby',
    detail: S.marriage.tryingForBaby && recovering ? `On, waiting: ${recovering}`
      : S.marriage.tryingForBaby ? 'On, the monthly chance is rolled'
      : babySwitchRefused ? `Off, ${atHome.firstName} does not want children, so the switch will not turn on`
      : recovering ? `Off, and ${recovering}`
      : atHome ? 'Off, switch it on under Relationships & Marriage' : 'Opens after the wedding'
  });

  rows.push(fert != null ? {
    state: 'info',
    label: 'Chance of a baby ' + fert + ' of 100',
    detail: 'A score out of 100. Higher gives a better chance each month'
  } : {
    state: 'info',
    label: 'Chance of a baby not measured',
    detail: 'No chance of a baby score is recorded in this life, so no number is shown'
  });

  rows.push({
    state: 'info',
    label: 'The mother\'s age sets the odds',
    detail: 'Best under 32. About half by the late 30s, less after 42, none with her own eggs from 46.'
  });

  rows.push({
    state: 'info',
    label: 'IVF, if it does not happen on its own',
    detail: ivf && fertilityEraLock(S, 'ivf_cycle')
      ? `${fertilityEraLock(S, 'ivf_cycle')}.`
      : ivf
      ? `Also needs a spouse at home · ${ivf.label} ${formatMoney(ivfCost, S.country)} · ${Math.round(ivf.successPct * 100)} in 100 a cycle`
      : 'Booked at Doctors & hospitals'
  });

  return `
    <p class="ready-lead">No children yet.</p>
    <div class="ready-list">
      <div class="ready-kicker">Before there is a child here</div>
      ${/* Batch33 audit: the spouse and switch rows are the decision and
            stay open; the chance, age and IVF rows are reading, so they
            fold under one head. Every row stays on the page. */''}
      ${rows.slice(0, 2).map(r => `<div class="ready-row is-${r.state}"><span class="ready-mark" aria-hidden="true">${r.state === 'ok' ? '✓' : r.state === 'open' ? '○' : '•'}</span><span class="ready-main"><strong>${esc(r.label)}</strong><span>${esc(r.detail)}</span></span></div>`).join('')}
      <details class="tap-section" data-panel="children-chance"><summary><span>Chance and help</span><span class="hud-pill">tap to open</span></summary>
      ${rows.slice(2).map(r => `<div class="ready-row is-${r.state}"><span class="ready-mark" aria-hidden="true">${r.state === 'ok' ? '✓' : r.state === 'open' ? '○' : '•'}</span><span class="ready-main"><strong>${esc(r.label)}</strong><span>${esc(r.detail)}</span></span></div>`).join('')}
      </details>
      <button type="button" class="btn btn-sm" data-action="switch-tab" data-tab="medical">Doctors &amp; hospitals &rsaquo;</button>
    </div>
  `;
}

function renderChildrenSubtabHtml(S) {
  const kids = S.relations.childIds.map(id => S.people[id]).filter(c => c && c.alive);
  const nurseries = (V1_CHILD_NURSERIES || []).slice(0, 4);
  const clubs = (V1_CHILD_ACTIVITIES || []).slice(0, 6);

  return `
    ${divorceSummaryHtml(S)}
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('people', 18)} Children</h2>
        ${/* With no child yet the readiness list below states this score
             in its chain (spouse, switch, score, age, IVF); the pill said
             it a second time, above "you are single". One owner: the
             list when childless, the pill once there is a child. */
          kids.length ? (S.medical?.fertilityScore != null ? `<span class="hud-pill">Chance of a baby ${Math.round(S.medical.fertilityScore)} of 100</span>` : `<span class="hud-pill">Chance of a baby not measured</span>`) : ''}
      </div>
      ${kids.length === 0 ? renderChildrenReadinessHtml(S) : ''}
      ${(() => { const sp = S.relations.spouseIds.map(id => S.people[id]).find(p => p?.alive && p.gender !== S.player.gender); const left = sp && !S.marriage.pregnancy ? motherRecoveryMonthsLeft(S, S.player.gender === 'f' ? 'player' : sp.id) : 0; return left > 0 ? `<p class="muted">${esc(S.player.gender === 'f' ? 'You are' : `${sp.firstName} is`)} still recovering from the last birth, so the chance starts again in ${left} month${left === 1 ? '' : 's'}.</p>` : ''; })()}
      ${kids.map(ch => `
        <div class="npc-card ui-mb-2">
          <div class="npc-top">
            ${renderPortraitSvg(ch, 50)}
            <div class="npc-info">
              <div class="npc-title-row">
                <span class="npc-name">${esc(ch.fullName)} · Age ${ch.age}</span>
                <span class="npc-role-badge">Passports: ${esc(ch.citizenships.map(c => getCountry(c).flagCode).join(' '))}</span>
              </div>
              <div class="muted">${ch.age>=18?(ch.leftHome||ch.householdWith&&ch.householdWith!=='player'?'Separate household · ':ch.householdWith==='player'||ch.leftHome===false?'Living at home · ':''):''}${ch.age<18&&ch.custody?`Who the children live with: ${esc(ch.custody.arrangement)} · ${ch.custody.playerNightsPer14}/14 nights with you. `:''}Education fund: ${esc(formatMoney(convertCurrency(ch.educationFund?.balance||0,ch.educationFund?.country||S.country,S.country,S.year),S.country))}.</div>
              ${(() => { const rec = ch.partnerRecord; const partner = rec && ['introduced', 'engaged', 'married'].includes(rec.stage) ? S.people[rec.partnerId] : (ch.spouseIds || []).map(id => S.people[id]).find(p => p?.alive); if (!partner?.alive) return ''; const stage = rec && rec.partnerId === partner.id ? rec.stage : 'married'; const since = stage === 'married' ? (rec?.marriedYear || ch.marriageYear) : stage === 'engaged' ? rec?.engagedYear : rec?.introducedYear; const words = stage === 'married' ? `Married to ${partner.fullName}` : stage === 'engaged' ? `Engaged to ${partner.fullName}` : `Partner: ${partner.fullName}`; return `<div class="muted">${esc(words)}${since ? ` since ${since}` : ''}.</div>`; })()}
              <div class="ui-cluster"><button class="btn btn-sm" data-action="child-support-action" data-cid="${ch.id}" data-kind="visit">Visit / spend time</button><button class="btn btn-sm" data-action="child-support-action" data-cid="${ch.id}" data-kind="gift">Buy a gift</button><button class="btn btn-sm" data-action="child-support-action" data-cid="${ch.id}" data-kind="education">Add to education fund</button></div>
              ${ch.schoolEnrollment?`<p>School: ${esc(ch.schoolEnrollment.label)} · ${ch.schoolEnrollment.from>S.year*12+S.month?`Starts ${esc(ch.schoolEnrollment.intakeMonth||'September')} ${ch.schoolEnrollment.intakeYear||''}, 12 months paid ahead`:ch.schoolEnrollment.until>S.year*12+S.month?'Paid ahead: '+(ch.schoolEnrollment.until-S.year*12-S.month)+' month'+((ch.schoolEnrollment.until-S.year*12-S.month)===1?'':'s')+' left':'Paid year ended; not renewed on its own'}</p>`:''}
              ${ch.age>=6&&ch.age<18?`<button class="btn btn-sm" data-action="child-school-year" data-cid="${ch.id}" data-tier="standard" ${schoolPlaceOpensNow(S)?'':'disabled title="Places are arranged for the intake month and the two months before it"'}>Local year · ${esc(formatMoney(childSchoolQuote(S,ch.id).cost,S.country))}</button><button class="btn btn-sm" data-action="child-school-year" data-cid="${ch.id}" data-tier="international" ${schoolPlaceOpensNow(S)?'':'disabled title="Places are arranged for the intake month and the two months before it"'}>International year · ${esc(formatMoney(childSchoolQuote(S,ch.id,"international").cost,S.country))}</button>${(() => {
                  /* THE WAITING LIST (item 5, second half, 12 Dec 2026): a parent who decides mid-year can say so and
                     hold a date instead of only being told to come back. It costs nothing and moves no figure. */
                  const it = nextIntake(S);
                  const open = schoolPlaceOpensNow(S);
                  const w = schoolWaitingListFor(S, ch);
                  const covered = !!(ch.schoolEnrollment && ch.schoolEnrollment.until > S.year * 12 + S.month);
                  const openNote = `<div class="muted ui-note-sm">Places for the ${esc(it.monthName)} ${it.year} intake are open now, and stay open through ${esc(it.monthName)}; a child joins at the intake, not mid-term.</div>`;
                  const closedNote = `<div class="muted ui-note-sm">School places are arranged for the ${esc(it.monthName)} intake, ${it.monthsUntil} month${it.monthsUntil === 1 ? '' : 's'} away.</div>`;
                  /* ITEM 7, MODELLED NUMBERS LABELLED: the two school-year prices are modelled, not sourced - no country's
                     published fee schedule is on the record - so the card says so beside them rather than printing them as
                     if a school had quoted them. The same label rides the child's course tuition below. */
                  const feeNote = `<div class="muted ui-note-sm">Both fees are modelled, not sourced: no country's published fee schedule is on the record.</div>`;
                  if (w && w.offered && open) return `${openNote}<div class="muted ui-note-sm">The place you were waiting for, the ${esc(w.intakeMonth)} ${w.intakeYear} intake, has come up: take it with the buttons above.</div>`;
                  if (w) return `<div class="muted ui-note-sm">On the waiting list for the ${esc(w.intakeMonth)} ${w.intakeYear} intake, ${w.monthsUntil} month${w.monthsUntil === 1 ? '' : 's'} away. The place is offered at the intake, not before.<br><button class="btn btn-sm" data-action="child-school-waitlist-leave" data-cid="${ch.id}">Leave the waiting list</button></div>${feeNote}`;
                  if (!open && !covered) return `${closedNote}<div class="ui-mt-2"><button class="btn btn-sm" data-action="child-school-waitlist" data-cid="${ch.id}" data-tier="standard">Join the waiting list for ${esc(it.monthName)} ${it.year}</button></div>${feeNote}`;
                  return openNote + feeNote;
                })()}`:''}
              ${childCourseQuote(S,ch.id)?`<p>Course tuition: ${esc(formatMoney(childCourseQuote(S,ch.id).monthly,childCourseQuote(S,ch.id).country))}/mo · 48 months <span class="muted">${esc(MODELLED_MARK)}</span></p><button class="btn btn-sm" data-action="child-course" data-cid="${ch.id}" ${ch.parentFundedCourse?'disabled':''}>${ch.parentFundedCourse?(ch.parentFundedCourse.completed?'Course completed':ch.parentFundedCourse.paused?'Course paused, not enough money':ch.parentFundedCourse.monthsRemaining+' months remaining'):'Start and pay for the course'}</button>`:''}
              <div class="muted">Smarts: <strong>${Math.round(ch.vitals.smarts)}%</strong> · Health: <strong>${Math.round(ch.vitals.health)}%</strong> · Happiness: <strong>${Math.round(ch.vitals.happiness)}%</strong></div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
                ${ch.age <= 5 ? nurseries.map(n => `
                  <button class="btn btn-sm" data-action="child-program" data-cid="${ch.id}" data-kind="nursery" data-pid="${n.id}">
                    ${esc(n.label)}
                  </button>
                `).join('') : ''}
                ${(ch.age >= 4 && ch.age < 18) ? clubs.map(cl => `
                  <button class="btn btn-sm" data-action="child-program" data-cid="${ch.id}" data-kind="club" data-pid="${cl.id}">
                    ${esc(cl.label)}
                  </button>
                `).join('') : ''}
                ${/* v2.12 W5: Children verbs: Play, Teach, Take out, Homework.
                       Distinct data-actions (audit: one verb, child-program, 14x).
                       Unavailable verbs show the plain reason inline. */
                  (() => {
                    const outingCost = childOutingCostLocal(S);
                    const mySmarts = Math.round(S.player.vitals.smarts || 0);
                    return `
                ${ch.age<18?`<button class="btn btn-sm" data-action="child-play" data-cid="${ch.id}">Play With</button>`:''}
                ${ch.age >= 18 ? '' : ch.age < 4
                  ? `<span class="hud-pill">Too young for lessons yet</span>`
                  : mySmarts < 50
                  ? `<span class="hud-pill">Teach needs your Smarts at 50%+ (yours: ${mySmarts}%)</span>`
                  : `<button class="btn btn-sm" data-action="child-teach" data-cid="${ch.id}">Teach</button>`}
                ${ch.age < 4
                  ? `<span class="hud-pill">Outings from age 4</span>`
                  : S.money.cash < outingCost
                  ? `<span class="hud-pill">A day out costs ${esc(formatMoney(outingCost, S.country))}. ${esc(cashHoldWords(S.money.cash, S.country, true))}</span>`
                  : `<button class="btn btn-sm" data-action="child-outing" data-cid="${ch.id}">${ch.age>=18?'Go out together':'Take Out'} (${esc(formatMoney(outingCost, S.country))})</button>`}
                ${ch.age >= 18 ? '' : ch.age < 6
                  ? `<span class="hud-pill">Not in school yet, homework help starts at 6</span>`
                  : ch.age >= 18
                  ? `<span class="hud-pill">Finished school, no homework left</span>`
                  : `<button class="btn btn-sm" data-action="child-homework" data-cid="${ch.id}">Help With Homework</button>`}`;
                  })()}
              </div>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderPersonRequest(S,p){const m=personMind(S,p);if(!canContactPerson(S,p))return '<p class="muted">Taking space · Not accepting contact</p>';const q=m.pending;if(!q||p.role==='spouse')return '';return `<div class="person-request"><p>${esc(PEOPLE_REQUESTS[q.kind]||q.kind)}${q.kind==='money'?` · ${esc(formatMoney(peopleRequestAmount(S,p),S.country))}`:''}</p><button class="btn btn-sm" data-action="people-decision" data-id="${p.id}" data-accept="yes">${q.kind==='call'?'Answer':q.kind==='help'?'Make the time':'Help'}</button> <button class="btn btn-sm" data-action="people-decision" data-id="${p.id}" data-accept="no">Not now</button></div>`;}
/* v619 - A SPEND FROM A PERSON CARD IS TWO TAPS. The home buttons spent 37,450 EGP on one tap and carried no price, and
   the retirement pledge is a monthly commitment taken the same way. The first tap names the amount, the second spends it;
   the pending choice lives in this module, not in the save, so a reload forgets it. */
let personSpendPending = null;
export function setPersonSpendPending(v) { personSpendPending = v; }

/* Batch30 audit: the app remembers an open tap card by its data-panel
   name alone (main.js), so every card that shared one name reopened
   together after the next tap — one person opened all 14 people, one
   builder opened all 30 builders, one car brand opened every brand.
   A repeated card now carries its own name: the person, builder, plot
   band, car kind and brand, or shop kind it holds. */
function panelSlug(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'card';
}

/* Batch29 playtest: a home kind is a record id (compound_apt), never
   player words on the parents-home list. */
function homeKindWords(kind) {
  return { compound_apt: 'Flat in a compound', apartment: 'Flat', villa: 'Villa' }[kind]
    || String(kind || 'Home').replace(/_/g, ' ');
}

function renderNpcCardHtml(S, p) {
  const quote = generateContextualLine(S, p);
  const mind=personMind(S,p);
  const openPromises = (p.rel?.promises || []).filter(pr => pr.status === 'open');
  /* v2.15 W5 — the full memory list is rendered below ("What X remembers"). */
  const pCountry = getCountry(p.residenceCountry || S.country);

  /* Batch26: thirteen people each printed their whole card straight,
     about 1,460 visible words. Each person is a tap card now; the head
     carries name, age, role and affection, and a person waiting on an
     answer or holding an open promise starts open. Every fact, button
     and price stays on the page inside. */
  return `
    <div class="npc-card" id="person-${esc(p.id)}">
      <details class="tap-section" data-panel="person-${esc(p.id)}"${mind?.pending || openPromises.length ? ' open' : ''}>
      <summary><span>${esc(p.fullName)} · Age ${p.age}</span><span class="hud-pill">${esc(relationLabelText(S, p))} · ${Math.round(p.rel.affection)}%</span></summary>
      <div class="npc-top">
        ${renderPortraitSvg(p, 56)}
        <div class="npc-info">
          <div class="npc-title-row">
            <span class="npc-role-badge">${esc(pCountry.name)}</span>
          </div>
          <div class="muted ui-note-xs">
            ${esc(workTitleWord(p.career.title))}${p.role === 'sibling' ? esc(siblingEmployerLine(S, p.id)) : ''}${p.career.monthlyIncomeNative > 0 ? ` (${esc(formatMoney(p.career.monthlyIncomeNative, p.residenceCountry, true))}/mo${p.career.title === 'Retired' ? ' pension' : ''})` : ''}${(Number(p.career.holdingsIncomeLocal) || 0) >= (Number(p.career.monthlyIncomeNative) || 0) * 0.1 && p.career.holdingsIncomeLocal > 0 ? `, plus ${esc(formatMoney(p.career.holdingsIncomeLocal, p.residenceCountry, true))}/mo from the family's company and savings` : ''} · Traits: <strong>${esc(p.traitTags.join(', '))}</strong>
          </div>
          ${['father', 'mother', 'sibling', 'spouse', 'partner', 'child'].includes(p.role) ? `
            <div class="muted ui-note-xs">
              ${(Number(p.career?.savingsLocal) || 0) > 0
                ? `Holds about <strong>${esc(aboutMoney(p.career.savingsLocal, p.residenceCountry || S.country))}</strong> in savings of their own.`
                : 'No savings put aside of their own.'}
              ${(p.role === 'father' || p.role === 'mother') && parentAssetsLine(S, p.id) ? ` ${esc(parentAssetsLine(S, p.id))}` : ''}
              ${p.role === 'sibling' && (siblingStakeLine(S, p.id) || siblingAssetsLine(S, p.id) || siblingCompanyLine(S, p.id)) ? ` ${esc(siblingStakeLine(S, p.id))} ${esc(siblingAssetsLine(S, p.id))} ${esc(siblingCompanyLine(S, p.id))}` : ''}
            </div>
          ` : ''}
          ${p.role === 'uncle' && S.extendedKin?.shopUncle?.personId === p.id && Number(S.extendedKin.shopUncle.amount) > 0 ? `<div class="muted ui-note-xs">You put <strong>${esc(formatMoney(S.extendedKin.shopUncle.amount, S.extendedKin.shopUncle.country || S.country))}</strong> into his shop in ${S.extendedKin.shopUncle.investedYear}${S.extendedKin.shopUncle.outcome ? ` · ${esc(S.extendedKin.shopUncle.outcome)}${Number(S.extendedKin.shopUncle.returned) > 0 ? `, ${esc(formatMoney(S.extendedKin.shopUncle.returned, S.extendedKin.shopUncle.country || S.country))} back` : ''} (${S.extendedKin.shopUncle.settledYear})` : ' · still in the shop'}.</div>` : ''}
          ${quote ? `<div class="npc-quote">${esc(quote)}</div>` : ''}
          ${/* v2.15 W5, what this person remembers, in words (up to 5
               memories, newest first). A memory is a real record, not
               flavour: later events read it. When small memories were
               forgotten to make room, the card says so honestly.
               Batch51 audit: the quote above already says one memory
               in the person's own words, and the why-block below
               listed the first three again, so one memory printed
               three times on one card. Each memory prints once: the
               quote keeps the one it says, this list keeps the rest. */
            (() => {
              const quoted = (m) => {
                const said = String(m.summary || '').trim().replace(/\.*$/, '');
                return !!said && !!quote && quote.includes(said);
              };
              const all = (p.rel?.memories || []).slice(0, 5);
              /* A lone memory stays listed under its head: the list is
                 the record a player checks, quote or no quote. */
              const rest = all.filter(m => !quoted(m));
              const mems = rest.length ? rest : all;
              if (!mems.length) return '';
              return `<details class="tap-section ui-mt-2" data-panel="person-memories-${esc(p.id)}"><summary><span>What ${esc(p.firstName)} remembers</span><span class="hud-pill">${mems.length} ${mems.length === 1 ? 'memory' : 'memories'} · tap to open</span></summary><ul style="margin:2px 0 0 16px;padding:0">${mems.map(m => `<li>${esc(m.summary)} (${m.year})</li>`).join('')}</ul></details>`;
            })()}
        </div>
      </div>

      ${/* v335 W104, the real buy-your-parents-a-home route, on the
           home-keeper parent's card only (the household holds one recorded
           title). Cash only, title in the parents' names, running cost from their
           savings, estate transfer through the ordinary inheritance path.
           The eight cheapest homes are listed to keep the card compact. */
        (() => {
          if (p.role !== 'father' && p.role !== 'mother') return '';
          const gq = parentsHomeGiftOptions(S);
          if (!gq.ok || gq.keeperId !== p.id) return '';
          const shown = gq.options.slice(0, 8);
          return `<details class="cause-block"${personSpendPending && personSpendPending.startsWith('home:') ? ' open' : ''}><summary>Buy your parents a home with cash, in their names</summary><p class="muted">You pay the full price in cash; the home is theirs. It goes in their names. They pay its running cost (0.5% of its value a year) from savings. If one dies, the other keeps it; when both are gone, its value goes into what they leave behind, to be shared out with the rest.${gq.currentHome ? ' Their home now goes back into their savings.' : ''} Cash only: a home still being paid for in instalments stays in your name, not theirs.</p>${shown.map(o => `<div class="item-row"><div class="item-row-main"><strong>${esc(o.name)}</strong><span>${o.name.toLowerCase().endsWith(homeKindWords(o.kind).toLowerCase()) ? '' : esc(homeKindWords(o.kind)) + ' · '}${o.rooms} room${o.rooms === 1 ? '' : 's'} · ${o.areaM2} m²</span></div>${personSpendPending === `home:${o.id}`
                ? `<button class="btn btn-sm btn-primary" data-action="buy-parents-home-confirm" data-id="${o.id}">Confirm ${esc(formatMoney(o.pricePlayer, S.country))}</button> <button class="btn btn-sm" data-action="buy-parents-home-cancel">Cancel</button>`
                : `<button class="btn btn-sm ${S.money.cash >= o.pricePlayer ? 'btn-primary' : ''}" data-action="buy-parents-home" data-id="${o.id}" ${S.money.cash >= o.pricePlayer ? '' : 'disabled'}>Buy for about ${esc(aboutMoney(o.pricePlayer, S.country))}</button>${S.money.cash >= o.pricePlayer ? '' : `<span class="hud-pill">Needs ${esc(formatMoney(o.pricePlayer, S.country))} in cash. ${esc(cashHoldWords(S.money.cash, S.country, true))}</span>`}`}</div>`).join('')}${gq.options.length > shown.length ? `<p class="muted">Showing the ${shown.length} cheapest of ${gq.options.length} homes.</p>` : ''}</details>`;
        })()}
      ${/* v336 W105, funded parent retirement: the pledge (48% pension
           top-up, the mirror of the model's own 52% pension rule), its
           running state, and an honest cancel route. */
        (() => {
          if (p.role !== 'father' && p.role !== 'mother') return '';
          const sup = p.career?.retirementSupport;
          if (sup?.active) {
            const monthly = Math.round(convertCurrency(sup.monthlyNative, sup.country || p.residenceCountry || S.country, S.country, S.year));
            return `<div class="muted ui-note-xs ui-mt-1">You fund their retirement: <strong>${esc(formatMoney(monthly, S.country))}/month</strong>, topping the pension up to the full salary.${sup.missed > 0 ? ` <span class="text-bad">Missed ${sup.missed} month${sup.missed > 1 ? 's' : ''}, three cancel the pledge.</span>` : ''} <button class="btn btn-sm" data-action="cancel-parent-retirement" data-id="${p.id}">End the pledge</button></div>`;
          }
          const rq = retirementSupportQuote(S, p.id);
          if (!rq.ok) return rq.canStopAlone && p.age >= 58 ? `<div class="muted ui-note-xs ui-mt-1">${esc(rq.reason)}${p.age < 60 ? ' They keep working until 60 at the earliest.' : ''}</div>` : '';
          return `<div class="muted ui-note-xs ui-mt-1">Still working at ${p.age} (${esc(formatMoney(rq.incomeLocal, rq.country))}/mo there). The pension would pay ${rq.pensionPercent}%; you can pledge the other ${rq.pledgePercent}%, <strong>${esc(formatMoney(rq.monthlyPlayer, S.country))}/month</strong> from your money, every month, so they can stop.${rq.retiresNow ? '' : ' They keep working until 60 at the earliest.'} ${personSpendPending === `fund:${p.id}`
            ? `<button class="btn btn-sm btn-primary" data-action="fund-parent-retirement-confirm" data-id="${p.id}">Confirm ${esc(formatMoney(rq.monthlyPlayer, S.country))} a month</button> <button class="btn btn-sm" data-action="fund-parent-retirement-cancel">Cancel</button>`
            : `<button class="btn btn-sm ${S.money.cash >= rq.monthlyPlayer ? 'btn-primary' : ''}" data-action="fund-parent-retirement" data-id="${p.id}" ${S.money.cash >= rq.monthlyPlayer ? '' : 'disabled'}>Fund their retirement, ${esc(formatMoney(rq.monthlyPlayer, S.country))} a month</button>${S.money.cash >= rq.monthlyPlayer ? '' : ` <span class="hud-pill">Needs ${esc(formatMoney(rq.monthlyPlayer, S.country))} in cash. ${esc(cashHoldWords(S.money.cash, S.country, true))}</span>`}`}</div>`;
        })()}
      ${/* v3 S5a, the bond answers what caused it: contact, drift, memories.
           Batch51 audit: its memory rows repeat the quote and the
           remembers list above, so the card drops those rows here;
           time apart, the bond and resentment stay. */ `<details class="cause-block"><summary>Why the relationship is where it is</summary><div class="npc-meters">${vitalBarHtml('Affection', p.rel.affection, '#C84B31')}${vitalBarHtml('Respect', p.rel.respect, '#1D3557')}${vitalBarHtml('Trust', p.rel.trust, '#1B734E')}${vitalBarHtml('Resentment', p.rel.resentment, '#B42318')}</div>${relationshipCauseRows(S, p).filter(r => !(p.rel?.memories || []).slice(0, 5).some(m => String(m.summary || '') === String(r.detail || ''))).map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}</details>`}
      ${/* v2.15 W3, a drifting relationship warns here, before it breaks, and names what stops the drift. */ renderDriftWarningHtml(S, p)}

      <div class="npc-actions">
        ${/* v453 ONE VERB PER KIND (design call, mine, disclosed): this row used to carry two button
             systems at once, and three of the pairs were the same act twice. "Visit & Talk" (npc-interact
             talk_visit, no trip fare) sat beside "Visit" (npc-visit, which charges the trip and gives more);
             "Gift" (a fixed basket-priced present, taken straight out of cash) sat beside "Give a Gift" (the
             scene where the player picks the present); "Ask for Financial Help" sat beside "Ask for Help",
             whose scene calls the same interactWithPerson ask_for_help path. The engine still holds every
             one of those paths; only the duplicate buttons are gone, so each kind of act has one button
             that says what it costs. Friday Meal, Send Support, Wasta, Mentor and Apologize never had a
             twin and are untouched. */ ''}
        ${/* Batch18: both buttons name their price and lock when cash is short,
             at the engine's own amounts, instead of refusing after the tap. */''}
        ${p.residenceCountry === S.country ? (() => { const mealCost = S.player.age < 18 ? 0 : eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * 0.25, S.country, S.year);
          return mealCost > 0 && S.money.cash < mealCost
            ? `<span class="hud-pill">Friday meal costs ${esc(formatMoney(mealCost, S.country))}. ${esc(cashHoldWords(S.money.cash, S.country, true))}</span>`
            : `<button class="btn btn-sm" data-action="npc-interact" data-id="${p.id}" data-kind="family_meal">Friday Meal${mealCost > 0 ? ` · ${esc(formatMoney(mealCost, S.country))}` : ''}${socialEnergyCostLabel(S, p, 'interact:family_meal')}</button>`; })() : ''}
        ${S.player.age >= 18 ? (() => { const supportAmt = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest, S.country, S.year);
          return S.money.cash < supportAmt
            ? `<span class="hud-pill">Send support needs ${esc(formatMoney(supportAmt, S.country))} in cash. ${esc(cashHoldWords(S.money.cash, S.country, true))}</span>`
            : `<button class="btn btn-sm" data-action="npc-interact" data-id="${p.id}" data-kind="financial_support">Send Support · ${esc(formatMoney(supportAmt, S.country))}${socialEnergyCostLabel(S, p, 'interact:financial_support')}</button>`; })() : ''}
        ${(S.player.age >= 18 && p.age >= 24 && (p.career?.monthlyIncomeNative || 0) > 0) ? `<button class="btn btn-sm" data-action="npc-interact" data-id="${p.id}" data-kind="wasta_referral">Ask for a job referral${socialEnergyCostLabel(S, p, 'interact:wasta_referral')}</button>` : ''}
        ${(p.role === 'child' && p.age >= 5) ? `<button class="btn btn-sm" data-action="npc-interact" data-id="${p.id}" data-kind="mentor_child">Mentor Studies${socialEnergyCostLabel(S, p, 'interact:mentor_child')}</button>` : ''}
        ${p.rel.resentment > 10 ? `<button class="btn btn-sm" data-action="npc-interact" data-id="${p.id}" data-kind="reconcile">Apologize / Clear Air${socialEnergyCostLabel(S, p, 'interact:reconcile')}</button>` : ''}
        ${/* v2.12 W5: Circle verbs: Call, Visit, Gift, Ask for help, Conversation.
               Each is a distinct data-action (audit: one verb, npc-interact, 61x).
               Unavailable verbs show the plain reason inline, not a tooltip. */
          (() => {
            const trip = visitTripCostLocal(S, p);
            const cheapestGift = giftableShopItems(S).find(i => i.priceLocal <= S.money.cash);
            const cashAmt = cashGiftAmountLocal(S);
            const canGift = S.player.age >= 16 && (cheapestGift || S.money.cash >= cashAmt);
            return `
        ${p.age < 4
          ? `<span class="hud-pill">Too young to talk on the phone</span>`
          : `<button class="btn btn-sm" data-action="npc-call" data-id="${p.id}">${/* v458 CALL PAIR (design call, mine, disclosed): one verb, two labels. A call to someone
               in another country reads "Long Call Abroad"; a call inside your own country reads "Call".
               The label splits on where the person lives because that is the only thing that differs
               here: the engine charges the same flat SOCIAL_ENERGY_COSTS.call either way (energyCostFor
               'call' ignores the person), so the button claims no extra cost, and the cost chip beside
               it still prints the real energy. The journal line already names the country for an
               abroad call. I did not invent a phone bill to justify the second label; that would be a
               price change, not a wording fix, and it belongs in its own item. */ ''}${p.residenceCountry === S.country ? 'Call' : 'Long Call Abroad'}${/* v2.15 W3 */ socialEnergyCostLabel(S, p, 'call')}</button>`}
        ${trip.cost > 0 && S.money.cash < trip.cost
          ? `<span class="hud-pill">Visit costs ${esc(formatMoney(trip.cost, S.country))} for the trip. ${esc(cashHoldWords(S.money.cash, S.country, true))}</span>`
          : `<button class="btn btn-sm" data-action="npc-visit" data-id="${p.id}">${trip.cost > 0 ? `Visit${socialEnergyCostLabel(S, p, 'visit')} · ${esc(formatMoney(trip.cost, S.country))} trip ${esc(MODELLED_MARK)}` : `Visit${socialEnergyCostLabel(S, p, 'visit')}`}</button>`}
        ${S.player.age < 16
          ? `<span class="hud-pill">Gifts from 16</span>`
          : !canGift
          ? `<span class="hud-pill">No gift you can afford yet</span>`
          : `<button class="btn btn-sm" data-action="npc-gift" data-id="${p.id}">${icon('gift', 13)} Give a Gift${socialEnergyCostLabel(S, p, 'gift')}</button>`}
        ${S.player.age < 18
          ? `<span class="hud-pill">Ask for help from 18</span>`
          : p.age < 22
          ? `<span class="hud-pill">${esc(p.firstName)} is too young to help you out</span>`
          : `<button class="btn btn-sm" data-action="npc-ask-help" data-id="${p.id}">Ask for help${socialEnergyCostLabel(S, p, 'askHelp')}</button>`}
        ${p.age < 4
          ? `<span class="hud-pill">Too young for a real conversation</span>`
          : p.rel.resentment >= 80
          ? `<span class="hud-pill">Won't talk to you right now. Clear the air first</span>`
          : `<button class="btn btn-sm" data-action="npc-talk" data-id="${p.id}">Have a Conversation${socialEnergyCostLabel(S, p, 'talk')}</button>`}`;
          })()}
        ${openPromises.map(pr => `
          <button class="btn btn-primary btn-sm" data-action="fulfill-promise" data-id="${p.id}" data-pid="${pr.id}">
            Keep your promise (${pr.amountLocal > 0 ? esc(formatMoney(Math.round(convertCurrency(pr.amountLocal, pr.currencyCountry || S.country, S.country, S.year)), S.country)) : 'keep your word'})
          </button>
        `).join('')}
      </div>
      </details>
    </div>
  `;
}

/* ============================================================================
   TAB 3: CAREER & EDUCATION (92 Tracks | Universities & Licensing Boards | 55 Ventures | Side Gigs)
   ========================================================================== */
/* ============================================================================
   TAB: EDUCATION (v2.5) — school choice, track & study, clubs, full Tansik
   university list with player-picked majors, named scholarships,
   internships, languages & boards, conscription.
   ========================================================================== */
/* v2.46 W127 — THE CREDENTIALS WALL (design calls, all mine, disclosed,
   unsourced): what the life EARNED in school, framed on a study wall above
   the working education desk.
   - One diploma frame per recorded degree (S.education.degrees, recorded
     order — no ranking), plus a smaller certificate for the recorded
     secondary-school result.
   - Every word is recorded state: the university name, the degree
     wording and the graduation year all read from the VERBATIM
     graduation journal line ("Graduated from X with a degree in Y!") —
     the line's own wording leads because the catalog label can drift
     from what the life recorded; the MAJORS catalog label is the
     fallback only when no line survives (legacy save), and the country
     comes from the recorded degreeCountries map. No journal line =
     catalog label and country only; the wall never invents a school or
     a year. A line and a degree are matched when either wording
     contains the other (catalog labels grow suffixes over versions).
   - A degree still in progress is not a credential and stays off the
     wall; the working desk below keeps it.
   - Frames are decorative: no clicks, no actions, no new systems. */
export function renderCredentialsWallHtml(S) {
  const edu = S.education || {};
  /* v446 (defensive, reviewer): a degree entry is normally a major id string; an object entry is read by its majorId or id and an empty one is skipped, so the wall can never print [object Object]. A free-text entry such as the heir's 'Undergraduate course' is shown as written. */
  const degrees = (Array.isArray(edu.degrees) ? edu.degrees : []).map(d => typeof d === 'string' ? d : (d?.majorId || d?.id)).filter(Boolean);
  const hasHs = edu.highSchoolScore != null;
  if (!degrees.length && !hasHs) return '';
  const oldestFirst = Array.isArray(S.journal) ? S.journal.slice().reverse() : [];
  const gradLines = oldestFirst
    .map(e => e && typeof e.text === 'string' ? e.text.match(/Graduated from (.+?) with a degree in (.+?)!/) : null)
    .map((mm, i) => mm ? { uni: mm[1], major: mm[2], year: oldestFirst[i].year } : null)
    .filter(Boolean);
  const frames = degrees.map(majorId => {
    const m = MAJORS.find(x => x.id === majorId);
    const catalogLabel = m ? m.label : String(majorId);
    const countryId = edu.degreeCountries && edu.degreeCountries[majorId];
    const countryName = countryId ? countryNameInSentence(countryId) : '';
    const line = gradLines.find(g => g.major === catalogLabel
      || catalogLabel.includes(g.major) || g.major.includes(catalogLabel));
    /* v223 ONE NAME FOR A DEGREE. The wall read the MAJORS catalog label ("Finance, Accounting & Business") while the rest of the tab read
       degreeProgramFor's label ("Business and Finance"). Every screen asks degreeProgramFor now; the journal line still gives the school and year. */
    const label = degreeProgramFor(S.country, majorId)?.label || catalogLabel;
    const uni = line ? line.uni : '';
    const year = line && line.year ? String(line.year) : '';
    return `
      <figure class="cw-frame">
        <span class="cw-seal">${icon('graduation', 20)}</span>
        <figcaption>
          <span class="cw-degree">${esc(label)}</span>
          ${uni ? `<span class="cw-uni">${esc(uni)}</span>` : ''}
          <span class="cw-meta">${[year, countryName ? 'Studied in ' + countryName : ''].filter(Boolean).map(esc).join(' · ')}</span>
        </figcaption>
      </figure>`;
  }).join('');
  const hs = hasHs ? `
      <figure class="cw-frame cw-cert">
        <span class="cw-seal cw-seal-small">${icon('graduation', 16)}</span>
        <figcaption>
          <span class="cw-degree">Secondary School</span>
          <span class="cw-meta">Recorded score ${esc(String(edu.highSchoolScore))}%</span>
        </figcaption>
      </figure>` : '';
  const n = degrees.length + (hasHs ? 1 : 0);
  return `
    <div class="card cw-wall">
      <div class="section-head">
        <h3>${icon('graduation', 18)} Certificates</h3>
        <span class="muted">${n} earned</span>
      </div>
      <div class="cw-grid">${frames}${hs}</div>
    </div>`;
}

/* W362 THE SCHOOL FILE (design calls, mine, unsourced): the Education tab
   opens with the pupil's own file - a manila folder holding the report card
   the save actually keeps: the school on record and its tier, the stage, the
   academic skill the engine moves, the secondary exam result once it exists,
   the study effort and whether tutoring is paid for.
   SPLIT WITH THE CREDENTIALS WALL (same screen): the wall owns what has been
   EARNED - degrees, licences, language certificates, Hajj. The file therefore
   prints no degrees and no languages, or the two cards would say the same
   thing twice. It also owns the academic skill and the exam score outright:
   the Education card below used to print both in its progress line, and that
   line now carries the school, the effort and the languages only. Nothing
   here is estimated: no grade the game does not track and no term dates.
   Attendance and behaviour live on the yearly review under the file, written
   by the named teacher from the year's record (schoolReview.js). */
export function renderSchoolFileHtml(S) {
  const edu = S?.education;
  if (!edu) return '';
  const stageLabel = ({ infancy: (S.player?.age >= 18 ? 'No degree yet' : 'Early years'), primary: 'Primary school', middle: 'Middle school',
    high: 'Secondary school', graduated_high: 'Ready for university', university: 'At university',
    completed: 'Studies completed' })[edu.stage] || edu.stage;
  /* v716: the label used to read "State (free)" while the state school on file charged a
     nominal fee, so the same card said free and printed a number. The tier is a tier; the
     money is stated by the Fees row below, which is the one owner of that figure. */
  const tierLabel = t => (t === 'state' ? 'State' : t === 'private' ? 'Private' : t === 'international' ? 'International' : '');
  const skill = Math.round(Number(edu.academicSkill) || 0);
  const exam = hasExamResult(S) && Number.isFinite(Number(edu.highSchoolScore))
    ? `${Math.round(Number(edu.highSchoolScore))}/100`
    : 'not taken yet';
  const effort = ({ low: 'Light', normal: 'Normal', high: 'Heavy' })[edu.studyEffort] || edu.studyEffort || 'Normal';
  /* v716 WHAT THE SCHOOL COSTS, ON THE SCHOOL'S OWN FILE. The fee was only ever shown in
     the list of schools to choose from; the file that names the school he attends said
     nothing about money, so a parent reading it could not see what he was paying for. The
     figure is schoolAnnualFee's own, the same call the yearly charge uses, and it says who
     pays from the same test that decides the charge, so the page cannot disagree with the
     ledger. */
  /* v720 THE ROW AND THE CHARGE READ ONE FACT. schoolFeePayer is the same call the yearly charge
     decides with, so the card can no longer say "you pay it" for a fee nobody can pay. The row is
     about a school he is at now: once he has left, it shows the last fee and the year it was for. */
  const attended = edu.schoolId ? (getSchoolsFor(S.country, S.year).find(sc => sc.id === edu.schoolId) || null) : null;
  const inSchoolNow = ['primary', 'middle', 'high'].includes(edu.stage);
  const feePlan = attended && inSchoolNow ? schoolFeePayer(S, attended) : null;
  const lastFee = (() => {
    const list = Array.isArray(edu.feeCharges) ? edu.feeCharges : [];
    for (let i = list.length - 1; i >= 0; i--) if (Number(list[i].amount) > 0) return list[i];
    return null;
  })();
  const feeRow = feePlan
    ? (feePlan.fee > 0
      ? `${formatMoney(feePlan.fee, S.country)} a year, ${feePlan.payer === 'family' ? 'your family pays it'
        : feePlan.payer === 'self' ? 'you pay it'
        : "your family can't cover it and neither can your cash, so the year moves to the cheapest state school"}`
      : 'Free')
    : (lastFee ? `No fee now. The last one was ${formatMoney(Math.round(Number(lastFee.amount)), lastFee.country || S.country)} for the school year ${lastFee.schoolYear}` : null);
  const rows = [
    ['Stage', stageLabel],
    ['School', edu.schoolName ? `${edu.schoolName}${edu.schoolTier ? `, ${tierLabel(edu.schoolTier)}` : ''}` : 'Not enrolled'],
    ...(feeRow ? [['Fees', feeRow]] : []),
    ['Academic skill', `${skill}/100`],
    ['Secondary exam', exam],
    ['Study effort', effort],
    ['Private tutoring', edu.privateTutoring ? 'Paid for' : 'Not paid for']
  ];
  return `
    <div class="sch-file">
      <span class="sch-tab">School file</span>
      <div class="sch-card">
        <div class="sch-head">
          <strong class="sch-name">${esc(S.player?.fullName || 'Pupil')}</strong>
          <span class="sch-meta">${esc(String(S.player?.age ?? ''))} year${S.player?.age === 1 ? '' : 's'} old${S?.year ? ` · ${esc(String(S.year))}` : ''}</span>
        </div>
        <table class="sch-rows"><tbody>
          ${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
        </tbody></table>
              </div>
    </div>
  `;
}

/* THE TEACHER AND THE REVIEW, on the Education tab directly under the school
   file: the file says where he is enrolled, this card says who teaches him and
   what that teacher last wrote. Every word is read off the record
   (education.teacher / education.schoolReviews); no review is composed at
   render time, and after graduation the card keeps the past reviews without
   claiming a current teacher. */
export function renderSchoolReviewHtml(S) {
  const edu = S?.education;
  if (!edu) return '';
  const teacher = ensureTeacherRecord(S);
  const reviews = Array.isArray(edu.schoolReviews) ? edu.schoolReviews : [];
  const latest = latestSchoolReview(S);
  if (!teacher && !reviews.length) return '';
  const stageLabel = ({ primary: 'Primary school', middle: 'Middle school', high: 'Secondary school' })[teacher?.stage] || '';
  const reviewLine = r => `${r.year} · ${r.teacherName} at ${r.schoolName || 'school'} · ${r.grade}/100 · attendance ${r.attendancePct}% · behaviour ${r.behaviourLabel}`;
  return `
    <div class="card">
      <div class="section-head">
        <h3>${icon('graduation', 18)} ${teacher ? 'Your teacher' : 'School reviews'}</h3>
        ${teacher ? `<span class="muted">${esc(stageLabel)}</span>` : `<span class="muted">${reviews.length} review${reviews.length === 1 ? '' : 's'} kept</span>`}
      </div>
      ${teacher ? `<p style="margin:0 0 6px"><strong>${esc(teacher.name)}</strong> · ${esc(teacher.temperament)}${teacher.schoolName ? ` · ${esc(teacher.schoolName)}` : ''}${teacher.sinceYear ? ` · your teacher since ${teacher.sinceYear}` : ''}</p>` : ''}
      ${latest ? `
      <p class="muted" style="margin:0 0 4px">Latest review · ${esc(reviewLine(latest))}</p>
      <p style="margin:0">${esc(latest.comment)}</p>
      ${reviews.length > 1 ? `<details class="ui-mt-2"><summary>Past reviews (${reviews.length - 1})</summary>${reviews.slice(0, -1).reverse().map(r => `<p class="muted" style="margin:6px 0 0">${esc(reviewLine(r))}<br>${esc(r.comment)}</p>`).join('')}</details>` : ''}`
      : `<p class="muted" style="margin:0">No review yet. ${esc(teacher.name)} writes the first one at the end of this school year, from your marks, attendance and behaviour on record.</p>`}
    </div>`;
}

export function renderEducationTabHtml(S, uiState = {}) {
  ensureExtendedState(S);
  const cObj = getCountry(S.country);
  const edu = S.education;
  const age = S.player.age;
  const inSchool = ['primary', 'middle', 'high'].includes(edu.stage);
  /* v2.7 — before the secondary exam there is NO result and NO university
     list, only a labelled projection that moves with skill and effort. */
  const hasResult = hasExamResult(S);
  /* NO EXAM, NO SCORE. A flat 65 or a skill-derived number stood in for a result the player had never been given. */
  const score = hasResult && edu.highSchoolScore != null ? Number(edu.highSchoolScore) : null;
  const projection = examProjection(S);
  const schools = getSchoolsFor(S.country, S.year);
  const tracks = SCHOOL_TRACKS[S.country] || [];
  const currentTrack = tracks.find(t => t.id === edu.trackId);
  const tutorFee = eraLocalCost((cObj.examSystem.tutoringMonthly2026 || 0) * 3, S.country, S.year);
  const unis = getUniversitiesFor(S.country, S.year);
  const mySchool = schools.find(x => x.id === edu.schoolId);
  const mySystem = schoolSystemFor(mySchool, S.country);
  const mySystemLabel = (TRACK_SYSTEM_INFO[mySystem] || TRACK_SYSTEM_INFO.national).label;
  const tansikFootnote = 'Admission scores, course availability, durations and university fees here are simplified. They are not official university requirements or a guide to applying in real life.';
  const banner = renderEditorialBannerHtml(pickDynamicBanner(S, 'education'), 'School & university');
  /* THE YEAR HAS A SHAPE (item 5, 11 Dec 2026): the intake month, the terms and how far the next intake is. No fees. */
  const schoolYearNote = `<div class="card ui-mt-2"><p class="muted" style="margin:0">${esc(schoolYearLine(S))}</p></div>`;

  const tierLabel = t => t === 'state' ? 'State' : t === 'private' ? 'Private' : 'International'; /* v716: no money claim in the group header; each row prints its own fee */
  const schoolRows = ['state', 'private', 'international'].map(tier => {
    const list = schools.filter(x => x.tier === tier
      && (x.id === edu.schoolId || !(/for Girls|Girls' School/.test(x.name) && S.player.gender !== 'f')
        && !(/for Boys|Boys' School/.test(x.name) && S.player.gender !== 'm')));
    if (!list.length) return '';
    return `
      <div class="ui-mt-2">
        <strong style="font-size:0.84rem">${tierLabel(tier)} (${list.length})</strong>
        ${list.map(sc => {
          const aff = schoolAffordability(S, sc);
          const fee = aff.fee;
          const sysLabel = (TRACK_SYSTEM_INFO[schoolSystemFor(sc, S.country)] || TRACK_SYSTEM_INFO.national).label;
          const payerLine = fee <= 0 ? 'No fees' : aff.familyPays ? 'Your family covers the fees' : aff.youCanPay ? 'You would pay the first year yourself' : `Your family can't cover ${esc(formatMoney(fee, S.country))}/yr and ${esc(cashHoldWords(S.money.cash, S.country))}`;
          const isCurrent = sc.id === edu.schoolId;
          const fitsStage = stageSchoolFits(sc.name, age < 6 ? 'primary' : edu.stage);
          const canChange = age >= 6 && age <= 17 && inSchool && !isCurrent && fitsStage;
          const canChoose = age < 6 && !isCurrent && fitsStage;
          const actionOk = canChoose || canChange;
          return `
            <div class="item-row">
              <div class="item-row-main">
                <strong>${esc(sc.name)}</strong>
                <span>${fee > 0 ? `${esc(formatMoney(fee, S.country))}/yr` : 'Free'} · ${esc(sysLabel)}</span>
                <span class="muted">Teaching quality ×${Number(sc.academicBoost) || 1}, about +${schoolYearlyBoost(S, sc)} a year to a pupil's studies${sc.city ? ` · ${esc(sc.city)}` : ''}</span>
                ${fee>0?`<span class="muted">${esc(payerLine)}</span>`:''}
                ${isCurrent && inSchool ? `<details class="school-cause"><summary>What this school does for you</summary>${schoolGrowthCauseRows(S).map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}<p class="muted">Yearly growth is an estimate; school quality multipliers are approximate, not measured from real schools.</p></details>` : ''}
              </div>
              ${isCurrent
                ? '<span class="hud-pill">Your school</span>'
                : !actionOk
                /* GAME DESIGN (mine, unsourced): same three-way fix as
                   the club lock below — a school-age child who is not
                   enrolled is told so plainly, not "School years over". */
                ? `<span class="muted ui-note-sm">${age > 17 ? 'School years over' : !fitsStage ? 'Not for your stage of school' : age < 6 ? 'Starts at 6' : 'Not enrolled'}</span>`
                : !aff.affordable
                ? `<span class="hud-pill">Can't afford, ${esc(payerLine)}</span>`
                : canChoose
                ? `<button class="btn btn-sm btn-primary" data-action="choose-school" data-id="${sc.id}">Choose</button>`
                : `<button class="btn btn-sm btn-primary" data-action="change-school" data-id="${sc.id}">Move here</button>`}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }).join('');

  /* v2.7 — the track follows the school. Tracks inside your school's system
     switch freely; a track from another system means changing school, so it
     is shown with its cost, its gain and its loss — never as a free button.
     Every track states its benefit in plain words. */
  /* v2.19 W5 — the Opens / Cost / Risk lines belong to the SYSTEM, not
     the track: every track in the same system printed them word for
     word (national Science and Literary both carried the identical
     three lines). Each system states them once, above its tracks;
     a track card keeps only its own label, description, cheapest-school
     note (when it needs a different school) and its switch button. */
  const trackCards = (() => {
    const bySys = new Map();
    for (const t of tracks) {
      const sys = trackSystemFor(t, S.country);
      if (!bySys.has(sys)) bySys.set(sys, []);
      bySys.get(sys).push(t);
    }
    return [...bySys.entries()].map(([sys, sysTracks]) => {
      const info = TRACK_SYSTEM_INFO[sys] || TRACK_SYSTEM_INFO.national;
      const cards = sysTracks.map(t => {
        const isCurrent = edu.trackId === t.id;
        const needsOwnSchool = trackNeedsOwnSchool(S, t);
        const canSwitch = age >= 12 && age <= 17 && ['middle', 'high'].includes(edu.stage);
        const cheapest = needsOwnSchool ? cheapestSchoolForSystem(S, sys) : null;
        const cheapestFee = cheapest ? eraLocalCost(cheapest.annualTuition2026 || 0, S.country, S.year) : 0;
        return `
          <div class="item-row ui-block">
            <div class="item-row-main ui-mb-2">
              <strong>${esc(t.label)}${isCurrent ? ', your track' : ''}</strong>
              <span>${esc(t.desc)}</span>
              ${needsOwnSchool && cheapest ? `<span class="muted">Cheapest ${esc(info.schoolNoun)} here: ${esc(cheapest.name)}, ${esc(formatMoney(cheapestFee, S.country))}/yr.</span>` : ''}
              ${needsOwnSchool && !cheapest ? `<span class="text-gold">No ${esc(info.schoolNoun)} is listed for ${esc(cObj.name)} here.</span>` : ''}
            </div>
            ${isCurrent
              ? '<span class="hud-pill">Your track</span>'
              : needsOwnSchool
              ? '<span class="hud-pill">Needs a different school. See Schools above</span>'
              : `<button type="button" class="btn btn-sm btn-primary" data-action="set-track" data-id="${t.id}" ${canSwitch ? '' : 'disabled'}>${canSwitch ? 'Switch to this track' : 'Tracks open at 12–17'}</button>`}
          </div>
        `;
      }).join('');
      return `
        <div class="edu-tip"><strong>${esc(info.label)}</strong><br>${esc(info.benefit)} ${esc(info.risk)}</div>
        ${cards}
      `;
    }).join('');
  })();

  const clubRows = (level) => clubsOpenIn(level, S.year, S.month).map(c => {
    const joined = (edu.clubs || []).includes(c.id);
    const allowed = level === 'school' ? (age >= 6 && age <= 17 && inSchool) : !!edu.university;
    /* GAME DESIGN (mine, unsourced): a school-age child who is simply
       not enrolled was told "School years over" — wrong, their school
       years are NOT over. Three honest reasons: too young, not
       enrolled, or genuinely past school age. */
    const lockReason = level === 'school'
      ? (age < 6 ? 'Opens at age 6' : age > 17 ? 'School years over' : 'Enrol at a school first')
      : 'Enrol at university first';
    /* v399 CLUB CARDS. DESIGN CALL (mine): clubs use the same cream card as exams: status icon, name, the club's own description, a chip
       (MEMBER, OPEN, or LOCKED with the reason shown once on the face), then Join. Words are the data's and the lock rules are unchanged. */
    return examCardHtml({
      title: c.label, facts: esc(c.desc), figs: [], reqs: [],
      held: joined, heldText: 'MEMBER', lock: joined || allowed ? null : lockReason,
      btn: joined || !allowed ? (joined || allowed ? '' : `<div style="font-size:0.8rem;font-weight:700;text-align:left">${esc(lockReason)}</div>`) : `<button class="btn btn-sm btn-primary" data-action="join-club" data-id="${c.id}">Join</button>`,
    });
  }).join('');

  const uniRowList = unis.map(u => {
    const tuit = annualUniversityBudget(S,u);
    const range=universityBudgetRange(S,u,programsForCountry(S.country,u,S.year).filter(m=>uniSupportsMajor(u.name,m.id)));
    const aff = universityAffordability(S, u);
    const canApply = age >= 18 && ['graduated_high', 'completed'].includes(edu.stage) && !edu.university;
    const majorsHtml = programsForCountry(S.country,u,S.year).filter(m=>uniSupportsMajor(u.name,m.id)).map(m => {
      const bar = tansikCutoffFor(S.country, u, m.id, S.year).cutoff;
      const supported = !m.graduateEntry || edu.degrees.length > 0;
      const already = holdsDegree(S, m.id);
      const courseAff=universityAffordability(S,u,m.id);
      const scoreOk = score != null && score >= bar;
      const eligible = supported && !already && scoreOk && courseAff.status!=='cannot';
      const fee=annualUniversityBudget(S,u,m.id);
      const gate=canApply&&supported&&!already&&scoreOk;
      const familyOk=familyCoversUniversity(S,fee,u.country);
      const scholarshipOk=courseAff.short==='scholarship pays it in full';
      const fundsButton=(kind,label,ok,why)=>`<button class="btn btn-sm ${ok&&gate?'btn-primary':''}" data-action="apply-university" data-uid="${u.id}" data-major="${m.id}" data-funding="${kind}" ${ok&&gate?'':'disabled'}>${esc(label)}</button>${!ok?`<small class="edu-funding-reason">${esc(why)}</small>`:''}`;
      return `<div class="edu-programme"><div class="edu-programme-top"><strong>${esc(m.label)}</strong><span>${m.years} yrs</span></div><div class="edu-programme-meta">${esc(m.level)} · Entry index ${bar}/100</div><div class="edu-programme-price">${esc(formatMoney(fee,S.country))}<small> / year</small></div><div class="edu-funding">${esc(supported?courseAff.short:"Requires an earlier degree")}</div>${fee<=0?fundsButton('self','Enrol · no university fees',true,''):fundsButton('family',age>=30?'Use family money':'Ask parents to pay',familyOk,age>=30?'The family money does not cover year one.':'Your parents do not have enough savings for year one.')+fundsButton('self','Pay university fees myself',S.money.cash>=fee,'Needs a first-year cash buffer. Charged monthly.')+fundsButton('scholarship','Use awarded scholarship',scholarshipOk,'Apply under Scholarships first.')}<div class="edu-programme-meta">${!supported?'First degree required.':already?'Degree already held.':score<bar?'Your score is below the entry index.':''}</div>${!canApply ? lockReason(age < 18 ? 'Applications open at 18' : edu.university ? `Already enrolled at ${edu.university.name}` : 'Finish secondary school first', age < 18 ? `You are ${age}` : edu.university ? 'Finish or leave your current degree first' : 'You need a secondary-school result first') : ''}</div>`;
    }).join('');
    return `
      <article class="edu-university">
        <div class="item-row-main">
          <div class="edu-overline">${esc(universitySectorLabel(u))}</div><strong class="edu-university-name">${esc(u.name)}</strong>
          <span>${tuit > 0 ? `about ${esc(aboutMoney(range.min, S.country))}${range.min!==range.max?` to about ${esc(aboutMoney(range.max,S.country))}`:''}/yr budget${S.country==='gbr'?' · local fee limit, estimated':''}` : 'No university fees on this pathway'}</span>

        </div>
        <details class="university-programmes"><summary>Programmes <span>${(() => { const n = programsForCountry(S.country,u,S.year).filter(m=>uniSupportsMajor(u.name,m.id)).length; return `${n} programme${n === 1 ? "" : "s"}`; })()}</span></summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">${majorsHtml}</div><details class="edu-fee-note"><summary>Budget details</summary><p>${esc(u.feeBasis || "Budget, not a fee quote.")}</p></details></details>
      </article>
    `;
  });
  /* Batch34 audit: 18 university heads printed straight (309 visible
     words for a graduate). The first ten stay in sight; the rest fold
     under one More universities head, every university still inside. */
  const uniRows = uniRowList.length > 12
    ? uniRowList.slice(0, 10).join('') + `<details class="tap-section" data-panel="edu-more-universities"><summary><span>More universities (${uniRowList.length - 10})</span><span class="hud-pill">tap to open</span></summary>` + uniRowList.slice(10).join('') + '</details>'
    : uniRowList.join('');

  /* v2.18 W3 — the "what to do if you cannot afford it" paths are the
     same for every university (same cheapest public option, same
     scholarship / loan / work-a-year routes), so they are written ONCE
     above the list instead of on every unaffordable row. */
  const affordPaths = (unis.map(u => universityAffordability(S, u)).find(a => a.paths.length) || { paths: [] }).paths;

  const scholarshipRows = SCHOLARSHIPS.filter(sch=>(edu.degrees.length?sch.level!=='undergrad':sch.level!=='postgrad')&&(sch.country===S.country||sch.country==='eu')).map(sch => {
    const app = (edu.scholarships || []).find(a => a.id === sch.id&&(a.status==='awarded'||a.year===S.year));
    const lock = scholarshipLockReason(S, sch);
    const bars = [`GPA ${sch.requiresGPA} (about ${sch.minScore}%)`, sch.requiresIELTS ? `IELTS ${sch.requiresIELTS}` : null, sch.requiresGerman ? 'German B1+' : null, sch.requiresFrench ? 'French B1+' : null, sch.requiresWork ? `${sch.requiresWork} yrs work` : null, sch.requiresLeadership ? 'Leadership' : null, sch.level === 'postgrad' ? 'Needs a degree' : sch.level === 'undergrad' ? 'Before first degree' : 'Any stage'].filter(Boolean).join(' · ');
    return `
      <div class="item-row">
        <div class="item-row-main">
          <strong>${esc(scholarshipName(sch, S.year))}${sch.modelled ? ' <span class="muted">(bars estimated)</span>' : ''}</strong>
          <span>${esc(sch.desc)}</span>
          <span class="muted">Needs: ${esc(bars)} · About ${Math.round(sch.acceptanceRate * 100)} in 100 who apply get it</span>
        </div>
        ${app ? `<span class="hud-pill">${app.status === 'awarded' ? '✓ Awarded' : 'Turned down'} (${app.year})</span>` : lock ? `<span class="hud-pill">${esc(lock)}</span>` : `<button class="btn btn-sm btn-primary" data-action="apply-scholarship" data-id="${sch.id}">Apply</button>`}
      </div>
    `;
  }).join('');

  const internshipRows = INTERNSHIPS.filter(intn => !intn.availableFrom || S.year >= intn.availableFrom).map(intn => { /* Phase 6 era gate */
    const app = (edu.internships || []).filter(a => a.id === intn.id).at(-1);
    const lock = internshipLockReason(S, intn);
    const payLocal = Math.round(convertCurrency(intn.monthlyPayUsd2026, 'usa', S.country, S.year));
    return `
      <div class="item-row">
        <div class="item-row-main">
          <strong>${esc(intn.label)}${intn.modelled ? ' <span class="muted">(pay estimated)</span>' : ''}</strong>
          <span>${esc(intn.company)} · ${intn.months} months · ${intn.paid ? (payLocal > 0 ? `${esc(formatMoney(payLocal, S.country))}/mo` : 'Paid') : 'Unpaid'} · For: ${intn.requiresMajor.length ? esc(intn.requiresMajor.join('/').toUpperCase()) : 'Any major'}</span>
        </div>
        ${app&&(app.status==='completed'||app.status==='active'||app.year===S.year) ? `<span class="hud-pill" style="white-space:normal">${app.status === 'active' ? (app.paused?'Paused':'Working')+' '+(app.completedMonths||0)+'/'+intn.months+' months' : esc(app.status)} (${app.year})</span>` : lock ? `<span class="hud-pill" style="white-space:normal">${esc(lock)}</span>` : `<button class="btn btn-sm btn-primary" data-action="apply-internship" data-id="${intn.id}">Apply</button>`}
      </div>
    `;
  }).join('');

  return `
    <div class="education-screen">
    ${banner}
    ${/* The school-year shape is a child's fact. A 27-year-old graduate
         read when the next intake is and that a child joins then, above
         a school file and teacher reviews from a decade ago, all
         straight. The note is for school age; the file and reviews
         fold once school is over, with stage and exam on the head. */
      age < 18 ? schoolYearNote : ''}
    ${renderCredentialsWallHtml(S)}
    ${inSchool || age < 18 ? `${renderSchoolFileHtml(S)}${renderSchoolReviewHtml(S)}`
      : `<details class="card tap-section" data-panel="edu-school-file"><summary><span>Your school file and reviews</span><span class="hud-pill">${age} years old · ${S.year} · ${esc(edu.stage === 'completed' ? 'Studies completed' : edu.stage === 'university' ? 'At university' : 'Finished school')}${score != null ? ` · secondary exam ${score}/100` : ''}</span></summary>${renderSchoolFileHtml(S)}${renderSchoolReviewHtml(S)}</details>`}
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('graduation', 18)} ${esc(S.postgrad?.active ? 'Studying after your first degree' : (edu.stage === 'completed' && edu.degrees.length ? 'Studies finished' : ({graduated_high:'Ready for university',high:'Secondary school',middle:'Middle school',primary:'Primary school',infancy:(age>=18?'No degree yet':'Early years'),completed:'Studies finished',university:'At university'})[edu.stage]||edu.stage))}</h2>
      </div>
      <div class="item-row">
        <div class="item-row-main">
          <span>${edu.university
            ? `Enrolled: ${esc(edu.university.name)}, ${esc(edu.university.majorLabel)} (Year ${edu.university.yearInProgram}/${edu.university.totalYears})`
            : edu.degrees.length > 0
            ? ''
            : inSchool ? `${esc(edu.schoolName || 'School')} · Effort: ${esc(({ low: 'light', normal: 'normal', high: 'heavy' })[edu.studyEffort] || edu.studyEffort)}` : ''}</span>
          ${edu.university?`<span class="muted">Funding: ${esc(edu.university.fundingSource==='scholarship_ended'?'scholarship ended':(edu.university.fundingSource||'an older agreement'))}${edu.university.fundingSource==='family'?` · ${esc(formatMoney(Math.round(edu.university.annualTuition),S.country))} a year, paid by your parents · ${edu.university.familyMonthsRemaining||0} prepaid months`:edu.university.fundingSource==='self'?` · ${esc(formatMoney(Math.round(edu.university.annualTuition/12),S.country))}/month`:edu.university.fundingSource==='scholarship'?(edu.university.probation?' · your fees award is at risk: results under 60%, one more weak year ends it':' · renewal rule: results must stay at 60% each year'):edu.university.fundingSource==='loan'?' · student loan':edu.university.fundingSource==='scholarship_ended'?' · choose how to pay':edu.university.scholarshipLost?' · scholarship ended on results':``}</span>`:''}
          <span class="muted">${esc(edu.languages.join(' · '))}${inSchool&&currentTrack?` · ${esc(currentTrack.label)}`:''}</span>
        </div>
      </div>
    </div>

    ${S.postgrad?.active?`<div class="card"><h3>Study after your first degree</h3><p>${esc(S.postgrad.active.label)}</p><div class="edu-programme-top"><strong>${Math.max(0,S.postgrad.active.totalMonths-S.postgrad.active.monthsLeft)} / ${S.postgrad.active.totalMonths} months</strong><span>${Math.round(100*(1-S.postgrad.active.monthsLeft/S.postgrad.active.totalMonths))}%</span></div><progress max="${S.postgrad.active.totalMonths}" value="${S.postgrad.active.totalMonths-S.postgrad.active.monthsLeft}" style="width:100%;accent-color:#285b50;height:12px;margin:12px 0"></progress><p class="muted">University fees paid upfront${S.postgrad.active.paidBy==="your parents"?" by your parents":S.postgrad.active.paidBy==="a student loan"?" by a student loan (6% a year, payments and interest wait until you finish)":""}${S.postgrad.active.feePaid!=null?`: ${esc(formatMoney(S.postgrad.active.feePaid,S.country))}`:''}. No money to live on.</p><p class="muted">Outcome: ${S.postgrad.active.tier==='fellowship_phd'?'research qualification, +9 smarts and a 42% pay bonus':'master’s qualification, +6 smarts and a 26% pay bonus'}.</p></div>`:''}
    ${(S.player.age>=18&&!edu.university&&!S.postgrad?.active&&(inSchool===false))?`<div class="card"><h3>Study abroad</h3><p class="muted">Degrees abroad. You, your parents, or a fees award can pay.</p><button class="btn btn-sm" data-action="open-study-abroad">See study abroad</button></div>`:''}
    ${edu.university?`<div class="card"><h3>Current degree</h3><p>${esc(edu.university.majorLabel)} at ${esc(edu.university.name)}</p><p>Year ${edu.university.yearInProgram} of ${edu.university.totalYears} · ${edu.university.elapsedMonths??((edu.university.yearInProgram-1)*12)} / ${edu.university.totalYears*12} months</p><details><summary>Leave this degree</summary><p>All progress is lost. Paid university fees are not refunded. Applying again starts from year one.</p><button class="btn" data-action="education-withdraw-confirm">Yes, leave this degree</button></details></div>`:''}
    ${edu.university||edu.degrees.length>0?`<details class="card edu-section"><summary>Education history <span class="muted">${edu.degrees.length} degree${edu.degrees.length === 1 ? '' : 's'}</span></summary><p>${esc(edu.schoolName||'Secondary school')} · Secondary complete${edu.highSchoolScore!=null?` · Score ${edu.highSchoolScore}/100`:``}</p>${(edu.history||[]).map(h=>`<p>${esc(h.majorLabel)} at ${esc(h.name)} · Left in ${h.year}</p>`).join('')}${(S.postgrad?.completed||[]).map(p=>`<p>${esc(p.label)} · ${p.year}</p>`).join('')}</details>`:hasResult ? `
    <div class="card">
      <div class="section-head">
        <h3>Universities <span class="edu-count">${unis.length}</span></h3>
        <span class="muted">Score ${score}/100</span>
      </div>
      <p class="muted">${canApplyNote(age, edu)}</p>
<details class="edu-model-note"><summary>About these courses</summary><p>${esc(tansikFootnote)} Fees are budgets, not quotes.</p></details>
      ${affordPaths.length ? `<details class="edu-model-note"><summary>Need funding?</summary><p>${esc(affordPaths.join(' '))}</p><button class="btn btn-sm" data-action="switch-tab" data-tab="finance" data-sub="banks">Bank loans</button></details>` : ''}
      ${edu.university ? `<p class="muted">You are currently enrolled at ${esc(edu.university.name)}, ${esc(edu.university.majorLabel)}.</p>` : ''}
      ${uniRows}
    </div>` : (age >= 14 && age <= 17 ? `
    <div class="card">
      <div class="section-head">
        <h3>${esc(cObj.examSystem.placementName)}: a guess from today (not a result)</h3>
        <span class="muted">Exam at 18</span>
      </div>
      <p>If you took the exam today, you would score about ${projection}%. Keep studying to raise it.</p>
      <p class="muted">Real score at 18; it opens university.</p>
    </div>` : '')}

    ${age<18?`    <details class="card edu-section"><summary>Schools <span class="muted">${schools.length} school${schools.length === 1 ? '' : 's'}${mySchool ? ` · yours: ${esc(mySchool.name)}` : ''}</span></summary>
      <p class="muted">Choose before age 6. Change schools at 6-17. Each option shows who pays.</p>
      ${schoolRows}
    </details>`:''}

    ${inSchool?`    <details class="card edu-section" data-panel="edu-study-routine"><summary>Study routine &amp; exam track <span class="muted">${esc(mySystemLabel)} · ${edu.studyEffort === 'hard' ? 'studying hard' : edu.studyEffort === 'coasting' ? 'taking it easy' : 'steady routine'}${edu.privateTutoring ? ' · tutor hired' : ''}</span></summary>
      <p class="muted">${esc(mySystemLabel)} · Switch tracks at 12-17. A different exam system requires a different school.</p>
      <div class="edu-tip">Hard study improves your score but adds stress. Tutor: ${esc(formatMoney(tutorFee,S.country))}/school year${familyCoversUniversity(S,tutorFee)?' · parents can pay from savings':''}.</div>
      ${trackCards}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
        <button type="button" class="btn btn-sm ${edu.studyEffort === 'hard' ? 'btn-navy' : ''}" data-action="set-effort" data-effort="hard">Study Hard</button>
        <button type="button" class="btn btn-sm ${edu.studyEffort === 'normal' ? 'btn-navy' : ''}" data-action="set-effort" data-effort="normal">Steady Routine</button>
        <button type="button" class="btn btn-sm ${edu.studyEffort === 'coasting' ? 'btn-navy' : ''}" data-action="set-effort" data-effort="coasting">Take it easy</button>
        <button type="button" class="btn btn-sm ${edu.privateTutoring ? '' : 'btn-primary'}" data-action="hire-tutor" ${edu.privateTutoring || age<12 || age>17 || (!familyCoversUniversity(S,tutorFee)&&S.money.cash<tutorFee) ? 'disabled' : ''}>${edu.privateTutoring ? '✓ Tutor Hired' : `Hire a Tutor, ${esc(cObj.examSystem.tutoringLabel)} (${esc(formatMoney(tutorFee, S.country))} this school year)`}</button>${edu.privateTutoring?lockReason('Tutor already hired for this school year'):age<12||age>17?lockReason('Tutor coaching is available at ages 12 to 17'):!familyCoversUniversity(S,tutorFee)&&S.money.cash<tutorFee?lockReason('Not enough family savings or player cash',`Need ${formatMoney(tutorFee,S.country)} for this school year`):''}
      </div>
    </details>`:''}

    ${inSchool||edu.university?`    <details class="card edu-section" data-panel="edu-clubs"><summary>Clubs <span class="muted">${(edu.clubs || []).length ? `member of ${(edu.clubs || []).length}` : 'tap to join one'}</span></summary>
      ${inSchool ? `<p class="muted">School clubs (ages 6-17):</p>${clubRows('school')}` : ''}
      ${edu.university ? `<p class="muted ui-mt-2">University clubs at ${esc(edu.university.name)}:</p>${clubRows('university')}` : '<p class="muted ui-mt-2">University clubs open once you enrol.</p>'}
    </details>`:''}



    ${age>=17?`    <details class="card edu-section" ><summary>Scholarships <span class="muted">${edu.degrees.length?'fees for a master’s or doctorate paid in full':'university fees paid in full'}</span></summary>
      ${scholarshipRows||'<p class="muted">No scholarship route is covered in this country yet.</p>'}
    </details>`:''}

    ${edu.university?`    <details class="card edu-section" ><summary>Training jobs <span class="muted">${INTERNSHIPS.filter(intn => !intn.availableFrom || S.year >= intn.availableFrom).length} placements</span></summary>
      <p class="muted">20h/week. Pay follows each worked month, never upfront. One active placement; you need permission to work there.</p>
      ${internshipRows}
    </details>`:''}

    <details class="card edu-section" ${edu.degrees.length?'open':''}><summary>${edu.degrees.length?'Study after your first degree, languages &amp; licences':'Languages &amp; professional licences'}${S.player.age >= 17 ? ` <span class="muted">${(() => { const held = (S.credentials?.licenses?.length || 0) + (S.credentials?.languageCerts?.length || 0); return held ? `${held} held` : 'nothing held yet'; })()}</span>` : ''}</summary>${renderEduAndLicensingHtml(S)}</details>
    </div>
  `;
}

function canApplyNote(age, edu) {
  if (edu.university) return 'Finish your current degree first.';
  if (age < 18) return 'Applications open at 18, after your secondary exam.';
  if (!['graduated_high', 'completed'].includes(edu.stage)) return 'Finish secondary school first.';
  return 'Choose a university, then a programme. Check your funding before enrolling.';
}

/* v2.8 §3 — job actions. Every button prints its cost and consequence
   BEFORE the player takes it; the numbers come from actionPreviews(S),
   the same functions the handlers use, so the preview can never lie. */
function renderJobActionsHtml(S, job) {
  const act = actionPreviews(S);
  if (!act) return '';
  const bal = act.leave.balance;
  /* v2.18 W2 — the Promotion block lived here AND in the ladder
     above (same next rung, same missing list, same Apply button).
     The ladder owns it now, including the Apply button when every
     requirement is met, so this section keeps only the actions. */
  const sec = act.security;
  const lic = act.licence;
  const licAlert = lic.lapsed
    ? `<div class="text-bad" style="margin:6px 0">Your licence check is overdue${lic.medicalOverdue ? ' (fitness medical)' : ''}${lic.simOverdue ? ' (simulator)' : ''}${lic.renewalLapsed ? ' (board renewal)' : ''}, promotion and overtime are blocked until you renew it below.</div>`
    : (lic.required && !lic.held)
    ? `<div class="text-gold" style="margin:6px 0">This job needs ${esc(lic.required.label)} and you do not hold it yet. Sit it under Train &amp; Licences.</div>`
    : '';
  const actionsHtml = `
    ${licAlert}
    <div class="ui-mt-2"><strong>Your pace</strong> <span class="muted">Hours, pay, stress and health, before you choose</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      ${act.workModes.map(m => `<button class="btn btn-sm ${job.workMode === m.mode ? 'btn-navy' : ''}" data-action="set-workmode" data-mode="${m.mode}">${esc(m.label)}</button>`).join('')}
    </div>
    <div class="muted ui-mt-1">${act.workModes.map(m => `• <strong>${esc(m.label)}:</strong> ${esc(m.preview)}`).join('<br>')}</div>

    <div class="ui-mt-3"><strong>Step up</strong> <span class="muted">Your manager remembers who volunteered (${act.steppedUpCount} time${act.steppedUpCount === 1 ? '' : 's'} on your record)</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      ${act.takeOn.map(t => `<button class="btn btn-sm" data-action="job-takeon" data-kind="${t.kind}">${esc(t.label)}</button>`).join('')}
    </div>
    <div class="muted ui-mt-1">${act.takeOn.map(t => `• <strong>${esc(t.label)}:</strong> ${esc(t.preview)}`).join('<br>')}</div>

    <div class="ui-mt-3"><strong>Train &amp; licences</strong></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      ${act.train.map(t => `<button class="btn btn-sm" data-action="job-train" data-kind="${t.kind}" ${t.locked ? 'disabled title="'+esc(t.locked)+'"' : ''} ${t.id ? `data-id="${esc(t.id)}"` : ''}>${esc(t.label)}${t.locked ? ' · current' : ''}</button>`).join('')}
    </div>
    <div class="muted ui-mt-1">${act.train.map(t => `• <strong>${esc(t.label)}:</strong> ${esc(t.locked||t.preview)}`).join('<br>')}</div>

    <div class="ui-mt-3"><strong>Ask for more</strong> <span class="muted">A refusal always says why</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      <button class="btn btn-primary btn-sm" data-action="ask-raise">Ask for a raise</button>
      ${act.ask.map(a => `<button class="btn btn-sm" data-action="job-ask" data-kind="${a.kind}">${esc(a.label)}</button>`).join('')}
      <button class="btn btn-sm" data-action="job-transfer">Look for work abroad with a visa sponsor</button>
      ${['post_study_work','grace_period'].includes(S.legal?.residency?.kind) ? '<button class="btn btn-sm" data-action="ask-sponsorship">Ask my employer to sponsor me</button>' : ''}
      ${S.career?.job && S.legal?.residency?.kind === 'gulf_iqama' && S.legal.residency.sponsorName && S.career.job.employer !== S.legal.residency.sponsorName ? `<button class="btn btn-sm" data-action="sponsor-transfer">Ask ${esc(S.career.job.employer)} to take over my sponsor permit</button>` : ''}
    </div>
    <div class="muted ui-mt-1">${act.ask.map(a => `• <strong>${esc(a.label)}:</strong> ${esc(a.preview)}`).join('<br>')}<br>• <strong>Work abroad:</strong> a new-employer search through Passport, not an internal company transfer. Your family, any business you run, who can get a visa, and the cost all matter.</div>

    <div class="ui-mt-3"><strong>Take leave</strong> <span class="muted">Vacation: ${bal.left} of ${bal.entitlement} days left this year${bal.rule && bal.rule.source === 'modelled' ? ' (no minimum set by law here)' : ' (set by law)'}</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      <button class="btn btn-sm" data-action="job-leave" data-kind="vacation5">Take 5 days’ vacation</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="vacation10">Take 10 days’ vacation</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="sick">Sick leave (3 days)</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="parental">Parental leave (30 days)</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="unpaid">Unpaid leave (5 days)</button>
    </div>
    <div class="muted ui-mt-1">• <strong>5 days’ vacation:</strong> ${esc(act.leave.vacation5)}<br>• <strong>10 days’ vacation:</strong> ${esc(act.leave.vacation10)}<br>• <strong>Sick leave:</strong> ${esc(act.leave.sick)}<br>• <strong>Parental leave:</strong> ${esc(act.leave.parental)}<br>• <strong>Unpaid leave:</strong> ${esc(act.leave.unpaid)}</div>
    ${act.leaveLog.length ? `<div class="muted ui-mt-1">Recent leave: ${act.leaveLog.map(l => `${esc(l.kind)} ${l.days}d, ${l.approved ? 'approved' : 'refused'} (${esc(l.reason || '')})`).join(' · ')}</div>` : ''}

    <div class="ui-mt-3"><strong>People at work</strong></div>
    ${act.people.map(p => `
      <div class="ui-mt-2"><strong>${esc(p.name)}</strong> <span class="muted">(${esc(p.role)}, ${esc(p.rel)})</span>
        <span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
          <button class="btn btn-sm" data-action="job-people" data-act="praise" data-pid="${esc(p.id)}">Praise</button>
          <button class="btn btn-sm" data-action="job-people" data-act="ask_help" data-pid="${esc(p.id)}">Ask for help</button>
          <button class="btn btn-sm" data-action="job-people" data-act="ask_reference" data-pid="${esc(p.id)}">Ask for a reference</button>
          <button class="btn btn-sm" data-action="job-people" data-act="argue" data-pid="${esc(p.id)}">Argue</button>
        </span>
      </div>`).join('')}
    ${act.reference ? `<div class="muted ui-mt-1">Your reference: <strong>${esc(act.reference.fromName)}</strong> (strength ${act.reference.strength}%), it helps your next promotion interview and job application.</div>` : '<div class="muted ui-mt-1">No reference yet. Ask someone who respects and trusts you (65% respect, 60% trust).</div>'}

    <div class="ui-mt-3"><strong>Your standing</strong> <span class="muted">Warnings: ${sec.warnings} of 3${sec.performancePlan ? ' · you are on a performance plan' : ''}${sec.noticeServing ? ` · notice being served (${Math.max(0, sec.noticeServing.untilTurn - S.turn)} month${Math.max(0, sec.noticeServing.untilTurn - S.turn) === 1 ? '' : 's'} left)` : ''}. Being fired only follows warnings, never out of nowhere. If you were dismissed today, leaving pay would be ${esc(formatMoney(sec.severanceAmount, S.country))} (${sec.severanceMonths} month${sec.severanceMonths === 1 ? '’s' : 's’'} pay, ${sec.severanceSource === 'law' ? 'by law' : 'usual practice'}).</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      <button class="btn btn-sm" data-action="job-resign-notice">Resign (work ${sec.noticeMonths} month${sec.noticeMonths === 1 ? '’s' : 's’'} notice)</button>
      <button class="btn btn-sm" data-action="job-walkout">Walk out now (no notice, poor reference)</button>
      ${S.player.age >= statutoryRetirementAge(S.country, S.player.gender) ? `<button class="btn btn-sm" data-action="retire" ${S.career.retired?'disabled':''}>${S.career.retired?'Already retired':'Retire with a pension'}</button>` : ''}
    </div>
    ${['sau', 'uae', 'egy'].includes(S.country) && job.monthsInRole >= 24 ? `<div class="muted ui-mt-1">End-of-service pay is paid when your notice ends. A strict sponsor can keep some back; any amount kept back is recorded as a dispute.</div>` : ''}
  `;
  /* v398 JOB ACTIONS AS CARDS. DESIGN CALL (mine): each action group (pace, step up, train, ask for more, leave, people, standing) is its own cream
     paper card with an ink heading, so the block reads as separate decisions instead of one long list. Buttons, previews and every word are
     unchanged; only the wrapper is new. The muted lines inside get the paper-card ink in main.css (.job-act-card). */
  const parts = actionsHtml.split(/(?=<div style="margin-top:1[02]px"><strong>)/);
  return parts.map((c, i) => i === 0 && !/<strong>/.test(c) ? c : `<div class="job-act-card" style="margin:10px 0;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;color:#141413;padding:12px 14px;box-sizing:border-box;max-width:100%">${c.replace(/^(\s*<div style="margin-top:1[02]px">)/, '<div style="margin-top:0">')}</div>`).join('');
}

/* v2.8 §5 — one market listing with its inside information: what the job
   involves, the ladder and the next rung, the contract, hours and shift,
   the location, the benefits, the real gross → net breakdown, and every
   requirement with met / not-met and the reason. The Apply button is live
   only when jobEligibility says the job really can be taken; otherwise the
   first blocking reason is shown instead of a button that refuses. The pay
   breakdown comes from describeJobOffer, which reads W1's computePayslip —
   the same function the job card reads. */
/* v395 JOB CARD REDESIGN. DESIGN CALLS (mine, disclosed): one paper card per listing in the same visual language as the Licence and
   Getting around cards (cream paper, ink text, small uppercase labels, mono figures). Top: title, employer, one status chip.
   Then three figures (gross, net, hours). Requirements are rows with an SVG icon and a colour state:
   met = green check; missing = amber arrow (something you can still change: degree, experience, age);
   blocked = red cross (something you cannot change from this screen: work authorisation, military service, reach).
   Every word still comes from the record: the reasons are the engine's own, nothing is added or reworded here. */
const JOB_BLOCKED_LABELS = ['Right to work here', 'Military service', 'Getting there', 'Finished university'];
function jobReqIcon(state) {
  const c = { met: '#2F6B4F', missing: '#8A5A00', blocked: '#B03A2E', later: '#8A857A' }[state];
  const path = { met: 'M5 10.5l3.2 3.2L15 6.8', missing: 'M10 15V5M5.8 9.2L10 5l4.2 4.2', blocked: 'M6 6l8 8M14 6l-8 8', later: 'M7 10h6' }[state];
  return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" style="flex:none"><circle cx="10" cy="10" r="9" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="1.4"/><path d="${path}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
/* v398 EXAM CARD. DESIGN CALL (mine): language exams and licensing boards share one cream paper card. The left icon is the status
   (green check once held, red cross when blocked, none-needed shows an amber arrow when the exam can be sat now), then title, a line of facts,
   figures for fee and validity, a Requirements list with green or red rows, and the button. Facts, fees and lock reasons are the engine's own. */
/* v398: "a" or "an" by first letter of the degree name (an engineering degree, a law degree). */
function examCardHtml({ title, facts, figs, reqs, held, heldText, lock, btn, icon, chip: chipOver, note, actions, tapPanel, tapFact }) {
  const ink = 'color:#141413', sub = 'color:#524C43', lab = `font-size:0.68rem;font-weight:800;letter-spacing:0.06em;${sub}`;
  const state = held ? 'met' : lock ? 'blocked' : 'missing';
  const chip = chipOver || (held ? ['#2F6B4F', heldText] : lock ? ['#B03A2E', 'LOCKED'] : ['#2F6B4F', 'OPEN']);
  /* Batch39 audit: the lock line above the fold already states the
     blocking requirement, so the fold does not print it again; the
     head carries how many requirements are met instead. */
  const shownReqs = reqs.filter(r => !lock || r.text !== lock);
  const reqRows = shownReqs.map(r => `<div style="display:flex;gap:9px;align-items:flex-start;padding:6px 0;border-top:1px solid rgba(20,20,19,0.12)">${jobReqIcon(r.met ? 'met' : 'blocked')}<div style="${ink};font-size:0.8rem;font-weight:600">${esc(r.text)}</div></div>`).join('');
  const fig = ([l, v]) => `<div><div style="${lab}">${l}</div><div class="figs" style="${ink};font-weight:800;font-size:1.0rem">${v}</div></div>`;
  const chipHtml = `<span style="flex:none;padding:3px 9px;border-radius:999px;font-size:0.68rem;font-weight:800;letter-spacing:0.06em;border:1.4px solid ${chip[0]};color:${chip[0]};white-space:nowrap">${esc(chip[1])}</span>`;
  const cardStyle = `display:block;margin:10px 0;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%`;
  /* Batch18 tap card: title, one fact and the chip on the closed card;
     facts, figures and the button open on tap. */
  const headHtml = tapPanel
    ? `<summary class="tap-head"><span style="display:flex;gap:10px;align-items:flex-start;min-width:0">${icon || jobReqIcon(state)}<span class="ui-shrink"><span style="${ink};font-weight:800;font-size:0.95rem;line-height:1.2">${esc(title)}</span>${tapFact ? `<br><span style="${sub};font-size:0.78rem;line-height:1.35">${tapFact}</span>` : ''}</span></span>${chipHtml}</summary><div style="${sub};font-size:0.78rem;line-height:1.35">${facts}</div>`
    : `<div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between">
        <div style="display:flex;gap:10px;align-items:flex-start;min-width:0">${icon || jobReqIcon(state)}<div class="ui-shrink"><div style="${ink};font-weight:800;font-size:0.95rem;line-height:1.2">${esc(title)}</div><div style="${sub};font-size:0.78rem;line-height:1.35">${facts}</div></div></div>
        ${chipHtml}
      </div>`;
  return `<${tapPanel ? 'details' : 'div'} class="item-row exam-card"${tapPanel ? ` data-panel="${esc(tapPanel)}"` : ''} style="${cardStyle}">
    ${tapPanel ? headHtml : ''}
    <div class="item-row-main ui-block">
      ${tapPanel ? '' : headHtml}
      ${/* v223 - A LOCKED CARD SAYS WHY. The chip read LOCKED and nothing more: the reason sat in the
           lock string and never rendered. One plain line under the header, what is missing and what
           would change it; the chip stays. A card whose facts line already names the reason (a missing
           degree or language) does not print it twice. */ lock && !String(facts || '').includes(lock) ? `<div style="${sub};font-size:0.8rem;padding-top:6px">${esc(lock)}</div>` : ''}
      ${figs.length ? `<div style="display:grid;grid-template-columns:repeat(${figs.length},1fr);gap:8px;padding:10px 0;margin-top:8px;border-top:1px solid rgba(20,20,19,0.14)">${figs.map(fig).join('')}</div>` : ''}
      ${note ? `<div style="padding-top:8px;font-size:0.8rem;color:#524C43">${note}</div>` : ''}
      ${shownReqs.length ? `<details><summary style="${ink};font-weight:700;font-size:0.84rem;cursor:pointer">Requirements · ${reqs.filter(r => r.met).length} of ${reqs.length} met</summary>${reqRows}</details>` : ''}
    </div>
    ${actions ? `<div style="padding-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">${actions}</div>` : btn ? `<div style="padding-top:10px;text-align:right">${btn}</div>` : ''}
  </${tapPanel ? 'details' : 'div'}>`;
}
/* v398 REGION NAMES. DESIGN CALL (mine, from common knowledge, no source fetched): the data names Talabat and Careem, which are Gulf and Egypt
   apps. Outside that region the label uses the local equivalent: DoorDash (USA, Canada), Deliveroo (UK), a plain "food delivery app" elsewhere;
   rides: Uber and Lyft in USA and Canada, Uber elsewhere. The engine's pay and rules are untouched, this is the shown name only. */
function gigShownLabel(S, label) {
  const l = String(label || '');
  if (['egy', 'uae', 'sau', 'qat', 'kwt', 'bhr', 'omn', 'jor', 'lbn', 'mar', 'tun', 'irq'].includes(S.country)) return l;
  if (/Talabat/.test(l)) return l.replace('Talabat', ['usa', 'can'].includes(S.country) ? 'DoorDash' : S.country === 'gbr' ? 'Deliveroo' : 'food delivery app');
  if (/Uber \/ Careem/.test(l)) return l.replace('Uber / Careem', ['usa', 'can'].includes(S.country) ? 'Uber / Lyft' : 'Uber');
  return l;
}
function jobBenefitIcon(kind) {
  const p = { leave: 'M5 6.5h14v12H5zM5 10.5h14M9 4.5v3M15 4.5v3', sick: 'M12 5v14M5 12h14', pension: 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 8.5v7M9.8 10.2c0-1 1-1.5 2.2-1.5s2.2.6 2.2 1.5-1 1.3-2.2 1.6-2.2.6-2.2 1.6 1 1.5 2.2 1.5 2.2-.5 2.2-1.5', perk: 'M12 4.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z', health: 'M12 20s-7-4.4-7-9.7A4 4 0 0112 8a4 4 0 017 2.3C19 15.6 12 20 12 20z' }[kind] || '';
  return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="${p}" fill="none" stroke="#141413" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function renderMarketListingHtml(S,j,openCard){
 const detail=describeJobOffer(S,j),elig=jobEligibility(S,j),pay=detail.pay;
 const ink='color:#141413', sub='color:#524C43';
 const lab=`font-size:0.68rem;font-weight:800;letter-spacing:0.06em;${sub}`;
 /* v223 S13 - the age gate is two rows in the record ("Age 18+" from the track and "Age" from the gate), and both said "You are 27". One age row: the gate's, when it agrees with the track's. */
 const rows=elig.rows.filter(r=>!(r.label==='Age 18+'&&elig.rows.some(x=>x.label==='Age'&&!!x.met===!!r.met))).map(r=>({ ...r, state: r.met ? 'met' : (JOB_BLOCKED_LABELS.includes(r.label) ? 'blocked' : 'missing') }));
 const blocked=rows.filter(r=>r.state==='blocked').length, missing=rows.filter(r=>r.state==='missing').length;
 const chip = elig.eligible ? ['Open to you','#2F6B4F'] : blocked ? ['Blocked','#B03A2E'] : ['Not yet','#8A5A00'];
 /* v708: the biggest numbers on the card take the same .figs face as every other figure
    cell, at a step larger than the old 0.92rem mono. */
 const stat=(l,v)=>`<div style="flex:1 1 0;min-width:0"><div style="${lab}">${l}</div><div class="figs" style="${ink};font-weight:700;font-size:1.04rem">${v}</div></div>`;
 const reqRow=r=>`<div style="display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px dotted rgba(20,20,19,0.18)">${jobReqIcon(r.state)}<div class="ui-shrink"><div style="${ink};font-weight:700;font-size:0.84rem">${esc(r.label)}</div><div style="${sub};font-size:0.8rem">${esc(r.reason)}</div></div></div>`;
 /* Batch18: the board reads as one-line cards first — title, firm, net pay
    and the chip — and the full listing opens on tap. Same figures, same
    Apply button, nothing dropped. */
 return `<details class="job-card tap-section" data-panel="job-${esc(j.origIdx)}"${openCard?' open':''}" style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;margin:10px 0;box-sizing:border-box;max-width:100%;overflow:hidden">
  <summary class="tap-head"><span style="display:flex;gap:10px;align-items:center;min-width:0">${sectorIconHtml(j.track)}<span class="ui-shrink"><span class="tap-name" style="${ink}">${esc(j.title)}</span><br><span style="${sub};font-size:0.82rem">${esc(j.employer)} · <strong class="figs">${esc(formatMoney(pay.net,S.country))}</strong> net/mo</span></span></span>${elig.eligible?'':`<span style="flex:none;font-size:0.68rem;font-weight:800;letter-spacing:0.06em;color:${chip[1]};border:1.3px solid ${chip[1]};border-radius:999px;padding:2px 9px;text-transform:uppercase">${chip[0]}</span>`}</summary>
  <div style="display:flex;gap:12px;margin-top:10px;padding-top:8px;border-top:1px solid rgba(20,20,19,0.18)">${stat('GROSS / MO',esc(formatMoney(pay.gross,S.country)))}${stat('NET / MO',esc(formatMoney(pay.net,S.country)))}${stat('HOURS / WK',esc(String(detail.hoursPerWeek)))}</div>
  ${/* The card prints two pay figures; this says where the difference went, in the payslip's own numbers. */ (()=>{const t=pay.incomeTax||0,si=pay.socialSecurity||0;if(!(t>0)&&!(si>0)){
    /* v713 A BLANK IS NOT A FACT. When neither tax nor social insurance is taken, the two
       figures are identical and the card used to say nothing at all, which reads as a
       missing deduction rather than as a country that does not tax this pay. The line now
       says why, and it reads the country's own bracket table so a country that starts
       taxing gets its own sentence without anyone editing the card. */
    const cObj=getCountry(S.country)||{};
    const noIncomeTax=!(cObj.incomeTaxBrackets2026||[]).length;
    const why=[noIncomeTax?'No income tax here':'No income tax was due this month'];
    why.push('no social insurance is deducted from this pay');
    return `<div style="margin-top:3px;${sub};font-size:0.72rem">${why.join(', and ')}.</div>`;
  }const parts=[];if(t>0)parts.push(`income tax ${formatMoney(t,S.country)}`);if(si>0)parts.push(`social insurance ${formatMoney(si,S.country)}`);return `<div style="margin-top:3px;${sub};font-size:0.72rem">Net is what is left after ${parts.join(' and ')} a month.</div>`;})()}
  ${!elig.eligible?`<div style="${sub};font-size:0.8rem;margin-top:8px">${blocked?'Blocked':'Not yet'}: ${esc((rows.find(r=>r.state===(blocked?'blocked':'missing'))||{}).reason||elig.blockedBy[0]||'Not eligible')}</div>`:''}
  <details class="ui-mt-2"><summary style="${ink};font-weight:700;font-size:0.84rem;cursor:pointer">Role and requirements${missing+blocked?` (${missing+blocked} you do not meet yet)`:''}</summary>
   ${(detail.involves||detail.contract||detail.shift||detail.nextRung)?`<div class="ui-mt-2"><div style="${lab}">WHAT YOU DO</div><div style="${ink};font-size:0.84rem;padding-top:3px">${esc(detail.involves)}</div><div style="${sub};font-size:0.8rem;padding-top:3px">${esc(detail.contract)} · ${esc(detail.shift)}</div>${detail.nextRung?`<div style="${sub};font-size:0.8rem;padding-top:3px">Next step: ${esc(detail.nextRung.title)}${detail.nextGross ? ', ' + esc(formatMoney(detail.nextGross, S.country)) + ' a month gross' : ''}, after ${detail.nextRung.minExp} year${detail.nextRung.minExp === 1 ? '' : 's'} of experience.</div>`:''}</div>`:''}
   <div class="ui-mt-2"><div style="${lab}">REQUIREMENTS</div>${rows.map(reqRow).join('')}</div>
   ${((detail.benefitChips||[]).length||detail.healthNote)?`<div class="ui-mt-2"><div style="${lab}">BENEFITS</div><div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:5px">${(detail.benefitChips||[]).map(c=>`<div style="flex:1 1 140px;min-width:0;display:flex;gap:8px;align-items:center;border:1.2px solid rgba(20,20,19,0.2);border-radius:10px;background:#F6F0E2;padding:6px 8px">${jobBenefitIcon(c.kind)}<div class="ui-shrink"><div style="${lab};font-size:0.62rem">${esc(c.label.toUpperCase())}</div><div style="${ink};font-size:0.8rem;font-weight:600">${esc(c.value)}</div></div></div>`).join('')}${detail.healthNote?`<div style="flex:1 1 100%;display:flex;gap:8px;align-items:center;border:1.2px solid rgba(20,20,19,0.2);border-radius:10px;background:#F6F0E2;padding:6px 8px">${jobBenefitIcon('health')}<div class="ui-shrink"><div style="${lab};font-size:0.62rem">HEALTH COVER</div><div style="${ink};font-size:0.78rem;font-weight:500">${esc(detail.healthNote)}</div></div></div>`:''}</div></div>`:''}
   ${/* v223 - THE NET LINE OWNS THE TAX FIGURES. A nested "Tax and social insurance" details block repeated
       the same two figures the net line above already prints, and printed them as zeros ("Income tax 0 EGP")
       where the v713 line explains the zero in words. One fact, one owner: the details block is cut. */ ''}
  </details>
  ${elig.eligible?`<div style="margin-top:10px;text-align:right"><button class="btn btn-sm btn-primary" data-action="apply-job" data-idx="${j.origIdx}">Apply</button></div>`:''}
 </details>`;
}

/* ============================================================================
   v2.8 §2 (W1) — the job card's inside information. Every figure comes from
   the game's real systems: the payslip is salaryNetFor (the settlement's
   own arithmetic, so the net on the card IS the net that lands in the
   ledger); the contract is getJobContract (the one leave balance); the
   ladder is getLadderForJob (the same rung/pay formula as the job market);
   performance lives in the dashboard's three views (boss, team, numbers);
   benefits read the same insurance records the Medical tab reads, and
   the pension lives in the market pension section below.
   ========================================================================== */
export function renderPayslipHtml(S, job, cObj, isCit) {
  /* v2.18 W2 — the payslip reads salaryNetFor(S): the settlement's
     own arithmetic (overtime, world-event salary multiplier, tax), so
     the net on this card IS the net in the Finance tab's salary line.
     computePayslip on the contract gross used to disagree in a crisis
     year; it no longer runs here. */
  const slip = salaryNetFor(S);
  const freeBand = slip.taxBands.find(b => b.rate === 0);
  const taxedBands = slip.taxBands.filter(b => b.rate > 0 && b.taxMonthly > 0);
  const homeNote = S.country !== S.homeCountry
    ? `<span>Back home (${esc(getCountry(S.homeCountry).name)}) that net is about <strong>${esc(aboutMoney(Math.round(convertCurrency(slip.net, S.country, S.homeCountry, S.year)), S.homeCountry))}</strong>/mo at the exchange rate used here.</span>`
    : '';
  return `
    <div style="margin-top:10px" data-salary-net="${slip.net}" data-salary-gross="${slip.gross}">
      <strong>Payslip, ${esc(cObj.name)} (${esc(cObj.currency)})</strong>
      <span class="muted"></span>
      <div style="margin-top:6px;font-size:0.86rem">
        ${slip.withheld ? `<div class="text-bad"><strong>No pay this month, kept back.</strong> <span class="muted">Your employer cannot pay you while you have no permission to work in ${esc(cObj.name)}. Fix the visa and pay starts again.</span></div>` : ''}
        ${slip.payFrozen ? `<div class="text-gold ui-mt-1"><strong>No raises.</strong> <span class="muted">${esc(slip.freezeNote)}</span></div>` : ''}
        ${!slip.withheld && slip.salaryMult !== 1 ? `<div class="muted ui-mt-1">${/* v2.29 copy: grammar for one vs several world events; the names are said as one list, not a comma run */ (slip.salaryEventNames || []).length <= 1 ? `Pay is at ${Math.round(slip.salaryMult * 100)}% while ${esc(listPhrase(slip.salaryEventNames))} lasts.` : `Pay is at ${Math.round(slip.salaryMult * 100)}% while these world events last: ${esc(listPhrase(slip.salaryEventNames))}.`}</div>` : ''}
        ${/* v395 PAYSLIP AS A TABLE. DESIGN CALL (mine): the lines are rows with the amount on the right in mono, a rule above the net line. All text and figures are the engine's own. */''}
        <div class="payslip-slip" style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;color:#141413;padding:8px 14px;box-sizing:border-box;max-width:100%;overflow:hidden">
        ${(() => {
          const ink = 'color:#141413', sub = 'color:#524C43';
          const r = (l, v, note, strong) => `<div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:7px 0;border-bottom:1px dotted rgba(20,20,19,0.18)"><div class="ui-shrink"><div style="${ink};font-size:0.84rem;${strong ? 'font-weight:800' : ''}">${l}</div>${note ? `<div style="${sub};font-size:0.76rem;padding-top:1px">${note}</div>` : ''}</div><strong class="figs" style="${ink};white-space:nowrap;font-size:0.9rem">${v}</strong></div>`;
          const taxNote = slip.taxFree ? `No personal income tax in ${esc(cObj.name)}; salaries are not taxed here.`
            : slip.incomeTax <= 0 ? 'No income tax was due this month.'
            : (() => {
              /* THE BANDS ADD TO THE BASE, AND THE BASE ADDS TO THE GROSS.
                 v626 — THE BASE IS THE ENGINE'S OWN FIGURE. This block used to rebuild it as gross less social
                 insurance less the exemption, which is what the 2021+ Egypt path charges on. The generic path, which
                 every Egyptian year before 2021 and every other country's early years use, charges the bands on the
                 whole gross; there the rebuilt base came up short, and the code below stretched the last slice to
                 cover the difference, so the card printed its working and a different answer (1997 Egypt, gross
                 14,800: the last band printed 8,490 where the engine charged 10,118.50, and the printed rates gave
                 3,406.65 against the 3,854 the row showed). slip.taxBase is the base the bands were actually applied
                 to, so it is read, never rebuilt, and no slice is ever moved to fit it. The only rounding left is
                 display rounding, done largest-remainder so the printed slices still add to the printed base and no
                 slice moves more than a pound from the band the engine charged. */
              const exempt = Math.max(0, Math.round(Number(slip.exemptMonthly) || 0));
              const engineBase = Number(slip.taxBase);
              const base = Number.isFinite(engineBase) && engineBase > 0 ? Math.round(engineBase) : Math.round(slip.gross - slip.socialSecurity - exempt);
              const freeExact = freeBand ? (Number(freeBand.taxableMonthly) || 0) : 0;
              const exactSlices = taxedBands.map(b => ({ rate: b.rate, exact: Number(b.taxableMonthly) || 0 }));
              let freeSlice = Math.floor(freeExact);
              const slices = exactSlices.map(b => ({ rate: b.rate, amount: Math.floor(b.exact) }));
              let short = base - (freeSlice + slices.reduce((n, b) => n + b.amount, 0));
              const byFrac = exactSlices.map((b, i) => ({ i, frac: b.exact - Math.floor(b.exact) }))
                .concat([{ i: -1, frac: freeExact - Math.floor(freeExact) }])
                .sort((a, b) => b.frac - a.frac);
              for (let k = 0; short > 0 && k < byFrac.length; k++) {
                if (byFrac[k].i === -1) freeSlice += 1; else slices[byFrac[k].i].amount += 1;
                short--;
              }
              const bandText = slices.map(b => `${Number((b.rate * 100).toFixed(2))}% on ${esc(formatMoney(b.amount, S.country))} a month`).join('; ');
              const freeText = freeSlice > 0 ? `the first ${esc(formatMoney(freeSlice, S.country))} is tax-free; ` : '';
              /* The deductions clause is printed only when they are what the engine took off; where the base is the
                 gross, the sentence says so and names no deductions it did not make. */
              const offBase = base < slip.gross
                ? `: ${esc(formatMoney(slip.gross, S.country))} gross less ${esc(formatMoney(slip.socialSecurity, S.country))} social insurance${exempt > 0 ? (slip.familyRelief != null ? ` less ${esc(formatMoney(exempt, S.country))} of reliefs (10% of pay plus LE 2,000 a year, and the family relief)` : ` less ${esc(formatMoney(exempt, S.country))} exempt`) : ''}. Of that, ${freeText}${bandText}`
                : `. Of that, ${freeText}${bandText}`;
              if (!(base > 0)) return bandText;
              return `Income tax is charged on ${esc(formatMoney(base, S.country))} a month${offBase}`;
            })();
          return r('Base pay', esc(formatMoney(slip.baseGross, S.country)), '')
            + (slip.overtimePay > 0 ? r('Overtime pay', '+' + esc(formatMoney(slip.overtimePay, S.country)), '20 extra hours at the overtime rate') : '')
            + r('Gross paid', esc(formatMoney(slip.gross, S.country)), '', true)
            + r('Income tax', (slip.incomeTax - Math.round(slip.developmentDuty || 0) > 0 ? '-' : '') + esc(formatMoney(slip.incomeTax - Math.round(slip.developmentDuty || 0), S.country)), taxNote)
            + (slip.developmentDuty > 0 ? r('Development duty', '-' + esc(formatMoney(Math.round(slip.developmentDuty), S.country)), `A 2% extra charge on the part of the taxable income above ${esc(formatMoney(1500, S.country))} a month (18,000 a year). It is part of the income tax deducted, shown on its own line.`) : '')
            + r('Social insurance', (slip.socialSecurity > 0 ? '-' : '') + esc(formatMoney(slip.socialSecurity, S.country)), `${(slip.gross > 0 ? slip.socialSecurity / slip.gross * 100 : 0).toFixed(1)}% of gross${S.country === 'usa' ? ', Social Security and Medicare, separate from 401(k)' : ', of which pension ' + esc(formatMoney(slip.pensionContribution, S.country)) + ' a month'}`)
            + (slip.gross - slip.incomeTax - slip.socialSecurity - slip.net !== 0
              ? r('Other deductions', '-' + esc(formatMoney(Math.abs(slip.gross - slip.incomeTax - slip.socialSecurity - slip.net), S.country)), 'Settled against your pay before it reaches your account')
              : '')
            /* v603 — THE CLAUSE PRINTS ONLY WHEN IT IS TRUE. "the gap between gross and net" is exact only when these
               two rows are the whole gap; a settled record whose net carries a deduction the tax rows do not name gets
               an "Other deductions" row instead, and there the gap is larger than the total. Same guard as that row,
               so the two can never disagree. */
            /* v602 — ONE RATE, ONE ROW. The card printed the same ratio twice at two precisions: 16.5% on this row
               (toFixed(1)) and 17% on the net take-home row (Math.round of the same slip.effectiveRate). Two readings of
               one number, so they could disagree and did. The rate prints here, to one decimal, and the net row carries
               the figure and the notes that are not a rate. */
            + r('Total deducted', '-' + esc(formatMoney(slip.incomeTax + slip.socialSecurity, S.country)), `${(((slip.incomeTax + slip.socialSecurity) / Math.max(1, slip.gross)) * 100).toFixed(1)}% of the gross paid${slip.gross - slip.incomeTax - slip.socialSecurity - slip.net === 0 ? ', the gap between gross and net' : ''}`)
            + `<div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:9px 0 5px"><div class="ui-shrink"><div style="${ink};font-weight:800">Net take-home</div><div style="${sub};font-size:0.76rem;padding-top:1px">${[job.workMode === 'overtime' ? 'overtime is on, so this net includes the overtime pay' : '', 'allowances are included in gross'].filter(Boolean).join('; ').replace(/^./, c => c.toUpperCase())}.</div></div><strong class="figs text-good" style="white-space:nowrap;font-size:1.02rem">${esc(formatMoney(slip.net, S.country))}</strong></div>`;
        })()}
        </div>
        ${/* v3 S5a, why the gross itself is what it is: hiring, re-indexes, performance, raises. */ `<details class="cause-block"><summary>Why this pay</summary>${salaryCauseRows(S).map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}</details>`}
        ${homeNote}
        ${slip.employerPension > 0 ? `<div class="muted">Your employer also pays ${esc(formatMoney(slip.employerPension, S.country))}/mo into your pension on top of your gross. Never deducted from you.</div>` : ''}
      </div>
    </div>
  `;
}

function renderJobContractHtml(S, job, cObj) {
  const ct = getJobContract(S);
  if (!ct) return '';
  const eos = computeEndOfService(S);
  const ink = 'color:#141413', sub = 'color:#524C43';
  const gulf = ['sau', 'uae', 'egy'].includes(S.country);
  /* v395 CONTRACT CARD. DESIGN CALLS (mine): labelled rows on a paper card like the Licence card. Wording stays plain; the old
     "Model:" prefix was a dev word and is gone. Every figure is the engine's own. */
  const eosValue = gulf
    ? (eos.eligible ? `${esc(formatMoney(eos.amount, S.country))} after ${eos.yrsServed} completed years. It may be kept back if you leave.` : 'Nothing builds up before 2 full years.')
    : `No lump sum is paid here. Notice is ${ct.notice.noticeMonths} month${ct.notice.noticeMonths === 1 ? '' : 's'}; ${ct.notice.severanceMonths > 0 ? `leaving pay is about ${ct.notice.severanceMonths} month${ct.notice.severanceMonths === 1 ? '' : 's'}` : 'there is no leaving pay yet'}.`;
  const eosNote = gulf ? `<details class="ui-mt-1"><summary style="${sub};font-size:0.78rem;cursor:pointer">How this is worked out</summary><div style="${sub};font-size:0.78rem;padding-top:3px">A simple version; real rules vary by country. Basic pay is taken as 65% of gross pay: 21 days a year for years 1 to 5, then 30. Money kept back becomes a dispute you can take to court; winning is not promised.</div></details>` : '';
  const row = (l, v, note) => `<div style="display:flex;gap:12px;padding:7px 0;border-bottom:1px dotted rgba(20,20,19,0.18)"><div style="flex:0 0 92px;font-size:0.68rem;font-weight:800;letter-spacing:0.06em;${sub};padding-top:2px">${l}</div><div style="min-width:0;font-size:0.84rem;${ink}">${v}${note ? `<div style="${sub};font-size:0.78rem;padding-top:2px">${note}</div>` : ''}</div></div>`;
  const probation = ct.onProbation
    ? `${esc(ct.contractType)}, month ${(Number(job.monthsInRole) || 0) + 1} of ${ct.probationMonths} of trial period at work`
    : `${esc(ct.contractType)}, trial period at work passed`;
  const probNote = ct.onProbation ? 'On trial period at work the employer can end the contract quickly if the work is not up to standard. Pass it and the job is permanent.' : '';
  const leaveNote = `Trips and time off both use these days.${ct.rules && ct.leave.extraDays > 0 ? ` Includes ${ct.leave.extraDays} extra day${ct.leave.extraDays === 1 ? '' : 's'} you negotiated.` : ''} The legal minimum here rises with years in the job.`;
  return `
    <div class="contract-card" style="margin-top:12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%;overflow:hidden">
      <div style="font-weight:800;${ink}">Your contract</div>
      ${row('TYPE', `<strong>${probation}</strong>`, probNote)}
      ${row('NOTICE', `<strong>${ct.notice.noticeMonths} month${ct.notice.noticeMonths === 1 ? '' : 's'}</strong>`, `You work this notice before you leave. ${esc(ct.notice.note)}`)}
      ${row('LEAVE', `<strong>${ct.leave.usedDays} used of ${ct.leave.annualDays} days this year, ${ct.remainingLeave} left</strong>`, leaveNote)}
      ${row('SICK DAYS', `<strong>${ct.rules.sickDaysPaid > 0 ? `${ct.rules.sickDaysPaid} paid days a year` : 'No paid sick days by law here'}</strong>`, ct.rules.sickDaysPaid > 0 ? '' : 'Sick days come out of your leave or go unpaid.')}
      ${row('END OF SERVICE', eosValue, '')}${eosNote ? `<div style="padding:0 0 4px 104px">${eosNote}</div>` : ''}
      ${row('SHIFT', `<strong>${esc(ct.shift)}</strong>`, '')}
      ${row('TEAM', `<strong>${ct.colleagues > 0 ? `${ct.colleagues} colleague${ct.colleagues === 1 ? '' : 's'}` : 'No colleagues yet'}</strong>${ct.manager ? `. Your manager is <strong>${esc(ct.manager)}</strong>` : '. No manager yet'}.`, '')}
    </div>
  `;
}

function renderJobLadderHtml(S, job) {
  const ladder = getLadderForJob(S);
  if (!ladder) return '';
  const next = ladder.next;
  const missing = next ? next.reqs.filter(r => !r.met) : [];
  const ink = 'color:#141413', sub = 'color:#524C43';
  /* v395 CAREER LADDER AS A STEPPER. DESIGN CALL (mine): a vertical line of rungs. Past rungs get a green ring with a check, your rung a filled dot, rungs above an empty ring.
     The requirements for a rung show as small chips (green when met, amber when missing); only the next rung shows them open, the
     rest sit in a "What it takes" fold. Every title, pay and requirement is the engine's own. */
  const curIdx = ladder.rungs.findIndex(r => r.current);
  const node = (state) => {
    const c = state === 'past' ? '#2F6B4F' : state === 'current' ? '#141413' : '#8A8174';
    return `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" style="flex:none"><circle cx="11" cy="11" r="9" fill="${state === 'current' ? c : '#FCF9F2'}" stroke="${c}" stroke-width="1.6"/>${state === 'past' ? `<path d="M6.5 11.5l3 3 6-6.5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : state === 'current' ? '<circle cx="11" cy="11" r="3" fill="#FCF9F2"/>' : ''}</svg>`;
  };
  const chip = q => `<span style="display:inline-block;margin:3px 4px 0 0;padding:2px 8px;border-radius:999px;font-size:0.72rem;font-weight:700;border:1.2px solid ${q.met ? '#2F6B4F' : '#A8741A'};color:${q.met ? '#2F6B4F' : '#8A5E12'}">${esc(q.label)}${q.detail ? `: ${esc(q.detail)}` : ''}</span>`;
  const rung = (r, idx) => {
    const state = r.current ? 'current' : (curIdx >= 0 && idx < curIdx ? 'past' : 'future');
    const isNext = next && r.title === next.title;
    const reqs = r.reqs && r.reqs.length && state !== 'past' && !r.current ? (isNext ? `<div style="padding-top:2px">${r.reqs.map(chip).join('')}</div>` : `<details style="margin-top:2px"><summary style="${sub};font-size:0.76rem;cursor:pointer">What it takes</summary><div>${r.reqs.map(chip).join('')}</div></details>`) : '';
    return `<div style="display:flex;gap:10px;padding:0 0 12px;position:relative">${idx < ladder.rungs.length - 1 ? '<div style="position:absolute;left:10px;top:22px;bottom:0;width:2px;background:rgba(20,20,19,0.18)"></div>' : ''}${node(state)}<div style="min-width:0;flex:1"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><div style="${ink};font-size:0.86rem;font-weight:${r.current ? 800 : 700}">${esc(r.title)}${r.current ? ' <span style="font-size:0.68rem;letter-spacing:0.06em;font-weight:800">your rung</span>' : ''}</div><div class="figs" style="${ink};font-size:0.82rem;white-space:nowrap">${r.current ? esc(formatMoney(job.monthlyGross, S.country)) : esc(formatMoney(r.pay, S.country))}</div></div><div style="${sub};font-size:0.74rem">${r.current ? 'you earn, gross a month' : 'about, gross a month'}</div>${reqs}</div></div>`;
  };
  return `
    <div class="ladder-card" style="margin-top:12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%;overflow:hidden">
      <div style="font-weight:800;${ink}">Career ladder, ${esc(ladder.trackLabel)}</div>
      <div style="${sub};font-size:0.78rem;margin:2px 0 10px">Pay beside each rung is the usual pay. Your rung shows your own pay.</div>
      ${ladder.rungs.map(rung).join('')}
      ${next ? (missing.length
        ? `<div style="${sub};font-size:0.82rem;border-top:1px solid rgba(20,20,19,0.18);padding-top:8px">Next rung: <strong style="${ink}">${esc(next.title)}</strong>. Still missing: ${missing.map(m => esc(m.label)).join('; ')}.</div>`
        : `<div style="${sub};font-size:0.82rem;border-top:1px solid rgba(20,20,19,0.18);padding-top:8px">Next rung: <strong style="${ink}">${esc(next.title)}</strong>. You meet every requirement. <div style="padding-top:6px"><button class="btn btn-primary btn-sm" data-action="job-promote">Apply for ${esc(next.title)}</button></div><div style="padding-top:4px">Applying starts an interview with your manager.</div></div>`)
        : `<div style="${sub};font-size:0.82rem;border-top:1px solid rgba(20,20,19,0.18);padding-top:8px">You are at the top of this ladder. There is no higher rung in ${S.year}.</div>`}
    </div>
  `;
}

function renderJobBenefitsHtml(S, job, slip, cObj) {
  const cover = employerHealthCover(S);
  /* v2.18 W2 — the pension line lived here AND in the career-market
     pension section below; the market section owns it now (the pot,
     the contributions, the opt-out), so this section keeps only the
     medical cover and the perk. The slip argument stays for the call
     signature; the pension numbers are read by the market section. */
  const hospitals = getHospitalsFor(S.country, S.year);
  const privHosp = hospitals.filter(h => h.sector === 'private').slice(0, 2).map(h => h.name).join(', ');
  const industry = (getMergedCareerTracks(S.year)[job.track] || {}).industry || 'general';
  const staffTerms = staffLoanTerms(S);
  /* v395 BENEFITS AS A CARD. DESIGN CALL (mine): three icon rows on the same cream paper as the job card: medical cover (with a chip for
     who pays), private care status, and the staff perk. Every fact is the engine's (employerHealthCover, S.insurance, staffLoanTerms);
     the old "wired" wording in the perk lines is replaced with plain words. Pension stays in its own section. */
  const perk = (industry === 'aviation' || hasStaffTravel(job))
    ? { head: 'Staff travel', body: 'You fly only if a seat is free, at 10% of the fare, so the flight part of a trip costs 90% less.' }
    : job.track === 'teaching'
    ? { head: 'School holidays', body: 'Your leave follows the school calendar. Your leave days are in Contract, above.' }
    : (industry === 'finance' || industry === 'banking' || job.track === 'finance')
    ? { head: 'Staff rates on loans', body: `As bank staff you borrow at ${(staffTerms.staffRate * 100).toFixed(1)}% instead of the usual ${(staffTerms.standardRate * 100).toFixed(1)}%. Take a staff loan under Finance → Banks, deposits and loans, and the loan record carries that rate.` }
    : (industry === 'medicine' || industry === 'nursing' || job.track === 'medicine' || job.track === 'nursing')
    ? { head: 'Staff treatment', body: 'At your own hospital, private specialist treatment costs you about a quarter of the full bill. The Medical tab prices already include that.' }
    : null;
  /* v395: title and chip come from the cover KIND so they can never disagree with the detail line. */
  const medTitle = cover.kind === 'mandatory' ? 'Medical cover through your employer' : (cover.kind === 'nhs' || cover.kind === 'public') ? 'Medical cover from the public system' : cover.kind === 'typical' ? 'Medical cover, not guaranteed' : 'No medical cover from this job';
  const medChip = cover.kind === 'mandatory' ? 'Employer cover' : (cover.kind === 'nhs' || cover.kind === 'public') ? 'Public system' : cover.kind === 'typical' ? 'Not guaranteed' : 'No employer cover';
  const ink = 'color:#141413', sub = 'color:#524C43';
  const ic = (d, c) => `<span aria-hidden="true" style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:${c}"><svg width="19" height="19" viewBox="0 0 24 24"><path d="${d}" fill="rgba(252,249,242,0.16)" stroke="#FCF9F2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  const chip = (t, ok) => `<span style="display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;font-size:0.72rem;font-weight:700;border:1.2px solid ${ok ? '#2F6B4F' : '#8A8174'};color:${ok ? '#2F6B4F' : '#524C43'}">${esc(t)}</span>`;
  const row = (icon, head, body, chips) => `<div style="display:flex;gap:10px;padding:9px 0;border-top:1px solid rgba(20,20,19,0.14)">${icon}<div style="min-width:0;flex:1"><div style="${ink};font-weight:700;font-size:0.86rem">${head}</div>${body ? `<div style="${sub};font-size:0.8rem;line-height:1.35">${body}</div>` : ''}${chips || ''}</div></div>`;
  return `
    <div class="benefits-card" style="margin-top:12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px 2px;box-sizing:border-box;max-width:100%;overflow:hidden">
      ${row(ic('M12 20s-7-4.4-7-10a4 4 0 017-2.4A4 4 0 0119 10c0 5.6-7 10-7 10z', '#B03A2E'), medTitle, esc(cover.detail), chip(medChip, !!cover.covered))}
      ${row(ic('M12 3l7 3v5.5c0 4.2-3 7.7-7 9.5-4-1.8-7-5.3-7-9.5V6l7-3zM9 12l2.2 2.2L15.5 10', '#1F4E6B'), 'Private care', '', chip(S.insurance?.health ? 'Insured' : 'Uninsured', !!S.insurance?.health))}
      ${perk ? row(ic('M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.2 7.2 18.9l1-5.4-4-3.8 5.4-.7L12 4z', '#A8741A'), esc(perk.head), esc(perk.body)) : row(ic('M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.2 7.2 18.9l1-5.4-4-3.8 5.4-.7L12 4z', '#8A8174'), 'Staff perk', 'No staff perk comes with this job.')}
    </div>
  `;
}

/* v2.19 W5 — a second job loss in the same calendar year loses real
   things (the bank's second letter and second payment holiday, the
   second spouse/children/visa conversations) because the merge guards
   hold each reaction to once a year. The guards stay; what changes is
   that the player is told, in plain words, on the Career tab itself —
   not only in the journal. The first loss's mortgage choice is named,
   because that choice still stands. Shown only in the year it happened. */
function renderSecondLossNoteHtml(S) {
  const note = S?.career?.jobLoss?.secondLossNote;
  if (!note || note.year !== S.year || !Array.isArray(note.kinds) || !note.kinds.length) return '';
  const bits = note.kinds.map((k) => SECOND_LOSS_KIND_WORDS[k] || `the ${k} reaction already fired this year`).join('; ');
  const choice = note.mortgageChoice
    ? ` The first time, you ${esc(note.mortgageChoice)}. That choice still stands.`
    : ' The choice you made the first time still stands.';
  return `
    <div class="card" style="border:2px solid var(--brand-crimson);background:rgba(180,35,24,0.10)">
      <div class="section-head">
        <h3 style="color:var(--brand-crimson)">⚠ You Lost Your Job Twice This Year</h3>
        <span class="hud-pill">${esc(String(note.year))}</span>
      </div>
      <div class="muted">
        You lost your job again in ${esc(String(note.year))}, and each of these already happened once this year: ${esc(bits)}.${esc(choice)}
      </div>
    </div>
  `;
}

export function renderWorkTabHtml(S, uiState = {}) {
  ensureExtendedState(S);
  /* v370 — a minor lands on the section they can actually use.
     Design call: under 18 the Job Market section is one honest sentence
     pointing at Part-Time & Cash Gigs, so opening the Career tab on that
     sentence made the whole tab look empty while 33 real gigs sat one tap
     away. The default section is now the gigs for a minor and the Job Market
     for everyone else; the Job Market section keeps its gate sentence
     untouched for anyone who taps back to it. */
  const sub = uiState.workSub || (S.player.age < 18 ? 'gigs' : 'jobs');
  const jailed = isInJail(S); /* deploy 17: the Career tab says so instead of offering work */
  const allJobs = listAvailableJobs(S);
  const allVentures = listAllBusinessVentures(S);

  /* v2.8 §1 (W1) — the 'boards' subtab was only ever the Education stub
     (a card pointing at the other tab). The stub is deleted, so the subtab
     goes with it; school, university, IELTS and boards live on the
     Education tab itself. */
  const nav = renderSubtabs('work', [
    /* Deploy 17 took the counts off while he is inside and the market is closed;
       c31 takes them off everywhere: a tab is a place, not a catalogue number. */
    { id: 'jobs', label: 'Jobs' },
    { id: 'ventures', label: 'Businesses' },
    { id: 'gigs', label: 'Part-time work' }
  ], sub);

  const careerBanner = renderEditorialBannerHtml(pickDynamicBanner(S, 'work', sub), 'Work');
  if (sub === 'ventures') {
    return careerBanner + nav + renderVenturesSubtabHtml(S, uiState, allVentures);
  }
  if (sub === 'gigs') {
    return careerBanner + nav + renderSideGigsSubtabHtml(S, uiState);
  }

  const cObj = getCountry(S.country);
  if (S.player.age < 18) {
    /* Batch42: the part-time age comes from the jobs themselves, the
       same youngest age the Part-time work page names (15, not 16). */
    const youngestPartTimeAge = Math.min(...[...(V1_PARTTIME_JOBS || []), ...(V1_CASH_JOBS || [])]
      .filter(g => (!g.from || S.year >= g.from) && (!g.until || S.year <= g.until))
      .map(g => Number(g.minAge) || 16));
    return `${careerBanner}${nav}<div class="card"><p class="muted">Full-time careers open at age 18 (check Part-time work from age ${youngestPartTimeAge}).</p></div>`;
  }

  /* v2.18 W2 §2 — the Career tab is a desk: the current work, the
     pay, the contract, the next promotion and what it needs, the
     benefits, your standing at work, and what you can do — each in
     its place, none of it twice. What was duplicated before:
     - the boss + performance % in the header, in Performance, and in
       the dashboard (the dashboard owns them now);
     - the pension in Benefits and in the market pension section (the
       market section owns it now);
     - the next rung + Apply button in the ladder and in the actions
       Promotion block (the ladder owns them now);
     - Performance as a whole (attendance / quality / teamwork /
       manager's view) in renderPerformanceHtml and in the dashboard's
       three views (the dashboard owns them now — the function is
       deleted, not just uncalled).
     The sections below are the desk: each carries data-desk once. */
  let currentJobHtml = '';
  if (S.career.employed && S.career.job) {
    const job = S.career.job;
    const isCit = S.legal.citizenships.includes(S.country) || S.legal.residency.kind === 'permanent_resident';
    const slip = salaryNetFor(S);

    currentJobHtml = `
      <div class="card card-elevated">
        <section data-desk="current-work">
          ${renderTheDeskHtml(S) /* v2.18 W2 §2, redrawn W135: the desk's nameplate now carries the role and the firm this heading used to print. */}
          <div class="item-row">
            <div class="item-row-main">
              <span>${esc(cObj.name)} · ${S.career.yearsExperience ? `${S.career.yearsExperience} year${S.career.yearsExperience === 1 ? '' : 's'} of work` : 'no years of work yet'}</span>
            </div>
          </div>
          ${renderEmployerCompanyHtml(S) /* v2.47 — the employer as a real firm, with the cause chain behind its standing */}
          ${renderCareerWorkHtml(S)}
        </section>
        <details class="tap-section" data-panel="jobs-current"><summary><span>My Job · pay, contract, promotion and actions</span><span class="hud-pill">${esc(job.title)} · ${esc(job.employer)} · ${esc(formatMoney(Math.round(job.monthlyGross || 0), S.country))} gross a month</span></summary>
        <section data-desk="pay">
          <details class="tap-section" data-panel="work-pay"><summary><span>Pay</span><span class="hud-pill">${slip.withheld ? 'Kept back this month' : `${esc(formatMoney(slip.net, S.country))} take-home a month`}</span></summary>
          ${renderPayslipHtml(S, job, cObj, isCit)}
          </details>
        </section>
        <section data-desk="contract">
          <details class="tap-section" data-panel="work-contract"><summary><span>Contract</span><span class="hud-pill">${esc(getJobContract(S)?.contractType || 'Your contract')}</span></summary>
          ${renderJobContractHtml(S, job, cObj)}
          </details>
        </section>
        <section data-desk="promotion">
          <details class="tap-section" data-panel="work-promotion"><summary><span>Next promotion</span><span class="hud-pill">${getLadderForJob(S)?.next ? `Next: ${esc(getLadderForJob(S).next.title)}` : 'Top of the ladder'}</span></summary>
          ${renderJobLadderHtml(S, job)}
          </details>
        </section>
        <section data-desk="benefits">
          <details class="tap-section" data-panel="work-benefits"><summary><span>Benefits beyond pay</span><span class="hud-pill">${({ mandatory: 'Employer medical cover', nhs: 'Public medical cover', public: 'Public medical cover', typical: 'Medical cover not promised' })[employerHealthCover(S).kind] || 'No medical cover from this job'}</span></summary>
          ${renderJobBenefitsHtml(S, job, slip, cObj)}
          <div class="muted ui-mt-1">Your pension is under Your standing at work, below.</div>
          </details>
        </section>
        <section data-desk="standing">
          <details class="tap-section" data-panel="work-standing"><summary><span>Your standing at work</span><span class="hud-pill">Rating, pension, mentor</span></summary>
          ${/* v2.15 W2, career market: dashboard (boss, team, numbers), headhunter offer, pension, mentor & rival. */ renderCareerMarketHtml(S)}
          </details>
        </section>
        <section data-desk="actions">
          <details class="tap-section" data-panel="work-actions"><summary><span>What You Can Do</span><span class="hud-pill">Pace, leave, training, asking</span></summary>
          ${renderJobActionsHtml(S, job)}
          </details>
        </section>
        </details>
      </div>
    `;
  }

  /* v2.9 (M5) — when pay is withheld the journal fires once and nothing
     else says so. S.money._salaryWithheldNoted is set in economyEngine
     while the player has no valid work authorisation; it clears the month
     the status is regularised again. */
  const withheldHtml = S.money._salaryWithheldNoted ? `
    <div class="card" style="border:2px solid var(--brand-crimson);background:rgba(180,35,24,0.10)">
      <div class="section-head">
        <h3 style="color:var(--brand-crimson)">⚠ Pay kept back: you are not being paid</h3>
        <span class="hud-pill">Until your papers are fixed</span>
      </div>
      <div class="muted">
        Your employer cannot pay you while you have no permission to work in ${esc(cObj.name)}.
        ${S.career.job ? `Kept back: about <strong>${esc(aboutMoney(S.career.job.monthlyGross, S.country))}</strong> a month (your gross pay).` : 'Your pay is held back this month.'}
        Fix the visa, and pay starts again.
      </div>
    </div>
  ` : '';

  /* v2.38 — the active unemployment-insurance claim, visible on the Career
     tab instead of only inside the month summary. */
  const ub = S.career.unemployment;
  const unemploymentBenefitHtml = ub && ub.monthsLeft > 0 ? `
    <div class="card">
      <div class="section-head">
        <h3>Insurance if you lose your job</h3>
        <span class="hud-pill">${ub.monthsLeft} month${ub.monthsLeft === 1 ? '' : 's'} left</span>
      </div>
      <div class="muted">
        Paying <strong>${esc(formatMoney(ub.monthlyBenefit, S.country))}</strong> a month while you are out of work${ub.lastEmployer ? `, after losing your job at ${esc(ub.lastEmployer)}` : ''} (since ${ub.startedYear}).
        It stops if you take a job, retire, or move to another country. The terms differ by country.
      </div>
    </div>
  ` : '';

  const q = String(uiState.jobQuery || '').trim().toLowerCase();
  /* c38: the board lists what this person can apply for today. Roles they cannot do yet sit behind one button, not between the real ones. */
  const showAll = !!uiState.jobShowAll;
  const openJobs = allJobs.map((j, origIdx) => ({ ...j, origIdx })).filter(j => jobEligibility(S, j).eligible);
  const openIdx = new Set(openJobs.map(j => j.origIdx));
  const filteredJobs = allJobs.map((j, origIdx) => ({ ...j, origIdx })).filter(j => {
    if (!showAll && !openIdx.has(j.origIdx)) return false;
    if (q && !searchHit(`${j.title} ${j.trackLabel} ${j.employer}`, q)) return false;
    return true;
  });

  const trackCount = Object.keys(getMergedCareerTracks(S.year)).length;
  const employerCount = countEmployerNames();
  /* Batch49 audit: a search opened the hiring list and printed every
     matching job flat (20 jobs, 227 visible words). Ten stay in
     sight; the rest fold under one More jobs head with their count
     and net pay range, every listing still on the page. */
  const netPayWords = (jobs) => {
    const nets = jobs.map(j => describeJobOffer(S, j).pay.net);
    const lo = Math.min(...nets), hi = Math.max(...nets);
    return lo === hi ? `net pay ${esc(formatMoney(lo, S.country))} a month` : `net pay ${esc(formatMoney(lo, S.country))}–${esc(formatMoney(hi, S.country))} a month`;
  };
  const moreJobs = filteredJobs.length >= 12 ? filteredJobs.slice(10) : [];
  const jobListHtml = moreJobs.length
    ? filteredJobs.slice(0, 10).map(j => renderMarketListingHtml(S, j)).join('')
      + `<details class="tap-section" data-panel="jobs-more"><summary><span>More jobs (${moreJobs.length})</span><span class="hud-pill">${netPayWords(moreJobs)} · tap to open</span></summary>${moreJobs.map(j => renderMarketListingHtml(S, j)).join('')}</details>`
    : filteredJobs.map(j => renderMarketListingHtml(S, j)).join('');
  return `
    ${careerBanner}
    ${nav}
    ${jailed ? `<div class="card">
      <div class="section-head">
        <h3>In prison</h3>
        <span class="hud-pill">${jailMonthsLeft(S)} month${jailMonthsLeft(S) === 1 ? '' : 's'} left</span>
      </div>
      <p>Inside for ${esc(S.legal.jail.charge || 'the charge')}, until month ${S.legal.jail.untilMonth} of ${S.legal.jail.untilYear}. You cannot work or apply while you are in here.</p>
    </div>` : ''}
    ${withheldHtml}
    ${unemploymentBenefitHtml}
    ${renderSecondLossNoteHtml(S)}
    ${currentJobHtml}
    ${flyingDutyStatus(S).grounded?'<div class="card"><strong>Working on the ground, not flying</strong> <span title="Employer pay estimate." aria-label="Information">ⓘ</span><p>Base pay 50% · Overtime unavailable</p><p>Renew medical & simulator checks</p></div>':''}
    ${!S.career.job&&S.player.age>=statutoryRetirementAge(S.country, S.player.gender, S.year)?`<div class="card"><strong>${S.career.retired?'Retired':'Retirement'}</strong><p>${S.career.retired?(() => { /* v721 THE PENSION LINE PRINTS THE PENSION HE IS PAID. It read retirementIncomePreview,
        which projects from work history and printed 3,600 for a man whose recorded pension is 4,200. The
        recorded monthlyPension is the total; the state part is named in words when it is less than that. */
        const total = Number(S.career.monthlyPension) || 0;
        const statePart = Math.max(0, Math.min(total, Number(S.career.statePensionMonthly) || 0));
        const pot = Math.max(0, total - statePart);
        return 'Next pension: '+esc(formatMoney(total,S.country))+'/mo'+(pot>0?`<br><span class="muted">${esc(formatMoney(statePart,S.country))} from the state and ${esc(formatMoney(pot,S.country))} from your pot</span>`:''); })():(S.country==='usa'?'State pension: age 62 · 40 credits':'Pension depends on work history')}</p>${!S.career.retired?'<button class="btn" data-action="retire">Retire</button>':''}</div>`:''}
    <div class="card">
      <div class="section-head">
        <h3>${jailed ? `Local Job Market, ${esc(cObj.name)}` : `Who is hiring in ${esc(cObj.name)}`}</h3>
        <span class="muted">${jailed ? 'Closed to you' : (showAll ? (allJobs.length ? `${allJobs.length} role${allJobs.length === 1 ? '' : 's'}` : 'No roles listed') : (openJobs.length ? `${openJobs.length} you can apply for today` : 'None you can apply for today'))}</span>
      </div>
      ${S.career.retired && !jailed ? `<p class="muted">You are retired: this board takes nobody back full-time. If you take a post, your pension stops while you work.</p>` : ''}
      ${(() => {
        /* THE APPLICATION LINE SAYS WHAT HAPPENED AFTER IT. Hired is the outcome of the application, not the state of the
           man: read alone it contradicted a header that said he was between jobs. It carries its date and whether he is
           still in that post, from the same employment state the header reads. */
        const a = S.career.lastApplication;
        if (!a) return '';
        const when = `${MONTH_NAMES[(Number(a.month) || 1) - 1] || ''} ${a.year}`.trim();
        const stillThere = a.hired && S.career.employed && S.career.job && S.career.job.employer === a.employer && S.career.job.title === a.title;
        const outcome = a.hired ? `✓ Hired in ${esc(when)}, ${stillThere ? 'still in the post' : 'not in the post now'}` : esc(a.reason);
        return `<p class="muted">Last application: <strong>${esc(a.title)}</strong> at ${esc(a.employer)}, ${outcome}.</p>`;
      })()}
      ${jailed ? '' : `<div class="catalog-filter-bar">
        <input type="search" class="filter-input" data-filter="jobQuery" placeholder="Job, track or firm" value="${esc(uiState.jobQuery || '')}">
        ${(showAll || allJobs.length > openJobs.length) && !S.career.retired ? `<button type="button" class="btn btn-sm ${showAll ? 'btn-navy' : ''}" data-action="toggle-job-qual">${showAll ? 'Only roles open to me' : `Also show ${allJobs.length - openJobs.length} I cannot do yet`}</button>` : ''}
      </div>`}
      ${/* v223 - THE MARKET HEADER WAS A FALSE SUMMARY. The v2.18 purge printed one
           "Annual leave: 21 days · Sick leave: 90 paid days · Medical insurance: ..." line
           above the market as if the figures were the same for every job, but the engine
           gives each job its own: pension follows the salary and annual leave rises with
           years on the track. Each card's BENEFITS chips print the real figures, so the
           header line goes. */ ''}
      ${jailed ? '<p class="muted">No listings while you are inside.</p>' : !filteredJobs.length ? (uiState.jobQuery ? (() => { /* Batch44 audit: the search reads only roles open to you, so a search for surgeon said no jobs while matching roles sat behind the cannot-do-yet button. Name them; the button still opens them. */ const lockedMatches = showAll ? 0 : allJobs.filter((j, i) => !openIdx.has(i) && searchHit(`${j.title} ${j.trackLabel} ${j.employer}`, q)).length; return `<p class="muted">No jobs listed for that search.${lockedMatches ? ` ${lockedMatches} matching role${lockedMatches === 1 ? ' is' : 's are'} in the ${allJobs.length - openJobs.length} you cannot do yet.` : ''}</p>`; })() : '') : `<details class="tap-section" data-panel="jobs-hiring"${uiState.jobQuery ? ' open' : ''}><summary><span>See the ${filteredJobs.length} job${filteredJobs.length === 1 ? '' : 's'} listed</span><span class="hud-pill">${netPayWords(filteredJobs)}</span></summary>${jobListHtml}</details>`}
    </div>
  `;
}

function renderEduAndLicensingHtml(S) {
  const cObj = getCountry(S.country);
  const edu = S.education;
  const mil = S.legal.military;
  const association = associationQuote(S);

  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h3>${icon('graduation', 18)} Certificates${mil.applicable?' &amp; service':''}</h3>
        <span class="hud-pill">${esc(({graduated_high:'Secondary complete',high:'Secondary school',middle:'Middle school',primary:'Primary school',infancy:(S.player.age>=18?'No degree yet':'Early years'),completed:'Studies completed',university:'At university'})[edu.stage]||edu.stage)}</span>
      </div>
      ${/* v2.7, the Academic Record line lived here AND in the Education
             tab's own top card: it rendered twice. The top card owns it now;
             this card keeps only degrees, conscription, syndicate and
             postgrad, each section exactly once. */''}
      ${mil.applicable ? `
        <div class="item-row">
          <div class="item-row-main">
            <strong>National Military Service</strong>
            <span>Status: ${esc(studentDefermentLapsed(S) ? (edu.degrees.length > 0 ? 'put off while you studied, that ended with your degree' : 'put off while you studied, that ended at 28')
              : ({ deferred_minor: S.player.age > 18 ? 'your name is on the list, not yet called up' : 'put off while you are under 18',
                   deferred_student: 'put off while you study', liable: 'your name is on the list, not yet called up',
                   active_duty: 'serving now', completed: 'service finished', exempt: (mil.exemptionReason === 'pre_law_cohort' || S.country === 'uae') ? 'exempt' : 'free of service, excused' })[mil.status] || mil.status.replace(/_/g, ' '))}${mil.exemptionReason ? (() => { const r = mil.exemptionReason === 'pre_law_cohort' ? 'born before the service law' : mil.exemptionReason; return r.includes('(') ? `: ${esc(r)}` : ` (${esc(r)})`; })() : ''}${mil.monthsRemaining > 0 ? ` · ${mil.monthsRemaining} month${mil.monthsRemaining === 1 ? '' : 's'} left` : ''}</span>
          </div>
          <span class="hud-pill">${mil.travelPermitted ? 'You may travel' : 'You may not travel yet'}</span>
        </div>
      ` : ''}

      ${edu.degrees.length > 0 ? `
        ${/* v401 DESIGN CALL (mine): the loose button row sits in one cream card with a heading; buttons, fees and lock lines are unchanged. */ ''}
        <div class="exam-card" style="margin:12px 0 4px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;color:#141413;padding:12px 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;box-sizing:border-box;max-width:100%">
          <div style="width:100%;font-weight:800;font-size:0.95rem;color:#141413">Professional association and further study</div>
          ${association.registered ? `<button class="btn btn-sm" data-action="register-syndicate" disabled>✓ ${esc(association.name)}</button>`
            : association.ok ? `<button class="btn btn-sm btn-primary" data-action="register-syndicate">Join professional association <span class="ui-nowrap">· ${esc(formatMoney(association.fee,S.country))}</span></button>`
            : `<span class="muted">${esc(association.lock)}</span>`}
          ${S.postgrad?.active ? `<span class="hud-pill">Studying ${esc(S.postgrad.active.label)} (${S.postgrad.active.monthsLeft}m left)</span>` : `
            <button class="btn btn-sm" data-action="enroll-postgrad" data-tier="masters_mba" ${S.postgrad?.completed?.some(p => p.tier === 'masters_mba') || S.education.university || S.money.cash<Math.round(convertCurrency(6200,'usa',S.country,S.year)) ? 'disabled' : ''}>
              ${S.postgrad?.completed?.some(p => p.tier === 'masters_mba') ? '✓ Holds MSc/MBA' : `2-year master’s · ${esc(formatMoney(Math.round(convertCurrency(6200,'usa',S.country,S.year)),S.country))} paid at the start`}
            </button>
            <button class="btn btn-sm" data-action="enroll-postgrad" data-tier="fellowship_phd" ${S.postgrad?.completed?.some(p => p.tier === 'fellowship_phd') || S.education.university || !S.postgrad?.completed?.some(p=>p.tier==='masters_mba') || S.money.cash<Math.round(convertCurrency(8500,'usa',S.country,S.year)) ? 'disabled' : ''}>
              ${S.postgrad?.completed?.some(p => p.tier === 'fellowship_phd') ? '✓ Holds Fellowship/PhD' : `3-year doctorate · ${esc(formatMoney(Math.round(convertCurrency(8500,'usa',S.country,S.year)),S.country))} paid at the start`}
            </button>${S.postgrad?.completed?.some(p=>p.tier==='masters_mba')?lockReason('Master’s already completed'):S.education.university?lockReason('Finish or withdraw from the current course first'):S.money.cash<Math.round(convertCurrency(6200,'usa',S.country,S.year))?lockReason('Not enough cash for the master’s fees',`Need ${esc(formatMoney(Math.round(convertCurrency(6200,'usa',S.country,S.year))-S.money.cash,S.country))} more`):''}
            ${S.postgrad?.completed?.some(p=>p.tier==='fellowship_phd')?lockReason('Doctorate already completed'):S.education.university?lockReason('Finish or withdraw from the current course first'):!S.postgrad?.completed?.some(p=>p.tier==='masters_mba')?lockReason('Complete a master’s first'):S.money.cash<Math.round(convertCurrency(8500,'usa',S.country,S.year))?lockReason('Not enough cash for the doctorate fees',`Need ${esc(formatMoney(Math.round(convertCurrency(8500,'usa',S.country,S.year))-S.money.cash,S.country))} more`):''}
          ${(!S.postgrad?.active&&!S.education.university)?['masters_mba','fellowship_phd'].filter(tr=>!S.postgrad?.completed?.some(p=>p.tier===tr)&&(tr==='masters_mba'||S.postgrad?.completed?.some(p=>p.tier==='masters_mba'))&&postgradParentsCanPay(S,tr)).map(tr=>`<button class="btn btn-sm" data-action="enroll-postgrad" data-tier="${tr}" data-funding="family">Parents pay: ${tr==='masters_mba'?'master’s':'doctorate'} · ${esc(formatMoney(postgradFee(S,tr),S.country))}</button>`).join(''):''}
          ${(!S.postgrad?.active&&!S.education.university&&S.education.degrees.length&&S.player.age>=18&&!S.money.loans.some(l=>l.narrativeKind==='student'))?['masters_mba','fellowship_phd'].filter(tr=>!S.postgrad?.completed?.some(p=>p.tier===tr)&&(tr==='masters_mba'||S.postgrad?.completed?.some(p=>p.tier==='masters_mba'))).map(tr=>`<button class="btn btn-sm" data-action="enroll-postgrad" data-tier="${tr}" data-funding="loan">Student loan: ${tr==='masters_mba'?'master’s':'doctorate'} · ${esc(formatMoney(postgradFee(S,tr),S.country))} at 6%, 60 payments after you finish</button>`).join(''):''}
          `}
          ${(!S.postgrad?.active&&!S.education.university&&postgradScholarshipAward(S))?['masters_mba','fellowship_phd'].filter(tr=>!S.postgrad?.completed?.some(p=>p.tier===tr)&&(tr==='masters_mba'||S.postgrad?.completed?.some(p=>p.tier==='masters_mba'))).map(tr=>`<button class="btn btn-sm btn-primary" data-action="enroll-postgrad" data-tier="${tr}" data-funding="scholarship">${esc(postgradScholarshipAward(S).name)} pays: ${tr==='masters_mba'?'master’s':'doctorate'}</button>`).join(''):''}
          <p class="muted">Fees are paid once, by you or your parents. Finishing can lift your pay.</p>
        </div>
      ` : ''}
    </div>

    ${S.player.age >= 17 ? `
      <div class="card">
        <details class="tap-section" data-panel="edu-language-exams"><summary><span>Language exams</span><span class="hud-pill">${LANGUAGE_EXAMS.length} exam${LANGUAGE_EXAMS.length === 1 ? '' : 's'}</span></summary>
        <p class="muted">For visas, study and work abroad.</p>
        ${LANGUAGE_EXAMS.map(ex => {
          const fee = languageExamFeeLocal(ex, S);
          const label = languageExamLabel(ex, S.year);
          const lang = languageExamLang(ex, S.year);
          const held=hasCurrentLanguage(S,new RegExp(lang.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
          const attempted=S.credentials.examAttempts?.[`language_${ex.id}`]===S.year*12+S.month;
          /* Era name, level and fee from professionalLicences.js; no
             live button that leads to a refusal. */
          const eraLock = languageExamLock(S, ex);
          const lock = held ? null
            : eraLock ? `Not in ${S.year}. This exam starts in ${ex.availableFrom}`
            : attempted?'Already sat this exam this month':(S.money.cash || 0) < fee ? `Needs ${formatMoney(fee, S.country)}, ${cashHoldWords(S.money.cash, S.country)}` : null;
          const certStatus = languageCertStatus(S, ex.id);
          return examCardHtml({
            title: label, facts: `Proves your ${esc(lang)}${certStatus ? `. ${esc(certStatus.warning)}` : ''}`,
            figs: [...(held || lock ? [['FEE', `<span class="figs ui-ink">${esc(formatMoney(fee, S.country))}</span>`]] : []), ['LASTS', ex.validityYears >= 50 ? 'Never ends' : `${ex.validityYears} years`]],
            reqs: held ? [] : [{ met: (S.money.cash || 0) >= fee, text: 'Fee in cash' }, { met: !attempted, text: attempted ? 'Already sat this month' : 'Not sat this month' }],
            held, heldText: 'PASSED', lock,
            btn: held || lock ? '' : `<button class="btn btn-sm btn-primary" data-action="sit-exam" data-kind="language" data-id="${ex.id}">Sit ${esc(label)} <span class="ui-nowrap">· ${esc(formatMoney(fee, S.country))}</span></button>`,
          });
        }).join('')}
        </details>
      </div>

      <div class="card">
        ${(() => {
          /* Batch20: named licences plus the generic recognition
             licence for a foreign degree in this country, where no
             named row exists. The card shows the step the player is
             on — papers, exam, supervised practice — and the fee
             for that step, the same record the engine reads. */
          const generic = ['medicine','dentistry','pharmacy','nursing','veterinary','physiotherapy','law']
            .map(d => practiceLicenceFor(S.country, d))
            .filter(lic => lic && lic.generic && (S.education.degrees || []).includes(lic.reqDegree)
              && (recognitionState(S, lic).needed || S.credentials.licenses.includes(lic.id)));
          const pilot = pilotLicenceFor(S.country);
          const rows = [...PROFESSIONAL_LICENSES.filter(lic => !lic.availableFrom || S.year >= lic.availableFrom), ...generic, ...(pilot ? [pilot] : [])];
          return `<details class="tap-section" data-panel="edu-licences"><summary><span>Professional licences</span><span class="hud-pill">${rows.length} licence${rows.length === 1 ? '' : 's'}</span></summary><p class="muted">A licence is for the country named. It does not let you work everywhere.</p>` + rows.map(lic => {
          const label = licenceLabel(lic, S);
          const held = S.credentials.licenses.includes(lic.id);
          const tier1 = lic.id === 'lic_uae_dha' && uaeTier1Exempt(S);
          const recog = held ? { needed: false, stage: 'done', lock: null } : recognitionState(S, lic);
          const examFee = licenceFeeLocal(lic, S);
          const fee = recog.needed && recog.stage === 'none' ? recognitionPapersFeeLocal(S, lic) : examFee;
          const stepWord = recog.needed && recog.stage === 'none' ? 'Start papers check'
            : recog.needed && recog.stage === 'supervised' ? 'Supervised practice'
            : recog.needed && recog.stage === 'papers' ? 'Papers check running' : 'Sit';
          const engineLock = held ? null : licenceLock(S, lic);
          const lock = held ? null
            : engineLock ? engineLock
            : recog.lock && recog.stage !== 'none' ? recog.lock
            : S.credentials.examAttempts?.[`board_${lic.id}`]===S.year*12+S.month && recog.stage !== 'none' ? 'Already sat this licence this month'
            : (S.money.cash || 0) < fee ? `Needs ${formatMoney(fee, S.country)}, ${cashHoldWords(S.money.cash, S.country)}`
            : null;
          const reqs = held ? [] : [
            { met: !engineLock, text: engineLock || (recog.needed ? recog.lock : 'You meet the rules') },
            { met: (S.money.cash || 0) >= fee, text: 'Fee in cash' },
          ];
          return examCardHtml({
            title: label, facts: `${esc(licenceNeedText(S, lic))}${tier1 ? ' Your UK or US licence means no exam here.' : ''}${held && !licenceCountsHere(S, lic) ? ` You hold this, but it does not let you practise in ${esc(countryNameInSentence(S.country))}: a licence counts only in its own country.` : ''}`,
            figs: held || lock ? [['FEE', `<span class="figs ui-ink">${esc(formatMoney(fee, S.country))}</span>`]] : [],
            reqs, held, heldText: 'YOU HOLD THIS', lock,
            btn: held || lock ? '' : `<button class="btn btn-sm btn-primary" data-action="sit-exam" data-kind="board" data-id="${lic.id}">${stepWord} ${esc(label)} <span class="ui-nowrap">· ${esc(formatMoney(fee, S.country))}</span></button>`,
          });
          }).join('') + `</details>`;
        })()}
      </div>
    ` : ''}
  `;
}

/* Batch12: branch manager hiring lives in renderBranchesHtml itself;
   the uncalled fix-up that used to sit here is deleted (named removal). */
/* v532 — THE STANDARD FOR EVERY BUSINESS SCREEN, and it is a rule, not a preference: every line either tells him something
   about his own money, his own hours, or what happens next, or it is deleted. No rule paragraphs repeated under each item, no
   stat that he cannot act on, no two screens disagreeing about the same figure (one function owns each one), and no pill that
   says a different stage from the body under it. A move that re-prices a shop is previewed with its before and after numbers
   and confirmed, never taken on one tap.

   v2.11 W1 — Ventures sub-tab, rewritten for multiple businesses.
   The list is NEVER hidden while a business is active (Verdant's
   Hustle tab hides the whole list — not copied). Every business shows
   its name/type/level/mode, its full P&L table (revenue, rent, wages,
   other, tax, net), its last-12-months history, its run ops with cost /
   effect / availability, and the portfolio totals. A business losing
   money shows red numbers, a warning and a choice (expand/invest,
   Team Bonus to cut costs, or exit & sell). The launch list shows
   every venture with its TRUE monthly cost, its era availability and
   every lock reason — never a launch button on a locked option. */
/* v554 — THE BUSINESS DESK. The whole business side is rebuilt around one idea: a business is a place you run, so you
   read it like a place. A portfolio of rows, one business at a time, and a row of tabs where each tab is one job.
   Every screen lives in ui/businessScreens.js; this function only decides which screen is on and keeps the three desk
   tabs (Portfolio, Start, Buy) that sit above all of them.
   The old card is gone: no collapsed seven-section operating menu, no "everything else" door, no per-card paragraph.
   The deep desks it held (operating, hiring, manager, premises, brand, loans, decisions, contracts, lots, risk,
   competitors, customers, equipment, succession) are each one screen under More, in the same new chrome. */
function renderVenturesSubtabHtml(S, uiState, allVentures) {
  /* v766 - THE SCREEN DOES NOT MIGRATE. This normalised every business as it drew the list, so rendering wrote to the save. Load
     migrates (gameLoop) and creation normalises (normalizeBusiness); the screen reads what is stored. */
  const businesses = S.career.businesses || [];
  const desk = uiState.bizDesk || 'owned';
  const portfolioBusinesses = businesses.filter(b => b && !b.isBranch && !b.dead);
  const selectedBusiness = portfolioBusinesses.find(b => b.id === uiState.bizCompany) || portfolioBusinesses[0];
  /* One list, one sum: the rows are every business the portfolio total counts — a venture, a staged company and each
     branch — parent first and its branches under it. */
  const listedBusinesses = (() => {
    const out = [];
    for (const b of portfolioBusinesses) {
      if (!b || b.dead) continue;
      out.push(b);
      for (const br of listBranches(S, b)) if (br && !br.dead) out.push(br);
    }
    for (const b of businesses) if (b && b.isBranch && !b.dead && !out.includes(b)) out.push(b);
    return out;
  })();
  const view = uiState.bizView || 'list';
  const area = uiState.bizTab || 'overview';
  /* A BRANCH IS ONLY ON WHEN THE SCREEN SAYS SO. biz-tab moves the view to 'detail' and leaves bizCompany and bizBranch
     alone, so the branch a player last opened outlives the visit: pressing a parent's tab afterwards would land back on
     the branch. Opening a business fresh ('home') is not a branch visit, so the branch in flight is dropped there. */
  const branchInFlight = (businesses || []).find(b => b && b.id === uiState.bizBranch && b.isBranch)
    || (selectedBusiness ? listBranches(S, selectedBusiness).find(b => b.id === uiState.bizBranch) : null);
  if (view === 'home' && branchInFlight && uiState.bizCompany !== branchInFlight.id) uiState.bizBranch = null;
  const branchRecord = uiState.bizBranch ? branchInFlight : null;
  const q = String(uiState.bizQuery || '').trim().toLowerCase();
  /* v554 — every venture is on the Start screen. The old list hid the twelve plain ventures (cafe, restaurant, retail,
     pharmacy, clinic, logistics, academy, software studio, agency, factory, construction, farm) in favour of the staged
     companies that took their names, which left the only one a new player can run from month one as the one he could not
     see. Both doors now, split by kind in the screen itself. */
  const startVentures = allVentures;
  const filtered = startVentures.filter(b => (!uiState.bizSector || uiState.bizSector === 'all' || businessSector(b) === uiState.bizSector) && (!q || searchHit(b.label, q) || searchHit(b.desc || '', q)));
  const sector = uiState.bizSector || 'all';

  /* Opening or buying a business is an adult contract. A minor who owns
     none gets one plain line, not Start/Buy doors. */
  if (S.player.age < 18 && !portfolioBusinesses.length) {
    /* Batch42: part-time work is only open now when the youngest job
       is; a younger child is told the age it opens, not sent to a
       page that turns him away. */
    const youngestPartTimeAge = Math.min(...[...(V1_PARTTIME_JOBS || []), ...(V1_CASH_JOBS || [])]
      .filter(g => (!g.from || S.year >= g.from) && (!g.until || S.year <= g.until))
      .map(g => Number(g.minAge) || 16));
    const partTimeLine = S.player.age >= youngestPartTimeAge
      ? 'Part-time work is open to you now.'
      : `Part-time work opens at ${youngestPartTimeAge}.`;
    return `<div class="card"><h3>Businesses</h3><p class="muted">You can open or buy a business from age 18. You are ${S.player.age}. ${partTimeLine}</p></div>`;
  }
  const deskBar = `<div class="bd-deskbar">${[['owned','Businesses'],['start','Start'],['buy','Buy']].map(([id,label]) =>
    `<button class="${desk === id ? 'active' : ''}" aria-pressed="${desk === id}" data-action="biz-desk" data-desk="${id}">${label}</button>`).join('')}</div>`;

  let body;
  if (desk === 'start') {
    body = `<div class="bd-search"><input type="search" class="filter-input" data-filter="bizQuery" placeholder="Search ${startVentures.length} businesses" value="${esc(uiState.bizQuery || '')}"></div>
      <div class="bd-chips">${[['all','All'],['food','Food'],['retail','Retail'],['tech','Tech'],['health','Health'],['services','Services']].map(([id,label]) =>
        `<button class="${sector === id ? 'active' : ''}" data-action="biz-sector" data-sector="${id}">${label}</button>`).join('')}</div>
      ${renderStartScreen(S, filtered, uiState)}`;
  } else if (desk === 'buy') {
    body = `<div class="bd">${renderForSaleHtml(S)}</div>`;
  } else if (view === 'plan' && uiState.bizPlan) {
    body = renderLaunchScreen(S, allVentures.find(b => b.id === uiState.bizPlan) || { id: uiState.bizPlan, label: 'This business' }, uiState);
  } else if (view === 'branch' || (view === 'detail' && branchRecord)) {
    /* A BRANCH OPENS BY ITS OWN ID, AND ITS TABS STAY ON THE BRANCH. The row carries the branch's own id; pressing a tab
       inside it moves the view to 'detail' without touching which business is on, and the branch record is still the one
       in uiState.bizBranch, so Money, Team and Places read the branch instead of falling back to its parent. */
    const parent = branchRecord ? (portfolioBusinesses.find(b => b.id === branchRecord.parentBusinessId) || null) : null;
    body = branchRecord ? renderBranchScreen(S, parent, branchRecord, area) : renderBusinessesScreen(S, listedBusinesses);
  } else if ((view === 'home' || view === 'detail') && selectedBusiness) {
    body = renderBusinessWorkspace(S, selectedBusiness, area);
  } else {
    body = renderBusinessesScreen(S, listedBusinesses);
  }

  return `<div class="bd-desk">${deskBar}${body}</div>`;
}

/* v2.8 §4 — the gigs tab is a real system now, not a list of buttons. Every
   gig shows what the work is, who pays, how much (and per hour), how many
   hours, when, every requirement with met / not-met and the reason, every
   risk, and the reputation built on that gig so far. Gigs that did not exist
   in this year are not shown. Buttons are live only when evaluateGig says
   the gig can be taken; otherwise the plain lock reason is shown (same
   evaluator the take function enforces, so the tab never promises what the
   handler refuses). */
function renderSideGigsSubtabHtml(S, uiState = {}) {
  const onStudentVisa = S.legal.residency.kind === 'student_visa';
  const workedThisMonth = !!S.cooldowns[`side_gig_${S.year}_${S.month}`];
  const eraMatch = (g) => (!g.from || S.year >= g.from) && (!g.until || S.year <= g.until);
  const ptCount = (V1_PARTTIME_JOBS || []).filter(eraMatch).length;
  const cashCount = (V1_CASH_JOBS || []).filter(eraMatch).length;

  /* v2.19 W5 — the risk lines come from the player's SHARED situation
     (employed, hours, cash work), so the same warning printed on every
     single row: "Your manager may hear..." 47 times on one tab. The
     warnings stay — they are the risk, stated before the player takes
     a gig — but a warning that applies to more than one gig is stated
     ONCE, above the card (for every gig, or named with the gigs it
     applies to), and each row keeps only the risks that belong to
     that gig alone. */
  const riskGroups = (evs) => {
    const map = new Map(); // risk line -> [gig labels carrying it]
    for (const ev of evs) for (const r of ev.risks) {
      if (!map.has(r)) map.set(r, []);
      map.get(r).push(gigShownLabel(S, ev.label));
    }
    return map;
  };
  const groupedRisksHtml = evs => {
    const risks=[...riskGroups(evs).keys()];
    return risks.length?`<details class="muted" style="margin:6px 0"><summary>Time &amp; work risks</summary>${risks.map(r=>`<p>${esc(r)}</p>`).join('')}</details>`:'';
  };
  const sharedRiskSet = (evs) => new Set([...riskGroups(evs).entries()].filter(([, labels]) => labels.length > 1).map(([r]) => r));
  const gigRow = (ev, kind, shared) => {
    const hourly = Math.round(ev.pay / Math.max(1, ev.hoursPerWeek * 4.33));
    const payLine = kind === 'cash'
      ? `Pay: <strong class="figs">${esc(formatMoney(ev.pay, S.country))}</strong>/month, ${8} days at about ${esc(aboutMoney(Math.round(ev.pay / 8), S.country))}/day, cash in hand (about ${esc(aboutMoney(hourly, S.country))}/hour)`
      : `Pay: <strong class="figs">${esc(formatMoney(ev.pay, S.country))}</strong>/month, about ${esc(aboutMoney(hourly, S.country))}/hour`;
    const repLine = ev.monthsWorked > 0
      ? `<span>Worked ${ev.monthsWorked} month${ev.monthsWorked > 1 ? 's' : ''} · reputation ${ev.reputation}/100${ev.complaints ? ` · ${ev.complaints} complaint${ev.complaints > 1 ? 's' : ''}` : ''}</span>`
      : '';
    /* v379 - DESIGN CALL (mine, unsourced; parent-approved): a gig locked ONLY by
       age drops its repeated "You are 17 - this gig needs 18+" pill. The row is
       dimmed and one note above the list says when the dimmed gigs open. The
       ages come from each gig's own recorded minimum; every gig, requirement
       and number stays, and the Requirements list still shows the reason. */
    const ageLock = !ev.available && /^You are \d+: this gig needs \d+\+$/.test(String(ev.lockReason || ''));
    const btn = (ageLock || (!ev.available && ev.lockReason)) ? '' : !ev.available
      ? `<span class="hud-pill" style="white-space:normal;overflow-wrap:anywhere;max-width:100%">${esc(ev.lockReason)}</span>`
      : workedThisMonth
        ? `<span class="hud-pill">Worked this month</span>`
        : `<button class="btn btn-sm ${kind === 'parttime' ? 'btn-primary' : ''}" data-action="side-gig" data-kind="${kind}" data-idx="${ev.idx}">${kind === 'parttime' ? 'Work this gig for the month' : 'Work for cash'}</button>`;
    const ownRisks = ev.risks.filter((r) => !shared.has(r));
    /* v397 GIG CARD. DESIGN CALL (mine): the same cream paper card as the job listing: a tile picked from the gig's own words, title, who
       and when, three figures (pay a month, hours a week, about per hour), a status chip, requirement rows with icons and colour states
       (met green, unmet red), the gig's own risks as an amber row, then the button. Every number and sentence is the engine's. The age-lock
       dim rule (.gig-age-locked > .item-row-main) is kept. */
    /* v398 REGION NAMES. DESIGN CALL (mine, from common knowledge, no source fetched): the data names Talabat and Careem, which are
       Gulf and Egypt apps. Outside that region the label uses the local equivalent: DoorDash (USA, Canada), Deliveroo (UK), a plain "food delivery
       app" elsewhere; rides: Uber and Lyft in USA and Canada, Uber elsewhere. The engine's pay and rules are untouched, this is the shown name only. */
    const shownLabel = gigShownLabel(S, ev.label);
    const ink = 'color:#141413', sub = 'color:#524C43', lab = `font-size:0.68rem;font-weight:800;letter-spacing:0.06em;${sub}`;
    const ageMatch = /^You are \d+: this gig needs (\d+)\+$/.exec(String(ev.lockReason || ''));
    const chipOf = (t, c) => `<span style="flex:none;padding:3px 9px;border-radius:999px;font-size:0.68rem;font-weight:800;letter-spacing:0.06em;border:1.4px solid ${c};color:${c};white-space:nowrap">${esc(t)}</span>`;
    const status = ev.available ? (workedThisMonth ? chipOf('WORKED', '#524C43') : chipOf('OPEN', '#2F6B4F')) : ageMatch ? chipOf(`AT ${ageMatch[1]}`, '#8A5E12') : chipOf('LOCKED', '#B03A2E');
    const reqs = ev.requirements.map(r => `<div style="display:flex;gap:9px;align-items:flex-start;padding:6px 0;border-top:1px solid rgba(20,20,19,0.12)">${jobReqIcon(r.met ? 'met' : 'blocked')}<div class="ui-shrink"><div style="${ink};font-weight:700;font-size:0.82rem">${esc(r.label)}</div><div style="${sub};font-size:0.76rem">${esc(r.reason)}</div></div></div>`).join('');
    const fig = (l, v) => `<div><div style="${lab}">${l}</div><div class="figs" style="${ink};font-weight:800;font-size:1.02rem">${v}</div></div>`;
    /* Batch18: one-line card first — name, pay, hours, status — tap opens
       the full gig card with its button. Same pay, same rules. */
    return `
      <details class="item-row gig-card${ageLock ? ' gig-age-locked' : ''}" data-panel="gig-${kind}-${ev.idx}" style="display:block;margin:10px 0;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%">
        <summary class="tap-head">
            <span style="display:flex;gap:10px;align-items:flex-start;min-width:0">${gigIconHtml(shownLabel, 40)}<span class="ui-shrink"><span style="${ink};font-weight:800;font-size:0.95rem;line-height:1.2">${esc(shownLabel)}</span><br><span style="${sub};font-size:0.78rem;line-height:1.35"><strong class="figs">${esc(formatMoney(ev.pay, S.country))}</strong>/mo · ${ev.hoursPerWeek} h/wk</span></span></span>
            ${status}
        </summary>
        <div class="item-row-main ui-block">
          <div style="${sub};font-size:0.78rem;line-height:1.35">${esc(ev.payer)} · ${esc(ev.when)}</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px 0;margin-top:8px;border-top:1px solid rgba(20,20,19,0.14);border-bottom:1px solid rgba(20,20,19,0.14)">
            ${fig(kind === 'cash' ? 'CASH / MO' : 'PAY / MO', esc(formatMoney(ev.pay, S.country)))}${fig('HOURS / WK', String(ev.hoursPerWeek))}${fig('ABOUT / HR', esc(aboutMoney(hourly, S.country)))}
          </div>
          ${!ev.available && ev.lockReason && !ageLock ? `<div style="${ink};font-size:0.8rem;font-weight:700;padding-top:8px">${esc(ev.lockReason)}</div>` : ''}
          ${kind === 'cash' ? `<div style="${sub};font-size:0.78rem;padding-top:6px">8 days at about ${esc(aboutMoney(Math.round(ev.pay / 8), S.country))} a day, cash in hand.</div>` : ''}
          <details class="ui-mt-2"><summary style="${ink};font-weight:700;font-size:0.84rem;cursor:pointer">What it needs</summary>${reqs}</details>
          ${ownRisks.length ? `<div class="gig-own-risk" style="margin-top:8px;display:flex;gap:9px;align-items:flex-start">${jobReqIcon('missing')}<div style="${sub}">${ownRisks.map(r => `<div>${esc(r)}</div>`).join('')}</div></div>` : ''}
          ${ev.monthsWorked > 0 ? `<div style="${sub};font-size:0.78rem;padding-top:8px">Worked ${ev.monthsWorked} month${ev.monthsWorked > 1 ? 's' : ''} · reputation ${ev.reputation}/100${ev.complaints ? ` · ${ev.complaints} complaint${ev.complaints > 1 ? 's' : ''}` : ''}</div>` : ''}
        </div>
        ${btn ? `<div style="padding-top:10px;text-align:right">${btn}</div>` : ''}
      </details>
    `;
  };
  const ageNote = (evs) => {
    const ages = [...new Set(evs.filter((e) => !e.available).map((e) => /^You are \d+: this gig needs (\d+)\+$/.exec(String(e.lockReason || ''))).filter(Boolean).map((m) => Number(m[1])))].sort((a, b) => a - b);
    if (!ages.length) return '';
    return `<p class="muted gig-age-note">Dimmed gigs open at ${ages.length === 1 ? ages[0] : ages.join(' or ')}. Each one says its age under What it needs.</p>`;
  };
  const gigQ = String(uiState.gigQuery || '').trim().toLowerCase();
  const gigMatch = (ev) => !gigQ || searchHit(`${gigShownLabel(S, ev.label)} ${ev.payer}`, gigQ);
  const ptAll = (V1_PARTTIME_JOBS || []).map((pt, idx) => ({ ...evaluateGig(S, 'parttime', idx), idx })).filter((ev) => eraMatch(ev.gig));
  const cashAll = (V1_CASH_JOBS || []).map((cj, idx) => ({ ...evaluateGig(S, 'cash', idx), idx })).filter((ev) => eraMatch(ev.gig));
  const ptEvs = ptAll.filter(gigMatch);
  const cashEvs = cashAll.filter(gigMatch);
  const ptShared = sharedRiskSet(ptEvs);
  const cashShared = sharedRiskSet(cashEvs);

  /* Batch18: a child under every gig's age got the whole locked catalogue.
     One card says when work starts; the lists return when he can take one. */
  const youngestGigAge = Math.min(...[...ptAll, ...cashAll].map(ev => Number(ev.gig?.minAge) || 16));
  if (S.player.age < youngestGigAge) {
    return `
    <div class="card">
      <div class="section-head"><h3>Part-time work</h3></div>
      <p class="muted">No part-time work yet. The first jobs open at ${youngestGigAge}. You are ${S.player.age}.</p>
    </div>`;
  }

  /* Batch49 audit: a search opened both gig shelves and printed every
     matching gig flat (33 + 14 heads, 532 visible words). Ten stay
     in sight in each shelf; the rest fold under one More gigs head
     with their count and how many are open to you. */
  const gigListHtml = (evs, kind, shared) => {
    const more = evs.length >= 12 ? evs.slice(10) : [];
    if (!more.length) return evs.map((ev) => gigRow(ev, kind, shared)).join('');
    return evs.slice(0, 10).map((ev) => gigRow(ev, kind, shared)).join('')
      + `<details class="tap-section" data-panel="gigs-${kind}-more"><summary><span>More gigs (${more.length})</span><span class="hud-pill">${more.filter(ev => ev.available).length} open to you · tap to open</span></summary>${more.map((ev) => gigRow(ev, kind, shared)).join('')}</details>`;
  };

  return `
    ${S.year >= 2006 && S.player.age >= 16 ? `
      <div class="card card-elevated">
        <div class="section-head">
          <h3>Creator channel</h3>
          <span class="hud-pill mono">${(S.creatorChannel?.followers || 0).toLocaleString()} follower${(S.creatorChannel?.followers || 0) === 1 ? '' : 's'}${S.creatorChannel?.monthlyIncomeLocal > 0 ? ` · ${formatMoney(S.creatorChannel.monthlyIncomeLocal, S.country, true)}/mo` : ''}</span>
        </div>
        <p class="muted ui-mb-2">Post each month. Sponsors pay more as followers grow.</p>
        <div class="ui-cluster">
          <button class="btn btn-sm btn-primary" data-action="grow-creator" data-niche="tech_finance">Tech and money videos</button>
          <button class="btn btn-sm" data-action="grow-creator" data-niche="medical_edu">Health videos</button>
          <button class="btn btn-sm" data-action="grow-creator" data-niche="architecture_re">Houses and interiors</button>
          <button class="btn btn-sm" data-action="grow-creator" data-niche="lifestyle_food">Food and travel videos</button>
        </div>
      </div>
    ` : ''}
    <div class="tap-bar">
      ${/* Batch33 audit: the two fold heads already count the gigs open
            in each list; their total on this bar said the same counts a
            second time. The bar keeps the month state and the search. */''}
      <span><strong>${workedThisMonth ? 'Gig worked this month' : 'No gig worked yet this month'}</strong></span>
      <input type="search" class="filter-input" data-filter="gigQuery" placeholder="Find a gig" value="${esc(uiState.gigQuery || '')}" aria-label="Find a gig">
    </div>
    ${/* Batch25: the part-time list folds like the cash list below it —
          33 cards straight was the page. A search opens it. */''}
    <details class="card tap-section" data-panel="gigs-parttime"${gigQ ? ' open' : ''}>
      <summary><span>Part-time work (${ptCount} in ${S.year})</span><span class="hud-pill">${ptEvs.filter(ev => ev.available).length} open to you</span></summary>
      <p class="muted">One gig at a time, for the month</p>
      ${onStudentVisa ? `<p class="muted">Student work limit: 20 hours a week · no cash gigs</p>` : ''}
      ${groupedRisksHtml(ptEvs)}
      ${ageNote(ptEvs)}
      ${ptEvs.length ? gigListHtml(ptEvs, 'parttime', ptShared) : '<p class="muted">Nothing matches. Clear the search to see every gig.</p>'}
    </details>
    ${/* Batch21: the second long list folds into one tap card; a search
          opens it, so its results are never hidden by the fold. */''}
    <details class="card tap-section" data-panel="gigs-cash"${gigQ ? ' open' : ''}>
      <summary><span>Cash-in-hand work (${cashCount} in ${S.year})</span><span class="hud-pill">${cashEvs.filter(ev => ev.available).length} open to you</span></summary>
      <p class="muted">Paid in cash, no papers asked, and no protection if it goes wrong</p>
      ${groupedRisksHtml(cashEvs)}
      ${ageNote(cashEvs)}
      ${cashEvs.length ? gigListHtml(cashEvs, 'cash', cashShared) : (ptEvs.length ? '<p class="muted">Nothing matches. Clear the search to see every gig.</p>' : /* Batch46 audit: when a gig search matched neither shelf, both printed the same Nothing matches line; the part-time shelf above already said it. */ '')}
    </details>
  `;
}

/* ============================================================================
   TAB 4: REAL ESTATE (3D Isometric Home & Blueprint | 280+ Compounds | 117 Land Plots & Custom Build)
   ========================================================================== */
/* v2.46 W128 — THE DEED BOX (design calls, all mine, disclosed, unsourced):
   the life's held properties as parchment deeds above the working
   portfolio, in recorded order (no ranking).
   - Every word is recorded state: the property name, city and country,
     rooms and area, and the ACQUISITION LINE read verbatim from the
     journal ("Purchased X outright for...", "Signed a ... on X:...",
     family gifts as recorded, e.g. "put X ... in your name"), matched by
     the recorded name, oldest matching entry. boughtYear leads the deed
     when the record carries it; otherwise the journal line's year; a
     property with neither shows no year. No invented wording.
   - "Home" marks the recorded current home (housing.mode 'owned' and the
     recorded currentHomeId). Rented-out, installments and condition stay
     on the working portfolio below — a deed records the holding, not the
     account.
   - Deeds are decorative: no clicks, no actions, no new systems. */
export function renderDeedBoxHtml(S) {
  const props = (S.housing && Array.isArray(S.housing.properties)) ? S.housing.properties : [];
  if (!props.length) return '';
  const oldestFirst = Array.isArray(S.journal) ? S.journal.slice().reverse() : [];
  /* Living in a flat inside a building he owns: the first paper is the
     flat he lives in, with its own area, bedrooms and bathrooms, marked
     Home. The building follows as the building, without the word Home. */
  const homeFlat = S.housing.mode === 'owned' ? resolveCurrentHome(S) : null;
  const flatDeed = homeFlat && homeFlat.isUnit ? `
      <figure class="db-deed">
        <span class="db-seal">${icon('realestate', 16)}</span>
        <figcaption>
          <span class="db-name">${esc(homeFlat.name)}</span>
          ${(() => { const cn = homeFlat.country ? getCountry(homeFlat.country).name : ''; const pl = [homeFlat.city && homeFlat.city !== cn ? homeFlat.city : '', cn].filter(Boolean).join(', '); return pl ? `<span class="db-place">${esc(pl)}</span>` : ''; })()}
          <span class="db-specs">${esc([homeFlat.areaM2 ? `${homeFlat.areaM2} m\u00b2` : '', homeFlat.bedrooms ? `${homeFlat.bedrooms} bedroom${Number(homeFlat.bedrooms) === 1 ? '' : 's'}` : 'studio', homeFlat.bathrooms ? `${homeFlat.bathrooms} bathroom${Number(homeFlat.bathrooms) === 1 ? '' : 's'}` : ''].filter(Boolean).join(' \u00b7 '))}</span>
          <span class="db-meta">Home</span>
        </figcaption>
      </figure>` : '';
  const deeds = flatDeed + props.map(pr => {
    const entry = oldestFirst.find(e => e && typeof e.text === 'string'
      && e.text.includes(pr.name)
      && /purchased|signed|inherit|received|gift|bought|in your name/i.test(e.text));
    const year = pr.boughtYear || (entry && entry.year) || '';
    const line = entry ? countryLevelNarrative(entry.text, S) : '';
    const countryName = pr.country ? getCountry(pr.country).name : '';
    const place = [pr.city && pr.city !== countryName ? pr.city : '', countryName].filter(Boolean).join(', ');
    /* v531 — a custom build carries the spec it was built to: the floors, the bedrooms and bathrooms, the finish and the
       contractor, all recorded on the property at hand-over. For a block of
       flats the spec counts are per flat and each flat carries its own, so
       the building's paper does not print them as the building's rooms. */
    const sp = pr.spec || null;
    /* Batch45 playtest: an office building has no flatsPerFloor, so
       its paper printed the spec bedrooms as the building's rooms.
       Only a home type carries bedrooms on its paper. */
    const spPerHome = sp && !specType(sp.typeId).flatsPerFloor
      && (specType(sp.typeId).bedrooms || []).length > 0;
    const spLine = sp
      ? [sp.floors ? `${sp.floors} floor${Number(sp.floors) === 1 ? '' : 's'}` : '',
         spPerHome && sp.bedrooms ? `${sp.bedrooms} bedroom${Number(sp.bedrooms)===1?'':'s'}` : '',
         spPerHome && sp.bathrooms ? `${sp.bathrooms} bathroom${Number(sp.bathrooms)===1?'':'s'}` : '',
         SPEC_FINISH_LABELS[sp.finishId] || '',
         (CONTRACTORS.find(c => c.id === sp.contractorId) || {}).label || ''].filter(Boolean).join(' \u00b7 ')
      : '';
    /* a house he designed reads as a house: the size, the floors, the rooms, the finish and the builder, not a room count */
    const specs = (sp && spLine)
      ? [pr.areaM2 ? `${pr.areaM2} m\u00b2` : '', spLine].filter(Boolean).join(' \u00b7 ')
      : [pr.rooms ? `${pr.rooms} room${Number(pr.rooms) === 1 ? '' : 's'}` : '', pr.areaM2 ? `${pr.areaM2} m\u00b2` : ''].filter(Boolean).join(' \u00b7 ');
    const isHome = !flatDeed && S.housing.mode === 'owned' && S.housing.currentHomeId === pr.id;
    return `
      <figure class="db-deed">
        <span class="db-seal">${icon('realestate', 16)}</span>
        <figcaption>
          <span class="db-name">${esc(pr.name)}</span>
          ${place ? `<span class="db-place">${esc(place)}</span>` : ''}
          ${specs ? `<span class="db-specs">${esc(specs)}</span>` : ''}
          ${line ? `<span class="db-line">${esc(line)}</span>` : ''}
          <span class="db-meta">${[year ? String(year) : '', isHome ? 'Home' : ''].filter(Boolean).map(esc).join(' \u00b7 ')}</span>
        </figcaption>
      </figure>`;
  }).join('');
  return `
    <div class="card db-box">
      <div class="section-head">
        <h3>${icon('realestate', 18)} Your property papers</h3>
      </div>
      <div class="db-grid">${deeds}</div>
    </div>`;
}

/* W363 THE TICKET WALLET (design calls, mine, unsourced): each planned trip
   is a boarding-pass style stub - a tear-off left stub with the destination
   and the departure month, and a body carrying the days, the recorded travel
   estimate, the papers the plan lists and the visa state. NO flight number,
   airline, gate, seat or departure time is printed: the trip record holds
   none of them, so the stub prints only what the plan holds. A taken trip
   keeps its stub with a "TAKEN" stamp and the year it was taken. */
export function renderTicketWalletHtml(S) {
  const plans = S?.tripPlans || [];
  if (!plans.length) return '';
  return plans.map(p => {
    const dest = ALL_VACATIONS.find(v => v.id === p.destId);
    const q = dest ? tripExecutionQuote(S, dest) : null;
    const month = String(p.departMonth).padStart(2, '0');
    const taken = p.status === 'taken';
    return `
      <div class="tkt${taken ? ' tkt-taken' : ''}">
        <div class="tkt-stub">
          <span class="tkt-kicker">${taken ? 'Taken' : 'Planned'}</span>
          <strong class="tkt-dest">${esc(p.name)}</strong>
          <span class="tkt-when mono">${esc(String(p.departYear))}/${esc(month)}</span>
          <span class="tkt-days">${esc(String(p.days))} day${Number(p.days) === 1 ? '' : 's'}</span>
        </div>
        <div class="tkt-body">
          <div class="tkt-rows">
            <span class="tkt-row"><span>Travel estimate</span><strong class="figs">about ${esc(aboutMoney(p.costLocal, S.country))}</strong></span>
            ${q ? `<span class="tkt-row"><span>Total at today's prices</span><strong class="figs">about ${esc(aboutMoney(q.total, S.country))}</strong></span>` : ''}
            <span class="tkt-row"><span>Visa</span><strong>${p.visaNeeded ? esc(p.visaLabel || 'Needed') : 'Not needed'}</strong></span>
            ${taken && p.takenYear ? `<span class="tkt-row"><span>Taken</span><strong>${esc(String(p.takenYear))}</strong></span>` : ''}
          </div>
          ${/* v375, the papers were a value cell: a long bold right-aligned
               sentence that ran eight lines down the ticket at 390px. Papers
               are a list, not a figure, so they read as a paragraph under the
               rows now. */ ''}
          ${(p.papers || []).length ? `<p class="tkt-papers"><span class="tkt-papers-label">Papers on the plan</span>${esc((p.papers || []).join(' · '))}</p>` : ''}
          ${taken
            ? `<span class="tkt-stamp">Taken</span>`
            : `<div class="tkt-actions">
                <button class="btn btn-sm btn-primary" data-action="take-trip" data-id="${esc(p.destId)}" ${q?.ok ? '' : 'disabled'}>Take This Trip</button>
                ${q && !q.ok ? `<span class="muted ui-note-xs">${esc(q.reason)}</span>` : ''}
              </div>`}
        </div>
      </div>
    `;
  }).join('');
}

/* Staff hire/end buttons for one home, one builder for both staff sites.
   A role the record rules out (no garden, no child for childcare, a rented
   home) is not offered; a wage the cash cannot cover locks on its face
   with the figures, never a live button refused after the tap. */
function staffHireButtonsHtml(S, homeId) {
  return Object.entries(HOUSEHOLD_STAFF_ROLES)
    .filter(([rk]) => householdStaffForHome(S, homeId).some(x => x.roleKey === rk) || householdStaffEligible(S, rk, homeId).ok)
    .map(([rk, rv]) => {
      const on = householdStaffForHome(S, homeId).find(x => x.roleKey === rk);
      const q = householdStaffQuote(S, rk, homeId);
      const price = on ? Number(on.monthlyCostLocal) || 0 : q.monthlyLocal;
      const gate = on ? { ok: true } : householdStaffHireGate(S, rk, homeId);
      const lock = gate.ok ? '' : ` · not enough cash (${esc(cashHoldWords(S.money.cash, S.country))})`;
      return `<button class="btn btn-sm ${on ? 'btn-navy' : ''}" data-action="toggle-staff" data-role="${rk}" data-home="${homeId || ''}" title="${esc(rv.does)}"${gate.ok ? '' : ' disabled'}>${on ? `✓ End role: ${rv.label} (${esc(on.personName || '')})` : `+ Hire ${rv.label} (${esc(q.personName)})`} · ${esc(formatMoney(price, S.country))}/mo${lock}</button>`;
    }).join('');
}

/* The compact furnish menu for one home, wherever it is opened from:
   My Home, or the card of a home you own but do not live in. Room
   cards first and closed; a tenant's home shows the same menu with
   every inside-work button locked and the reason on top, before any
   tap. Repairing a thing stays open: that is the landlord's job. */
function furnishRoomsHtml(S, prop, uiState = {}) {
  /* Compact furnish: room cards first, closed. Tap a room to open
   only that room's styles. Search and the show picker narrow the
   list; the summary bar stays at the top while you scroll, so
   nobody swipes through every style of every room to reach the
   bottom of the page. */
  const lock = letHomeWorkLock(S, prop, 'furnish');
  const thingLock = letHomeWorkLock(S, prop, 'thing');
  const occ = homeWorkOccupancy(S, prop);
  const furnishConsent = hasTenantWorkConsent(S, prop, 'furnish');
  const q = String(uiState.furnishQuery || '').trim().toLowerCase();
  const show = uiState.furnishShow || 'all';
  const rooms = layoutRoomsForHome(prop, prop.country || S.country, S.year).map(rm => ({ rm, done: isPlanRoomFurnished(prop.furnishedRooms, rm),
  label: furnishedLabelFor(prop.furnishedRooms, rm), opts: furnishingOptions(S, prop, rm.key) }))
  .filter(r => r.opts.length);
  if (!rooms.length) return `<p class="muted ui-note-xs">No rooms to furnish in this home.</p>`;
  const doneCount = rooms.filter(r => r.done).length;
  const shown = rooms.map(r => {
  if (show === 'empty' && r.done) return null;
  if (show === 'done' && !r.done) return null;
  if (!q) return r;
  const roomHit = searchHit(`room ${r.rm.no} ${r.rm.name}`, q);
  const opts = roomHit ? r.opts : r.opts.filter(o =>
    searchHit(`${o.styleName} ${o.description} ${(o.pieces || []).join(' ')} ${(o.materials || []).join(' ')}`, q));
  return opts.length ? { ...r, opts } : null;
  }).filter(Boolean);
  const firstEmptyNo = (shown.find(r => !r.done) || {}).rm?.no;
  return `
  ${lock ? `<p class="muted ui-note-xs">${lockReason(lock.reason, lock.way)}</p>`
  : furnishConsent ? `<p class="muted ui-note-xs">${esc(furnishConsent.tenantName)} said yes to furnishing a room${furnishConsent.compLocal ? `, for about ${esc(aboutMoney(furnishConsent.compLocal, S.country))} for the trouble, paid when the work is done` : furnishConsent.rentBreakLocal ? `, for a rent break of about ${esc(aboutMoney(furnishConsent.rentBreakLocal, S.country))} once the work is done` : ''}. One room, then ask again.</p>`
  : occ === 'holiday' ? `<p class="muted ui-note-xs">${esc(holidayFurnishedStandard(prop).line)}</p>`
  : occ === 'listed' ? `<p class="muted ui-note-xs">No tenant yet, so you can furnish it now. Once a tenant moves in, the inside is theirs until they leave.</p>` : ''}
  <div class="furnish-bar">
  <span><strong>${doneCount} of ${rooms.length}</strong> rooms done</span>
  <span>Your cash <strong>${esc(formatMoney(S.money?.cash || 0, S.country))}</strong></span>
  <input type="search" class="filter-input furnish-search" data-filter="furnishQuery" placeholder="Find a room or style" value="${esc(uiState.furnishQuery || '')}" aria-label="Find a room or style">
  <select class="filter-input furnish-show" data-filter="furnishShow" aria-label="Show rooms">
    <option value="all"${show === 'all' ? ' selected' : ''}>All rooms</option>
    <option value="empty"${show === 'empty' ? ' selected' : ''}>Empty only</option>
    <option value="done"${show === 'done' ? ' selected' : ''}>Done only</option>
  </select>
  </div>
  ${shown.length ? shown.map(({ rm, done, label, opts }) => {
  const cheapest = Math.min(...opts.map(o => Math.round(o.priceLocal)));
  const open = q ? ' open' : (!done && rm.no === firstEmptyNo ? ' open' : '');
  return `
  <details class="furnish-room"${open}>
    <summary class="furnish-room-head">
      <strong class="ui-note-sm">Room ${esc(rm.no)}, ${esc(rm.name)}</strong>
      <span class="muted" style="font-size:0.74rem">${done ? `✓ Done, ${esc(label)}` : lock ? 'Locked, a tenant lives here · tap to see' : `Empty · styles from about ${esc(aboutMoney(cheapest, S.country))} · tap to open`}</span>
    </summary>
    ${rm.desc ? `<p class="muted ui-note-xs" style="margin:4px 0 8px">${esc(rm.desc)}</p>` : ''}
    ${(() => {
      /* Batch52 audit: the open room printed every style card flat
         (7 in 1960, 11 from 2000), so My home ran past 1,000
         visible words. Five styles stay in sight, the rest fold
         under one More styles head carrying its count and cheapest
         price. A search keeps every match in sight, unfolded. */
      const cards = opts.map(o => {
        const valueTxt = o.valueAdd > 1 ? `home value +${Math.round((o.valueAdd - 1) * 100)}%` : 'home value unchanged';
        return `
        <div class="furnish-card">
          <div class="furnish-body">
            <div class="furnish-name">${esc(o.styleName)}</div>
            <div class="furnish-line">Happiness +${o.moodBonus} · ${valueTxt} · about ${esc(aboutMoney(o.maintenancePerYear, S.country))} a year to keep</div>
            <details class="furnish-more"><summary>What you get</summary>
              <div class="furnish-art"><img decoding="async" src="${esc(o.drawing)}" alt="${esc(o.styleName)} style for the ${esc(rm.name)}" loading="lazy"></div>
              <p class="furnish-desc">${esc(o.description)}</p>
              <div class="furnish-line"><strong>Pieces:</strong> ${esc((o.pieces || []).join('; '))}</div>
              <div class="furnish-line"><strong>Materials:</strong> ${esc((o.materials || []).join(', '))}</div>
              <div class="furnish-line"><strong>Colours:</strong> ${esc((o.colours || []).join(', '))}</div>
              <div class="furnish-line"><strong>Brands:</strong> ${esc((o.brands || []).join(', '))}</div>
              <div class="furnish-line furnish-era">${esc(o.eraNote)}</div>
            </details>
            <button class="btn btn-primary btn-sm furnish-btn" data-action="furnish-room" data-pid="${prop.id}" data-room="${rm.no}" data-q="${esc(o.key)}" ${done || lock ? 'disabled' : ''}>Furnish, ${esc(formatMoney(Math.round(o.priceLocal), S.country))}</button>
            ${done ? lockReason('This room is already furnished', 'Furnish a different room instead') : ''}
          </div>
        </div>`;
      });
      if (q || cards.length <= 5) return `<div class="furnish-styles">${cards.join('')}</div>`;
      const more = opts.slice(5);
      const moreCheapest = Math.min(...more.map(o => Math.round(o.priceLocal)));
      return `<div class="furnish-styles">${cards.slice(0, 5).join('')}</div>
      <details class="tap-section" data-panel="furnish-styles-more-${esc(prop.id)}-${esc(rm.no)}"><summary><span>More style${more.length === 1 ? '' : 's'} (${more.length})</span><span class="hud-pill">from about ${esc(aboutMoney(moreCheapest, S.country))} · tap to open</span></summary><div class="furnish-styles">${cards.slice(5).join('')}</div></details>`;
    })()}
    ${(() => {
      /* The things in this room, one by one. Each thing is a
         Shopping item with its own age and condition. Tap a
         thing to buy, replace, repair or sell it. */
      const owned = roomItemsOf(prop, rm.no);
      const slots = roomItemSlots(rm.key).filter(slot => !rm.slotKeys || rm.slotKeys.includes(slot.key) || owned[slot.key]);
      if (!slots.length) return '';
      const condWord = c => c >= 81 ? 'Like new' : c >= 51 ? 'Good' : c >= 26 ? 'Worn' : c >= 1 ? 'Failing' : 'Worn out';
      /* Batch30 audit: the open room printed every thing's head
         straight under its styles. The things fold as one card with
         the count on the head; a failing thing keeps the fold open,
         so its repair button stays in sight. */
      const hereCount = slots.filter(slot => owned[slot.key]).length;
      const failing = slots.some(slot => owned[slot.key] && roomItemCondition(S, owned[slot.key]) <= 25);
      return `<div class="furnish-things">
        <details class="tap-section" data-panel="room-things-${esc(prop.id)}-${esc(rm.no)}"${failing ? ' open' : ''}><summary><span>Things in this room (${slots.length})</span><span class="hud-pill">${hereCount ? `${hereCount} here` : 'none yet'} · tap to open</span></summary>
        ${slots.map(slot => {
          const rec = owned[slot.key];
          const opts = roomItemOptions(S, rm.key, slot.key);
          const shown = opts.length > 5 ? [...opts.slice(0, 4), opts[opts.length - 1]] : opts;
          const cond = rec ? roomItemCondition(S, rec) : null;
          const ageY = rec ? Math.floor(roomItemAgeMonths(S, rec) / 12) : 0;
          const run = rec ? roomItemRunningLocal(S, rm.key, rec) : 0;
          const head = rec
            ? `${esc(slot.label)}: ${esc(rec.brand)} ${esc(rec.name)} · ${cond}% ${condWord(cond)} · ${ageY === 0 ? 'under a year old' : `${ageY} year${ageY === 1 ? '' : 's'} old`}`
            : `${esc(slot.label)}: none yet${opts.length ? ` · from about ${esc(aboutMoney(opts[0].priceLocal, S.country))}` : ' · not sold here in ' + S.year}`;
          return `<details class="furnish-thing"${rec && cond <= 25 ? ' open' : ''}>
            <summary class="furnish-room-head"><span class="ui-note-sm">${head}</span><span class="muted" style="font-size:0.74rem">tap</span></summary>
            ${rec ? `<div class="furnish-line">Bought ${esc(monthNameOf(rec.boughtMonth))} ${rec.boughtYear} for ${esc(formatMoney(rec.priceLocal, S.country))} · worth now about ${esc(aboutMoney(roomItemResaleLocal(S, rec), S.country))}${run ? ` · runs about ${esc(aboutMoney(run, S.country))} a month (estimate)` : ''}${cond <= 0 ? ' · stopped working' : cond <= 25 ? ' · failing, costs more to run' : ''}</div>
            <div class="ui-cluster">
              ${cond <= 50 ? `<button class="btn btn-sm" data-action="repair-room-item" data-pid="${prop.id}" data-room="${rm.no}" data-slot="${slot.key}">Repair it</button>` : ''}
              <button class="btn btn-sm" data-action="sell-room-item" data-pid="${prop.id}" data-room="${rm.no}" data-slot="${slot.key}"${thingLock ? ' disabled' : ''}>Sell it, about ${esc(aboutMoney(roomItemResaleLocal(S, rec), S.country))}</button>
            </div>` : ''}
            ${shown.length ? `<div class="furnish-line">${rec ? 'Replace it with:' : 'Buy one:'}</div>
            <div class="ui-cluster">${shown.map(o => `<button class="btn btn-sm" data-action="buy-room-item" data-pid="${prop.id}" data-room="${rm.no}" data-kind="${rm.key}" data-slot="${slot.key}" data-item="${o.item.id}"${thingLock ? ' disabled' : ''}>${esc(o.item.brand)} ${esc(o.item.name)}, ${esc(formatMoney(o.priceLocal, S.country))}</button>`).join('')}</div>
            <div class="furnish-line muted">Same item, same price as Shopping.</div>` : ''}
          </details>`;
        }).join('')}
        </details>
      </div>`;
    })()}
  </details>`;
  }).join('') : `<p class="muted ui-note-xs">Nothing matches. Clear the search or show all rooms.</p>`}`;
  }

/* Batch27: the ask menu on a tenant's card. One folded card per kind
   of work; inside it, the three offers in plain words with about
   money. A recorded yes shows as open, a no this month shows plain.
   The engine decides from the tenant's own facts; the card only
   shows the quote it reads. */
function tenantConsentMenuHtml(S, prop, uiState = {}) {
  if (!prop || uiState.consentHomeId !== prop.id) return '';
  const commercial = ['shop', 'office'].includes(prop.kind || prop.shape);
  const works = commercial ? ['fitout'] : ['furnish', 'thing', 'remodel', 'refinish', 'upgrade'];
  const first = tenantWorkConsentQuote(S, prop, works[0]);
  if (!first.needed) return `<div style="width:100%"><p class="muted ui-note-xs">${esc(first.line)}</p></div>`;
  return `<div style="width:100%">
    <p class="muted ui-note-xs">${esc(first.line)}</p>
    ${works.map(w => {
      const q = tenantWorkConsentQuote(S, prop, w);
      const said = ((prop.landlord && prop.landlord.workConsent) || [])
        .filter(r => r && r.work === w && r.tenantName === q.tenantName).slice(-1)[0];
      return `<details class="furnish-room">
        <summary class="furnish-room-head"><strong class="ui-note-sm">${esc(q.label)}</strong>
        <span class="muted" style="font-size:0.74rem">${q.consent ? `${esc(q.tenantName)} said yes · open now` : `needs ${esc(q.tenantName)} to say yes · tap to ask`}</span></summary>
        <p class="muted ui-note-xs" style="margin:4px 0 8px">The work means ${esc(q.trouble)}.</p>
        ${q.consent
          ? `<p class="muted ui-note-xs">${esc(q.tenantName)} said yes${q.consent.compLocal ? `, for about ${esc(aboutMoney(q.consent.compLocal, S.country))} for the trouble, paid when the work is done` : q.consent.rentBreakLocal ? `, for a rent break of about ${esc(aboutMoney(q.consent.rentBreakLocal, S.country))} once the work is done` : ', with no payment promised'}. Do the work this month or in the next two, then ask again.</p>`
          : `<div class="ui-cluster">${q.offers.map(o => `<button class="btn btn-sm" data-action="ask-tenant-consent" data-id="${prop.id}" data-work="${w}" data-offer="${o.id}">${esc(o.label)}</button>`).join('')}</div>
             ${said && said.decision === 'no' && Number(said.year) === Number(S.year) && Number(said.month) === Number(S.month)
               ? `<p class="muted ui-note-xs">${esc(q.tenantName)} said no this month: ${esc(said.why || 'the trouble is not worth it to them')}. A better offer may change their mind. Nothing was charged.</p>` : ''}`}
      </details>`;
    }).join('')}
  </div>`;
}
/* One furnish entry on an owned home's card. A tenant's home: locked
   button and reason, plus the ask menu; a recorded yes opens the
   furnish menu. Guests staying block it with no ask. Empty, listed
   and holiday homes: the same compact menu as My Home, in place. A
   shop or office gets a fit-out button, asked about first when a
   tenant trades there. A stale id renders nothing. */
function furnishHomeButtonHtml(S, prop, uiState = {}) {
  if (!prop || prop.ruralCabin || ['commercial', 'land'].includes(prop.kind || prop.shape)) return '';
  const commercial = ['shop', 'office'].includes(prop.kind || prop.shape);
  const occ = homeWorkOccupancy(S, prop);
  const askOpen = uiState.consentHomeId === prop.id;
  if (commercial) {
    const quote = commercialFitOutQuote(S, prop);
    const fitConsent = hasTenantWorkConsent(S, prop, 'fitout');
    const lock = letHomeWorkLock(S, prop, 'fitout');
    if (lock) {
      const q = tenantWorkConsentQuote(S, prop, 'fitout');
      return `<button class="btn btn-sm" disabled>Fit out, about ${esc(aboutMoney(quote.costLocal, S.country))}</button> ${lockReason(lock.reason, lock.way)} <button class="btn btn-sm" data-action="open-consent-home" data-id="${prop.id}">${askOpen ? 'Close the ask' : `Ask ${esc(q.tenantName || 'the tenant')} about fitting out`}</button>`;
    }
    return `<button class="btn btn-sm" data-action="fit-out-unit" data-id="${prop.id}">Fit out, about ${esc(aboutMoney(quote.costLocal, S.country))}</button>${fitConsent ? ` <span class="muted">${esc(fitConsent.tenantName)} said yes.</span>` : ''}`;
  }
  const lock = letHomeWorkLock(S, prop, 'furnish');
  const open = uiState.furnishHomeId === prop.id;
  const furnishBtn = lock
    ? `<button class="btn btn-sm" disabled>Furnish rooms</button> ${lockReason(lock.reason, lock.way)}`
    : `<button class="btn btn-sm" data-action="open-furnish-home" data-id="${prop.id}">${open ? 'Close furnish rooms' : 'Furnish rooms'}</button>`;
  if (occ === 'tenant') {
    const q = tenantWorkConsentQuote(S, prop, 'furnish');
    return `${furnishBtn} <button class="btn btn-sm" data-action="open-consent-home" data-id="${prop.id}">${askOpen ? 'Close the ask' : `Ask ${esc(q.tenantName || 'the tenant')} about work inside`}</button>`;
  }
  const holiday = occ === 'holiday'
    ? `<span class="muted" style="width:100%">${esc(holidayFurnishedStandard(prop).line)}</span>` : '';
  return `${furnishBtn}${holiday}`;
}
function furnishHomeMenuHtml(S, prop, uiState = {}) {
  if (!prop) return '';
  if (['commercial', 'land'].includes(prop.kind || prop.shape)) return '';
  const consent = tenantConsentMenuHtml(S, prop, uiState);
  if (uiState.furnishHomeId !== prop.id) return consent;
  if (['shop', 'office'].includes(prop.kind || prop.shape)) return consent;
  if (letHomeWorkLock(S, prop, 'furnish')) return consent; /* no yes recorded: menu stays shut */
  return `${consent}<div style="width:100%">${furnishRoomsHtml(S, prop, uiState)}</div>`;
}

export function renderRealEstateTabHtml(S, uiState = {}) {
  ensureExtendedState(S); migrateBuildingUnits(S);
  const f2 = x => esc(formatMoney(x, S.country));
  const isMinor = (S.player?.age ?? 0) < 18; /* a child sees the family home only: no compounds, land or building */
  const sub = isMinor ? 'myhome' : (uiState.reSub || 'myhome');

  const propertyCompanyCount = ((S.career && S.career.businesses) || []).filter(b => b && !b.dead && isPropertyCompany(b)).length;
  const nav = isMinor ? '' : renderSubtabs('realestate', [
    { id: 'myhome', label: 'My home' },
    { id: 'companies', label: `Property companies${propertyCompanyCount ? ` (${propertyCompanyCount})` : ''}` },
    { id: 'compounds', label: 'Where to live' },
    { id: 'lands', label: 'Land & building' },
    { id: 'develop', label: 'Build & rent out' }
  ], sub);

  if (sub === 'companies') {
    return nav + renderPropertyCompaniesHtml(S);
  }
  if (sub === 'compounds') {
    return nav + renderCompoundsSubtabHtml(S, uiState);
  }
  if (sub === 'lands') {
    return renderEditorialBannerHtml(pickDynamicBanner(S, 'realestate', 'lands'), 'Land & building') + nav + renderLandAndBuildSubtabHtml(S, uiState);
  }
  if (sub === 'develop') {
    return nav + renderDevelopSubtabHtml(S, uiState);
  }

  /* Active Residence 3D Scene + BitLife Room Blueprint */
  /* OWNERSHIP GATE (v2.7 item 5): the home on this tab is the home the
     player LIVES IN only when they own it. Living with parents, renting,
     or in employer housing is NOT ownership — even if the player owns
     other properties elsewhere (those live in Businesses below, with
     their own owner actions). The `|| properties[0]` fallback below still exists and applies only when the mode is 'owned'
     and resolveCurrentHome finds nothing; in every other mode curProp is null, so a rented-out flat is never shown as
     "My Home" for a player living with parents. */
  /* v2.9 item 9: resolve through resolveCurrentHome so a rented home is
     found too (was: owned-properties lookup, silent miss for every renter). */
  const livedInProp = resolveCurrentHome(S);
  const curProp = S.housing.mode === 'owned' ? (livedInProp || S.housing.properties[0] || null) : null;
  const ownsCurrentHome = !!curProp;
  const activeLandBuild = (S.housing.lands || []).find(l => !!l.buildProject);
  const homeModel = curProp || {
    id: `${S.country}_${S.housing.currentHomeId || S.housing.currentHomeName || 'home'}_${S.seed || 1}`,
    country: S.country,
    name: S.housing.currentHomeName || 'Family Home',
    shape: S.housing.currentShape || 'apartment',
    finishing: 'standard',
    rooms: 3,
    furnishedRooms: {},
    upgrades: [],
    buildProgressPct: activeLandBuild ? activeLandBuild.buildProject.progressPct : 100
  };
  const parkedCar = S.cars[0] ? S.cars[0].colorHex : null;

  const shapesShowcase = ['studio', 'apartment', 'duplex', 'penthouse', 'townhouse', 'twin_house', 'villa', 'chalet', 'mansion', 'commercial', 'land'];
  /* The rooms of THIS home's own plan (every floor) — one row per real room,
     so Villa offices 102, 205 and 302 are independent rows, not one shared
     "office" that furnishes all three at once. */
  /* Living in a flat in your own building: curProp is that flat (resolveCurrentHome),
     so its area, bedrooms, bathrooms, condition, finishing and furnished rooms are
     the flat's own. The building keeps the lift, lobby, guard, garden, roof, monthly
     building cost and the other flats, on its card below. */
  const curFlat = curProp && curProp.isUnit ? curProp : null;
  /* A let home can land here through an old save (you moved out, the
     record still points at it). It is the tenant's home inside: every
     inside-work button below is locked with the reason, not refused
     after a tap. Outside work and repairs stay open. */
  const curLock = curProp ? letHomeWorkLock(S, curProp, 'furnish') : null;
  const curFinishLock = curProp ? letHomeWorkLock(S, curProp, 'refinish') : null;
  const curRemodelLock = curProp ? letHomeWorkLock(S, curProp, 'remodel') : null;
  const curUpgradeLock = curProp ? letHomeWorkLock(S, curProp, 'upgrade') : null;
  const curTenant = curProp && homeWorkOccupancy(S, curProp) === 'tenant'
    ? tenantWorkConsentQuote(S, curProp, 'furnish') : null;
  const planRooms = curProp ? layoutRoomsForHome(curProp, curProp.country || S.country, S.year) : [];
  const staffRoles = Object.entries(HOUSEHOLD_STAFF_CATALOG || {}).slice(0, 8);  /* v450 (design call, mine): the quick rental list used the first four catalogue entries of the whole country, so a New York save was offered
     an Austin flat and a Los Angeles tower before anything in New York. Units in the player's own city now come first; the order inside each group
     is unchanged (a stable sort), and the list is still four. */
  /* v451: the strip was the four nearest units only, so a player in an
     expensive city saw four rents he could not take and never saw the cheap
     end of his own market, even when it existed. The list is still four: the
     three nearest, plus the cheapest unit in the country that the four would
     otherwise hide. Same catalogue and same quote as the lease button. */
  const rentalUnits = (() => {
    const all = getHousingFor(S.country, S.year).map((h, i) => ({ h, i, near: String(h.city || '') === String(S.city || '') ? 0 : 1 }));
    const ordered = [...all].sort((a, b) => a.near - b.near || a.i - b.i).map(x => x.h);
    const shown = ordered.slice(0, 3);
    const cheapest = [...all].sort((a, b) => rentalMoveInQuote(S, a.h).monthlyRent - rentalMoveInQuote(S, b.h).monthlyRent || a.i - b.i)[0];
    if (cheapest && !shown.some(h => h.id === cheapest.h.id)) shown.push(cheapest.h);
    return shown;
  })();

  const activeShape = homeModel.shape || 'apartment';
  const stageModel = { ...homeModel, country: curProp?.country || S.country, shape: activeShape };

  /* "Where do I live" (v2.7 item 5): for a home the player does NOT own,
     say plainly where they live, who owns it, and what it costs them.
     All three lines are built here so the tab can never show a home
     without its owner and its cost again. */
  const fatherP = (S.people && S.relations) ? (S.people[S.relations.fatherId] || null) : null;
  const motherP = (S.people && S.relations) ? (S.people[S.relations.motherId] || null) : null;
  const whereHomeName = esc(homeNameFor(S));
  /* v721 ONE PHRASE FOR WHERE HE LIVES. This card said "in Egypt" while the getting-around card said
     "a village near Cairo" and the header said "Cairo, Egypt". All three now read settlementPhrase,
     which is built from the city the rest of the game uses. */
  const wherePlace = settlementPhrase(S);
  let wherePill = 'Family home';
  let whereLiveLine = `You live with your parents in the ${whereHomeName} in ${wherePlace}.`;
  let whereOwnerLine = '';
  let whereCostLine = '';
  if (S.housing.mode === 'parents') {
    if (fatherP && fatherP.alive) whereOwnerLine = `Your father ${esc(fatherP.fullName)} owns it.`;
    else if (motherP && motherP.alive) whereOwnerLine = `Your mother ${esc(motherP.fullName)} owns it.`;
    else whereOwnerLine = 'Your family owns it.';
    const parentLives = !!((fatherP && fatherP.alive) || (motherP && motherP.alive));
    /* v223 T-home - THE CARD NAMES THE HOUSEHOLD THAT LIVES THERE. It said "You live with your parents" for a married man with
       a child, as if he lived alone with them. Read from the real people: the living parents, a living spouse and each child
       under 18. A man with none of those reads the old sentence. */
    {
      const who = [];
      if (fatherP && fatherP.alive && motherP && motherP.alive) who.push('your parents');
      else if (fatherP && fatherP.alive) who.push(`your father ${esc(fatherP.firstName || fatherP.fullName)}`);
      else if (motherP && motherP.alive) who.push(`your mother ${esc(motherP.firstName || motherP.fullName)}`);
      const rel = S.relations || {};
      const mates = [...new Set([...(rel.spouseIds || []), ...(rel.partnerId ? [rel.partnerId] : [])])].map(id => S.people?.[id]).filter(x => x && x.alive);
      for (const m of mates) who.push(`your ${m.gender === 'f' ? 'wife' : m.gender === 'm' ? 'husband' : 'partner'} ${esc(m.firstName || m.fullName)}`);
      const kidsHere = (rel.childIds || []).map(id => S.people?.[id]).filter(x => x && x.alive && Number(x.age) < 18);
      for (const k of kidsHere) who.push(`your ${k.gender === 'f' ? 'daughter' : k.gender === 'm' ? 'son' : 'child'} ${esc(k.firstName || k.fullName)}`);
      if (mates.length || kidsHere.length) {
        const list = who.length > 1 ? `${who.slice(0, -1).join(', ')} and ${who[who.length - 1]}` : who[0];
        whereLiveLine = `You live in the ${whereHomeName} in ${wherePlace}, with ${list}.`;
      }
    }
    if (!parentLives && whereLiveLine.startsWith('You live with your parents')) whereLiveLine = `You live in the family home, the ${whereHomeName}, in ${wherePlace}.`;
    whereCostLine = S.player.age >= 24
      ? (parentLives ? `You pay your family ${esc(formatMoney(Number(S.housing.familyBoardMonthly) > 0 ? Number(S.housing.familyBoardMonthly) : eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest * .35, S.country, S.year), S.country))} a month toward the home.` : 'Your parents are gone and nobody charges you for the home.')
      : 'It costs you nothing. Your parents cover the home.';
  } else if (S.housing.mode === 'rent') {
    wherePill = 'Rented';
    whereLiveLine = `You rent the ${whereHomeName} in ${wherePlace}.`;
    whereOwnerLine = 'Your landlord owns it.';
    whereCostLine = S.housing.monthlyRent > 0
      ? `You pay ${esc(formatMoney(S.housing.monthlyRent, S.country))} a month in rent.`
      : 'You pay rent for it each month.';
  } else if (S.housing.mode === 'employer_provided') {
    wherePill = 'From your job';
    whereLiveLine = `You live in the ${whereHomeName} in ${wherePlace}, provided by your employer.`;
    whereOwnerLine = 'Your employer owns it.';
    whereCostLine = 'It comes with the job. It costs you nothing.';
  }

  return `
    ${renderEditorialBannerHtml(activeShape === 'chalet' ? 'coastal_summer_chalet_ink.jpg' : pickDynamicBanner(S, 'realestate', 'myhome'), ownsCurrentHome ? 'Your home, rooms and floor plan' : 'Where you live')}
    ${nav}
    ${renderDeedBoxHtml(S)}
    <div class="card card-elevated">
      ${ownsCurrentHome ? `
      <div class="section-head">
        <h2>${icon('cube3d', 18)} ${esc(curProp.name)}, your home</h2>
        <span class="hud-pill">${curProp.areaM2 || 140} m²</span>
      </div>
      ${curFlat ? `<p class="muted" style="font-size:0.85rem;line-height:1.55;margin:6px 0">Your flat: ${curFlat.areaM2} m² · ${curFlat.bedrooms ? `${curFlat.bedrooms} bedroom${Number(curFlat.bedrooms)===1?'':'s'}` : 'studio'} · ${curFlat.bathrooms} bathroom${Number(curFlat.bathrooms)===1?'':'s'} · condition ${Math.round(curFlat.conditionPct ?? 100)}%. Only this flat's rooms are below. Lift, entrance hall, man at the door, garden, roof and monthly building cost belong to the whole building. Other flats are on the building card below. No rent to live here.</p>` : ''}
      ${renderHome3dAndFloorplanHtml(stageModel, {
        viewMode: uiState.archViewMode || (uiState.vis3dCutaway ? 'cutaway' : 'elevation'),
        timeOfDay: uiState.solarTime || (uiState.vis3dNight ? 'night' : 'noon'),
        cadFloor: uiState.cadFloor !== undefined ? uiState.cadFloor : -1,
        cyanotype: !!uiState.cadCyanotype,
        showMep: !!uiState.cadShowMep,
        variantSeed: `${stageModel.id || stageModel.name}_${activeShape}_${S.country}`,
        country: stageModel.country || S.country,
        parkedCarColor: parkedCar
      })}
      ${/* v2.12 item 4b, the room detail a floor-plan tap opens */ renderRoomDetailCardHtml(uiState)}

      ${curProp ? `
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line-soft)">
          ${curLock ? `<p class="muted" style="font-size:0.85rem;line-height:1.55;margin:6px 0">${lockReason(curLock.reason, curLock.way)}</p>` : ''}
          ${curTenant ? `<div class="ui-cluster"><button class="btn btn-sm" data-action="open-consent-home" data-id="${curProp.id}">${uiState.consentHomeId === curProp.id ? 'Close the ask' : `Ask ${esc(curTenant.tenantName || 'the tenant')} about work inside`}</button></div>${tenantConsentMenuHtml(S, curProp, uiState)}` : ''}
          <details class="tap-section" data-panel="home-finish-${esc(curProp.id)}"><summary><span>1. How finished the inside is</span><span class="hud-pill">${esc(finishWord(curProp.finishing))} · tap to open</span></summary>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px">
            ${FINISHING_TIERS.filter(ft => !ft.availableFrom || S.year >= ft.availableFrom || curProp.finishing === ft.id).map(ft => `
              <button type="button" class="btn btn-sm ${curProp.finishing === ft.id ? 'btn-navy' : ''}" data-action="upgrade-finish" data-pid="${curProp.id}" data-fid="${ft.id}" ${curProp.finishing === ft.id || curFinishLock ? 'disabled' : ''}>
                ${esc(finishTierLabel(ft, curProp.country || S.country).split('(')[0].trim())}
              </button>
              ${curProp.finishing === ft.id ? lockReason('Already your finish', 'Choose a different finish to change it') : ''}
            `).join('')}
          </div></details>

          <strong style="font-size:0.84rem;display:block;margin-bottom:6px">2. Furnish your rooms, one room at a time:</strong>
          ${furnishRoomsHtml(S, curProp, uiState)}

          ${curFlat ? `<p class="muted" style="font-size:0.85rem;line-height:1.55;margin:6px 0">Shared building things (lift, entrance hall, garden, roof, monthly building cost) are handled on the building card below, not inside ${esc(curFlat.unitLabel)}.</p>` : `
          <details class="tap-section" data-panel="home-improvements-${esc(curProp.id)}"><summary><span>3. Improvements to the house</span><span class="hud-pill">${(curProp.upgrades || []).length + (curProp.hasPool && !(curProp.upgrades || []).includes('pool') ? 1 : 0)} added · tap to open</span></summary>
          <div class="ui-cluster" style="margin-top:8px">
            ${[
              { k: 'solar', l: '☀ Rooftop Solar (−40% Bills)' },
              { k: 'pool', l: 'Heated Swimming Pool' },
              { k: 'smart_security', l: 'Smart CCTV & Automation' },
              { k: 'home_gym', l: 'Private Home Gym' },
              { k: 'generator', l: '⚡ Silent Backup Generator' }
            ].filter(u => (!curProp.isUnit || ['smart_security', 'home_gym'].includes(u.k)) && (u.k !== 'solar' || S.year >= 2000 || (curProp.upgrades || []).includes('solar')) && (u.k !== 'smart_security' || S.year >= 2010 || (curProp.upgrades || []).includes('smart_security'))).map(u => {
              const has = (curProp.upgrades || []).includes(u.k)||(u.k==='pool'&&curProp.hasPool);
              const insideLocked = !!curUpgradeLock && ['smart_security', 'home_gym'].includes(u.k);
              return `<button class="btn btn-sm ${has ? 'btn-navy' : ''}" data-action="install-upgrade" data-pid="${curProp.id}" data-upg="${u.k}" ${has || insideLocked ? 'disabled' : ''}>${has ? '✓ ' : ''}${esc(u.l)}</button>`;
            }).join('')}
          </div></details>

          <details class="tap-section" data-panel="home-outside-${esc(curProp.id)}"><summary><span>4. Outside walls and stone</span><span class="hud-pill">${esc((FACADE_PALETTE_OPTIONS.find(fp => fp.id === curProp.facadeStyle) || {}).label || 'Tap to choose')} · tap to open</span></summary>
          ${curProp.isUnit ? `<p class="muted ui-note-xs">The outside walls belong to the whole building, not to this flat alone.</p>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
            ${(curProp.isUnit ? [] : FACADE_PALETTE_OPTIONS).map(fp => `
              <button type="button" class="btn btn-sm ${curProp.facadeStyle === fp.id ? 'btn-navy' : ''}" data-action="set-facade" data-pid="${curProp.id}" data-fid="${fp.id}">
                ${curProp.facadeStyle === fp.id ? '✓ ' : ''}${esc(fp.label)}
              </button>
            `).join('')}
          </div></details>

          `}
          <details class="tap-section" data-panel="home-room-use-${esc(curProp.id)}"><summary><span>5. Change what a room is for</span><span class="hud-pill">${(curProp.remodeledRooms || []).length} built · tap to open</span></summary>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px;margin:8px 0 12px">
            ${ROOM_SPECIALTY_REMODELS.map(rm => {
              const built = (curProp.remodeledRooms || []).includes(rm.id);
              const rCost = Math.round(convertCurrency(rm.usd, 'usa', S.country, S.year));
              return `
                <div style="padding:8px 10px;background:var(--bg-canvas);border:1px solid var(--line-soft);border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div>
                    <strong class="ui-note-xs">${esc(rm.label)}</strong>
                    <div class="muted" style="font-size:0.71rem">${esc(rm.benefit)}</div>
                  </div>
                  <button class="btn btn-sm ${built ? 'btn-navy' : 'btn-primary'}" data-action="remodel-room" data-pid="${curProp.id}" data-rid="${rm.id}" ${built || curRemodelLock ? 'disabled' : ''}>
                    ${built ? '✓ Built' : esc(formatMoney(rCost, S.country, true))}
                  </button>
                </div>
              `;
            }).join('')}
          </div></details>

          ${curFlat ? '' : `<details class="tap-section" data-panel="home-wing-${esc(curProp.id)}"><summary><span>6. Build an extra wing (+45 m²)</span><span class="hud-pill">${curProp.hasExtension ? 'built' : curProp.isUnit ? 'not for a flat' : 'tap to open'}</span></summary><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-top:8px;border-top:1px dashed var(--line-soft)">
            <div class="muted ui-note-xs">
              <strong>6. Build an extra wing (+45 m²):</strong> ${curProp.isUnit ? 'A flat inside a building cannot grow a wing. The building and its plot stay as they are.' : "Adds a suite and raises the home's value"}
            </div>
            ${curProp.isUnit ? '' : `<button type="button" class="btn btn-sm ${curProp.hasExtension ? 'btn-navy' : 'btn-primary'}" data-action="expand-prop" data-pid="${curProp.id}" ${curProp.hasExtension ? 'disabled' : ''}>
              ${curProp.hasExtension ? '✓ +45 m² Wing Added' : `Build +45 m² Wing (${esc(formatMoney(Math.max(1500, Math.round(45 * eraBuildCostPerM2(S.country, S.year))), S.country, true))})`}
            </button>`}
          </div></details>`}
        </div>
      ` : ''}
      ` : `
      <div class="section-head">
        <h2>${icon('cube3d', 18)} Where you live</h2>
        <span class="hud-pill">${esc(wherePill)}</span>
      </div>
      <p style="font-size:0.92rem;line-height:1.55;margin:6px 0">${whereLiveLine}</p>
      <p style="font-size:0.92rem;line-height:1.55;margin:6px 0">${whereOwnerLine} ${whereCostLine}</p>
      ${/* v3 S5a, the rent answers what caused it: regime, reviews, landlord. */ (S.housing.mode === 'rent' && S.housing.monthlyRent > 0) ? `<details class="cause-block"><summary>What this rent is made of</summary>${rentCauseRows(S).map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}<p class="muted">Rent here follows this country's rent rules. The landlord may ask for a rise each year. It does not rise by itself.</p></details>` : ''}
      ${S.housing.mode === 'parents' ? `<p class="muted" style="font-size:0.85rem;line-height:1.55">Your family's home · You cannot furnish it</p>` : ''}
      `}
    </div>

    ${S.housing.properties.length > 0 ? `
      <div class="card">
        <div class="section-head">
          <h3>Homes and property you own (${S.housing.properties.length})</h3>
          <span class="muted">Tap a property to open its actions</span>
        </div>
        <div style="position:sticky;top:0;z-index:2;background:var(--card,#fff);padding:6px 0"><strong>${S.housing.properties.length} owned · worth about ${esc(aboutMoney(S.housing.properties.reduce((a,p2)=>a+(Number(p2.valueInPlayerMoney)||0),0), S.country))}</strong> <span class="muted">· ${S.housing.properties.filter(p2=>p2.rentedOut||(p2.units||[]).some(u=>u.rentedOut)).length} rented</span>
        <div class="ui-cluster ui-cluster-tight"><input type="search" placeholder="Search properties" data-owned-search aria-label="Search properties" style="flex:1;min-width:120px"><select data-owned-filter aria-label="Filter properties"><option value="all">All</option><option value="rented">Rented</option><option value="empty">Empty</option><option value="home">Your home</option><option value="office">Offices</option><option value="shop">Shops</option></select></div></div>
        ${S.housing.properties.map(pr => `
          <details class="owned-card" data-owned-row data-status="${S.housing.currentHomeId===pr.id?'home':(pr.rentedOut||(pr.units||[]).some(u=>u.rentedOut))?'rented':'empty'}" data-kind="${pr.spec?.typeId==='office_building'?'office':(pr.units||[]).some(u=>u.kind==='shop')?'shop':'home'}" data-search="${esc((pr.name+' '+(pr.city||'')).toLowerCase())}"><summary><strong>${esc(pr.name)}</strong> <span class="muted">· worth about ${esc(aboutMoney(pr.valueInPlayerMoney, S.country))} · ${S.housing.currentHomeId===pr.id?'your home':(pr.rentedOut||(pr.units||[]).some(u=>u.rentedOut))?'rented':'empty'}${pr.units?.length?` · ${pr.units.length} unit${pr.units.length===1?'':'s'}`:''}</span></summary>
          <div class="item-row"${pr.units?.length ? ' style="flex-wrap:wrap"' : ''}>
            <div style="display:flex;align-items:center;gap:10px">
              ${renderHomeTypeArt(pr.shape || 'apartment', pr.country || S.country, 64, pr.styleId || pr.unitId || pr.id)}
              <div class="item-row-main">
                <strong>${esc(pr.name)}</strong>
                <span>Worth about <strong class="figs">${esc(aboutMoney(pr.valueInPlayerMoney, S.country))}</strong>${/* v766 - A HOME'S VALUE IS TODAY'S MONEY ON A PRICE FROM ITS OWN YEAR. nativeValue is the price in valueYear's money and valueInPlayerMoney is that price moved to this year and converted, so the two figures differ by the house-price index and read as two exchange rates to anyone who cannot see the year. The row says which year the price it came from belongs to, and says nothing when that year is the one being played. */ Number(pr.valueYear) > 0 && Number(pr.valueYear) !== Number(S.year) ? ` (from a ${Number(pr.valueYear)} price)` : ''} · Finish: ${esc(finishWord(pr.finishing))}${pr.contractorQuality?` · Builder quality ${Math.round(pr.contractorQuality*100)}%`:''}${pr.defectAccepted?' · Fault you kept':''} · Condition: <strong class="${(pr.conditionPct ?? 100) < 70 ? 'text-bad' : 'text-good'}">${Math.round(pr.conditionPct ?? 100)}%</strong> ${pr.monthsLeft > 0 ? `· ${pr.monthsLeft}m ${instalmentsWord(pr.country || S.country)} left` : '· Fully paid, it is yours'} ${(() => { const _row = !pr.ruralCabin && pr.catalogId ? getHousingFor(pr.country || S.country, S.year).find(h => h.id === pr.catalogId) : null; const _svc2026 = Number(_row?.monthlyService2026) || 0; if (_svc2026 <= 0) return ''; const _svc = Math.round(convertCurrency(eraLocalCost(_svc2026, pr.country || S.country, S.year), pr.country || S.country, S.country, S.year)); return _svc > 0 ? `· Monthly building cost <strong class="figs">${esc(formatMoney(_svc, S.country))}/mo</strong> (paid every month)` : ''; })()} ${pr.lastMarketChange?`· ${esc(housingMarketLabel(pr.lastMarketChange.realChange))} (${pr.lastMarketChange.realChange>=0?'+':''}${Math.round(pr.lastMarketChange.realChange*100)}% real)`:''} ${pr.ruralCabin?`· Rural getaway · annual tax ${esc(formatMoney(pr.annualTaxNative||0,pr.country))}, insurance ${esc(formatMoney(pr.annualInsuranceNative||0,pr.country))}, maintenance 3% of value`:""} ${pr.rentedOut && !(pr.units && pr.units.length) ? `· (${pr.tenantMode === 'short_term' ? 'rent to holiday guests' : (pr.landlord && pr.landlord.tenant ? 'let to a tenant' : 'let, no tenant yet')})` : ''}${/* v2.11 W3: premises link on the property card */ (() => { const _b = businessUsingProperty(S, pr.id); return _b ? ` · <strong>Used by ${esc(_b.name)}</strong>` : ''; })()}</span>
              </div>
            </div>
            ${(pr.elevators||[]).map(e=>{const eq=elevatorReplacementQuote(S,pr,e);const age=Math.floor(elevatorAgeYears(e));const eol=elevatorEndOfLife(e);
              const routes=e.state==='broken'?['repair','wait_parts','replace_cash','replace_financed',...(eol?['scrap','strip','keep_repairing']:[])]:eol?['replace_cash','replace_financed','scrap','strip','keep_repairing']:[];
              const cost={repair:f2(eq.repairPlayer),wait_parts:f2(Math.round(eq.repairPlayer*0.6))+' · 3 months',replace_cash:f2(eq.cashPlayer),replace_financed:f2(eq.monthly)+'/month for '+eq.months+' months, '+f2(eq.financedTotal)+' in all',scrap:'+'+f2(eq.scrapPlayer),strip:f2(eq.stripPlayer),keep_repairing:f2(eq.repairPlayer)};
              return `<div style="width:100%"><span>Lift: ${esc(elevatorModel(e.model).label)}, ${e.capacity} persons, serving ${e.floors || pr.floors || '?'} floors, ${age} year${age===1?'':'s'} old, repaired ${e.repairs.length} time${e.repairs.length===1?'':'s'}${e.repairs.length?' (last '+e.repairs[e.repairs.length-1].year+', '+f2(e.repairs[e.repairs.length-1].costPlayer)+')':''}, running cost ${f2(eq.maintenancePlayer)} a month in the monthly building cost. ${e.state==='broken'?'<strong>Broken down.</strong> Residents are unhappy and the rent is down until it runs.':e.state==='working'?(eol?'It has reached the age where replacing it is usually the cheaper road.':'Working.'):esc(e.state)+', '+(e.repairMonthsLeft||0)+' month'+((e.repairMonthsLeft||0)===1?'':'s')+' left.'}</span>
              <div class="ui-cluster ui-cluster-tight">${routes.map(r=>`<button class="btn btn-sm" data-action="elevator-route" data-pid="${pr.id}" data-eid="${e.id}" data-route="${r}">${esc(ELEVATOR_ROUTES[r])} · ${esc(cost[r])}</button>`).join('')}</div></div>`;}).join('')}
            ${pr.units?.length ? `<div style="width:100%;flex:0 0 100%">
              <div style="position:sticky;top:0;z-index:2;background:var(--card,#fff);padding:6px 0"><strong>${(()=>{const n=k=>pr.units.filter(u=>k(u)).length;/* Batch52 playtest: the head counted every home as flats unless the spec said row/twin, so a house over shops and a penthouse over flats read as flats. Each unit's own label names its kind. */const groups=[['flat',n(u=>/^Flat \d/.test(u.unitLabel||''))],['penthouse',n(u=>u.isPenthouse||u.kind==='penthouse')],['house',n(u=>/^House \d/.test(u.unitLabel||''))],['half',n(u=>/^Half \d/.test(u.unitLabel||''))],['office',n(u=>u.kind==='office')],['shop',n(u=>u.kind==='shop')]];const plural={flat:'flats',penthouse:'penthouses',house:'houses',half:'halves',office:'offices',shop:'shops'};return groups.filter(([,c])=>c).map(([w,c])=>`${c} ${c===1?w:plural[w]}`).join(' and ');})()}</strong> <span class="muted">· ${pr.units.filter(u=>u.rentedOut).length} rented out · ${pr.units.filter(u=>!u.rentedOut&&!u.ownerOccupied).length} empty · rent coming in ${esc(formatMoney(buildingMonthlyIncomeLocal(S, pr), S.country))} a month${pr.salePending?' · Whole building listed for sale':''}</span>
              <div class="ui-cluster ui-cluster-tight"><input type="search" placeholder="Search units" data-unit-search="${pr.id}" aria-label="Search units" style="flex:1;min-width:120px"><select data-unit-filter="${pr.id}" aria-label="Filter units"><option value="all">All units</option><option value="empty">Empty</option><option value="rented">Rented</option><option value="office">Offices</option><option value="shop">Shops</option><option value="flat">Flats</option></select></div></div>
              ${[...pr.units].sort((a,b)=>(Number(a.floor)||0)-(Number(b.floor)||0)||String(a.unitLabel).localeCompare(String(b.unitLabel))).map((u,ui,arr) => { const floorHead = ui===0 || (Number(arr[ui-1].floor)||0)!==(Number(u.floor)||0) ? `<details class="unit-floor-group"><summary><strong>${(Number(u.floor)||0)<=0?'Ground floor':`Floor ${u.floor}`}</strong> <span class="muted">${arr.filter(x=>(Number(x.floor)||0)===(Number(u.floor)||0)).length} ${arr.filter(x=>(Number(x.floor)||0)===(Number(u.floor)||0)).length===1?'unit':'units'} · ${arr.filter(x=>(Number(x.floor)||0)===(Number(u.floor)||0)&&x.rentedOut).length} rented</span></summary>` : ''; const floorTail = ui===arr.length-1 || (Number(arr[ui+1].floor)||0)!==(Number(u.floor)||0) ? '</details>' : ''; const tenant = u.landlord?.tenant; const dep = u.landlord?.deposit; const leaseLeft = Math.round(Number(u.landlord?.lease?.monthsLeft) || 0);
                const shopOffer = u.kind === 'shop' && !tenant ? shopOfferFor(S, u) : null;
                const shopGone = u.kind === 'shop' && !tenant && !shopOffer ? shopDeclinedThisMonth(S, u) : null;
                const shopLocal = n => formatMoney(Math.round(convertCurrency(Math.round(n), u.country || S.country, S.country, S.year)), S.country);
                const status = u.convertingToPenthouse ? `Being made into a penthouse with the rest of the top floor (${pr.penthouseConversion?.state === 'permit' ? 'waiting for the permit' : 'work under way'}, about ${Math.max(1, Math.round(Number(pr.penthouseConversion?.monthsLeft) || 1))} month${Math.max(1, Math.round(Number(pr.penthouseConversion?.monthsLeft) || 1)) === 1 ? '' : 's'} left). It cannot be rented, sold or lived in until the penthouse is finished.`
                  : u.salePending ? (u.salePending.accepted ? `Offer accepted, closes next month${tenant?`, tenant stays: ${tenant.name} keeps renting from the new owner`:''}` : u.salePending.bestOffer ? `${u.salePending.bestOffer.buyer} offers about ${aboutMoney(roundSaleMoney(u.salePending.bestOffer.amount), S.country)} (asking about ${aboutMoney(roundSaleMoney(u.salePending.asking), S.country)})${tenant?`, tenant stays: ${tenant.name} keeps renting from the new owner`:''}` : `Listed for sale, asking about ${aboutMoney(roundSaleMoney(u.salePending.asking||0), S.country)}, waiting for a buyer${tenant?`, tenant stays: ${tenant.name} keeps renting from the new owner`:''}`)
                  : u.ownerOccupied ? 'You live here'
                  : u.rentedOut && u.tenantMode === 'short_term' ? `Rent to holiday guests, net about ${aboutMoney(Math.round(effectiveMonthlyRentLocal(S, u) / 100) * 100, S.country)} a month`
                  : tenant ? `${u.kind === 'shop' ? `Rented to ${tenant.name}, who chose to open ${/^[aeiou]/i.test(tenant.tradeLabel || 'shop') ? 'an' : 'a'} ${String(tenant.tradeLabel || 'shop').toLowerCase()}` : `Rented to ${tenant.name}`}, ${formatMoney(effectiveMonthlyRentLocal(S, u), S.country)} a month, ${leaseLeft} month${leaseLeft === 1 ? '' : 's'} left${dep?.held ? `, deposit held ${formatMoney(dep.amountLocal, S.country)}` : ''}`
                  : shopOffer ? `${shopOffer.fullName} wants to open ${/^[aeiou]/i.test(shopOffer.tradeLabel) ? 'an' : 'a'} ${String(shopOffer.tradeLabel).toLowerCase()} here - their business, their choice. They offer ${shopLocal(shopOffer.offerNative)} a month for ${Math.round(shopOffer.termMonths / 12)} year${Math.round(shopOffer.termMonths / 12) === 1 ? '' : 's'}. Shops like this here let for about ${esc(aboutMoney(Math.round(convertCurrency(Math.round(shopOffer.marketNative), u.country || S.country, S.country, S.year)), S.country))} a month. Nothing is signed yet.`
                  : u.rentedOut ? `Listed for a tenant at about ${aboutMoney(effectiveMonthlyRentLocal(S, u), S.country)} a month`
                  : shopGone ? (shopGone.why === 'could not pay the rent here' ? `Nobody who wants this shop can pay its rent this month. Ask again next month, or sell it.` : `${shopGone.name} has gone. Nobody else has asked about this shop this month. Ask again next month, or sell it.`)
                  : u.kind === 'shop' ? `Empty shop room. Rent it out and the tenant chooses the business, or sell it.`
                  : u.kind === 'office' ? `Empty office. Rent it to a business, or sell it.`
                  : `Empty, would rent for about ${aboutMoney(effectiveMonthlyRentLocal(S, u), S.country)} a month`;
                return `${floorHead}<div class="item-row unit-row" data-unit-row="${pr.id}" data-status="${u.rentedOut?'rented':u.ownerOccupied?'lived':'empty'}" data-kind="${u.kind||'flat'}" data-search="${esc((u.unitLabel+' '+(u.kind||'flat')+' floor '+(u.floor||0)).toLowerCase())}" style="width:100%"><div class="item-row-main">
                  <strong>${esc(u.unitLabel)}</strong> <span class="muted">${u.kind === 'shop' ? `Ground floor · ${u.areaM2} m² · ${u.shopFrontage} m wide on the street` : u.kind === 'office' ? `Floor ${u.floor} · ${u.areaM2} m² office · ${u.rooms} room${Number(u.rooms)===1?'':'s'} · ${u.bathrooms} toilet${Number(u.bathrooms)===1?'':'s'}` : `${flatPhrase(u, pr)} · ${u.bedrooms ? `${u.bedrooms} bed` : 'studio'} · ${u.bathrooms} bath${u.isPenthouse ? ` · terrace ${u.terraceM2} m²` : ''}`} · worth about ${esc(aboutMoney(u.valueInPlayerMoney, S.country))} · condition ${Math.round(u.conditionPct ?? 100)}%</span>                  <span>${esc(status)}</span></div>
                  <details class="unit-actions"><summary>Tap for actions</summary><div class="ui-cluster ui-cluster-tight">
                    ${pr.salePending ? '' : u.convertingToPenthouse ? '<span class="hud-pill">Penthouse work under way</span>' : u.ownerOccupied ? '<span class="hud-pill">Your home</span>' : u.salePending ? (u.salePending.accepted?'<button class="btn btn-sm" disabled>Sale agreed, closes next month</button>':`${u.salePending.bestOffer?`<button class="btn btn-sm" data-action="sale-accept" data-id="${u.id}">Accept about ${esc(aboutMoney(roundSaleMoney(u.salePending.bestOffer.amount), S.country))}</button><button class="btn btn-sm" data-action="sale-counter" data-id="${u.id}">Ask for more</button><button class="btn btn-sm" data-action="sale-wait" data-id="${u.id}">Wait for another buyer</button>`:'<button class="btn btn-sm" disabled>Waiting for a buyer</button>'}<button class="btn btn-sm" data-action="sale-reprice" data-id="${u.id}" data-asking="${roundSaleMoney(saleEstimate(S,u).market*0.95)}">Lower asking</button><button class="btn btn-sm" data-action="sale-withdraw" data-id="${u.id}">Call off the sale</button>`) : `                      ${shopOffer ? `<button class="btn btn-sm" data-action="shop-offer-accept" data-id="${u.id}">Accept ${esc(shopLocal(shopOffer.offerNative))} a month</button>${shopOffer.status !== 'countered' && shopOffer.marketNative > shopOffer.offerNative ? `<button class="btn btn-sm" data-action="shop-offer-counter" data-id="${u.id}" data-rent="${shopOffer.marketNative}">Ask for the market rent, about ${esc(aboutMoney(Math.round(convertCurrency(Math.round(shopOffer.marketNative), u.country || S.country, S.country, S.year)), S.country))} a month</button><button class="btn btn-sm" data-action="shop-offer-counter" data-id="${u.id}" data-rent="${Math.round((shopOffer.offerNative + shopOffer.marketNative) / 2)}">Ask halfway, ${esc(shopLocal(Math.round((shopOffer.offerNative + shopOffer.marketNative) / 2)))} a month</button>` : ''}<button class="btn btn-sm" data-action="shop-offer-decline" data-id="${u.id}">Say no</button>`
                      : !u.rentedOut ? (shopGone ? `<button class="btn btn-sm" disabled>Ask again next month</button>` : u.kind === 'shop' || u.kind === 'office' ? `<button class="btn btn-sm" data-action="unit-rent" data-id="${u.id}">Rent to a business</button>` : `<button class="btn btn-sm" data-action="unit-rent" data-id="${u.id}">Rent out</button><button class="btn btn-sm" data-action="unit-holiday" data-id="${u.id}">Rent to holiday guests</button>`) : ''}
                      ${u.rentedOut && u.tenantMode === 'short_term' ? `<button class="btn btn-sm" data-action="unit-rent" data-id="${u.id}">Switch to normal rent</button>` : ''}
                      ${u.rentedOut ? `<button class="btn btn-sm" data-action="unit-stop-lease" data-id="${u.id}">Stop the rent</button>` : ''}
                      ${u.kind !== 'shop' && u.kind !== 'office' && u.canLive !== false && pr.country === S.country ? (tenant && leaseLeft > 0 ? `<button class="btn btn-sm" disabled>Rented for ${leaseLeft} more month${leaseLeft === 1 ? '' : 's'}</button>` : `<button class="btn btn-primary btn-sm" data-action="unit-move-in" data-id="${u.id}">Move in</button>`) : ''}
                      ${u.kind!=='shop'&&u.kind!=='office'&&!u.rentedOut?`<span class="muted" style="width:100%">Holiday guests: ${esc(holidayGuestsQuote(S,u,effectiveMonthlyRentNative(S,{...u,tenantMode:'long_term'})).line)}</span>`:''}
                      ${furnishHomeButtonHtml(S, u, uiState)}
                      ${(()=>{const est=saleEstimate(S,u);return `<button class="btn btn-sm" data-action="unit-sell" data-id="${u.id}" data-asking="${roundSaleMoney(est.market*0.95)}">Sell quick, ask about ${esc(aboutMoney(roundSaleMoney(est.market*0.95), S.country))}</button><button class="btn btn-sm" data-action="unit-sell" data-id="${u.id}" data-asking="${roundSaleMoney(est.market)}">List at market, about ${esc(aboutMoney(roundSaleMoney(est.market), S.country))}</button><button class="btn btn-sm" data-action="unit-sell" data-id="${u.id}" data-asking="${roundSaleMoney(est.market*1.07)}">Try high, ask about ${esc(aboutMoney(roundSaleMoney(est.market*1.07), S.country))}</button><span class="muted">Sells for ${esc(saleRangeWords(S,est))}${tenant?' (tenant stays)':''}.</span>`;})()}`}
                  </div></details>${furnishHomeMenuHtml(S, u, uiState)}</div>${floorTail}`; }).join('')}            </div>` : ''}
            ${S.player.age>=18?(()=>{const btns=staffHireButtonsHtml(S,pr.id);if(!btns)return '';return `<details style="width:100%"><summary><strong>Staff at ${esc(pr.name)}</strong> <span class="muted">${householdStaffForHome(S,pr.id).length?householdStaffForHome(S,pr.id).map(x=>`${esc(x.personName||x.name)} (${esc(x.name)})`).join(', '):'nobody hired here yet'}</span></summary>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${btns}</div>
              <div class="muted">Wage fits this home's country and size.</div></details>`;})():''}
            <div class="ui-cluster ui-cluster-tight">
              ${(pr.incidents||[]).some(d=>d.kind==='ceiling_water'&&d.status==='open')?`<button class="btn btn-sm" data-action="repair-ceiling-water" data-id="${pr.id}">Repair ceiling · ${esc(formatMoney(pr.incidents.find(d=>d.kind==='ceiling_water').quote.paid,S.country))}</button>`:''}
              ${(pr.conditionPct ?? 100) < 98 ? `<button class="btn btn-sm" data-action="renovate-prop" data-id="${pr.id}">Renovate · ${esc(formatMoney(renovationCost(pr), S.country))} (+5.5%)</button>` : ''}
              ${!pr.units?.length ? furnishHomeButtonHtml(S, pr, uiState) : ''}
              ${(!pr.units?.length && pr.country === S.country && S.housing.currentHomeId !== pr.id) ? ((pr.landlord && pr.landlord.tenant && Number(pr.landlord.lease && pr.landlord.lease.monthsLeft) > 0) ? `<button class="btn btn-sm" disabled>Let for ${Math.round(Number(pr.landlord.lease.monthsLeft))} more ${Math.round(Number(pr.landlord.lease.monthsLeft)) === 1 ? 'month' : 'months'}</button>` : `<button class="btn btn-primary btn-sm" data-action="move-into-prop" data-id="${pr.id}">Move In</button>`) : ''}
              ${!pr.units?.length && S.housing.currentHomeId !== pr.id && !pr.ruralCabin ? `<button class="btn btn-sm" data-action="toggle-rent-prop" data-id="${pr.id}">${pr.rentedOut ? 'Stop Lease' : 'Lease Out'}</button>` : ''}
              ${!pr.units?.length && S.housing.currentHomeId !== pr.id && !pr.ruralCabin ? `<button class="btn btn-sm" data-action="toggle-tenant-mode" data-id="${pr.id}">${pr.tenantMode === 'short_term' ? 'Switch to long-term rent' : 'Rent to holiday guests'}</button><span class="muted" style="width:100%">Short stays, like Airbnb: empty nights, cleaning, fees and wear come out of the rent, so the net can be less than a long rent. ${esc(holidayGuestsQuote(S, pr, effectiveMonthlyRentNative(S, { ...pr, tenantMode: 'long_term' })).line)}</span>` : ''}
              ${/* v2.45: the home you live in used to show NO lease button at all —
                 users read the card header ("rent out to tenants") and found nothing.
                 Show the action disabled with the way through. */ ''}
              ${/* v2.45: lived-in home offers the one-tap move-out-and-lease
                 when another owned home is available, else the requirement. */ ''}
              ${!pr.units?.length && S.housing.currentHomeId === pr.id && !pr.ruralCabin ? (S.housing.properties.some(p2 => p2.id !== pr.id && p2.country === S.country && !p2.ruralCabin && !p2.landlord?.tenant) ? `<button class="btn btn-sm" data-action="move-out-lease-prop" data-id="${pr.id}">Move out &amp; Lease Out</button>` : `<button class="btn btn-sm" disabled>Move out &amp; Lease Out</button> ${lockReason('You live in this home', 'To rent it to tenants you need somewhere else to live: buy or sign a lease on another home first. Then this button moves you and leases this one out in one tap.')}`) : ''}
              ${(()=>{const L=pr.salePending;const est=saleEstimate(S,pr,L?.printedGrossSale||L?.marketAtListing);const fm=n=>esc(aboutMoney(roundSaleMoney(n),S.country));
              if(L&&L.accepted)return `<div class="muted" style="width:100%">Offer accepted at ${esc(formatMoney(L.grossSale,S.country))}. Closes next month.</div>`;
              if(L)return `<div class="muted" style="width:100%">Asking about ${fm(L.asking)} · sells for ${esc(saleRangeWords(S,est))}${L.bestOffer?` · ${esc(L.bestOffer.buyer)} offers about ${fm(L.bestOffer.amount)}`:' · no offer yet'}</div>${L.bestOffer?`<button class="btn btn-sm" data-action="sale-accept" data-id="${pr.id}">Accept</button><button class="btn btn-sm" data-action="sale-counter" data-id="${pr.id}">Ask for more</button><button class="btn btn-sm" data-action="sale-wait" data-id="${pr.id}">Wait for another buyer</button>`:''}<button class="btn btn-sm" data-action="sale-reprice" data-id="${pr.id}" data-asking="${roundSaleMoney(est.market*0.95)}">Lower asking</button><button class="btn btn-sm" data-action="sale-withdraw" data-id="${pr.id}">Call off the sale</button>`;
              return `<details class="sell-menu" style="width:100%"><summary><strong>List for sale</strong> <span class="muted">sells for ${esc(saleRangeWords(S,est))}</span></summary><div><button class="btn btn-sm" data-action="sell-prop" data-id="${pr.id}" data-asking="${roundSaleMoney(est.market*0.95)}">Sell quick, ask about ${fm(est.market*0.95)}</button><button class="btn btn-sm" data-action="sell-prop" data-id="${pr.id}" data-asking="${roundSaleMoney(est.market)}">List at market, about ${fm(est.market)}</button><button class="btn btn-sm" data-action="sell-prop" data-id="${pr.id}" data-asking="${roundSaleMoney(est.market*1.07)}">Try high, ask about ${fm(est.market*1.07)}</button><div class="muted">Buyers offer over months. High asking slows offers, low asking speeds them.</div></div></details>`;})()}              ${pr.bankLoan&&pr.monthsLeft>0?`<div class="muted" style="width:100%">${esc(pr.bankLoan.lender||'Bank')} ${pr.bankLoan.kind==='construction'?'construction loan':'mortgage'}${pr.bankLoan.annualRate!=null?` at ${(pr.bankLoan.annualRate*100).toFixed(1)}%/yr`:''}: ${pr.monthsLeft} monthly payments left, ${esc(formatMoney(pr.installmentRemaining||0,S.country))} still owed in all. The bank holds the title until the last payment.</div>`:''}
              ${(()=>{const cb=coOwnerBlocker(pr,'sell')||coOwnerBlocker(pr,'demolish');if(!cb)return '';const cq=coOwnerConsentQuote(S,pr,'sell');return `<div class="muted" style="width:100%">${esc(cb)} ${esc(cq.line)}</div><button class="btn btn-sm" data-action="coowner-ask" data-id="${pr.id}" data-ask="sell">Ask co-owners to sell</button><button class="btn btn-sm" data-action="coowner-ask" data-id="${pr.id}" data-ask="demolish">Ask co-owners to pull it down</button><button class="btn btn-sm" data-action="coowner-buyout" data-id="${pr.id}">Buy their shares · ${esc(formatMoney(cq.fairTotalPlayer,S.country))}</button>`;})()}
              ${(()=>{const rq=redevelopmentQuote(S,pr.id);if(!rq.plotM2)return '';const bits=[`demolition ${esc(formatMoney(rq.demolition.netPlayer,S.country))} after ${esc(formatMoney(rq.demolition.salvagePlayer,S.country))} from selling parts`,rq.tenants.length?`${rq.tenants.length} tenant${rq.tenants.length===1?'':'s'} to settle for ${esc(formatMoney(rq.tenantCost,S.country))}`:null,rq.loanPayoff?`loan payoff ${esc(formatMoney(rq.loanPayoff,S.country))}`:null].filter(Boolean).join(' · ');
              if(rq.blockers.length)return `<details class="demolish-menu" style="width:100%"><summary><strong>Demolish</strong> <span class="muted">Pull it down and build again · ${rq.plotM2} m² plot stays yours</span></summary><div class="muted">Not yet: ${esc(rq.blockers[0])}</div></details>`;
              const planRow=(plan,label,complaint)=>{const q=redevelopmentQuote(S,pr.id,{neighbourPlan:plan});return `<div><button class="btn btn-sm" data-action="demolish-prop" data-id="${pr.id}"${plan!=='normal'?` data-plan="${plan}"`:''}>${label}</button> <span class="muted">${esc(formatMoney(q.totalToClear,S.country))} in all · ${q.demolition.months} month${q.demolition.months===1?'':'s'} clearing · ${complaint}</span></div>`;};
              /* Batch33: the breakdown was worked out and never shown, so a
                 total with tenants or a loan in it looked like demolition
                 alone; and Rushed said "sooner" on a small home where it
                 clears in the same month as Normal. Words follow the quote. */
              const rushedMonths=redevelopmentQuote(S,pr.id,{neighbourPlan:'rushed'}).demolition.months;
              return `<details class="demolish-menu" style="width:100%"><summary><strong>Demolish</strong> <span class="muted">Pull it down and build again · ${rq.plotM2} m² plot stays yours · a tower, building or office can cover 80-90% of the plot</span></summary><div class="muted">In all means ${bits}.</div>${planRow('normal','Normal','day hours, neighbours told')}${planRow('careful','Careful','neighbours told first, screens up, fewest complaints')}${planRow('rushed','Rushed',rushedMonths<rq.demolition.months?'long hours, sooner, neighbours may complain':'long hours, neighbours may complain')}${rq.livesHere?'<div class="muted">You live here, so you move out first.</div>':''}</details>`;})()}
              ${(()=>{if(!pr.units?.length)return '';const pq=penthouseConversionQuote(S,pr.id);const fm=n=>esc(formatMoney(n,S.country));
                if(pr.penthouseConversion)return `<div class="muted" style="width:100%">Top floor is being made into a penthouse: ${pr.penthouseConversion.state==='permit'?'waiting for the permit':'work under way'}, about ${Math.max(1,Math.round(Number(pr.penthouseConversion.monthsLeft)||1))} month${Math.max(1,Math.round(Number(pr.penthouseConversion.monthsLeft)||1))===1?'':'s'} left. The top flats cannot be rented, sold or lived in until it is finished.</div>`;
                if(pq.blockers.length)return `<div class="muted" style="width:100%">Make the top floor a penthouse: ${esc(pq.blockers[0])}</div>`;
                const tenantBit=pq.tenants.length?` ${pq.tenants.map(x=>esc(x.name)).join(', ')} on the top floor ${pq.tenants.length===1?'leaves':'leave'} and ${pq.tenants.length===1?'is':'are'} settled for ${esc(formatMoney(pq.tenantCost,S.country))} (deposit back, plus rent left, up to six months).`:'';
                return `<button class="btn btn-sm" data-action="penthouse-convert" data-id="${pr.id}">Make the top floor a penthouse · ${fm(pq.totalPlayer)} in all</button><div class="muted" style="width:100%">Floor ${pq.topFloor}: ${pq.topUnits.length} flat${pq.topUnits.length===1?'':'s'} (${pq.areaM2} m²) become one penthouse with a ${pq.terraceM2} m² terrace. Permit about ${pq.permitMonths} month${pq.permitMonths===1?'':'s'} (fee ${fm(pq.permitFeePlayer)}), work about ${pq.workMonths} month${pq.workMonths===1?'':'s'} (${fm(pq.workPlayer)}).${tenantBit} The top floor stays empty until done — worth about ${esc(aboutMoney(pq.valueAfter,S.country))} after, up from about ${esc(aboutMoney(pq.valueBefore,S.country))}. Penthouse rent about ${esc(aboutMoney(pq.rentAfterLocal,S.country))} a month, against about ${esc(aboutMoney(pq.rentBeforeLocal,S.country))} for the top flats (estimate).</div>`;})()}
            </div>
            ${!pr.units?.length ? furnishHomeMenuHtml(S, pr, uiState) : ''}
          </div>
          </details>
        `).join('')}
      </div>
    ` : ''}

    ${/* v2.15 W1, landlord cards (named tenants, deposits, leases,
      damage, market) live under the portfolio, same tab, no new tab. */ renderLandlordSectionHtml(S)}

    ${S.player.age >= 18 ? `
      <div class="card">
        <div class="section-head">
          <h3>Household Staff (${S.housing.staff.length} Active${S.housing.staff.length ? ` · ${esc(formatMoney(S.housing.staff.reduce((t, x) => t + (Number(x.monthlyCostLocal) || 0), 0), S.country))}/mo` : ''}) & homes to rent</h3>
          ${/* v223 C2 - the chauffeur line is only true with no chauffeur on the books and no valid licence; a hired one is named as the driver. */ S.housing.staff.some(x => x.roleKey === 'driver') ? '<span class="muted">Your driver drives you.</span>' : ((S.drivingLicence?.valid && S.drivingLicence.expiresYear > S.year) ? '' : '<span class="muted">Hire a driver on the card for your home and they drive you without a licence.</span>')}
        </div>
        ${(() => { const curId=S.housing.currentHomeId||null; const ownedCard=(S.housing.properties||[]).some(pr=>pr.id===curId||(pr.units||[]).some(u=>u.id===curId)); const legacyHere=curId&&householdStaffForHome(S,curId).length&&!(S.housing.properties||[]).some(pr=>pr.id===curId); const homeId=legacyHere?curId:null;
          if (ownedCard && !legacyHere) return '<p class="muted" style="margin:0 0 10px">Staff for your home are on its card above, under Staff at that home. One set of staff for one home.</p>';
          const hireBtns = staffHireButtonsHtml(S,homeId);
          const hireCount = (hireBtns.match(/<button/g) || []).length;
          /* Batch32 audit: the hire buttons printed open here while an owned
             home folds them under Staff at that home. Same fold here; a role
             already hired keeps it open so ending it stays in sight. */
          return `<details class="tap-section" data-panel="staff-hire"${hireBtns.includes('End role') ? ' open' : ''}><summary><span>Hire staff</span><span class="hud-pill">${hireCount} role${hireCount === 1 ? '' : 's'} · tap to open</span></summary><div class="muted" style="margin:6px 0">For ${esc(S.housing.currentHomeName || 'the home you live in')}, where you live. Staff for a home you own are on that home's card above.</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">${hireBtns}</div></details>`; })()}
        <details class="tap-section" data-panel="home-rentals"${(S.housing.playerLease?.rentArrears > 0 || (S.housing.playerLease?.damage || []).some(d => d.status === 'open')) ? ' open' : ''}><summary><span>Rental leases</span><span class="hud-pill">${rentalUnits.length} to rent · tap to open</span></summary>
        <div style="border-top:1px solid var(--line-soft);padding-top:8px">
          ${S.housing.playerLease?.status==='active'?'<p>Deposit held: '+esc(formatMoney(S.housing.playerLease.deposit,S.housing.playerLease.country))+' · rent still owed: '+esc(formatMoney(S.housing.playerLease.rentArrears||0,S.country))+'. Unpaid rent and damage come out of it when you leave; the rest comes back.</p>':''}
          ${S.housing.playerLease?.status==='active'&&S.housing.playerLease.rentArrears>0?'<div style="margin:8px 0"><button class="btn btn-sm" data-action="pay-player-rent-arrears">Clear unpaid rent · '+esc(formatMoney(S.housing.playerLease.rentArrears,S.country))+' cash</button></div>':''}
          ${(S.housing.playerLease?.damage||[]).filter(d=>d.status==='open').map(d=>'<div class="item-row"><span>Damage · '+esc(d.label)+' · '+esc(formatMoney(d.cost,S.country))+'</span><button class="btn btn-sm" data-action="repair-player-rental" data-id="'+esc(d.id)+'">Repair before inspection</button></div>').join('')}
          <strong class="ui-note-sm">Homes to rent in ${esc(countryNameInSentence(S.country))}:</strong>
          ${rentalUnits.length ? `<p class="muted ui-note-sm" style="margin:4px 0 8px">Pay to sign: one month setup fee (not back) plus one month deposit (back when you move out), and keep one month rent in cash: about ${esc(aboutMoney(Math.min(...rentalUnits.map(h => rentalMoveInQuote(S, h).cashRequired)), S.country))} to about ${esc(aboutMoney(Math.max(...rentalUnits.map(h => rentalMoveInQuote(S, h).cashRequired)), S.country))} in all, by home. Each card says its own total.</p>
          <details class="tap-section" data-panel="homes-to-rent"><summary><span>See the ${rentalUnits.length} home${rentalUnits.length === 1 ? '' : 's'} to rent</span><span class="hud-pill">cash to have from about ${esc(aboutMoney(Math.min(...rentalUnits.map(h => rentalMoveInQuote(S, h).cashRequired)), S.country))}</span></summary>` : ''}
          ${rentalUnits.map(h => {
            const quote = rentalMoveInQuote(S, h);
            const rCost = quote.monthlyRent;
            /* v403 LISTING CARD (rental). DESIGN CALL (mine): same cream card; rent and the due-at-signing total as figures,
               one short note for what is refundable, and a chip for whether your cash covers the required amount. Sign Lease unchanged.
               v223: the engine sets fee, deposit and reserve all equal to one month's rent, so printing fee and deposit as their own
               figures printed the rent three times; the card keeps RENT / MO and one DUE AT SIGNING figure, and the note carries the
               refundable fact and the cash-needed total once each. */
            const enough = S.money.cash >= quote.cashRequired;
            return examCardHtml({
              title: `Lease: ${h.name} (${h.rooms} room${h.rooms === 1 ? '' : 's'})`,
              facts: 'Rent starts next month.',
              figs: [['RENT A MONTH', `<span class="figs ui-ink">${esc(formatMoney(rCost, S.country))}</span>`], ['PAY TO SIGN', `<span class="figs ui-ink">${esc(formatMoney(quote.dueOnSigning, S.country))}</span>`]],
              reqs: [], chip: enough ? ['#2F6B4F', 'YOU CAN SIGN'] : ['#8A5E12', 'NEED MORE CASH'],
              note: `Cash to have in all: ${esc(formatMoney(quote.cashRequired, S.country))}.<details><summary>About this home</summary>${esc(whoLivesHere(h, getHousingFor(S.country, S.year)))}</details>`,
              btn: `<button class="btn btn-sm" data-action="rent-home" data-id="${h.id}">Sign the lease</button>`,
            });
          }).join('')}${rentalUnits.length ? '</details>' : ''}
        </div>
        </details>
      </div>
    ` : ''}
  `;
}

/* v2.12 item 1 — Compounds & Lands for a player who cannot afford a
   listing today. A listing is a plan, not a dead row: every row offers
   save-for-this (a staged goal in S.goals), set-a-goal (the deposit that
   unlocks the buy), view-cheaper (only what the player can afford) and
   compare (two listings side by side). */

/* What the player could borrow on top of cash + savings. The Banks tab
   offers personal loans up to 18× the monthly basket (Express 3×,
   Standard 8×, Executive 18×), so loan capacity here is the Executive
   18× figure less any loan balances already owed — and 0 when the
   player could not be approved at all, mirroring takePersonalLoan's
   gates (21+, credit score 560+, not bankrupt, fewer than 2 loans). */
export function loanCapacityLocal(S) {
  if (!S || !S.money) return 0;
  if ((S.player?.age || 0) < 21) return 0;
  if (creditScore(S) < 560) return 0;
  if (S.year <= (S.money.bankruptUntilYear || 0)) return 0;
  if ((S.money.loans || []).length >= 2) return 0;
  const cObj = getCountry(S.country);
  const top = eraLocalCost((cObj.monthlyBasket2026?.rentStandard || 0) * 18, S.country, S.year);
  const owed = (S.money.loans || []).reduce((a, l) => a + (l.balance || 0), 0);
  return Math.max(0, Math.round(top - owed));
}

/* Everything the player could put toward a home today: cash + savings +
   loan capacity. This is what "view cheaper" filters on. */
export function affordableFundsLocal(S) {
  return liquidFundsLocal(S) + loanCapacityLocal(S);
}

/* The price a Compounds row shows, factored out so the row, the
   view-cheaper filter and the compare table all use the same numbers.
   Same maths the row used inline before: area × price/m² × unit/finish
   markups, converted into the player's currency; the down payment is
   the plan's down share (full cash when the plan has no instalments). */
function compoundListingPrice(S, propMarket, dev, selUnit, selFinish, selPlan) {
  /* v2.45: property prices scale with the BIS house-price factor, not CPI
     (a 1989 UK home was ~20% of its 2026 price, not ~35%). */
  const basePpm = eraLocalHouseCost(dev.ppm2026 || 35000, propMarket, S.year);
  const rawNative = Math.round(basePpm * pricedPropertyArea(selUnit) * selUnit.priceMult * selFinish.costMult * (selPlan.totalMarkup || 1.0));
  const downPct = planDownPct(selPlan);
  /* Phase A: the quote includes closing costs, on the market price the
     ledger charges them on, so "pay first about X" is the money that
     actually leaves the account and the button enables truthfully. */
  const marketNative = Math.round(rawNative / (selPlan.totalMarkup || 1.0));
  const closingPlayer = Math.round(convertCurrency(closingCostsQuote(S, marketNative, propMarket).native, propMarket, S.country, S.year));
  const downPlayer = Math.round(convertCurrency(rawNative * downPct, propMarket, S.country, S.year)) + closingPlayer;
  const fullPlayer = Math.round(convertCurrency(rawNative, propMarket, S.country, S.year)) + closingPlayer;
  /* v2.45: bank-mortgage plans (aprModel) amortise at the era's real
     mortgage rate instead of the old 0%-interest flat division. */
  let monthlyPlayer = selPlan.years > 0 ? Math.round((fullPlayer - downPlayer) / (selPlan.years * 12)) : 0; /* closing sits in the first payment, not the instalments */
  if (selPlan.years > 0 && selPlan.aprModel) {
    const rate = eraMortgageApr(propMarket, S.year, selPlan);
    const nativeMonthly = monthlyMortgagePayment(rawNative - Math.round(rawNative * downPct), selPlan.years, rate);
    monthlyPlayer = Math.round(convertCurrency(nativeMonthly, propMarket, S.country, S.year));
  }
  return { fullPlayer, downPlayer, monthlyPlayer, closingPlayer, areaM2: selUnit.area };
}

/* v2.45: the APR a bank-mortgage plan charges in this country and year:
   the era mortgage rate plus any plan add-on (e.g. FHA insurance). */
export function eraMortgageApr(countryId, year, plan) {
  return eraLoanRates(countryId, year).mortgageRate + ((Number(plan?.aprAdd) || 0) / 100);
}

export function propertyPaymentBudgetHtml(S, monthly) {
  if (!(monthly > 0)) return '';
  const summary = S.money?.lastMonthSummary;
  if (!summary || !Number.isFinite(summary.income) || !Number.isFinite(summary.living)) return '<p class="muted">Monthly budget not recorded yet. Check income, living costs and existing debts before signing.</p>';
  const available = summary.income - summary.living - (summary.debt || 0) - (summary.support || 0);
  const after = Math.round(available - monthly);
  return `<details class="property-budget"><summary class="${after < 0 ? 'text-bad' : 'muted'}">Monthly budget: ${esc(formatMoney(after,S.country))} left before housing running costs</summary><p class="muted">Last month: ${esc(formatMoney(summary.income, S.country))} take-home pay. After living, debt and support costs, this instalment leaves ${esc(formatMoney(after, S.country))}/mo before other housing costs or new borrowing. Historical snapshot, not a forecast${!S.career?.employed ? '; no current job' : ''}.</p></details>`;
}

function landListingPrice(S, pl) {
  const area = pl.minArea || 400;
  const nativeCost = eraLocalHouseCost(pl.ppm2026 * area, pl.country, S.year);
  const costPlayer = Math.round(convertCurrency(nativeCost, pl.country, S.country, S.year));
  return { costPlayer, areaM2: area };
}

/* One listing for the compare table, re-priced with the current unit /
   finish / plan selections so the table never disagrees with the rows.
   Keys are `compound:<devId>` or `land:<plotId>`. */
function compareListingData(S, uiState, key) {
  const [kind, ref] = String(key || '').split(':');
  const propMarket = (uiState.propMarket === 'home' && S.country !== S.homeCountry) ? S.homeCountry : S.country;
  if (kind === 'compound') {
    const dev = (COMPOUNDS_BY_COUNTRY[propMarket] || []).find(c => c.id === ref)
      || (NEIGHBORHOODS_BY_COUNTRY[propMarket] || []).find(d => d.id === ref);
    if (!dev) return null;
    const selUnit = getPropertyUnits(propMarket).find(u => u.id === uiState.reUnitId) || getPropertyUnits(propMarket)[4];
    const selFinish = FINISHING_TIERS.find(f => f.id === uiState.reFinishId) || FINISHING_TIERS[2];
    const selPlan = PAYMENT_PLANS.find(p => p.id === uiState.rePlanId) || PAYMENT_PLANS[0];
    const price = compoundListingPrice(S, propMarket, dev, selUnit, selFinish, selPlan);
    return {
      key, kind, name: dev.name, city: dev.city || getCountry(propMarket).cities[0],
      country: getCountry(propMarket).name,
      price: price.fullPlayer, down: price.downPlayer, monthly: price.monthlyPlayer,
      areaM2: price.areaM2,
      monthlyLabel: selPlan.years > 0 ? `${formatMoney(price.monthlyPlayer, S.country)}/mo for ${selPlan.years}y` : 'No instalments, full cash'
    };
  }
  if (kind === 'land') {
    const pl = LAND_PLOTS.find(l => l.id === ref);
    if (!pl) return null;
    const price = landListingPrice(S, pl);
    return {
      key, kind, name: pl.name, city: pl.city || '', country: getCountry(pl.country).name,
      price: price.costPlayer, down: price.costPlayer, monthly: 0, areaM2: price.areaM2,
      monthlyLabel: 'No monthly cost, build when ready'
    };
  }
  return null;
}

function renderCompareTableHtml(S, uiState, keys) {
  const items = keys.map(k => compareListingData(S, uiState, k)).filter(Boolean);
  if (!items.length) return '';
  const funds = affordableFundsLocal(S);
  const rows = [
    { label: 'Price', val: it => formatMoney(it.price, S.country) },
    { label: 'Size', val: it => `${it.areaM2} m²` },
    { label: 'Location', val: it => `${it.country}` },
    { label: 'Down payment', val: it => formatMoney(it.down, S.country) },
    { label: 'Running cost', val: it => it.monthlyLabel },
    {
      label: 'Deposit funding',
      val: it => it.down <= funds
        ? 'Deposit fits cash, savings and estimated credit; monthly budget not checked'
        : `Not yet, need ${formatMoney(it.down - funds, S.country)} more`
    }
  ];
  return `
    <div class="card ui-mb-2">
      <div class="section-head">
        <h3>Comparing ${items.length === 2 ? 'two listings' : 'this listing'}</h3>
        <button class="btn btn-sm" data-action="clear-compare">Clear compare</button>
      </div>
      <div style="display:grid;grid-template-columns:130px ${items.map(() => '1fr').join(' ')};gap:4px 10px;font-size:0.85rem">
        <div></div>
        ${items.map(it => `<div><strong>${esc(it.name)}</strong></div>`).join('')}
        ${rows.map(r => `
          <div class="muted">${esc(r.label)}</div>
          ${items.map(it => `<div>${esc(r.val(it))}</div>`).join('')}
        `).join('')}
      </div>
    </div>
  `;
}

/* v2.12 item 4b — the room detail a floor-plan tap opens. A hallway,
   guest toilet or open void is not a room you furnish, but tapping it
   now opens its real record (number, name, size, floor, what it is)
   instead of a bare info message — and the Close button dismisses it. */
function renderRoomDetailCardHtml(uiState) {
  const d = uiState.roomDetail;
  if (!d) return '';
  return `
    <div class="card ui-mt-2">
      <div class="section-head">
        <h3>Room ${esc(d.no || '')}, ${esc(d.name || 'Space')}</h3>
        <button class="btn btn-sm" data-action="close-room-detail">Close</button>
      </div>
      <p style="font-size:0.9rem;line-height:1.55;margin:6px 0">${esc(roomInfoMessage(d.key || '', d.no || ''))}</p>
      <p class="muted ui-note ui-m0">${d.m2 ? `${d.m2} m²` : 'Size not listed on the plan'}${d.floor ? ` · ${esc(d.floor)}` : ''} · Part of your home's floor plan.</p>
    </div>
  `;
}

/* v676k - A PROGRAM PRINTS AS WORDS, NEVER AS ITS CODE (parent ruling, 5 Dec 2026). The card used to print the raw
   enum: "· [CITIZEN_SUBSIDY]". These are the four programs the engine sells under, in the words a buyer reads. A value
   that is not listed prints nothing, so a new code can never leak onto the card. */
function programWord(dev, marketCountry) {
  switch (String((dev && dev.program) || '')) {
    case 'offplan': return 'Off-plan';
    case 'ready': return 'Ready to move in';
    /* v676m - an eligibility program prints once, beside the disabled button that it explains, never here as well. */
    default: return '';
  }
}

/* Batch29 playtest: one builder, one name. The catalogue calls the same
   firm TMG on some places and Talaat Moustafa Group on others, so the
   page listed it as two builders. Display name only; data untouched. */
function developerWords(name) {
  return String(name || '') === 'TMG' ? 'Talaat Moustafa Group' : String(name || '');
}

function renderCompoundsSubtabHtml(S, uiState) {
  const propMarket = (uiState.propMarket === 'home' && S.country !== S.homeCountry) ? S.homeCountry : S.country;
  const mktCountryObj = getCountry(propMarket);
  const compounds = (COMPOUNDS_BY_COUNTRY[propMarket] || []).filter(c => compoundOnMarket(c, propMarket, S.year));
  const districts = (NEIGHBORHOODS_BY_COUNTRY[propMarket] || []).filter(d => !d.launchYear || d.launchYear <= S.year);
  const allDevs = [...compounds, ...districts];

  const selUnit = getPropertyUnits(propMarket).find(u => u.id === uiState.reUnitId) || getPropertyUnits(propMarket)[4];
  const selFinish = FINISHING_TIERS.find(f => f.id === uiState.reFinishId) || FINISHING_TIERS[2];
  const selPlan = PAYMENT_PLANS.slice(0, 16).filter(p => paymentPlanOnMarket(p, propMarket, S.year)).find(p => p.id === uiState.rePlanId) || PAYMENT_PLANS[0];
  const q = String(uiState.reQuery || '').trim().toLowerCase();
  const filteredDevs = allDevs.filter(d => !q || searchHit(`${d.name} ${d.city || ''} ${d.developer || ''} ${d.tag || ''}`, q));
  /* v2.12 item 1 — view cheaper: only the listings whose down payment
     fits what the player could put toward a home today (cash + savings
     + loan capacity). When nothing fits, the cheapest listing still
     shows, named as such, so the screen never goes empty. */
  const funds = affordableFundsLocal(S);
  const loanCap = loanCapacityLocal(S);
  const affordableOnly = !!uiState.reAffordableOnly;
  const compareKeys = Array.isArray(uiState.reCompare) ? uiState.reCompare : [];
  const priceOf = (dev) => compoundListingPrice(S, propMarket, dev, selUnit, selFinish, selPlan);
  /* v676k - THE COUNT EQUALS THE BUTTONS (parent ruling, 5 Dec 2026). The line printed "N of M deposits within funding
     range" from cash + savings + bank credit while the Buy button asks for cash alone, so it named one deposit more than
     the screen would let him sign for. The count, the filter and the button now read the same predicate: age 18 and the
     cash on hand. */
  const canSignWithCash = (dev) => S.player.age >= 18 && S.money.cash >= priceOf(dev).downPlayer;
  const cashDevs = filteredDevs.filter(canSignWithCash);
  let shownDevs = affordableOnly ? cashDevs : filteredDevs;
  let cheapestNote = '';
  if (affordableOnly && shownDevs.length === 0 && filteredDevs.length > 0) {
    const cheapest = filteredDevs.reduce((a, b) => (priceOf(a).downPlayer <= priceOf(b).downPlayer ? a : b));
    shownDevs = [cheapest];
    cheapestNote = `No deposit fits these funds yet. The cheapest first payment here is ${cheapest.name}, about ${aboutMoney(priceOf(cheapest).downPlayer, S.country)}. Save for it below.`;
  }
  /* v676k - CHEAPEST DEPOSIT FIRST (parent ruling, 5 Dec 2026). The list was catalogue order, so the seven he could afford
     sat scattered through a hundred he could not. The sort is on the deposit the card prints, ascending; ties keep the
     catalogue order they already had (Array#sort is stable), so two listings at the same deposit never swap between renders. */
  shownDevs = [...shownDevs].sort((a, b) => priceOf(a).downPlayer - priceOf(b).downPlayer);

  /* Batch25: a long place list folds by builder (districts with no builder
     under one head), cheapest first inside and between heads, like the
     shop shelves. Every place stays on the page; a search is not folded,
     so what was asked for is in sight. */
  const foldPlaces = !q && shownDevs.length > 25;
  const placeGroups = [];
  if (foldPlaces) {
    for (const dev of shownDevs) {
      const label = dev.developer && dev.developer !== dev.name ? developerWords(dev.developer) : 'Streets and districts';
      let g = placeGroups.find(x => x.label === label);
      if (!g) { g = { label, devs: [], lo: Infinity }; placeGroups.push(g); }
      g.devs.push(dev);
      g.lo = Math.min(g.lo, priceOf(dev).downPlayer);
    }
    placeGroups.sort((a, b) => a.lo - b.lo);
  }
  const orderedDevs = foldPlaces ? placeGroups.flatMap(g => g.devs) : shownDevs;
  const placeHeadOf = new Map(placeGroups.map(g => [g.devs[0], g]));
  const placeTailOf = new Set(placeGroups.map(g => g.devs[g.devs.length - 1]));
  /* Batch31 audit: the fold heads were the long page — 31 builder heads
     in Egypt 2026, most with one place. The ten cheapest builders stay
     in sight; the rest fold under one More builders head, count and
     cheapest price on it, every builder and place still inside. */
  const moreBuilders = placeGroups.length > 12 ? placeGroups.slice(10) : [];
  const placeHeadHtml = (dev) => { const g = placeHeadOf.get(dev); if (!g) return '';
    const moreHead = moreBuilders.length && g === moreBuilders[0]
      ? `<details class="tap-section" data-panel="places-more-builders"><summary><span>More builders (${moreBuilders.length})</span><span class="hud-pill">${moreBuilders.reduce((t, x) => t + x.devs.length, 0)} places · ${selPlan.years > 0 ? 'pay first from about' : 'from about'} ${esc(aboutMoney(moreBuilders[0].lo, S.country))} · tap to open</span></summary>` : '';
    return moreHead
    + `<details class="tap-section" data-panel="places-by-builder-${panelSlug(g.label)}"><summary><span>${esc(g.label)}</span><span class="hud-pill">${g.devs.length} place${g.devs.length === 1 ? '' : 's'} · ${selPlan.years > 0 ? 'pay first from about' : 'from about'} ${esc(aboutMoney(g.lo, S.country))}</span></summary>`; };
  const placeTailHtml = (dev) => (placeTailOf.has(dev) ? '</details>' : '')
    + (moreBuilders.length && dev === moreBuilders[moreBuilders.length - 1].devs[moreBuilders[moreBuilders.length - 1].devs.length - 1] ? '</details>' : '');
  /* Batch32 audit: a list of 13-25 places never folded (the builder fold
     starts above 25), so the UK printed 22 place heads straight. The ten
     cheapest stay in sight; the rest fold under one More places head with
     their count and cheapest price. Batch48 audit: a search was still
     not folded, so "cairo" printed 51 places flat. The same cap now
     covers a searched list: ten cheapest in sight, the rest one tap away,
     every place and price still on the page. */
  const morePlaces = !foldPlaces && orderedDevs.length >= 12 ? orderedDevs.slice(10) : [];
  const placeCapHead = (dev) => morePlaces.length && dev === morePlaces[0]
    ? `<details class="tap-section" data-panel="places-more"><summary><span>More places (${morePlaces.length})</span><span class="hud-pill">${selPlan.years > 0 ? 'pay first from about' : 'from about'} ${esc(aboutMoney(priceOf(morePlaces[0]).downPlayer, S.country))} · tap to open</span></summary>` : '';
  const placeCapTail = (dev) => morePlaces.length && dev === morePlaces[morePlaces.length - 1] ? '</details>' : '';

  return `
    ${renderEditorialBannerHtml(selUnit.shape === 'chalet' ? 'coastal_summer_chalet_ink.jpg' : pickDynamicBanner(S, 'realestate', 'compounds'), 'Homes to rent or buy')}
    ${propMarket==='usa'?`<details class="card tap-section" data-panel="woodland-cabin"><summary><span>Woodland Cabin</span><span class="hud-pill">About ${esc(aboutMoney(eraLocalHouseCost(RURAL_CABIN.price2026,'usa',S.year),S.country))} · tap to open</span></summary><img decoding="async" src="assets/homes/usa-woodland-cabin.jpg" alt="Woodland Cabin exterior" style="width:100%;max-height:260px;object-fit:contain"><h3>Woodland Cabin <span title="Pennsylvania example; prices and costs are estimates." aria-label="Information">ⓘ</span></h3><p>109 m² · 2 bedrooms · A cabin in the country</p><strong>About ${esc(aboutMoney(eraLocalHouseCost(RURAL_CABIN.price2026,'usa',S.year),S.country))}</strong><p>Tax about ${esc(aboutMoney(eraLocalCost(576,'usa',S.year),'usa'))} a year · Insurance about ${esc(aboutMoney(eraLocalCost(420,'usa',S.year),'usa'))} a year<br>Keeping it up: about 3% of its worth a year · For you to use, not to rent out</p><button class="btn" data-action="buy-rural-cabin" ${S.country==='usa'&&S.money.cash>=eraLocalHouseCost(RURAL_CABIN.price2026,'usa',S.year)?'':'disabled'}>Buy cabin</button>${S.country!=='usa'?'<p class="muted">You must live in the USA to buy this cabin.</p>':S.money.cash<eraLocalHouseCost(RURAL_CABIN.price2026,'usa',S.year)?`<p class="muted">Need about ${esc(aboutMoney(eraLocalHouseCost(RURAL_CABIN.price2026,'usa',S.year)-S.money.cash,S.country))} more in cash.</p>`:''}</details>`:''}
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('realestate', 18)} Where to live (${esc(mktCountryObj.name)})</h2>
        ${S.country !== S.homeCountry ? `
          <div class="ui-cluster ui-cluster-tight">
            <button class="btn btn-sm ${propMarket === S.country ? 'btn-navy' : ''}" data-action="set-prop-market" data-mkt="local">${esc(getCountry(S.country).name)}</button>
            <button class="btn btn-sm ${propMarket === S.homeCountry ? 'btn-navy' : ''}" data-action="set-prop-market" data-mkt="home">Home country (${esc(getCountry(S.homeCountry).name)})</button>
          </div>
        ` : `<span class="hud-pill">${allDevs.length} places</span>`}
      </div>

      ${LOCAL_PROPERTY_STYLES.some(p=>p.country===propMarket)?`<details class="tap-section" data-panel="home-styles" style="margin:12px 0"><summary><span>Home styles here</span><span class="muted">tap to open</span></summary><p class="muted" style="font-size:.83rem">Pick a style. Prices below are for that home.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">${LOCAL_PROPERTY_STYLES.filter(p=>p.country===propMarket).map(p=>`<button type="button" class="btn local-style-btn" data-action="choose-property-style" data-unit="${p.id}" style="display:flex;flex-direction:column;align-items:stretch;text-align:left;white-space:normal;padding:8px;background:#faf5e9;border:${selUnit.id===p.id?'2px solid #9a523c':'1px solid #d4c7ae'}"><img decoding="async" src="assets/homes/${p.art}" alt="${esc(p.name)}" style="width:100%;height:145px;object-fit:contain"><strong style="font-size:.85rem">${esc(p.name)}</strong><span class="muted" style="font-size:.76rem">${p.area} m² indoor${outdoorAreaSummary(p)?` · ${outdoorAreaSummary(p)}`:''} · ${p.rooms===1?'Studio':`${p.rooms-1} bedroom${p.rooms>2?'s':''}`}</span></button>`).join('')}</div></details>`:''}
      <div class="catalog-filter-bar tap-bar">
        <select class="filter-select" data-filter="reUnitId" aria-label="Home type">
          ${getPropertyUnits(propMarket).filter(homeUnitOnMarket).map(u => `<option value="${u.id}" ${u.id === selUnit.id ? 'selected' : ''}>${esc(String(u.name).replace(/\s*\(\d+\s*m²\)\s*$/,''))} (${u.area} m²)</option>`).join('')}
        </select>
        <select class="filter-select" data-filter="reFinishId" aria-label="Finish">
          ${FINISHING_TIERS.filter(f => !f.availableFrom || S.year >= f.availableFrom).map(f => `<option value="${f.id}" ${f.id === selFinish.id ? 'selected' : ''}>${esc(finishTierLabel(f, propMarket))}</option>`).join('')}
        </select>
        <select class="filter-select" data-filter="rePlanId" aria-label="How you pay">
          ${PAYMENT_PLANS.slice(0, 16).filter(p => paymentPlanOnMarket(p, propMarket, S.year)).map(p => `<option value="${p.id}" ${p.id === selPlan.id ? 'selected' : ''}>${esc(p.label)}${p.aprModel ? ` (about ${(eraMortgageApr(propMarket, S.year, p) * 100).toFixed(1)}% a year in ${S.year})` : ''}</option>`).join('')}
        </select>
        <input type="search" class="filter-input" data-filter="reQuery" placeholder="Search place or builder" value="${esc(uiState.reQuery || '')}">
      </div>

      <div style="padding:10px;background:var(--bg-accent-warm);border-radius:8px;margin-bottom:10px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          ${renderHomeTypeArt(selUnit.shape, propMarket, 110, selUnit.styleId || selUnit.id)}
          <div class="muted ui-note-xs">
            Selected unit: <strong>${esc(selUnit.name)} (${selUnit.area} m² indoor)</strong><br>${esc(outdoorAreaSummary(selUnit))}${propertyAreas(selUnit).plotM2?` · Land ${propertyAreas(selUnit).plotM2} m²`:``}<br>Finish: <strong>${esc(finishTierLabel(selFinish, propMarket))}</strong> · How you pay: <strong>${esc(selPlan.label)}</strong>
            ${/* Batch44 audit: a stay permit is not a prize for a citizen
                  of that market — a Saudi citizen was pitched Saudi
                  Premium Residency, a UAE citizen the Golden Visa. */''}
            ${propMarket === 'sau' && S.year >= 2019 && !S.legal.citizenships.includes('sau') ? ' · <em>A home bought for 4M SAR or more can give you Saudi Premium Residency (a long stay permit).</em>' : ''}
            ${propMarket === 'uae' && S.year >= 2019 && !S.legal.citizenships.includes('uae') ? ' · <em>A home bought for 2M AED or more can give you the 10-year UAE Golden Visa.</em>' : ''}
          </div>
        </div>
        ${/* v498: the user rejected the 3D block and wants the game's illustration. The selected unit shows the same
             drawn house art the row above uses, bigger, and the 3D canvas is gone from this card. */ ''}
        <div style="display:flex;justify-content:center;padding:4px 0 2px">${renderHomeTypeArt(selUnit.shape, propMarket, 220, (selUnit.styleId || selUnit.id) + '_big')}</div>
      </div>
      ${renderRoomDetailCardHtml(uiState)}

      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px">
        <button class="btn btn-sm ${affordableOnly ? 'btn-navy' : ''}" data-action="toggle-affordable-only">${affordableOnly ? '✓ What cash buys today' : 'Filter to what cash buys today'}</button>
        ${/* v676db - A COUNT OF NOTHING IS NOT A COUNT. With the filter on and nothing in reach, the line read "0 of 24 deposits
              within reach" above a card that is not one of the 24 - a count describing something that is not on the screen, and the
              fallback card below already says what it is. The line carries the cash alone in that case (parent ruling, 6 Dec 2026). */''}
        <span class="muted ui-note-sm">${esc(cashHoldWords(S.money.cash, S.country, true))}${loanCap > 0 ? `${S.money.cash < 0 ? ', with' : ' +'} up to ${esc(formatMoney(loanCap, S.country))} in bank credit` : ''}${/* Batch45 audit: a search matching no place read 0 of 0 deposits
              within reach, the zero count batch44 took off the land page,
              and no line said the search had matched nothing. */''}${(affordableOnly && cashDevs.length === 0) || filteredDevs.length === 0 ? '.' : `, ${cashDevs.length} of ${filteredDevs.length} deposit${filteredDevs.length===1?'':'s'} within reach with cash today. Pay is not checked.`}</span>
      </div>
      ${renderCompareTableHtml(S, uiState, compareKeys)}
      ${cheapestNote ? `<p class="muted ui-note">${esc(cheapestNote)}</p>` : ''}
      ${q && shownDevs.length === 0 ? '<p class="muted ui-note">Nothing matches. Clear the search to see every place.</p>' : ''}

      ${/* v676k - THE LIST PRINTS EVERY DEPOSIT THE HEADER COUNTS (play tester, 5 Dec 2026). The line above read "N of 103
            deposits within funding range" and the list stopped at 28, so the count named deposits that were not on the page
            and 75 of them could not be reached at all. Every listing is printed now, so the count and the cards are one list. */''}
      ${orderedDevs.map(dev => {
        const { fullPlayer, downPlayer, monthlyPlayer } = priceOf(dev);
        const programBlock = compoundProgramBlock(S, dev, propMarket); /* v676m - the same predicate the engine refuses with */
        const canSign = S.player.age >= 18 && S.money.cash >= downPlayer && !programBlock;
        const compareKey = `compound:${dev.id}`;
        const inCompare = compareKeys.includes(compareKey);
        const saving = (S.goals || []).some(g => g.kind === 'save_property' && g.saveKind === 'compound' && g.saveRef === dev.id && !g.done);

        /* Batch19: a place is a one-line tap card first — name and first
           payment — tap opens the price, the garden cost and the buttons.
           Every listing stays on the page; only what is open shrinks. */
        return placeHeadHtml(dev) + placeCapHead(dev) + `
          <details class="item-row" data-panel="home-${esc(dev.id)}" style="display:block">
            <summary class="tap-head"><span class="tap-name">${esc(dev.name)}${dev.developer && dev.developer !== dev.name ? ` · ${esc(developerWords(dev.developer))}` : ''}</span><span class="tap-fact">${selPlan.years > 0 ? `Pay first about <strong class="figs">${esc(aboutMoney(downPlayer, S.country))}</strong>` : `About <strong class="figs">${esc(aboutMoney(fullPlayer, S.country))}</strong> in cash`}</span></summary>
            <div style="display:flex;align-items:center;gap:10px">
              ${renderHomeTypeArt(selUnit.shape, propMarket, 88, selUnit.styleId || selUnit.id)}
              <div class="item-row-main">
                <strong>${esc(dev.name)} ${dev.developer && dev.developer !== dev.name ? `· ${esc(developerWords(dev.developer))}` : ''} (${esc(mktCountryObj.name)})</strong>
                <span>Price about <strong class="figs">${esc(aboutMoney(fullPlayer, S.country))}</strong> · ${selPlan.years > 0 ? `Pay first about <strong>${esc(aboutMoney(downPlayer, S.country))}</strong>, then about ${esc(aboutMoney(monthlyPlayer, S.country))} a month for ${selPlan.years} year${selPlan.years === 1 ? '' : 's'}` : 'Pay all in cash'} ${programWord(dev, propMarket) ? `· ${esc(programWord(dev, propMarket))}` : ''}</span>
                ${(() => { const up = Math.round(convertCurrency(outdoorAnnualBudget(selUnit,eraLocalHouseCost(dev.ppm2026,propMarket,S.year)),propMarket,S.country,S.year)); return `<span>${esc(outdoorAreaSummary(selUnit))}${up > 0 ? ` · Garden cost about ${esc(aboutMoney(up,S.country))} a year` : ''}</span>`; })()}
                ${saving ? `<span class="text-good">You are saving for this. See Life Goals on the Timeline tab.</span>` : ''}
                ${propertyPaymentBudgetHtml(S,monthlyPlayer)}
              </div>
            </div>
            <div class="ui-cluster ui-cluster-tight">
              <button class="btn btn-sm ${canSign ? 'btn-primary' : ''}" data-action="buy-compound-unit" data-unit="${selUnit.id}" data-dev="${dev.id}" data-country="${propMarket}" ${canSign ? '' : 'disabled'}>
                ${selPlan.years > 0 ? 'Sign and pay monthly' : 'Buy with cash'}
              </button>
              ${canSign ? '' : lockReason(S.player.age < 18 ? `You must be 18 to buy (you are ${S.player.age})` : programBlock || `Need about ${aboutMoney(downPlayer - S.money.cash, S.country)} more cash for the ${selPlan.years > 0 ? 'first payment' : 'price'} (about ${aboutMoney(downPlayer, S.country)})`, '')}
              <button class="btn btn-sm" data-action="save-for-listing" data-kind="compound" data-ref="${dev.id}" data-name="${esc(dev.name)}" data-full="${fullPlayer}" data-down="${downPlayer}">Save for the full price</button>
              ${downPlayer > 0 && downPlayer < fullPlayer ? `<button class="btn btn-sm" data-action="save-for-listing" data-kind="compound" data-ref="${dev.id}" data-mode="deposit" data-name="${esc(dev.name)}" data-full="${fullPlayer}" data-down="${downPlayer}">Save for the deposit only</button>` : ''}
              <button class="btn btn-sm ${inCompare ? 'btn-navy' : ''}" data-action="compare-listing" data-kind="compound" data-ref="${dev.id}">${inCompare ? '✓ Comparing' : 'Compare'}</button>
            </div>
          </details>
        ` + placeTailHtml(dev) + placeCapTail(dev);
      }).join('')}
    </div>
  `;
}

/* v531 — the spec screen for a custom build, one screen before ground is broken (or on a build already under way). Every
   figure is landBuildQuote, the same call the ledger and the settlement use. */
/* Painted art by picked building type AND build year, from assets/homes.
   Year bands are the publisher's, set from reading the Egyptian pictures;
   they are not adjusted here. Each entry is [picture, firstYear, lastYear]
   in preference order. A year inside a band picks that picture; a year in
   a gap between bands (1961-64 flats) picks the nearest band, so the card
   is never without a picture and never shows a form decades out of its
   time. The standalone villa's band runs back to 1960 so a 1960s villa
   is a rendered house, not the Nubian mud-brick courtyard. egy-duplex.jpg gets no band: it is a cutaway
   of two floors with the furniture showing, not a street elevation, and
   nothing on this card can pick it. egy-townhouse.jpg was given no band,
   so the townhouse keeps it at every year. */
const PLOT_SPEC_ART_BANDS = {
  detached_villa: [['egy-mashrabiya-house.jpg', -Infinity, 1949], ['egy-nubian-courtyard.jpg', -Infinity, 1959],
    ['egy-pool-villa.jpg', 1990, Infinity], ['egy-modern-villa.jpg', 1990, Infinity], ['egy-standalone.jpg', 1960, Infinity]],
  twin_house: [['egy-nubian-courtyard.jpg', -Infinity, 1959], ['egy-twin-house.jpg', 1990, Infinity]],
  townhouse_row: [['egy-townhouse.jpg', -Infinity, Infinity]],
  apartment_building: [['egy-heritage-flat.jpg', 1900, 1960], ['egy-balcony-flat.jpg', 1965, 1995],
    ['egypt-apartment.jpg', 1980, 2005], ['egy-family-apartment.jpg', 2000, Infinity],
    ['egy-garden-apartment.jpg', 2000, Infinity], ['egy-penthouse.jpg', 2000, Infinity], ['egy-studio.jpg', 2000, Infinity]],
  residential_tower: [['egy-balcony-flat.jpg', 1965, 1995], ['egypt-apartment.jpg', 1980, 2005],
    ['egy-family-apartment.jpg', 2000, Infinity]],
  office_building: [['egy-heritage-flat.jpg', 1900, 1960], ['egy-balcony-flat.jpg', 1965, 1995],
    ['egypt-apartment.jpg', 1980, 2005], ['egy-family-apartment.jpg', 2000, Infinity]],
  mixed_use_building: [['egy-heritage-flat.jpg', 1900, 1960], ['egy-balcony-flat.jpg', 1965, 1995],
    ['egypt-apartment.jpg', 1980, 2005], ['egy-family-apartment.jpg', 2000, Infinity]],
  chalet: [['egy-coastal-chalet.jpg', 1955, Infinity], ['egy-chalet-1br.jpg', 1955, Infinity],
    ['egy-chalet-beach.jpg', 1995, Infinity], ['egy-chalet-garden.jpg', 1995, Infinity]],
};
function plotSpecArt(spec, year) {
  /* The style overrides the year: a player who picks neo-Islamic gets the
     mashrabiya look whatever the game year is, because that is the thing
     they chose. The mashrabiya band itself still ends before 1950; the
     year decides the picture only when the style does not. */
  if (spec.styleId === 'neo_islamic') return 'egy-mashrabiya-house.jpg';
  let bands = PLOT_SPEC_ART_BANDS[spec.typeId] || PLOT_SPEC_ART_BANDS.apartment_building;
  /* Within one band, the record chooses: a pool villa only with a pool,
     the modern villa for a Mediterranean style, the small chalet for one
     bedroom, the beach chalet from 1995. */
  const drop = f => { bands = bands.filter(b => b[0] !== f); };
  if (!(spec.poolSize && spec.poolSize !== 'none')) drop('egy-pool-villa.jpg');
  if (spec.styleId !== 'mediterranean') drop('egy-modern-villa.jpg');
  if (spec.bedrooms !== 1) drop('egy-chalet-1br.jpg');
  if (spec.typeId === 'chalet' && year >= 1995) drop('egy-coastal-chalet.jpg'), drop('egy-chalet-1br.jpg');
  if (spec.typeId === 'apartment_building' && year >= 2000) drop('egypt-apartment.jpg');
  const dist = b => year < b[1] ? b[1] - year : year > b[2] ? year - b[2] : 0;
  return bands.slice().sort((a, b) => dist(a) - dist(b))[0][0];
}
function plotSpecArtHtml(S, uiState, spec, t) {
  const art = plotSpecArt(spec, spec.catalogueYear ?? S.year);
  /* Whole building, never cropped: no fixed height, so the box takes the
     picture's own shape (square for most, portrait for the heritage flat)
     instead of forcing it into a square. */
  return `<img decoding="async" class="home-art-egy" src="assets/homes/${art}" alt="${esc(t.label)}" style="display:block;width:100%;height:auto;object-fit:contain;border-radius:8px;margin-bottom:8px">`;
}
function landSpecScreenHtml(S, uiState, lnd) {
  const ls = uiState.landSpec; if (!ls || ls.lid !== lnd.id) return '';
  const zoning = lnd.zoning || (LAND_PLOTS.find(x => x.id === lnd.catalogId) || {}).zoning || null;
  const inProgress = !!lnd.buildProject;
  const spec = normaliseSpec({ ...ls.spec, fresh: !inProgress }, { year: S.year, plotM2: lnd.areaM2, dimensions: lnd.dimensions }), q = landBuildQuote(S, lnd.id, spec); if (!q) return '';
  const t = specType(spec.typeId), locked = inProgress ? lockedFields(lnd.buildProject.progressPct) : [];
  const chip = (field, value, label, on, dis) => `<button type="button" class="btn btn-sm ui-nowrap ${on ? 'btn-primary' : ''}" ${dis ? 'disabled' : ''} data-action="land-spec-set" data-field="${field}" data-value="${value}">${esc(label)}</button>`;
  const HELP = {
    'Building type': 'What kind of building you want. This decides what you can choose below.',
    'Floors': 'How many floors up the building goes. More floors cost more and take longer.',
    'How much of the plot it covers': 'How much of your land the building sits on. The rest stays open as garden.',
    'Flats per floor': 'How many flats on each floor. Each flat is yours to rent out, sell, or live in.',
    'Units': 'How many homes in the building. Each one is yours to rent out, sell, or live in.',
    'Bedrooms': 'Bedrooms in each home. The choices fit the size of each home, and more rooms rent for more.',
    'Bathrooms': 'Bathrooms in each home. The choices fit the size of each home.',
    'Toilets per floor': 'Toilets on each office floor.',
    'Lifts': 'A tall building with no lift rents for less, because people must walk up.',
    'Lift model': 'Which lift you buy. A better lift breaks down less.',
    'How many people fit in the lift': 'At one time.',
    'Lift inside finish': 'How the inside of the lift looks.',
    'Lobby': 'Entrance hall inside the front door. Only in a building of flats, a tower or offices.',
    'Lobby size': 'How big the entrance hall is.',
    'Lobby finish': 'What the entrance hall floor is made of.',
    'Man at the door': 'A man at the door (bawab). He watches the building and takes deliveries.',
    'Letterboxes': 'Post boxes. One post box for each flat.',
    'Post boxes': 'One post box for each flat.',
    'Style': 'How the building looks from the street.',
    'Wall or fence around the plot': 'What goes around your land. A strong wall is safer and more private.',
    'Height of the wall or fence': 'How tall the wall is.',
    'Gate': 'The gate cars come through.',
    'Gate with a motor': 'The gate opens by itself. No need to get out of the car.',
    'Small door for people': 'A small door next to the gate, for people on foot.',
    'Shops': 'Empty shop rooms on the ground floor. You rent the empty room out or sell it. The tenant chooses the business.',
    'Shop width on the street': 'How wide each shop is where it meets the street. Wider shops rent for more.',
    'Shop depth': 'How deep each shop goes back from the street.',
    'What holds it up': 'Brick is fine for low buildings, a concrete frame for tall ones.',
    'Ceiling height': 'How high the rooms are. Higher rooms feel bigger and cost more.',
    'Shape of the stairs': 'Straight, or with a turn.',
    'Stair finish': 'What the stair steps are made of.',
    'Kitchen': 'Empty kitchen, or a kitchen already fitted for you.',
    'Cooker top': 'Gas or electric rings for cooking.',
    'Pipes and wiring': 'Water pipes and electric wires inside the walls. Better ones leak less.',
    'Roof cover against rain': 'The layer on the roof that stops rain coming in.',
    'Lift motor': 'Where the lift motor sits.',
    'Open sitting area': 'An open space to sit outside.',
    'Balconies': 'For each flat.',
    'Cupboards for clothes': 'Cupboards for clothes, built into the wall.',
    'Roof room': 'A small room on the roof. With permission is legal. Without it, you can be fined.',
    'Window shape': 'The shape of the windows.',
    'Entrance': 'How the front door looks.',
    'Outside finish': 'What the outside walls look like.',
    'Iron bars': 'Iron bars on windows and balconies. Stronger bars are safer.',
    'Top edge line': 'The line at the very top of the building. It is only for looks.',
    'Lines on the walls': 'Lines across the outside walls. They are only for looks.',
    'Building corner': 'The shape of the building corners. It is only for looks.',
    'Parking': 'Where cars park. Underground costs a lot but saves garden space.',
    'Garden': 'How much work you do on the garden.',
    'Pool': 'A swimming pool. It costs money every month to keep clean.',
    'Air conditioning': 'Cooling for the rooms. Split type has a unit outside.',
    'Door phone': 'Talk to the person at the front door without going down.',
    'Gas': 'Gas bottles, or a gas pipe from the street where the street has one.',
    'Window glass': 'Plain glass, dark glass, or two layers to keep heat and noise out.',
    'Phone and internet': 'Phone line, or internet cable.',
    'Other services': 'Extra things in the walls and roof. Tap to add or take away.',
    'Shared things': 'Things everyone in the building can use. They cost money each month.',
    'Finish': 'How finished the inside is when the builders leave.',
    'Contractor': 'Who builds it. A cheaper contractor costs less and is more likely to stop, run late, or build badly.',
    'Doors': 'The doors inside. Steel security doors are safer; fire-rated doors are for stairs and offices.',
    'Windows': 'What the windows are made of.',
    'Outside walls': 'What the outside of the building is covered with.',
  };
  HELP.Lifts = ({detached_villa:"Lifts. A lift in a villa is optional, for the household's own use.",twin_house:'Lifts. A twin house takes no lift; each half has its own stair.',townhouse_row:'Lifts. A row of attached homes takes no lift; each home has its own stair.',chalet:'Lifts. A chalet takes no lift.',apartment_building:'Lifts. A building of flats needs a lift from four floors; with no lift the flats rent for less, because people must walk up.',office_building:'Lifts. An office building needs a lift from four floors; with no lift the offices rent for less, because people must walk up.',residential_tower:'Lifts. A tower needs two lifts for people and one service lift; with too few lifts the flats rent for less, because people wait or walk up.',mixed_use_building:'Lifts. A shops and flats building needs a lift from four floors; with no lift the flats rent for less, because people must walk up.'})[t.id] || HELP.Lifts;
  const row = (title, chips) => chips ? `<div data-panel="spec-${title.toLowerCase().replace(/[^a-z0-9]+/g,'-')}" style="margin:6px 0"><div class="muted" style="font-size:.8rem">${esc(title)}</div>${HELP[title] && !q.refusal ? `<div class="muted" style="font-size:.75rem">${esc(HELP[title])}</div>` : ''}<div class="ui-cluster ui-cluster-tight">${chips}</div></div>` : '';
  const f = x => esc(formatMoney(x, S.country));
  const offered = inProgress ? SPEC_TYPES : typesForZoning(zoning);
  const refused = inProgress ? [] : SPEC_TYPES.filter(x => !offered.includes(x));
  /* Refused spec still shows a total: the nearest spec this plot allows,
     floors/coverage clamped into the type range then stepped down. */
  let nearest=null;
  if(q.refusal&&!inProgress){
    const cf=Math.min(t.floors[t.floors.length-1],Math.max(t.floors[0],spec.floorsAsked??spec.floors));
    const cc=Math.min(t.coverages[t.coverages.length-1],Math.max(t.coverages[0],spec.coverageAsked??spec.coverage));
    const combos=[];
    for(const fl of t.floors.filter(n=>n<=cf))for(const cv of t.coverages.filter(c=>c<=cc))combos.push({fl,cv,d:(cf-fl)+(cc-cv)/5});
    combos.sort((a,b)=>a.d-b.d||b.fl-a.fl||b.cv-a.cv);
    for(const {fl,cv} of combos){const nq=landBuildQuote(S,lnd.id,{...spec,floors:fl,coverage:cv,floorsAsked:fl,coverageAsked:cv,fresh:true});if(nq&&!nq.refusal&&nq.total!=null){nearest={q:nq,floors:fl,coverage:cv};break;}}
  }
  const range0=n=>Array.from({length:n+1},(_,i)=>i); const boolRow = (title, field, on) => row(title, chip(field, '1', 'Yes', on) + chip(field, '0', 'No', !on));
  return `<div class="card" style="margin:8px 0;border:1px solid var(--line-soft)" data-panel="land-spec">
    ${plotSpecArtHtml(S, uiState, spec, t)}
    <strong>${inProgress ? 'Change what you are building' : 'Choose what you are building'}</strong>
    ${q.refusal&&q.askedFootprintM2!=null&&q.geometry?.buildableM2!=null?`<p class="muted" style="margin:6px 0">You asked for a building covering ${q.askedFootprintM2} m² · the gaps you must leave around it leave room for ${q.geometry.buildableM2} m²</p>`:''}
    ${q.refusal?`<p style="margin:6px 0"><strong>${esc(q.refusal)}</strong></p>${nearest?`<p style="margin:6px 0"><strong>Total ${f(nearest.q.total)}</strong> for the nearest ${esc(t.label.toLowerCase())} this plot allows, at ${nearest.floors} floor${nearest.floors===1?'':'s'} covering ${nearest.coverage}% of the plot.</p>`:`<p style="margin:6px 0">No ${esc(t.label.toLowerCase())} can be built on this plot, so there is no total to show.</p>`}`:`<p style="margin:6px 0"><strong>Total about ${esc(aboutMoney(q.total,S.country))}</strong> for ${esc(q.totalLine)}.</p>`}
    ${locked.length ? `<p class="muted" style="margin:3px 0">You cannot change the floors or how much land it sits on now: the building is already going up.</p>` : ''}
    ${row('Building type', offered.map(x => chip('typeId', x.id, x.label, spec.typeId === x.id)).join(''))}
    ${refused.length ? `<div style="margin:10px 0;padding:8px 10px;border:1px solid var(--line-soft)"><div class="muted" style="font-size:.8rem">Not on this plot</div>${refused.map(x => `<p class="muted" style="margin:2px 0">${esc(zoningRefusal(x.id, zoning))}</p>`).join('')}</div>` : ''}
    ${row('Floors', t.floors.map(n => chip('floors', n, n, spec.floors === n, locked.includes('floors'))).join(''))}
    ${row('How much of the plot it covers', t.coverages.map(c => chip('coverage', c, c + '%', spec.coverage === c, locked.includes('coverage'))).join(''))}
    <p class="muted" style="margin:2px 0">${spec.coverage}% means the building sits on ${Math.round((lnd.areaM2||0)*spec.coverage/100)} m² of your ${lnd.areaM2} m² plot. The rest, ${Math.max(0,(lnd.areaM2||0)-Math.round((lnd.areaM2||0)*spec.coverage/100))} m², is gaps and garden.${['apartment_building','residential_tower','office_building','mixed_use_building'].includes(t.id)?' A tower, building or office can cover 80-90% of the plot: 1 m gap at the front and back, no gap at the sides.':''}</p>
    <p class="muted" style="margin:2px 0">This plot allows ${Math.round((lnd.areaM2||0)*farCap(t.id))} m² of building, you are using ${Math.round((lnd.areaM2||0)*spec.coverage/100)*spec.floors} m².</p>
    ${t.flatsPerFloor ? row('Flats per floor', t.flatsPerFloor.map(n => chip('flatsPerFloor', n, n, spec.flatsPerFloor === n)).join('')) : t.units.length > 1 ? row('Units', t.units.map(n => chip('units', n, n, spec.units === n)).join('')) : ''}
    <p class="muted" style="margin:2px 0">${esc(({detached_villa:'This is one home',twin_house:'This is two halves sharing a wall, with half the garden each',townhouse_row:`This is ${spec.units} attached home${spec.units===1?'':'s'}, each with its own door and strip of garden`,apartment_building:`This is ${spec.flatsPerFloor} flat${spec.flatsPerFloor===1?'':'s'} on each floor around one stair`,residential_tower:`This is ${spec.flatsPerFloor} flat${spec.flatsPerFloor===1?'':'s'} on each floor`,office_building:'This is one office on each floor, open floor with toilets on every floor',mixed_use_building:'This is shops on the ground floor with flats above',chalet:'This is one holiday home'})[t.id]||('This is '+t.unitLabel))}.</p>
    ${t.bedrooms.length ? `<p class="muted" style="margin:2px 0">${(()=>{const bo=bedroomOptions(spec,lnd.areaM2,lnd.dimensions),ba=bathroomOptions(spec,lnd.areaM2,lnd.dimensions);const unit=Math.round(specUnitAreaM2(spec,lnd.areaM2,lnd.dimensions)||0);const asked=(spec.bedroomsAsked!=null&&spec.bedroomsAsked>spec.bedrooms)||(spec.bathroomsAsked!=null&&spec.bathroomsAsked>spec.bathrooms);const cut=[];if(bo[bo.length-1]<t.bedrooms[t.bedrooms.length-1])cut.push(`only up to ${bo[bo.length-1]} bedroom${bo[bo.length-1]===1?'':'s'} fit`);if(ba[ba.length-1]<t.bathrooms[t.bathrooms.length-1])cut.push(`only up to ${ba[ba.length-1]} bathroom${ba[ba.length-1]===1?'':'s'} fit`);return `${asked?`You asked for ${spec.bedroomsAsked} bedroom${spec.bedroomsAsked===1?'':'s'} and ${spec.bathroomsAsked} bathroom${spec.bathroomsAsked===1?'':'s'}, but a`:'A'} ${esc(t.label.toLowerCase())} can have ${t.bedrooms[0]}-${t.bedrooms[t.bedrooms.length-1]} bedrooms and ${t.bathrooms[0]}-${t.bathrooms[t.bathrooms.length-1]} bathrooms in each home${cut.length?`, and on this plot each home is about ${unit} m², so ${cut.join(' and ')} because each room needs its own space in the home; a bigger plot, fewer homes a floor, or covering more of the plot gives each home more room if you want more`:''}.`;})()}</p>` : ''}
    ${t.bedrooms.length ? row('Bedrooms', bedroomOptions(spec, lnd.areaM2, lnd.dimensions).map(n => chip('bedrooms', n, n === 0 ? 'Studio' : n, spec.bedrooms === n)).join('')) + row('Bathrooms', bathroomOptions(spec, lnd.areaM2, lnd.dimensions).map(n => chip('bathrooms', n, n, spec.bathrooms === n)).join('')) : row('Toilets per floor', [1,2,3,4].map(n => chip('toiletsPerFloor', n, n, spec.toiletsPerFloor === n)).join(''))}
    ${maxElevatorsFor(t.id, spec.floors) ? `<p class="muted" style="margin:2px 0">${t.id==='detached_villa' ? 'A lift in a villa is optional.' : liftsRequiredFor(t.id, spec.floors, spec.flatsPerFloor) ? `A building like this needs ${liftsRequiredFor(t.id, spec.floors, spec.flatsPerFloor)} lift${liftsRequiredFor(t.id, spec.floors, spec.flatsPerFloor)===1?'':'s'}${t.id==='residential_tower'?' (two for people and one service lift)':''}. One lift serves about four to six flats a floor. Fewer lifts rent for less, because people wait or walk up.` : 'No lift is needed up to three floors.'} Lift prices are approximate, generic economy, standard and premium models, priced as a share of the building cost by the number of floors served.</p>` : ''}
    ${maxElevatorsFor(t.id, spec.floors) ? row('Lifts', range0(maxElevatorsFor(t.id, spec.floors)).map(n => chip('liftCount', n, n, (spec.liftCountAsked ?? spec.liftCount) === n)).join('')) : ''}
    ${spec.liftCount && maxElevatorsFor(t.id, spec.floors) ? row('Lift model', optionsForYear(ELEVATOR_MODELS, spec.catalogueYear).map(m => chip('elevatorModel', m.id, m.label, spec.elevatorModel === m.id)).join('')) + row('How many people fit in the lift', (t.id === 'detached_villa' ? [4] : ELEVATOR_CAPACITIES).map(n => chip('liftCapacity', n, ELEVATOR_CAPACITY_TIERS[n]?.label || n, spec.liftCapacity === n)).join('')) + row('Lift inside finish', optionsForYear(ELEVATOR_FINISHES, spec.catalogueYear).map(x => chip('elevatorFinish', x.id, x.label, spec.elevatorFinish === x.id)).join('')) + (q.elevator && !q.refusal ? `<p class="muted" style="margin:2px 0">Lifts ${f(q.elevatorTotal)} in the total, shaft for ${spec.floors} floors, running cost ${f(q.elevatorMonthly)} a month for the building, shared in the monthly building cost. Rent and value about ${q.elevatorRentFactor >= 1 ? '+' : ''}${Math.round((q.elevatorRentFactor - 1) * 100)}%. It breaks down about ${Math.round(q.elevator.breakdownYearly*100)}% a year when new (estimate).</p>` : '') : (!spec.liftCount && spec.floors >= 5 && !q.refusal ? `<p class="muted" style="margin:2px 0">No lift in a ${spec.floors}-floor building: rent and value about ${Math.round((q.elevatorRentFactor - 1) * 100)}% because people must walk up (estimate).</p>` : '')}
    ${PENTHOUSE_TYPES.includes(t.id) ? boolRow('Penthouse on the top floor (whole floor, with terrace)', 'penthouse', spec.penthouse) : ''}
    ${specRowVisible('lobby', t.id, spec.floors) ? boolRow('Lobby', 'lobby', spec.lobby) + (spec.lobby ? row('Lobby size', lobbySizesForType(t.id).map(x=>chip('lobbySize',x.id,x.label,spec.lobbySize===x.id)).join('')) + row('Lobby finish', optionsForYear(LOBBY_FINISHES,spec.catalogueYear).map(x=>chip('lobbyFinish',x.id,x.label,spec.lobbyFinish===x.id)).join('')) : '') + (specRowVisible('doorman', t.id, spec.floors) ? boolRow('Man at the door', 'doorman', spec.doorman) : '') + (specRowVisible('letterboxes', t.id, spec.floors) ? boolRow('Letterboxes', 'letterboxes', spec.letterboxes) : '') : ''}    ${row('Style', optionsForYear(DESIGN_STYLES.filter(x=>stylesForType(t.id).includes(x.id)),spec.catalogueYear).map(x=>chip('styleId',x.id,x.label,spec.styleId===x.id)).join(''))}
    ${specRowVisible('boundary',t.id,spec.floors)?row('Wall or fence around the plot', optionsForYear(BOUNDARIES,spec.catalogueYear).map(x=>chip('boundary',x.id,x.label,spec.boundary===x.id)).join('')):''}
    ${specRowVisible('boundary',t.id,spec.floors)&&spec.boundary!=='none'?row('Height of the wall or fence',BOUNDARY_HEIGHTS.map(h=>chip('boundaryHeight',h.id,h.label,spec.boundaryHeight===h.id)).join(''))+row('Gate',optionsForYear(GATE_TYPES,spec.catalogueYear).map(x=>chip('gateType',x.id,x.label,spec.gateType===x.id)).join(''))+(optionsForYear([GATE_MOTOR],spec.catalogueYear).length?boolRow('Gate with a motor','gateMotor',spec.gateMotor):'')+boolRow('Small door for people','gatePedestrian',spec.gatePedestrian):''}
    ${SHOP_TYPES.includes(t.id)?row('Shops',range0(4).map(n=>chip('shops',n,n,spec.shops===n)).join('')):''}
    ${spec.shops&&!q.refusal?row('Shop width on the street',[3,5,8].map(n=>chip('shopFrontage',n,n+' m',spec.shopFrontage===n)).join(''))+row('Shop depth',[8,9,10].map(n=>chip('shopDepth',n,n+' m',spec.shopDepth===n)).join(''))+`<p class="muted" style="margin:2px 0">Each shop is an empty room. Rent it out and the tenant chooses the business, or sell the shop. All shops together rent for about ${esc(aboutMoney(q.shopRentMonthly,S.country))} a month (estimate).</p>`:''}
    ${row('What holds it up',optionsForYear(STRUCTURES.filter(x=>x.id!=='brick'||spec.floors<=3),spec.catalogueYear).map(x=>chip('structure',x.id,x.label,spec.structure===x.id)).join(''))}
    ${row('Ceiling height',CEILINGS.map(x=>chip('ceiling',x.id,x.label,spec.ceiling===x.id)).join(''))}
    ${row('Shape of the stairs',STAIRS.filter(x=>!x.villaOnly||t.shape==='villa').map(x=>chip('stair',x.id,x.label,spec.stair===x.id)).join(''))}
    ${row('Stair finish',STAIR_FINISH.map(x=>chip('stairFinish',x.id,x.label,spec.stairFinish===x.id)).join(''))}
    ${t.bedrooms.length?row('Kitchen',KITCHENS.map(x=>chip('kitchen',x.id,x.label,spec.kitchen===x.id)).join(''))+row('Cooker top',HOBS.map(x=>chip('hob',x.id,x.label,spec.hob===x.id)).join('')):''}
    ${row('Pipes and wiring',optionsForYear(PIPES,spec.catalogueYear).map(x=>chip('pipes',x.id,x.label,spec.pipes===x.id)).join(''))}
    ${row('Roof cover against rain',optionsForYear(ROOF_WP,spec.catalogueYear).map(x=>chip('roofWp',x.id,x.label,spec.roofWp===x.id)).join(''))}
    ${spec.liftCount?row('Lift motor',optionsForYear(LIFT_ROOMS,spec.catalogueYear).map(x=>chip('liftRoom',x.id,x.label,spec.liftRoom===x.id)).join('')):''}
    ${specRowVisible('terrace',t.id,spec.floors)?row('Open sitting area',TERRACES.filter(x=>t.shape==='villa'?['none','ground','roof_private'].includes(x.id):['none','roof_shared'].includes(x.id)).map(x=>chip('terrace',x.id,x.label,spec.terrace===x.id)).join('')):''}
    ${specRowVisible('balcony',t.id,spec.floors)?row('Balconies',BALCONIES.map(x=>chip('balcony',x.id,x.label,spec.balcony===x.id)).join(''))+row('Cupboards for clothes',WARDROBES.map(x=>chip('wardrobes',x.id,x.label,spec.wardrobes===x.id)).join('')):''}
    ${specRowVisible('roofRoom',t.id,spec.floors)?row('Roof room',ROOF_ROOMS.map(x=>chip('roofRoom',x.id,x.label,spec.roofRoom===x.id)).join('')):''}
    ${Object.entries(DESIGN_CHOICES).filter(([field])=>specRowVisible('design_'+field,t.id,spec.floors)).map(([field,list])=>row({windowShape:'Window shape',entrance:'Entrance',render:'Outside finish',ironwork:'Iron bars',cornice:'Top edge line',bands:'Lines on the walls',corner:'Building corner'}[field]||field,optionsForYear(list,spec.catalogueYear).map(x=>chip('design_'+field,x.id,x.label,spec.design[field]===x.id)).join(''))).join('')}
    ${row('Finish', finishesForType(t.id, spec.penthouse).map(id=>chip('finishId',id,SPEC_FINISH_LABELS[id],spec.finishId===id)).join(''))}
    ${row('Contractor', CONTRACTORS.filter(c=>contractorsForType(t.id,spec.floors).includes(c.id)).map(c=>chip('contractorId',c.id,c.label,spec.contractorId===c.id)).join(''))}
    ${row('Doors', optionsForYear(doorsForType(t.id),spec.catalogueYear).map(x=>chip('door',x.id,x.label,spec.door===x.id)).join(''))}
    ${row('Windows', optionsForYear(WINDOWS,spec.catalogueYear).map(x=>chip('windows',x.id,x.label,spec.windows===x.id)).join(''))}
    ${row('Outside walls', optionsForYear(FACADES.filter(x=>!x.officeOnly||['office_building','residential_tower'].includes(t.id)),spec.catalogueYear).map(x=>chip('facade',x.id,x.label,spec.facade===x.id)).join(''))}
    ${specRowVisible('fireSafety',t.id,spec.floors)?row('Fire safety', optionsForYear(FIRE_SAFETY.filter(x=>x.id!=='none'||!fireSafetyRequired(t.id,spec.floors)),spec.catalogueYear).map(x=>chip('fireSafety',x.id,x.label,spec.fireSafety===x.id)).join('')):''}
    ${inProgress?'':row('Work hours and neighbours', [['day','Day hours only'],['careful','Careful: neighbours told first, dust screens'],['long','Long hours: faster days, neighbours may complain']].map(([v,l])=>chip('workHours',v,l,(spec.workHours||'day')===v)).join(''))}
    ${boolRow('No steps at the door (ramp for wheelchairs and prams)', 'stepFreeEntrance', spec.stepFreeEntrance)}
    ${row('Parking', PARKING.filter(x=>x.id!=='basement2'||['residential_tower','office_building'].includes(t.id)).map(x => chip('parking', x.id, x.label, spec.parking === x.id)).join(''))}
    ${t.garden ? row('Garden', optionsForYear(GARDEN_LEVELS,spec.catalogueYear).map(x => chip('garden', x.id, x.label, spec.garden === x.id)).join('')) : ''}
    ${t.pool ? row('Pool', POOL_SIZES.map(x => chip('poolSize', x.id, x.label, spec.poolSize === x.id)).join('')) : ''}
    ${['ac','intercom','gas','glazing','fibre'].filter(field=>serviceVisible(field,t.id)).map(field=>row({ac:'Air conditioning',intercom:'Door phone',gas:'Gas',glazing:'Window glass',fibre:'Phone and internet'}[field]||field,
      optionsForYear(SERVICE_OPTIONS.filter(o=>o.field===field&&(!o.needsGas||q.spec.services.gas==='mains'||spec.catalogueYear>=1982)),spec.catalogueYear)
      .map(o=>chip('svc_'+field,o.value,o.label,spec.services[field]===o.value)).join(''))).join('')}
    ${row('Other services', optionsForYear(SERVICE_OPTIONS.filter(o=>o.value===true&&serviceVisible(o.field,t.id)),spec.catalogueYear)
      .map(o=>chip('svc_'+o.field,spec.services[o.field]?'0':'1',o.label,!!spec.services[o.field])).join(''))}
    ${t.amenities.length?row('Shared things',optionsForYear(AMENITY_OPTIONS.filter(o=>t.amenities.includes(o.id)),spec.catalogueYear)
      .map(o=>chip('amenity',o.id,o.label,spec.amenities.includes(o.id))).join('')):''}
    ${q.refusal?'':`<p class="muted" style="margin:2px 0">${[
      q.footprintM2!=null?`Sits on ${q.footprintM2} m² of your land`:null,
      q.far!=null&&q.farCap!=null?`all floors together are ${q.far} times your land (limit ${q.farCap})`:(q.farCap!=null?`limit: all floors together ${q.farCap} times your land`:null),
      q.gardenM2!=null?`garden ${q.gardenM2} m²`:null,
      q.usableGardenM2!=null?`${q.usableGardenM2} m² of it usable`:null,
      q.geometry?`plot ${Math.round(q.geometry.width)}×${Math.round(q.geometry.depth)} m${q.geometry.derived?' (worked out from the land size)':''}`:null,
      q.geometry?.buildableM2!=null?`you may build on ${q.geometry.buildableM2} m² of it`:null,
      q.parkingSpaces!=null?`parking for ${q.parkingSpaces} ${q.parkingSpaces===1?'car':'cars'}`:null,
      q.serviceMonthly!=null?(t.id==='office_building'?`building service cost ${f(q.serviceMonthly)} a month for the whole building`:t.flatsPerFloor?`building service cost ${f(q.serviceMonthly)} a month for each flat`:q.units===1?`building service cost ${f(q.serviceMonthly)} a month for the home`:`building service cost ${f(q.serviceMonthly)} a month for each home`):null,
    ].filter(Boolean).join(' · ')}</p>`}
    ${!q.refusal&&Array.isArray(q.rooms)&&q.rooms.length?`<p class="muted" style="margin:2px 0">${esc(q.rooms.join(' · '))}</p>`:''}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
      ${!inProgress&&!q.refusal?(()=>{const ps=lnd.permit?.state;const pq=q.permit;const pbtn=(r,l)=>`<button type="button" class="btn btn-sm" data-action="plot-history" data-lid="${lnd.id}" data-route="${r}">${l}</button>`;
        const permitLine=ps==='granted'?'Building permit: yes, you have it. No second permit is needed.'
          :ps==='pending'?`Building permit: waiting for the answer, ${lnd.permit.monthsLeft} month${lnd.permit.monthsLeft===1?'':'s'} left. No building until it comes.`
          :ps==='exempt'||pq?.exempt?(pq?.exemptLine||'No permit needed for this small work.')
          :ps==='without'?'Building with no permit: a fine can follow.'
          :ps==='refused'?`Building permit refused: ${esc(lnd.permit.reason||'')}`
          :pq?`Building permit needed first: fee ${f(pq.fee)}, answer in about ${pq.months} months (estimate). Or build with no permit and risk a fine.`:'';
        const permitBtns=(!ps||ps==='refused')&&!pq?.exempt?pbtn('permit_apply',`Ask for building permit · ${f(pq.fee)}`)+pbtn('permit_facilitate',`Pay extra to get it faster · ${f(pq.fee+pq.facilitationFee)}`)+pbtn('permit_without','Build with no permit'):'';
        return `<div class="muted" style="width:100%">${permitLine}</div>${permitBtns?`<div class="ui-cluster" style="width:100%">${permitBtns}</div>`:''}${q.coOwnerBlocker?`<div class="muted" style="width:100%">${esc(q.coOwnerBlocker)}</div><div class="ui-cluster" style="width:100%"><button type="button" class="btn btn-sm" data-action="coowner-ask" data-id="${lnd.id}" data-ask="build">Ask co-owners to build</button><button type="button" class="btn btn-sm" data-action="coowner-buyout" data-id="${lnd.id}">Buy their shares</button></div>`:''}${q.neighbours?`<div class="muted" style="width:100%">${esc(q.neighbours.line)}${q.neighbours.upfrontPlayer?` Careful work costs ${f(q.neighbours.upfrontPlayer)} more at the start.`:''}</div>`:''}`;})():''}
      ${q.refusal&&!inProgress?'':inProgress ? `<button type="button" class="btn btn-primary" data-action="land-spec-confirm" data-lid="${lnd.id}">Save these choices</button>` : (['granted','without','exempt'].includes(lnd.permit?.state)||q.permit?.exempt) && !q.coOwnerBlocker ? `<button type="button" class="btn btn-primary" data-action="land-spec-confirm" data-lid="${lnd.id}">Start building: pay ${f(q.upfront)} now</button><button type="button" class="btn" data-action="land-spec-confirm-loan" data-lid="${lnd.id}">Start with a bank loan: pay ${f(q.upfront)} now, bank pays the rest</button><div class="muted" style="width:100%">The bank checks your pay and credit score and pays as building goes up. You repay monthly, with interest, once finished. Miss three payments and the bank can take and sell it.</div>` : `<div class="muted" style="width:100%">${q.coOwnerBlocker?'Ask your co-owners first, or buy their shares.':'Get the building permit first, or choose to build with no permit.'}</div>`}
      <button type="button" class="btn" data-action="land-spec-cancel">Cancel</button>
    </div></div>`;
}

function renderLandAndBuildSubtabHtml(S, uiState) {
  const propMarket = (uiState.propMarket === 'home' && S.country !== S.homeCountry) ? S.homeCountry : S.country;
  const ownedPlotIds = new Set((S.housing.lands || []).map(l => l && l.catalogId).filter(Boolean)); /* a deed you hold is not for sale to you again */
  const plots = landPlotsOnMarket(propMarket, S.year).filter(l => !ownedPlotIds.has(l.id));
  const pTypes = (PROPERTY_DEV_SPECS?.PROJECT_TYPES || []).slice(0, 5);
  /* v2.12 item 1 — same actions as Compounds: view cheaper filters on
     what the player could put toward a plot today (cash + savings +
     loan capacity); a plot has no instalments, so the whole deed price
     is the amount to save toward. */
  const funds = affordableFundsLocal(S);
  const loanCap = loanCapacityLocal(S);
  const affordableOnly = !!uiState.reAffordableOnly;
  const compareKeys = Array.isArray(uiState.reCompare) ? uiState.reCompare : [];
  const priceOf = (pl) => landListingPrice(S, pl);
  /* Batch19: the land list had no search — every plot printed in full.
     The search narrows the same list the counts below read. */
  const landQ = String(uiState.landQuery || '').trim().toLowerCase();
  const searchedPlots = landQ ? plots.filter(pl => searchHit(`${pl.name} ${pl.city || ''}`, landQ)) : plots;
  /* v676k - the same rule as the deposits list above: the count and the filter read what the Buy Plot button asks for. */
  const canBuyWithCash = (pl) => S.player.age >= 18 && S.money.cash >= priceOf(pl).costPlayer;
  const cashPlots = searchedPlots.filter(canBuyWithCash);
  let shownPlots = affordableOnly ? cashPlots : searchedPlots;
  let cheapestNote = '';
  if (affordableOnly && shownPlots.length === 0 && searchedPlots.length > 0) {
    const cheapest = searchedPlots.reduce((a, b) => (priceOf(a).costPlayer <= priceOf(b).costPlayer ? a : b));
    shownPlots = [cheapest];
    cheapestNote = `Nothing is within reach yet. The cheapest plot here is ${cheapest.name}, about ${aboutMoney(priceOf(cheapest).costPlayer, S.country)}. Save for it below.`;
  }
  /* v676k - the same order rule as the deposits list above: cheapest deed first, ties keep their catalogue order. */
  shownPlots = [...shownPlots].sort((a, b) => priceOf(a).costPlayer - priceOf(b).costPlayer);

  /* Batch25: a long plot list folds by size, cheapest first inside each
     band. Every plot stays on the page; a search is not folded. */
  /* Batch33 audit: a short list never folded, so seven UK plots printed
     seven heads straight. Size bands fold from seven plots up; a search
     is still not folded. */
  const foldPlots = !landQ && shownPlots.length > 6;
  const plotBands = [
    { label: 'Small plots (under 250 m²)', test: a => a < 250, plots: [], lo: Infinity },
    { label: 'Medium plots (250 to 499 m²)', test: a => a >= 250 && a < 500, plots: [], lo: Infinity },
    { label: 'Large plots (500 m² and more)', test: a => a >= 500, plots: [], lo: Infinity },
  ];
  if (foldPlots) {
    for (const pl of shownPlots) {
      const band = plotBands.find(b => b.test(priceOf(pl).areaM2)) || plotBands[2];
      band.plots.push(pl);
      band.lo = Math.min(band.lo, priceOf(pl).costPlayer);
    }
  }
  const orderedPlots = foldPlots ? plotBands.flatMap(b => b.plots) : shownPlots;
  const plotHeadOf = new Map(plotBands.filter(b => b.plots.length).map(b => [b.plots[0], b]));
  const plotTailOf = new Set(plotBands.filter(b => b.plots.length).map(b => b.plots[b.plots.length - 1]));
  const plotHeadHtml = (pl) => { const b = plotHeadOf.get(pl); return b
    ? `<details class="tap-section" data-panel="plots-by-size-${panelSlug(b.label)}"><summary><span>${esc(b.label)}</span><span class="hud-pill">${b.plots.length} plot${b.plots.length === 1 ? '' : 's'} · from about ${esc(aboutMoney(b.lo, S.country))}</span></summary>` : ''; };
  /* Batch49 audit: a search turned the size bands off and printed
     every matching plot flat (27 plots, 344 visible words). The ten
     cheapest stay in sight; the rest fold under one More plots head
     with their count and cheapest price, as places already do. */
  const morePlots = landQ && orderedPlots.length >= 12 ? orderedPlots.slice(10) : [];

  return `
    ${S.housing.lands.length > 0 ? `
      <div class="card card-elevated">
        <div class="section-head">
          <h2>${icon('cube3d', 18)} Owned Land Deeds (${S.housing.lands.length})</h2>
        </div>
        ${S.housing.lands.map(lnd => `
          <div style="padding:10px 0;border-bottom:1px solid var(--line-soft)">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <div>
                <strong>${esc(lnd.name)}</strong>
                ${landValueNow(S, lnd) > 1 ? `<div class="muted">Worth about <strong class="figs">${esc(aboutMoney(landValueNow(S, lnd), S.country))}</strong>${landPriceIsEstimate(lnd, S.year) ? ' <span class="muted">(estimate)</span>' : ''}</div>` : `<div class="muted">Land value not recorded for this deed.</div>`}
              </div>
              ${lnd.plotHistory||lnd.permit||lnd.redevelopment ? (()=>{const h=plotHistoryQuote(S,lnd,null)||{};const btn=(r,l)=>`<button class="btn btn-sm" data-action="plot-history" data-lid="${lnd.id}" data-route="${r}">${l}</button>`;return `<div class="muted" style="margin:4px 0">${h.oldBuilding&&!h.oldBuilding.demolished?`Old building ${h.oldBuilding.areaM2} m², ${h.oldBuilding.floors} floors, built ${h.oldBuilding.builtYear}. Pulling it down costs ${esc(formatMoney(h.demolition.netPlayer,S.country))} after selling ${esc(formatMoney(h.demolition.salvagePlayer,S.country))} of steel, doors and rubble, and takes ${h.demolition.months} ${h.demolition.months===1?'month':'months'} to clear.`:''}${h.tenant&&!h.tenant.resolved?` A tenant on an old rent contract pays ${esc(formatMoney(Math.round(h.tenant.frozenRentMonthlyNative),S.country))} a month, frozen since ${h.tenant.sinceYear}, and can stay by law.`:''}${h.tenant?.resolved==='court_pending'?` The case to make the tenant leave is in court, ${h.tenant.courtMonthsLeft} ${h.tenant.courtMonthsLeft===1?'month':'months'} left.`:''}${lnd.clearingMonths?` Clearing the plot, ${lnd.clearingMonths} ${lnd.clearingMonths===1?'month':'months'} left.`:''}${lnd.redevelopment?` You pulled down ${esc(lnd.redevelopment.fromName)} here. The plot is yours to build on again.`:''}${lnd.permit?` Building permit: ${esc({pending:'waiting for an answer',granted:'yes, you have it',refused:'refused',without:'none, building with no permit',exempt:'not needed for this small work'}[lnd.permit.state]||lnd.permit.state)}${lnd.permit.monthsLeft?`, ${lnd.permit.monthsLeft} ${lnd.permit.monthsLeft===1?'month':'months'} left`:''}.`:(lnd.redevelopment?' You need a building permit for the new building.':'')}</div><div class="ui-cluster">${h.tenant&&!h.tenant.resolved?btn('buy_out','Pay tenant to leave')+btn('offer_flat','Offer a flat')+btn('court','Court to force the tenant out')+btn('wait','Leave tenant'):''}${h.oldBuilding&&!h.oldBuilding.demolished?btn('demolish','Pull down old building')+btn('demolish_careful','Pull down carefully: neighbours told first')+btn('demolish_rushed','Pull down rushed: long hours'):''}${!lnd.permit||lnd.permit.state==='refused'?btn('permit_apply','Ask for building permit')+btn('permit_facilitate','Pay extra to get the permit faster')+btn('permit_without','Build with no permit'):''}</div>`;})() : ''}
              ${(()=>{const nb=lnd.neighbours;const cb=coOwnerBlocker(lnd,'build');if(!nb&&!cb)return '';
                const nbLine=nb?`Neighbours: ${esc(nb.neighbours.map(n=>n.name).join(' and '))} on this ${esc(nb.standing.label)} street. ${nb.monthsLeft>0?`Noise and dust for about ${nb.monthsLeft} more month${nb.monthsLeft===1?'':'s'}, ${nb.hours==='long'?'long hours':'day hours only'}.`:''}${nb.complaints?` ${nb.complaints} complaint${nb.complaints===1?'':'s'} so far${nb.paidPlayer?`, paid ${esc(formatMoney(nb.paidPlayer,S.country))}`:''}.`:''}${nb.court?` Court case running, ${nb.court.monthsLeft} month${nb.court.monthsLeft===1?'':'s'} left; losing costs about ${esc(aboutMoney(nb.court.compensationPlayer,S.country))}.`:''}`:'';
                const pend=nb?.pending&&!nb.court?`<div class="muted" style="width:100%">${esc(nb.pending.name)} complained about the noise and dust. Pay ${esc(formatMoney(nb.compensationPlayer,S.country))}, fix it for ${esc(formatMoney(Math.round(nb.compensationPlayer/2),S.country))}, or refuse and risk court at about ${esc(aboutMoney(nb.compensationPlayer*3,S.country))}.</div><div class="ui-cluster"><button class="btn btn-sm" data-action="neighbour-route" data-lid="${lnd.id}" data-route="pay">Pay the neighbour</button><button class="btn btn-sm" data-action="neighbour-route" data-lid="${lnd.id}" data-route="fix">Fix it: screens and cleaning</button><button class="btn btn-sm" data-action="neighbour-route" data-lid="${lnd.id}" data-route="refuse">Refuse</button></div>`:'';
                const co=cb?`<div class="muted" style="width:100%">${esc(cb)}</div><div class="ui-cluster"><button class="btn btn-sm" data-action="coowner-ask" data-id="${lnd.id}" data-ask="build">Ask co-owners to build</button><button class="btn btn-sm" data-action="coowner-buyout" data-id="${lnd.id}">Buy their shares</button></div>`:'';
                return `<div class="muted" style="margin:4px 0">${nbLine}</div>${pend}${co}`;})()}
              ${lnd.buildProject ? `
                <span class="hud-pill" style="background:#FEF7E6;color:#B67D1E">${esc(lnd.buildProject.label)}: ${esc(lnd.buildProject.stages?.[lnd.buildProject.stageIndex]?.label||'Construction')} stage, ${lnd.buildProject.stages?.[lnd.buildProject.stageIndex]?.monthsLeft??lnd.buildProject.monthsLeft} month${(lnd.buildProject.stages?.[lnd.buildProject.stageIndex]?.monthsLeft??lnd.buildProject.monthsLeft)===1?'':'s'} left in this stage (${lnd.buildProject.progressPct}% done)${lnd.buildProject.court?` · Court case running, ${lnd.buildProject.court.monthsLeft} month${lnd.buildProject.court.monthsLeft===1?'':'s'} left`:''}${lnd.buildProject.failure?` · ${esc(BUILD_FAILURES[lnd.buildProject.failure.kind]?.label||lnd.buildProject.failure.kind)}`:''}</span>
                ${lnd.buildProject.failure?['replace','top_up','wait','court','accept_delay','penalty','extra_crews','redo','accept_defect'].filter(r=>({stopped:['replace','top_up','wait','court'],late:['accept_delay','penalty','extra_crews'],bad_structure:['redo','accept_defect']}[lnd.buildProject.failure.kind]||[]).includes(r)).map(r=>`<button class="btn btn-sm" data-action="build-route" data-lid="${lnd.id}" data-route="${r}">${esc(BUILD_ROUTES[r]||r)}</button>`).join(''):''}
                <button class="btn btn-primary btn-sm" data-action="open-land-spec" data-lid="${lnd.id}">${lnd.buildProject.spec ? 'Change what you are building' : 'Choose what you are building'}</button>
              ` : `
                <div class="ui-cluster">
                  <button class="btn btn-primary btn-sm" data-action="open-land-spec" data-lid="${lnd.id}">Choose what to build</button>
                </div>
              `}
            </div>
            ${landSpecScreenHtml(S, uiState, lnd)}
            ${/* v498: illustration in place of the 3D block, same art the property rows use */ ''}
            ${lnd.buildProject ? `<div style="display:flex;justify-content:center;padding:4px 0 2px">${renderHomeTypeArt(lnd.buildProject.shape, propMarket, 200, lnd.id + '_build')}</div>` : ''}
          </div>
        `).join('')}
      </div>
    ` : ''}

    ${/* v2.12 item 4b, the room detail a build-project floor-plan tap opens */ renderRoomDetailCardHtml(uiState)}

    <div class="card">
      <div class="section-head">
        <h3>Land to buy and build on in ${esc(countryNameInSentence(propMarket))}</h3>
        ${S.country !== S.homeCountry ? `
          <div class="ui-cluster ui-cluster-tight">
            <button class="btn btn-sm ${propMarket === S.country ? 'btn-navy' : ''}" data-action="set-prop-market" data-mkt="local">Local</button>
            <button class="btn btn-sm ${propMarket === S.homeCountry ? 'btn-navy' : ''}" data-action="set-prop-market" data-mkt="home">Home country</button>
          </div>
        ` : ''}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px">
        <button class="btn btn-sm ${affordableOnly ? 'btn-navy' : ''}" data-action="toggle-affordable-only">${affordableOnly ? '✓ What cash buys today' : 'Filter to what cash buys today'}</button>
        ${/* v676db - the same ruling on the land list: a zero count over the fallback plot is dropped, and the line keeps the cash. */''}
        <span class="muted ui-note-sm">${esc(cashHoldWords(S.money.cash, S.country, true))}${loanCap > 0 ? `${S.money.cash < 0 ? ', with' : ' +'} up to ${esc(formatMoney(loanCap, S.country))} in bank credit` : ''}${/* Batch44 audit: an empty land catalogue (Egypt in 1970, every plot launches later) read 0 of 0 prices within reach over 0 plots. A count of nothing is not a count; the bar below says it plainly. */ ((affordableOnly && cashPlots.length === 0) || searchedPlots.length === 0) ? '.' : `, ${cashPlots.length} of ${searchedPlots.length} price${searchedPlots.length===1?'':'s'} within reach with cash today. Building is extra.`}</span>
      </div>
      <div class="catalog-filter-bar tap-bar">
        <span>${/* Batch46 audit: a land search matching nothing still read 0 plots over its Nothing matches line; the bar says it in words, as the empty catalogue already did. */ shownPlots.length === 0 ? (plots.length === 0 && !landQ ? 'No plots for sale' : 'No plots match') : `${shownPlots.length} plot${shownPlots.length===1?'':'s'}`}</span>
        <input type="search" class="filter-input" data-filter="landQuery" placeholder="Find a plot" value="${esc(uiState.landQuery || '')}">
      </div>
      ${landQ && shownPlots.length === 0 ? '<p class="muted ui-note">Nothing matches. Clear the search to see every plot.</p>' : ''}
      ${renderCompareTableHtml(S, uiState, compareKeys)}
      ${cheapestNote ? `<p class="muted ui-note">${esc(cheapestNote)}</p>` : ''}
      ${/* v676k - same fault as the deposits list above: the header counted every plot and the list stopped at 24, which
            left five of Egypt's twenty-nine plots unreachable. */''}
      ${orderedPlots.map((pl, plIdx) => {
        const { costPlayer, areaM2: area } = priceOf(pl);
        const compareKey = `land:${pl.id}`;
        const inCompare = compareKeys.includes(compareKey);
        const saving = (S.goals || []).some(g => g.kind === 'save_property' && g.saveKind === 'land' && g.saveRef === pl.id && !g.done);
        /* v403 LISTING CARD (land). DESIGN CALL (mine): cream paper card like the job and gig cards: plot art, name and area, the zoning line,
           a deed price figure, a chip (CAN BUY or NEED CASH or UNDER 18), the saving note, then the same five buttons and the same lock chip. Prices,
           words, rules and buttons are the engine's, unchanged. */
        const canBuyLand = S.player.age >= 18 && S.money.cash >= costPlayer;
        return (morePlots.length && plIdx === 10
          ? `<details class="tap-section" data-panel="plots-more"><summary><span>More plots (${morePlots.length})</span><span class="hud-pill">from about ${esc(aboutMoney(priceOf(morePlots[0]).costPlayer, S.country))} · tap to open</span></summary>`
          : '')
          + plotHeadHtml(pl) + examCardHtml({
          tapPanel: `land-${pl.id}`,
          tapFact: `About <strong class="figs">${esc(aboutMoney(costPlayer, S.country))}</strong>`,
          icon: renderBitlifePropertyShapeSvg('land', 40, '#C84B31', pl.id || pl.name),
          title: `${pl.name} (${area} m²)`,
          facts: `Land is for: ${esc(zoningWord(pl.zoning))}`,
          figs: [['DEED PRICE', `<span class="figs ui-ink">about ${esc(aboutMoney(costPlayer, S.country))}</span>`], [S.money.cash < 0 ? 'CASH BELOW ZERO' : 'YOU HOLD', `<span class="figs ui-ink">${esc(formatMoney(Math.abs(S.money.cash), S.country, true))}</span>`]],
          reqs: [], chip: canBuyLand ? ['#2F6B4F', 'CAN BUY'] : S.player.age < 18 ? ['#B03A2E', 'UNDER 18'] : ['#8A5E12', 'NEED CASH'],
          note: `The price is for all this land. Building size is set when you build.${saving ? ' <span class="text-good">You are saving for this. See Life Goals on the Timeline tab.</span>' : ''}`,
          actions: `<button class="btn btn-sm ${S.money.cash >= costPlayer ? 'btn-primary' : ''}" data-action="buy-land" data-id="${pl.id}" ${canBuyLand ? '' : 'disabled'}>Buy plot</button>
              ${canBuyLand ? '' : lockReason(S.player.age < 18 ? `You must be 18 to buy (you are ${S.player.age})` : `Need about ${aboutMoney(costPlayer - S.money.cash, S.country)} more cash (price about ${aboutMoney(costPlayer, S.country)})`, '')}
              <button class="btn btn-sm" data-action="save-for-listing" data-kind="land" data-ref="${pl.id}" data-name="${esc(pl.name)}" data-full="${costPlayer}" data-down="${costPlayer}">Save for this plot</button>
              <button class="btn btn-sm ${inCompare ? 'btn-navy' : ''}" data-action="compare-listing" data-kind="land" data-ref="${pl.id}">${inCompare ? '✓ Comparing' : 'Compare'}</button>`,
        }) + (plotTailOf.has(pl) ? '</details>' : '')
          + (morePlots.length && plIdx === orderedPlots.length - 1 ? '</details>' : '');
      }).join('')}
    </div>
  `;
}

/* ============================================================================
   TAB 5: FINANCE (Cashflow & Zakat | Banks, deposits and loans | Credit cards and instalments | Gold, stocks & hawala)
   ========================================================================== */
/* v2.9 (B1) — the Finance tab said "Monthly Ledger" but only ever showed
   lastMonthSummary. Every line below comes from S.ledger itself (the
   recordLedgerEntry shape: year, month, age, label, category, account,
   delta, balanceAfter), so any pound in the balance traces back to the
   line that moved it. */
/* P4 - THE FLAG IS NOT A MISSED PAYMENT. inCollections means "balance frozen, no interest, paid by instalment": a business-exit shortfall is
   created in that state with missedMonths 0 and is paid on time to zero, and a defaulted loan goes back to missedMonths 0 on its first
   payment. The card said "overdue" for all of them. It says overdue only while a payment is actually missed. */
export function loanCollectionsWord(l) {
  if (Number(l.missedMonths) > 0) return 'overdue, no new interest';
  if (l.purpose === 'business_exit') return 'unpaid bills from the closed shop, paid by instalment, no interest';
  return 'in collections, being paid, no new interest';
}

function ledgerGroupOf(e) {
  const c = String(e.category || 'general');
  if (c === 'tenant_deposit') return 'deposit'; /* P4 - a held tenant deposit is its own group, not spending on the home */
  if (c === 'career' || c === 'business' || c.startsWith('career_')) return 'work';
  if (c === 'housing' || c === 'family_home' || c === 'family_villa' || c === 'family_owned' || c === 'family_owned_upscale') return 'home';
  if (c === 'living' || c === 'lifestyle') return 'living';
  if (c === 'medical' || c.startsWith('medical_')) return 'health';
  if (c === 'visa' || c === 'golden_visa' || c === 'golden') return 'visa';
  if (c === 'bank' || c === 'banking' || c === 'banks' || c === 'debt' || c === 'card' || c === 'cards') return 'bank';
  if (c === 'education') return 'education';
  if (c === 'family' || c.startsWith('family') || c === 'inheritance' || c === 'money_help' || c === 'supported_crisis') return 'family';
  if (c === 'gold' || c === 'investment') return 'investments';
  if (c === 'car' || c === 'cars') return 'cars';
  return 'other';
}

const LEDGER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'in', label: 'Money In' },
  { id: 'out', label: 'Money Out' },
  { id: 'work', label: 'Work & Business' },
  { id: 'home', label: 'Home' },
  { id: 'living', label: 'Living' },
  { id: 'health', label: 'Health' },
  { id: 'visa', label: 'Travel & Visa' },
  { id: 'bank', label: 'Bank & Debt' },
  { id: 'family', label: 'Family' },
  { id: 'education', label: 'Education' },
  { id: 'investments', label: 'Gold & Investments' },
  { id: 'cars', label: 'Cars' },
  { id: 'deposit', label: 'Tenant Deposits' },
  { id: 'other', label: 'Other' }
];

/* ============================================================================
   v2.13 Worker 4 — ERA SKIN + FINANCE CHARTS
   Era bands are decades, driven ONLY by S.year (never a setting). Years
   before 1960 clamp to the Sixties, years after 2029 clamp to the 2020s
   (lives run 1960–2025, so in practice every life lands on its own band).
   The CSS lives in styles/main.css as #app.era-XXXX rules; main.js sets
   the class on the #app root at every render.
   ========================================================================== */
export const ERA_BANDS = [
  { from: 1960, to: 1969, cls: 'era-1960s', name: 'The Sixties' },
  { from: 1970, to: 1979, cls: 'era-1970s', name: 'The Seventies' },
  { from: 1980, to: 1989, cls: 'era-1980s', name: 'The Eighties' },
  { from: 1990, to: 1999, cls: 'era-1990s', name: 'The Nineties' },
  { from: 2000, to: 2009, cls: 'era-2000s', name: 'The 2000s' },
  { from: 2010, to: 2019, cls: 'era-2010s', name: 'The 2010s' },
  { from: 2020, to: 2029, cls: 'era-2020s', name: 'The 2020s' }
];
export const ERA_CLASSES = ERA_BANDS.map(b => b.cls);
export function eraForYear(year) {
  const y = Number(year) || 1960;
  if (y < 1960) return ERA_BANDS[0];
  if (y > 2029) return {...ERA_BANDS[ERA_BANDS.length - 1],from:Math.floor(y/10)*10,to:Math.floor(y/10)*10+9,name:'The '+Math.floor(y/10)*10+'s'};
  return ERA_BANDS.find(b => y >= b.from && y <= b.to) || ERA_BANDS[ERA_BANDS.length - 1];
}
export function eraClassForYear(year) { return eraForYear(year).cls; }
export function eraNameForYear(year) { return eraForYear(year).name; }

/* v2.13 Worker 4 — the net-worth history recorder lives in gameLoop.js
   (v2.18 W3: recorded from the yearly advance, not from the render).
   Imported here for the two render call sites below (now idempotent
   safety nets) and re-exported so main.js's import keeps working. */
import { recordFinanceHistorySnapshot, settleActiveScene } from '../core/gameLoop.js';
import { MODELLED_MARK } from '../data/provenance.js';
import { schoolYearLine, schoolPlaceOpensNow, nextIntake } from '../systems/schoolCalendar.js';
import { schoolWaitingListFor } from '../systems/educationFunding.js';
export { recordFinanceHistorySnapshot };

/* --- Finance charts: every number comes from S.ledger / S.financeHistory.
   Income vs expenses aggregates CASH-account ledger lines only: a transfer
   between cash and savings writes two lines (one out of cash, one into
   savings), so summing every account would count the same money twice.
   The chart is labelled "cash in vs cash out" for exactly that reason. --- */
/* The money of the months whose lines have left the 400-row ledger. schema.recordLedgerEntry writes a dropped line's money into
   S.ledgerArchive before it goes, one total per month and currency, so a closed month's line in the chart is fixed instead of
   being rebuilt from whatever the cap still holds. v676y - before this, a closed year's out fell by 205,610 the month sixteen of
   its lines were pruned, and the chart's Total out fell with it. */
function financeArchivedEntries(S) {
  const out = [];
  const months = S && S.ledgerArchive && S.ledgerArchive.months;
  if (!months || typeof months !== 'object') return out;
  for (const slot of Object.values(months)) {
    if (!slot || typeof slot !== 'object') continue;
    const year = Number(slot.year) || 0; const month = Number(slot.month) || 1;
    if (!year) continue;
    for (const [cur, t] of Object.entries(slot.byCurrency || {})) {
      if (!t || typeof t !== 'object') continue;
      const base = { year, month, currency: cur || undefined, account: 'cash', archived: true };
      if (Number(t.in) > 0) out.push({ ...base, id: `archived:${year}-${month}:${cur}:in`, delta: Number(t.in) });
      if (Number(t.out) > 0) out.push({ ...base, id: `archived:${year}-${month}:${cur}:out`, delta: -Number(t.out) });
      if (Number(t.bizRevenue) > 0) out.push({ ...base, id: `archived:${year}-${month}:${cur}:biz`, delta: Number(t.bizRevenue), bizRevenue: true });
    }
  }
  return out;
}
function financeCashEntries(S) {
  const entries = Array.isArray(S.ledger) ? S.ledger : [];
  return entries.filter(e => e && e.category !== 'fx' && (e.account === 'cash' || !e.account)).map(e => entryCurrencyIsCurrent(S, e) ? e : { ...e, delta: entryDelta(S, e) }); /* a pure currency conversion is not money in or out */
}
/* Every cash line the money-in / money-out chart counts: the ones still in the ledger, plus the stored month totals of the ones
   that left it. The cash-balance chart keeps using the live lines, because an archived total has no running balance to plot. */
function financeChartEntries(S) {
  const archived = financeArchivedEntries(S).filter(e => !e.bizRevenue).map(e => entryCurrencyIsCurrent(S, e) ? e : { ...e, delta: entryDelta(S, e) });
  return [...financeCashEntries(S), ...archived];
}

function financeBuckets(entries) {
  // Monthly buckets when the history covers a year or less, yearly above
  // that. Returns { mode, buckets: [{ key, label, income, expenses }], truncated }
  const months = entries.map(e => ({ y: Number(e.year) || 0, m: Number(e.month) || 1, d: Number(e.delta) || 0 }));
  if (!months.length) return { mode: 'month', buckets: [], truncated: false };
  const keys = months.map(x => x.y * 12 + (x.m - 1));
  const span = Math.max(...keys) - Math.min(...keys);
  const byKey = new Map();
  const add = (key, label, d) => {
    if (!byKey.has(key)) byKey.set(key, { key, label, income: 0, expenses: 0 });
    const b = byKey.get(key);
    if (d > 0) b.income += d; else b.expenses += Math.abs(d);
  };
  if (span <= 11) {
    for (const x of months) add(x.y * 12 + (x.m - 1), `${MONTH_NAMES[(x.m - 1) % 12].slice(0, 3)} ${x.y}`, x.d);
    return { mode: 'month', buckets: [...byKey.values()].sort((a, b) => a.key - b.key), truncated: false };
  }
  for (const x of months) add(x.y, String(x.y), x.d);
  let buckets = [...byKey.values()].sort((a, b) => a.key - b.key);
  let truncated = false;
  if (buckets.length > 24) { buckets = buckets.slice(-24); truncated = true; }
  return { mode: 'year', buckets, truncated };
}

function financeGroupedBarSvg(S, buckets, opts) {
  const W = 760, H = 196, padL = 10, padR = 10, padT = 30, padB = 24;
  const maxV = Math.max(1, ...buckets.map(b => Math.max(b.income, b.expenses)));
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const gw = plotW / buckets.length;
  const barW = Math.max(6, Math.min(30, gw * 0.30));
  const yFor = v => (padT + plotH - (v / maxV) * plotH).toFixed(1);
  const bars = buckets.map((b, i) => {
    const cx = padL + gw * (i + 0.5);
    const inH = Math.max(0, (b.income / maxV) * plotH);
    const exH = Math.max(0, (b.expenses / maxV) * plotH);
    return `
      <g data-bucket="${esc(b.label)}" data-income="${Math.round(b.income)}" data-expenses="${Math.round(b.expenses)}">
        <rect x="${(cx - barW - 2).toFixed(1)}" y="${yFor(b.income)}" width="${barW.toFixed(1)}" height="${inH.toFixed(1)}" style="fill:var(--chart-green)" rx="2"/>
        <rect x="${(cx + 2).toFixed(1)}" y="${yFor(b.expenses)}" width="${barW.toFixed(1)}" height="${exH.toFixed(1)}" style="fill:var(--chart-terracotta)" rx="2"/>
      </g>`;
  }).join('');
  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="180" role="img" aria-label="${esc(opts.ariaLabel)}" style="background:var(--bg-chart);border:1px solid var(--line-soft);border-radius:8px;display:block">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" style="stroke:var(--chart-grid)"/>
      ${bars}
    </svg>${(() => {
      /* Labels are page text at a readable size, not svg text scaled down with the chart: first, highest and last period only. */
      const hi = buckets.reduce((bi, b, i) => (b.income > buckets[bi].income ? i : bi), 0);
      const picks = [...new Set([0, hi, buckets.length - 1])].sort((x, y) => x - y);
      const part = (b) => `${esc(b.label)}: ${b.income > 0 ? `in ${esc(formatMoney(b.income, S.country))}` : ''}${b.income > 0 && b.expenses > 0 ? ', ' : ''}${b.expenses > 0 ? `out ${esc(formatMoney(b.expenses, S.country))}` : ''}${b.income <= 0 && b.expenses <= 0 ? 'nothing' : ''}`;
      return `<div class="chart-labels" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:0.78rem;margin-top:4px;color:var(--ink-secondary)">${picks.map(i => `<span>${part(buckets[i])}</span>`).join('')}</div>`;
    })()}`;
}

function financeLineSvg(S, pts, opts) {
  // pts: [{ label, value }] in chronological order. Honest flat-line guard:
  // callers only call this with >= 2 points.
  const W = 760, H = 170, padL = 10, padR = 10, padT = 28, padB = 24;
  const vals = pts.map(p => p.value);
  const minV = Math.min(...vals), maxV = Math.max(...vals);
  const span = (maxV - minV) || 1;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const xFor = i => (padL + (pts.length === 1 ? plotW / 2 : (i / (pts.length - 1)) * plotW)).toFixed(1);
  const yFor = v => (padT + plotH - ((v - minV) / span) * plotH).toFixed(1);
  const points = pts.map((p, i) => `${xFor(i)},${yFor(p.value)}`).join(' ');
  const dots = pts.map((p, i) => `<circle cx="${xFor(i)}" cy="${yFor(p.value)}" r="3" style="fill:${opts.color}" data-point-label="${esc(p.label)}" data-point-value="${Math.round(p.value)}"/>`).join('');
  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="160" role="img" aria-label="${esc(opts.ariaLabel)}" style="background:var(--bg-chart);border:1px solid var(--line-soft);border-radius:8px;display:block">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" style="stroke:var(--chart-grid)"/>
      <polyline fill="none" style="stroke:${opts.color}" stroke-width="2.2" points="${points}"/>
      ${dots}
    </svg>${(() => {
      const hi = pts.reduce((bi, p, k) => (p.value > pts[bi].value ? k : bi), 0);
      /* v223 - ONE LABEL PER MONTH. The highest point and the last point can fall in the same
         month (his May 1998 held both the peak and the closing balance), which printed the month
         twice with two figures. Keep the closing point's label; the caption already names the
         highest and lowest cash figures. */
      const picked = [...new Set([0, hi, pts.length - 1])];
      const kept = [];
      for (const k of [...picked].sort((a, b) => b - a)) {
        if (!kept.some(j => pts[j].label === pts[k].label)) kept.push(k);
      }
      const picks = kept.sort((x, y) => x - y);
      return `<div class="chart-labels" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:0.78rem;margin-top:4px;color:var(--ink-secondary)">${picks.map(k => `<span>${esc(pts[k].label)}: ${opts.valueWord ? esc(opts.valueWord) + ' ' : ''}${esc(formatMoney(pts[k].value, S.country))}</span>`).join('')}</div>`;
    })()}`;
}

function renderFinanceChartsHtml(S) {
  const cashEntries = financeCashEntries(S);
  const chartEntries = financeChartEntries(S);
  const ledgerCount = Array.isArray(S.ledger) ? S.ledger.length : 0;
  /* how many closed months the chart counts from a stored total instead of from lines still in the ledger */
  const archivedMonths = new Set(chartEntries.filter(e => e.archived).map(e => `${e.year}-${e.month}`)).size;

  /* (a) Income vs expenses — from the real cash ledger lines. */
  let incomeHtml = '';
  if (ledgerCount < 2) {
    incomeHtml = `<p class="muted">${ledgerCount} transaction${ledgerCount === 1 ? '' : 's'} · More history needed</p>`;
  } else {
    const { mode, buckets, truncated } = financeBuckets(chartEntries);
    const totalIn = buckets.reduce((s, b) => s + b.income, 0);
    const totalOut = buckets.reduce((s, b) => s + b.expenses, 0);
    incomeHtml = `
      <div data-chart="income-expenses" data-total-in="${Math.round(totalIn)}" data-total-out="${Math.round(totalOut)}">
        ${financeGroupedBarSvg(S, buckets, { ariaLabel: 'Income versus expenses over time' })}
        <div class="muted ui-note-sm ui-mt-2">
          <span style="color:var(--chart-green)">■ Money in</span> · <span style="color:var(--chart-terracotta)">■ Money out</span>, cash account, ${mode === 'month' ? 'by month' : 'by year'}${truncated ? ' (last 24 years shown)' : ''}. Total in: <strong class="figs">${esc(formatMoney(totalIn, S.country))}</strong> · Total out: <strong class="figs">${esc(formatMoney(totalOut, S.country))}</strong> · ${cashEntries.length} of ${ledgerCount} transaction${ledgerCount === 1 ? '' : 's'} ${cashEntries.length === 1 ? 'is' : 'are'} in the cash account${archivedMonths ? `, and ${archivedMonths} earlier month${archivedMonths === 1 ? ' is' : 's are'} counted from ${archivedMonths === 1 ? 'its' : 'their'} stored total${archivedMonths === 1 ? '' : 's'}` : ''}.
        </div>
      </div>`;
  }

  /* (b) Cash balance over time — balanceAfter IS the cash balance after
     that line (savings lines carry the savings balance instead, so only
     cash-account lines are plotted). Labelled cash, never net worth. */
  let cashHtml = '';
  if (ledgerCount < 2 || cashEntries.length < 2) {
    cashHtml = `<p class="muted">${cashEntries.length} of ${ledgerCount} transaction${ledgerCount === 1 ? '' : 's'} ${cashEntries.length === 1 ? 'is' : 'are'} in the cash account · More history needed</p>`;
  } else {
    const chrono = [...cashEntries].reverse();
    const pts = chrono.map(e => ({
      label: `${MONTH_NAMES[((Number(e.month) || 1) - 1) % 12].slice(0, 3)} ${e.year}`,
      value: Number(e.balanceAfter) || 0
    }));
    const bals = pts.map(p => p.value);
    const lo = Math.min(...bals), hi = Math.max(...bals);
    cashHtml = `
      <div data-chart="cash-balance" data-first-balance="${Math.round(pts[0].value)}" data-last-balance="${Math.round(pts[pts.length - 1].value)}" data-min-balance="${Math.round(lo)}" data-max-balance="${Math.round(hi)}">
        ${financeLineSvg(S, pts, { color: 'var(--chart-navy)', ariaLabel: 'Cash balance over time', valueWord: 'balance' })}
        <div class="muted ui-note-sm ui-mt-2">
          Cash now: <strong class="figs">${esc(formatMoney(pts[pts.length - 1].value, S.country))}</strong> · Lowest cash: <strong class="figs">${esc(formatMoney(lo, S.country))}</strong> · Highest cash: <strong class="figs">${esc(formatMoney(hi, S.country))}</strong> · ${pts.length} of ${ledgerCount} transaction${ledgerCount === 1 ? '' : 's'} ${pts.length === 1 ? 'is' : 'are'} in the cash account, oldest first. This is cash only, not net worth (homes, cars, gold and debts are not in it).
        </div>
      </div>`;
  }

  /* Net worth over time — ONLY the snapshots recorded going forward.
     Never backfilled: an old save starts recording today. */
  const currentNW = computeNetWorthLocal(S);
  /* Past years are the recorded snapshots; the current year is read live, so the last point is the number in the header. */
  const hist = [...(Array.isArray(S.financeHistory) ? S.financeHistory : []).filter(h => h && Number(h.year) < Number(S.year))
    .sort((a, b) => Number(a.year) - Number(b.year)), { year: S.year, age: S.player.age, netWorth: currentNW }];
  let nwHtml = '';
  if (hist.length < 2) {
    nwHtml = `<p class="muted">Net worth recorded from ${hist.length === 1 ? hist[0].year : S.year}, earlier years were not recorded. Your net worth now is <strong class="figs">${esc(formatMoney(currentNW, S.country))}</strong>; a new point is recorded each year you play, and the line will grow from here.</p>`;
  } else {
    const pts = hist.map(h => ({ label: String(h.year), value: Number(h.netWorth) || 0 }));
    nwHtml = `
      <div data-chart="net-worth" data-first-year="${hist[0].year}" data-last-year="${hist[hist.length - 1].year}" data-first-value="${Math.round(pts[0].value)}" data-last-value="${Math.round(pts[pts.length - 1].value)}">
        ${financeLineSvg(S, pts, { color: 'var(--chart-gold)', ariaLabel: 'Net worth over time' })}
        <div class="muted ui-note-sm ui-mt-2">
          Net worth at the end of each year, and now for ${S.year}. Recorded from ${hist[0].year}, earlier years were not recorded.
        </div>
      </div>`;
  }

  /* The month's change in net worth, line by line, against the lines recorded just before the last turn (S.netWorthLastMonth,
     written once in advanceSingleTurn). Every line is a named thing; the total is the same number as the header. */
  {
    const rowStyle = 'display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px dotted var(--line-soft)';
    const subRowStyle = 'display:flex;justify-content:space-between;gap:12px;padding:3px 0 3px 14px;border-bottom:1px dotted var(--line-soft)';
    const signed = (v) => `${v > 0 ? '+' : '-'}${esc(formatMoney(Math.abs(v), S.country))}`;
    /* A LINE TOO SMALL TO READ IS NOISE IN THE LIST, NOT MISSING FROM THE TOTAL. A line prints by name only when its change is at
       least 1,000 and at least a tenth of one percent of net worth; under that it stays inside its component's figure, which prints
       in full. v676y - it used to be swept into one "Everything else" row, so the statement's Companies -24,839 and this block's
       Hawaa Specialty -26,645 read as two answers for one company, with the branch's +1,806 and the tenant deposits' +4,308 folded
       into "Everything else" (+6,182). Both blocks now print the same components, from netWorthChangeBreakdown, with the named
       lines under them, so -26,645 + 1,806 = -24,839 and 19,990 + 4,308 = 24,298 can be added up on the page. */
    const floor = Math.max(1000, Math.abs(Number(currentNW) || 0) * 0.001);
    const change = netWorthChangeBreakdown(S, { floor });
    if (!change.since) {
      nwHtml += `<p class="muted" style="font-size:0.82rem;margin:6px 0 0">The change in net worth, line by line, starts from your next month.</p>`;
    } else {
      const hiddenCount = change.components.reduce((n, c) => n + c.hiddenLines.length, 0);
      /* v676cl - A PARENT AND ITS ONLY CHILD ARE ONE ROW. When a component's whole change is carried by a single line, or by
         lines too small to name, the block printed the component and then the same money again under it: "Cash -27,762" over
         "Cash -27,762", "Owed to you +532,394" over "Money people owe you +532,394", "Savings +68" over "and 2 smaller lines
         +68". A list a player adds up must not offer the same money twice, so a component with nothing to break down prints
         once - as its own line when it has no named line, as the named line when that is all it has. A component with two or
         more parts keeps its total and its parts, because there the parts are the breakdown. */
      const compFigure = (v) => `<span class="figs ${v > 0 ? 'text-good' : 'text-bad'}">${signed(v)}</span>`;
      const compRow = (c) => {
        const named = c.lines || [], hidden = c.hiddenLines || [];
        const hiddenSum = hidden.reduce((n, l) => n + l.d, 0);
        if (!named.length) return `<div style="${rowStyle}"><strong>${esc(c.label)}</strong>${compFigure(c.d)}</div>`;
        if (named.length === 1 && !hidden.length && Math.abs(named[0].d - c.d) < 0.5) {
          return `<div style="${rowStyle}"><strong>${esc(named[0].label)}</strong>${compFigure(c.d)}</div>`;
        }
        return `<div style="${rowStyle}"><strong>${esc(c.label)}</strong>${compFigure(c.d)}</div>`
          + named.map(l => `<div style="${subRowStyle}"><span>${esc(l.label)}</span>${compFigure(l.d)}</div>`).join('')
          /* the small lines are not named, but their money is named as one row, so every component adds up on the page */
          + (hidden.length ? `<div style="${subRowStyle}"><span>and ${hidden.length} smaller line${hidden.length === 1 ? '' : 's'}</span>${compFigure(hiddenSum)}</div>` : '');
      };
      nwHtml += `<div data-chart="net-worth-change" data-since-year="${esc(String(change.since.year))}" data-since-month="${esc(String(change.since.month))}" data-hidden-lines="${hiddenCount}" style="margin-top:10px;font-size:0.86rem">
        <strong>Since ${esc(MONTH_NAMES[(Number(change.since.month) || 1) - 1] || '')} ${esc(String(change.since.year))}</strong>
        <div class="muted" style="font-size:0.82rem;margin:2px 0 4px">Each line is the change since your last month's turn.</div>
        ${change.components.length ? change.components.map(compRow).join('') : '<div class="muted" style="padding:5px 0">No change.</div>'}
        <div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0"><strong>Net worth</strong><span class="figs"><strong>${esc(formatMoney(currentNW, S.country))}</strong>${change.components.length ? `, ${signed(change.total)}` : ''}</span></div>
      </div>`;
    }
  }

  /* (c) Business portfolio income — the v2.11 settlement lines, label
     "Business revenue — {name}", category monthly_settlement. */
  const bizNames = (S.career && Array.isArray(S.career.businesses)) ? S.career.businesses.map(b => b && b.name).filter(Boolean) : [];
  const bizEntries = (Array.isArray(S.ledger) ? S.ledger : []).filter(e =>
    e && typeof e.label === 'string' && e.label.startsWith('Money taken in by the business: ') && (Number(e.delta) || 0) > 0);
  /* v676y - the same stored month totals the money-in/out chart uses, so a closed month's revenue cannot fall out of this chart
     when the cap drops its lines. */
  const bizArchived = financeArchivedEntries(S).filter(e => e.bizRevenue).map(e => entryCurrencyIsCurrent(S, e) ? e : { ...e, delta: entryDelta(S, e) });
  const bizChartEntries = [...bizEntries, ...bizArchived];
  const bizArchivedMonths = new Set(bizArchived.map(e => `${e.year}-${e.month}`)).size;
  let bizHtml = '';
  if (!bizEntries.length) {
    bizHtml = bizNames.length === 0
      ? `<p class="muted">No business yet.</p>`
      : `<p class="muted">${esc(bizNames.join(', '))} has taken in no money yet.</p>`;
  } else {
    const { mode, buckets, truncated } = financeBuckets(bizChartEntries);
    const totalBiz = buckets.reduce((s, b) => s + b.income, 0);
    const bizBuckets = buckets.map(b => ({ ...b, expenses: 0 }));
    bizHtml = `
      <div data-chart="business-income" data-total-revenue="${Math.round(totalBiz)}">
        ${financeGroupedBarSvg(S, bizBuckets, { ariaLabel: 'Business money taken in over time' })}
        <div class="muted ui-note-sm ui-mt-2">
          Business money taken in, ${mode === 'month' ? 'by month' : 'by year'}${truncated ? ' (last 24 years shown)' : ''}, from ${bizEntries.length} recorded business-money taken in lines${bizArchivedMonths ? ` and ${bizArchivedMonths} earlier month${bizArchivedMonths === 1 ? '' : 's'} from ${bizArchivedMonths === 1 ? 'its' : 'their'} stored total${bizArchivedMonths === 1 ? '' : 's'}` : ''} (${esc(bizNames.join(', ') || 'your businesses')}). Total money taken in in the chart: <strong class="figs">${esc(formatMoney(totalBiz, S.country))}</strong>. Costs and tax are already in the money-in / money-out chart above, not here.
        </div>
      </div>`;
  }

  /* v369 — the empty state as an index of what will chart here.
     Design call: with no ledger line at all, four headings each followed by
     "0 transactions · More history needed" said the same thing four times and
     promised four charts that could not exist. The card now opens on one ruled
     index of the four slots (the shape the sub-tab rows already use) with a
     single "More history needed" sentence, and the net worth slot keeps its
     real number because net worth exists before any line does. Tokens only,
     so Dark needs no override. Nothing here invents a figure. */
  const nothingToChart = ledgerCount === 0 && !bizEntries.length && hist.length < 2;
  if (nothingToChart) {
    const slots = [
      ['Money in vs money out', 'from your cash lines'],
      ['Cash balance over time', 'after each line'],
      ['Net worth over time', 'one point a year'],
      ['Business income', 'once a business pays out']
    ];
    return `
    <details class="card tap-section" data-panel="fin-history">
      <summary><span>Money history</span><span class="hud-pill mono">${ledgerCount} transaction${ledgerCount === 1 ? '' : 's'} recorded</span></summary>
      <div class="money-empty">
        <div class="money-empty-kicker">Monthly household statement</div>
        <p class="money-empty-lead">Nothing to chart yet. More history needed: each month adds a line.</p>
        <div class="money-empty-rows">
          ${slots.map(([label, note]) => `<div class="money-empty-row"><span>${label}</span><span>${note}</span></div>`).join('')}
        </div>
        <p class="muted" style="font-size:0.82rem;margin:10px 0 0">Your net worth now is <strong class="figs">${esc(formatMoney(currentNW, S.country))}</strong>, recorded from ${esc(String(S.year))}; earlier years were not recorded. One new point a year.</p>
      </div>
    </details>
  `;
  }

  /* v369 — one line, not two, while the ledger is too thin to draw either cash
     chart: the two slots share the same missing history. */
  const cashSlots = ledgerCount < 2
    ? `<p class="muted">More history needed, money in vs money out and the cash balance line both start once there are a few lines to compare.</p>`
    : `<h4 style="font-family:var(--font-editorial);font-size:1rem;margin:10px 0 6px">Money in and out</h4>
      ${incomeHtml}
      <h4 style="font-family:var(--font-editorial);font-size:1rem;margin:16px 0 6px">Cash over time (cash, not net worth)</h4>
      ${cashHtml}`;

  /* Batch25: history charts are a tap card; the statement above is the
     page, the charts are detail inside. */
  return `
    <details class="card tap-section" data-panel="fin-history">
      <summary><span>Money history</span><span class="hud-pill mono">${ledgerCount} transaction${ledgerCount === 1 ? '' : 's'} recorded</span></summary>
      ${cashSlots}
      <h4 style="font-family:var(--font-editorial);font-size:1rem;margin:16px 0 6px">Net worth over time</h4>
      ${nwHtml}
      <h4 style="font-family:var(--font-editorial);font-size:1rem;margin:16px 0 6px">Business income over time</h4>
      ${bizHtml}
    </details>
  `;
}

function renderLedgerHistoryHtml(S, uiState = {}) {
  const filter = uiState.ledgerFilter || 'all';
  const entries = Array.isArray(S.ledger) ? S.ledger : [];
  const shown = entries.filter(e => {
    if (filter === 'all') return true;
    if (filter === 'in') return e.category !== 'fx' && (Number(e.delta) || 0) > 0;
    if (filter === 'out') return e.category !== 'fx' && (Number(e.delta) || 0) < 0;
    return ledgerGroupOf(e) === filter;
  }).slice(0, 40);
  /* Batch25: money moves fold; a picked filter opens them, and with no
     moves yet the fourteen filter chips are not the page. */
  return `
    <details class="card tap-section" data-panel="fin-moves"${filter !== 'all' ? ' open' : ''}>
      <summary><span>Money moves</span><span class="hud-pill mono">Cash: ${esc(formatMoney(S.money.cash, S.country))} · Savings: ${esc(formatMoney(S.money.savings, S.country))}</span></summary>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
        ${LEDGER_FILTERS.map(f => `
          <button class="btn btn-sm ${filter === f.id ? 'btn-navy' : ''}" data-action="set-ledger-filter" data-filter="${f.id}">${f.label}</button>
        `).join('')}
      </div>
      ${shown.length === 0 ? `
        <p class="muted">No transactions ${filter === 'all' ? 'yet' : 'in this filter'}, every ${currencyUnitWord(S.country)} you earn or spend will appear here, with the balance it left behind.</p>
      ` : `
        <div class="muted">${shown.length} / ${entries.length} transactions</div>
        ${shown.map(e => {
          const d = Number(e.delta) || 0;
          const when = `${MONTH_NAMES[((e.month || 1) - 1) % 12].slice(0, 3)} ${e.year} · Age ${e.age}`;
          return `
            <div class="item-row">
              <div class="item-row-main">
                <strong>${esc(e.label)}</strong>
                <span>${esc(when)} · ${esc(String(e.category || 'general').replace(/_/g, ' '))}${e.account && e.account !== 'cash' ? ` · ${esc(e.account)} account` : ''}</span>
              </div>
              <div style="text-align:right">
                ${e.category === 'fx' ? `<div class="muted" style="font-weight:600">Currency conversion</div>` : `<div class="figs ${d >= 0 ? 'tx-in' : 'tx-out'}" style="font-weight:600">${d >= 0 ? '+' : '−'}${esc(formatMoney(Math.abs(d), e.currency || S.country))}</div>`}
                <div class="muted mono" style="font-size:0.75rem">Balance: ${esc(formatMoney(e.balanceAfter, e.currency || S.country))}</div>
              </div>
            </div>
          `;
        }).join('')}
      `}
    </details>
  `;
}

/* v2.9 (M3) — the Sperrkonto/GIC blocked account was written (study-abroad
   pipeline, Chancenkarte) and read by settlement/net worth, but had no
   screen. Shape from the two write sites: { kind, country, balanceLocal,
   balanceInPlayerLocal, monthlyReleaseLocal }. */
function renderBlockedAccountHtml(S) {
  const ba = S.legal?.blockedAccount;
  if (!ba || !(Number(ba.balanceLocal) > 0)) return '';
  const baCountry = getCountry(ba.country || S.country);
  return `
    <div class="card">
      <div class="section-head">
        <h3>Blocked Account, ${esc(ba.kind || 'Blocked account')}</h3>
        <span class="hud-pill">${esc(baCountry.name)}</span>
      </div>
      <div class="muted ui-mb-2">
        Money held in a blocked account abroad as proof you can support yourself while you study or look for work.
        The bank releases it to you in monthly instalments. It is yours, just not all at once.
      </div>
      <div class="item-row">
        <div class="item-row-main">
          <strong>Balance held: ${esc(formatMoney(ba.balanceLocal, ba.country || S.country))}</strong>
          <span>Monthly release: <strong>${esc(formatMoney(ba.monthlyReleaseLocal, ba.country || S.country))}</strong>, about a year of living money, paid out month by month.</span>
        </div>
      </div>
    </div>
  `;
}

/* v676p - THE MONTH SELECTOR. The slip prints the month that last closed. Closed months are kept by v676o from the push forward,
   so this lets him read one back: the figures are the ones printed then, nothing is rebuilt and nothing is invented for a month
   the store never saw. The control exists only when there is an older month to choose, and the line under it says which months
   are held (once). The net worth block is live, so it is printed on the latest slip only. */
/* the held month the player has chosen to read, or null for the latest (also when the chosen month is no longer held) */
export function pickedHeldStatement(S, uiState) {
  const wanted = String((uiState && uiState.stmtMonth) || '');
  if (!wanted) return null;
  const latest = computeMonthlyStatement(S);
  const key = (x) => `${x.month}/${x.year}`;
  return heldStatements(S).find(x => key(x) === wanted && key(x) !== key(latest)) || null;
}

export function renderStatementWithHistoryHtml(S, uiState) {
  const latest = computeMonthlyStatement(S);
  const key = (x) => `${x.month}/${x.year}`;
  const idx = (x) => x.year * 12 + x.month;
  const older = heldStatements(S).filter(x => key(x) !== key(latest)).sort((a, b) => idx(b) - idx(a));
  const wanted = String((uiState && uiState.stmtMonth) || '');
  const picked = wanted ? older.find(x => key(x) === wanted) : null; /* a month no longer held falls back to the latest */
  const heldLine = `<p class="muted" id="stmt-held" style="margin:6px 0 8px">${esc(describeHeldMonths(S))}</p>`;
  const select = older.length
    ? `<div class="catalog-filter-bar"><select class="filter-select" data-filter="stmtMonth" aria-label="Statement month">
        <option value="" ${picked ? '' : 'selected'}>${esc(key(latest))} (latest)</option>
        ${older.map(x => `<option value="${esc(key(x))}" ${picked && key(picked) === key(x) ? 'selected' : ''}>${esc(key(x))}</option>`).join('')}
      </select></div>`
    : '';
  const slip = picked ? renderMonthlyStatementHtml(S, picked, { held: true }) : renderMonthlyStatementHtml(S, latest);
  return select + heldLine + slip;
}

export function renderFinanceTabHtml(S, uiState = {}) {
  ensureExtendedState(S);
  recordFinanceHistorySnapshot(S); // v2.13 W4: one net-worth snapshot per year, recorded on render
  /* A child has pocket money, not bank contracts: deposits, cards, loans
     and gold are adult choices, so a minor only gets the cashflow page. */
  const minorFin = S.player.age < 18;
  const sub = minorFin ? 'cashflow' : (uiState.finSub || 'cashflow');
  const nav = renderSubtabs('finance', (minorFin ? [{ id: 'cashflow', label: 'Your money' }] : [
    { id: 'cashflow', label: ['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase()) ? 'Money in and out & Zakat' : 'Money in and out' },
    { id: 'banks', label: 'Banks, deposits and loans' },
    { id: 'cards', label: `${bnplExists(S) ? 'Credit cards and instalments' : 'Credit Cards'} (${S.creditCards.length})` },
    /* v2.28 GAME DESIGN (mine, unsourced): Hawala wording only in Arab markets */
    { id: 'markets', label: isArabMarket(S.country) ? 'Gold, stocks & hawala' : 'Gold, stocks & money sent home' }
  ]), sub);

  const cObj = getCountry(S.country);
  const finBanner = renderEditorialBannerHtml(pickDynamicBanner(S, 'finance', sub), (['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase()) ? 'Money, banks & zakat' : 'Money & banks'));
  if (sub === 'banks') return finBanner + nav + renderFamilyLedgerCardHtml(S) + renderBanksSubtabHtml(S, cObj);
  if (sub === 'cards') return finBanner + nav + renderCardsAndBnplSubtabHtml(S, cObj);
  if (sub === 'markets') return finBanner + nav + renderMarketsAndGoldSubtabHtml(S, cObj);

  const infPct = inflationRate(S.country, S.year);
  const zakat = computeZakatDueLocal(S);
  /* v676r - a past month shows only what belongs to it: the live lines about last month's businesses, the pocket money and the
     living-standard and support controls are about now, and a control that changes the future must not sit under June. */
  const pastMonth = !!pickedHeldStatement(S, uiState);

  return `
    ${finBanner}
    ${nav}
    ${renderFamilyLedgerCardHtml(S)}
    ${divorceSummaryHtml(S)}
    ${S.housing.mode==='parents'&&S.player.age>=24&&(S.people[S.relations.fatherId]?.alive||S.people[S.relations.motherId]?.alive)?`<div class="card"><strong>What you pay your parents to live at home</strong><p>${esc(formatMoney(eraLocalCost(cObj.monthlyBasket2026.rentModest*.35,S.country,S.year),S.country))}/mo</p></div>`:''}
    <details class="card card-elevated tap-section" data-panel="fin-statement">
      <summary><span>${icon('finance', 18)} Monthly statement and rising prices (${esc(cObj.name)})</span>
        <span class="hud-pill mono">${infPct < -0.05 ? `Prices falling ${Math.abs(infPct).toFixed(1)}% a year` : infPct <= 0.05 ? 'Prices flat this year' : `Prices rising ${infPct.toFixed(1)}% a year`}</span>
      </summary>
      ${renderStatementWithHistoryHtml(S, uiState)}
      ${pastMonth ? '' : (() => {
        /* v2.18 W2 — the Finance tab states each business's last-month
           net from businessLastMonthNet, the one source of truth the
           business card and the Timeline read too. Before this the
           tab showed revenue, costs and tax on separate lines and
           never stated the net, so the three screens could not be
           compared at all. */
        const bizNet = businessesLastMonthNet(S);
        if (!bizNet.perBusiness.length) return '';
        if (!bizNet.settledCount) return `<div class="muted ui-mt-2">Your businesses have no settled month yet. The first profit-and-loss lands at the end of this month.</div>`;
        return `<div class="muted ui-mt-2">Businesses last month: ${bizNet.perBusiness.filter(b => b.hasPL).map(b => `${esc(b.name)} net <strong class="figs ui-nowrap" data-biz-net="${b.net}" data-biz-name="${esc(b.name)}">${esc(bookMoneyText(S, b.net, b.book))}</strong>`).join(' · ')}</div>`;
      })()}
      ${(!pastMonth && S.player.age < 18) ? `
        <div class="muted ui-note ui-mt-2">
          ${(() => {
            const pm = childPocketMoneyMonthly(S);
            return pm > 0
              ? `Pocket money: <strong>${esc(formatMoney(pm, S.country))} a month</strong> from your parents, paid once a year. They still cover home, food and school.`
              : `No pocket money now (under 6, or no parent alive). Home, food and school are still covered.`;
          })()}
        </div>
      ` : ''}
      ${(!pastMonth && S.player.age >= 18) ? `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          <span class="muted" style="font-size:0.8rem;flex:0 0 100%">Lifestyle Standard:</span>
          ${[['frugal', 'Careful'], ['comfortable', 'Comfortable'], ['generous', 'Generous'], ['lavish', 'Big spending']].map(([m, label]) => `
            <button class="btn btn-sm ${S.money.lifestyleMode === m ? 'btn-navy' : ''}" data-action="set-lifestyle" data-mode="${m}">${label}</button>
          `).join('')}
        </div>
        <div class="muted" style="font-size:0.8rem;margin-top:2px">About <strong>${esc(aboutMoney(livingBasketPreview(S, S.money.lifestyleMode), S.country))}/mo</strong> to live this way.${(() => { const bd = livingBasketBreakdown(S, S.money.lifestyleMode); return bd.delta ? ` This month about ${esc(aboutMoney(Math.abs(bd.delta), S.country))} ${bd.delta > 0 ? 'more' : 'less'}.` : ''; })()}<details><summary>Other choices <span class="muted">about ${esc(aboutMoney(livingBasketPreview(S, 'frugal'), S.country))}–${esc(aboutMoney(livingBasketPreview(S, 'lavish'), S.country))} a month</span></summary>Careful about ${esc(aboutMoney(livingBasketPreview(S, 'frugal'), S.country))} · big spending about ${esc(aboutMoney(livingBasketPreview(S, 'lavish'), S.country))}. The statement above shows last month's settled numbers; a new choice starts next month.</details></div>
        ${(() => { const cc = childcareMonthlyCost(S); if (!(cc.total > 0)) return ''; return `<div class="muted" style="font-size:0.8rem;margin-top:2px">Nursery / childcare: <strong>${esc(formatMoney(cc.total, S.country))}/mo</strong> for ${cc.kids} child${cc.kids > 1 ? 'ren' : ''} under 6 (${esc(formatMoney(cc.per, S.country))} each, ${esc(cc.sourceNote)}). Charged because you work and there is no stay-at-home parent at home.</div>`; })()}
        ${/* Support for parents needs a living parent to send it to. It stays visible while a remittance is actually running so it can always be cancelled. */ ((['wealthy', 'very_wealthy'].includes(S.familyTier) || ![S.relations.fatherId, S.relations.motherId].some(id => id && S.people[id]?.alive)) && !(S.money.remittanceMonthlyLocal > 0)) ? '' : `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px">
          <span class="muted" style="font-size:0.8rem;flex:0 0 100%">Monthly support you send your parents (a fixed amount each month):</span>
          ${[0, 0.5, 1.2].map(mult => {
            const amt = mult === 0 ? 0 : eraLocalCost(cObj.monthlyBasket2026.foodAdult * mult, S.country, S.year);
            return `<button class="btn btn-sm ${Math.abs(S.money.remittanceMonthlyLocal - amt) < 5 ? 'btn-navy' : ''}" data-action="set-remit" data-amt="${amt}">${mult === 0 ? 'None' : `${formatMoney(amt, S.country)}/mo`}</button>`;
          }).join('')}
        </div>`}
      ` : ''}
    </details>

    ${/* P4 - a tenant's rent debt is not a personal loan: it gets its own card, and the player can clear it. */ ''}
    ${(() => {
      /* v676cv - THE MONEY OWED IS ON FINANCE IN EVERY MONTH, NOT ONLY ONCE A RECEIVABLE RECORD EXISTS. This card listed receivable
         records, and a tenancy's arrears only become one when a settled month moves them there: in the opening month, and for any
         tenancy whose figure has not been adopted, Finance printed no card at all while People and Real Estate both showed the debt
         (his May 1998 save: Sophie 536,702 and Karim 446,698 owed, and no receivable records at all). The list is built from the one
         reader now - every tenancy that owes something, plus the debts that outlived their tenancy - so no month can hide money the
         player is owed. */
      const rows = [];
      for (const prop of (S.housing?.properties || [])) {
        const tt = prop.landlord && prop.landlord.tenant;
        if (!tt) continue;
        const owed = tenantArrearsLocal(S, prop, tt);
        if (!(owed > 0)) continue;
        rows.push({ personId: tt.personId, prop, t: tt, owed, rec: tenancyArrearsReceivable(S, prop, tt) });
      }
      for (const l of (S.money.personalReceivables || [])) {
        if (!l || l.status !== 'open' || !String(l.id).startsWith('receivable_prop_') || !(Number(l.balance) > 0)) continue;
        const prop = (S.housing?.properties || []).find(p => p.id === l.propId);
        const live = !!(prop && prop.landlord && prop.landlord.tenant && prop.landlord.tenant.personId === l.personId);
        if (live) continue;
        rows.push({ personId: l.personId, prop, t: null, owed: Math.round(Number(l.balance) || 0), rec: l });
      }
      if (!rows.length) return '';
      /* A LIVE TENANCY'S DEBT IS PAID DOWN BY THE MONTH, NOT BY ASKING: the settle collects a slice while the tenant works, so the
         card says what is being collected instead of offering a request the tick has already made. A former tenant's debt keeps the
         request button, because nothing collects it automatically. */
      return '<div class="card"><h3>Rent Owed to You</h3>' + rows.map(r => {
        const name = esc((S.people[r.personId] || {}).firstName || (r.t ? 'A tenant' : 'A former tenant'));
        const where = r.prop ? ' at ' + esc(r.prop.name || 'your property') : '';
        const how = r.t ? (() => {
          const pace = tenancyArrearsPaceLocal(S, r.prop, r.t);
          const tail = ' It enters your net worth when the rental contract ends.';
          if (pace && pace.payingLocal > 0) return '<span class="muted">Pays ' + esc(formatMoney(pace.payingLocal, S.country)) + ' a month off it while they work.' + tail + '</span>';
          if (pace && pace.waiting === 'work') return '<span class="muted">The balance waits until they work again.' + tail + '</span>';
          if (pace) return '<span class="muted">The balance waits until the rent comes in.' + tail + '</span>';
          return '<span class="muted">' + tail.trim() + '</span>';
        })() : '<button class="btn btn-sm" data-action="collect-personal-loan" data-id="' + esc(r.rec ? r.rec.id : '') + '">Request repayment</button>';
        /* v676dg - THE ROW SAYS WHERE THE DEPOSIT WENT. A tenant's deposit pays the rent owed first, so the debt on this card is what
           was left after it: on his save Sophie owed 536,702, the 4,308 deposit came off it, and the row read 532,394 with no word
           about the 4,308. Letting her go raised his net worth by 536,702 (the debt plus the deposit liability leaving), and writing
           the debt off took 532,394 out, so a player adding up the screen found two figures for one debt. The figures do not change;
           the row names both and says the deposit came off. */
        const keptLocal = Math.max(0, Math.round(Number(r.prop && r.prop.landlord && r.prop.landlord.deposit && r.prop.landlord.deposit.arrearsKeptLocal) || 0));
        /* v676dh - AND HOW THE DEPOSIT WAS SET. It is a month's rent at the rate the tenancy was signed at and it is not raised when
           the rent rises (his save: 4,308 against a rent now at 11,643), which is why it covers only part of the debt. The row says
           it, so the two figures do not look like two answers to one question. */
        const depMonths = Math.max(1, Math.round(Number(r.prop && r.prop.landlord && r.prop.landlord.deposit && r.prop.landlord.deposit.months) || 1));
        /* v676dp - the signing rent is named when the save holds it and said to be unrecorded when it does not: dividing the deposit by
           its months would invent a rent, and "not topped up since" claims a history this save does not have. */
        const depSignedRent = Math.max(0, Math.round(Number(r.prop && r.prop.landlord && r.prop.landlord.deposit && r.prop.landlord.deposit.rentAtSigningLocal) || 0));
        const depWords = depSignedRent > 0
          ? (depMonths === 1 ? 'a month\'s rent at the ' + esc(formatMoney(depSignedRent, S.country)) + ' it was signed at' : depMonths + ' months\' rent at the ' + esc(formatMoney(depSignedRent, S.country)) + ' it was signed at')
          : (depMonths === 1 ? 'one month, taken against a rent that was never recorded' : depMonths + ' months, taken against a rent that was never recorded');
        const keptClause = keptLocal > 0 ? 'The ' + esc(formatMoney(keptLocal, S.country)) + ' deposit you held (' + depWords + ') came off it, from ' + esc(formatMoney(r.owed + keptLocal, S.country)) + '.' : '';
        const countedLine = r.t || !r.rec ? '' : 'Counted in your net worth: ' + esc(formatMoney(receivableCountedLocal(S, r.rec), r.rec.country)) + (receivableCountedLocal(S, r.rec) < r.owed ? '. You can only collect what they actually have.' : '');
        /* v676df - EVERY OPEN RENT DEBT ON THIS CARD CAN BE WRITTEN OFF. The button used to need a receivable record, which a tenancy
           only gets when a settled month adopts its arrears, so a debt the card was printing (an eviction in progress, an opening
           month) carried the money and no control over it. A live tenancy's button names the property and the record is made at the
           press; a former tenant's names the record, as before. */
        const wo = r.rec ? ' <button class="btn btn-sm" data-action="write-off-tenant-debt" data-id="' + esc(r.rec.id) + '">Give up on it</button>'
          : (r.t && r.prop ? ' <button class="btn btn-sm" data-action="write-off-rent-debt" data-prop="' + esc(r.prop.id) + '">Give up on it</button>' : '');
        /* v676dk - ONE FACT A LINE. The row ran three separate facts together with middle dots - what is owed, where the deposit
           went, what net worth counts - which the play tester reads as slop: a player cannot tell which figure answers which
           question. Each fact now has its own line and the figures keep their words. */
        const howLine = r.t && how ? '<span class="ui-block">' + how + '</span>' : '';
        const requestBtn = r.t ? '' : '<button class="btn btn-sm" data-action="collect-personal-loan" data-id="' + esc(r.rec ? r.rec.id : '') + '">Request repayment</button>';
        return '<div class="item-row"><div class="item-row-main"><strong>' + name + '</strong>' + where
          + '<span class="ui-block">Owed ' + esc(formatMoney(r.owed, S.country)) + ' in rent</span>'
          + (keptClause ? '<span class="ui-block">' + keptClause + '</span>' : '')
          + howLine
          + (countedLine ? '<span class="ui-block">' + countedLine + '</span>' : '')
          + '</div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + requestBtn + wo + '</div></div>';
      }).join('') + '</div>';
    })()}
    ${(S.money.personalReceivables||[]).some(l=>l.status==='open'&&!String(l.id).startsWith('receivable_prop_'))?'<div class="card"><h3>Personal Loans You Funded</h3>'+(S.money.personalReceivables||[]).filter(l=>l.status==='open'&&!String(l.id).startsWith('receivable_prop_')).map(l=>'<div class="item-row"><span>'+esc(S.people[l.personId]?.firstName||'Borrower')+' · Owed '+esc(formatMoney(l.balance,l.country))+' · Due '+Math.floor((l.dueAt-1)/12)+'/'+((l.dueAt-1)%12+1)+' · Actual available savings limit collection.</span><button class="btn btn-sm" data-action="collect-personal-loan" data-id="'+esc(l.id)+'">Request repayment</button></div>').join('')+'</div>':''}
    ${(S.money.personalReceivables||[]).some(l=>l.status==='written_off')?'<div class="card"><h3>Loans you gave up on</h3>'+(S.money.personalReceivables||[]).filter(l=>l.status==='written_off').map(l=>'<p>'+esc(S.people[l.personId]?.firstName||'Borrower')+' · '+esc(formatMoney(l.writtenOff,l.country))+' · '+esc(l.reason)+'</p>').join('')+'</div>':''}
    ${renderBlockedAccountHtml(S)}
    ${renderFinanceChartsHtml(S)}
    ${/* v2.15 W4, the world & markets panel: market state, rates, history. */ renderWorldMarketPanelHtml(S)}
    ${renderLedgerHistoryHtml(S, uiState)}

    ${S.player.age >= 18 ? `
      ${/* v2.26, the Zakat card itself is Muslim-only, not only its amounts */ ['muslim','islam'].includes(String(S.player.religion || '').toLowerCase()) ? `
      <details class="card tap-section" data-panel="fin-zakat">
        <summary><span>Zakat</span><span class="hud-pill mono">${S.credentials.zakatLastYearPaid === S.year ? `Paid for ${S.year}` : zakat.eligible ? `Due: ${esc(formatMoney(zakat.due, S.country))}` : `Nisab: about ${esc(aboutMoney(zakat.nisabLocal, S.country))}`}</span></summary>
        <div class="item-row">
          <div class="item-row-main">
            <strong>${S.credentials.zakatLastYearPaid === S.year ? `✓ Zakat paid for ${S.year}` : zakat.eligible ? `Zakat due: ${formatMoney(zakat.due, S.country)}` : 'Your wealth is under the Nisab line (85g of 24K gold)'}</strong>
            <span><span title="Estimate from cash, savings, gold and investments." aria-label="Information">ⓘ</span></span>
          </div>
          <button class="btn btn-primary btn-sm" data-action="pay-zakat" ${(zakat.eligible && S.credentials.zakatLastYearPaid !== S.year && S.money.cash >= zakat.due) ? '' : 'disabled'}>
            ${S.credentials.zakatLastYearPaid === S.year ? 'Paid' : 'Pay Zakat'}
          </button>
          ${(zakat.eligible && S.credentials.zakatLastYearPaid !== S.year && S.money.cash < zakat.due) ? lockReason('Not enough cash to pay Zakat', `Need ${formatMoney(Math.round(zakat.due - S.money.cash), S.country)} more`) : !zakat.eligible && S.credentials.zakatLastYearPaid !== S.year ? lockReason('Under the Nisab line', 'Zakat is due only once your wealth passes 85g of 24K gold') : ''}
        </div>
      </details>
      ` : ''}

      <details class="card tap-section" data-panel="fin-circle">
        <summary><span>${/* v2.29 copy: avoid 'Savings Circle: Rotating Savings Circle' duplication abroad */ isArabMarket(S.country) ? `10-month ${savingsCircleWord(S.country)}` : `10-month ${savingsCircleWord(S.country)}`}</span><span class="hud-pill">${S.gamiya?.active ? `Month ${S.gamiya.currentMonth}/10` : 'One big payment, no interest'}</span></summary>
        ${/* v401 DESIGN CALL (mine): the circle's state sits in one cream card, same words and buttons. */ ''}
        <div class="exam-card" style="margin:10px 0;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;color:#141413;padding:12px 14px;box-sizing:border-box;max-width:100%">
        ${S.gamiya?.active ? `
          <div class="muted">
            <strong>${esc(S.gamiya.name)}</strong> · You pay: <strong class="figs">${esc(formatMoney(S.gamiya.monthlyContribution, S.country))}/mo</strong> ·
            Pot in all: <strong class="figs text-good">${esc(formatMoney(S.gamiya.potTotal, S.country))}</strong> (${S.gamiya.receivedPot ? '✓ Pot collected' : `You take it in month ${S.gamiya.slotMonth}`}) · Paid so far ${esc(formatMoney(S.gamiya.paidTotal||0,S.country))} · Still to pay ${esc(formatMoney(S.gamiya.arrears||0,S.country))}. Missed shares stay as a debt when it ends.
          </div>
        ` : `
          <p class="muted ui-mb-2">Ten people you know pay in every month, and each takes the pot once, in turn. Take an <strong>early month</strong> if you need the money soon${S.country === 'egy' ? ', for a shabka or a deposit' : ', for a deposit or a big purchase'}. Take a <strong>late month</strong> if you can wait.</p>
          <div class="ui-cluster">
            ${/* Batch12: joining takes the first share at once; a circle the
                 cash cannot start is locked with the figure, per tier. */''}
            ${[['standard','early','btn-primary'],['wedding','early',''],['property','early',''],['wedding','late','']].map(([tier,slot,cls]) => {
              const monthly = gamiyaQuote(S, tier, slot).monthly;
              const short = Math.round(monthly - S.money.cash);
              const label = slot === 'late' ? 'Patient saver, late month' : savingsCircleTierName(S.country, tier);
              return `<button class="btn btn-sm ${cls}" data-action="join-gamiya" data-tier="${tier}" data-slot="${slot}" ${short > 0 ? 'disabled' : ''}>${label} · ${esc(gamiyaButtonFigures(S, tier, slot))}</button>${short > 0 ? lockReason('First share is paid when you join', `Need ${esc(formatMoney(short, S.country))} more`) : ''}`;
            }).join('')}
          </div>
        `}
        </div>
      </details>

      ${/* v2.27 GAME DESIGN (mine, unsourced): Wasiyyah/Sadaqah wording only for Muslim players in Sharia-explainer countries */ ''}
      <details class="card tap-section" data-panel="fin-insurance-will">
        <summary><span>Insurance Policies &amp; Estate Will${['egy', 'sau', 'uae', 'tur', 'mys'].includes(S.country) && S.player.religion === 'muslim' ? ' / Wasiyyah' : ''}</span>
          <span class="hud-pill">${S.willPlan?.draftedYear ? `Will signed (${S.willPlan.charityPct}% ${['egy', 'sau', 'uae', 'tur', 'mys'].includes(S.country) && S.player.religion === 'muslim' ? 'Sadaqah' : 'Charity'})` : 'The law decides, for now'}</span>
        </summary>
        <div class="muted ui-mb-2">Covers a hospital stay or a road accident, and damage when a pipe bursts.</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
          ${(() => { const prem = insurancePremiumLocal(S, 'health'); const short = !S.insurance?.health && S.money.cash < prem;
            return `<button class="btn btn-sm ${S.insurance?.health ? 'btn-navy' : ''}" data-action="toggle-insurance" data-key="health" ${short ? 'disabled' : ''}>
            ${S.insurance?.health ? '✓ Private health cover' : '+ Private health cover'} (${esc(formatMoney(prem, S.country))}/mo)
          </button>${short ? lockReason('Not enough cash to start this cover', `It costs ${esc(formatMoney(prem, S.country))} a month. ${esc(cashHoldWords(S.money.cash, S.country, true))}`) : ''}`; })()}
          ${(() => { /* v325 — per-tier car cover with the real per-country
             legality table; premium quoted live from the household's actual
             cars (tier rate x current value x class risk). */ const _tier = getAutoInsuranceTier(S); const _law = carInsuranceLaw(S.country, S.year); const _prem = monthlyAutoInsurancePremium(S); if (S.cars.length === 0) return `
          <div class="ui-mb-3"><strong>Car insurance:</strong> choose your cover now, before your first car. The premium starts when you own a car, and where cover is compulsory the sale needs a policy first.</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
            ${Object.entries(CAR_INSURANCE_TIERS).map(([key, t]) => `<button class="btn btn-sm ${_tier === key ? 'btn-navy' : ''}" data-action="set-auto-insurance" data-tier="${key}" ${_tier === key ? 'disabled' : ''}>${t.mult === 0 ? '' : `${(t.mult * 100).toFixed(1)}%/yr · `}${esc(t.label)}${key === 'none' && _law.mandatory ? ' ⚠ illegal here' : ''}</button>`).join('')}
          </div>`; return `
          <div class="ui-mb-2"><strong>Car insurance:</strong> ${esc(CAR_INSURANCE_TIERS[_tier].label)}${_prem > 0 ? `, <strong class="figs">${esc(formatMoney(_prem, S.country))}</strong>/mo for ${S.cars.length} car${S.cars.length > 1 ? 's' : ''}` : S.cars.length === 0 ? ', no cars yet' : ''}
            <span class="muted">${S.cars.length === 0 ? '' : '· '}${S.cars.length === 0 ? '' : _law.mandatory ? `<span title="Why: ${esc(_law.note)}">${esc(carInsuranceLawSentence(S.country))}</span>` : `No insurance mandate in ${esc(countryNameInSentence(S.country))} in ${S.year}.`}</span></div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
            ${Object.entries(CAR_INSURANCE_TIERS).map(([key, t]) => `<button class="btn btn-sm ${_tier === key ? 'btn-navy' : ''}" data-action="set-auto-insurance" data-tier="${key}" ${_tier === key ? 'disabled' : ''}>${t.mult === 0 ? '' : `${(t.mult * 100).toFixed(1)}%/yr · `}${esc(t.label)}${key === 'none' && _law.mandatory ? ' ⚠ illegal here' : ''}</button>`).join('')}
          </div>`; })()}
          ${/* Batch13: home cover is per home now, on the Real Estate tab; no flat toggle beside it. */
            (S.housing.properties || []).length
              ? (() => { const homes = allLettableHomes(S).filter(p => p && !p.ruralCabin);
                  const prem = homes.reduce((n, p) => n + propertyChargesForMonth(S, p).premiumLocal, 0);
                  /* Batch21: the money side of a claim is on Finance too —
                     what is waiting to be paid back on open damage, and
                     what insurance has paid out so far, in plain words. */
                  const waiting = homes.flatMap(p => (p.landlord?.damage || [])
                    .filter(d => d.status === 'open')
                    .map(d => ({ home: p, d, claim: insuranceClaimFor(S, p, d) })))
                    .filter(x => x.claim > 0);
                  const waitingTotal = waiting.reduce((n, x) => n + x.claim, 0);
                  const paidOut = homes.reduce((n, p) => n
                    + (normalizePropertyInsurance(S, p).claims || [])
                      .reduce((m, c) => m + (Number(c.paidLocal) || 0), 0), 0);
                  return `<div class="ui-mb-2"><strong>Home insurance:</strong> ${prem > 0 ? `<strong class="figs">${esc(formatMoney(prem, S.country))}</strong>/mo on homes you own` : 'none on homes you own'}.${waitingTotal > 0 ? ` <strong>Claim waiting: insurance pays ${esc(formatMoney(waitingTotal, S.country))} back</strong> when you fix ${esc(waiting.map(x => `${x.d.label.toLowerCase()} at ${x.home.name}`).join(', '))} properly.` : ''}${paidOut > 0 ? ` Insurance has paid out ${esc(formatMoney(paidOut, S.country))} so far.` : ''} <span class="muted">Choose cover for each home, and fix damage, on the Real Estate tab, under Tax and insurance on homes you own.</span></div>`; })()
              : (() => { const prem = insurancePremiumLocal(S, 'home'); const short = !S.insurance?.home && S.money.cash < prem;
                  return `<button class="btn btn-sm ${S.insurance?.home ? 'btn-navy' : ''}" data-action="toggle-insurance" data-key="home" ${short ? 'disabled' : ''}>
            ${S.insurance?.home ? '✓ Home and plumbing cover' : '+ Home and plumbing cover'} (${esc(formatMoney(prem, S.country))}/mo)
          </button>${short ? lockReason('Not enough cash to start this cover', `It costs ${esc(formatMoney(prem, S.country))} a month. ${esc(cashHoldWords(S.money.cash, S.country, true))}`) : ''}`; })()}
        </div>
        <div style="border-top:1px dashed var(--line-soft);padding-top:8px">
          <div class="muted ui-mb-2">
            <strong>Estate:</strong> ${['egy', 'sau', 'uae', 'tur', 'mys'].includes(S.country) && S.player.religion === 'muslim'
              ? 'Sharia Al-Fara\'id: shares set by law (2:1 male/female, spouse 1/8). Up to 1/3 to charity (Wasiyyah / Sadaqah Jariyah).'
              : S.country === 'gbr'
              ? 'UK, simple rules: 40% tax over 325,000 GBP (scaled to the year). Spouse keeps 1/8; children share the rest equally. Company choices use simple rules too.'
              : 'Simple rules: spouse keeps 1/8; children share the rest equally, after charity.'}
          </div>
          <div class="ui-cluster">
            ${[0, 10, 25, 33].map(pct => `
              <button class="btn btn-sm ${(S.willPlan?.charityPct || 0) === pct ? 'btn-navy' : ''}" data-action="set-will" data-pct="${pct}">
                ${pct === 0 ? 'All to family (0% charity)' : (['egy', 'sau', 'uae', 'tur', 'mys'].includes(S.country) && S.player.religion === 'muslim' ? `${pct}% Sadaqah / Charity` : `${pct}% Charity`)}
              </button>
            `).join('')}
          </div>
          ${renderWillHeirSection(S, minorCustodyNoteHtml(S))}${renderEstateRecord(S)}${renderCompanyTrusts(S)}${renderNpcCompanyEstates(S)}${renderEstateReviews(S)}${renderNpcCompanyControls(S)}
        </div>
      </details>
    ` : ''}
  `;
}

/* W360 THE PASSBOOK (design calls, mine, unsourced): the Bank & Debt subtab
   opens as a passbook - a leather cover with the bank's name and the holder's
   own name, then a printed ledger of what the bank holds and what it is owed.
   Every figure is read from the save (cash, savings, certificates, loans);
   nothing is estimated, projected or invented, and no account number is
   printed because the game has none. The pages below the cover are the same
   account rows and the same actions as before - the passbook is a frame, not
   a rewrite. */
export function renderBankPassbookHeaderHtml(S) {
  const certTotal = (S?.money?.certificates || []).reduce((a, c) => a + (Number(c.principal) || 0), 0);
  const rows = [
    { label: (S?.money?.cash || 0) < 0 ? 'Cash below zero' : 'Cash in hand', value: Math.abs(S?.money?.cash || 0) },
    /* v223 the savings balance prints on the savings card and the loan figure under Loans; the passbook keeps what neither
       shows: cash, certificates and the movements. A figure printed twice on one screen is the repeat we cut. */
    ...((S?.money?.certificates || []).length ? [{ label: `Bank certificates (${S.money.certificates.length})`, value: certTotal }] : [])
  ];
  const dep = Number(S?.money?.savingsDepositsTotal) || 0;
  const wd = Number(S?.money?.savingsWithdrawalsTotal) || 0;
  const intr = Number(S?.money?.savingsInterestTotal) || 0;
  const posted = [];
  if (dep > 0) posted.push(`Deposits <strong class="figs">+${esc(formatMoney(dep, S.country))}</strong>`);
  if (intr > 0) posted.push(`Interest earned <strong class="figs">+${esc(formatMoney(intr, S.country))}</strong>`);
  if (wd > 0) posted.push(`Withdrawals <strong class="figs">−${esc(formatMoney(wd, S.country))}</strong>`);
  /* THE PASSBOOK ADDS UP TO THE BALANCE. It printed "Savings account 3,100 EGP" over a movements line of "+515 interest",
     and nothing on the page said where the other 2,585 came from. The balance the account already held when the record
     began is printed as its own line, so the ledger reaches the balance the cover prints. */
  const explained = Math.round(dep + intr - wd);
  const openingSavings = Math.round((Number(S?.money?.savings) || 0) - explained);
  if (posted.length && openingSavings > 0) posted.unshift(`In the account before this record began <strong class="figs">${esc(formatMoney(openingSavings, S.country))}</strong>`);
  const postedLine = posted.length
    ? posted.join(' · ')
    : (S?.money?.savings > 0
      ? 'No movements posted since this record began. The savings balance was already here.'
      : 'No movements posted yet.');
  return `
    <div class="pbk-book">
      <div class="pbk-cover">
        <span class="pbk-kicker">Passbook</span>
        <span class="pbk-bank">${esc(S?.money?.bankName || 'National Bank')}</span>
        <span class="pbk-holder">${esc(S?.player?.fullName || 'Account holder')}</span>
        <span class="pbk-meta">${esc(cityLabel(S?.city, S?.country))}${S?.city ? ' · ' : ''}${esc(S?.year ? String(S.year) : '')}</span>
      </div>
      <div class="pbk-pages">
        <table class="pbk-ledger">
          <tbody>
            ${rows.map(r => `<tr><th scope="row">${esc(r.label)}</th><td class="figs${r.owed && r.value > 0 ? ' pbk-owed' : ''}">${esc(formatMoney(r.value, S.country))}</td></tr>`).join('')}
          </tbody>
        </table>
        <p class="pbk-posted">${postedLine}</p>
      </div>
    </div>
  `;
}

function renderBanksSubtabHtml(S, cObj) {
  const rates = eraDepositRates(S.country, S.year);
  const banksHere = getBanksFor(S.country, S.year); /* Phase 6: era-gated, no USA fallback */
  const cdsHere = V1_CERTIFICATES[S.country] || [];
  const loansHere = V1_LOAN_PRODUCTS[S.country] || [];
  const staffTerms = staffLoanTerms(S);

  return `
    ${renderBankPassbookHeaderHtml(S)}
    <div class="pbk-pages-body">
    <div class="card card-elevated">
      <div class="section-head">
        <h3>Deposits &amp; Certificates</h3>
        <span class="hud-pill mono">Credit Score: ${creditScore(S)}</span>
      </div>
      <details class="tap-section" data-panel="fin-bank-list"><summary><span>Your bank</span><span class="hud-pill">${esc(S.money.bankName || 'none picked')} · ${(bankEffectiveSavingsRate(S, banksHere.find(b => b.name === S.money.bankName) || null) * 100).toFixed(2)}% a year · tap to switch</span></summary>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
        ${banksHere.slice(0, 6).map(b => `
          <button class="btn btn-sm ${S.money.bankName === b.name ? 'btn-navy' : ''}" data-action="switch-bank" data-name="${esc(b.name)}">${esc(b.name)} · ${(bankEffectiveSavingsRate(S, b) * 100).toFixed(2)}%</button>
        `).join('')}
      </div></details>
${/* v404 BANK CARDS. DESIGN CALLS (mine, disclosed): the savings, certificate and loan rows were plain item-rows; they are
       now cream paper cards in the same language as the job and listing cards. Every figure, rate, fee and sentence below is the
       engine's own, moved into the card layout unchanged. Chips are status from real state: EARNING/EMPTY from the savings
       balance, CAN LOCK/NEED CASH from cash versus the lock amount, OPEN/LOCKED from personalLoanGates. */''}
    ${examCardHtml({
      title: 'Savings Account',
      facts: 'used first if a bill would leave your cash short',
      figs: [['APY', `${(bankEffectiveSavingsRate(S, banksHere.find(b => b.name === S.money.bankName) || null) * 100).toFixed(2)}%`], ['BALANCE', esc(formatMoney(S.money.savings, S.country))]],
      chip: S.money.savings > 0 ? ['#2F6B4F', 'EARNING'] : ['#8A857A', 'EMPTY'],
      note: `<details class="bank-cause"><summary>Why this rate</summary>${savingsRateCauseRows(S).map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}</details>
      ${(() => {
        const dep = Number(S.money.savingsDepositsTotal) || 0;
        const wd = Number(S.money.savingsWithdrawalsTotal) || 0;
        const intr = Number(S.money.savingsInterestTotal) || 0;
        if (dep === 0 && wd === 0 && intr === 0) {
          return S.money.savings > 0
            ? `<span class="muted">Saved before this record began.</span>`
            : `<span class="muted">Where it came from: nothing saved here yet. Move cash in with Deposit below. It comes from your pocket money, gifts and earnings.</span>`;
        }
        /* v223 - ZERO LEGS PRINT NOTHING. The line read "0 EGP you moved here + 643 EGP interest earned − 0 EGP
           withdrawn", and when its only non-zero fact was the interest the passbook header already prints,
           it repeated that figure. The line prints only when it combines at least two non-zero facts. */
        const plus = [];
        if (dep !== 0) plus.push(`${esc(formatMoney(dep, S.country))} you moved here from your cash`);
        if (intr !== 0) plus.push(`${esc(formatMoney(intr, S.country))} interest earned`);
        const legs = plus.length + (wd !== 0 ? 1 : 0);
        if (legs < 2) return '';
        return `<span class="muted">Where it came from: ${plus.join(' + ')}${wd !== 0 ? ` − ${esc(formatMoney(wd, S.country))} withdrawn` : ''}.</span>`;
      })()}
      ${/* v223 - the plain sentence now sits in the card's facts line; a second copy here said it twice. */ ''}`,
      /* Batch32 audit: a dead Deposit/Withdraw button with its lock line
         printed beside the live one. Only the action that can be taken
         shows; the note above already says when nothing is saved. */
      actions: `${halfDepositAmount(S) >= 1 ? `<button class="btn btn-sm" data-action="bank-deposit" data-pct="0.5">Deposit 50% of cash (${esc(formatMoney(halfDepositAmount(S), S.country))} → savings)</button>` : ''}
        ${S.money.savings > 0 ? `<button class="btn btn-sm" data-action="bank-withdraw">Withdraw All</button>` : ''}`,
      reqs: []
    })}
    ${examCardHtml({
      title: 'Bank certificate that pays high interest',
      facts: 'Locked away for 1 year', /* v404 review fix: Lock books a 1-year certificate at the player's own bank (named on the Your bank head above, batch34: not named again here)
          (buy-cd -> buyBankCertificate(S, amt, 1)); the card used to name cdsHere[0], a catalog product Lock never books. */
      figs: [['APY', `${(bankEffectiveCdRate(S, 1) * 100).toFixed(1)}%`]],
      chip: S.money.cash >= eraLocalCost(cObj.monthlyBasket2026.rentStandard * 2, S.country, S.year) ? ['#2F6B4F', 'CAN LOCK'] : ['#8A5A00', 'NEED CASH'],
      btn: `<button class="btn btn-primary btn-sm" data-action="buy-cd" ${S.money.cash >= eraLocalCost(cObj.monthlyBasket2026.rentStandard * 2, S.country, S.year) ? '' : 'disabled'}>Lock ${esc(formatMoney(eraLocalCost(cObj.monthlyBasket2026.rentStandard * 2, S.country, S.year), S.country))} for 1 year</button>
        ${S.money.cash < eraLocalCost(cObj.monthlyBasket2026.rentStandard * 2, S.country, S.year) ? lockReason('Not enough cash to put away for a year', `Need ${esc(formatMoney(Math.round(eraLocalCost(cObj.monthlyBasket2026.rentStandard * 2, S.country, S.year) - S.money.cash), S.country))} more`) : ''}`,
      reqs: []
    })}
    </div>

    ${S.player.age >= 18 ? `
      <div class="card">
        <p class="muted ui-note-sm" style="margin-top:0">${S.money.loans.length} active loan${S.money.loans.length === 1 ? '' : 's'}${S.money.loans.length ? '' : '. No house or car held against a personal loan.'}</p>
        ${repairExitDebtLabels(S) && S.money.loans.map(l => `
          <div class="muted ui-mb-2">• <strong>${esc(l.label)}</strong>: ${esc(formatMoney(l.balance, S.country))} remaining (${esc(formatMoney(l.monthlyPayment, S.country))}/mo · ${l.deferredEducation&&S.education.university?'paused while you study, no interest':l.inCollections ? loanCollectionsWord(l) : `${l.remainingMonths} month${l.remainingMonths === 1 ? '' : 's'} left`})</div>
        `).join('')}
        <details class="tap-section" data-panel="fin-loans"><summary><span>Personal loans (3 sizes)</span><span class="hud-pill">${(personalLoanRate(S) * 100).toFixed(1)}% a year · paid back over 36 months</span></summary>
        <p class="muted ui-note-sm">No house or car held against it.</p>
        ${[3, 8, 18].map((mult, idx) => {
          const amt = eraLocalCost(cObj.monthlyBasket2026.rentStandard * mult, S.country, S.year);
          const prodName = `${mult === 3 ? 'Small' : mult === 8 ? 'Standard' : 'Large'} personal loan`;
          return `
${examCardHtml({
              title: prodName,
              facts: '', /* Batch39 audit: rate and term are on the fold head above, once */
              figs: [['YOU BORROW', esc(formatMoney(amt, S.country))], ['MONTHLY', esc(formatMoney(loanMonthlyPayment(amt, personalLoanRate(S), 3), S.country))]],
              chip: personalLoanGates(S) ? ['#B03A2E', 'LOCKED'] : ['#2F6B4F', 'OPEN'],
              btn: `<button class="btn btn-sm" data-action="take-loan" data-amt="${amt}" ${(!personalLoanGates(S)) ? '' : 'disabled'}>Borrow</button>
              ${personalLoanGates(S) ? lockReason(personalLoanGates(S), '') : ''}`,
              reqs: []
            })}
          `;
        }).join('')}
        ${staffTerms.eligible ? (() => {
          const amt = eraLocalCost(cObj.monthlyBasket2026.rentStandard * 3, S.country, S.year);
          return `
${examCardHtml({
              title: 'Staff loan (bank workers only)',
              facts: `Staff borrow at the bank's own 1-year savings rate, with nothing added. The usual rate is ${(staffTerms.standardRate * 100).toFixed(1)}%. You pay it back like any other loan.`,
              figs: [['YOU BORROW', esc(formatMoney(amt, S.country))], ['STAFF RATE', `${(staffTerms.staffRate * 100).toFixed(1)}%`], ['TIME TO PAY BACK', '36 months']],
              chip: personalLoanGates(S) ? ['#B03A2E', 'LOCKED'] : ['#2F6B4F', 'STAFF RATE'],
              btn: `<button class="btn btn-sm btn-primary" data-action="take-staff-loan" data-amt="${amt}" ${(!personalLoanGates(S)) ? '' : 'disabled'}>Borrow at staff rate</button>
              ${personalLoanGates(S) ? lockReason(personalLoanGates(S), '') : ''}`,
              reqs: []
            })}
          `;
        })() : ''}
        </details>
      </div>
    ` : ''}
    </div>
  `;
}

/* v421: buy-now-pay-later is named only once the player's country has it (the provider table's own availableFrom year; Egypt 2018, Saudi 2020, ...). Before that the tab is just Credit Cards. A save that already holds a split plan keeps the wording. */
export function bnplExists(S) {
  const b = BNPL_PROVIDERS[S.country] || BNPL_PROVIDERS.default;
  return S.year >= Number(b.availableFrom || 0) || (S.bnplPlans || []).length > 0;
}
function renderCardsAndBnplSubtabHtml(S, cObj) {
  const catalogCards = cardsOnOffer(S, V1_CREDIT_CARDS);
  const bnpl = BNPL_PROVIDERS[S.country] || BNPL_PROVIDERS.default;

  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${bnplExists(S) ? 'Credit cards and instalments' : 'Credit cards'}</h2>
        <span class="hud-pill mono">Score: ${creditScore(S)}</span>
      </div>
      ${S.creditCards.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:10px">
          ${S.creditCards.map(cc => {
            const available = Math.max(0, cc.limit - cc.balance);
            /* v2.12 W6: the card's real use targets the first wishlist item
               its available limit covers — buying it is what the buttons do. */
            const target = (S.shopWishlist || []).find(w => w.priceLocal <= available);
            const perkUsed = cc.perkUsedYear === S.year;
            return `
            <div>
              <div style="padding:10px 12px;border:1px solid var(--line-strong);border-radius:10px;margin-bottom:6px">
                <strong>${esc(cc.name)}</strong> <span class="hud-pill">${esc((cc.tier || 'classic').replace(/^./, c => c.toUpperCase()))}</span>
                <div class="muted">Balance: <strong class="figs">${esc(formatMoney(cc.balance, S.country))}</strong> / Limit ${esc(formatMoney(cc.limit, S.country))} · Cashback ${cc.cashbackRate != null ? `${(Number(cc.cashbackRate) * 100).toFixed(1)}%` : 'not set'}</div>
              </div>
              ${cc.balance > 0 ? `
                <div class="ui-cluster">
                  <button class="btn btn-primary btn-sm" data-action="pay-card" data-id="${cc.id}" data-full="1">Pay in full (${esc(formatMoney(cc.balance, S.country))})</button>
                  <button class="btn btn-sm" data-action="pay-card" data-id="${cc.id}" data-full="0">Pay minimum (${esc(formatMoney(Math.min(cc.balance,Math.max(10,Math.round(cc.balance*.1))),S.country))})</button>
                </div>
              ` : `<span class="muted">✓ Nothing owed · ${cc.cashbackRate != null ? (cc.cashbackRate > 0 ? `${(cc.cashbackRate * 100).toFixed(1)}% cashback` : 'No cashback') : 'Cashback not set'}</span>`}
              <div class="ui-cluster ui-mt-2">
                <button class="btn btn-sm" data-action="card-limit" data-id="${cc.id}">Check limit and benefits</button>
                <button class="btn btn-sm" data-action="card-pay" data-id="${cc.id}" ${target ? `data-item="${target.catalogId}"` : 'disabled'}>Pay with this card${target ? `, ${esc(target.name)}` : ''}</button>
                <button class="btn btn-sm" data-action="card-use-perk" data-id="${cc.id}" ${(target && !perkUsed) ? `data-item="${target.catalogId}"` : 'disabled'}>Use the perk${perkUsed ? ' (used this year)' : target ? `, ${esc(target.name)}` : ''}</button>
              </div>
              ${!target ? `<div class="muted" style="font-size:0.72rem;margin-top:4px">Pay &amp; perk need a wishlist item this card can cover. Save one for later in the Shop first.</div>` : ''}
            </div>
          `;}).join('')}
        </div>
      ` : `<p class="muted ui-mb-2">No active credit cards in your wallet yet.${(Number(S.player?.age) || 0) >= 21 ? '' : ' Apply below once you are 21.'}</p>`}

      ${S.bnplPlans.length > 0 ? `
        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line-soft)">
          <strong style="font-size:0.84rem">${esc(bnpl.name)} split plans (${S.bnplPlans.length})</strong>
          ${S.bnplPlans.map(bp => `<div class="muted">• ${esc(bp.label)}, <strong class="figs">${esc(formatMoney(bp.monthlyPay, S.country))}/mo</strong> (${bp.monthsLeft} split${bp.monthsLeft === 1 ? '' : 's'} left) · ${esc(formatMoney(bp.balanceRemaining??bp.monthlyPay*bp.monthsLeft,S.country))} remaining</div>`).join('')}
        </div>
      ` : ''}
    </div>

    <details class="card tap-section" data-panel="fin-card-list"><summary><span>Credit cards you can apply for (${catalogCards.length})</span>${(() => { const hdr = catalogCards.length ? cardTierHeader(catalogCards) : ''; /* Batch33: one Classic card read "Classic" in the pill over "Classic Credit Card" — the tier once, in the name. */ const dup = hdr && !hdr.includes('·') && catalogCards.every(c => new RegExp(`\\b${hdr}\\b`, 'i').test(c.name || '')); return dup ? '' : `<span class="hud-pill">${esc(hdr || 'No credit cards are issued in your country yet')}</span>`; })()}</summary>
      ${catalogCards.map(spec => {
        const held = S.creditCards.some(c => c.catalogId === spec.id);
        const tooYoung = S.player.age < 21;
        /* Batch18: a card the score or the residence status refuses is locked
           on its face, not open to a tap that only refuses. */
        const scoreShort = spec.reqScore != null && creditScore(S) < spec.reqScore;
        const noResidence = !hasValidResidenceForBanking(S);
        return `
${/* v404 CREDIT CARD CARDS (mine, disclosed): the apply rows become cards. Figures are the catalog's own (required score,
            cashback, APR). The Requirements list shows score and age against the player's real state; the engine's gate is
            unchanged (age 21+ and not already held), a low score shows as a red cross but the Apply button behaves exactly as
            before, since the engine owns the real decision on open-card. The red cross and the chip now read the same number the engine tests (creditScore), so they can no longer disagree about one score. */''}
          ${examCardHtml({
            title: spec.name,
            facts: (() => { const tier = String(spec.tier || 'classic'); const word = tier.charAt(0).toUpperCase() + tier.slice(1);
              return new RegExp(`\\b${tier}\\b`, 'i').test(spec.name || '') ? '' : `${word} level`; })(),
            figs: [
              /* A CARD WITH NO TERM RECORDED SAYS SO. These printed 580, 1.0% and 24% for a record that held
                 none of them, in the figures row a player reads before applying. */
              ['REQ SCORE', spec.reqScore != null ? String(spec.reqScore) : 'not set'],
              ['CASHBACK', spec.cashbackRate != null ? (spec.cashbackRate > 0 ? `${(spec.cashbackRate * 100).toFixed(1)}%` : 'None') : 'not set'],
              ['APR', spec.apr != null ? `${Math.round(spec.apr * 100)}%` : 'not set']
            ],
            /* v223 cut the score row as a repeat of the REQ SCORE figure, and v676z puts it back in the shape that is not a
               repeat: the card's line prints once, as the REQ SCORE figure above, and this row is the player's own number
               beside it, the only place on the card that shows the figure a lender reads (the stored score plus the
               family-name lift). Without it the chip says SCORE SHORT with no number to compare, and a player cannot see
               that the name already clears the line. It reads creditScore(S), the same owner the engine's gate and refusal
               print, so the row, the chip and the approval can never disagree. The required figure is not printed here. */
            reqs: [
              { text: `Your credit score ${creditScore(S)}`, met: spec.reqScore == null || creditScore(S) >= spec.reqScore },
              ...(tooYoung ? [{ text: `Age 21+ to apply (you are ${S.player.age})`, met: false }] : []),
              ...(noResidence && !held ? [{ text: 'A valid residence status here. Fix your visa first', met: false }] : [])
            ],
            held, heldText: 'IN WALLET',
            chip: held ? ['#2F6B4F', 'IN WALLET'] : tooYoung ? ['#8A5A00', 'UNDER 21'] : (spec.reqScore != null && creditScore(S) < spec.reqScore) ? ['#B03A2E', 'SCORE SHORT'] : ['#2F6B4F', 'CAN APPLY'],
            btn: `<button class="btn btn-sm ${held ? '' : 'btn-primary'}" data-action="open-card" data-id="${spec.id}" ${(held || tooYoung || scoreShort || noResidence) ? 'disabled' : ''}>${held ? '✓ In Wallet' : 'Apply'}</button>${!held && scoreShort ? lockReason(`Score too low for this card`, `It needs ${spec.reqScore}. Yours is ${creditScore(S)}`) : ''}`
          })}
        `;
      }).join('')}
    </details>
  `;
}

/* v704 THE PLACE AND THE CITY AGREE. A life is born in its country's first city
   (S.city) and its settlement size comes from the seed (schema), so a Cairo life
   can hold 'village'. The card used to say "You live in a village." under a Cairo
   header, which reads as the game not knowing where the player is. The sentence
   now names the settlement and the city together, which is what the two records
   together mean: a village near Cairo. */
/* v721 THE HOME'S NAME READS FROM THE RECORD. "(After Eviction)" was carried inside the free-text
   name, so a life that had never been evicted could still read "Family Home (After Eviction)".
   The suffix is added only when the record says an eviction happened, and taken off when it
   does not. */
/* v223: a circle button states its monthly share and the pot it pays, from the engine's own quote (gamiyaQuote). */
function gamiyaButtonFigures(S, tier, slot) {
  const q = gamiyaQuote(S, tier, slot);
  return `${formatMoney(q.monthly, S.country)}/mo, pot ${formatMoney(q.pot, S.country)} in month ${q.slotMonth}`;
}
function homeNameFor(S) {
  const raw = String(S.housing?.currentHomeName || 'Family Home').replace(/\s*\(After Eviction\)\s*$/i, '');
  return (Number(S.housing?.evictionCount) || 0) > 0 && S.housing?.mode === 'parents' ? `${raw} (After Forcing out)` : raw;
}
function settlementPhrase(S) {
  const city = String(S.city || '').trim();
  const kind = S.housing?.settlement || 'suburb';
  const alone = { city_centre: 'the city centre', suburb: 'a suburb', small_town: 'a small town', village: 'a village' }[kind] || 'a suburb';
  if (!city) return alone;
  return { city_centre: `the centre of ${city}`, suburb: `a suburb of ${city}`, small_town: `a small town near ${city}`, village: `a village near ${city}` }[kind] || `a suburb of ${city}`;
}
function renderMarketsAndGoldSubtabHtml(S, cObj) {
  const goldG = goldPricePerGram(S.country, S.year, 21);
  /* v2.42 — 21K is the consumer gold standard in Egypt and the Gulf only;
     everywhere else the vault is labelled as plain gold. Pricing is
     unchanged (21K purity basis, the game's single gold ladder). */
  const goldWord = ['egy', 'sau', 'uae', 'tur'].includes(S.country) ? '21K gold' : 'gold';
  const investTicket = Math.max(100, eraLocalCost(cObj.monthlyBasket2026.rentStandard, S.country, S.year));
  const remitTicket = Math.max(50, eraLocalCost(cObj.monthlyBasket2026.foodAdult, S.country, S.year));

  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${goldWord === 'gold' ? `Gold (today's price ${esc(formatMoney(goldG, S.country))} a gram)` : `Gold (${goldWord}, today's price ${esc(formatMoney(goldG, S.country))} a gram)`}</h2>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
        ${S.money.goldGrams21k > 0 ? `<div><strong class="figs">${S.money.goldGrams21k}g</strong> <span class="muted">of ${goldWord} held</span></div>` : ''}
        <div>
          <div class="muted ui-mb-2">Your gold is worth: <strong class="figs">${esc(formatMoney(Math.round(S.money.goldGrams21k * goldG), S.country))}</strong></div>
          ${/* Batch32 audit: when even the smallest gold buy is out of reach, the
               three dead buttons and their three need lines fold as one card,
               like the dead passport routes. Selling stays outside the fold. */''}
          ${S.money.cash < goldG * 5 ? `<details class="tap-section" data-panel="gold-buy"><summary><span>Buy gold</span><span class="hud-pill">not enough cash yet · tap to open</span></summary>` : ''}
          <div class="ui-cluster">
            <button class="btn btn-sm btn-primary" data-action="buy-gold" data-grams="5" ${S.money.cash >= goldG * 5 ? '' : 'disabled'}>Buy 5g · ${esc(formatMoney(Math.round(goldG * 5), S.country))}</button>
            ${S.money.cash < goldG * 5 ? lockReason('Not enough cash for 5g of gold', `Need ${esc(formatMoney(Math.round(goldG * 5 - S.money.cash), S.country))} more`) : ''}
            <button class="btn btn-sm btn-primary" data-action="buy-gold" data-grams="20" ${S.money.cash >= goldG * 20 ? '' : 'disabled'}>Buy 20g · ${esc(formatMoney(Math.round(goldG * 20), S.country))}</button>
            ${S.money.cash < goldG * 20 ? lockReason('Not enough cash for 20g of gold', `Need ${esc(formatMoney(Math.round(goldG * 20 - S.money.cash), S.country))} more`) : ''}
            <button class="btn btn-sm" data-action="buy-gold" data-grams="100" ${S.money.cash >= goldG * 100 ? '' : 'disabled'}>Buy 100g bar · ${esc(formatMoney(Math.round(goldG * 100), S.country))}</button>
            ${S.money.cash < goldG * 100 ? lockReason('Not enough cash for a 100g bar', `Need ${esc(formatMoney(Math.round(goldG * 100 - S.money.cash), S.country))} more`) : ''}
          </div>${S.money.cash < goldG * 5 ? '</details>' : ''}
          ${S.money.goldGrams21k >= 1 ? `<div class="ui-cluster"><button class="btn btn-sm" data-action="sell-gold" data-grams="${Math.min(10,S.money.goldGrams21k)}">Sell ${Math.min(10, S.money.goldGrams21k)}g</button></div>` : ''}
        </div>
      </div>
    </div>

    ${S.investments.length > 0 ? `<div class="card">` : ''}
      ${S.investments.length > 0 ? `
        <div style="margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--line-soft)">
          <strong style="font-size:0.82rem;color:var(--brand-emerald)">Your investments (${S.investments.length}):</strong>
          ${S.investments.map(pos => `
            <div class="item-row">
              <div class="item-row-main">
                <strong>${esc(marketPositionName(S, pos))} ${pos.shariaCompliant ? '· ✓ Sharia' : ''}</strong>
                <span>Market Value: <strong class="figs">${esc(formatMoney(pos.valueLocal, S.country))}</strong> (Cost Basis: ${esc(formatMoney(pos.costBasisLocal, S.country))})</span>
              </div>
              <button class="btn btn-sm" data-action="sell-asset" data-id="${pos.assetId}">Sell this investment</button>
            </div>
          `).join('')}
        </div></div>
      ` : ''}
    <details class="card tap-section" data-panel="fin-invest-list"><summary><span>Markets you can invest in (${marketAssetsFor(S).length})</span><span class="hud-pill">Invest ${esc(formatMoney(investTicket, S.country, true))} in one market</span></summary>
      ${marketAssetsFor(S).map(a => `
        <div class="item-row">
          <div class="item-row-main">
            <strong>${esc(marketAssetName(a, S.year))} ${a.shariaCompliant ? '· ✓ Sharia' : ''}</strong>
            <span>Usual gain: about ${(a.meanReturn * 100).toFixed(1)}% a year${!(a.dividendPct > 0) || ((a.dividendPct || 0) * 100).toFixed(1) === (a.meanReturn * 100).toFixed(1) ? '' : ` · Pays out ${((a.dividendPct || 0) * 100).toFixed(1)}% a year`} · Risk: ${a.volatility > 0.25 ? 'High' : a.volatility > 0.12 ? 'Medium' : 'Low'}</span>
          </div>
          <button class="btn btn-sm btn-primary" data-action="buy-asset" data-id="${a.id}" data-amt="${investTicket}" ${(S.player.age >= 18 && S.money.cash >= investTicket) ? '' : 'disabled'}>
            Invest ${esc(formatMoney(investTicket, S.country, true))}
          </button>
          ${S.player.age < 18 ? lockReason('Investing opens at 18', `You are ${S.player.age}`) : S.money.cash < investTicket ? lockReason('Not enough cash to invest', `Need ${esc(formatMoney(Math.round(investTicket - S.money.cash), S.country))} more`) : ''}
        </div>
      `).join('')}
    </details>

    ${(() => { const remit = S.player.age >= 18 ? remittanceChannelsFor(S) : { show: false }; return remit.show ? `
      <div class="card">
        <div class="section-head">
          <h3>${isArabMarket(S.country) ? 'Send money abroad' : 'Sending money home'}</h3>
          <span class="muted">Send ${esc(formatMoney(remitTicket, S.country))} to ${esc(remit.recipient.parent.firstName || 'your parent')} in ${esc(countryNameInSentence(remit.recipient.country) || remit.recipient.country)}</span>
        </div>
        ${remit.channels.map(ch => `
          <div class="item-row">
            <div class="item-row-main">
              <strong>${esc(ch.label)}</strong>
              <span>Fee: ${(ch.feePct * 100).toFixed(1)}% ${ch.fxBonusPct > 0 ? `· Better exchange rate: +${Math.round(ch.fxBonusPct * 100)}%` : ''} ${ch.scamRisk > 0 ? `· ⚠ ${Math.round(ch.scamRisk * 100)}% chance this broker steals it` : '· Licensed'}</span>
            </div>
            <button class="btn btn-sm" data-action="send-remittance" data-ch="${ch.id}" data-amt="${remitTicket}" ${S.money.cash >= remitTicket ? '' : 'disabled'}>Send</button>
            ${S.money.cash < remitTicket ? lockReason('Not enough cash to send this', `Need ${esc(formatMoney(Math.round(remitTicket - S.money.cash), S.country))} more`) : ''}
          </div>
        `).join('')}
      </div>
    ` : ''; })()}
  `;
}

/* ==== W135 — THE DESK =====================================================
   The Career tab's current-job card now opens with a drawn desk. The brass
   nameplate carries the two facts the plain heading used to carry (role
   title, employer), so the heading is replaced, not duplicated.
   DESIGN CALLS (disclosed):
   - One desk, drawn once, only while the record says the player is employed.
     No job -> no desk (the unemployed card and the age<18 card are unchanged).
   - The wall above the desk holds one framed plaque per promotion the journal
     still records AT THIS EMPLOYER, each printing the journal entry verbatim
     with its own year. Promotions at a former employer belong to that
     employer's record and are not shown on this desk.
   - No matching promotion line -> the wall is not rendered at all. The journal
     keeps only the newest JOURNAL_KEEP entries, so a missing line is NOT proof that no
     promotion happened; the desk never prints "first rung", a count of zero,
     or any other claim the record cannot prove.
   - Cap: the six newest plaques (journal order), then a plain count of the
     older ones still on record.
   - The desk's wood and brass keep their own light colours in both themes
     (a physical object, like a garage bay), so every ink colour on them is
     explicit — the v355 dark-mode rule.
   - Pay, contract, promotion ladder, benefits, standing and actions are
     untouched; the desk is the top of the same current-work section.
   ========================================================================== */
const DESK_ART = `
<svg class="dsk-art" viewBox="0 0 320 84" aria-hidden="true" focusable="false">
  <!-- monitor -->
  <rect x="118" y="2" width="84" height="40" rx="4" fill="#2E2A20"/>
  <rect x="123" y="7" width="74" height="30" rx="2" fill="#EFE9DA"/>
  <path d="M150 42h20l4 8h-28z" fill="#2E2A20"/>
  <!-- keyboard -->
  <rect x="132" y="56" width="58" height="9" rx="2" fill="#3B362B"/>
  <!-- mug -->
  <rect x="58" y="34" width="18" height="15" rx="3" fill="#B4412F"/>
  <path d="M76 38h4a4 4 0 0 1 0 8h-4" fill="none" stroke="#B4412F" stroke-width="2.5"/>
  <!-- plant -->
  <path d="M42 40c-7-8-5-17 2-19 2 6 2 13-2 19z" fill="#4F6B3A"/>
  <path d="M44 40c6-9 13-11 17-9-4 7-11 9-17 9z" fill="#5E7C46"/>
  <rect x="34" y="40" width="16" height="10" rx="2" fill="#8A5A3B"/>
  <!-- papers -->
  <path d="M214 50l46-6 2 6-46 6z" fill="#FDF9EC" stroke="#B9B2A0" stroke-width="1"/>
  <path d="M216 44l44-6 2 6-44 6z" fill="#F4EEDD" stroke="#B9B2A0" stroke-width="1"/>
  <!-- pen pot -->
  <rect x="274" y="32" width="16" height="18" rx="3" fill="#3B362B"/>
  <path d="M279 32l3-10M286 32l2-9" stroke="#B4412F" stroke-width="2" stroke-linecap="round"/>
  <!-- desk top -->
  <path d="M14 50h292l-10 26H24z" fill="#C9A27A"/>
  <path d="M14 50h292l-2 4H16z" fill="#B08A62"/>
  <rect x="30" y="76" width="10" height="8" fill="#8A6444"/>
  <rect x="280" y="76" width="10" height="8" fill="#8A6444"/>
</svg>`;

export function renderTheDeskHtml(S) {
  const job = S?.career?.job;
  if (!job || !S?.career?.employed) return '';
  const firm = typeof job.employer === 'string' ? job.employer : '';
  const promoLines = (S.journal || []).filter(en => en && typeof en.text === 'string'
    && /^Promoted to /.test(en.text)
    && firm && en.text.includes(` at ${firm}!`));
  const shown = promoLines.slice(0, 6);
  const older = promoLines.length - shown.length;
  return `
    <div class="dsk-box">
      <div class="dsk-head">
        <h3>${icon('work', 18)} My Job</h3>
        ${'' /* Batch32 audit: the count moves to the fold head below, said once. */}
      </div>
      <div class="dsk-scene">
        <div class="dsk-plate">
          ${sectorIconHtml(job.track, 56)}
          <div class="dsk-text">
            <h2 class="dsk-role">${esc(job.title)}</h2>
            ${firm ? `<span class="dsk-firm">${esc(firm)}</span>` : ''}
            ${Number.isFinite(job.monthlyGross) ? `<span class="dsk-pay mono">${esc(formatMoney(job.monthlyGross, S.country))} gross a month, ${esc(String(job.payIndexYear || S.year))} pay</span>` : ''}
          </div>
        </div>
      </div>
      ${shown.length ? `
      <details class="tap-section" data-panel="work-promotions"><summary><span>${promoLines.length} promotion${promoLines.length > 1 ? 's' : ''} on record at ${esc(firm)}</span><span class="hud-pill">tap to open</span></summary>
      <div class="dsk-wall">
        ${shown.map(en => `
          <figure class="dsk-plaque">
            ${Number.isFinite(en.year) ? `<span class="dsk-plaque-year mono">${esc(String(en.year))}</span>` : ''}
            <span class="dsk-plaque-line">${esc(en.text)}</span>
          </figure>`).join('')}
        ${older > 0 ? `<span class="dsk-more">${older} earlier promotion${older > 1 ? 's' : ''} at ${esc(firm)} still on the journal record.</span>` : ''}
      </div></details>` : ''}
    </div>
  `;
}

/* ==== W132 — The Garage ====================================================
   The showroom's owned-car list becomes a drawn garage: one bay per car the
   record shows the player owns. Every fact on a bay is from the car record
   (name, trim, colour, boughtYear, condition, resale value, upkeep); the
   italic line is the verbatim journal entry from the purchase, printed only
   while the journal still holds it (JOURNAL_KEEP entries) — never invented. Two cars with
   the same recorded name both match the newest matching line (the line
   names the car, not the bay) — accepted and disclosed. No cars: the whole
   garage stays out (today's behaviour); an empty garage claims nothing. */
/* v392 LICENCE CARD. DESIGN CALLS (mine, disclosed): a card in the passport's family (light paper, explicit ink in both themes).
   Every printed fact is the record: holder name, country, class B (the only class the life tracks), issue and expiry year
   (the 10 years is the life's existing rule, not a claim about each country's law), tests taken (counted from v392, so older
   lives show only what is recorded), and the retake fee from the country's table. No points, endorsements or penalty numbers:
   nothing in the record or a source backs them. No licence: the card says so and shows the fee and minimum age. */
export function renderLicenceCardHtml(S) {
  const L = S.drivingLicence || {};
  const valid = !!(L.valid && L.expiresYear > S.year);
  const expired = !!(L.valid && L.expiresYear <= S.year);
  const rule = CAR_LICENCE_RULES[S.country];
  const cn = getCountry(S.country).name;
  const ageMin = rule?.ageMin?.B ?? 18;
  /* Batch41 playtest: a country with no licence table (Switzerland)
     showed LICENCE FEE n/a on the card while the button above it
     charged the engine's default fee. The card prints the same fee
     the button charges, marked an estimate where no table backs it. */
  const fee = `${formatMoney(drivingLicenceFee(S).fee, S.country)}${rule?.costs?.B ? '' : ' (estimate)'}`;
  const ink = 'color:#141413';
  const lab = 'display:block;font-size:0.58rem;font-weight:800;letter-spacing:0.07em;color:#6B6459';
  const val = 'font-size:0.82rem;font-weight:800';
  const name = esc(S.player.fullName || `${S.player.firstName || ''} ${S.player.familyName || ''}`.trim());
  const status = valid ? 'VALID' : expired ? 'EXPIRED' : 'NOT ISSUED';
  const stamp = valid ? 'good' : expired ? 'bad' : 'warn';
  const tests = L.testsTaken ? `${L.testsTaken}` : (L.valid ? 'not recorded' : 'none');
  /* THE RECORD'S NUMBER OR NOTHING. This fell back to a number hashed from the
     holder's name, birth year and country whenever the record held none, so the
     card printed LICENCE NO. 91025566 for a licence that had no number: the same
     fault as a passport number drawn on the fly. The number is written once into
     the record by backfillIdentityRecords (systems/identityRecords.js) and the
     card prints it from there; until that record holds one, the field is not
     printed at all. Class B is the only class the life tracks; no class the
     record does not hold is ever printed. */
  const number = String(L.number || '').trim();
  const classes = (Array.isArray(L.classes) && L.classes.length ? L.classes : ['B']).join(', ');
  return `<div class="licence-card" style="border:1.5px solid rgba(20,20,19,0.34);border-radius:14px;overflow:hidden;margin-bottom:12px;background:#FCF9F2;${ink};box-shadow:0 8px 22px -10px rgba(20,20,19,0.2)">
    <div style="background:#1D3557;color:#F4EFE3;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px">
      <strong style="font-size:0.72rem;letter-spacing:0.12em">DRIVING LICENCE</strong>
      <span style="font-size:0.72rem;font-weight:700;letter-spacing:0.06em">${esc(cn.toUpperCase())}</span>
    </div>
    <div style="padding:12px 14px">
      <div style="display:flex;gap:12px;align-items:center">
        <div style="padding:3px;background:#FFF;border:1px solid rgba(20,20,19,0.22);border-radius:10px;flex:0 0 auto">${renderPortraitSvg(S.player, 64, {})}</div>
        <div style="flex:1;min-width:0">
          <span style="${lab}">HOLDER</span>
          <strong style="display:block;font-size:0.98rem;${ink}">${name}</strong>
          <strong class="doc-stamp doc-stamp-${stamp}" style="font-size:0.64rem;margin-top:4px">${status}</strong>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(120px,1fr));gap:8px 12px;margin-top:10px">
        <div><span style="${lab}">DATE OF BIRTH</span><strong class="figs" style="${val};${ink}">${esc(birthDateText(S))}</strong></div>
        ${number ? `<div><span style="${lab}">LICENCE NO.</span><strong class="figs" style="${val};${ink}">${esc(number)}</strong></div>` : ''}
        <div><span style="${lab}">CLASSES</span><strong style="${val};${ink}">${esc(classes)}</strong></div>
        <div><span style="${lab}">TESTS TAKEN</span><strong class="figs" style="${val};${ink}">${esc(tests)}</strong></div>
        <div><span style="${lab}">ISSUED</span><strong class="figs" style="${val};${ink}">${L.issuedYear || 'n/a'}</strong></div>
        <div><span style="${lab}">EXPIRES</span><strong class="figs" style="${val};${ink}">${L.expiresYear || 'n/a'}</strong></div>
        <div><span style="${lab}">${valid || expired ? 'RENEWAL FEE' : 'LICENCE FEE'}</span><strong style="font-size:0.72rem;${ink}">${valid || expired ? (S.country === 'egy' ? 'see the renewal below' : 'not yet sourced') : (fee ? esc(fee) : 'n/a')}</strong></div>
        <div><span style="${lab}">ISSUING AUTHORITY</span><strong style="font-size:0.72rem;${ink}">${esc(cn)} traffic authority</strong></div>
      </div>
    </div>
    ${valid || expired ? renderLicenceRenewalHtml(S) : ''}
    ${valid || expired ? `<div style="padding:0 14px 12px;font-size:0.8rem;color:#524C43">Renewing this licence is required once it expires, and renewing takes the counter total above.</div>` : `<div style="padding:0 14px 12px;font-size:0.8rem;color:#524C43">${S.player.age < ageMin ? `You can sit the test from age ${ageMin}.` : 'No licence yet. You can sit the test whenever you have the fee.'}</div>`}
  </div>`;
}

/* v393 GETTING AROUND. DESIGN CALLS (mine, disclosed): this card only reads costs the life already charges, it adds no new cost.
   No car: the country's usual monthly transport spend (its 2026 basket scaled to the year, the same figure the monthly bill uses).
   With a car: fuel from the car's own mpg, upkeep, insurance by tier, the same three the monthly bill charges, and the transport
   basket is not charged then (that is the life's existing rule). Depreciation is shown per year and is NOT in the monthly total.
   Nothing here says a car is better or worse: both columns are printed and the reader compares. No commute-time claims: the life
   holds no commute data yet. */
export function renderGettingAroundHtml(S) {
  const cur = n => esc(formatMoney(Math.round(n), S.country));
  /* v495 The two columns sit side by side at 390, so a value with the currency code after every number overflowed its
     column and was cut off at the card edge. The code is named once in each column heading and the cells carry the
     number alone; the figures are the same ones, only the suffix moved. */
  const num = n => esc(Math.round(n).toLocaleString('en-US'));
  const unit = esc(String(getCountry(S.country).currency));
  const basket = Number(getCountry(S.country)?.monthlyBasket2026?.transport) || 0;
  const noCar = Math.round(eraLocalCost(basket, S.country, S.year));
  const cars = S.cars || [];
  const ink = 'color:#141413', sub = 'color:#524C43';
  const row = (l, v, nowrap = true) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:3px 0;border-bottom:1px dotted rgba(20,20,19,0.18)"><span style="${sub}">${l}</span><strong class="figs" style="${ink};${nowrap ? 'white-space:nowrap' : 'white-space:normal;text-align:right'}">${v}</strong></div>`;
  let left = `<div style="flex:1 1 130px;min-width:0"><div style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;${sub}">WITHOUT A CAR · ${unit}</div><div style="padding:4px 0;border-bottom:1px dotted rgba(20,20,19,0.18)"><div style="${sub}">Buses, trains, taxis</div><strong class="figs" style="${ink};font-size:0.82rem">${num(noCar)} a month</strong></div><div style="font-size:0.78rem;${sub};margin-top:6px">Usual monthly cost here, in ${S.year} prices.</div></div>`;
  let right;
  if (cars.length) {
    const fuel = cars.reduce((t, c) => t + monthlyCarFuelCost(S, c), 0);
    const upkeep = cars.reduce((t, c) => t + (Number(c.monthlyUpkeep) || 0), 0);
    const ins = monthlyAutoInsurancePremium(S);
    const dep = cars.reduce((t, c) => t + (Number(c.valueLocal) || 0) * carDepreciationPct(c) / 100, 0);
    const total = fuel + upkeep + ins;
    right = `<div style="flex:1 1 130px;min-width:0"><div style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;${sub}">YOUR ${cars.length > 1 ? 'CARS' : 'CAR'} · ${unit}</div>${row('Fuel', num(fuel))}${row('Running costs', num(upkeep))}${row('Insurance', ins > 0 ? num(ins) : 'none taken', ins <= 0)}${row('Monthly total', num(total))}<div style="font-size:0.78rem;${sub};margin-top:6px">It loses about ${esc(aboutMoney(dep, S.country).replace(/ [A-Z]{3}$/, ''))} in value a year, not counted above.</div></div>`;
  } else {
    right = `<div style="flex:1 1 130px;min-width:0"><div style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;${sub}">WITH A CAR</div><div style="font-size:0.82rem;${sub};padding-top:4px">You do not own one. Buy one and its costs show here.</div></div>`;
  }
  /* what the car gives: read from the recorded commute and the settlement, no new numbers beyond the 21 working days a month (my round figure) */
  const where = S.housing?.settlement || 'suburb';
  const gives = [];
  const job = S.career?.job, cm = job?.commute;
  if (S.career?.employed && cm) gives.push(`Your way to work: ${COMMUTE_LABEL[cm.mode]}, about ${cm.minutesEach} minutes each way.`);
  const busMin = commuteMinutes(S, 'bus'), carMin = commuteMinutes(S, 'car');
  if (busMin != null && carMin != null && busMin > carMin) { const saved = busMin - carMin; const hrs = Math.round(saved * 2 * 21 / 60); gives.push(`A car saves about ${saved} minute${saved === 1 ? '' : 's'} each way${hrs >= 1 ? `, about ${hrs} hour${hrs === 1 ? '' : 's'} a month` : ''}.`); }
  if (where === 'village') gives.push('A village has little city work. With a car and licence, city desk jobs open.');
  const givesHtml = `<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(20,20,19,0.18)"><div style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;${sub}">WHAT A CAR GIVES YOU</div>${gives.length ? gives.map(g => `<div style="font-size:0.82rem;${ink};padding-top:4px">${esc(g)}</div>`).join('') : `<div style="font-size:0.82rem;${sub};padding-top:4px">Where you live, a car does not save you time or open more jobs. What it gives you is the freedom to go where you like.</div>`}</div>`;
  return `<div class="getting-around" style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;margin-bottom:12px;box-sizing:border-box;max-width:100%;overflow:hidden"><div style="font-weight:800;margin-bottom:2px;${ink}">Getting around</div><div style="font-size:0.78rem;${sub};margin-bottom:8px">You live in ${esc(settlementPhrase(S))}.</div><div style="display:flex;gap:16px;flex-wrap:wrap">${left}${right}</div>${givesHtml}</div>`;
}

/* v399 CAR INSURANCE CARD. Every figure is the engine's own: the tier table
   (CAR_INSURANCE_TIERS), this month's premium from monthlyAutoInsurancePremium
   (which already includes the young-driver and recent-claim loadings), the
   compulsory-cover statute sentence per country, and the crash-claim rule the
   crash code actually uses (comprehensive tiers pay own damage with a 15%
   deductible; third-party pays the other party only; uninsured pays full
   price). The buttons are the Finance tab's own set-auto-insurance action. */
export function renderCarInsuranceHtml(S) {
  const tier = getAutoInsuranceTier(S);
  const law = carInsuranceLaw(S.country, S.year);
  const premium = monthlyAutoInsurancePremium(S);
  const factor = autoInsuranceDriverFactor(S);
  const ink = 'color:#141413', sub = 'color:#524C43';
  const cur = n => esc(formatMoney(Math.round(n), S.country));
  const cars = S.cars || [];
  const pays = {
    none: 'Nothing. A crash or a repair is all on you.',
    tp: 'Damage you do to others. Your own repairs are full price.',
    tp_fire: 'Damage to others, plus fire and theft. Your own crash repairs are full price.',
    compreh: 'Others, and your own crash damage - you pay the first 15% of a repair.',
    compreh_pl: 'Others, and your own crash damage with extras - you pay the first 15% of a repair.'
  };
  const historyLine = carInsuranceHistoryLine(S.country);
  const loadNote = factor > 1 && cars.length
    ? `<div style="font-size:0.78rem;${sub};margin-top:6px">You pay ${factor.toFixed(2)} times the normal price right now${S.player.age < 30 ? ' because you are a young driver' : ''}${(S.carCrashes || []).some(c => c.insured) ? ' and after a recent crash insurance paid for' : ''}. It comes down with age and a clean record.</div>`
    : '';
  return `<div class="car-ins-card" style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;margin-bottom:12px;box-sizing:border-box;max-width:100%;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap">
      <div style="font-weight:800;${ink}">Car insurance</div>
      <div style="font-size:0.82rem;${sub}">${esc(CAR_INSURANCE_TIERS[tier]?.label || 'No insurance')}${cars.length && premium > 0 ? ` · <strong class="figs" style="${ink}">${cur(premium)}/mo</strong>` : ''}</div>
    </div>
    <div style="font-size:0.82rem;${sub};margin-top:4px">What it pays: ${esc(pays[tier] || pays.none)}</div>
    ${historyLine && cars.length ? `<div style="font-size:0.74rem;${sub};margin-top:3px">${esc(historyLine)}</div>` : ''}
    ${law.mandatory && tier === 'none' && cars.length ? `<div style="font-size:0.8rem;color:#8C2F39;margin-top:4px">${esc(carInsuranceLawSentence(S.country))} Driving uninsured is illegal here.</div>` : ''}
    ${loadNote}
    ${law.mandatory && tier === 'none' && !cars.length ? `<div style="font-size:0.8rem;color:#8C2F39;margin-top:4px">${esc(carInsuranceLawSentence(S.country))} Choose a cover tier now, before you buy, or the sale cannot go through.</div>` : ''}
    ${!cars.length ? '<div style="font-size:0.82rem;color:#524C43;margin-top:4px">You own no car yet. Choose your cover now and the premium starts when you own a car; each car below quotes its own monthly premium before you buy.</div>' : ''}
    <details class="tap-section" data-panel="car-cover-choices" style="margin-top:8px" open><summary><span>${cars.length ? 'Change your cover' : 'Choose your cover before you buy'}</span><span class="hud-pill">${esc(CAR_INSURANCE_TIERS[tier]?.label || 'No insurance')}</span></summary><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      ${Object.entries(CAR_INSURANCE_TIERS).map(([key, t]) => `<button class="btn btn-sm ${tier === key ? 'btn-navy' : ''}" data-action="set-auto-insurance" data-tier="${key}" ${tier === key ? 'disabled' : ''}>${esc(t.label)}${t.mult ? ` · ${(t.mult * 100).toFixed(1)}%/yr` : ''}</button>`).join('')}
    </div></details>
  </div>`;
}

/* v399 USED CARS. The lot is deterministic for the month (usedCars.js): nine
   second-hand cars with their build year, true condition and the price note
   that shows the working. A worn car is cheaper every month but the v394
   breakdown odds rise as condition falls - the card says so rather than
   hiding it. Cash only this slice (disclosed). */
export function renderUsedCarsHtml(S) {
  if (S.player.age < 16) return '';
  const lot = usedListings(S);
  if (!lot.length) return '';
  const riders = householdRidingSize(S);
  const ink = 'color:#141413', sub = 'color:#524C43';
  /* Batch25: the used lot is one tap card; each car's exact cash price
     stays inside its own card, the head and rows read about. */
  const cheapestUsed = Math.min(...lot.map(li => li.priceLocal));
  return `<details class="used-lot tap-section" data-panel="used-cars" style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;margin-bottom:12px;box-sizing:border-box;max-width:100%;overflow:hidden">
    <summary><span style="font-weight:800;${ink}">Used cars this month (${lot.length})</span><span class="hud-pill">from about ${esc(aboutMoney(cheapestUsed, S.country))}</span></summary>
    <div style="font-size:0.78rem;${sub};margin:2px 0 10px">Used, so cheaper. Low condition breaks down more. New cars each month.</div>
    ${lot.map(li => {
      const seats = Number(li.car.seats) || null;
      const regFee = carRegistrationQuote(S, li.priceLocal).feeLocal;
      const cashTotal = li.priceLocal + regFee;
      const afford = !li.sold && S.player.age >= 18 && S.money.cash >= cashTotal;
      /* Batch18: one-line card first — car, condition, price — tap for the rest. */
      return `<details class="item-row" data-panel="used-${esc(li.ref)}" style="display:block;border-bottom:1px solid rgba(20,20,19,0.12)">
        <summary class="tap-head"><span class="tap-name" style="${ink}">${esc(li.manufYear + ' ' + li.label)}</span><span class="tap-fact" style="${sub}">condition ${li.condition}/100 · about <strong class="figs ui-nowrap">${esc(aboutMoney(li.priceLocal, S.country))}</strong>${li.sold ? ' · SOLD' : ''}</span></summary>
        <div class="car-row-flex">
          <div class="item-row-main">
          <strong style="${ink}">${esc(li.manufYear + ' ' + li.label)} <span style="font-weight:600;font-size:0.78rem;${sub}">(${li.age} yr old · condition ${li.condition}/100)</span></strong>
          <span style="${sub}"><span class="figs ui-nowrap">${esc(formatMoney(cashTotal, S.country, true))}</span> cash in full, including ${esc(formatMoney(regFee, S.country))} registration and tax · running cost about <span class="figs ui-nowrap">${esc(aboutMoney(li.upkeepLocal, S.country))}</span>/mo · insurance ${esc(formatMoney(carInsuranceQuoteMonthly(S, li.priceLocal, li.car.class, 'tp'), S.country))}/mo third-party or ${esc(formatMoney(carInsuranceQuoteMonthly(S, li.priceLocal, li.car.class, 'compreh'), S.country))}/mo comprehensive${seats ? ` · seats ${seats}${riders > seats ? ' (your household is ' + riders + ')' : ''}` : ''}</span>
          <details style="margin-top:2px"><summary style="font-size:0.74rem;${sub};cursor:pointer">How this was priced</summary><div style="font-size:0.78rem;${sub};padding-top:2px">${esc(usedPriceNote(S, li))}</div></details>
          </div>
        </div>
        <div style="display:flex;gap:5px;align-items:center">
          ${li.sold ? `<span class="doc-stamp doc-stamp-bad" style="font-size:0.7rem">SOLD</span>` : `<button class="btn btn-sm btn-primary" data-action="buy-used-car" data-ref="${esc(li.ref)}" ${afford ? '' : 'disabled'}>Buy</button>
          ${S.player.age < 18 ? lockReason('Buying a car opens at 18', `You are ${S.player.age}`) : (S.money.cash < cashTotal ? lockReason('Not enough cash for this car, registration included', `Need ${esc(formatMoney(Math.round(cashTotal - S.money.cash), S.country)).replace(/ /g, '\u00A0')} more`) : '')}`}
        </div>
      </details>`;
    }).join('')}
  </details>`;
}

export function renderGarageHtml(S) {
  const cars = S.cars || [];
  if (!cars.length) return '';
  const journalLineFor = (c) => {
    const e = (S.journal || []).find(en => en && typeof en.text === 'string'
      && (/^Drove out of the showroom/.test(en.text) || /^Picked up the keys/.test(en.text))
      && en.text.includes(c.name));
    return e ? e.text : null;
  };
  return `
    <div class="grg-box">
      <div class="grg-head">
        <h3>${icon('car', 18)} The Garage</h3>
        <span class="muted">${cars.length} car${cars.length > 1 ? 's' : ''}</span>
      </div>
      <div class="grg-grid">
        ${cars.map(c => {
          const line = journalLineFor(c);
          /* v494: the resale figure comes off the published Egyptian asking-price curve for this exact model year. */
          const resale = carResaleLocal(S, c);
          /* v493: the catalogue's trim label is written for the showroom ("Base (1×)", "Sport (1.35×)"). On the bay it
             is said in plain words instead, so the line reads as a fact about the car and not as catalogue code. */
          const trimWord = (t) => {
            const base = String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
            if (!base) return null;
            return /^base$/i.test(base) ? 'standard trim' : `${base} trim`;
          };
          const facts = [c.boughtYear, trimWord(c.trimLabel), Number.isFinite(c.condition) ? `Condition ${c.condition}%` : null]
            .filter(v => v !== null && v !== undefined && v !== '').join(' · ');
          /* v399 - seats against the people who ride: the catalogue seats
             figure against the household at home (usedCars.householdRidingSize). */
          const seats = Number(carCatalogRow(c)?.seats) || null;
          const riders = householdRidingSize(S);
          const fitLine = seats ? (riders > seats ? `Seats ${seats}, your household is ${riders}: not everyone fits in this one.` : riders > 1 ? `Seats ${seats}, room for your ${riders}.` : `Seats ${seats}.`) : null;
          return `
          <figure class="grg-bay">
            <figcaption>
              <span class="grg-plate mono">${esc(`${c.colorName ? c.colorName + ' ' : ''}${c.name}`)}</span>
              ${facts ? `<span class="grg-facts">${esc(facts)}</span>` : ''}
              <span class="grg-facts">Resale about <strong class="figs">${esc(aboutMoney(resale.value, S.country))}</strong> · Running costs ${esc(formatMoney(c.monthlyUpkeep, S.country))}/mo</span>
              <details class="grg-why"><summary>What you can sell it for</summary><span class="grg-facts">${esc(carResaleNote(resale))}</span></details>
              ${fitLine ? `<span class="grg-facts">${esc(fitLine)}</span>` : ''}
              ${c.ledger ? (() => {
                /* v494: the running total now carries registration money as well as fuel, running cost and repairs, and says what
                   it leaves out. Insurance is charged on the household, not on one car, so it is named as excluded. */
                const regPaid = Math.round(Number(c.registration && c.registration.totalPaid) || 0);
                const running = Math.round(c.ledger.fuel + c.ledger.upkeep + (c.ledger.repairs || 0) + regPaid);
                const regWord = regPaid > 0 ? `, including ${esc(formatMoney(regPaid, S.country))} of registration` : ', with no registration renewal paid yet';
                return `<span class="grg-facts">Paid ${esc(formatMoney(c.ledger.price, S.country))}. ${c.ledger.months > 0 ? `Running total ${esc(formatMoney(running, S.country))} over ${c.ledger.months} month${c.ledger.months === 1 ? '' : 's'}.` : 'No running costs yet.'}</span>${c.ledger.months > 0 ? `<details class="grg-why"><summary>What the running total counts</summary><span class="grg-facts">Fuel, running costs, repairs and registration${regWord}. Insurance is charged on the household, not on this car.</span></details>` : ''}`;
              })() : ''}
              ${line ? `<span class="grg-line">${esc(line)}</span>` : ''}
              ${renderVehicleRegistrationHtml(S, c)}
              ${renderRegistrationCostsHtml(S, c)}
              ${renderRunningCostsHtml(S, c)}
              ${renderRepairsHtml(S, c)}
              <span class="grg-actions">${(c.country || S.country) === 'egy' && canRenewRegistration(S, c) ? `<button class="btn btn-sm" data-action="renew-car-registration" data-id="${c.id}">Renew registration</button>` : ''}<button class="btn btn-sm" data-action="sell-car" data-id="${c.id}">Sell</button></span>
            </figcaption>
          </figure>`;
        }).join('')}
      </div>
    </div>
  `;
}

/* ============================================================================
   W133 THE PET CORNER — owned companion animals rendered as pens.
   DESIGN CALLS (disclosed):
   - One pen per animal from the S.pets record. The ink silhouette is a
     decorative stand-in keyed to the catalog species, not a portrait.
   - The italic line is the VERBATIM journal entry written at adoption
     ("Welcomed <name> (<species>) into your home!"), matched on the
     record's own name + species and printed only while the JOURNAL_KEEP-line
     journal still holds it. Two animals with the same name AND species
     share the same line rather than inventing one.
   - No adoption line in the journal -> the pen prints the recorded facts
     only; it never composes a sentence of its own.
   - Empty household -> renders '' (the catalog's invitation line below
     already covers that state; the corner itself claims nothing).
   - Feed / Play / Train / Vet buttons keep the exact pre-W133 logic and
     data-actions; only their layout moved inside the pen.
   ========================================================================== */
/* Ink silhouettes, one per catalog species, drawn in the game's ink color so
   they render identically on every device (no emoji font dependency). */
const PET_ART = {
  cat_mau: '<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><path fill="#2E2A20" d="M22 56c-3-12 0-22 6-26l-2-12 6 7c2-1 4-1 6 0l6-7-2 12c6 4 9 14 6 26z"/><path fill="none" stroke="#2E2A20" stroke-width="5" stroke-linecap="round" d="M22 56c-8-2-12-8-10-16"/></svg>',
  dog_golden: '<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><path fill="#2E2A20" d="M10 26l6-4 4 4h18l4-8 8-2 6 6-4 6v6l-4 4v18h-6V42l-6-2H26l-4 4v12h-6V44l-6-4z"/><path fill="none" stroke="#2E2A20" stroke-width="5" stroke-linecap="round" d="M10 26c-4-4-4-10 0-14"/></svg>',
  dog_shepherd: '<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><path fill="#2E2A20" d="M10 26l6-4 4 4h18l4-8 8-2 6 6-4 6v6l-4 4v18h-6V42l-6-2H26l-4 4v12h-6V44l-6-4z"/><path fill="none" stroke="#2E2A20" stroke-width="5" stroke-linecap="round" d="M10 26c-4-4-4-10 0-14"/></svg>',
  bird_parrot: '<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><path fill="#2E2A20" d="M30 10c8 0 12 6 12 12l8 2-8 4c0 10-4 18-10 24l-4-8-8 12 4-16c-4-6-4-14 0-20 2-4 4-10 6-10z"/><path stroke="#2E2A20" stroke-width="4" stroke-linecap="round" d="M12 58h40"/></svg>',
  horse_arabian: '<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><path fill="#2E2A20" d="M12 28l6-4 4 2h16l2-10 6-4 8 6-2 8-4 4v24h-6V38l-8-2H26l-4 6v14h-6V42l-4-4z"/><path fill="none" stroke="#2E2A20" stroke-width="5" stroke-linecap="round" d="M12 28c-4-2-6-8-4-14"/></svg>',
  falcon_saker: '<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><path fill="#2E2A20" d="M28 8c8 0 12 6 12 12l9 3-9 4c0 8-2 16-8 22l-2-10-6 14 2-17c-5-5-6-13-3-19 2-4 3-9 5-9z"/><path stroke="#2E2A20" stroke-width="4" stroke-linecap="round" d="M14 56h36"/></svg>'
};
const petArt = (specId) => PET_ART[specId] || icon('paw', 44);
export function renderPetCornerHtml(S) {
  const pets = S.pets || [];
  if (!pets.length) return '';
  const journalLineFor = (pt) => {
    const e = (S.journal || []).find(en => en && typeof en.text === 'string'
      && /^Welcomed /.test(en.text) && / into your home!$/.test(en.text)
      && en.text.includes(pt.name) && en.text.includes(`(${pt.species})`));
    return e ? e.text : null;
  };
  return `
    <div class="pcr-box">
      <div class="pcr-head">
        <h3>${icon('paw', 18)} The Pet Corner</h3>
        <span class="muted">${pets.length} animal${pets.length > 1 ? 's' : ''}</span>
      </div>
      <div class="pcr-grid">
        ${pets.map(pt => {
          const st = petStats(pt);
          const feedCost = petFeedCostLocal(S, pt);
          const vetCost = petVetCostLocal(S, pt);
          const line = journalLineFor(pt);
          
          return `
          <figure class="pcr-pen">
            <div class="pcr-floor"><span class="pcr-animal">${petArt(pt.specId)}</span></div>
            <figcaption>
              <span class="pcr-tag mono">${esc(pt.name)}</span>
              <span class="pcr-facts">${esc(pt.species)} · Adopted ${pt.adoptedYear}</span>
              <span class="pcr-facts">Health <strong>${Math.round(st.health)}%</strong> · Happiness <strong>${Math.round(st.happiness)}%</strong> · Obedience <strong>${Math.round(st.obedience)}%</strong></span>
              <span class="pcr-facts">Care &amp; Vet Food <strong class="figs">${esc(formatMoney(Math.round(convertCurrency(pt.upkeepUsd || 25, 'usa', S.country, S.year)), S.country))}/mo</strong></span>
              ${line ? `<span class="pcr-line">${esc(line)}</span>` : ''}
              <span class="pcr-actions">
                ${S.money.cash < feedCost
                  ? `<span class="hud-pill">Feeding costs ${esc(formatMoney(feedCost, S.country))}, ${esc(cashHoldWords(S.money.cash, S.country))}</span>`
                  : `<button class="btn btn-sm" data-action="pet-feed" data-id="${pt.id}">Feed (${esc(formatMoney(feedCost, S.country))})</button>`}
                <button class="btn btn-sm" data-action="pet-play" data-id="${pt.id}">Play</button>
                <button class="btn btn-sm" data-action="pet-train" data-id="${pt.id}">Train</button>
                ${st.health >= 95
                  ? `<span class="hud-pill">${esc(pt.name)} is in perfect health. No vet visit needed</span>`
                  : S.money.cash < vetCost
                  ? `<span class="hud-pill">A vet visit costs ${esc(formatMoney(vetCost, S.country))}. ${esc(cashHoldWords(S.money.cash, S.country, true))}</span>`
                  : `<button class="btn btn-sm" data-action="pet-vet" data-id="${pt.id}">Take to the Vet (${esc(formatMoney(vetCost, S.country))})</button>`}
              </span>
            </figcaption>
          </figure>`;
        }).join('')}
      </div>
    </div>
  `;
}

/* ============================================================================
   TAB 6: LIFESTYLE (3D Car Showroom 1,111 Models | Shop 1,293 Items | 102 Trips + Hajj/Umrah | Medical & IVF | Courts & Crime)
   ========================================================================== */
export function renderLifestyleTabHtml(S, uiState = {}) {
  ensureExtendedState(S);
  const ageNow = S.player?.age ?? 0;
  /* Doctors have their own tab and courts sit under Passport & law;
     Lifestyle is only what a player buys, wears, keeps and travels to.
     Old lifeSub values 'medical'/'legal' still render their content
     below for saved deep links, without a pill here. */
  const allSubs = [
    { id: 'cars', label: 'Cars' },
    /* v2.42 — subtab label names Hajj only for Muslim players (card inside is gated the same way); others see a neutral trips label. */
    { id: 'travel', label: ['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase()) ? 'Trips & pilgrimage' : 'Trips' },
    { id: 'shop', label: 'Shopping' },
    { id: 'appearance', label: 'Looks & clothes' },
    { id: 'pets', label: 'Pets' }
  ].filter(s => ageNow >= (LIFESTYLE_SUB_MIN_AGE[s.id] || 0));
  const defaultSub = allSubs.some(s => s.id === 'cars') ? 'cars' : (allSubs.some(s => s.id === 'appearance') ? 'appearance' : allSubs[0].id);
  const sub = (allSubs.some(s => s.id === uiState.lifeSub) || ['medical', 'legal'].includes(uiState.lifeSub)) ? uiState.lifeSub : defaultSub;
  /* v414 (mine, disclosed): the hard-life toggle used to ride the shared nav, so it repeated at the
     top of every Lifestyle subtab. It now renders once, on the subtab the tab opens to (the first
     pill), with the same button, state and wording. */
  const hardLifeRow = `<div class="item-row hard-life-row"><div><strong>Hard life events</strong><br><span class="muted">Break-ins, robbery and work trouble can happen. Off means none.</span></div><button class="btn btn-sm ${S.prefs?.hardLifeEvents === false ? '' : 'btn-navy'}" data-action="toggle-hard-life" aria-pressed="${S.prefs?.hardLifeEvents !== false}">${S.prefs?.hardLifeEvents === false ? 'Off' : 'On'}</button></div>`;
  const nav = renderSubtabs('lifestyle', allSubs, sub) + (sub === defaultSub ? hardLifeRow : '');

  if (sub === 'appearance') return renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'appearance'), 'Looks & clothes') + nav + renderAppearanceStudioSubtabHtml(S);
  if (sub === 'shop') return renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'shop'), 'Shops') + nav + renderShoppingMallSubtabHtml(S, uiState);
  if (sub === 'pets') return renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'pets'), 'Pets') + nav + renderPetsSubtabHtml(S);
  if (sub === 'travel') return nav + renderTravelAndHajjSubtabHtml(S, uiState);
  if (sub === 'medical') return renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'medical'), 'Doctors & hospitals') + nav + renderMedicalAndSurgeriesSubtabHtml(S);
  if (sub === 'legal') return renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'legal'), 'Courts & the law') + nav + renderCourtsAndCrimeSubtabHtml(S);

  return nav + renderCarShowroomSubtabHtml(S, uiState);
}

export function renderMedicalTabHtml(S) {
  ensureExtendedState(S);
  return renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'medical'), 'Doctors & hospitals') + renderMedicalAndSurgeriesSubtabHtml(S);
}

function renderAppearanceStudioSubtabHtml(S) {
  const p = S.player;
  const app = p.appearance || {};
  const tailorFee = Math.round(convertCurrency(180, 'usa', S.country, S.year));

  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>Your look</h2>
        <span class="hud-pill">Looks: ${Math.round(p.vitals.looks || 65)}% · People skills: ${Math.round(S.skills?.charisma || 45)}</span>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start">
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px;background:var(--bg-subtle);border:1px solid var(--line-strong);border-radius:14px">
          ${renderPortraitSvg(p, 152, { isMilitaryActive: S.legal.military.status === 'active_duty' })}
          <strong style="font-size:0.9rem">${esc(p.fullName)}</strong>
          ${app.tailored ? '<span class="muted" style="font-size:0.75rem">✓ Tailored clothes</span>' : ''}
        </div>

        <div style="flex:1;min-width:260px;display:flex;flex-direction:column;gap:12px">
          <details class="tap-section" data-panel="looks-portrait" style="padding:10px 12px;background:var(--bg-subtle);border:1px solid var(--line-strong);border-radius:10px">
            <summary><span>Portrait style</span><span class="muted">${app.portraitMode === 'vector' ? 'Drawn portrait you can adjust' : 'Ink and watercolor drawing'}</span></summary>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px">
              <div class="ui-cluster ui-cluster-tight">
                <button type="button" class="btn btn-sm ${app.portraitMode !== 'vector' ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="portraitMode" data-val="ink">Ink and watercolor drawing</button>
                <button type="button" class="btn btn-sm ${app.portraitMode === 'vector' ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="portraitMode" data-val="vector">Drawn portrait you can adjust</button>
              </div>
            </div>
            <div class="ui-cluster ui-cluster-tight">
              ${INK_PORTRAIT_ARCHETYPES.filter(ia => inkArchetypeFits(ia, p) || (app.inkArchetype || 'auto') === ia.id).map(ia => `
                <button type="button" class="btn btn-sm ${(app.portraitMode !== 'vector' && (app.inkArchetype || 'auto') === ia.id) ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="inkArchetype" data-val="${ia.id}">
                  ${esc(ia.label)}
                </button>
              `).join('')}
            </div>
          </details>

          <details class="tap-section" data-panel="looks-face">
            <summary><span>1. Face shape</span><span class="muted">${esc((FACE_SHAPES.find(f => f.id === (app.faceShapeIdx ?? 1)) || {}).label || '')}</span></summary>
            <div class="ui-cluster ui-cluster-tight">
              ${FACE_SHAPES.map(fs => `
                <button type="button" class="btn btn-sm ${(app.faceShapeIdx ?? 1) === fs.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="faceShapeIdx" data-val="${fs.id}">${esc(fs.label)}</button>
              `).join('')}
            </div>
          </details>

          <details class="tap-section" data-panel="looks-skin">
            <summary><span>2. Skin and eye colour</span><span class="muted">${esc((SKIN_PALETTES.find(f => f.id === (app.skinToneIdx ?? 2)) || {}).label || '')}</span></summary>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">
              ${SKIN_PALETTES.map(sk => `
                <button type="button" class="btn btn-sm ${(app.skinToneIdx ?? 2) === sk.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="skinToneIdx" data-val="${sk.id}">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:99px;background:${sk.base};border:1px solid #191716"></span> ${esc(sk.label)}
                </button>
              `).join('')}
            </div>
            <div class="ui-cluster ui-cluster-tight">
              ${IRIS_COLORS.map(ir => `
                <button type="button" class="btn btn-sm ${(app.irisIdx ?? 0) === ir.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="irisIdx" data-val="${ir.id}">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:99px;background:${ir.inner};border:1px solid ${ir.outer}"></span> ${esc(ir.label)}
                </button>
              `).join('')}
            </div>
          </details>

          <details class="tap-section" data-panel="looks-hair">
            <summary><span>3. Hair and headwear</span><span class="muted">${esc((HAIR_STYLES.find(f => f.id === (app.hairStyleIdx ?? 0)) || {}).label || '')}</span></summary>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">
              ${HAIR_STYLES.map(hs => `
                <button type="button" class="btn btn-sm ${(app.hairStyleIdx ?? 0) === hs.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="hairStyleIdx" data-val="${hs.id}">${esc(hs.label)}</button>
              `).join('')}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">
              ${HAIR_COLORS.map(hc => `
                <button type="button" class="btn btn-sm ${(app.hairColorIdx ?? 0) === hc.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="hairColorIdx" data-val="${hc.id}">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:99px;background:${hc.main}"></span> ${esc(hc.label)}
                </button>
              `).join('')}
            </div>
            <div class="ui-cluster ui-cluster-tight">
              ${HEADWEAR_STYLES.map(hw => `
                <button type="button" class="btn btn-sm ${(app.headwearMode || 'auto') === hw.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="headwearMode" data-val="${hw.id}">${esc(hw.label)}</button>
              `).join('')}
            </div>
          </details>

          ${p.gender === 'm' && p.age >= 18 ? `
            <details class="tap-section" data-panel="looks-beard">
              <summary><span>4. Beard</span><span class="muted">${esc((BEARD_STYLES.find(f => f.id === (app.beardStyleIdx ?? (app.beard ? 2 : 0))) || {}).label || '')}</span></summary>
              <div class="ui-cluster ui-cluster-tight">
                ${BEARD_STYLES.map(bs => `
                  <button type="button" class="btn btn-sm ${(app.beardStyleIdx ?? (app.beard ? 2 : 0)) === bs.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="beardStyleIdx" data-val="${bs.id}">${esc(bs.label)}</button>
                `).join('')}
              </div>
            </details>
          ` : ''}

          <details class="tap-section" data-panel="looks-glasses">
            <summary><span>${p.gender === 'm' && p.age >= 18 ? '5' : '4'}. Glasses and clothes</span><span class="muted">${esc((WARDROBE_STYLES.find(f => f.id === (app.wardrobeIdx ?? 0)) || {}).label || '')}</span></summary>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">
              ${EYEWEAR_STYLES.map(ew => `
                <button type="button" class="btn btn-sm ${(app.eyewearIdx ?? (app.glasses ? 1 : 0)) === ew.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="eyewearIdx" data-val="${ew.id}">${esc(ew.label)}</button>
              `).join('')}
            </div>
            ${/* Batch33 audit: picking clothes first time as an adult pays
                  the tailor fee in the engine; the price sat under the
                  portrait, far from the buttons that charge it. It now
                  sits with those buttons, exact, once. */''}
            ${!app.tailored && p.age >= 18 ? `<div class="muted" style="font-size:0.78rem;margin-bottom:6px">First clothes pick also pays the tailor: ${esc(formatMoney(tailorFee, S.country))}${S.money.cash < tailorFee ? ' when you can pay it; picking now is free' : ''}.</div>` : ''}
            <div class="ui-cluster ui-cluster-tight">
              ${WARDROBE_STYLES.map(ws => `
                <button type="button" class="btn btn-sm ${(app.wardrobeIdx ?? 0) === ws.id ? 'btn-navy' : ''}" data-action="edit-appearance" data-field="wardrobeIdx" data-val="${ws.id}">${esc(ws.label)}</button>
              `).join('')}
            </div>
          </details>
        </div>
      </div>
    </div>

    <details class="card tap-section" data-panel="looks-barber">
      <summary><span>Barber and salon</span><span class="muted">${app.haircut ? `${esc(app.haircut.label)} (${app.haircut.year})` : 'No haircut yet'}</span></summary>
      ${HAIRCUT_STYLES.map(hs => {
        const fee = Math.round(eraUsdCost(hs.priceUsd, S.country, S.year));
        const afford = S.money.cash >= fee;
        return `
          <div class="item-row">
            <div class="item-row-main">
              <strong>${esc(hs.label)}</strong>
              <span>${esc(formatMoney(fee, S.country))} · Looks +${hs.looks}${hs.charisma ? ` · People skills +${hs.charisma}` : ''}${app.haircut && app.haircut.styleId === hs.id ? ' · ✓ Current cut' : ''}</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">
              <button class="btn btn-sm ${afford ? 'btn-primary' : ''}" data-action="get-haircut" data-id="${hs.id}" ${afford ? '' : 'disabled'}>Get a haircut</button>
              ${afford ? '' : lockReason('Not enough cash for this haircut', `Need ${formatMoney(fee - S.money.cash, S.country)} more`)}
            </div>
          </div>
        `;
      }).join('')}
    </details>

    <details class="card tap-section" data-panel="looks-clothes">
      <summary><span>Clothes</span><span class="muted">${app.outfit ? `Wearing: ${esc(app.outfit.label)} (${app.outfit.year})` : 'No outfit bought yet'}</span></summary>
      ${OUTFIT_STYLES.map(os => {
        const fee = Math.round(eraUsdCost(os.priceUsd, S.country, S.year));
        const afford = S.money.cash >= fee;
        return `
          <div class="item-row">
            <div class="item-row-main">
              <strong>${esc(os.label)}</strong>
              <span>${esc(formatMoney(fee, S.country))} · Looks +${os.looks} · People skills +${os.charisma}${app.outfit && app.outfit.styleId === os.id ? ' · ✓ Wearing now' : ''}</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">
              <button class="btn btn-sm ${afford ? 'btn-primary' : ''}" data-action="buy-outfit" data-id="${os.id}" ${afford ? '' : 'disabled'}>Buy and wear</button>
              ${afford ? '' : lockReason('Not enough cash for this outfit', `Need ${formatMoney(fee - S.money.cash, S.country)} more`)}
            </div>
          </div>
        `;
      }).join('')}
    </details>
  `;
}

function renderPetsSubtabHtml(S) {
  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('paw', 18)} Pets (${(S.pets || []).length}/4)</h2>
        <span class="muted">A pet makes home happier and calmer</span>
      </div>
${renderPetCornerHtml(S)}
      <details class="tap-section" data-panel="pets-adopt"><summary><span>Pets you can adopt (${PET_CATALOG.length})</span><span class="hud-pill">from about ${esc(aboutMoney(Math.min(...PET_CATALOG.map(spec => Math.round(convertCurrency(spec.usd, 'usa', S.country, S.year)))), S.country))} to adopt</span></summary>
      ${PET_CATALOG.map(spec => {
        const fee = Math.round(convertCurrency(spec.usd, 'usa', S.country, S.year));
        const upkeep = Math.round(convertCurrency(spec.upkeepUsd, 'usa', S.country, S.year));
        return `
          <div class="item-row">
            <div class="item-row-main">
              <strong>${esc(spec.label)}</strong>
              <span>To adopt and first vet visit: <strong class="figs">${esc(formatMoney(fee, S.country))}</strong> · Food and care: ${esc(formatMoney(upkeep, S.country))}/mo · Happiness +${petAdoptionBoost(S, spec).hapBoost}${S.pets.length ? ' (a smaller lift, you already have a pet)' : ''}</span>
            </div>
            <button class="btn btn-sm ${S.money.cash >= fee && S.player.age >= 18 ? 'btn-primary' : ''}" data-action="adopt-pet" data-id="${spec.id}" ${(S.player.age >= 18 && S.pets.length < 4 && S.money.cash >= fee) ? '' : 'disabled'}>Adopt</button>
            ${(S.player.age >= 18 && S.pets.length < 4 && S.money.cash >= fee) ? '' : lockReason(S.player.age < 18 ? 'Your parents decide about a pet in their home. Adopt your own from 18' : S.pets.length >= 4 ? 'You already have 4 pets. The most you can keep' : 'Not enough cash to adopt', S.player.age < 18 || S.pets.length >= 4 ? '' : `Need ${formatMoney(fee - S.money.cash, S.country)} more`)}
          </div>
        `;
      }).join('')}
      </details>
    </div>
  `;
}

/* c34: the Egyptian price rows were read in late 2026. A year before that has no Egyptian price, and a converted one is not shown. */
function egyPriceCurrent(S, id) { const r = egyPriceForYear(id, S.year); return !!r && egyPriceEgp(r) != null; }

/* c32: land zoning and finish ids read as plain words, never as raw ids */
const ZONING_WORDS = { residential_villas: 'villas', resort_chalet: 'holiday chalets', mixed_use: 'homes and shops', residential: 'homes', commercial: 'shops and offices', agricultural: 'farmland', industrial: 'workshops and factories' };
function zoningWord(z) { const k = String(z || 'residential'); return ZONING_WORDS[k] || k.replace(/_/g, ' '); }
const FINISH_WORDS = { royal_smart: 'top finish, marble', ultra_super_lux: 'most fancy finish', super_lux: 'very fancy finish', standard: 'full finish', semi_finished: 'half finished', core_shell: 'bare walls, no finish' };
function finishWord(f) { const k = String(f || 'standard'); return FINISH_WORDS[k] || k.replace(/_/g, ' '); }

export function renderCarShowroomSubtabHtml(S, uiState) {
  /* v494: Egypt is the one showroom checked against the distributor lineups, so a model absent from every Egyptian lineup
     is not offered there. Rows the check could not settle stay, and no other country's list is touched. */
  /* the lineup check was made in 2026, so it speaks for 2026 only: an earlier year is listed on the strength of a price printed in that era */
  const egyListed = (c) => { if (S.year < EGY_CURRENT_LIST_YEAR) return true; const a = egyAvailabilityFor(c.brandName, c.model); return !a || a.status !== 'not_sold'; };
  const eraCars = CARS_MEGA_CATALOG.filter(c => carSoldInCountry(c, S.country) && c.yearFrom <= S.year && c.yearTo >= S.year
    && (carOnShowroomFloor(c, S.year) || (S.country === 'egy' && egyPriceCurrent(S, c.id))) /* a sourced Egyptian list price replaces the row, so the window gates only the converted dollar figure */
    && (S.country !== 'egy' || (egyListed(c) && egyPriceCurrent(S, c.id))) /* c34: in Egypt a car without an Egyptian price is not listed at a converted one */
    /* a trim is offered as a variant of its base model, not as a car of its own */
    && !isTrimRow(c));
  const q = String(uiState.carQuery || '').trim().toLowerCase();
  const clsFilter = uiState.carClass || 'all';
  const filtered = eraCars.filter(c => {
    if (clsFilter !== 'all' && c.class !== clsFilter) return false;
    if (q && !searchHit(`${c.brandName} ${c.model} ${c.body}`, q)) return false;
    return true;
  });

  const colorIdx = Number(uiState.carColorIdx || 0) % CAR_COLORS.length;
  const selColor = CAR_COLORS[colorIdx] || CAR_COLORS[0];
  const selTrim = S.country === 'egy' ? CAR_TRIMS[0] : (CAR_TRIMS.find(t => t.id === uiState.carTrimId) || CAR_TRIMS[0]); /* c34: the percent trims are not Egyptian list trims, so Egypt shows none */
  const previewCar = filtered[0] || eraCars[0] || CARS_MEGA_CATALOG[0];
  const licValid = S.drivingLicence?.valid && S.drivingLicence.expiresYear > S.year;
  /* Batch25: the showroom printed the first 26 cars and stopped, with no
     count — every other car was unreachable except by search, and a class
     pick still cut at 26 in silence. Every car the filter chose is on the
     page now, folded by brand when the list is long (cheapest brand
     first, cheapest car first inside), like the shop shelves. A short
     list, a search result, is not folded. */
  const carPriceLocal = (car) => {
    const egyEgp = S.country === 'egy' ? egyPriceEgp(egyPriceForYear(car.id, S.year)) : null;
    return egyEgp != null ? egyEgp : Math.round(convertCurrency(car.priceUsd2026 * selTrim.mult, 'usa', S.country, S.year));
  };
  const foldCars = filtered.length > 26;
  const CAR_CLASS_WORDS = { econ: 'Small cars', compact: 'Compact cars', mid: 'Family cars', suv: 'SUVs', exec: 'Executive cars', lux: 'Luxury cars', sport: 'Sports cars', hyper: 'Supercars', ev: 'Electric cars', truck: 'Trucks', minivan: 'Family vans', van: 'Vans', full: 'Big family cars', premium: 'Premium cars', luxury: 'Luxury cars' };
  const carClassGroups = [];
  if (foldCars) {
    for (const cl of Object.keys(CAR_CLASS_WORDS)) {
      const inClass = filtered.filter(c => c.class === cl);
      if (!inClass.length) continue;
      const brands = [];
      for (const car of inClass) {
        let g = brands.find(x => x.label === car.brandName);
        if (!g) { g = { label: car.brandName, cls: cl, cars: [], lo: Infinity }; brands.push(g); }
        g.cars.push(car);
        g.lo = Math.min(g.lo, carPriceLocal(car));
      }
      for (const g of brands) g.cars.sort((a, b) => carPriceLocal(a) - carPriceLocal(b));
      brands.sort((a, b) => a.lo - b.lo);
      carClassGroups.push({ key: cl, label: CAR_CLASS_WORDS[cl], brands,
        count: inClass.length, lo: Math.min(...brands.map(g => g.lo)) });
    }
    /* a class the words do not name still shows, under its own code */
    const named = new Set(Object.keys(CAR_CLASS_WORDS));
    const rest = filtered.filter(c => !named.has(c.class));
    if (rest.length) carClassGroups.push({ key: 'other', label: 'Other cars', count: rest.length,
      lo: Math.min(...rest.map(carPriceLocal)),
      brands: [{ label: 'All makes', cls: 'other', cars: [...rest].sort((a, b) => carPriceLocal(a) - carPriceLocal(b)), lo: Math.min(...rest.map(carPriceLocal)) }] });
  }
  const orderedCars = foldCars ? carClassGroups.flatMap(g => g.brands.flatMap(b => b.cars)) : filtered;
  const carClassHeadOf = new Map(carClassGroups.map(g => [g.brands[0].cars[0], g]));
  const carBrandHeadOf = new Map(carClassGroups.flatMap(g => g.brands.map(b => [b.cars[0], b])));
  const carBrandTailOf = new Set(carClassGroups.flatMap(g => g.brands.map(b => b.cars[b.cars.length - 1])));
  const carClassTailOf = new Set(carClassGroups.map(g => { const b = g.brands[g.brands.length - 1]; return b.cars[b.cars.length - 1]; }));
  const carHeadHtml = (car) => {
    const cg = carClassHeadOf.get(car), bg = carBrandHeadOf.get(car);
    return (cg ? `<details class="tap-section" data-panel="cars-by-class-${panelSlug(cg.key)}"><summary><span>${esc(cg.label)}</span><span class="hud-pill">${cg.count} car${cg.count === 1 ? '' : 's'} · from about ${esc(aboutMoney(cg.lo, S.country))}</span></summary>` : '')
      + (bg ? `<details class="tap-section" data-panel="cars-by-brand-${panelSlug(bg.cls)}-${panelSlug(bg.label)}"><summary><span>${esc(bg.label)}</span><span class="hud-pill">${bg.cars.length} car${bg.cars.length === 1 ? '' : 's'} · from about ${esc(aboutMoney(bg.lo, S.country))}</span></summary>` : '');
  };
  const carTailHtml = (car) => (carBrandTailOf.has(car) ? '</details>' : '') + (carClassTailOf.has(car) ? '</details>' : '');
  /* Batch50 audit: the class/brand fold starts over 26 cars, so a
     chosen class or search of 12-26 printed every head flat
     (Compact 21 cars, 175 visible words). Ten stay in sight; the
     rest fold under one More cars head with their count and
     cheapest price, every car and price still on the page. */
  const moreCars = !foldCars && orderedCars.length >= 12 ? orderedCars.slice(10) : [];
  const carCapHead = (car) => moreCars.length && car === moreCars[0]
    ? `<details class="tap-section" data-panel="cars-more"><summary><span>More cars (${moreCars.length})</span><span class="hud-pill">from about ${esc(aboutMoney(Math.min(...moreCars.map(carPriceLocal)), S.country))} · tap to open</span></summary>` : '';
  const carCapTail = (car) => moreCars.length && car === moreCars[moreCars.length - 1] ? '</details>' : '';
  return `
    ${renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'cars'), `The cars on sale in ${S.year}`)}
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('car', 18)} Cars and licence</h2>
        ${licValid
          /* A VALID LICENCE IS A STATUS, NOT A BUTTON. It used to be a button that read "Licence Valid (1999)" and, pressed,
             took the exam fee again and moved the expiry ten years out from today. A status prints and does nothing. */
          ? `<span class="muted mono ui-note-xs">✓ Valid to ${S.drivingLicence.expiresYear}</span>`
          : (() => {
            const { fee, renewal } = drivingLicenceFee(S);
            /* Batch12: the button carries the engine's own gates. A child
               was offered a licence the tap then refused; empty pockets
               likewise. Locked, with the figure, in plain words. */
            const ageMin = drivingLicenceAgeMin(S);
            const lock = S.player.age < ageMin
              ? lockReason(`Driving licence opens at ${ageMin}`, `You are ${S.player.age}`)
              : S.money.cash < fee
                ? lockReason('Not enough cash for the licence', `Need ${esc(formatMoney(Math.round(fee - S.money.cash), S.country))} more`)
                : '';
            return `<button class="btn btn-sm btn-primary" data-action="get-licence" ${lock ? 'disabled' : ''}>${renewal ? 'Renew licence' : 'First licence'} · ${esc(formatMoney(fee, S.country))}</button>${lock}`;
          })()}
      </div>
      ${!licValid && !drivingLicenceFee(S).renewal ? '<p class="muted" style="margin:0 0 10px;font-size:0.8rem">Covers forms, medical, tax and insurance.</p>' : ''}

      ${/* Batch30 audit: the licence card printed straight on the cars
           page, repeating the fee on the button above it. It folds with
           its state on the head; an expired licence stays open, because
           renewing it is the choice waiting on the player. */
        `<details class="tap-section" data-panel="cars-licence-card"${S.drivingLicence?.valid && S.drivingLicence.expiresYear <= S.year ? ' open' : ''}><summary><span>Your licence card</span><span class="hud-pill">${licValid ? `Valid to ${S.drivingLicence.expiresYear}` : S.drivingLicence?.valid ? 'Expired · renew inside' : 'No licence yet'}</span></summary>${renderLicenceCardHtml(S)}</details>`}
      ${/* Licence, getting around, insurance, preview and garage all
           printed straight (about 524 visible words). Getting around
           and the garage fold with their fact on the head; insurance
           folds too, unless driving uninsured is illegal right now,
           when the choice waiting on the player stays open. */
        `<details class="tap-section" data-panel="cars-getting-around"><summary><span>Getting around</span><span class="hud-pill">${(S.cars || []).length} car${(S.cars || []).length === 1 ? '' : 's'} · You live in ${esc(settlementPhrase(S))}</span></summary>${renderGettingAroundHtml(S)}</details>`}
      ${(() => { const urgent = (S.cars || []).length > 0 && getAutoInsuranceTier(S) === 'none' && carInsuranceLaw(S.country, S.year).mandatory;
        const tierLabel = CAR_INSURANCE_TIERS[getAutoInsuranceTier(S)]?.label || 'No insurance';
        const prem = monthlyAutoInsurancePremium(S);
        return `<details class="tap-section" data-panel="cars-insurance" open><summary><span>Car insurance</span><span class="hud-pill">${(S.cars || []).length ? `${esc(tierLabel)}${prem > 0 ? ` · ${esc(formatMoney(Math.round(prem), S.country))}/mo` : urgent ? ' · illegal here' : ''}` : 'No car yet'}</span></summary>${renderCarInsuranceHtml(S)}</details>`; })()}
      ${/* Fold-pages: insurance stays open, the cover choice in sight; urgent
           (uninsured where illegal) is named on the head. Batch45 audit: with no car matching — a search with no match,
            or Egypt in 1970/1985 where the page itself says the showroom
            has no car it can price — the preview fell back to the first
            catalogue car and offered its paint colours. A preview needs
            a car on the page. */''}
      ${filtered.length ? `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;background:var(--bg-canvas);padding:12px;border-radius:10px;margin-bottom:10px">
        <div style="flex:1;min-width:210px">
          <strong>Showroom Preview: ${esc(previewCar.brandName)} ${esc(previewCar.model)}</strong>
          <div class="muted">Paint colour: <strong>${esc(selColor.label)}</strong>.${S.country === 'egy' ? '' : ` Trim: <strong>${esc(selTrim.label)}</strong>${selTrim.mult > 1 ? `, which adds about ${Math.round((selTrim.mult - 1) * 100)}% to the price` : ', the standard equipment'}.`} ${previewCar.hp} horsepower${previewCar.seats ? `, ${previewCar.seats} seats` : ''}.</div>
          <div class="color-swatch-row" role="group" aria-label="Paint Color">
            ${CAR_COLORS.slice(0, 14).map((col, idx) => `
              <button type="button" class="color-swatch-btn ${idx === colorIdx ? 'active' : ''}" style="background:${col.hex}" title="${esc(col.label)}" aria-label="Paint: ${esc(col.label)}" data-action="pick-car-color" data-idx="${idx}"></button>
            `).join('')}
          </div>
          ${S.country === 'egy' ? '' : `<select class="filter-select" data-filter="carTrimId" aria-label="Car Trim">
            ${CAR_TRIMS.map(tr => `<option value="${tr.id}" ${tr.id === selTrim.id ? 'selected' : ''}>Trim: ${esc(tr.label)}${tr.mult > 1 ? ` (+${Math.round((tr.mult - 1) * 100)}% price)` : ''}</option>`).join('')}
          </select>`}
        </div>
      </div>` : ''}

      ${(S.cars || []).length ? `<details class="tap-section" data-panel="cars-garage"><summary><span>The Garage</span><span class="hud-pill">${S.cars.length} car${S.cars.length === 1 ? '' : 's'} · ${esc(S.cars[0].name)}</span></summary>${renderGarageHtml(S)}</details>` : ''}

      ${renderUsedCarsHtml(S)}

      ${S.country === 'egy' && eraCars.length === 0 ? '' : `<div class="catalog-filter-bar">
        <input type="search" class="filter-input" data-filter="carQuery" placeholder="Search car or brand" value="${esc(uiState.carQuery || '')}">
        <select class="filter-select" data-filter="carClass" aria-label="Vehicle Class">
          <option value="all" ${clsFilter === 'all' ? 'selected' : ''}>All Classes</option>
          ${Object.entries(CAR_CLASS_WORDS).map(([cl, word]) => `<option value="${cl}" ${clsFilter === cl ? 'selected' : ''}>${word}</option>`).join('')}
        </select>
      </div>`}

      ${S.country === 'egy' && S.year >= 1996 && S.year <= 2000 && filtered.length ? `<details style="margin:4px 0 8px"><summary style="font-size:0.78rem;cursor:pointer">How this was priced</summary><p class="muted ui-note-xs">These are Egyptian list prices from the Akhbar El Sayarat new-car price guide. The guide that survives is the 1998 one (the BMW is its 1997 model), the nearest to ${S.year}, so it is used for 1996 to 2000 only.</p></details>` : ''}
      ${S.country === 'egy' && S.year > 2000 && S.year < EGY_CURRENT_LIST_YEAR && filtered.length ? `<details style="margin:4px 0 8px"><summary style="font-size:0.78rem;cursor:pointer">How this was priced</summary><p class="muted ui-note-xs">Egyptian price lists from near ${S.year}; each car says its list year. A list is used for its year and two years either side, never across a devaluation. A car no list named is not shown.</p></details>` : ''}
      ${filtered.length === 0 ? `<p class="muted" style="padding:6px 0">${q ? 'No car matches that search.' : `${S.country === 'egy' && !q ? `The record has no Egyptian new-car price list for ${S.year}, so this showroom has no car it can price. No price is made up to fill the gap. The used lot above is open.` : `No ${clsFilter === 'all' ? '' : (CAR_CLASS_WORDS[clsFilter] || clsFilter).replace(/ cars$/, '').toLowerCase() + ' '}car is on sale in ${S.year}.`}`}</p>` : ''}
      ${filtered.length ? `<div class="muted ui-note-sm" style="margin:0 0 8px"><strong>New cars (${filtered.length})</strong>${foldCars ? ' · tap a type, then a brand' : ''}</div>` : ''}
      ${orderedCars.map(car => {
        /* v494: in Egypt the distributor's own price is the price. Where we have none, the row is a converted figure and says
           so on the row. The class-based customs multiplier is gone and is not replaced by another one. */
        const egyRow = S.country === 'egy' ? egyPriceForYear(car.id, S.year) : null;
        const pLocal = carPriceLocal(car);
        /* Phase A: quotes include registration and tax, and the down
           payment is the loan's real down share here, not a flat 25%. */
        const regFee = carRegistrationQuote(S, pLocal).feeLocal;
        const cashTotal = pLocal + regFee;
        const loanTerms = autoLoanTerms(S);
        const down25 = Math.round(pLocal * loanTerms.downPct) + regFee;
        /* Batch18: one-line card first — car and cash price — tap opens the
           loan figure, the other trims and the buy buttons. */
        return carCapHead(car) + carHeadHtml(car) + `
          <details class="item-row" data-panel="car-${esc(car.id)}" style="display:block">
            <summary class="tap-head"><span class="tap-name">${esc(car.brandName)} ${esc(car.model)}</span><span class="tap-fact"><strong class="figs ui-nowrap">${esc(formatMoney(cashTotal, S.country, true))}</strong> cash in full</span></summary>
            <div class="car-row-flex">
              <div class="item-row-main">
              <strong>${esc(car.brandName)} ${esc(car.model)} (${esc(car.body.toUpperCase())} · ${car.hp} HP)</strong>
              <span>Cash in full: <strong class="figs ui-nowrap">${esc(formatMoney(cashTotal, S.country, true))}</strong>, including ${esc(formatMoney(regFee, S.country))} registration and tax · ${Math.round(loanTerms.downPct * 100)}% Auto Loan Down, registration included: <span class="figs ui-nowrap">${esc(formatMoney(down25, S.country, true))}</span> · insurance ${esc(formatMoney(carInsuranceQuoteMonthly(S, pLocal, car.class, 'tp'), S.country))}/mo third-party or ${esc(formatMoney(carInsuranceQuoteMonthly(S, pLocal, car.class, 'compreh'), S.country))}/mo comprehensive${S.country === 'egy' ? ' · ' + esc(egyPriceLabel(egyRow)) : ''}${S.country === 'egy' && !egyRow ? ' · availability unconfirmed' : ''}${S.country === 'egy' && egyRow && egyRow.baseTrimPriced ? " · priced from its base model's entry trim" : ''}</span>
              ${(() => {
                /* a trim removed from this country's showroom must not survive as a variant of a base that stayed */
                const vs = variantsForBase(car.id).filter((v) => S.country !== 'egy' || ((S.year < EGY_CURRENT_LIST_YEAR || !((egyAvailabilityFor(v.row.brandName, v.row.model) || {}).status === 'not_sold')) && egyPriceCurrent(S, v.id)));
                if (!vs.length) return '';
                return `<span class="muted">Also sold as: ${vs.map(v => {
                  const vRow = S.country === 'egy' ? egyPriceForYear(v.id, S.year) : null;
                  const vEgp = egyPriceEgp(vRow);
                  const vLocal = vEgp != null ? vEgp : Math.round(convertCurrency(v.priceUsd2026, 'usa', S.country, S.year));
                  const vKind = S.country === 'egy' ? (vEgp != null ? 'Egyptian list price' : 'converted price') : '';
                  const vTotal = vLocal + carRegistrationQuote(S, vLocal).feeLocal;
                  return `${esc(v.label)} <strong class="figs">${esc(formatMoney(vTotal, S.country, true))}</strong> cash in full, registration included <button class="btn btn-sm" data-action="buy-showroom-car" data-id="${v.id}" data-loan="0" ${(S.player.age >= 18 && S.money.cash >= vTotal) ? '' : 'disabled'}>Buy</button>${vKind ? ' <span class="muted">' + esc(vKind) + '</span>' : ''}${v.suspectPrice ? ' <span class="muted">price unconfirmed</span>' : ''}`;
                }).join(' · ')}</span>`;
              })()}
              </div>
            </div>
            <div class="ui-cluster ui-cluster-tight">
              <button class="btn btn-sm btn-primary" data-action="buy-showroom-car" data-id="${car.id}" data-loan="0" ${(S.player.age >= 18 && S.money.cash >= cashTotal) ? '' : 'disabled'}>Cash</button>
              ${S.player.age < 18 ? lockReason('Buying a car opens at 18', `You are ${S.player.age}`) : S.money.cash < cashTotal ? lockReason('Not enough cash for this car, registration included', `Need ${esc(formatMoney(Math.round(cashTotal - S.money.cash), S.country)).replace(/ /g, '\u00A0')} more`) : ''}
              <button class="btn btn-sm" data-action="buy-showroom-car" data-id="${car.id}" data-loan="1" ${(S.player.age >= 18 && S.money.cash >= down25) ? '' : 'disabled'}>Auto Loan</button>
              ${S.player.age < 18 ? lockReason('Buying a car opens at 18', `You are ${S.player.age}`) : S.money.cash < down25 ? lockReason('Not enough cash for the down payment, registration included', `Need ${esc(formatMoney(Math.round(down25 - S.money.cash), S.country)).replace(/ /g, '\u00A0')} more`) : ''}
            </div>
          </details>
        ` + carTailHtml(car) + carCapTail(car);
      }).join('')}
    </div>
  `;
}

/* v677 - AN EMPTY CATEGORY SAYS SO IN THE SHOP'S OWN VOICE. The era patch makes the year filter strict, so a category can hold
   nothing that is on sale in the year the player is living in. A blank panel under the row reads as a bug, and a bare muted
   line reads as an error: this says what is true, in the shop's words, and says when the shelf fills again when the catalogue
   knows. It never invents an item and never shows a figure for something that cannot be bought. */
function shopEmptyHtml(S, { selCat, eraSel, q, catItems }) {
  const label = selCat === 'all' ? 'the shop' : String(shopCategoryLabel(selCat)).toLowerCase();
  let head = '';
  let body = '';
  if (eraSel === 'new') head = `Nothing new reached the shelves in ${S.year}.`;
  else if (eraSel === 'ending') head = `Nothing in ${label} stops being sold in ${S.year}.`;
  else if (q) head = `No item in ${label} matches "${q}".`;
  else if (selCat !== 'all') {
    /* the shop does not tell him what has not been made yet: no arrival year, only what is true today */
    const allGone = (catItems || []).length > 0 && (catItems || []).every(i => Number(i.yearTo) < Number(S.year));
    head = `Nothing in ${label} is on sale in ${S.year}.`;
    body = allGone ? 'Everything in it has been withdrawn.' : '';
  } else head = `Nothing is on sale in ${S.year}.`;
  return `<div class="shop-empty"><strong>${esc(head)}</strong>${body ? `<span>${esc(body)}</span>` : ''}</div>`;
}
function renderShoppingMallSubtabHtml(S, uiState) {
  /* v676s - THE SHELF HOLDS ONLY WHAT THE SHOP STOCKS. v674g taught the purchase guard that a retailer's rows are on sale only
     where and when that retailer traded, but the list still printed the whole global catalogue, so a 1998 Cairo shop showed 218
     rows, one of them an IKEA row it would refuse at the till, and a 2026 Cairo shop showed 248 with eight West Elm and CB2 rows
     it would refuse. The list, the header count, the "new" badge and the empty-category mark now read the same stocked set the
     guard reads: shopAvailableIn for the year, brandStockedIn for the country. The guard stays where it is as the second line. */
  const stockedIn = (i) => shopAvailableIn(i, S.year) && brandStockedIn(i.brand, S.country, S.year);
  const eraItems = SHOP_MEGA_CATALOG.filter(stockedIn);
  /* THE ROW HOLDS EVERY CATEGORY THE SHOP HAS HAD, NOT ONLY WHAT IS ON SALE TODAY. Building it from this year's items dropped a
     category the moment its items failed the year filter, and a missing category cannot say why it is missing. A category whose
     every item is still ahead of him is not shown at all: the shop does not announce what has not been made yet. */
  const knownCats = [...new Set(SHOP_MEGA_CATALOG.filter(i => Number(i.yearFrom) <= Number(S.year)).map(i => i.category))];
  const pickedCat = selCatOf(uiState);
  const cats = ['all', ...new Set(pickedCat !== 'all' ? [...knownCats, pickedCat] : knownCats)];
  const catItems = pickedCat === 'all' ? SHOP_MEGA_CATALOG : SHOP_MEGA_CATALOG.filter(i => i.category === pickedCat);
  const emptyCat = (ct) => ct !== 'all' && !eraItems.some(i => i.category === ct);
  const selCat = selCatOf(uiState);
  const hasNewOpt = eraItems.some(i => shopLaunchedIn(i, S.year)), hasEndingOpt = eraItems.some(i => i.yearTo === S.year);
  /* era-c1 0010: a remembered 'new'/'ending' choice that the year no longer offers falls back to all, so a hidden control cannot leave the list filtered. */
  const eraReq = uiState.shopEra || 'all';
  const eraSel = (eraReq === 'new' && hasNewOpt) || (eraReq === 'ending' && hasEndingOpt) ? eraReq : 'all'; /* v413: lifecycle filter - new this year / ending this year */
  const launchCount = eraItems.filter(i => shopLaunchedIn(i, S.year)).length;
  const q = String(uiState.shopQuery || '').trim().toLowerCase();
  const filtered = eraItems.filter(i => {
    if (selCat !== 'all' && i.category !== selCat) return false;
    if (eraSel === 'new' && !shopLaunchedIn(i, S.year)) return false;
    if (eraSel === 'ending' && i.yearTo !== S.year) return false;
    if (q && !searchHit(`${i.brand} ${i.name} ${i.category}`, q)) return false;
    return true;
  });
  const bnpl = BNPL_PROVIDERS[S.country] || BNPL_PROVIDERS.default;

  /* Catalogue grouping: a player scans, not scrolls hundreds of rows. The
     full filtered list stays on the page (the header count and the cards
     are one list), folded into sections by category, cheapest first inside
     each, 24 to a section. New-this-year rows form the first section.
     Only the first section is open;
     the rest expand from their summary, which names the count and the
     price range inside. A short list (a search, the new filter) is not
     folded at all. Prices and rows are untouched: this only orders and
     folds what the filter already chose. */
  const shopPrice = new Map(filtered.map(it => [it, shopItemPriceLocal(S, it)]));
  const shopCatRank = new Map();
  for (const it of filtered) {
    const r = shopCatRank.get(it.category) || { lo: Infinity };
    if (!shopLaunchedIn(it, S.year)) r.lo = Math.min(r.lo, shopPrice.get(it));
    shopCatRank.set(it.category, r);
  }
  filtered.sort((a, b) => {
    const ra = shopCatRank.get(a.category), rb = shopCatRank.get(b.category);
    return ((shopLaunchedIn(b, S.year) ? 1 : 0) - (shopLaunchedIn(a, S.year) ? 1 : 0))
      || (ra.lo - rb.lo) || String(a.category).localeCompare(String(b.category))
      || (shopPrice.get(a) - shopPrice.get(b));
  });
  const shopGroups = [];
  /* Batch50 audit: shelves only formed over 24 items, so a chosen
     category or search of 13-24 printed every card flat (Jewelry
     24 items, 436 visible words; Luxury 20, 397). A shelf holds
     twelve, so the fold starts past twelve: the first shelf stays
     open, the rest fold under their shelf head. */
  if (filtered.length > 12) {
    let cur = null;
    filtered.forEach((it, idx) => {
      const key = shopLaunchedIn(it, S.year) ? 'New this year' : shopCategoryLabel(it.category);
      /* Batch18: twelve to a section, so the one open section is a short
         shelf, not a long page. New this year keeps its whole run together. */
      const limit = key === 'New this year' ? 24 : 12;
      if (!cur || cur.label !== key || cur.count >= limit) {
        cur = { label: key, start: idx, count: 0, lo: Infinity, hi: -Infinity };
        shopGroups.push(cur);
      }
      cur.count++; cur.end = idx;
      cur.lo = Math.min(cur.lo, shopPrice.get(it));
      cur.hi = Math.max(cur.hi, shopPrice.get(it));
    });
  }
  /* Batch24: the fold itself was the long page. Egypt 2026, All: 82 shelf
     heads to scroll past (Furniture alone 21 of them), about 930 visible
     words before a tap. On the plain All shelf the shelves of one
     category fold under that category, so the page opens as a short menu
     of categories (15 heads in that life) and a tap opens its shelves. Every card,
     count and price stays; a chosen category, a search or the new/last
     year filter is not folded again, so what was asked for is in sight.
     New this year keeps its own shelf at the top, open, as before. */
  const shopCatFolds = [];
  if (selCat === 'all' && !q && eraSel === 'all') {
    for (const g of shopGroups) {
      if (g.label === 'New this year') continue;
      const last = shopCatFolds[shopCatFolds.length - 1];
      if (last && last.label === g.label && last.end === g.start - 1) {
        last.end = g.end; last.count += g.count;
        last.lo = Math.min(last.lo, g.lo); last.hi = Math.max(last.hi, g.hi);
      } else shopCatFolds.push({ label: g.label, start: g.start, end: g.end,
        count: g.count, lo: g.lo, hi: g.hi });
    }
  }
  /* Batch31 audit: same long menu as the builders — 15 kind heads under
     the open shelf. Ten kinds stay in sight, the rest fold under one
     More kinds head with their count and cheapest price. */
  const moreKinds = shopCatFolds.length > 12 ? shopCatFolds.slice(10) : [];
  /* Batch48 audit: a chosen category or a search was not folded again,
     so Furniture printed 21 shelf heads straight (394 visible words)
     and a phone search 8 heads (276). Five shelves stay in sight; the
     rest fold under one More shelves head with their item count and
     cheapest price. Every shelf, card and price stays on the page; the
     plain All page keeps its category folds and is unchanged. */
  const moreShelves = !shopCatFolds.length && shopGroups.length > 7 ? shopGroups.slice(5) : [];
  /* Lazy shelves: only the open shelf's items are printed. Every other
     shelf is its head (count and price range); tapping it opens that
     shelf and prints its items then. The header count still counts
     the whole filtered list, and every item is one tap away. */
  const openShelf = shopGroups.find(g => g.start === uiState.shopShelfStart) || shopGroups[0] || null;
  /* Batch34 audit: a shelf head is a summary of many prices, so its
     range reads about and rounded; each card inside keeps the exact
     price its Buy button charges. */
  const moneyRange = (lo, hi) => lo === hi ? `about ${esc(aboutMoney(lo, S.country))}`
    : `about ${esc(aboutMoney(lo, S.country))}–${esc(aboutMoney(hi, S.country))}`;
  const shopGroupHead = (idx) => {
    const g = shopGroups.find(x => x.start === idx);
    if (!g) return '';
    const fold = shopCatFolds.find(x => x.start === idx);
    const moreHead = fold && moreKinds.length && fold === moreKinds[0]
      ? `<details class="tap-section" data-panel="shop-more-kinds"${openShelf && moreKinds.some(x => openShelf.start >= x.start && openShelf.start <= x.end) ? ' open' : ''}><summary><span>More kinds (${moreKinds.length})</span><span class="hud-pill">${moreKinds.reduce((t, x) => t + x.count, 0)} items · from about ${esc(aboutMoney(Math.min(...moreKinds.map(x => x.lo)), S.country))} · tap to open</span></summary>` : '';
    const foldHead = fold
      ? moreHead + `<details class="tap-section" data-panel="shop-cat-fold-${panelSlug(fold.label)}"${openShelf && openShelf.start >= fold.start && openShelf.start <= fold.end ? ' open' : ''}><summary><span>${esc(fold.label)}</span><span class="hud-pill">${fold.count} item${fold.count === 1 ? '' : 's'} · ${moneyRange(fold.lo, fold.hi)}</span></summary>`
      : '';
    const shelvesHead = moreShelves.length && g === moreShelves[0]
      ? `<details class="tap-section" data-panel="shop-more-shelves"${openShelf && moreShelves.includes(openShelf) ? ' open' : ''}><summary><span>More shelves (${moreShelves.length})</span><span class="hud-pill">${moreShelves.reduce((t, x) => t + x.count, 0)} items · from about ${esc(aboutMoney(Math.min(...moreShelves.map(x => x.lo)), S.country))} · tap to open</span></summary>` : '';
    return `${foldHead}${shelvesHead}<details class="catalogue-group" data-catalogue-group="shop"${g === openShelf ? ' open' : ''}><summary data-action="shop-open-shelf" data-start="${g.start}">${esc(g.label)} · ${g.count} item${g.count === 1 ? '' : 's'} · ${moneyRange(g.lo, g.hi)}</summary>`;
  };
  /* Batch58 audit: the one open shelf printed all twelve of its cards
     flat (Egypt 2026 poor, 360 visible words, the longest page in the
     audit; a launch year's New this year shelf holds up to 24). Five
     cards stay in sight; the rest of that shelf fold under one tap
     card whose head carries the count and the cheapest folded price,
     every card, Buy button and More choices inside. Shelves already
     folded shut are unchanged, and a short list with no shelf is not
     folded again. */
  const firstShelf = openShelf;
  const moreItems = firstShelf && firstShelf.count > 7
    ? filtered.slice(firstShelf.start + 5, firstShelf.end + 1) : [];
  const moreItemsHead = (idx) => moreItems.length && idx === firstShelf.start + 5
    ? `<details class="tap-section" data-panel="shop-more-items"><summary><span>More items (${moreItems.length})</span><span class="hud-pill">from about ${esc(aboutMoney(Math.min(...moreItems.map(it => shopPrice.get(it))), S.country))} · tap to open</span></summary>` : '';
  const shopGroupFoot = (idx) => (moreItems.length && idx === firstShelf.end ? '</details>' : '')
    + (shopGroups.some(x => x.end === idx) ? '</details>' : '')
    + (shopCatFolds.some(x => x.end === idx) ? '</details>' : '')
    + (moreKinds.length && moreKinds[moreKinds.length - 1].end === idx ? '</details>' : '')
    + (moreShelves.length && moreShelves[moreShelves.length - 1].end === idx ? '</details>' : '');

  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>Shop</h2>
        <span class="hud-pill">${/* Batch46 audit: a shop search matching nothing read 0 items over its No item matches line. */ filtered.length === 0 ? 'No items' : `${filtered.length} item${filtered.length === 1 ? '' : 's'}`} · ${S.year}${filtered.filter(i => shopLaunchedIn(i, S.year)).length ? ` · ${filtered.filter(i => shopLaunchedIn(i, S.year)).length} new` : ''}</span>
      </div>

      ${S.inventory.length > 0 ? `
        <details class="tap-section" data-panel="shop-owned" style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid var(--line-soft)">
          <summary><span style="font-size:0.83rem;color:var(--brand-emerald)">Things you own (${S.inventory.length}):</span></summary>
          ${S.inventory.slice(0, 8).map(inv => {
            /* v405 wear-out: condition ages against the catalog working life;
               resale scales with it (appreciating assets never wear). */
            const cond = shopItemCondition(S, inv);
            const consumable = isConsumableItem(SHOP_MEGA_CATALOG.find(i => i.id === inv.catalogId));
            const wears = !inv.appreciates && !consumable && !!SHOP_MEGA_CATALOG.find(i => i.id === inv.catalogId && i.durabilityMonths < 9999);
            const resale = effectiveResaleLocal(S, inv);
            return `
            <div class="item-row">
              <div class="item-row-main">
                <strong>${esc(inv.name)} ${inv.appreciates ? '· ★ Goes up in value' : ''}</strong>
                <span>${consumable ? 'Used up over time' : `${wears ? `Condition: <strong>${esc(conditionWord(cond))} · ${cond}%</strong> · ` : ''}Resale: about <strong class="figs">${esc(aboutMoney(resale, S.country))}</strong>${cond === 0 && wears ? ' · worn out - repair it or sell it for parts' : ''}${wears && repairScarcityFactor(S, SHOP_MEGA_CATALOG.find(i => i.id === inv.catalogId)) > 1 ? ' · no longer made, parts are hard to find' : ''}`}</span>
              </div>
              <div class="ui-cluster ui-cluster-tight">
                ${wears && cond <= 50 ? `<button class="btn btn-sm" data-action="repair-item" data-id="${inv.id}">Repair · ${esc(formatMoney(repairCostLocal(S, inv), S.country))}</button>` : ''}
                ${wears && cond === 0 ? `<button class="btn btn-sm" data-action="sell-item-parts" data-id="${inv.id}">Sell for parts · about ${esc(aboutMoney(partsPayoutLocal(S, inv), S.country))}</button>` : ''}
                ${!consumable && (cond > 0 || !wears) ? `<button class="btn btn-sm" data-action="sell-item" data-id="${inv.id}">Sell it</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </details>
      ` : ''}

      <div class="catalog-filter-bar tap-bar">
        <span>Cash <strong>${esc(formatMoney(S.money.cash,S.country))}</strong></span>
        <input type="search" class="filter-input" data-filter="shopQuery" placeholder="Find an item" value="${esc(uiState.shopQuery || '')}">
        <select class="filter-select" data-filter="shopCat" aria-label="Shop Category">
          ${cats.map(ct => `<option value="${ct}" ${ct === selCat ? 'selected' : ''}>${esc(shopCategoryLabel(ct))}</option>`).join('')}
        </select>
        ${hasNewOpt || hasEndingOpt ? `<select class="filter-select" data-filter="shopEra" aria-label="Era">
          <option value="all" ${eraSel === 'all' ? 'selected' : ''}>ALL YEARS</option>
          ${hasNewOpt ? `<option value="new" ${eraSel === 'new' ? 'selected' : ''}>New this year</option>` : ''}
          ${hasEndingOpt ? `<option value="ending" ${eraSel === 'ending' ? 'selected' : ''}>Last year on sale</option>` : ''}
        </select>` : ''}
      </div>

      ${/* Batch21: two controls did the same job on the open page — the
            category list in the bar above and this row of buttons. The
            list stays where the cash and search are; the buttons fold
            into one tap menu, so the shelf starts higher. */''}
      <details class="tap-section" data-panel="shop-categories">
        <summary><span>Categories · showing ${esc(shopCategoryLabel(selCat))}</span><span class="hud-pill">Tap to pick one</span></summary>
        <div class="shop-categories" aria-label="Categories">${cats.map(ct=>`<button class="shop-category ${ct===selCat?'selected':''}${emptyCat(ct)?' is-empty':''}" data-action="shop-category" data-cat="${esc(ct)}">${shopCategoryIcon(ct,24)}<span>${esc(shopCategoryLabel(ct))}</span></button>`).join('')}</div>
        <div class="muted" style="margin:6px 0">${S.creditCards.length ? '' : 'No credit card yet <button class="btn btn-sm" data-action="shop-finance" data-sub="cards">Cards</button> · '}<button class="btn btn-sm" data-action="shop-finance" data-sub="banks">Bank loan</button> <span>Apply in Finance, then buy with cash.</span></div>
      </details>
      ${(S.shopWishlist || []).length > 0 ? `
        <details class="tap-section" data-panel="shop-wishlist" style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid var(--line-soft)">
          <summary><span style="font-size:0.83rem;color:var(--brand-emerald)">Saved for later (${S.shopWishlist.length})</span><span class="hud-pill">from ${esc(formatMoney(Math.min(...S.shopWishlist.map(w => w.priceLocal)), S.country))}</span></summary>
          ${S.shopWishlist.map(w => `
            <div class="item-row">
              <div class="item-row-main">
                <strong>${esc(w.name)}</strong>
                <span>${esc(formatMoney(w.priceLocal, S.country))} · ${S.money.cash >= w.priceLocal ? '✓ You can afford this now' : `Need ${esc(formatMoney(w.priceLocal - S.money.cash, S.country))} more`}</span>
              </div>
              <div class="ui-cluster ui-cluster-tight">
                ${S.money.cash >= w.priceLocal ? `<button class="btn btn-sm btn-primary" data-action="buy-shop-item" data-id="${w.catalogId}" data-pay="cash">Buy Now</button>` : ''}
                <button class="btn btn-sm" data-action="remove-shop-wishlist" data-id="${w.catalogId}">Remove</button>
              </div>
            </div>
          `).join('')}
        </details>
      ` : ''}

      ${filtered.length === 0 ? shopEmptyHtml(S, { selCat, eraSel, q, catItems }) : ''}
      ${/* v676j - THE GRID PRINTS EVERY ITEM THE HEADER COUNTS (play tester, 5 Dec 2026). The header read "575 items" and the
            grid printed 28 of them, with no way to reach the other 547: nine of thirty-seven watches, 542 of 570 items on All.
            Every filtered item is printed now, so the count and the cards are one list. */''}
      ${filtered.map((it, idx) => {
        if (shopGroups.length && !(idx >= openShelf.start && idx <= openShelf.end)) return `${shopGroupHead(idx)}${shopGroupFoot(idx)}`;
        const pLocal = shopItemPriceLocal(S, it); /* v413: the ONE era-aware price - card, charge and quotes never drift */
        const affordCash = S.money.cash >= pLocal;
        const wished = (S.shopWishlist || []).some(w => w.catalogId === it.id);
        const ownedSameCat = (S.inventory || []).find(inv => inv.category === it.category);
        const nextOther = filtered.find((f, j) => j !== idx && f.id !== it.id);
        const withRef = ownedSameCat ? `inv:${ownedSameCat.id}` : (nextOther ? nextOther.id : '');
        return `${shopGroupHead(idx)}${moreItemsHead(idx)}
          <article class="shop-product" data-shop-item="${esc(it.id)}">
            <div class="shop-product-head"><div class="shop-item-art shop-tone-${esc(it.category)}">${shopCategoryIcon(it.category,62)}</div><div><div class="shop-brand">${esc(it.brand)} · ${esc(shopCategoryLabel(it.category))}</div><h3>${esc(it.name)}</h3><div class="shop-price">${esc(formatMoney(pLocal,S.country))}</div>${it.appreciates?'<span class="shop-collectible">Goes up in value</span>':''}${shopLaunchedIn(it,S.year)?'<span class="shop-era">New this year</span>':''}${S.year===it.yearTo?'<span class="shop-era shop-era-final">Final year · clearance</span>':''}</div></div>
            <div class="shop-primary-actions"><button class="btn btn-primary" data-action="buy-shop-item" data-id="${it.id}" data-pay="cash" ${affordCash?'':'disabled'}>Buy · ${esc(formatMoney(pLocal,S.country))}</button><button class="btn shop-save" data-action="save-shop-item" data-id="${it.id}" ${wished?'disabled':''}>${wished?'✓ Saved':'♡ Save'}</button></div>
            ${!affordCash?`<div class="muted">Need ${esc(formatMoney(pLocal-S.money.cash,S.country))} more</div>`:''}
            <details class="shop-options"><summary>More choices</summary><div class="shop-more-actions">
              <span>Cash · paid now</span>
              ${S.creditCards.length?S.creditCards.map(cc=>`<div class="shop-credit-option"><span>${esc(cc.name)} · ${esc(formatMoney(Math.max(0,cc.limit-cc.balance),S.country))} left to spend · ${cc.apr != null ? `${(cc.apr * 100).toFixed(1)}% a year` : 'rate not set'}</span><button class="btn btn-sm" data-action="buy-shop-item" data-id="${it.id}" data-pay="card" data-card-id="${cc.id}" ${(cc.limit-cc.balance)<pLocal||S.player.age<18?'disabled':''}>Use credit card</button></div>`).join(''):''}
              <button class="btn btn-sm" data-action="shop-finance" data-sub="banks">Bank loan</button><span class="muted">Apply in Finance, then buy with cash.</span>
              ${S.year>=bnpl.availableFrom?`<div>${esc(bnpl.name.split(' ')[0])} · ${bnpl.months} payments · ${esc(formatMoney(Math.round(pLocal*(bnpl.markup||1)/bnpl.months),S.country))} now · ${esc(formatMoney(Math.round(pLocal*(bnpl.markup||1)),S.country))} total <button class="btn btn-sm" data-action="buy-shop-item" data-id="${it.id}" data-pay="bnpl">Pay monthly</button></div>`:''}
              <button class="btn btn-sm" data-action="compare-shop-item" data-id="${it.id}" ${withRef?`data-with="${withRef}"`:''}>Compare</button><button class="btn btn-sm" data-action="ask-shop-item" data-id="${it.id}">Item details</button></div></details>
          </article>${shopGroupFoot(idx)}
        `;
      }).join('')}
    </div>
  `;
}

function renderTravelAndHajjSubtabHtml(S, uiState) {
  const q = String(uiState.vacQuery || '').trim().toLowerCase();
  const pilg = ALL_VACATIONS.filter(v => !!v.pilgrimage);
  /* v2.42 — domestic-first ordering: the player's own-country destinations lead the list (stable sort keeps the original order inside each group), so a German life sees German getaways before Egypt's. The raw array is Egypt-first and the slice(0,28) below used to hide every other country's domestic options. */
  /* v681 (item 35): a trip home is not a holiday. "Visit Family (Home)" was
     offered to a player who already lives in that country, at 10 days and the
     same money as Dubai. A place you live is not a destination you fly to. */
  const leisure = ALL_VACATIONS.filter(v => !v.pilgrimage && !(v.id === 'home' && v.country === S.country) && tripOnOffer(S, v) && (!q || searchHit(`${v.name} ${v.country || ''}`, q)))
    .map(v => ({ v, home: vacationFor(S, v).country === S.country ? 0 : 1 }))
    .sort((a, b) => a.home - b.home)
    .map(x => x.v);
  /* v2.13 Worker 2 — destination imagery. Decorative ink/watercolor scenes
     by region/look, NEVER a photo claiming to be a specific real place.
     Existing banners are reused where one fits; the 8 new *_ink.jpg scenes
     (europe_old_town, asia_temple_garden, tropical_island, desert_oasis,
     mountain_lake, north_america_skyline, safari_savanna, mediterranean_coast)
     cover the regions that had none. */
  const DEST_IMG_BY_ID = {
    north_coast: 'coastal_summer_chalet_ink.jpg', ras_el_hekma_summer: 'coastal_summer_chalet_ink.jpg',
    sharm: 'red_sea_beach_vacation_ink.jpg', hurghada: 'red_sea_beach_vacation_ink.jpg',
    dahab: 'red_sea_beach_vacation_ink.jpg', marsa_alam: 'red_sea_beach_vacation_ink.jpg',
    gouna: 'red_sea_beach_vacation_ink.jpg', el_gouna_kitesurf: 'red_sea_beach_vacation_ink.jpg',
    red_sea_ummahat: 'red_sea_beach_vacation_ink.jpg', jeddah: 'red_sea_beach_vacation_ink.jpg',
    alexandria: 'mediterranean_coast_ink.jpg', luxor_aswan: 'desert_oasis_ink.jpg',
    siwa: 'desert_oasis_ink.jpg', siwa_oasis: 'desert_oasis_ink.jpg',
    home: 'family_hearth_home_ink.jpg',
    turkey: 'turkey_istanbul_bosphorus_ink.jpg', antalya: 'mediterranean_coast_ink.jpg',
    dubai: 'city_gulf_skyline.jpg', abudhabi: 'city_gulf_skyline.jpg', doha: 'city_gulf_skyline.jpg',
    riyadh: 'city_gulf_skyline.jpg', beirut: 'mediterranean_coast_ink.jpg',
    alula: 'desert_oasis_ink.jpg', alula_hegira: 'desert_oasis_ink.jpg',
    muscat: 'desert_oasis_ink.jpg', salalah_khareef: 'mountain_lake_ink.jpg',
    marrakech: 'desert_oasis_ink.jpg', hatta_mountains: 'mountain_lake_ink.jpg',
    abha_asir: 'mountain_lake_ink.jpg',
    italy: 'europe_old_town_ink.jpg', france: 'europe_old_town_ink.jpg',
    spain: 'europe_old_town_ink.jpg', gbr: 'europe_old_town_ink.jpg',
    germany: 'europe_old_town_ink.jpg', amsterdam: 'europe_old_town_ink.jpg',
    vienna: 'europe_old_town_ink.jpg', prague: 'europe_old_town_ink.jpg',
    amalfi: 'mediterranean_coast_ink.jpg', amalfi_positano: 'mediterranean_coast_ink.jpg',
    riviera: 'mediterranean_coast_ink.jpg', ibiza: 'mediterranean_coast_ink.jpg',
    greece: 'mediterranean_coast_ink.jpg', lisbon: 'mediterranean_coast_ink.jpg',
    scotland: 'mountain_lake_ink.jpg', scottish_highlands: 'mountain_lake_ink.jpg',
    iceland: 'mountain_lake_ink.jpg', switzerland: 'switzerland_alps_lake_ink.jpg',
    japan: 'asia_temple_garden_ink.jpg', kyoto_ryokan: 'asia_temple_garden_ink.jpg',
    korea: 'asia_temple_garden_ink.jpg', thailand: 'asia_temple_garden_ink.jpg',
    chiangmai: 'asia_temple_garden_ink.jpg', india: 'asia_temple_garden_ink.jpg',
    vietnam: 'asia_temple_garden_ink.jpg', singapore: 'east_asia_skyline_ink.jpg',
    hokkaido: 'mountain_lake_ink.jpg', bali: 'tropical_island_ink.jpg',
    maldives: 'tropical_island_ink.jpg', maldives_honeymoon: 'tropical_island_ink.jpg',
    goa: 'tropical_island_ink.jpg', philippines: 'tropical_island_ink.jpg',
    usa_nyc: 'north_america_skyline_ink.jpg', usa_la: 'north_america_skyline_ink.jpg',
    usa_vegas: 'north_america_skyline_ink.jpg', usa_miami: 'north_america_skyline_ink.jpg',
    canada: 'north_america_skyline_ink.jpg', usa_hawaii: 'tropical_island_ink.jpg',
    mexico: 'tropical_island_ink.jpg', brazil: 'tropical_island_ink.jpg',
    peru: 'mountain_lake_ink.jpg', australia: 'coastal_summer_chalet_ink.jpg',
    new_zealand: 'mountain_lake_ink.jpg', fiji: 'tropical_island_ink.jpg',
    south_africa: 'mountain_lake_ink.jpg', kenya: 'safari_savanna_ink.jpg',
    tanzania: 'safari_savanna_ink.jpg', mauritius: 'tropical_island_ink.jpg'
  };
  const DEST_IMG_BY_REGION = {
    mena: 'desert_oasis_ink.jpg', europe: 'europe_old_town_ink.jpg', asia: 'asia_temple_garden_ink.jpg',
    north_america: 'north_america_skyline_ink.jpg', south_america: 'tropical_island_ink.jpg',
    oceania: 'tropical_island_ink.jpg', africa: 'safari_savanna_ink.jpg'
  };
  /* Catalogue grouping, as in the shop: every destination stays on the
     page, folded into sections. Home first, then each region cheapest
     first, 20 to a section, only the first open. The summary names the
     count and the cheapest trip inside. A short list is not folded. */
  const REGION_WORDS = { mena: 'Middle East and North Africa', europe: 'Europe', asia: 'Asia',
    north_america: 'North America', south_america: 'South America', oceania: 'Oceania',
    africa: 'Africa', americas: 'Americas' };
  const tripGroupOf = (v) => vacationFor(S, v).country === S.country ? 'home' : (v.region || 'elsewhere');
  const tripPrice = new Map(leisure.map(v => [v, tripCostLocal(S, v)]));
  const tripRank = new Map();
  for (const v of leisure) {
    const k = tripGroupOf(v);
    const r = tripRank.get(k) || { home: k === 'home' ? 0 : 1, lo: Infinity };
    r.lo = Math.min(r.lo, tripPrice.get(v));
    tripRank.set(k, r);
  }
  leisure.sort((a, b) => {
    const ra = tripRank.get(tripGroupOf(a)), rb = tripRank.get(tripGroupOf(b));
    return (ra.home - rb.home) || (ra.lo - rb.lo) || (tripPrice.get(a) - tripPrice.get(b));
  });
  const tripGroups = [];
  if (leisure.length > 20) {
    let cur = null;
    leisure.forEach((v, idx) => {
      const k = tripGroupOf(v);
      if (!cur || cur.key !== k || cur.count >= 20) {
        cur = { key: k, start: idx, count: 0, lo: Infinity };
        tripGroups.push(cur);
      }
      cur.count++; cur.end = idx;
      cur.lo = Math.min(cur.lo, tripPrice.get(v));
    });
    /* Batch29: a region of 21 split 20 + 1, and the one-place section
       read "1 destinations". The split balances instead: the last
       section of a region never holds one place alone (19 + 2), still
       inside the 20 cap, every destination still on the page. */
    for (let i = 1; i < tripGroups.length; i++) {
      const g = tripGroups[i], prev = tripGroups[i - 1];
      if (g.count === 1 && prev.key === g.key && prev.count > 2) {
        prev.count--; prev.end--; g.start--; g.count++;
        g.lo = tripPrice.get(leisure[g.start]);
      }
    }
  }
  const tripGroupHead = (idx) => {
    const g = tripGroups.find(x => x.start === idx);
    if (!g) return '';
    const base = g.key === 'home' ? 'At home' : (REGION_WORDS[g.key] || 'Elsewhere');
    /* A region over the 20-to-a-section cap split into two heads with
       the same name ("Europe · 20" then "Europe · 11"), which reads as
       two Europes. The second part says it is more of the same place. */
    const more = tripGroups.some(x => x.key === g.key && x.start < g.start);
    const label = more ? `${base}, more places` : base;
    return `<details class="catalogue-group" data-catalogue-group="travel"${idx === 0 ? ' open' : ''}><summary>${esc(label)} · ${g.count} destination${g.count === 1 ? '' : 's'} · from about ${esc(aboutMoney(g.lo, S.country))}</summary>`;
  };
  const tripGroupFoot = (idx) => tripGroups.some(x => x.end === idx) ? '</details>' : '';
  /* Batch50 audit: region sections only formed over 20 destinations,
     so a search matching 12-20 printed every head flat ("or" 20
     destinations, 232 visible words). Ten stay in sight; the rest
     fold under one More destinations head with their count and
     cheapest price, every destination still on the page. */
  const moreDests = !tripGroups.length && leisure.length >= 12 ? leisure.slice(10) : [];
  const destCapHead = (idx) => moreDests.length && idx === 10
    ? `<details class="tap-section" data-panel="trips-more"><summary><span>More destinations (${moreDests.length})</span><span class="hud-pill">from about ${esc(aboutMoney(Math.min(...moreDests.map(v => tripPrice.get(v))), S.country))} · tap to open</span></summary>` : '';
  const destCapTail = (idx) => moreDests.length && idx === leisure.length - 1 ? '</details>' : '';
  /* Batch58 audit: the one open region printed every place flat (At
     home 15 destinations, Egypt 2026, 297 visible words) while the
     regions under it were already tap cards. Five places stay in
     sight; the rest of that region fold under one tap card whose
     head carries the count and the cheapest folded price, every
     place and button inside. Folded regions and the search cap
     above are unchanged. */
  const firstRegion = tripGroups[0] || null;
  const moreFirstDests = firstRegion && firstRegion.count > 7
    ? leisure.slice(firstRegion.start + 5, firstRegion.end + 1) : [];
  const firstDestHead = (idx) => moreFirstDests.length && idx === firstRegion.start + 5
    ? `<details class="tap-section" data-panel="trips-more-first"><summary><span>More destinations (${moreFirstDests.length})</span><span class="hud-pill">from about ${esc(aboutMoney(Math.min(...moreFirstDests.map(v => tripPrice.get(v))), S.country))} · tap to open</span></summary>` : '';
  const firstDestFoot = (idx) => moreFirstDests.length && idx === firstRegion.end ? '</details>' : '';
  const destImgFor = (v) => v.pilgrimage ? 'pilgrimage_travel.jpg'
    : (DEST_IMG_BY_ID[v.id] || DEST_IMG_BY_REGION[v.region] || 'airport_departure_terminal_ink.jpg');
  const destImgHtml = (v) => `<img decoding="async" src="assets/banners/${destImgFor(v)}"${bannerSrcsetAttr(destImgFor(v), '72px')} alt="${esc(v.name)}" loading="lazy" style="width:72px;height:54px;object-fit:cover;border-radius:8px;flex-shrink:0">`;

  return `
    ${renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'travel'), (['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase()) ? 'Trips & pilgrimage' : 'Trips'))}
    ${(S.tripPlans || []).length > 0 ? `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>Your trip plans (${S.tripPlans.filter(p => p.status === 'planned').length} planned)</h2>
        <span class="muted">Trips leave on the dates you planned · travel days each month are limited</span>
      </div>
      ${renderTicketWalletHtml(S)}
    </div>
    ` : `
    ${/* v375, with no plan the whole card vanished, so the wallet was invisible
         until a trip existed. A quiet dashed line names it instead. */ ''}
    <div class="card">
      <div class="tkt-empty">
        <span class="tkt-empty-kicker">Ticket wallet</span>
        <p>No tickets yet. Plan a trip below; it shows here.</p>
      </div>
    </div>
    `}

    ${S.tripLastCompare ? `
    <div class="card">
      <div class="section-head"><h3>Last places compared</h3></div>
      <p><strong>${esc(S.tripLastCompare.a.name)}</strong>, ${esc(formatMoney(S.tripLastCompare.a.costLocal, S.country))} · ${S.tripLastCompare.a.days} days · ${S.tripLastCompare.a.visaNeeded ? `visa needed: ${esc(S.tripLastCompare.a.visaLabel || '')}` : 'no visa needed'}<br>
      <strong>${esc(S.tripLastCompare.b.name)}</strong>, ${esc(formatMoney(S.tripLastCompare.b.costLocal, S.country))} · ${S.tripLastCompare.b.days} days · ${S.tripLastCompare.b.visaNeeded ? `visa needed: ${esc(S.tripLastCompare.b.visaLabel || '')}` : 'no visa needed'}<br>
      <span class="muted">${esc(S.tripLastCompare.a.costLocal <= S.tripLastCompare.b.costLocal ? S.tripLastCompare.a.name : S.tripLastCompare.b.name)} is the cheaper trip.</span></p>
    </div>
    ` : ''}

    ${/* v2.42, the pilgrimage card itself is Muslim-only, like the Zakat card (v2.26); the banner title already was. */ ['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase()) ? `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${S.year >= NUSUK_YEAR ? 'Hajj & Umrah trips (official Nusuk)' : 'Hajj & Umrah'}</h2>
        <span class="hud-pill">${S.credentials.hajjCompleted ? '✓ Hajj done' : 'Hajj not done yet'} · Umrah: ${S.credentials.umrahCount || 0}</span>
      </div>
      ${pilg.map(v => {
        const cost = v.pilgrimage === 'hajj'
          ? (S.country === 'sau' ? eraLocalCost(v.domesticSar || 9500, 'sau', S.year) : Math.round(convertCurrency(v.packageUsd || 8900, 'usa', S.country, S.year)))
          : (S.country === 'sau' ? eraLocalCost(1400, 'sau', S.year) : Math.round(convertCurrency(v.packageUsd || 1250, 'usa', S.country, S.year)));
        const planned = (S.tripPlans || []).some(p => p.destId === v.id && p.status === 'planned');
        const hajjDone = v.pilgrimage === 'hajj' && S.credentials.hajjCompleted;
        const execution=tripExecutionQuote(S,v);
        const afford = execution.ok;
        return `
          <details class="item-row" data-panel="trip-${esc(v.id)}" style="display:block">
            <summary class="tap-head"><span class="tap-name">${esc(eraTripName(v.name, S.year))}</span><span class="tap-fact"><strong class="figs">${esc(formatMoney(cost, S.country))}</strong></span></summary>
            <div style="display:flex;flex-wrap:wrap;gap:10px">
            ${destImgHtml(v)}
            <div class="item-row-main" style="flex:1;min-width:180px">
              <span class="ui-block">${execution.days} travel day${execution.days === 1 ? '' : 's'} · ${execution.daysLeft} left this month · Total cash ${esc(formatMoney(execution.total,S.country))}</span>
              ${tripLeaveImpact(S,v).unpaidDays?`<span class="ui-block ui-mt-2">${tripLeaveImpact(S,v).unpaidDays} unpaid leave day${tripLeaveImpact(S,v).unpaidDays === 1 ? '' : 's'}: ${esc(formatMoney(tripLeaveImpact(S,v).lostPay,S.country))} lost pay in addition to package cost.</span>`:""}
            </div>
            <div style="display:flex;gap:5px;align-items:flex-start;flex-wrap:wrap;width:100%;justify-content:flex-end">
              <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">
                <button class="btn btn-primary btn-sm" data-action="take-trip" data-id="${v.id}" ${(afford && !hajjDone) ? '' : 'disabled'}>
                  ${hajjDone ? '✓ Completed' : (S.year >= NUSUK_YEAR ? 'Book Nusuk' : 'Book the pilgrimage')}
                </button>
                ${(!afford && !hajjDone) ? lockReason(execution.reason, 'Wait for next month, or save the full cost') : ''}
              </div>
              <button class="btn btn-sm" data-action="plan-trip" data-id="${v.id}" ${(planned || hajjDone) ? 'disabled' : ''}>${planned ? '✓ Planned' : 'Plan it'}</button>
            </div>
            </div>
          </details>
        `;
      }).join('')}
    </div>
    ` : ''}

    <div class="card">
      <div class="section-head">
        <h3>Where to go</h3>
        <span class="muted">${leisure.length} destination${leisure.length === 1 ? '' : 's'} · you can only travel so many days a month</span>
      </div>
      <div class="catalog-filter-bar tap-bar">
        <span>Cash <strong>${esc(formatMoney(S.money.cash,S.country))}</strong></span>
        <input type="search" class="filter-input" data-filter="vacQuery" placeholder="Find a place" value="${esc(uiState.vacQuery || '')}">
      </div>
      ${/* Batch45 audit: the Hajj and Umrah cards sit outside this
            search, so searching hajj showed them at the top of the page
            over a line saying nothing matches. When the word searched
            is a pilgrimage word and that card is on the page, the line
            points to it instead of denying it. */''}
      ${q && leisure.length === 0 ? `<p class="muted ui-note">${['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase()) && (pilg.some(v => searchHit(eraTripName(v.name, S.year), q)) || 'hajj umrah makkah madinah nusuk pilgrimage'.includes(foldSearch(q))) ? 'No other place matches. Hajj and Umrah trips are at the top of this page.' : 'Nothing matches. Clear the search to see every place.'}</p>` : ''}
      ${/* v676k - the list printed 28 of the 108 destinations on offer and said nothing about the other 80, so most of the
            world could not be reached. The count in the header and the rows are one list now. */''}
      ${leisure.map((v, idx) => {
        const cost = tripCostLocal(S,v);
        const execution=tripExecutionQuote(S,v);
        const afford = execution.ok;
        const planned = (S.tripPlans || []).some(p => p.destId === v.id && p.status === 'planned');
        const nextDest = leisure[(idx + 1) % leisure.length];
        /* Batch19: a place is a one-line tap card first — name, days and
           cost — tap opens the travel days and the buttons. */
        return `${destCapHead(idx)}${tripGroupHead(idx)}${firstDestHead(idx)}
          <details class="item-row" data-panel="trip-${esc(v.id)}" style="display:block">
            <summary class="tap-head"><span class="tap-name">${esc(v.name)} (${v.days_typical || 5} day${(v.days_typical || 5) === 1 ? '' : 's'})</span><span class="tap-fact">Travel cost: <strong class="figs">${esc(formatMoney(cost, S.country))}</strong></span></summary>
            <div style="display:flex;flex-wrap:wrap;gap:10px">
            ${destImgHtml(v)}
            <div class="item-row-main" style="flex:1;min-width:180px">
              <span class="ui-block">${execution.days} travel day${execution.days === 1 ? '' : 's'} · ${execution.daysLeft} left this month · Total cash ${esc(formatMoney(execution.total,S.country))}</span>
              ${tripLeaveImpact(S,v).unpaidDays?`<span class="ui-block ui-mt-2">${tripLeaveImpact(S,v).unpaidDays} unpaid leave day${tripLeaveImpact(S,v).unpaidDays === 1 ? '' : 's'}: ${esc(formatMoney(tripLeaveImpact(S,v).lostPay,S.country))} lost pay in addition to travel cost.</span>`:""}
            </div>
            <div style="display:flex;gap:5px;align-items:flex-start;flex-wrap:wrap;width:100%;justify-content:flex-end">
              <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">
                <button class="btn btn-sm ${afford ? 'btn-primary' : ''}" data-action="take-trip" data-id="${v.id}" ${afford ? '' : 'disabled'}>Travel</button>
                ${afford ? '' : lockReason(execution.reason, 'Wait for next month, or save the full cost')}
              </div>
              <button class="btn btn-sm" data-action="plan-trip" data-id="${v.id}" ${planned ? 'disabled' : ''}>${planned ? '✓ Planned' : 'Plan it'}</button>
              <button class="btn btn-sm" data-action="compare-trip" data-id="${v.id}" ${nextDest && nextDest.id !== v.id ? `data-with="${nextDest.id}"` : ''}>Compare</button>
            </div>
            </div>
          </details>${firstDestFoot(idx)}${tripGroupFoot(idx)}${destCapTail(idx)}
        `;
      }).join('')}
    </div>
  `;
}

/* ==== W358 — THE MEDICINE CABINET ==========================================
   The Medical subtab's condition list becomes a drawn cabinet: one labelled
   bottle per condition the medical record actually holds.
   DESIGN CALLS (disclosed):
   - One bottle per entry in S.medical.conditions, and nothing else. The
     bottle is decorative ink keyed to the recorded severity (cap colour),
     never a portrait and never a diagnosis the record does not hold.
   - Every printed fact is the record's own: label, stage where the game
     staged it, since year, and the status the treatment system keeps
     (Managed / Untreated for everyday conditions; the treatment words for
     serious ones). No condition -> no cabinet; the card's existing pill
     already says "Clear Bill of Health" and the cabinet claims nothing.
   - The serious conditions keep their treatment controls, prices, lock
     reasons and data-actions exactly as before; they now sit under the
     bottle's label instead of in a separate bordered block, so a condition
     is named once on the card.
   - Wood and paper keep their light colours in both themes (a physical
     object), so every ink colour printed on them is explicit (v355 rule).
   ========================================================================== */
const MED_CAP = { severe: '#B4412F', moderate: '#C08A2E', mild: '#4F6B3A' };
const medBottleArt = (sev) => `<svg class="mcb-art" viewBox="0 0 48 64" aria-hidden="true" focusable="false">
  <rect x="15" y="3" width="18" height="9" rx="2" fill="${MED_CAP[sev] || '#6B6459'}"/>
  <rect x="18" y="12" width="12" height="4" fill="#B9B2A0"/>
  <rect x="10" y="16" width="28" height="44" rx="5" fill="#F7F3EA" stroke="#2E2A20" stroke-width="2"/>
  <rect x="14" y="31" width="20" height="19" rx="2" fill="#EFE9DA" stroke="#B9B2A0"/>
  <path d="M17 37h14M17 42h14M17 47h9" stroke="#B9B2A0" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

export function renderMedicineCabinetHtml(S) {
  const conds = Array.isArray(S?.medical?.conditions) ? S.medical.conditions : [];
  if (!conds.length) return '';
  const items = conds.map(cd => {
    const serious = isSeriousCondition(cd.id);
    let status;
    if (!serious) status = cd.managed ? 'Managed' : 'Untreated';
    else status = cd.treatmentStatus === 'treated' ? 'Controlled with treatment'
      : cd.treatmentStatus === 'partial' ? 'Partly controlled, needs another round'
      : cd.treatmentStatus === 'failed' ? 'Treatment did not work. Try another course'
      : 'Untreated';
    const meta = [cd.stage ? `stage ${esc(String(cd.stage))}` : '', `since ${esc(String(cd.sinceYear))}`].filter(Boolean).join(' · ');
    let treatment = '';
    if (serious) {
      const courseLock = cd.treatmentStatus === 'treated' ? 'Condition controlled, ongoing care continues.' : cd.lastTreatmentPeriod === S.year * 12 + S.month ? 'You already took a course this month. Look again next month.' : '';
      const opts = treatmentOptions(S, cd);
      const priv = opts.find(o => o.care === 'private');
      const pub = opts.find(o => o.care === 'public');
      treatment = `
        <span class="mcb-odds">Private specialist: ${oddsInWords(priv.successProb)} (${esc(formatMoney(priv.cost, S.country))}). Public hospital: ${oddsInWords(pub.successProb)} (${esc(formatMoney(pub.cost, S.country))}).${cd.id === 'dementia' ? ' There is no cure for dementia. Treatment slows the decline.' : ''}</span>
        <span class="mcb-actions">
          <button class="btn btn-primary btn-sm" data-action="treat-condition" data-id="${esc(cd.id)}" data-care="private" ${S.money.cash >= priv.cost && !courseLock ? '' : 'disabled'}>Treat (Private), ${esc(formatMoney(priv.cost, S.country))}</button>
          ${courseLock ? lockReason(courseLock) : ''}
          ${S.money.cash < priv.cost ? lockReason('Not enough cash for private treatment', `Need ${esc(formatMoney(Math.round(priv.cost - S.money.cash), S.country))} more`) : ''}
          <button class="btn btn-sm" data-action="treat-condition" data-id="${esc(cd.id)}" data-care="public" ${S.money.cash >= pub.cost && !courseLock ? '' : 'disabled'}>Treat (Public), ${esc(formatMoney(pub.cost, S.country))}</button>
          ${courseLock ? lockReason(courseLock) : ''}
          ${S.money.cash < pub.cost ? lockReason('Not enough cash for public treatment', `Need ${esc(formatMoney(Math.round(pub.cost - S.money.cash), S.country))} more`) : ''}
        </span>`;
    }
    return `
      <figure class="mcb-item">
        <div class="mcb-bottle">${medBottleArt(cd.severity)}</div>
        <figcaption>
          <span class="mcb-name">${esc(cd.label)}</span>
          <span class="mcb-meta">${meta}</span>
          <span class="mcb-status ${cd.managed || cd.treatmentStatus === 'treated' ? 'is-ok' : 'is-open'}">${esc(status)}</span>
          ${treatment}
        </figcaption>
      </figure>`;
  }).join('');
  return `
    <div class="mcb-box">
      <div class="mcb-head">
        <h3>${icon('hospital', 18)} The Medicine Cabinet</h3>
      </div>
      <div class="mcb-cab">
        <div class="mcb-shelf">${items}</div>
      </div>
    </div>`;
}

/* The prescription desk: one plain row per medicine on record, latest
   course only. Active says the month it covers and when the refill is due;
   lapsed says when it ran out and carries the refill button (the same
   med-diag action and fee as the pharmacy list below, so the two routes can
   never charge differently). No record -> no block. A lapsed course with no
   matching condition left on the record gets no button: the engine would
   refuse it, so the desk does not offer it. */
export function renderPrescriptionDeskHtml(S) {
  const rows = prescriptionDeskRows(S);
  if (!rows.length) return '';
  const items = rows.map(row => {
    const r = row.record;
    const item = (V1_MED_MEDICATIONS || []).find(x => x.id === r.medId);
    const fee = S.player.age < 18 ? 0 : Math.max(5, Math.round(convertCurrency(((item?.monthlyEGP) || 450) / 50, 'usa', S.country, S.year)));
    const forWhat = (r.conditionLabels || []).length ? ` for ${esc(r.conditionLabels.join(', '))}` : '';
    const prescriber = row.prescriber ? ` Prescribed by ${esc(row.prescriber)}.` : '';
    if (row.status === 'active') {
      return `<div class="muted ui-note-xs ui-mb-2"><strong>${esc(r.label)}</strong>${forWhat}: active, filled ${esc(row.issuedLabel)}, covers ${esc(row.issuedLabel)}. Refill due ${esc(row.expiryLabel)}.${prescriber}</div>`;
    }
    const refill = row.matchingCondition
      ? ` <button class="btn btn-sm" data-action="med-diag" data-kind="med" data-id="${esc(r.medId)}" ${S.money.cash < fee ? 'disabled' : ''}>Refill · ${S.player.age < 18 ? 'No charge under 18' : esc(formatMoney(fee, S.country))}</button>${S.money.cash < fee ? lockReason('Not enough cash') : ''}`
      : ' No matching condition on your record now, so there is nothing to refill.';
    return `<div class="muted ui-note-xs ui-mb-2"><strong>${esc(r.label)}</strong>${forWhat}: <strong>lapsed</strong>, filled ${esc(row.issuedLabel)}, ran out before ${esc(row.expiryLabel)}.${prescriber}${refill}</div>`;
  }).join('');
  return `<div class="ui-mb-2"><p>Prescriptions</p>${items}</div>`;
}

export function renderMedicalAndSurgeriesSubtabHtml(S) {
  /* One cover truth on this screen: re-derive the ONE flag
     (S.medical.healthInsurance, private policy or confirmed job cover)
     from the current job and country before anything reads it, so the
     header label, the sentence under it and the treatment charge can
     never disagree on a stale save or after a move. */
  syncEmployerBenefits(S);
  /* The engine refuses a fertility cycle for anyone without a living spouse of the opposite sex who lives in the country, so
     the clinic buttons are disabled and say why instead of taking the press and refusing it. Same test as undergoSurgeryOrFertility. */
  const ivfPartner = (S.relations.spouseIds || []).map(pid => S.people[pid]).find(p => p?.alive && p.residenceCountry === S.country && p.gender !== S.player.gender && p.age >= 18 && p.relationshipProgress?.stage !== 'separated');
  const hospitals = getHospitalsFor(S.country, S.year);
  /* Batch35 audit: the fold head counted every medicine in the book
     (30) while inside only medicines for an illness on record show,
     so the head promised choices the page did not hold. The head
     counts what is inside; the line above it repeated the head. */
  const medsShown = (V1_MED_MEDICATIONS || []).filter(m => (S.medical.conditions || []).some(c => (m.treats || []).includes(c.id)));
  /* Batch39 audit: the operations fold head carries its count, the
     same offered list the fold holds. */
  const offeredOps = ALL_SURGERIES.filter((sg,i,all)=>sg.id!=='ivf_icsi_cycle'&&all.findIndex(x=>x.id===sg.id)===i&&surgeryOnOffer(S, sg)&&(S.player.age>=18||!(sg.cosmetic||!sg.cures?.length))).length;
  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('hospital', 18)} Doctors and hospitals</h2>
        <span class="hud-pill">${S.medical.conditions.length ? `${S.medical.conditions.length} active condition${S.medical.conditions.length === 1 ? '' : 's'}` : 'No illness on record'}</span>
      </div>
      ${renderMedicineCabinetHtml(S) /* W358: the cabinet is the one place a condition is named on this card. */}
      ${renderPrescriptionDeskHtml(S)}
      <div class="muted ui-note-xs ui-mb-2">Fitness: <strong>${Math.round(S.skills?.fitness || 50)}/100</strong> · Last full checkup: <strong>${S.medical.lastCheckupYear ? esc(String(S.medical.lastCheckupYear)) : 'never'}</strong></div>
      ${(() => { const cov = (S.career?.employed && S.career?.job) ? employerHealthCover(S) : null; const has = !!S.medical.healthInsurance; const staff = staffTreatmentEligible(S); const minor = S.player.age < 18; return `<div class="muted ui-note-xs ui-mb-2">Health cover: <strong>${S.insurance?.health ? 'Private policy (you pay for it)' : cov?.covered ? esc(cov.label) : cov ? 'No cover from this job' : 'None'}</strong>, ${has ? 'your cover cuts treatment bills: private to about a quarter, a job plan by about 45%.' : minor ? 'checkups, lab tests and prescriptions are free while you are under 18, but a serious illness is charged in full and can wipe out savings.' : 'no cover, a serious illness is charged in full and can wipe out savings.'}${staff ? ' Staff care at your hospital: about a quarter price, already in the prices above.' : ''}</div>`; })()}
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px">
        ${/* Batch18: the visit price is on the button and a short wallet locks
             it with the figure, at the engine's own price. */''}
        ${['public', 'private'].map(sector => { const cost = hospitalVisitCost(S, sector);
          const done = S.medical.lastCheckupPeriod === S.year * 12 + S.month;
          const short = !done && S.money.cash < cost;
          const name = hospitals.find(h => h.sector === sector)?.name || (sector === 'private' ? 'Specialist' : 'General');
          return `<button class="btn ${sector === 'private' ? 'btn-primary ' : ''}btn-sm" data-action="visit-hospital" data-sector="${sector}" ${done || short ? 'disabled' : ''}>${sector === 'private' ? 'Private specialist' : 'Public hospital'} (${esc(name)}) · ${cost > 0 ? esc(formatMoney(cost, S.country)) : 'No charge under 18'}</button>${short ? lockReason('Not enough cash for this visit', `Need ${esc(formatMoney(Math.round(cost - S.money.cash), S.country))} more`) : ''}`; }).join('')}
        ${S.medical.lastCheckupPeriod===S.year*12+S.month?lockReason('Checkup already done this month','The next one opens next month'):''}
      </div>

      ${(S.medical.pendingResults||[]).map(r=>`<div class="muted ui-note-xs ui-mb-2">Awaiting result: <strong>${esc(r.label)}</strong>, sample taken ${esc(medicalPeriodLabel(r.takenPeriod))}, result expected <strong>${esc(medicalPeriodLabel(r.duePeriod))}</strong>. Nothing to do until it lands; booking it again would only pay twice.</div>`).join('')}
      <details><summary>Tests (${V1_MED_TESTS.length}) and medicines for your illness (${medsShown.length}) <span title="Estimated effects, not medical advice." aria-label="Information">ⓘ</span></summary>
      <div class="ui-cluster">
        ${[...(V1_MED_TESTS||[]).map(x=>({...x,kind:'test'})),...medsShown.map(x=>({...x,kind:'med'}))].map(x=>{
          const fee=S.player.age<18?0:Math.max(x.kind==='test'?8:5,Math.round(convertCurrency(((x.kind==='test'?x.costEGP:x.monthlyEGP)||450)/50,'usa',S.country,S.year)));
          const used=S.medical.servicePeriods?.[`${x.kind}_${x.id}`]===S.year*12+S.month;
          const pending=x.kind==='test'?(S.medical.pendingResults||[]).find(r=>r.id===x.id):null;
          /* The button carries the engine's own gate, in plain words, so a
             locked screening says why instead of taking the press and
             refusing it: sex-specific tests, age floors, a result still
             with the lab, then this month's repeat, then cash. */
          const diagLock=diagnosticLock(S,x);
          const reason=diagLock
            || (pending?`Result pending, expected ${medicalPeriodLabel(pending.duePeriod)}`
            :used?'Completed this month':S.money.cash<fee?`Not enough cash, need ${formatMoney(Math.round(fee-S.money.cash),S.country)} more`:'');
          /* A zero fee here is the under-18 rule (the engine charges a
             minor nothing for a test or a prescription), not insurance
             cover, so the button says which one it is. Only a test that
             does not exist yet in this era drops its price; an age or
             sex lock keeps the price or Free under 18 beside its reason. */
          return `<div><button class="btn btn-sm" data-action="med-diag" data-kind="${x.kind}" data-id="${x.id}" ${reason?'disabled':''}>${x.kind==='med'?'Medicine: ':''}${esc(x.label)}${diagnosticEraLock(S,x)?'':` · ${S.player.age<18?'Free under 18':esc(formatMoney(fee,S.country))}`}</button>${reason?lockReason(reason):''}</div>`;
        }).join('')}
      </div></details>
    </div>

    <details class="card tap-section" data-panel="medical-operations">
      <summary><span>${S.player.age >= 18 ? 'Operations and help having a baby' : 'Operations'}</span><span class="hud-pill">${offeredOps} operation${offeredOps === 1 ? '' : 's'}</span></summary>
      ${S.player.age >= 18 ? `<div class="card" style="padding:10px">
        <strong>Clinic for help having a baby</strong>
        <p class="muted">One cycle a month. ${ivfPartner ? '' : 'Needs a husband or wife living here with you. You have none.'}</p>
        ${V1_FERTILITY_TREATMENTS.map(ft=>{ const eraLock=fertilityEraLock(S,ft.id);
          const maternalAge=ivfPartner?(S.player.gender==='f'?S.player.age:ivfPartner.age):null;
          const recoveryLeft=ivfPartner?motherRecoveryMonthsLeft(S,S.player.gender==='f'?'player':ivfPartner.id):0;
          const lock=eraLock || (S.player.age<18?`Chance of a baby treatment opens at 18, you are ${S.player.age}`:'')
            || (S.marriage.pregnancy?'Already expecting. No further cycle is needed':'')
            || (maternalAge>=46?'From 46, no baby with her own eggs':'')
            || (recoveryLeft>0?`Still recovering from the last birth. A cycle can start again in ${recoveryLeft} month${recoveryLeft===1?'':'s'}`:'');
          return `<div style="margin:8px 0"><button class="btn btn-sm" data-action="surgery-ivf" data-kind="ivf" data-id="${ft.id}" ${!lock && S.money.cash>=fertilityCostLocal(S,ft) && ivfPartner ? '':'disabled'}>${esc(ft.label)}${eraLock?'':` · ${esc(formatMoney(fertilityCostLocal(S,ft),S.country))}`}</button>${lock?lockReason(lock):!ivfPartner ? '' : S.money.cash<fertilityCostLocal(S,ft)?lockReason("Not enough cash for this clinic option",`Need ${formatMoney(fertilityCostLocal(S,ft)-S.money.cash,S.country)} more`):""}${eraLock?'':`<div class="muted">${ft.successPct>0?`About ${Math.round(ft.successPct*100)} in 100 cycles lead to a baby. No promise.`:'First visit only. No treatment yet.'}</div>`}</div>`;}).join('')}
      </div>` : ''}
      ${(() => {
        /* c21: one row per operation. The catalogue carries second names for the same operation at another price, and two later ones; those are not shown. */
        const offered = ALL_SURGERIES.filter((sg,i,all)=>sg.id!=='ivf_icsi_cycle'&&all.findIndex(x=>x.id===sg.id)===i&&surgeryOnOffer(S, sg)&&(S.player.age>=18||!(sg.cosmetic||!sg.cures?.length))); /* Batch33: elective appearance work is adult-only, so a child is not offered it at a price */
        const notYet = offered.filter(sg => surgeryEligibility(S,sg).reason === 'No matching active condition for this procedure.');
        const shown = offered.filter(sg => !notYet.includes(sg));
        const feeOf = sg => (S.country === 'che' ? swissProcedureFeeLocal(sg, S.year) : eraLocalCost(Math.round(convertCurrency((sg.baseCostEGP || 35000) / 55.83, 'usa', S.country, 2026)), S.country, S.year));
        return (notYet.length ? `<details style="margin:8px 0"><summary>Operations a doctor books once the cause is found (${notYet.length})</summary>${notYet.map(sg => `<div class="muted" style="padding:3px 0">${esc(surgeryLabel(sg))} · about ${esc(aboutMoney(feeOf(sg), S.country))} · ${(() => { const r = Number(sg.recoveryMonths) || 0; return r === 0 ? 'no recovery time' : r === 0.5 ? 'half a month recovery' : `${r} month${r === 1 ? '' : 's'} recovery`; })()}</div>`).join('')}</details>` : '') + shown.map(sg => {
        const eligibility=surgeryEligibility(S,sg);
        const cost = (S.country === 'che' ? swissProcedureFeeLocal(sg, S.year) : eraLocalCost(Math.round(convertCurrency((sg.baseCostEGP || 35000) / 55.83, 'usa', S.country, 2026)), S.country, S.year));
        return actionRowHtml({ title: surgeryLabel(sg),
          detailHtml: `<span>About <strong class="figs">${esc(aboutMoney(cost, S.country))}</strong> · ${(() => { const r = Number(sg.recoveryMonths) || 0; return r === 0 ? 'no recovery time' : r === 0.5 ? 'half a month recovery' : `${r} month${r === 1 ? '' : 's'} recovery`; })()}${sg.partial ? ' · Ongoing care, not a guaranteed cure' : ''}</span>`,
          action: 'surgery-ivf', kind: 'surgery', id: sg.id, label: 'Book',
          disabled: !(S.money.cash >= cost && eligibility.ok),
          lockHtml: (!eligibility.ok ? lockReason(eligibility.reason) : '') + (S.money.cash < cost ? lockReason('Not enough cash for this operation', `Need ${esc(formatMoney(Math.round(cost - S.money.cash), S.country))} more`) : '') });
      }).join('');
      })()}
    </details>
  `;
}

/* c21: second catalogue names for an operation already listed, and operations that did not exist yet */
const SURGERY_DUPLICATE_IDS = ['lasik_eye', 'cataract_phaco', 'cholecystectomy', 'lithotripsy', 'hernia_mesh'];
const SURGERY_FIRST_YEAR = { bariatric_sleeve: 2000 };
/* the catalogue's "Rhinoplasty (nose)" explains the word to nobody; the screen prints the name */
const surgeryLabel = sg => String(sg.label).replace(/ \((nose)\)$/, '');
function surgeryOnOffer(S, sg) {
  if (SURGERY_DUPLICATE_IDS.includes(sg.id)) return false;
  if (SURGERY_ONLY_FOR[sg.id] && SURGERY_ONLY_FOR[sg.id] !== S.player.gender) return false;
  return !(SURGERY_FIRST_YEAR[sg.id] && S.year < SURGERY_FIRST_YEAR[sg.id]);
}

export function renderCourtsAndCrimeSubtabHtml(S) {
  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('gavel', 18)} Courts and the law</h2>
        <span class="hud-pill">${S.legal.criminalRecord ? '⚠ Criminal record' : (S.legal.cases || []).some(c => c.status === 'charged') ? 'Charged · no record yet' : 'No court record'}</span>
      </div>
      ${(S.legal.cases||[]).map(c=>`<p class="muted">Case · ${esc(c.charge)} · ${c.year} · ${c.outcome==='dropped'?'Dropped':c.outcome==='convicted'?'Convicted'+(c.lawyer?' (with a lawyer)':''):'Charged, waiting on your decision'}</p>`).join('')}
      ${(S.legal.civilLosses||[]).filter(x=>x.status!=='open').map(x=>`<p>Claim · ${x.status==='filed'?'Waiting for the hearing · '+Math.max(0,x.dueAt-S.year*12-S.month)+' month'+(Math.max(0,x.dueAt-S.year*12-S.month)===1?'':'s'):x.status==='settled'?'Recovered '+esc(formatMoney(x.paidLocal,x.paidCountry)):x.status==='waived'?'You let it go':'Looked at · the money cannot be collected'}</p>`).join('')}
      ${(() => { const none = CIVIL_LAWSUITS.filter(su => !civilClaimQuote(S, su.id).available); return none.length === CIVIL_LAWSUITS.length ? '<p class="muted">No dispute is on file. A case shows here when someone broke a deal and you can prove the loss.</p>' : ''; })()}
      ${CIVIL_LAWSUITS.map(su => {
        const fee = Math.round(convertCurrency(su.lawyerFeeUsd, 'usa', S.country, S.year));
        const claim=civilClaimQuote(S,su.id);
        /* v415: when the retainer beats the maximum possible recovery (frozen funds when any
           were traced, else the recorded loss), the card says so in plain terms. The button
           stays live - paying anyway is the player's call, as in life. (design call, disclosed) */
        const maxRecovery = claim.collectionAvailable ? claim.recoverableLocal : claim.amount;
        /* v409: a clean record renders a quiet line, not a dead red button and a red
           error box. The retainer figure goes with them: a price for a dispute that
           does not exist is noise; it appears when a real recorded loss does. */
        if (!claim.available) {
          return CIVIL_LAWSUITS.every(x => !civilClaimQuote(S, x.id).available) ? '' : `
          <div class="item-row">
            <div class="item-row-main">
              <strong>${esc(su.label)}</strong>
              <span class="muted">No dispute on file</span>
            </div>
          </div>
        `;
        }
        return actionRowHtml({ title: su.label,
          detailHtml: `<span>Counsel Retainer: <strong class="figs">${esc(formatMoney(fee, S.country))}</strong> · Review 3 mo · Loss ${esc(formatMoney(claim.amount, S.country))}</span><span style="display:block" class="text-bad">${esc(claim.collectionNote)}${claim.collectionAvailable ? ' · Held for you: ' + esc(formatMoney(claim.recoverableLocal, S.country)) : ''}</span>` + (fee > maxRecovery ? '<span style="display:block" class="text-bad">Counsel costs more than this claim could recover.</span>' : ''),
          action: 'file-lawsuit', id: su.id, label: claim.collectionAvailable ? 'Claim the held money' : 'Pay for review',
          primary: true, disabled: S.money.cash < fee,
          lockHtml: S.money.cash < fee ? lockReason('Not enough cash for the retainer', `Need ${esc(formatMoney(Math.round(fee - S.money.cash), S.country))} more`) : '' });
      }).join('')}
    </div>

    <div class="card">
      <details>
      <summary><strong>Break the law</strong> <span class="muted">(${(V1_CRIMES || []).length} ways)</span></summary>
      <p class="muted">${(() => {
          /* The intro has to match the character too: a retired or jobless player
             loses no job, and a player with no family left has nobody to shake. */
          const hasJob = !!S.career.employed && !isInJail(S);
          const fam = [S.relations?.fatherId, S.relations?.motherId, ...(S.relations?.spouseIds || [])].some(id => id && S.people?.[id]?.alive);
          const head = hasJob ? 'A conviction costs you your job' : 'A conviction goes on your record';
          return `${head}${fam ? ', makes visas harder and shakes your family' : ' and makes visas harder'}.`;
        })()}</p>
      ${isInJail(S) ? `<p class="muted">You are inside for ${jailMonthsLeft(S)} more month${jailMonthsLeft(S) === 1 ? '' : 's'}. Nothing on this card is available until you are out.</p>` : ''}
      ${(V1_CRIMES || []).map(cr => actionRowHtml({ title: cr.label,
        detailHtml: `<span>You would be caught about 1 time in ${Math.max(1, Math.round(1 / (cr.risk || 0.35)))}.</span>` + (() => {
              const price = crimeConvictionPreview(S, cr.id);
              if (!price) return '';
              /* Fine and months in one sentence, before the button: nobody presses
                 this without seeing both halves of the sentence. (Deploy 17.) */
              const inside = price.months > 0 ? ` and ${price.months} months inside` : '';
              return `<span class="muted">A conviction: a fine of up to ${esc(formatMoney(price.baseFine, S.country))}${inside}.${S.career.employed && !isInJail(S) ? ' Your job goes too.' : ''}</span>`;
            })(),
        action: 'commit-crime', id: cr.id, label: 'Go through with it',
        disabled: !(S.player.age >= (cr.minAge || 16) && !isInJail(S)),
        lockHtml: S.player.age < (cr.minAge || 16) ? lockReason(`This opens at ${cr.minAge || 16}`, `You are ${S.player.age}`) : '' })).join('')}
      </details>
    </div>
  `;
}

/* ============================================================================
   TAB 7: PASSPORT & MIGRATION (Passports | Gulf Kafala Work Visas | Study & Consular Visas)
   ========================================================================== */
export function renderWorldTabHtml(S, uiState = {}) {
  /* v411 (mine, disclosed): one passport-validity check for the whole World tab. Every departure
     handler below already refuses an expired passport with 'Your passport is expired...' via
     checkCanCrossBorder; the cards now say so on their face instead of showing a green OPEN chip
     that the tap then contradicts. Chip text PASSPORT EXPIRED (red) names the cause, and the card
     carries the same renew pointer as the gate message, once. */
  const passOk = hasValidPassport(S);
  ensureExtendedState(S);
  const isMinorW = (S.player?.age ?? 0) < 18; /* migration routes are adult decisions */
  const sub = isMinorW ? 'passports' : (uiState.worldSub || 'passports');
  const nav = isMinorW ? '' : renderSubtabs('world', [
    { id: 'passports', label: 'Passports & Legal Status' },
    { id: 'gulf', label: 'Work visas in the Gulf' },
    { id: 'global', label: 'Study and embassy visas' },
    { id: 'legal', label: 'Courts & the law' }
  ], sub);

  const passBanner = renderEditorialBannerHtml(pickDynamicBanner(S, 'world', sub), 'Passport & visas');
  const waiting = pendingApplicationsView(S);
  const waitingCard = waiting.length ? `<div class="card"><h3>Waiting for a decision</h3>${waiting.map(w => `<p class="muted">${esc(w.label)}: decision due in <strong>${esc(w.decisionDate)}</strong> (${w.monthsLeft} month${w.monthsLeft === 1 ? '' : 's'} left${w.interview ? ', interview first' : ''}). Nothing to tap until it lands; applying again would only pay twice.</p>`).join('')}</div>` : '';
  if (sub === 'gulf') return passBanner + nav + waitingCard + renderGulfMigrationSubtabHtml(S, uiState);
  if (sub === 'global') return passBanner + nav + waitingCard + renderGlobalMigrationSubtabHtml(S,uiState);
  if (sub === 'legal') return renderEditorialBannerHtml(pickDynamicBanner(S, 'lifestyle', 'legal'), 'Courts & the law') + nav + renderCourtsAndCrimeSubtabHtml(S);

  const rulesHere = SKILLED_MIGRATION_RULES[S.country];
  /* ONE BOOKLET IS NOT "1 BOOKLET(s)". The pill counted passports the record
     holds and valid in this year, then printed the count with a bracketed
     plural for every number, so a player with one passport read "1 Valid
     Booklet(s)". The word now follows the count. */
  const validBooklets = S.legal.passports.filter(p => p.expiresYear > S.year && S.legal.citizenships.includes(p.country)).length;
  /* Batch43 audit: a citizen never needs a tourist visa for their own
     country, so that desk is not offered (a USA citizen was shown the
     USA B1/B2 desk). The head count and fees-from read the same list. */
  const touristVisas = consularVisasForYear(S.year)
    .filter(vs => !vs.covers.some(c => S.legal.citizenships.includes(c)));
  return `
    ${passBanner}
    ${nav}
    ${waitingCard}
    <div class="card card-elevated">
      <div class="section-head">
        <h2>${icon('passport', 18)} ${S.year >= 2008 ? 'Your passport and visas' : 'Your passport and visas'}</h2>
        ${S.legal.travelBanInCountry ? `<span class="hud-pill text-bad">Travel ban (${esc(getCountry(S.legal.travelBanInCountry).name)})</span>` : `<span class="hud-pill">${validBooklets ? `${validBooklets} valid passport${validBooklets === 1 ? '' : 's'}` : 'No valid passport'}</span>`}
      </div>
      <div style="padding:12px;margin-bottom:12px;background:#edf3ec;color:#26221B;border-radius:10px;font-size:.86rem;line-height:1.8"><strong>Living in ${esc(countryNameInSentence(S.country))}</strong><br>${S.legal.residency.kind === 'citizen' && S.legal.citizenships.includes(S.country) ? `You are a citizen of ${esc(countryNameInSentence(S.country))}.` : `Citizenship: ${esc(S.legal.citizenships.map(c=>countryNameInSentence(c)).join(', '))}<br>Status: ${esc(S.legal.residency.kind.replace(/_/g,' '))}`}${S.legal.residency.kind === 'citizen' ? '' : `<br>${esc(S.legal.residency.permitName||'')}`}${S.legal.residency.expiresYear?` · expires ${esc(monthNameOf(S.legal.residency.expiresMonth||12))} ${S.legal.residency.expiresYear}`:''}${(()=>{const r=S.legal.residency;if(!r.expiresYear||!['work_visa','student_visa','gulf_iqama','golden_visa'].includes(r.kind))return '';const monthsLeft=(r.expiresYear*12+(r.expiresMonth||12))-(S.year*12+S.month);if(monthsLeft>2){const opens=r.expiresYear*12+(r.expiresMonth||12)-2;return `<br>Renewal opens ${esc(monthNameOf(((opens-1)%12)+1))} ${Math.floor((opens-1)/12)}, two months before it ends. You cannot renew earlier; letting it end puts you in the 60 days extra time.`;}const q=permitRenewalQuote(S);return q.ok?`<br><strong>Renewal is open now</strong>: ${esc(formatMoney(q.fee,S.country))} ${esc(MODELLED_MARK)} for ${q.years} more year${q.years===1?'':'s'}. If it ends without renewal you get 60 days extra time.`:`<br>This permit is ending now. If it ends without renewal you get 60 days extra time.`;})()}${activeEntryBans(S).map(b=>`<br><strong>Entry ban, ${esc(countryNameInSentence(b.country))}:</strong> you cannot come back until ${b.untilYear}${b.reason?` (${esc(b.reason)})`:''}. Visa desks for ${esc(countryNameInSentence(b.country))} will refuse you until then.`).join('')}<br>Moving does not give you a new citizenship or passport.${S.education.university?.international||S.postgrad?.active?.international?'<br><strong>Leaving this country ends your full-time study here. Paid university fees are not refunded.</strong>':''}</div>
      ${/* Batch31 audit: the passport booklet printed open, both pages,
            about 90 words between the status line and the renew button —
            the choice waiting when it has expired. The booklet folds
            with its state on the head; renewing stays in sight. */''}
      <details class="tap-section" data-panel="passport-booklet"><summary><span>Your passport booklet</span><span class="hud-pill">${S.legal.passports.some(p => p.expiresYear > S.year) ? `Valid to ${Math.max(...S.legal.passports.filter(p => p.expiresYear > S.year).map(p => p.expiresYear))}` : 'Expired · renew below'} · tap to open</span></summary>
      ${renderPassportDocumentHtml(S)}
      </details>
      <div class="ui-cluster ui-cluster-loose">
        ${(S.player?.age ?? 0) < 18 ? '<span class="muted">Your parents handle your passport until you are 18.</span>' : '<button class="btn btn-navy btn-sm" data-action="renew-passport">Renew ' + (S.year >= 2008 ? 'new ' : '') + 'passport</button>'}
        ${S.country !== S.homeCountry ? `<button class="btn btn-sm" data-action="return-home">Move back for good to ${esc(countryNameInSentence(S.homeCountry))}</button>` : ''}
      </div>
      ${(!S.legal.citizenships.includes(S.country)) ? `
        <div class="muted" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line-soft)">
          Years living here legally in ${esc(countryNameInSentence(S.country))}: <strong class="figs">${S.legal.residency.yearsInCountryLegally || 0} year${(S.legal.residency.yearsInCountryLegally || 0) === 1 ? '' : 's'}</strong>.
          ${rulesHere?.prYears
            ? `You can stay for good after ${rulesHere.prYears} year${rulesHere.prYears === 1 ? '' : 's'} · Citizenship after ${rulesHere.citizenshipYears} year${rulesHere.citizenshipYears === 1 ? '' : 's'}.`
            : `Gulf law: a work Iqama, or a golden visa you pay for yourself (living here for years does not make you a citizen).`}
        </div>
      ` : ''}
    </div>

    ${S.player.age >= 18 ? `
      <div class="card">
        <div class="section-head">
          <h3>Tourist and business visas</h3>
          <span class="muted">${S.year >= 2008 ? 'They check your bank money, your job and home here, and a clean record' : 'They check the trip, your ties here, and a sponsor where the route needs one'}</span>
        </div>
        ${!passOk ? `<p class="muted" style="margin:6px 0 10px">Your passport is expired. Renew it in Passports &amp; Legal Status above. Visas and travel wait until then.${(S.legal.touristVisas || []).some(tv => tv.expiresYear > S.year) ? ' Even visas already stamped wait until then.' : ''}</p>` : ''}
        <details class="tap-section" data-panel="tourist-visas"><summary><span>See the ${touristVisas.length} visa${touristVisas.length === 1 ? '' : 's'}</span><span class="hud-pill">${!passOk ? 'Passport expired' : `embassy fees from ${esc(formatMoney(Math.min(...touristVisas.map(vs => { const eraV = consularVisaFor(vs, S.year); try { return Math.round(convertCurrency(eraV.feeAmount, eraV.feeCur, S.country, S.year)); } catch (e) { return Math.round(convertCurrency(eraV.feeAmount, 'usa', S.country, S.year)); } })), S.country))}`}</span></summary>
        ${touristVisas.map(vs => {
          /* v670 - the fee, the validity and the rule code are the year's (see VISA_ERA in visaMigrationEngine): a 1997 US
             application is $45 and a 1997 UK visit visa is GBP 33. Where a fee is a game figure rather than a published one,
             the card says so on its face. */
          const eraV = consularVisaFor(vs, S.year);
          let fee; try { fee = Math.round(convertCurrency(eraV.feeAmount, eraV.feeCur, S.country, S.year)); } catch (e) { fee = Math.round(convertCurrency(eraV.feeAmount, 'usa', S.country, S.year)); }
          const tripF = consularTripFunds(S, vs);
          /* v676 - the desk asks for a letter only where his own money falls short of the trip (the rule applyConsularTouristVisa applies); a route that does not need one says he is paying for it himself. */
          const sponsorNd = sponsorNeed(S, vs);
          const sponsorAsk = sponsorNd.needed ? sponsorLetterAsk(vs) : null;
          const reqBank = tripF.total;
          const activeFoil = (S.legal.touristVisas || []).find(tv => tv.id === vs.id && tv.expiresYear > S.year);
          const banHere = activeEntryBans(S).find(b => vs.covers.includes(b.country));
          const exemptByPass = visaFreeForSpec(S, vs);
          return `
${/* v405 VISA CARDS (mine, disclosed): consular visa rows become cream cards. Fee, solvency floor, validity and rule code are the
            catalog's own. Chips from real state: VISA-FREE (passport exemption), STAMPED (active foil with its expiry), NEED CASH
            (cash under the embassy fee), OPEN. Button labels and the cash lock reason are unchanged. */''}
            ${examCardHtml({
              tapPanel: `visa-${vs.id}`, tapFact: `Embassy fee <strong class="figs">${esc(formatMoney(fee, S.country))}</strong> · ${eraV.validYears} yr`,
              title: eraV.label,
              facts: `Rule: ${esc(eraV.ruleCode)}${sponsorAsk ? ' · needs a sponsor letter' : ''}`,
              figs: [['MONEY TO SHOW FOR THE TRIP', esc(formatMoney(reqBank, S.country, true))]],
              held: !banHere && !!(activeFoil || (exemptByPass && passOk)),
              heldText: exemptByPass ? 'VISA-FREE' : 'STAMPED',
              chip: banHere ? ['#B03A2E', `ENTRY BAN → ${banHere.untilYear}`] : activeFoil ? ['#2F6B4F', `STAMPED → ${activeFoil.expiresYear}`] : !passOk ? ['#B03A2E', 'PASSPORT EXPIRED'] : exemptByPass ? ['#2F6B4F', 'VISA-FREE'] : S.money.cash < fee ? ['#8A5A00', 'NEED CASH'] : ['#2F6B4F', 'OPEN'],
              btn: `<button class="btn btn-sm ${(activeFoil || exemptByPass) ? '' : 'btn-primary'}" data-action="apply-tourist-visa" data-id="${vs.id}" ${(banHere || activeFoil || exemptByPass || !passOk || S.money.cash < fee) ? 'disabled' : ''}>
                ${banHere ? `Entry ban until ${banHere.untilYear}` : exemptByPass ? '✓ Visa-Free Passport' : activeFoil ? `✓ Stamped (→ ${activeFoil.expiresYear})` : (S.year >= 2008 ? 'Give fingerprints' : 'Apply at the embassy office')}
              </button>
              ${banHere ? lockReason(`Entry ban, ${countryNameInSentence(banHere.country)} will not admit you until ${banHere.untilYear}`, banHere.reason ? `On the record: ${banHere.reason}` : 'Apply again once the ban ends') : ''}
              ${(!banHere && !activeFoil && !exemptByPass && S.money.cash < fee) ? lockReason('Not enough cash for the embassy fee', `Need ${esc(formatMoney(Math.round(fee - S.money.cash), S.country))} more`) : ''}
              ${sponsorAsk ? `<div class="muted ui-mt-1">The desk wants ${esc(sponsorAsk)}.</div>` : ''}
              ${sponsorNd.route && !sponsorNd.needed ? `<div class="muted ui-mt-1">You hold enough to pay for this trip yourself, so the desk does not ask for a sponsor.</div>` : ''}
              ${sponsorAsk ? (() => {
                /* v670 - whose letter the desk will read, and what it says once it has been submitted */
                const best = bestSponsor(S, vs);
                const rec = S.legal.visaSponsor && S.legal.visaSponsor.visaId === vs.id ? S.legal.visaSponsor : null;
                if (rec) return `<div class="muted ui-mt-1">On the record: <strong>${esc(rec.name)}</strong> (${esc(rec.relationship)}), ${esc(formatMoney(rec.incomeLocal, S.country))} a month, who ${esc(rec.statement)}.</div>`;
                if (best) return `<div class="muted ui-mt-1">The desk will read <strong>${esc(best.sp.name)}</strong>'s letter (${esc(best.sp.relationship)}, ${esc(formatMoney(best.sp.incomeLocal, S.country))} a month).</div>`;
                return `<div class="muted ui-mt-1">A letter has to come from a relative or friend who earns. Build up your savings to cover the trip instead, or get to know someone who could sign for you.</div>`;
              })() : ''}
              <div class="muted ui-mt-1">That money covers a return ticket and ${tripF.days} days there.</div>`,
              reqs: []
            })}
          `;
        }).join('')}
        </details>
      </div>
    ` : ''}
  `;
}

function renderGulfMigrationSubtabHtml(S, uiState) {
  const passOk = hasValidPassport(S); /* v411: same expired-passport chip rule as the World tab header */
  if (S.player.age < 18) return `<div class="card"><p class="muted">Gulf work & residency channels open at age 18.</p></div>`;
  const gulfTarget = uiState.gulfTarget || 'uae';

  return `
    <div class="card card-elevated">
      <div class="section-head">
        <h3>${icon('plane', 18)} Gulf work visas · a sponsor holds your permit, pay is tax-free</h3>
        <div class="ui-cluster ui-cluster-tight">
          <button class="btn btn-sm ${gulfTarget === 'uae' ? 'btn-navy' : ''}" data-action="set-gulf-target" data-dest="uae">UAE (AED)</button>
          <button class="btn btn-sm ${gulfTarget === 'sau' ? 'btn-navy' : ''}" data-action="set-gulf-target" data-dest="sau">Saudi Arabia (SAR)</button>
        </div>
      </div>
      ${!passOk ? `<p class="muted" style="margin:6px 0 10px">Your passport is expired. Renew it in Passports &amp; Legal Status above. These routes wait until then.</p>` : ''}
      ${/* Batch31 audit: with a dead passport every route is a dead
            choice, yet all six heads printed. They fold as one card,
            state on the head, routes and fees inside — the same shape
            the tourist visas already use. */''}
      ${!passOk ? `<details class="tap-section" data-panel="dead-gulf-routes"><summary><span>See the ${GULF_ENTRY_CHANNELS.length} ways to get Gulf work</span><span class="hud-pill">Passport expired · tap to open</span></summary>` : ''}
      ${GULF_ENTRY_CHANNELS.map(ch => {
        const fee = ch.upfrontFeeUsd2026 > 0 ? formatMoney(Math.round(convertCurrency(ch.upfrontFeeUsd2026, 'usa', S.country, S.year)), S.country) : 'No fee';
        const lock = gulfChannelLock(S, gulfTarget, ch.id); /* Batch12: same lock the engine refuses with */
        return `
${/* v405 GULF CARDS (mine, disclosed): kafala channel rows become cards. Fee, salary multiplier and scam risk are the catalog's own;
            the scam warning keeps its ⚠ and percentage verbatim. Chip YOU LIVE HERE when already resident, else OPEN. */''}
          ${examCardHtml({
            tapPanel: `gulf-${ch.id}`, tapFact: `Fee to start <strong class="figs">${esc(fee)}</strong>`,
            title: gulfChannelLabel(ch, S.year),
            facts: `→ ${gulfTarget === 'sau' ? 'Riyadh / Jeddah' : 'Dubai / Abu Dhabi'}${ch.scamRisk > 0 ? ` · ⚠ ${Math.round(ch.scamRisk * 100)}% scam risk` : ''}`,
            figs: [['PAY', ch.salaryMult > 0 ? `${ch.salaryMult}× the usual pay` : 'No salary — freelance work']],
            chip: S.country === gulfTarget ? ['#8A857A', 'YOU LIVE HERE'] : !passOk ? ['#B03A2E', 'PASSPORT EXPIRED'] : lock ? ['#8A5A00', 'LOCKED'] : ['#2F6B4F', 'OPEN'],
            btn: `<button class="btn btn-primary btn-sm" data-action="apply-gulf" data-dest="${gulfTarget}" data-channel="${ch.id}" ${lock ? 'disabled' : ''}>Apply</button>
            ${/* Batch31: the expired-passport lock repeats the notice
                  above on every card; the chip and the one notice say
                  it. Other locks still sit under their own button. */''}
            ${lock && passOk ? lockReason(lock) : ''}`,
            reqs: []
          })}
        `;
      }).join('')}
      ${!passOk ? '</details>' : ''}
    </div>

    `;
}

function renderStudyAbroadHtml(S,uiState){
 const dest=uiState.studyDest&&uiState.studyDest!==S.country?uiState.studyDest:COUNTRY_IDS.find(c=>c!==S.country);
 const unis=abroadUniversities(S,dest),uniId=unis.some(u=>u.id===uiState.studyUni)?uiState.studyUni:unis[0]?.id;
 /* The page opens on a course this life can take: a graduate defaulted
    to a bachelor's in the subject she already holds, so the first
    screen was a dead button. Level and subject follow the record
    until the player picks her own. */
 const level=uiState.studyLevel||((S.education.degrees||[]).length
   ? ((S.postgrad?.completed||[]).some(p=>p.tier==='masters_mba')&&!(S.postgrad?.completed||[]).some(p=>p.tier==='fellowship_phd')?'phd':'masters')
   : 'bachelor');
 const majorId=uiState.studyMajor||ABROAD_SUBJECTS.find(id=>level!=='bachelor'||!(S.education.degrees||[]).includes(id))||'cs';
 const funding=uiState.studyFunding||'self';
 const q=studyAbroadQuote(S,dest,{uniId,level,majorId,funding});
 const passDead=!hasValidPassport(S); /* Batch31: a dead passport makes the whole form a dead choice; it folds, state on the head. */
 const field=(title,key,value,options)=>`<label style="display:grid;gap:5px;font-size:.84rem">${title}<select class="filter-select" data-filter="${key}" style="width:100%;max-width:100%">${options.map(o=>`<option value="${esc(o.id)}" ${o.id===value?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label>`;
 return `<div class="card"><h3>Study abroad</h3>${passDead?`<p class="muted" style="margin:6px 0 10px">Your passport is expired. Renew it in Passports &amp; Legal Status above. Study abroad waits until then.</p><details class="tap-section" data-panel="study-abroad-form"><summary><span>See courses and what they cost</span><span class="hud-pill">Passport expired · tap to open</span></summary>`:''}<p class="muted"><span title="Estimated university fees and permit rules; no guaranteed admission or residency." aria-label="Information">ⓘ</span></p>
 <div style="display:grid;gap:10px;margin:14px 0">
 ${field('Country','studyDest',dest,COUNTRY_IDS.filter(c=>c!==S.country).map(c=>({id:c,label:getCountry(c).name})))}
 ${field('University','studyUni',uniId,unis.map(u=>({id:u.id,label:u.name})))}
 ${field('Level','studyLevel',level,ABROAD_LEVELS)}
 ${field('Subject','studyMajor',majorId,MAJORS.filter(m=>ABROAD_SUBJECTS.includes(m.id)).map(m=>({id:m.id,label:m.label})))}
 ${field('Funding','studyFunding',funding,[{id:'self',label:'My cash + savings'},{id:'parents',label:'My parents’ savings'},{id:'scholarship',label:'Help with university fees'}])}</div>
 <p><strong>${q.years} years</strong> · ${esc(formatMoney(q.annualDest,dest))}/year · ${esc(q.feeStatus)}</p><p class="muted">${q.visaRequired?'You need a student permit.':'You are a citizen there: no student visa, and no living-cost money held aside.'} </p>
 <p class="muted">${level==='bachelor'?'First year paid now; later fees monthly, or parents renew.':'All course fees paid now.'} Living costs monthly.</p>
 <div style="background:#f7f3e7;padding:12px;border-radius:10px;font-size:.84rem;line-height:1.8">Fees to pay now: ${esc(formatMoney(q.tuitionDest,dest))}<br>Money set aside to live on: ${esc(formatMoney(q.blockedDest,dest))}${q.blockedDest?' (released over 12 months)':''}<br>Travel and permit budget: ${esc(formatMoney(q.costsDest,dest))}<br><strong>Pay now: about ${esc(aboutMoney(q.totalPlayer,S.country))}</strong><br>Cash you must have in all: about ${esc(aboutMoney(Math.max(q.totalPlayer,q.proofPlayer),S.country))}<br>Money in the place you picked: ${esc(formatMoney(q.available,S.country))}</div>

  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" data-action="apply-study-abroad" data-dest="${dest}" data-uni="${uniId||''}" data-major="${majorId}" data-level="${level}" data-funding="${funding}" ${q.ok?'':'disabled'}>Apply: confirmation, then visa decision</button>${q.ok?'':lockReason(q.reason)}
 <button class="btn btn-sm" data-action="apply-overseas-scholarship" data-dest="${dest}" data-level="${level}" ${overseasScholarshipLock(S,dest,level)?'disabled':''}>Ask for help with university fees</button>${overseasScholarshipLock(S,dest,level)?lockReason(overseasScholarshipLock(S,dest,level)):''}</div>
 <p>Help with university fees: score 85 or more, smarts 75 or more, and English.</p>${passDead?'</details>':''}</div>`;
}

function renderGlobalMigrationSubtabHtml(S,uiState={}) {
  if (S.player.age < 18) return `<div class="card"><p class="muted">Studying and working abroad open at age 18.</p></div>`;
  const globalTargets = ['gbr', 'deu', 'can', 'usa', 'aus', 'nld', 'fra', 'sgp', 'jpn', 'ita'].filter(c => c !== S.country);

  return `
    ${renderStudyAbroadHtml(S,uiState)}

    <div class="card">
      <div class="section-head">
        <h3>${icon('world', 18)} Work abroad with a job offer (${globalTargets.length} countries)</h3>
        <span class="muted">Each country sets its own lowest pay and health checks</span>
      </div>
      ${(() => { const locks = globalTargets.map(cid => skilledVisaLock(S, cid));
        /* Batch12: a lock that closes every route is said once, above the
           grid; a lock that closes one route sits under that button. */
        const common = locks.every(l => l && l === locks[0]) ? locks[0] : '';
        /* Batch33 audit: a dead passport already has its notice on the
           study card above; the same lock printed again here. Other
           common locks still print once, above the grid. */
        return `${common && !common.startsWith('Your passport is expired') ? `<p class="muted" style="margin:0 0 8px">${esc(common)}</p>` : ''}
      <details class="tap-section" data-panel="work-abroad"><summary><span>See the ${globalTargets.length} countries</span><span class="hud-pill">${locks.filter(l => !l).length ? `${locks.filter(l => !l).length} open to you` : 'None open yet'}</span></summary>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px">
        ${globalTargets.map((cid, i) => {
          const co = getCountry(cid);
          const rl = SKILLED_MIGRATION_RULES[cid] || { prYears: 5 };
          const lock = locks[i];
          return `<div>
            <button class="btn" style="justify-content:space-between;width:100%" data-action="apply-skilled-abroad" data-dest="${cid}" ${lock ? 'disabled' : ''}>
              <span>${esc(co.flagCode)} ${esc(co.name)} (stay for good after ${rl.prYears || 5} years)</span>
              <span>→</span>
            </button>
            ${lock && lock !== common ? lockReason(lock) : ''}
          </div>`;
        }).join('')}
      </div></details>`; })()}
    </div>
  `;
}

/* v364 — the skip receipt strip above the dock buttons. Every word here is a
   recorded fact handed over by the fast-forward handler (src/main.js): the
   span in the unit the run used, why it stopped, and a pacing change. It
   never claims anything about what happened inside the skip; the Gazette
   card is that account. */
export function skipReceiptText(r) {
  if (!r) return null;
  /* Nothing moved: only explain when a card really blocked the skip. A
     zero span with any other stop reason gets no receipt, and the strip
     never claims a card was in the way when the run says otherwise. */
  if (!(r.span > 0)) return (r.stop === 'scene' || r.stopTitle)
    ? { span: 'Skip ahead did not move time', stop: r.stopTitle ? `answer this card first: ${r.stopTitle}` : 'answer the card first', pacing: '' }
    : null;
  const n = r.span;
  const spanTxt = `${n} ${r.unit || 'month'}${n === 1 ? '' : 's'}`;
  const stopTxt = r.stop === 'scene'
    ? (r.stopTitle ? `stopped at a decision: ${r.stopTitle}` : 'stopped at a decision')
    : r.stop === 'gameover'
      ? 'the life ended'
      : r.stop === 'child'
        ? 'childhood runs a year per step'
        : 'no decision came up';
  const pacingTxt = r.pacingAfter !== r.pacingBefore
    ? `Pacing now ${r.pacingAfter === 'yearly' ? 'yearly' : 'monthly'}`
    : '';
  return { span: `Skipped ${spanTxt}`, stop: stopTxt, pacing: pacingTxt };
}

export function renderBottomDockHtml(S, activeTab = 'life', uiState = null) {
  if (S.gameOver) return '';
  const blocked = !!S.activeScene;
  const jump = blocked && activeTab !== 'life';
  const mainLabel = S.pacing === 'yearly'
    ? `Advance +1 Year (Age ${S.player.age + 1})`
    : `Next Month (${MONTH_NAMES[S.month % 12].slice(0, 3)})`;
  const receipt = skipReceiptText(uiState && uiState.skipReceipt);

  return `
    <div class="bottom-dock">
      ${receipt ? `<div class="skip-receipt" role="status">
        <span class="sr-arrow" aria-hidden="true">${icon('fastforward', 13)}</span>
        <span class="sr-span">${esc(receipt.span)}</span>
        <span class="sr-stop">${esc(receipt.stop)}</span>
        ${receipt.pacing ? `<span class="sr-pacing">${esc(receipt.pacing)}</span>` : ''}
      </div>` : ''}
      <div class="bottom-dock-inner">
        <button type="button" class="advance-main-btn" ${jump ? 'data-action="switch-tab" data-tab="life" data-jump="1"' : `data-action="advance-one" ${blocked ? 'disabled' : ''}`}>
          ${icon('plus', 18)}
          <span>${jump ? 'A decision is waiting. Tap to answer it' : blocked ? 'Answer the decision first' : mainLabel}</span>
        </button>
        <button type="button" class="btn btn-navy" style="padding:13px 14px" data-action="fast-forward-year" title="Move time forward up to 12 months. It stops when a card needs your choice.">
          ${icon('fastforward', 17)}
          <span>${blocked ? 'Skip ahead (answer the card first)' : (S.player?.age ?? 18) < 18 ? 'Skip ahead 1 year' : 'Skip ahead up to 12 months'}</span>
        </button>
      </div>
    </div>
  `;
}

/* The new-life preview shows one tile per choice, so each picture matches what
   is chosen: the birth country, the era the birth year falls in, and a family
   tile captioned with the chosen background. main.js patches it live as the
   form changes; the form itself is never re-rendered while the player edits. */
/* v2.49 W116 — THE OPENING EXPERIENCE (GAME DESIGN, all mine, disclosed):
   the first 60 seconds are no longer a 9-field settings form. The same
   choices now play as a three-step opening — 1 Where your story begins,
   2 The family you are born into, 3 Your name & your dream — with the
   painted art as the hero, and Start This Life lands on a Chapter One
   birth card built ONLY from recorded state (the birth journal entry
   written by createNewLifeState; the parents, jobs and siblings it names
   are the real generated ones). No new systems, no new art assets, no
   invented text. All field names/ids and the submit contract in main.js
   are unchanged: steps are progressive disclosure over the same single
   form (hidden panels stay in the DOM, so the draft-sync FormData read
   in main.js keeps working), and the family-tier radios carry the same
   name="familyTier" the old select used. */
/* v374 — the new-life hero, and the Chapter One card that follows it, pick the
   birth country's OWN painted scene, and a NEUTRAL picture when the country has
   none. The old map covered ten codes and fell back to city_europe_west.jpg,
   which is the UK's Oxford-and-London scene (countryArt.js tags it ['gbr']), so
   Germany and Brazil opened on a British city. Two of the ten keys (qat, kwt)
   were not countries in the roster at all.
   Countries with their own scene: egy, sau, uae, gbr, usa, deu, can, jpn, che,
   swe, tur. Countries with none (aus, nld, fra, ita, sgp, bra, ind) share
   new_life_beginnings_ink.jpg — a road to the horizon with no city in it, so no
   country is shown another country's place. The caption names the country
   either way. No new art was made for this. */
export const NL_COUNTRY_BANNER = {
  egy: 'cairo_nile_felucca_ink.jpg',
  sau: 'riyadh_neighborhood_ink.jpg',
  uae: 'uae_city_neighborhood_ink.jpg',
  gbr: 'uk_terraced_neighborhood_ink.jpg',
  usa: 'usa_chicago_neighborhood_ink.jpg',
  deu: 'germany_berlin_neighborhood_ink.jpg',
  can: 'canada_toronto_neighborhood_ink.jpg',
  jpn: 'japan_neighborhood_ink.jpg',
  che: 'switzerland_alps_lake_ink.jpg',
  swe: 'sweden_stockholm_archipelago_ink.jpg',
  tur: 'turkey_istanbul_bosphorus_ink.jpg'
};
export const NL_NEUTRAL_BANNER = 'new_life_beginnings_ink.jpg';
function nlHeroBanner(country) {
  return NL_COUNTRY_BANNER[String(country || '').toLowerCase()] || NL_NEUTRAL_BANNER;
}

/* Family-tier one-liners: plain statements of what each tier's recorded
   fields already mean (salaryMult / schoolPref / homeMode in FAMILY_TIERS,
   schema.js) — a description of the starting position, never a promise of
   outcomes. GAME DESIGN copy, disclosed. */
const NL_TIER_NOTES = {
  poor: 'Money is tight. State school and a rented home. Your parents help only if they truly have it spare. No trust fund.',
  middle: 'A steady family home and private school. Your parents can help with real limits, and set aside a small trust fund.',
  rich: 'Real family money: a villa, top schools, a trust fund, and parents who can cover a fair ask.',
  ultra_rich: 'Old family money: a palace, top schools and a full trust fund. Money is never the problem.'
};

/* The painted era scenes exist for two stretches only: the old tram street (the sixties to the mid eighties) and the modern skyline (2010 on). Between them
   there is no picture that fits, so callers draw a year card or nothing. */
/* ---- the drop cap and names ------------------------------------------------
   A spread card sets the first letter of its body as a drop cap (CSS
   .spread .scene-body::first-letter). That is right for "School starts in
   September" and wrong for "Ibrahim, your friend from school": the name prints
   a huge I and "brahim, your friend..." beside it, which reads as a lowercased
   name. Sixty-nine scene bodies in real lives open on a name, so the fix lives
   here, once, instead of in sixty-nine strings: where the body opens on a first
   name from the same pools the people are drawn from, the drop cap is off and
   the name prints normally. */
const DROP_CAP_NAMES = (() => {
  const set = new Set();
  for (const pool of Object.values(NAME_POOLS || {})) {
    for (const sex of ['male', 'female']) for (const n of pool[sex] || []) set.add(String(n));
  }
  return set;
})();
export function sceneBodyOpensOnName(text) {
  const m = String(text || '').trim().match(/^[^\p{L}]*([\p{L}][\p{L}'\u2019-]*)/u);
  return !!m && DROP_CAP_NAMES.has(m[1]);
}
export function sceneBodyDropCapClass(text) {
  return sceneBodyOpensOnName(text) ? ' no-drop-cap' : '';
}

export function eraArtFor(year) {
  const y = Number(year) || 0;
  if (y <= 1985) return 'era_vintage_street_ink.jpg';
  if (y >= 2010) return 'era_modern_city_ink.jpg';
  return null;
}
function eraLower(year) { return eraNameForYear(year).toLowerCase(); }

export function renderNewLifePreviewInnerHtml(d = {}) {
  const country = COUNTRIES[d.country] ? d.country : 'egy';
  const year = Number(d.birthYear) || 1998;
  const tier = WEALTH_CLASSES[d.familyTier] ? WEALTH_CLASSES[d.familyTier].tier : FAMILY_TIERS[d.familyTier] ? d.familyTier : 'middle';
  const clsLabel = WEALTH_CLASSES[d.familyTier]?.label || WEALTH_CLASSES[WEALTH_CLASS_OF_TIER[tier]]?.label || 'Middle';
  const banner = nlHeroBanner(country);
  const cName = getCountry(country).name;
  const tile = (file, alt, cap) => `<figure class="nl-hero-tile"><img decoding="async" src="assets/banners/${file}"${bannerSrcsetAttr(file, '(max-width: 600px) 40vw, 160px')} alt="${esc(alt)}" loading="eager"><figcaption>${esc(cap)}</figcaption></figure>`;
  return `
    <div class="nl-hero">
      <img decoding="async" src="assets/banners/${banner}"${bannerSrcsetAttr(banner, '(max-width: 700px) 100vw, 640px')} alt="${esc(cName)}" loading="eager">
      <div class="nl-hero-caption"><strong>${esc(cName)}</strong><span>${esc(clsLabel)} family · born ${year}</span></div>
    </div>
    <div class="nl-hero-side">
      ${/* v365: the two side tiles are previews, not choices - at phone size
           they read as tappable options. The captions now say what they are:
           the era the chosen year falls in, and the household the chosen
           background gives you. */ ''}
      ${/* opening pass: the era tile names the era the life starts in. The two painted scenes are a 1950s tram street and a 2020s skyline, so they are used only for
           the years they fit; the nineties and 2000s get a plain year card instead of a picture of the wrong decade. */ ''}
      ${eraArtFor(year)
        ? tile(eraArtFor(year), `${eraNameForYear(year)} street scene`, `Era: ${eraLower(year)}`)
        : `<figure class="nl-hero-tile"><div class="nl-era-card" role="img" aria-label="${esc(eraNameForYear(year))}">${year}</div><figcaption>Era: ${esc(eraLower(year))}</figcaption></figure>`}
      ${tile('family_hearth_home_ink.jpg', clsLabel, `Home: ${clsLabel} family`)}
    </div>`;
}

/* Quick birth years above the free field. 1971 is the player who is 26 in 1997. */
const NL_YEAR_PRESETS = [
  { year: 1997, label: 'Born 1997' },
  { year: 1998, label: 'Born 1998' },
  { year: 1971, label: 'Age 26 in 1997' }
];

/* One plain sentence per ambition for the step-3 cards. The engine's own desc lines are three-part lists, too long for a card. */
const NL_AMBITION_NOTES = {
  balanced: 'A steady home, a decent income, and a name people trust.',
  global_passport: 'Pass the exams, get the visa, and build a life in another country.',
  career_wealth: 'Climb to the top of one field and own real property and gold.',
  entrepreneur: 'Save a little, take a risk, and run a business of your own.',
  family_dynasty: 'Look after your parents, keep your marriage, and leave your children something real.'
};

export function renderNewLifeModalHtml(defaults = {}) {
  const selCountry = defaults.country || 'egy';
  const selYear = defaults.birthYear || 1998;
  const selGender = defaults.gender || 'm';
  const selTier = WEALTH_CLASSES[defaults.familyTier] ? defaults.familyTier : WEALTH_CLASS_OF_TIER[defaults.familyTier] || 'middle';
  const selAmbition = defaults.ambition || 'global_passport';
  const selCountryObj = COUNTRIES[selCountry] || COUNTRIES.egy;
  const selCity = (selCountryObj.cities || []).includes(defaults.city) ? defaults.city : (selCountryObj.cities || [])[0] || '';
  const selFamilyStructure = ['both_parents', 'single_mother', 'single_father', 'divorced', 'orphan'].includes(defaults.familyStructure) ? defaults.familyStructure : 'both_parents';
  const selRandomize = defaults.randomizeAll === true || defaults.randomizeAll === '1';
  const selFirst = defaults.firstName || '';
  const selFamily = defaults.familyName || '';
  const step = Math.min(3, Math.max(1, Number(defaults.step) || 1));
  const NL_STEPS = ['Where your story begins', 'The family you are born into', 'Your name & your dream'];

  return `
    <div class="modal-backdrop" id="new-life-modal">
      <div class="modal-sheet nl-sheet">
        <div class="nl-sticky-top">
        <div class="section-head">
          <h2>Begin a New Life</h2>
          <button class="btn btn-sm" data-action="close-new-life">Close</button>
        </div>
        <p class="muted nl-step-label">Step ${step} of 3, <strong>${esc(NL_STEPS[step - 1])}</strong></p>
        <div class="nl-dots" aria-hidden="true">${NL_STEPS.map((s, i) => `<span class="nl-dot ${i + 1 === step ? 'on' : ''} ${i + 1 < step ? 'done' : ''}"></span>`).join('')}</div>
        </div>
        <div id="nl-preview" class="ui-mb-3">${renderNewLifePreviewInnerHtml({ country: selCountry, birthYear: selYear, familyTier: selTier })}</div>

        <form id="new-life-form">
          <div class="form-grid nl-step" data-step="1" ${step === 1 ? '' : 'hidden'}>
            ${/* v365: STEP 1 PICKS WITH TAP CARDS, NOT NATIVE CONTROLS (GAME
                 DESIGN CALLS, mine, unsourced):
                 - The country was a <select> and the year a bare number box:
                   the only two raw OS widgets left in an app where every other
                   choice is a drawn card. Both are now drawn controls over the
                   SAME form fields (name="country" radio group, name="birthYear"
                   number input), so the submit contract, the draft sync and the
                   live preview in src/main.js are unchanged.
                 - The 18 countries and the 1965-2008 range are exactly the ones
                   the old controls had; nothing was added, removed or reordered
                   (COUNTRY_IDS order).
                 - The grid is capped at three rows with its own scroll so step 1
                   stays one screen on a phone. 18 cards stacked would push the
                   Continue button far below the fold.
                 - "Deep" replaces the unexplained star. src/data/countries.js
                   calls tier 1 the seven hyper-deep countries, so the chip and
                   its legend say exactly that and nothing more. */ ''}
            <div class="form-field full">
              <label id="nl-country-label">Birth country (${COUNTRY_IDS.length} available)</label>
              <div class="nl-country-grid" role="radiogroup" aria-labelledby="nl-country-label">
                ${COUNTRY_IDS.map(cid => {
                  const c = COUNTRIES[cid];
                  return `<label class="nl-country-card${cid === selCountry ? ' selected' : ''}">
                    <input type="radio" name="country" value="${cid}" ${cid === selCountry ? 'checked' : ''}>
                    <span class="nl-cc-flag">${esc(c.flagCode)}</span>
                    <span class="nl-cc-name">${esc(c.name)}</span>
                    <span class="nl-cc-cur">${esc(c.currency)}</span>
                    
                  </label>`;
                }).join('')}
              </div>
              
            </div>

            <div class="form-field full">
              <label for="nl-year">Birth year (1965–2008)</label>
              <div class="nl-year-row">
                <button type="button" class="nl-year-step" data-action="nl-year-step" data-delta="-1" aria-label="One year earlier">−</button>
                <input id="nl-year" name="birthYear" type="number" min="1965" max="2008" value="${selYear}">
                <button type="button" class="nl-year-step" data-action="nl-year-step" data-delta="1" aria-label="One year later">+</button>
              </div>
              <div class="nl-year-presets" role="group" aria-label="Quick birth years">
                ${NL_YEAR_PRESETS.map(pr => `<button type="button" class="nl-year-chip${Number(selYear) === pr.year ? ' on' : ''}" data-action="nl-year-set" data-year="${pr.year}">${esc(pr.label)}</button>`).join('')}
              </div>
              <span class="muted ui-note-xs">The year you are born sets the world you grow up in. Prices, schools and laws follow that era.</span>
            </div>

            <div class="form-field full">
              <label class="nl-tier-card ${selRandomize ? 'selected' : ''}">
                <input type="checkbox" name="randomizeAll" value="1" ${selRandomize ? 'checked' : ''}>
                <strong>Surprise me: randomize everything</strong>
                <span>One tap lets the game choose the country, year, family and name for you.</span>
              </label>
            </div>
          </div>

          <div class="form-grid nl-step" data-step="2" ${step === 2 ? '' : 'hidden'}>
            <div class="form-field full">
              <label for="nl-city">Home city in ${esc(selCountryObj.name)}</label>
              <select id="nl-city" name="city">
                ${(selCountryObj.cities || []).map(city => `<option value="${esc(city)}" ${city === selCity ? 'selected' : ''}>${esc(city)}</option>`).join('')}
              </select>
              <span class="muted ui-note-xs">The city you grow up in shapes your schools, your first jobs and what a home costs.</span>
            </div>

            <div class="form-field full">
              <label id="nl-family-structure-label">Who raises you</label>
              <div class="nl-tier-grid" role="radiogroup" aria-labelledby="nl-family-structure-label">
                ${[['both_parents', 'Both parents', 'Your mother and father raise you together.'],
                   ['single_mother', 'Single mother', 'Your mother raises you on her own.'],
                   ['single_father', 'Single father', 'Your father raises you on his own.'],
                   ['divorced', 'Divorced parents', 'Your parents split, and you live between two homes.'],
                   ['orphan', 'Orphan', 'You grow up without either parent.']].map(([k, label, note]) => `
                  <label class="nl-tier-card ${k === selFamilyStructure ? 'selected' : ''}">
                    <input type="radio" name="familyStructure" value="${k}" ${k === selFamilyStructure ? 'checked' : ''}>
                    <strong>${esc(label)}</strong>
                    <span>${esc(note)}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <div class="form-field full">
              <label id="nl-tier-label">Family background</label>
              <div class="nl-tier-grid" role="radiogroup" aria-labelledby="nl-tier-label">
                ${Object.entries(WEALTH_CLASSES).map(([k, v]) => `
                  <label class="nl-tier-card ${k === selTier ? 'selected' : ''}">
                    <input type="radio" name="familyTier" value="${k}" ${k === selTier ? 'checked' : ''}>
                    <strong>${esc(v.label)}</strong>
                    <span>${esc(NL_TIER_NOTES[k] || v.note || '')}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="form-grid nl-step" data-step="3" ${step === 3 ? '' : 'hidden'}>
            <div class="form-field">
              <label for="nl-gender">Gender</label>
              <select id="nl-gender" name="gender">
                <option value="m" ${selGender === 'm' ? 'selected' : ''}>Male</option>
                <option value="f" ${selGender === 'f' ? 'selected' : ''}>Female</option>
              </select>
            </div>

            <div class="form-field">
              <label for="nl-first">First name (blank for a random one)</label>
              <input id="nl-first" name="firstName" type="text" value="${esc(selFirst)}" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" placeholder="A name from your country">
            </div>

            <div class="form-field">
              <label for="nl-family">Family name (blank for a random one)</label>
              <input id="nl-family" name="familyName" type="text" value="${esc(selFamily)}" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" placeholder="A family name from your country">
            </div>

            <div class="form-field full">
              <label id="nl-ambition-label">Your big goal in life</label>
              <div class="nl-tier-grid nl-ambition-grid" role="radiogroup" aria-labelledby="nl-ambition-label">
                ${Object.values(LIFE_AMBITIONS).map(a => `
                  <label class="nl-tier-card ${a.id === selAmbition ? 'selected' : ''}">
                    <input type="radio" name="ambition" value="${a.id}" ${a.id === selAmbition ? 'checked' : ''}>
                    <strong>${esc(a.label)}</strong>
                    <span>${esc(NL_AMBITION_NOTES[a.id] || a.desc)}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="nl-nav">
            ${step > 1 ? `<button type="button" class="btn" data-action="nl-step-back">Back</button>` : `<span style="display:flex;align-items:center;flex-wrap:wrap;gap:8px"><span class="ui-note"><strong>Theme:</strong></span>${renderThemeToggleHtml()}<button type="button" class="btn btn-sm" data-save="open">Import a saved life</button></span>`}
            ${step < 3
              ? `<button type="button" class="btn btn-primary nl-continue" data-action="nl-step-next">Continue</button>`
              : `<button type="submit" class="btn btn-primary nl-continue">Start This Life</button>`}
          </div>
        </form>
      </div>
    </div>
  `;
}

/* The Chapter One birth card, shown once when a new life begins. Every
   word on it is recorded state: the birth line is the milestone journal
   entry createNewLifeState writes (city, country, year, the real parents
   and their real generated jobs, siblings), the chapter name comes from
   getCurrentChapter, the art is the country's existing painted banner.
   Nothing here is generated for show. */
export function renderChapterOneHtml(S) {
  const cObj = getCountry(S.country);
  const chapter = getCurrentChapter(S);
  const banner = nlHeroBanner(S.country);
  const eraArt = eraArtFor(S.year);
  const entries = S.journal || [];
  let birth = null;
  for (let i = entries.length - 1; i >= 0; i--) { if (entries[i] && entries[i].category === 'milestone') { birth = entries[i]; break; } }
  return `
    <div class="chapter-one-backdrop">
      <div class="chapter-one-card">
        <div class="chapter-one-art${eraArt ? '' : ' chapter-one-art-2'}">
          <img decoding="async" src="assets/banners/${banner}"${bannerSrcsetAttr(banner, '(max-width: 700px) 100vw, 560px')} alt="${esc(cObj.name)}" loading="eager">
          ${eraArt ? `<img decoding="async" src="assets/banners/${eraArt}"${bannerSrcsetAttr(eraArt, '(max-width: 700px) 40vw, 220px')} alt="The era you were born into" loading="eager">` : ''}
          <img decoding="async" src="assets/banners/family_hearth_home_ink.jpg"${bannerSrcsetAttr('family_hearth_home_ink.jpg', '(max-width: 700px) 40vw, 220px')} alt="The family home" loading="eager">
        </div>
        <div class="chapter-one-kicker">Chapter One, ${esc(chapter.name)}</div>
        <h2 class="chapter-one-name">${esc(S.player.fullName)}</h2>
        <div class="chapter-one-where">${esc(S.city || cObj.name)}${S.city ? `, ${esc(cObj.name)}` : '' } · ${S.year}</div>
        ${birth ? `<p class="chapter-one-birth">${esc(birth.text)}</p>` : ''}
        <button type="button" class="btn btn-primary chapter-one-begin" data-action="close-chapter-one">Begin the story</button>
      </div>
    </div>
  `;
}

/* v2.49 W118 — YEAR IN REVIEW (GAME DESIGN, all mine, disclosed): when a
   single advance turns the calendar year, a cinematic card closes the
   year that just ended. Every word is recorded state: the highlights are
   that year's journal entries (milestones first, newest first, up to
   three, verbatim), the money line is the change between the two
   recorded net-worth snapshots recordFinanceHistorySnapshot takes at the
   first render of each year (disclosed as "at the turn of the year"),
   and the art is the game's existing painted banner. Design calls: the
   review fires only on single advances (fast-forward keeps its own
   summary card), only when the turn did not pause for a scene (a waiting
   decision owns the screen), and never at game over (the legacy screen
   owns that moment); a year with no recorded entries says so honestly
   instead of inventing a highlight. */
export function renderYearReviewHtml(S, endedYear, reviewPos = 1, reviewTotal = 1) {
  /* reviewPos/reviewTotal (v342): the reviews queue one per ended year and
     are shown oldest first. When several years are waiting, the card says
     where it is in the run so a 2024 review over a 2026 page reads as
     intended order, not a bug. GAME DESIGN CALL (mine, unsourced): the run
     counts only unreviewed ended years; closing one advances the count. */
  const cObj = getCountry(S.country);
  const ey = Number(endedYear);
  const endedAge = Math.max(0, (S.player?.age ?? 0) - (S.year - ey));
  const entries = (S.journal || []).filter(j => j && j.year === ey && j.text);
  const seen = new Set();
  const highlights = [];
  for (const preferMilestone of [true, false]) {
    for (const j of entries) {
      if (highlights.length >= 3) break;
      if (preferMilestone && j.category !== 'milestone') continue;
      const key = j.text.slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);
      highlights.push(j.text);
    }
  }
  const snaps = Array.isArray(S.financeHistory) ? S.financeHistory : [];
  /* THE YEAR'S FIGURE IS THE HEADER'S. The end is the net worth the header shows now (the card opens on the turn that crossed the year);
     the start is the snapshot taken on the same turn of the ended year, and only a snapshot recorded in this calendar month (by a turn, not
     a render) in today's money counts: one written mid-year or in another currency is not the header of that month, so the line prints nothing. */
  const isJanSnap = h => !!h && Number(h.month) > 0 && Number(h.month) === Number(S.month) && h.currency === cObj.currency && Number.isFinite(Number(h.netWorth));
  const startSnap = snaps.find(h => Number(h.year) === ey && isJanSnap(h));
  const endNow = (Number(S.year) === ey + 1) ? computeNetWorthLocal(S) : (() => { const e = snaps.find(h => Number(h.year) === ey + 1 && isJanSnap(h)); return e ? Number(e.netWorth) : null; })();
  const delta = (startSnap && endNow !== null) ? Math.round(endNow - Number(startSnap.netWorth)) : null;
  const banner = pickDynamicBanner(S, 'life');
  return `
    <div class="chapter-one-backdrop">
      <div class="chapter-one-card year-review-card">
        <div class="chapter-one-art year-review-art">
          <img decoding="async" src="assets/banners/${banner}"${bannerSrcsetAttr(banner, '(max-width: 700px) 100vw, 560px')} alt="${esc(cObj.name)} in ${ey}" loading="eager">
        </div>
        <div class="chapter-one-kicker">${ey}: A Year of Your Life</div>
        ${reviewTotal > 1 ? `<div class="year-review-pos muted">Reviewing each ended year in order: ${reviewPos} of ${reviewTotal}</div>` : ''}
        <h2 class="chapter-one-name" style="font-size:1.35rem">Age ${endedAge} in ${esc(cObj.name)}</h2>
        ${highlights.length
          ? `<div class="year-review-highlights">${highlights.map(t => `<div class="year-review-line">${esc(t)}</div>`).join('')}</div>`
          : `<p class="muted" style="margin:0 0 14px">A quiet year, the record holds nothing remarkable, and that is the honest record.</p>`}
        ${delta ? `<div class="year-review-money ${delta >= 0 ? 'text-good' : 'text-bad'}">Net worth ${delta >= 0 ? 'grew' : 'fell'} ${esc(formatMoney(Math.abs(delta), S.country, true))} over the year</div>` : (endNow !== null && Number.isFinite(endNow) ? `<div class="year-review-money">Net worth now ${esc(formatMoney(Math.round(endNow), S.country, true))}</div>` : '')}
        <button type="button" class="btn btn-primary chapter-one-begin" data-action="close-year-review">Continue into ${ey + 1}</button>
        ${/* v357 reviewer fix: a Skip-ahead run can leave a queue of ended years, and
             stepping through them one card at a time is a chore on a phone. This
             secondary control clears the whole queue in one tap and appears only
             while more than one review is waiting, so a single-year review keeps
             its one obvious button. */ ''}
        ${reviewTotal - reviewPos > 0 ? `<button type="button" class="btn year-review-skip" data-action="skip-all-year-reviews">Skip the rest: ${reviewTotal - reviewPos} more year${reviewTotal - reviewPos === 1 ? '' : 's'}</button>` : ''}
      </div>
    </div>
  `;
}
