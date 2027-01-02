import{deadLifeBlocks,DEAD_LIFE_MESSAGE}from'./core/deadLifeGuard.js';
import{setSupplier as setInputSupplier}from './systems/businessSuppliers.js';
import {courtshipAction,reconnectCourtship} from './systems/courtshipLife.js';
import{toggleHardLifeEvents}from'./systems/hardLifePrefs.js';
import{settleWaterDamage}from'./systems/homeWaterDamage.js';
import{settlePersonalReceivable,writeOffTenantDebt}from'./systems/personalReceivables.js';
import {repairPlayerRentalDamage,payPlayerRentArrears} from './systems/playerTenancy.js';
import{hiringAction}from'./systems/companyHiring.js';
import{customerAction}from'./systems/companyCustomers.js';
import{complianceAction}from'./systems/companyCompliance.js';
import{contractAction}from'./systems/companyContracts.js';
import{lotAction}from'./systems/companyLots.js';
import{competitionAction}from'./systems/companyCompetition.js';
import{receivablesAction}from'./systems/companyReceivables.js';
import{upgradeSpecialty,convertWithTrial}from'./systems/companyMigration.js';
import{governanceAction,negotiateFamilyStake}from'./systems/companyGovernance.js';
import{npcCompanyAction}from'./systems/companyNpcControls.js';
import{estateReviewAction}from'./systems/companyEstateReview.js';
import{trustPlanAction,trustTopup,replaceTrustee}from'./systems/companyTrust.js';
import{companyAgreementAction}from'./systems/companyMarital.js';
import{branchAction}from'./systems/companyBranches.js';
import{migrateCompanyModel}from './systems/companyMigration.js';
import{changeFamilyRota}from './systems/companyRota.js';
import{correctFamilyName}from './systems/familyName.js';
import{familyShareAction,familyCouncil}from './systems/companyOwnership.js';
import{buyoutDivorceShares,negotiateDivorceShares}from'./systems/companyDivorceShares.js';
import{hireFamily,hireFamilyManager}from'./systems/companyFamily.js';
import{equipmentAction}from'./systems/companyEquipment.js';
import{customCloudQuote,serverAction}from'./systems/companyServers.js';
import{techBase}from'./systems/techStartup.js';
import{inputAction}from './systems/companyInputUI.js';
import{catalogAction}from './systems/companyCatalog.js';
import{growthAction}from './systems/companyGrowth.js';
import{operatingBase}from './systems/companyOperatingContent.js';
import{operatingAction}from './systems/companyOperatingContent.js';
import{companyAction}from './systems/companyLifecycle.js';
import{techAction}from './systems/techStartup.js';
import{openInternationalBusiness}from './systems/businessInternational.js';
import{launchBusinessProduct}from './systems/businessProducts.js';
import { regulariseBusinessOwnership, renameBusiness } from './systems/businessEngine.js';
import{improveBusiness}from './systems/businessImprovements.js';
import{toggleEmployeeBenefit}from './systems/businessBenefits.js';
import{answerEmployeeRequest,manageEmployee}from './systems/businessPeople.js';
import{answerPeopleDecision}from './systems/peopleAutonomy.js';
import{answerSpouseDecision}from './systems/spouseAutonomy.js';
import{relationshipAction,playerAffairAction}from './systems/relationshipProgression.js';
import{enrollChildCourse,enrollChildSchoolYear,joinSchoolWaitingList,leaveSchoolWaitingList,settleLoanOnWithdrawal}from './systems/educationFunding.js';
import{overpayStudentLoan,electIncomeRepayment}from './systems/studentLoanRepayment.js';
import{requestSupportReview}from './systems/divorceModel.js';
import{proposeSchedule,setHolidaySplit,requestRelocation,stepParentAction}from './systems/coParenting.js'; /* Weak28-B */
import {buyRuralCabin} from './systems/economyEngine.js';
import { buyParentsHomeGift } from './systems/parentHousing.js';
import { fundParentRetirement, cancelParentRetirementSupport } from './systems/parentRetirement.js';
import { takeFamilyLoan, forgiveFamilyLoan, askFamilyForgiveness, signGuarantee, refuseGuarantee, setFamilySupport, pauseFamilySupport, stopFamilySupport, openFamilyMoneyFor } from './systems/familyMoney.js'; /* Weak30-A */
import { chooseProbateRoute, recordDigitalWishes, recordRecoveryInstruction, recordLetterOfWishes, chooseContestRoute, chooseMissingSearch, traceDormant } from './systems/estateSettlementDepth.js'; /* Weak31-D */
import {supportChildAfterSeparation} from './systems/marriageFamilyEngine.js';
import { startFamilyLeave, endFamilyLeave, restoreFullTime, claimChildBenefit } from './systems/parentalLeave.js';
import { startSecondJob, quitSecondJob, askSecondJobConsent, startSabbatical, endSabbatical, startDownshift, restoreFullTimeHours } from './systems/workPatterns.js'; /* Weak30-C */
import { enterAcademy, seekContract, signContract, declineOffer, setTrainingLoad, setDopingStance, retireFromSport, startPostCareer, normalizeProSport } from './systems/proSport.js'; /* Weak31-C */
import { resolvePendingOffence, setZoneMode, payZoneArrears, takeInspection, payInspectionRepair, assessWriteOff, settleWriteOff } from './systems/drivingEnforcement.js'; /* Weak32-D */
import { acceptGrant, exerciseOptions, sellShares, joinSharePlan, withdrawSharePlan, sellToEmployeeTrust, foundSocialEnterprise, becomeTrustee, resignTrustee, joinCooperative, leaveCooperative } from './systems/equityOwnership.js'; /* Weak33-D */
import { startMotoTraining, takeMotoTest, buyMotorcycle, sellMotorcycle, toggleMotoWinter, toggleMotoPillion, buyClassic, startClassicRestoration, sellClassic, acceptCompanyCar, toggleCompanyFuelBenefit, endCompanyCarChoice, takeSeasonLoan, takeCycleScheme, takeTransitPass, endTransitPass } from './systems/vehiclesCommute.js'; /* Weak34-B */
import { joinUnion, leaveUnion, callStrike, fileTribunalClaim, challengeNonCompete, buyOutNonCompete, requestRemoteWork, endRemoteWork, workFromAbroad, demandWages } from './systems/workplaceRights.js';
import { changeContract, convertAgencyToPermanent, takeClawbackDeal } from './systems/workContracts.js'; /* Weak36-C */
/* ============================================================================
   World Life Complete Edition — Master UI & Action Controller (src/main.js)
   Clean event-delegated loop wiring all 7 tabs, sub-tabs, 3D visuals & catalogs.
   ========================================================================== */

import { createNewLifeState, ensureExtendedState, queueScene, createSaveGoal, setJournalReaction, walletMove, recordJournal } from './core/schema.js';
import { playerFamilyStakes, familyStakeBookValue } from './core/businessRecord.js';
import {
  advanceSingleTurn, advanceQuietMonths,
  fastForwardTurns, healWaitingScenes,
  resolveActiveSceneChoice,
  focusOpenedScene,
  saveGameToStorage,
  loadGameFromStorage
} from './core/gameLoop.js';
import { getCountry, formatMoney, setMoneyYear } from './data/countries.js';
import { eraLocalCost, convertCurrency } from './data/economy.js';
import { getUniversitiesFor, getBanksFor } from './data/institutions.js';
import { interactWithPerson, fulfillPromise, callPerson, visitPerson, openGiftScene, openAskHelpScene, openConversationScene } from './systems/soulEngine.js';
import {
  depositToSavings,
  withdrawFromSavings,
  buyBankCertificate,
  buyGold21k,
  sellGold21k,
  takePersonalLoan,
  takeStaffLoan,
  repayBusinessDebt,
  fundBusinessFromOwner,
  rentHousingUnit,
  moveIntoOwnedProperty,
  moveOutAndLeaseProperty,
  togglePropertyRental,
  sellVehicle,
  repayPropertyDebtEarly,
  renewCarRegistration,
  payCarInsurance,
  payCarService,
  repairCar,
  setAutoInsuranceTier,
  doBalanceTransfer,
  arrangeOverdraft,
  pawnItem,
  redeemPawn,
  settleRentToOwnEarly,
  setTakafulMotor
} from './systems/economyEngine.js';
import { depositHalalSavings, withdrawHalalSavings, setTakafulFamily } from './systems/islamicFinance.js'; /* Weak31-A */
import { setTransportMode } from './systems/transportMobility.js'; /* weak20-B */
import {
  enrollInUniversity,
  chooseSchool,
  changeSchool,
  setTrack,
  setStudyEffort,
  hireTutor,
  joinClub,
  applyScholarship,
  applyInternship,
  applyToUniversity,
  listAvailableJobs,
  applyForJob,
  checkJobApplication,
  staffLoanTerms,
  buildJobInterviewScene,
  requestRaiseOrPromotion,
  retireFromCareer,
  launchSmallBusiness,
  sellSmallBusiness,
  setBusinessMode
} from './systems/careerEducationEngine.js';
import {
  setWorkMode,
  takeOnWork,
  trainQualify,
  askForMore,
  requestTransfer,
  requestLeave,
  applyPromotion,
  peopleAtWork,
  requestResign,
  walkOut
} from './systems/careerActions.js';
import {
  renewPassport,
  transitionResidency,
  applyStudyAbroad,
  applyOverseasScholarship,
  applyGulfWorkChannel,
  applyDirectSkilledVisa,
  applyPremiumOrGoldenResidency,
  sponsorFamilyReunification,
  applyFamilyRoute,
  applyCitizenship,
  renounceCitizenship,
  returnToHomeCountry,
  askEmployerSponsorship,
  requestSponsorTransfer,
  renewCurrentPermit,
  claimAsylum,
  appealAsylumRefusal,
  leaveVoluntarily,
  appealEntryBan,
  applyTravelDocument,
  withdrawVisaApplication
} from './systems/visaMigrationEngine.js';
import {
  setBusinessHeir,
  setWillPrimaryHeir,
  clearBusinessHeir,
  clearWillPrimaryHeir
} from './systems/businessLegacy.js';
import {
  introducePartnerProspect,
  moveInTogetherCohabitation,
  proposeEngagement,
  toggleEngagementPrenup,
  celebrateWedding,
  initiateDivorce,
  enrollChildInProgram,
  playWithChild,
  teachChild,
  takeChildOut,
  helpChildWithHomework,
  setTryingForBaby,
  setContraception,
  setPregnancyCareRoute,
  adoptChild,
  fosterChildAction,
  convertFosterPlacement,
  cancelPlacementApplication,
  startDonorCycle,
  startSurrogacy,
  cancelSurrogacy,
  cycleHouseholdSplit
} from './systems/marriageFamilyEngine.js';
import {
  visitHospitalCheckup,
  runDiagnosticTestOrMed,
  continueAsChild
} from './systems/healthDirectorEngine.js';
/* v2.13 Worker 1 — evaluate achievements after each advance / scene / action. */
import { evaluateProgress } from './systems/progressEngine.js';
import { runDiseaseTreatment } from './systems/mortalityModel.js';
import {
  findBusiness,
  hireBusinessEmployee,
  fireBusinessEmployee,
  fireConfirmPrompt
} from './systems/businessStaff.js';
/* v2.17 W3 §4: train / promote actions for business staff. */
import {
  trainBusinessEmployee,
  promoteBusinessEmployee
} from './systems/businessRoles.js';
import {
  takeBusinessLoan,
  payExtraOnBusinessLoan,
  businessLoanChoiceAmount,
  businessLoanExtraChoiceAmount
} from './systems/businessLoans.js';
/* v2.11 W3: business premises handlers (rent / run from home / repair /
   rent review) — see businessPremises.js. */
import {
  rentBusinessPremises,
  businessMovePreview,
  setBusinessDistrict,
  setBusinessHomePremises,
  repairBusinessPremises,
  reviewBusinessRent,
  acceptBusinessRentReview,
  declineBusinessRentReview
} from './systems/businessPremises.js';
/* v2.14 — manager (W2), per-industry decisions (W3), buying + branches
   (W4), exits + cash (W5). The dispatch below wires the 24 new
   data-actions from the business card render helpers. */
import {
  hireManager,
  fireManager,
  setManagerPolicy,
  promoteStaffToManager,
  answerManagerAsk,
  investigateEmbezzlement,
  sueManager,
  takeOverBusiness
} from './systems/businessManager.js';
import { applyDecision } from './systems/businessDecisions.js';
/* v2.18 W1 (§1) — real work inside the job: resolving a piece of work. */
import { resolveCareerWork } from './systems/careerWork.js';
import {
  orderStock,
  setPrice,
  chooseSupplier,
  setOvertime,
  giveDayOff,
  spendMarketing,
  maintainPremises,
  opsExpandBusiness,
  moveBusiness,
  opsWithdrawCash,
  opsReinvestCash,
  opsPayDownDebt
} from './systems/businessOperations.js';
import {  setItemPrice , shelfOrder } from './systems/businessCatalog.js';
import {
  findForSaleListing,
  buyBusinessDueDiligence,
  buyBusiness
} from './systems/businessAcquisitions.js';
import {
  openBranch,
  sellBranch,
  closeBranch
} from './systems/businessBranches.js';
import {
  tradeSaleOffer,
  negotiateTradeSale,
  acceptTradeSale,
  managementBuyout,
  ipoBusiness,
  franchiseBusiness,
  revokeFranchise,
  withdrawBusinessCash,
  reinvestBusinessCash
} from './systems/businessExits.js';
/* v2.15 W1 — landlord: named tenants, deposits, damage, leases, market. */
import {
  findTenant,
  openTenantSearch,
  signTenantCandidate,
  closeTenantSearch,
  findPropertyOrUnit,
  giveTenantTime,
  startEviction,
  renewLease,
  maintainProperty,
  setPropertyInsurance,
  setPropertyTakaful,
  fixDamage,
  settleDeposit,
  endTenancy,
  ensureTenancyReceivable,
  tenantArrearsLocal,
  migrateBuildingUnits,
  rentOutUnit,
  acceptShopOffer,
  counterShopOffer,
  declineShopOffer,
  stopUnitLease,
  moveIntoUnit,
  listUnitForSale, acceptSaleOffer, counterSaleOffer, waitSaleOffer, setSaleAsking, withdrawSaleListing,
  convertTopFloorToPenthouse,
  askCoOwners,
  buyOutCoOwners
} from './systems/propertyLandlord.js';
import { resolveNeighbourComplaint } from './systems/plotNeighbours.js';
/* v676ci - a tenant out of work can take a job at his own shop in that city. */
import { hireTenantAtShop, letTenantGoFromShop } from './systems/tenantShopHiring.js';
import {
  buyCompoundOrDistrictUnit,
  upgradePropertyFinishing,
  furnishPropertyRoom,
  askTenantWorkConsent, fitOutCommercialUnit,
  buyRoomItem, repairRoomItem, sellRoomItem,
  furnishingOptions,
  furnishingStyleKey,
  installPropertyUpgrade,
  toggleHouseholdStaff,
  purchaseLandPlot,
  startCustomConstructionOnLand, resolveBuildFailure, resolvePlotHistory, applyBuildingPermit, resolveElevator,
  respecLandBuild,
  obtainOrRenewDrivingLicence,
  buyShowroomCar,
  purchaseShopCatalogItem,
  resellInventoryItem,

  saveShopItemForLater,
  removeShopWishlist,
  compareShopItems,
  askShopkeeperAboutItem,
  planTrip,
  cancelTripPlan,
  compareTrips,
  cardLimitBenefit,
  payWithCard,
  useCardPerk,
  getHaircut,
  buyOutfit,
  openCreditCard,
  payCreditCard,
  closeCreditCard,
  requestCardLimitIncrease,
  investInMarketAsset,
  liquidateMarketAsset, moveCryptoCustody,
  sendInternationalRemittance, remittanceQuote,
  payAnnualZakat,
  sitExamOrLicensingBoard,
  applyGermanChancenkarte,
  undergoSurgeryOrFertility,
  takeVacationOrPilgrimage,
  doDailyActivity, joinLeisureSubscription, cancelLeisureSubscription, freezeLeisureSubscription, renewLeisureContract, startRecovery,
  launchCivilLawsuit,
  commitRiskyCrime,
  takeSideOrStudentGig,
  joinGamiyaCircle,
  registerProfessionalSyndicate,
  enrollPostgraduateProgram,
  growCreatorOrExpertChannel, castVote, castAbsenteeVote, registerCreatorPaper, runLocalCampaign, runCampaign, resignOffice,
  adoptCompanionPet,
  chooseOldAgeCare,
  feedPet,
  playWithPet,
  trainPet,
  takePetToVet,
  rehomePet, togglePetInsurance,
  toggleInsurancePolicy,
  setEstateWillPlan,
  renovateProperty,
  sellOwnedProperty,
  demolishOwnedProperty,
  togglePropertyTenantMode,
  setWeeklyTimeFocus,
  applyConsularTouristVisa,
  setPropertyFacadePalette,
  remodelPropertyRoomPurpose,
  expandPropertyFootprint,
  customizePlayerAppearance
} from './systems/completeLifeSystems.js';
import { switchEnergyTariff } from './systems/utilityBills.js';
import { registerMove, updateAddressRecord, startMailRedirect, settleFinalMeterReading, switchHouseholdContract, revertSwitch, setMobilePlan, installSmartMeter, convertToPrepay, topUpPrepay, convertFromPrepay, installWaterMeter, buyTvLicence, declareNoLiveTv, evadeTvLicence } from './systems/householdAdmin.js'; /* Weak37-A */
import { startApprenticeship } from './systems/tradesPostgrad.js';
import { donateToCharity, foundFoundation, addToFoundation, volunteerShift } from './systems/givingLife.js';
import { doCpd, renewLicence, buyMalpracticeCover, applyReinstatement } from './systems/professionalStanding.js';
import { cureMortgageArrears, agreeMortgageForbearance, agreeRentArrearsPlan, applySocialHousing, acceptSocialHousing, enterShelter, buySharedOwnership, staircaseSharedOwnership } from './systems/housingDistress.js';
import { applyDebtRelief, buyTravelInsurance, settleFlightDisruption, debtReliefTravelSummary } from './systems/debtReliefTravel.js'; /* Weak28-D */
import { creditEnforcementAction } from './systems/creditEnforcement.js'; /* Weak37-B */
import { preventiveAction } from './systems/preventiveHealth.js'; /* Weak27-D */
import { electiveAction } from './systems/electiveHealth.js'; /* Weak34-C */
import { careFundingAction } from './systems/careFunding.js'; /* Weak31-B */
import { redressAction } from './systems/redress.js'; /* Weak32-B */
import { civicLocalAction } from './systems/civicLocal.js'; /* Weak33-B */
import { ipAction } from './systems/intellectualProperty.js'; /* Weak28-A */
import { taxAction } from './systems/taxDepth.js'; /* Weak29-A */
import { tenureAction } from './systems/propertyTenure.js'; /* Weak30-D */
import { homeLeisureAction } from './systems/homeLeisure.js'; /* Weak32-A */
import { youthPathwaysAction } from './systems/youthPathways.js'; /* Weak33-A */
import { schoolYouthAction } from './systems/schoolYouth.js'; /* Weak37-C */
import { homeRetrofitAction } from './systems/homeRetrofit.js'; /* Weak33-C */
import { nomadSecondHomeAction } from './systems/nomadSecondHome.js'; /* Weak34-D */
import { luxuryAction } from './systems/luxuryOwnership.js'; /* Weak35-A */
import { retireAbroadAction } from './systems/retirementAbroad.js'; /* Weak35-B */
import { benefitsAction } from './systems/benefitsSupport.js'; /* Weak36-B */
import { flatshareAction } from './systems/flatshare.js'; /* Weak35-C */
import { mortgageLifecycleAction } from './systems/mortgageLifecycle.js'; /* Weak36-A */
import { adultLearningAction } from './systems/adultLearning.js'; /* Weak35-D */
import { propertyChainAction } from './systems/propertyChain.js'; /* Weak36-D */
import { deathAdminAction } from './systems/deathAdmin.js'; /* Weak37-D */
import { learningAction } from './systems/learningSupport.js'; /* Weak28-C */
import { claimWarranty, payForRepair, returnOnlinePurchase, disputeCardCharge, recoverFromScam, freezeAccounts, buyProtection } from './systems/consumerRights.js';
import { digitalAction } from './systems/digitalLife.js'; /* Weak32-C */
import { recordFuneralWish, buyPrepaidFuneralPlan, cancelPrepaidFuneralPlan, buyGravePlot, registerOrganDonor, tellFamilyOrganDonor, withdrawOrganDonor, recordAdvanceDirective, arrangeFuneralFor, claimBereavementLeave } from './systems/funeralWishes.js';
import { buyPlot, startProject, rentUnit, sellUnit, rentVacantIn, sellVacantIn, vacantUnitsIn, ensurePropertyDev, renameProject, BUILD_KINDS, sellOffPlan, resolveBuildDelay } from './systems/propertyDev.js';
import { openSupermarketBusiness, hireSupermarketStaff, fireSupermarketStaff, stopRunningSupermarket, launchOnline, takeOnlineDown, setAdsLevel, addScoLane, growFloor, buildNewFloor } from './systems/supermarketBusiness.js';
import { repairGearLot, replaceGearLot } from './systems/supermarketGear.js';
import {
  companyById, moveIntoCompany, moveOutOfCompany, fireSiteStaff, formCrew, disbandCrew,
  setSupplier, buySiteGear, repairSiteGear, ensureConstruction, bidTender, rollTenders, hireApplicant,
  coverCompanyShortfall, cutWages, sellAllGear, sellGearLot, loanCoverShortfall, closeCompany,
  listCompanyForSale, sellCompany, takeLastResortLoan, setStaffingBrief, SITE_ROLES, isConstructionCompany
} from './systems/companyConstruction.js';
import { devQuoteText, districtFactsHtml, devDerivationHtml } from './ui/propertyDevView.js';
import { developDistrictQuote, resumeSuspendedBuilds } from './systems/propertyDev.js';
import { devClosedBuilderAction, DEV_CLOSED_ACTIONS } from './ui/propertyDevView.js';
import { getMarket } from './data/propertyMarket.js';
import { repairShopItem, sellShopItemForParts, replaceShopItem } from './systems/shopWearOut.js'
import { buyUsedCar } from './systems/usedCars.js';;
/* v2.15 W2 — career market: headhunter offers, pension opt-out/in,
   mentor advice/introductions, rival moves, and the pension pot payout
   at retirement. The dispatch below wires the cm-* data-actions from
   the Career tab's career-market sections. */
import {
  acceptHeadhunterOffer,
  declineHeadhunterOffer,
  negotiateWithOffer,
  optOutPension,
  optInPension,
  askMentor,
  askMentorAdvice,
  askMentorIntroduction,
  rivalAction,
  payOutPensionPot
} from './systems/careerMarket.js';
import { choosePotPayout, takeEquityRelease } from './systems/retirementMoney.js';
import {
  mountAllLive3DCanvases
} from './ui/liveCanvas3d.js';
import {
  renderHudHtml,
  renderNavTabsHtml,
  renderStorybookHeroHtml,
  chapterAccentCssVar,
  renderLifeTabHtml,
  renderEducationTabHtml,
  renderPeopleTabHtml,
  renderWorkTabHtml,
  renderRealEstateTabHtml,
  renderFinanceTabHtml,
  renderLifestyleTabHtml,
  renderMedicalTabHtml,
  renderWorldTabHtml,
  renderBottomDockHtml,
  renderNewLifeModalHtml, renderNewLifePreviewInnerHtml, renderChapterOneHtml, renderYearReviewHtml, tabVisibleForAge,
  eraClassForYear,
  recordFinanceHistorySnapshot,
  /* v2.16 W1 — light/dark theme: the saved theme is the source of truth. */
  getSavedTheme,
  saveTheme,
  setPersonSpendPending, getPersonSpendPending
} from './ui/views.js';
/* Turn result card: after every advance / decision, say what changed. */
import { resetLifeScopedUi } from './ui/lifeScopedUi.js';
import { chapterCardLifeId, shouldShowChapterCard } from './ui/chapterCard.js';
import { escapeActionFor } from './ui/keyboard.js';
import { snapshotTurn, buildTurnResult, renderTurnResultCardHtml, renderTurnResultStripHtml } from './ui/turnResult.js';
import {
  resolveFurnishTarget,
  migrateFurnishedRoomsToNumbers
} from './ui/planRoomLookup.js';

// Supplied source may not include the optional art pack. Hide failed art
// instead of exposing broken icons or repeating the caption as alt text.
if (typeof document !== 'undefined') document.addEventListener('error', event => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) && !(img instanceof SVGImageElement)) return;
  img.hidden = true;
  img.style.display = 'none';
  const banner = img.closest('.editorial-banner');
  if (banner) banner.classList.add('art-unavailable');
}, true);

/* Slice E global error handler: a throw anywhere shows a plain recovery
   screen instead of a blank or frozen page. The saved life is not touched;
   reloading re-reads it. The error is logged for diagnosis. */
let _recoveryShown = false;
export function showRecoveryScreen(err) {
  if (typeof document === 'undefined' || _recoveryShown) return;
  _recoveryShown = true;
  try { console.error('[world-life] unhandled error', err); } catch (_) {}
  const root = document.getElementById('app') || document.body;
  if (!root) return;
  const div = document.createElement('div');
  div.setAttribute('role', 'alert');
  div.style.cssText = 'max-width:560px;margin:40px auto;padding:24px;font-family:system-ui,sans-serif;line-height:1.5';
  div.innerHTML = '<h1>Something went wrong</h1><p>World Life hit a problem and stopped rather than guess. Your saved life is kept as it was; nothing was deleted.</p><p>Reload the page to carry on from your save. If it happens again, export your save from the save menu after reloading and keep that file safe.</p>';
  const btn = document.createElement('button');
  btn.textContent = 'Reload World Life';
  btn.style.cssText = 'padding:12px 20px;font-size:1rem;cursor:pointer';
  btn.addEventListener('click', () => window.location.reload());
  div.appendChild(btn);
  root.replaceChildren(div);
}
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => { if (e && e.error) showRecoveryScreen(e.error); });
  window.addEventListener('unhandledrejection', (e) => showRecoveryScreen(e && e.reason));
}

import { normaliseSpec, defaultSpec, SPEC_TYPE_DEFAULTS } from './systems/landSpec.js';
import { backupCurrent, getSaveStatus } from './core/saveSafety.js';
import { initSaveUi, renderSaveNotice } from './ui/saveUi.js';
let S = loadGameFromStorage();

let _initSaveUiDone = false;
/* Recovery: the old build saved a placeholder life (fixed seed 20261118, never advanced) on first visit. Real lives use a random seed, so that exact seed at age 0 is only ever the placeholder: show the setup screen again instead of treating it as the player's life. */
const PLACEHOLDER_SEED = 20261118;
const firstSession = !S || (S.seed === PLACEHOLDER_SEED && (S.player?.age ?? 0) === 0);
if (!S) {
  S = createNewLifeState({
    seed: PLACEHOLDER_SEED,
    country: 'egy',
    birthYear: 1998,
    familyTier: 'middle',
    gender: 'm',
    ambition: 'global_passport'
  });
  /* The placeholder life is NOT saved: saving it made a refresh load it as
     "your life" (default name, ignored choices) and hide the setup screen.
     Until the player starts a life, a reload shows the setup screen again. */
}
ensureExtendedState(S); migrateBuildingUnits(S); /* an old save's building becomes its flats on load */

/* New-life form draft: what the player has picked so far survives any
   re-render (theme toggle, toast) and a page reload, until a life starts. */
const NL_DRAFT_KEY = 'world_life_newlife_draft_v1';
const NL_DRAFT_FIELDS = ['country', 'birthYear', 'gender', 'familyTier', 'firstName', 'familyName', 'ambition', 'city', 'familyStructure', 'siblingCount', 'randomizeAll'];
function loadNewLifeDraft() {
  try { const d = JSON.parse(localStorage.getItem(NL_DRAFT_KEY) || '{}'); return d && typeof d === 'object' ? d : {}; } catch (_) { return {}; }
}
function saveNewLifeDraft(d) { try { localStorage.setItem(NL_DRAFT_KEY, JSON.stringify(d)); } catch (_) {} }
function clearNewLifeDraft() { try { localStorage.removeItem(NL_DRAFT_KEY); } catch (_) {} }

const uiState = {
  newLifeDraft: loadNewLifeDraft(),
  activeTab: 'life',
  peopleSub: 'circle',
  /* v370 — left open on purpose: views.js picks the section from the age
     (a minor lands on Part-Time & Cash Gigs, an adult on the Job Market), and
     a tap on a sub-tab sets this for good. */
  workSub: null,
  reSub: 'myhome',
  finSub: 'cashflow',
  lifeSub: 'cars',
  worldSub: 'passports',
  showNewLifeModal: firstSession,
  nlStep: 1,        /* v2.49 W116 — current step of the 3-step opening (1 story / 2 family / 3 name) */
  chapterOne: false,
  chapterOneLife: null, /* which life the Chapter One card was opened for (see ui/chapterCard.js) */ /* v2.49 W116 — show the Chapter One birth card after a life starts */
  yearReview: [],  /* v2.49 W118 — ended years awaiting review, oldest first (queue) */
  yearReviewSeen: 0,  /* how many of the current run of reviews have been closed */
  skipReceipt: null, /* v364: what the last Skip ahead did (span, stop reason, pacing change); ephemeral, never saved */
  propMarket: 'local',
  gulfTarget: 'uae',
  vis3dTilt: 0,
  vis3dNight: false,
  vis3dCutaway: false,
  archViewMode: 'elevation',
  solarTime: 'noon',
  cadCyanotype: false,
  cadShowMep: false,
  cadFloor: -1,
  previewShape: null,
  reUnitId: '', /* empty: the market shows its own default unit; the buy button carries the shown unit's id */
  reFinishId: 'standard',
  rePlanId: 'cash',
  reQuery: '',
  reCompare: [],
  reAffordableOnly: false,
  roomDetail: null,
  jobQuery: '',
  jobShowAll: false,
  gigQuery: '',
  landQuery: '',
  ledgerFilter: 'all',
  journalType: 'all',
  journalQuery: '',
  journalYear: 'all',
  bizQuery: '',
  carQuery: '',
  carClass: 'all',
  carColorIdx: 0,
  carTrimId: 'base',
  shopQuery: '',
  furnishQuery: '',
  furnishShow: 'all',
  shopCat: 'all',
  shopPage: 0,
  carPage: 0,
  vacQuery: '',
  vacRegion: 'all',
  vacPage: 0,
  toastMsg: '',
  toastTimer: null
};

function clearToast() {
  uiState.toastMsg = '';
  clearTimeout(uiState.toastTimer);
  const el = typeof document !== 'undefined' ? document.getElementById('toast-mount') : null;
  if (el) el.innerHTML = '';
}
function showToast(msg) {
  if (!msg) return;
  uiState.toastMsg = msg;
  const el = document.getElementById('toast-mount');
  if (el) {
    /* The toast carries its own close button and sits above the dock, never
       over the decision card at the top of the page. The words are text,
       not markup. */
    el.innerHTML = '<div class="toast-banner" role="status"><span class="toast-text"></span><button type="button" class="toast-close" data-action="dismiss-toast" aria-label="Dismiss">×</button></div>';
    el.querySelector('.toast-text').textContent = msg;
    clearTimeout(uiState.toastTimer);
    uiState.toastTimer = setTimeout(clearToast, 4000);
  }
}

export /* v364 — the skip-ahead scroll. Kept as a small named helper so the one
   caller (a Skip ahead) is obvious and a normal advance can never drift the
   page. Design call (mine, unsourced): the jump is instant, not smooth.
   A smooth scroll animates over several hundred ms on a page this tall, and
   on iOS Safari a long smooth scroll while the fixed dock repaints is the
   kind of thing that stutters on older phones. An instant jump also lands
   exactly on the card, which is what makes the shot verifiable. */
function scrollTurnResultIntoView() {
  requestAnimationFrame(() => {
    const card = document.querySelector('.turn-result-card');
    if (!card) return;
    const top = Math.max(0, card.getBoundingClientRect().top + window.scrollY - 12);
    window.scrollTo({ top });
  });
}

/* v442: the Timeline cast row gets its right-edge fade and padding only when its
   chips really overflow. Measured with the class off, so the padding cannot make a
   row that fits look scrollable. Re-run after layout and on resize or rotation. */
function markScrollableRows() {
  for (const row of document.querySelectorAll('.world-cast .cast-row')) {
    row.classList.remove('is-scrollable');
    if (row.clientWidth && row.scrollWidth > row.clientWidth + 1) row.classList.add('is-scrollable');
  }
}
let scrollRowsTimer = null;
const rescanScrollRows = () => { clearTimeout(scrollRowsTimer); scrollRowsTimer = setTimeout(markScrollableRows, 150); };
window.addEventListener('resize', rescanScrollRows);
window.addEventListener('orientationchange', rescanScrollRows);

function renderApp(preserveFilterKey = null, caretPos = null) {
  if (typeof document === 'undefined') return;
  const root = document.getElementById('app');
  if (!root || !S) return;
  const openPanels=[...root.querySelectorAll('details[data-panel][open]')].map(e=>e.dataset.panel);
  ensureExtendedState(S);
  setMoneyYear(S.year);
  // v2.16 W1 — light/dark theme: apply the saved theme (light by default)
  // to #app AND to <html> (so the page background follows) before the
  // first render. The era class composes with it, it does not replace it.
  const theme = getSavedTheme();
  root.dataset.theme = theme;
  if (typeof document !== 'undefined' && document.documentElement) document.documentElement.dataset.theme = theme;
  // v2.13 W4 — era skin: one class on the app root, driven by S.year only.
  for (const c of ['era-1960s', 'era-1970s', 'era-1980s', 'era-1990s', 'era-2000s', 'era-2010s', 'era-2020s']) root.classList.remove(c);
  root.classList.add(eraClassForYear(S.year));
  /* v495: the scroll lock belongs to the overlays that really cover the page, not to a queued year review.
     The year-review card is only drawn when no decision is open (see the render below), so locking on
     `yearReview.length` alone left the page frozen behind an open decision card: the choices below the fold
     could not be reached and the dock button stayed disabled. A decision card scrolls in the page itself, so
     the lock is off whenever a scene is open. */
  /* One overlay at a time, in the order the player must answer them: the
     new-life wizard, then the Chapter One greeting, then a year review.
     Rendering every queued overlay at once stacked them by DOM order, so a
     year review could cover the wizard and take its taps. A review also
     never covers a decision card or the legacy screen. */
  const chapterOverlay = !uiState.showNewLifeModal && !S.activeScene && !S.gameOver && shouldShowChapterCard(uiState, S); /* a greeting never covers a decision */
  const reviewOverlay = !uiState.showNewLifeModal && !chapterOverlay && uiState.yearReview.length > 0 && !S.activeScene && !S.gameOver;
  document.documentElement.classList.toggle('nl-open', !!uiState.showNewLifeModal || chapterOverlay || reviewOverlay);
  recordFinanceHistorySnapshot(S); // v2.13 W4: one net-worth snapshot per year

  if (!tabVisibleForAge(uiState.activeTab, S.player?.age)) uiState.activeTab = 'life';
  /* v2.46 W119: the hero's entrance motion plays only when the player really
     arrives on a tab — renderApp rebuilds the DOM on every action, so an
     unscoped CSS animation would replay on every keystroke and advance
     (played QA lesson). */
  const tabJustEntered = uiState._lastRenderedTab !== uiState.activeTab;
  uiState._lastRenderedTab = uiState.activeTab;
  /* Same rule for a decision scene: its rise plays when the scene appears,
     not on every re-render while it waits. */
  const sceneKey = S.activeScene ? (S.activeScene.id || S.activeScene.title || 'scene') : null;
  const sceneJustOpened = sceneKey != null && uiState._lastSceneKey !== sceneKey;
  uiState._lastSceneKey = sceneKey;
  let tabContent = '';
  if (uiState.activeTab === 'life') tabContent = renderLifeTabHtml(S, uiState);
  else if (uiState.activeTab === 'education') tabContent = renderEducationTabHtml(S, uiState);
  else if (uiState.activeTab === 'people') tabContent = renderPeopleTabHtml(S, uiState);
  else if (uiState.activeTab === 'work') tabContent = renderWorkTabHtml(S, uiState);
  else if (uiState.activeTab === 'realestate') tabContent = renderRealEstateTabHtml(S, uiState);
  else if (uiState.activeTab === 'finance') tabContent = renderFinanceTabHtml(S, uiState);
  else if (uiState.activeTab === 'medical') tabContent = renderMedicalTabHtml(S);
  else if (uiState.activeTab === 'lifestyle') tabContent = renderLifestyleTabHtml(S, uiState);
  else if (uiState.activeTab === 'world') tabContent = renderWorldTabHtml(S, uiState);
  else tabContent = renderLifeTabHtml(S, uiState);

  /* A DECISION BLOCKS THE MONTH AND THE GAZETTE DOES NOT, so on the timeline the
     card the player has to answer comes first and the newspaper follows it. The
     pinned advance button says "Answer Open Decision Above First"; with the
     Gazette on top that sentence pointed at nothing above it. Only the timeline
     reorders: on another tab the Gazette keeps its place at the top. */
  /* While a decision waits, its choices come first: the result card follows
     the scene on the Timeline and does not follow the player onto other
     tabs, where it sat above the page saying a decision was at the top. */
  const turnCardHtml = (S.activeScene && uiState.activeTab !== 'life') ? ''
    : uiState.activeTab === 'life' ? renderTurnResultCardHtml(S, uiState)
    : renderTurnResultStripHtml(S, uiState);
  const sceneOpenOnTimeline = !!S.activeScene && uiState.activeTab === 'life';

  root.innerHTML = `
    <div class="app-shell${tabJustEntered ? ' sb-enter' : ''}${sceneJustOpened ? ' sb-scene-enter' : ''}" style="--chapter-accent:${chapterAccentCssVar(S)}">
      ${/* v2.46 W119: the storybook chapter-title hero opens the Timeline tab (never the legacy screen). */ ''}
      ${uiState.activeTab === 'life' && !S.gameOver ? renderStorybookHeroHtml(S) : ''}
      ${renderHudHtml(S, uiState.statFlash)}
      ${renderNavTabsHtml(S, uiState.activeTab)}
      <main id="main-content">${sceneOpenOnTimeline ? tabContent + turnCardHtml : turnCardHtml + tabContent}</main>
    </div>
    ${renderBottomDockHtml(S, uiState.activeTab, uiState)}
    ${uiState.showNewLifeModal ? renderNewLifeModalHtml({ country: S.homeCountry, birthYear: 1998, gender: S.player.gender, ...uiState.newLifeDraft, step: uiState.nlStep }) : ''}
    ${chapterOverlay ? renderChapterOneHtml(S) : ''}
    ${reviewOverlay ? renderYearReviewHtml(S, uiState.yearReview[0], uiState.yearReviewSeen + 1, uiState.yearReviewSeen + uiState.yearReview.length) : ''}
  `;

  for(const panel of root.querySelectorAll('details[data-panel]'))if(openPanels.includes(panel.dataset.panel))panel.open=true;
  if (uiState.pendingPanel) {
    const target = root.querySelector(`details[data-panel="${uiState.pendingPanel}"]`);
    uiState.pendingPanel = null;
    if (target) { target.open = true; requestAnimationFrame(() => target.scrollIntoView({ block: 'start' })); }
  }
  markScrollableRows();
  setTimeout(markScrollableRows, 120);
  /* v366: the sub-tab row scrolls sideways in one row, and the tab you are on
     can sit off the right edge (Lifestyle's sixth tab did). Nudge the strip so
     the active tab is in view; only when it is actually out of view, so it
     never fights the player's own scroll. */
  const nudgeSubtabs = () => {
    for (const bar of root.querySelectorAll('.subtab-bar')) {
      const act = bar.querySelector('.subtab-pill.active');
      if (!act || !bar.clientWidth) continue; /* not laid out yet: the timeout below retries */
      const l = act.offsetLeft, r = l + act.offsetWidth;
      if (l < bar.scrollLeft || r > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = l;
    }
  };
  requestAnimationFrame(nudgeSubtabs);
  setTimeout(nudgeSubtabs, 90); /* after fonts settle: the first pass can run before layout */

  if (preserveFilterKey) {
    const inp = root.querySelector(`[data-filter="${preserveFilterKey}"]`);
    if (inp && inp.tagName === 'INPUT') {
      inp.focus();
      try {
        const pos = caretPos != null ? caretPos : inp.value.length;
        inp.setSelectionRange(pos, pos);
      } catch (_) {}
    }
  }

  if (!preserveFilterKey && uiState.activeTab === 'life' && S.activeScene) {
    requestAnimationFrame(() => {
      const scene = root.querySelector('.decision-focus .scene-card');
      if (scene) {
        scene.scrollIntoView({ block: 'start', behavior: 'auto' });
        scene.focus({ preventScroll: true });
      }
    });
  }
  mountAllLive3DCanvases();
}

function handleActionResult(res) {
  /* v2.20 I1 — a launch that left a job behind says so in the toast:
     the consequence travels on the result (res.leftJob, the employer
     name), never silently. No launch path sets it today — a
     full-time self-run launch while employed is refused instead —
     but any path that ever does must carry it here. */
  if (res && res.msg) showToast(res.leftJob ? `${res.msg} You left your job at ${res.leftJob} to run it.` : res.msg);
  /* A decision that has just opened belongs on screen. Pressing a crime on the Courts screen opened the charge card on
     the Timeline and left the player looking at the courts with a toast, a disabled month and no card: the card looked
     like it never mounted. Any action, on any tab, now lands on the card it opened. (Play-test, deploy 17.) */
  focusOpenedScene(uiState, S);
  try { evaluateProgress(S); } catch (e) { console.warn('[world-life] progress evaluation failed', e); }
  saveGameToStorage(S);
  renderApp();
}

if (typeof document !== 'undefined' && !_initSaveUiDone) { _initSaveUiDone = true; initSaveUi(() => S); }
if (typeof document !== 'undefined') {
  /* New-life form: typing only updates the in-memory draft and a debounced save (so each keystroke does no storage write and no image rebuild);
     the preview is rebuilt only when country / birth year / family tier really changed. A change event, a hidden page or a refresh flushes the save at once. Mitigation, not a diagnosed fix. */
  let nlSaveTimer = null;
  const flushNewLifeDraft = () => { if (nlSaveTimer) { clearTimeout(nlSaveTimer); nlSaveTimer = null; } if (uiState.newLifeDraft && Object.keys(uiState.newLifeDraft).length) saveNewLifeDraft(uiState.newLifeDraft); };
  const syncNewLifeDraft = (el, immediate) => {
    const form = el && el.closest ? el.closest('#new-life-form') : null;
    if (!form) return false;
    const fd = new FormData(form);
    const d = {};
    for (const k of NL_DRAFT_FIELDS) if (fd.has(k)) d[k] = String(fd.get(k));
    uiState.newLifeDraft = d;
    /* The quick-year chips follow the typed year: typing 2000 must not leave
       "Born 1998" lit as if it were still the choice. */
    form.querySelectorAll('.nl-year-chip').forEach(c => c.classList.toggle('on', Number(c.dataset.year) === Number(d.birthYear)));
    if (immediate) flushNewLifeDraft(); else { if (nlSaveTimer) clearTimeout(nlSaveTimer); nlSaveTimer = setTimeout(flushNewLifeDraft, 400); }
    const key = [d.country, d.birthYear, d.familyTier].join('|');
    const pv = document.getElementById('nl-preview'); if (pv && pv.dataset.k !== key) { pv.dataset.k = key; pv.innerHTML = renderNewLifePreviewInnerHtml(d); }
    return true;
  };
  window.addEventListener('pagehide', flushNewLifeDraft);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNewLifeDraft(); });
  const applyUnitFilter = (buildingId) => {
    const q = (document.querySelector(`[data-unit-search="${buildingId}"]`)?.value || '').toLowerCase();
    const f = document.querySelector(`[data-unit-filter="${buildingId}"]`)?.value || 'all';
    document.querySelectorAll(`[data-unit-row="${buildingId}"]`).forEach(row => {
      const okQ = !q || (row.dataset.search || '').includes(q);
      const okF = f === 'all' || row.dataset.status === f || row.dataset.kind === f;
      row.style.display = okQ && okF ? '' : 'none';
      /* Floor groups start closed (compact menu); a search or filter
         opens the floors holding a match, so results are never hidden. */
      if (okQ && okF && (q || f !== 'all')) { const g = row.closest('.unit-floor-group'); if (g) g.open = true; }
    });
  };
  const applyOwnedFilter = () => {
    const q = (document.querySelector('[data-owned-search]')?.value || '').toLowerCase();
    const f = document.querySelector('[data-owned-filter]')?.value || 'all';
    document.querySelectorAll('[data-owned-row]').forEach(row => {
      const okQ = !q || (row.dataset.search || '').includes(q);
      const okF = f === 'all' || row.dataset.status === f || row.dataset.kind === f;
      row.style.display = okQ && okF ? '' : 'none';
    });
  };
  document.addEventListener('change', (e) => { if (e.target?.dataset?.unitFilter) applyUnitFilter(e.target.dataset.unitFilter); if (e.target?.dataset && 'ownedFilter' in e.target.dataset) applyOwnedFilter(); });
  document.addEventListener('input', (e) => {
    if (e.target?.id==='remit-amount'||e.target?.id==='remit-recipient') {
      const amt=Number(document.getElementById('remit-amount')?.value);
      const recipientId=document.getElementById('remit-recipient')?.value||null;
      document.querySelectorAll('[data-remit-send]').forEach(btn=>{
        const q=remittanceQuote(S,btn.dataset.ch,amt,recipientId);
        btn.disabled=!q.ok; btn.dataset.amt=String(amt);
        const quote=document.querySelector(`[data-remit-quote="${btn.dataset.ch}"]`);
        if(quote)quote.textContent=q.ok?`${q.recipientName} receives ${formatMoney(q.received,q.recipientCountry)} for ${formatMoney(amt,S.country)} sent at this amount.`:'Enter a positive whole amount you hold in cash to see what arrives.';
        const lock=document.querySelector(`[data-remit-lock="${btn.dataset.ch}"]`);
        if(lock)lock.textContent=q.ok?'':(q.msg||'Enter a positive amount you hold in cash.');
      });
      return;
    }
    if (e.target?.dataset?.unitSearch) { applyUnitFilter(e.target.dataset.unitSearch); return; }
    if (e.target?.dataset && 'ownedSearch' in e.target.dataset) { applyOwnedFilter(); return; }
    if (syncNewLifeDraft(e.target)) return;
    const el = e.target;
    /* the plot form: keep what was typed on the save and re-quote the price for it, without a re-render that would
       take the caret out of the field the player is typing in */
    if (el && (el.id === 'dev-size' || el.id === 'dev-floors' || el.id === 'dev-district')) {
      const pd = ensurePropertyDev(S);
      const size = Number(document.getElementById('dev-size')?.value) || 0;
      const floors = Number(document.getElementById('dev-floors')?.value) || 0;
      const district = document.getElementById('dev-district')?.value || null;
      pd.form = { ...(pd.form || {}), size, floors, district };
      const q = document.getElementById('dev-quote');
      if (q) q.textContent = devQuoteText(S, getMarket(S.country, S.year, S.city), size, floors, district);
      const df = document.getElementById('dev-district-facts');
      { const dvq = district ? developDistrictQuote(S, district, size, floors) : null;
        const dd = document.getElementById('dev-derivation'); if (dd) dd.innerHTML = devDerivationHtml(S, district, size, floors);
        if (df && district) df.innerHTML = (dvq && dvq.blocker) ? '' : districtFactsHtml(S, district, size, 'land', null, 'Supermarket floor in ' + district); }
      const bb = document.getElementById('dev-buy-btn');
      if (bb && district) { const dqq = developDistrictQuote(S, district, size, floors); bb.disabled = !!(dqq && dqq.blocker); const bl = document.getElementById('dev-build-line'); if (bl) bl.style.display = (dqq && dqq.blocker) ? 'none' : ''; const bk = document.getElementById('dev-blocker'); if (bk) { bk.style.display = (dqq && dqq.blocker) ? '' : 'none'; bk.textContent = 'You cannot build flats in ' + district + ' at this size. Pick another district, or change the floors.'; } }
      return;
    }
    if(el?.dataset?.resource){const panel=el.closest('.custom-cloud'),values=['cpu','storage','bandwidth'].map(key=>panel.querySelector('[data-resource='+key+']').value),q=customCloudQuote(Number(panel.dataset.base),...values);panel.querySelector('[data-cloud-quote]').textContent=q?formatMoney(q.monthly,panel.dataset.currency):'Enter valid whole units';return;}
    if (!el || !el.dataset || !el.dataset.filter) return;
    if (el.tagName !== 'INPUT') return;
    const key = el.dataset.filter;
    uiState[key] = el.value;
    if (key === 'shopQuery' || key === 'shopCat' || key === 'shopEra') uiState.shopPage = 0;
    if (key === 'carQuery' || key === 'carClass') uiState.carPage = 0;
    if (key === 'vacQuery') uiState.vacPage = 0;
    renderApp(key, el.selectionStart);
  });

  document.addEventListener('change', (e) => {
    if (syncNewLifeDraft(e.target, true)) {
      /* v365: the country cards are radios, so the chosen card is marked here
         rather than by a re-render (a re-render would drop the sheet's scroll
         position and the field the player is typing in). */
      const t = e.target;
      if (t && t.name === 'country') {
        const grid = t.closest('.nl-country-grid');
        if (grid) grid.querySelectorAll('.nl-country-card').forEach(card => {
          const r = card.querySelector('input[type="radio"]');
          card.classList.toggle('selected', !!(r && r.checked));
        });
        /* The city list belongs to the country: rebuild it from the new
           country's cities so the choice sent is always a city in it. */
        const form = t.closest('#new-life-form');
        const citySel = form && form.querySelector('#nl-city');
        if (citySel) {
          const cities = getCountry(t.value).cities || [];
          citySel.innerHTML = cities.map(c => `<option value="${c}">${c}</option>`).join('');
          citySel.value = cities[0] || '';
          uiState.newLifeDraft = { ...uiState.newLifeDraft, country: t.value, city: citySel.value };
          flushNewLifeDraft();
        }
      }
      if (t && t.type === 'radio' && t.closest('.nl-tier-card')) {
        const grid = t.closest('.nl-tier-grid');
        if (grid) grid.querySelectorAll('.nl-tier-card').forEach(card => {
          const r = card.querySelector('input[type="radio"]');
          card.classList.toggle('selected', !!(r && r.checked));
        });
      }
      return;
    }
    const el = e.target;
    /* v764 - THE PLACE IT BUTTON IS DEAD UNTIL A STREET IS CHOSEN. Pressing it with the placeholder showing answered "Choose
       a district first" in a toast and left the card exactly as it was, which read as a control wired to nothing (play test
       on the pin). The button is drawn disabled and this turns it on the moment the list carries a choice. */
    if (el && el.dataset && el.dataset.district) {
      const picker = el.closest('.bd-picker') || el.parentElement;
      const place = picker && picker.querySelector('[data-action="biz-set-district"]');
      /* v764 - and it stays dead while the list still names the street the shop stands on: pressing it there was a move in
         the engine (a month's rent as a fit-out and a month without trade) for a card that would not change. */
      if (place) place.disabled = !el.value || el.value === String(el.dataset.stored || '');
      return;
    }
    if (el && (el.id === 'dev-contractor' || el.id === 'cc-contractor')) {
      const pd = ensurePropertyDev(S);
      pd.form = { ...(pd.form || {}), contractor: el.value };
      renderApp();
      return;
    }
    if (!el || !el.dataset || !el.dataset.filter) return;
    if (el.tagName !== 'SELECT') return;
    const key = el.dataset.filter;
    uiState[key] = el.value;
    renderApp();
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (deadLifeBlocks(S, action)) { showToast(DEAD_LIFE_MESSAGE); return; }

    if(action==='zoom-floorplan'){
      const svg=btn.closest('.readable-floor')?.querySelector('svg.architectural-plan');
      if(!svg)return;
      const dialog=document.createElement('dialog');dialog.style.cssText='width:96vw;max-width:1100px;padding:12px;background:#faf8f0;border-radius:12px';
      const close=document.createElement('button');close.textContent='Close plan';close.className='btn';close.onclick=()=>dialog.close();dialog.append(close);
      const panel=document.createElement('div');panel.style.cssText='overflow:auto;max-height:80vh';const copy=svg.cloneNode(true);copy.style.width='950px';copy.style.maxWidth='none';panel.append(copy);dialog.append(panel);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();return;
    }
    /* ---- NAVIGATION & SUB-TABS ---- */
    if (action === 'dismiss-toast') { clearToast(); return; }
    if (action === 'switch-tab') {
      clearToast(); /* a toast belongs to the screen that raised it, not the next tab */
      uiState.activeTab = btn.dataset.tab || 'life';
      /* Deep links land on the subtab that owns the action, not the tab's
         default screen (courts under Passport, bank loans under Finance). */
      if (btn.dataset.sub) {
        const subKey = { people: 'peopleSub', work: 'workSub', realestate: 'reSub', finance: 'finSub', lifestyle: 'lifeSub', world: 'worldSub' }[uiState.activeTab];
        if (subKey) uiState[subKey] = btn.dataset.sub;
        if (uiState.activeTab === 'people') uiState.peopleSubChosen = true;
      }
      /* A deep link may name the fold that owns the action (the rental
         leases that satisfy the wedding home rule), so the button lands
         on the thing itself, open, not on the tab's front door. */
      if (btn.dataset.panel) uiState.pendingPanel = btn.dataset.panel;
      renderApp();
      if (btn.dataset.jump) window.scrollTo(0, 0);
      return;
    }

    /* ---- v2.16 W1 — LIGHT/DARK THEME TOGGLE ---- */
    if (action === 'toggle-theme') {
      // Each toggle button names its theme (data-theme="light"|"dark");
      // with no name given, flip from the saved theme.
      const next = btn.dataset.theme === 'light' || btn.dataset.theme === 'dark'
        ? btn.dataset.theme
        : (getSavedTheme() === 'dark' ? 'light' : 'dark');
      saveTheme(next);
      renderApp();
      return;
    }

    if (action === 'open-study-abroad') {
      uiState.activeTab = 'world';
      uiState.worldSub = 'global';
      renderApp();
      return;
    }

    if (action === 'switch-subtab') {
      clearToast();
      const tab = btn.dataset.tab;
      const sub = btn.dataset.sub;
      if (tab === 'people') { uiState.peopleSub = sub; uiState.peopleSubChosen = true; }
      else if (tab === 'work') uiState.workSub = sub;
      else if (tab === 'realestate') uiState.reSub = sub;
      else if (tab === 'finance') uiState.finSub = sub;
      else if (tab === 'lifestyle') uiState.lifeSub = sub;
      else if (tab === 'world') uiState.worldSub = sub;
      renderApp();
      return;
    }

    if (action === 'set-ledger-filter') {
      uiState.ledgerFilter = btn.dataset.filter || 'all';
      renderApp();
      return;
    }

    /* ---- v2.12 JOURNAL CONTROLS ---- */
    if (action === 'journal-show-all') {
      uiState.journalShowAll = true;
      renderApp();
      return;
    }
    if (action === 'set-journal-filter') {
      uiState.journalType = btn.dataset.filter || 'all';
      renderApp();
      return;
    }

    /* W134 — diary year tabs drive the same uiState.journalYear the old
       year <select> used. */
    if (action === 'set-journal-year') {
      uiState.journalYear = btn.dataset.year || 'all';
      renderApp();
      return;
    }

    /* W134 — "Clear filters" now actually clears all three journal filters
       (the old button reset only the type, leaving search/year active). */
    if (action === 'clear-journal-filters') {
      uiState.journalType = 'all';
      uiState.journalQuery = '';
      uiState.journalYear = 'all';
      renderApp();
      return;
    }

    if (action === 'journal-react') {
      handleActionResult(setJournalReaction(S, btn.dataset.id, btn.dataset.reaction));
      return;
    }

    if (action === 'open-new-life') {
      uiState.showNewLifeModal = true;
      uiState.nlStep = 1;
      renderApp();
      return;
    }

    /* v2.49 W116 — opening-experience step navigation. Steps only change
       which panel of the single form is visible; no state is written until
       the final submit. */
    /* v365: the birth-year steppers. They move the SAME number input the form
       has always submitted (clamped to its own min/max, read from the element
       so the range lives in one place), then fire a real input event so the
       draft sync and the live preview run exactly as they do for typing. */
    if (action === 'nl-year-step') {
      const row = btn.closest('.nl-year-row');
      const inp = row && row.querySelector('input[name="birthYear"]');
      if (!inp) return;
      const min = Number(inp.min) || 1965;
      const max = Number(inp.max) || 2008;
      const cur = Number(inp.value) || min;
      const next = Math.min(max, Math.max(min, cur + Number(btn.dataset.delta || 0)));
      if (next === cur) return;
      inp.value = String(next);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    /* opening pass: the quick birth-year chips set the same number input the steppers move. */
    if (action === 'nl-year-set') {
      const form = btn.closest('#new-life-form');
      const inp = form && form.querySelector('input[name="birthYear"]');
      if (!inp) return;
      inp.value = String(Number(btn.dataset.year) || inp.value);
      form.querySelectorAll('.nl-year-chip').forEach(c => c.classList.toggle('on', c === btn));
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    if (action === 'nl-step-next') {
      uiState.nlStep = Math.min(3, (uiState.nlStep || 1) + 1);
      renderApp();
      return;
    }

    if (action === 'nl-step-back') {
      uiState.nlStep = Math.max(1, (uiState.nlStep || 1) - 1);
      renderApp();
      return;
    }

    if (action === 'close-chapter-one') {
      uiState.chapterOne = false;
      uiState.chapterOneLife = null;
      renderApp();
      return;
    }

    if (action === 'close-year-review') {
      uiState.yearReview.shift();
      uiState.yearReviewSeen += 1;
      renderApp();
      return;
    }

    /* v357 reviewer fix: clear the whole queue of ended-year reviews at once. */
    if (action === 'skip-all-year-reviews') {
      uiState.yearReview = [];
      uiState.yearReviewSeen = 0;
      renderApp();
      return;
    }

    if (action === 'close-new-life') {
      uiState.showNewLifeModal = false;
      saveGameToStorage(S); /* closing keeps the placeholder life the player is now playing */
      renderApp();
      return;
    }

    /* ---- ARCHITECTURAL WORKSTATION & CAD SHEET A-101 CONTROLS ---- */
    if (action === 'set-arch-view') {
      uiState.archViewMode = btn.dataset.mode || 'elevation';
      renderApp();
      return;
    }

    if (action === 'set-solar-time') {
      uiState.solarTime = btn.dataset.tod || 'noon';
      renderApp();
      return;
    }

    if (action === 'toggle-cad-cyan') {
      uiState.cadCyanotype = !uiState.cadCyanotype;
      renderApp();
      return;
    }

    if (action === 'toggle-cad-mep') {
      uiState.cadShowMep = !uiState.cadShowMep;
      renderApp();
      return;
    }

    if (action === 'set-cad-floor') {
      uiState.cadFloor = Number(btn.dataset.fl ?? -1);
      renderApp();
      return;
    }

    if (action === 'apply-tourist-visa') {
      handleActionResult(applyConsularTouristVisa(S, btn.dataset.id));
      return;
    }

    if (action === 'edit-appearance') {
      handleActionResult(customizePlayerAppearance(S, btn.dataset.field, btn.dataset.val));
      return;
    }

    /* v2.12 W6: haircuts & outfits — priced choices with real effects. */
    if (action === 'get-haircut') {
      handleActionResult(getHaircut(S, btn.dataset.id));
      return;
    }

    if (action === 'buy-outfit') {
      handleActionResult(buyOutfit(S, btn.dataset.id));
      return;
    }

    if (action === 'set-facade') {
      handleActionResult(setPropertyFacadePalette(S, btn.dataset.pid, btn.dataset.fid));
      return;
    }

    if (action === 'remodel-room') {
      handleActionResult(remodelPropertyRoomPurpose(S, btn.dataset.pid, btn.dataset.rid));
      return;
    }

    if (action === 'expand-prop') {
      handleActionResult(expandPropertyFootprint(S, btn.dataset.pid));
      return;
    }

    if (action === 'set-time-focus') {
      handleActionResult(setWeeklyTimeFocus(S, btn.dataset.id));
      return;
    }

    /* v2.11 W1: business core handlers */

    if (action === 'launch-business') {
      /* v2.20 I1 — the launch row's run-by choice and picked manager
         travel with the click: runBy 'manager' + the candidate record
         (the engine hires nobody by itself — the record on the button
         is the manager who runs it), and the duplicate confirmation
         for a second business of a type already owned. */
      const runBy = btn.dataset.runby === 'manager' ? 'manager' : 'self';
      const manager = runBy === 'manager' && btn.dataset.mgrName
        ? {
          name: btn.dataset.mgrName,
          skill: Number(btn.dataset.mgrSkill) || 50,
          wage: Number(btn.dataset.mgrWage) || 0,
          loyalty: Number(btn.dataset.mgrLoyalty) || 60,
          personId: btn.dataset.mgrPerson || null
        }
        : null;
      handleActionResult(launchSmallBusiness(S, btn.dataset.type, '', {
        mode: btn.dataset.mode || 'part_time',
        runBy,
        ...(manager ? { manager } : {}),
        ...(btn.dataset.allowDup === '1' ? { allowDuplicate: true } : {}),
        ...(btn.dataset.frontedby ? { frontedBy: btn.dataset.frontedby } : {}),
        ...(btn.dataset.district || btn.dataset.unit ? {
          district: btn.dataset.district || null,
          unitId: btn.dataset.unit || null,
          unitLabel: btn.dataset.unitLabel || '',
          unitRent: Number(btn.dataset.unitRent) || 0,
          rentUpfrontLocal: Number(btn.dataset.unitRent) || 0,
          unitCondition: Number(btn.dataset.unitCond) || 90,
          stockMonthUnits: Number(btn.dataset.stockMonth) || 0
        } : {})
      }));
      return;
    }

    /* v2.47 — a fronted registration moves into the player's name once
       their status is valid again. */
    if (action === 'biz-regularise') {
      handleActionResult(regulariseBusinessOwnership(S, btn.dataset.biz));
      return;
    }

    /* v2.20 I1 — launch-row choices: who runs it, which manager from
       the shortlist, and opening a second business of a type already
       owned. Each only sets uiState and re-renders; the launch button
       is what spends the money. */
    if (action === 'biz-launch-runby') {
      uiState[`bizRunBy_${btn.dataset.type}`] = btn.dataset.runby === 'manager' ? 'manager' : 'self';
      if (btn.dataset.runby !== 'manager') uiState[`bizLaunchMgr_${btn.dataset.type}`] = null;
      renderApp();
      return;
    }

    if (action === 'biz-launch-pick-manager') {
      uiState[`bizLaunchMgr_${btn.dataset.type}`] = {
        name: btn.dataset.name || 'Manager',
        skill: Number(btn.dataset.skill) || 50,
        wage: Number(btn.dataset.wage) || 0,
        loyalty: Number(btn.dataset.loyalty) || 60,
        personId: btn.dataset.person || null
      };
      renderApp();
      return;
    }

    if (action === 'biz-launch-clear-manager') {
      uiState[`bizLaunchMgr_${btn.dataset.type}`] = null;
      renderApp();
      return;
    }

    /* v572 - the district he picks on the launch card. It prices the door on that card, and the shop opens in it. */
    if (action === 'biz-launch-district') {
      uiState[`bizLaunchDistrict_${btn.dataset.type}`] = btn.dataset.district || null;
      /* v888 - A UNIT IS A UNIT ON ONE STREET. The picker lists the units the picked street rents, so a unit picked on one
         street must not survive a change of street: it is not on the new street's list, and launchDistrictQuote would fall
         back to launchUnitFor's choice while the card still marked the old one. Cleared here, the card re-marks the new
         street's own default. */
      uiState[`bizLaunchUnit_${btn.dataset.type}`] = null;
      renderApp();
      return;
    }

    /* v888 - the size he picked on the launch card. It is a unit id on the street already picked, and it prices the card,
       the press and the lease that follows them; launchDistrictQuote resolves it on that street's own list. */
    if (action === 'biz-launch-unit') {
      uiState[`bizLaunchUnit_${btn.dataset.type}`] = btn.dataset.unit || null;
      renderApp();
      return;
    }

    if (action === 'sell-business') {
      handleActionResult(sellSmallBusiness(S, btn.dataset.biz));
      return;
    }

    if (action === 'biz-mode') {
      handleActionResult(setBusinessMode(S, btn.dataset.biz, btn.dataset.mode || 'part_time'));
      return;
    }

    /* v2.11 W2: business staff + loan handlers */
    if (action === 'biz-hire') {
      handleActionResult(hireBusinessEmployee(S, findBusiness(S, btn.dataset.biz), btn.dataset.role,btn.dataset.tier));
      return;
    }

    if (action === 'biz-fire') {
      /* Two taps: the first names the person and the severance, the second (within 10 s) fires. */
      const fireKey = btn.dataset.biz + '|' + btn.dataset.staff;
      const armed = window.__fireArm;
      if (armed && armed.key === fireKey && Date.now() - armed.at < 10000) {
        window.__fireArm = null;
        handleActionResult(fireBusinessEmployee(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff));
      } else {
        const prompt = fireConfirmPrompt(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff);
        if (!prompt) { handleActionResult(fireBusinessEmployee(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff)); return; }
        window.__fireArm = { key: fireKey, at: Date.now() };
        showToast(prompt);
      }
      return;
    }

    /* v2.17 W3 §4: train / promote a staff member (businessRoles.js). */
    if (action === 'biz-train') {
      handleActionResult(trainBusinessEmployee(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff));
      return;
    }

    if (action === 'biz-promote') {
      handleActionResult(promoteBusinessEmployee(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff, btn.dataset.role));
      return;
    }

    if (action === 'biz-loan-take') {
      /* Empty data-biz = a launch loan (no business yet); do not fall back
         to the first existing business. */
      const loanBiz = btn.dataset.biz ? findBusiness(S, btn.dataset.biz) : null;
      handleActionResult(takeBusinessLoan(S, loanBiz, businessLoanChoiceAmount(S, loanBiz, btn.dataset.choice), { typeId: btn.dataset.type || undefined }));
      return;
    }

    if (action === 'biz-loan-extra') {
      const extraBiz = findBusiness(S, btn.dataset.biz);
      handleActionResult(payExtraOnBusinessLoan(S, extraBiz, businessLoanExtraChoiceAmount(S, extraBiz, btn.dataset.choice)));
      return;
    }

    if (action === 'biz-rename') {
      const name = document.getElementById('biz-name-' + btn.dataset.biz)?.value || '';
      handleActionResult(renameBusiness(S, findBusiness(S, btn.dataset.biz), name));
      return;
    }

    /* v2.11 W3: business premises handlers */
    if (action === 'biz-set-district') {
      const sel = document.getElementById('biz-district-' + btn.dataset.biz);
      const dBiz = findBusiness(S, btn.dataset.biz);
      const dRes = setBusinessDistrict(S, dBiz, sel ? sel.value : '');
      if (dRes && dRes.needsMoveConfirm) { S.career._movePreview = { bizId: dBiz.id, kind: 'district', to: sel ? sel.value : '', preview: dRes.preview }; }
      else if (dRes && dRes.ok) { S.career._movePreview = null; }
      handleActionResult(dRes);
      return;
    }
    if (action === 'biz-premises-rent') {
      const mvBiz = findBusiness(S, btn.dataset.biz);
      const mvRes = rentBusinessPremises(S, mvBiz, btn.dataset.unit);
      /* v617 - THE PREVIEW IS SHOWN WHERE IT WAS ASKED FOR. This stored the unit and redrew nothing, so the screen he tapped
         on never changed and the confirm panel never appeared: the tap read as dead. The preview the engine priced travels
         with it and the screen redraws. */
      if (mvRes && mvRes.needsMoveConfirm) { S.career._movePreview = { bizId: mvBiz.id, unitId: btn.dataset.unit, kind: 'unit', preview: mvRes.preview }; }
      else if (mvRes && mvRes.ok) { S.career._movePreview = null; }
      handleActionResult(mvRes);
      if (mvRes && mvRes.needsMoveConfirm) renderApp();
      return;
    }
    /* v572 - the district is picked on the move panel, so the move is one decision: the unit sets the rent, the district
       sets the door, and confirming takes both */
    if (action === 'biz-premises-move-district') {
      S.career._movePreview = { bizId: btn.dataset.biz, unitId: btn.dataset.unit, district: btn.dataset.district || null };
      renderApp();
      return;
    }
    /* v532 — the move is confirmed on the screen that showed its numbers, or backed out here */
    if (action === 'biz-premises-move-confirm') {
      const mvBiz = findBusiness(S, btn.dataset.biz);
      const mvDistrict = S.career._movePreview && S.career._movePreview.district ? S.career._movePreview.district : null;
      /* A move into a city with districts is not confirmed without one: the panel disables the button, and this refuses the same
         way for any other way of reaching the action, so no premises is written with no district. */
      const mvCheck = mvBiz ? businessMovePreview(S, mvBiz, btn.dataset.unit, mvDistrict) : null;
      if (mvCheck && mvCheck.ok && !mvCheck.district && mvCheck.districtRows.length) { showToast('Pick the district first, then move.'); return; }
      S.career._movePreview = null;
      handleActionResult(rentBusinessPremises(S, mvBiz, btn.dataset.unit, { confirmedMove: true, district: mvDistrict }));
      return;
    }
    if (action === 'biz-premises-move-cancel') { S.career._movePreview = null; renderApp(); return; }

    if (action === 'biz-premises-repair') {
      handleActionResult(repairBusinessPremises(S, findBusiness(S, btn.dataset.biz)));
      return;
    }
    /* The lease card's renewal buttons: the landlord proposes the new rent,
       you accept or decline it. These three were drawn with no handler, so
       pressing them did nothing. */
    if (action === 'biz-premises-review') {
      handleActionResult(reviewBusinessRent(S, findBusiness(S, btn.dataset.biz)));
      return;
    }
    if (action === 'biz-premises-review-accept') {
      handleActionResult(acceptBusinessRentReview(S, findBusiness(S, btn.dataset.biz)));
      return;
    }
    if (action === 'biz-premises-review-decline') {
      handleActionResult(declineBusinessRentReview(S, findBusiness(S, btn.dataset.biz)));
      return;
    }




    if (action === 'renovate-prop') {
      handleActionResult(renovateProperty(S, btn.dataset.id));
      return;
    }

    /* v2.15 W1 — landlord actions (named tenants, deposits, damage,
       leases, maintenance). Every one states its cost and effect
       before the player commits — the cost is on the button. */
    if (action === 'landlord-find-tenant') {
      /* v676w - the button asks who is interested; the card then lists them with their pay and the rent as a share of it.
         Weak14-C: a flat inside a building is a unit, not a top-level
         property, so this lookup never found it and the Find/Sign
         buttons on every flat's landlord card answered "Property not
         found". One lookup for homes and units alike. */
      handleActionResult(openTenantSearch(S, findPropertyOrUnit(S, btn.dataset.id)));
      return;
    }

    if (action === 'landlord-sign-tenant') {
      handleActionResult(signTenantCandidate(S, findPropertyOrUnit(S, btn.dataset.id), Number(btn.dataset.index) || 0, { postNow: true }));
      return;
    }

    if (action === 'landlord-close-search') {
      handleActionResult(closeTenantSearch(S, findPropertyOrUnit(S, btn.dataset.id)));
      return;
    }

    if (action === 'landlord-give-time') {
      handleActionResult(giveTenantTime(S, btn.dataset.id));
      return;
    }

    if (action === 'tenant-hire-at-shop') {
      handleActionResult(hireTenantAtShop(S, btn.dataset.id, btn.dataset.biz));
      return;
    }

    if (action === 'tenant-leave-shop') {
      handleActionResult(letTenantGoFromShop(S, btn.dataset.biz, btn.dataset.prop));
      return;
    }

    if (action === 'landlord-evict') {
      handleActionResult(startEviction(S, btn.dataset.id));
      return;
    }

    if (action === 'landlord-renew') {
      handleActionResult(renewLease(S, btn.dataset.id, btn.dataset.mode || 'same', 5));
      return;
    }

    if (action === 'landlord-maintain') {
      handleActionResult(maintainProperty(S, btn.dataset.id));
      return;
    }

    if (action === 'prop-insurance') {
      handleActionResult(setPropertyInsurance(S, btn.dataset.id, btn.dataset.cover || 'none'));
      return;
    }

    if (action === 'landlord-fix-damage') {
      handleActionResult(fixDamage(S, btn.dataset.id, btn.dataset.damage, btn.dataset.mode || 'full'));
      return;
    }

    if (action === 'landlord-deposit') {
      handleActionResult(settleDeposit(S, btn.dataset.id, btn.dataset.choice || 'keep'));
      return;
    }

    if (action === 'landlord-end-tenancy') {
      migrateBuildingUnits(S);
      const prop = (S.housing?.properties || []).flatMap(x => x.units?.length ? x.units : [x]).find(p => p.id === btn.dataset.id);
      handleActionResult(prop ? endTenancy(S, prop, 'you ended the rental contract') : { ok: false, msg: 'Property not found.' });
      return;
    }

    if (action === 'sell-prop') {
      handleActionResult(sellOwnedProperty(S, btn.dataset.id, {asking:Number(btn.dataset.asking)||undefined}));
      return;
    }
    if (action === 'demolish-prop') {
      handleActionResult(demolishOwnedProperty(S, btn.dataset.id, { settleTenants: true, payLoan: true, neighbourPlan: btn.dataset.plan || 'normal' }));
      return;
    }
    if (action === 'coowner-ask') { handleActionResult(askCoOwners(S, btn.dataset.id, btn.dataset.ask || 'sell')); return; }
    if (action === 'coowner-buyout') { handleActionResult(buyOutCoOwners(S, btn.dataset.id)); return; }
    if (action === 'neighbour-route') { handleActionResult(resolveNeighbourComplaint(S, btn.dataset.lid, btn.dataset.route)); return; }
    if (action === 'unit-rent') { handleActionResult(rentOutUnit(S, btn.dataset.id, 'long_term')); return; }
    if (action === 'shop-offer-accept') { handleActionResult(acceptShopOffer(S, btn.dataset.id)); return; }
    if (action === 'shop-offer-counter') { handleActionResult(counterShopOffer(S, btn.dataset.id, Number(btn.dataset.rent) || 0)); return; }
    if (action === 'shop-offer-decline') { handleActionResult(declineShopOffer(S, btn.dataset.id)); return; }
    if (action === 'unit-holiday') { handleActionResult(rentOutUnit(S, btn.dataset.id, 'short_term')); return; }
    if (action === 'unit-stop-lease') { handleActionResult(stopUnitLease(S, btn.dataset.id)); return; }
    if (action === 'unit-move-in') { handleActionResult(moveIntoUnit(S, btn.dataset.id)); return; }
    if (action === 'unit-sell') { handleActionResult(listUnitForSale(S, btn.dataset.id, {asking:Number(btn.dataset.asking)||undefined})); return; }
    if (action === 'sale-accept') { handleActionResult(acceptSaleOffer(S, btn.dataset.id)); return; }
    if (action === 'sale-counter') { handleActionResult(counterSaleOffer(S, btn.dataset.id)); return; }
    if (action === 'sale-wait') { handleActionResult(waitSaleOffer(S, btn.dataset.id)); return; }
    if (action === 'sale-reprice') { handleActionResult(setSaleAsking(S, btn.dataset.id, Number(btn.dataset.asking)||0)); return; }
    if (action === 'sale-withdraw') { handleActionResult(withdrawSaleListing(S, btn.dataset.id)); return; }
    if (action === 'penthouse-convert') { handleActionResult(convertTopFloorToPenthouse(S, btn.dataset.id, { settleTenants: true })); return; }

    if (action === 'toggle-tenant-mode') {
      handleActionResult(togglePropertyTenantMode(S, btn.dataset.id));
      return;
    }

    if (action === 'adopt-pet') {
      handleActionResult(adoptCompanionPet(S, btn.dataset.id));
      return;
    }

    /* v2.12 W5 — Pets verbs (item 6). */
    if (action === 'pet-feed') {
      handleActionResult(feedPet(S, btn.dataset.id));
      return;
    }

    if (action === 'pet-play') {
      handleActionResult(playWithPet(S, btn.dataset.id));
      return;
    }

    if (action === 'pet-train') {
      handleActionResult(trainPet(S, btn.dataset.id));
      return;
    }

    if (action === 'pet-vet') {
      handleActionResult(takePetToVet(S, btn.dataset.id));
      return;
    }

    if (action === 'pet-rehome') {
      handleActionResult(rehomePet(S, btn.dataset.id));
      return;
    }

    if (action === 'pet-insurance') {
      handleActionResult(togglePetInsurance(S, btn.dataset.id, btn.dataset.tier));
      return;
    }

    if (action === 'toggle-hard-life') {
      toggleHardLifeEvents(S); /* v414: writes the save, so the choice survives a reload */
      renderApp();
      return;
    }

    if (action === 'toggle-insurance') {
      handleActionResult(toggleInsurancePolicy(S, btn.dataset.key));
      return;
    }

    if (action === 'set-auto-insurance') { /* v325 — per-tier car cover */
      handleActionResult(setAutoInsuranceTier(S, btn.dataset.tier));
      return;
    }

    if (action === 'set-will') {
      handleActionResult(setEstateWillPlan(S, Number(btn.dataset.pct || 0)));
      return;
    }

    /* v2.11 W4: business relocation + will handlers */
    if (action === 'biz-set-heir') {
      /* data-person is the heir; data-biz (when present) names the heir
         for that one business card, otherwise it sets the will's primary
         heir (will screen). */
      const personId = btn.dataset.person;
      if (!personId) {
        showToast('Choose a person to name as heir.');
        return;
      }
      if (btn.dataset.biz) {
        const biz = findBusiness(S, btn.dataset.biz);
        handleActionResult(biz ? setBusinessHeir(S, biz, personId) : { ok: false, msg: 'That business is no longer yours.' });
      } else {
        handleActionResult(setWillPrimaryHeir(S, personId));
      }
      return;
    }

    if (action === 'biz-clear-heir') {
      const biz = findBusiness(S, btn.dataset.biz);
      handleActionResult(biz ? clearBusinessHeir(S, biz) : { ok: false, msg: 'That business is no longer yours.' });
      return;
    }

    if (action === 'will-clear-heir') {
      handleActionResult(clearWillPrimaryHeir(S));
      return;
    }

    /* Weak31-D estate settlement depth: probate route, digital
       legacy, letter of wishes, contest and missing-heir
       instructions, dormant tracing. */
    if (action === 'estate-probate-route') {
      handleActionResult(chooseProbateRoute(S, btn.dataset.route));
      return;
    }
    if (action === 'estate-digital-social') {
      handleActionResult(recordDigitalWishes(S, btn.dataset.social));
      return;
    }
    if (action === 'estate-digital-recovery') {
      handleActionResult(recordRecoveryInstruction(S));
      return;
    }
    if (action === 'estate-letter') {
      handleActionResult(recordLetterOfWishes(S));
      return;
    }
    if (action === 'estate-contest-choice') {
      handleActionResult(chooseContestRoute(S, btn.dataset.choice));
      return;
    }
    if (action === 'estate-missing-search') {
      handleActionResult(chooseMissingSearch(S));
      return;
    }
    if (action === 'estate-dormant-trace') {
      handleActionResult(traceDormant(S, btn.dataset.id));
      return;
    }

    /* v2.14 — manager, decisions, buying, branches, exits, cash. */
    if (action === 'biz-hire-manager') {
      const biz = findBusiness(S, btn.dataset.biz);
      if (!biz) { showToast('That business is no longer yours.'); return; }
      /* The shortlist renders the candidate on the button's dataset:
         name / skill / wage / loyalty (+ personId when the candidate is
         a real person record). The button is the source of truth for
         the offer the player accepted. */
      const candidate = {
        name: btn.dataset.name || 'Manager',
        skill: Number(btn.dataset.skill) || 50,
        wage: Number(btn.dataset.wage) || 0,
        loyalty: Number(btn.dataset.loyalty) || 60,
        personId: btn.dataset.person || null
      };
      handleActionResult(hireManager(S, biz, candidate));
      return;
    }

    /* v2.20 I3 — the card's Repay debt button: pay the business's
       unpaid debt down from cash (a profitable month also pays it
       from its own profit in the settlement). */
    if (action === 'biz-repay-debt') {
      handleActionResult(repayBusinessDebt(S, findBusiness(S, btn.dataset.biz)));
      return;
    }

    /* v841 - the shop card's Put it in button: the owner hands the shop his own money so it can buy stock, because a
       shop's shelf is bought out of its own money and nothing else. */
    if (action === 'biz-fund') {
      handleActionResult(fundBusinessFromOwner(S, findBusiness(S, btn.dataset.biz), Number(btn.dataset.value) || 0));
      return;
    }

    if (action === 'biz-fire-manager') {
      handleActionResult(fireManager(S, findBusiness(S, btn.dataset.biz)));
      return;
    }

    if (action === 'biz-manager-policy') {
      handleActionResult(setManagerPolicy(S, findBusiness(S, btn.dataset.biz), btn.dataset.policy));
      return;
    }

    if (action === 'biz-promote-manager') {
      handleActionResult(promoteStaffToManager(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff));
      return;
    }




    if (action === 'biz-take-over') {
      handleActionResult(takeOverBusiness(S, findBusiness(S, btn.dataset.biz)));
      return;
    }

    if (action === 'biz-decision') {
      handleActionResult(applyDecision(S, findBusiness(S, btn.dataset.biz), btn.dataset.decision));
      return;
    }

    /* v2.17 W4 §5 — operating menu actions (businessOperations.js). */
    if (action === 'biz-ops-stock-order') {
      handleActionResult(orderStock(S, findBusiness(S, btn.dataset.biz), Number(btn.dataset.qty) || 0));
      return;
    }
    if (action === 'biz-catalog-price') {
      const field = btn.closest('.prod-row')?.querySelector('input[data-catalog-price]');
      handleActionResult(setItemPrice(S, findBusiness(S, btn.dataset.biz), btn.dataset.item, field ? field.value : 0));
      return;
    }
    if (action === 'biz-ops-price') {
      handleActionResult(setPrice(S, findBusiness(S, btn.dataset.biz), btn.dataset.item, btn.dataset.dir));
      return;
    }
    if (action === 'biz-input-supplier') {
      const biz = findBusiness(S, btn.dataset.biz);
      handleActionResult(setInputSupplier(S, biz, btn.dataset.input, btn.dataset.supplier));
      return;
    }

    if (action === 'biz-ops-supplier') {
      handleActionResult(chooseSupplier(S, findBusiness(S, btn.dataset.biz), btn.dataset.supplier));
      return;
    }
    if (action === 'biz-ops-overtime') {
      handleActionResult(setOvertime(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff));
      return;
    }
    if (action === 'biz-ops-dayoff') {
      handleActionResult(giveDayOff(S, findBusiness(S, btn.dataset.biz), btn.dataset.staff));
      return;
    }
    if (action === 'biz-ops-market') {
      handleActionResult(spendMarketing(S, findBusiness(S, btn.dataset.biz), btn.dataset.channel));
      return;
    }
    if (action === 'biz-ops-repair') {
      handleActionResult(maintainPremises(S, findBusiness(S, btn.dataset.biz)));
      return;
    }
    if (action === 'biz-ops-expand') {
      handleActionResult(opsExpandBusiness(S, findBusiness(S, btn.dataset.biz)));
      return;
    }
    if (action === 'biz-ops-move') {
      const cBiz = findBusiness(S, btn.dataset.biz);
      const cRes = moveBusiness(S, cBiz, btn.dataset.city);
      if (cRes && cRes.needsMoveConfirm) { S.career._movePreview = { bizId: cBiz.id, kind: 'city', city: btn.dataset.city, preview: cRes.preview }; }
      else if (cRes && cRes.ok) { S.career._movePreview = null; }
      handleActionResult(cRes);
      return;
    }
    /* v532 — one confirm for every move: the panel that showed the numbers is the only way through */
    if (action === 'biz-move-confirm') {
      const cBiz = findBusiness(S, btn.dataset.biz);
      const mv = S.career._movePreview;
      if (!cBiz || !mv || mv.bizId !== cBiz.id) { S.career._movePreview = null; renderApp(); return; }
      S.career._movePreview = null;
      const res = mv.kind === 'city'
        ? moveBusiness(S, cBiz, mv.city, { confirmedMove: true })
        : mv.kind === 'district'
          ? setBusinessDistrict(S, cBiz, mv.to, { confirmedMove: true })
          : mv.kind === 'home'
            ? setBusinessHomePremises(S, cBiz, { confirmedMove: true })
            : rentBusinessPremises(S, cBiz, mv.unitId, { confirmedMove: true });
      handleActionResult(res);
      return;
    }
    if (action === 'biz-move-cancel') { S.career._movePreview = null; renderApp(); return; }
    if (action === 'biz-ops-withdraw') {
      const menu = btn.closest('.biz-ops-menu');
      const inp = menu ? menu.querySelector('input[data-ops-cash="withdraw"]') : null;
      handleActionResult(opsWithdrawCash(S, findBusiness(S, btn.dataset.biz), inp ? Number(inp.value) || 0 : 0));
      return;
    }
    if (action === 'biz-ops-reinvest') {
      const menu = btn.closest('.biz-ops-menu');
      const inp = menu ? menu.querySelector('input[data-ops-cash="reinvest"]') : null;
      handleActionResult(opsReinvestCash(S, findBusiness(S, btn.dataset.biz), inp ? Number(inp.value) || 0 : 0));
      return;
    }
    if (action === 'biz-ops-paydebt') {
      handleActionResult(opsPayDownDebt(S, findBusiness(S, btn.dataset.biz), Number(btn.dataset.amount) || 0));
      return;
    }

    if (action === 'biz-buy-diligence') {
      const listing = findForSaleListing(S, btn.dataset.listing);
      handleActionResult(listing ? buyBusinessDueDiligence(S, listing.id) : { ok: false, msg: 'That listing is gone.' });
      return;
    }

    if (action === 'biz-buy') {
      const listing = findForSaleListing(S, btn.dataset.listing);
      handleActionResult(listing ? buyBusiness(S, listing.id, { mode: 'part_time' }) : { ok: false, msg: 'That listing is gone.' });
      return;
    }

    if (action === 'biz-branch-open') {
      /* v2.17 W2 — the branch button carries data-branch-type; pass it
         through so a kiosk opens as a kiosk, not as a shop. */
      handleActionResult(openBranch(S, findBusiness(S, btn.dataset.biz), btn.dataset.city, { branchType: btn.dataset.branchType || 'shop' }));
      return;
    }

    /* v618 - these passed the business OBJECT where the branch id is expected, so both answered "No such branch.", and
       neither had a control on any screen. The close is two taps now: biz-branch-close asks, biz-branch-close-confirm
       closes it. */
    if (action === 'biz-branch-sell') {
      handleActionResult(sellBranch(S, btn.dataset.biz));
      return;
    }

    if (action === 'biz-trade-offer') {
      handleActionResult(tradeSaleOffer(S, findBusiness(S, btn.dataset.biz)));
      return;
    }

    if (action === 'biz-trade-negotiate') {
      handleActionResult(negotiateTradeSale(S, findBusiness(S, btn.dataset.biz)));
      return;
    }

    if (action === 'biz-trade-accept') {
      handleActionResult(acceptTradeSale(S, findBusiness(S, btn.dataset.biz)));
      return;
    }



    if (action === 'biz-franchise') {
      handleActionResult(franchiseBusiness(S, findBusiness(S, btn.dataset.biz)));
      return;
    }

    if (action === 'biz-revoke-franchise') {
      handleActionResult(revokeFranchise(S, findBusiness(S, btn.dataset.biz), btn.dataset.franchisee));
      return;
    }

    if (action === 'biz-withdraw-cash') {
      const biz = findBusiness(S, btn.dataset.biz);
      const amount = Number(btn.closest('.biz-cash-section')?.querySelector('input[data-cash-amount="withdraw"]')?.value) || 0;
      handleActionResult(biz ? withdrawBusinessCash(S, biz, amount) : { ok: false, msg: 'That business is no longer yours.' });
      return;
    }

    if (action === 'biz-reinvest-cash') {
      const biz = findBusiness(S, btn.dataset.biz);
      const amount = Number(btn.closest('.biz-cash-section')?.querySelector('input[data-cash-amount="reinvest"]')?.value) || 0;
      handleActionResult(biz ? reinvestBusinessCash(S, biz, amount) : { ok: false, msg: 'That business is no longer yours.' });
      return;
    }

    if (action === 'join-gamiya') {
      handleActionResult(joinGamiyaCircle(S, btn.dataset.tier || 'standard', btn.dataset.slot || 'early'));
      return;
    }

    /* Weak31-A: Islamic finance panel actions. */
    if (action === 'islamic-savings-deposit') {
      handleActionResult(depositHalalSavings(S, Number(btn.dataset.amt || 0)));
      return;
    }
    if (action === 'islamic-savings-withdraw') {
      handleActionResult(withdrawHalalSavings(S));
      return;
    }
    if (action === 'islamic-takaful-family') {
      handleActionResult(setTakafulFamily(S, btn.dataset.tier || 'standard'));
      return;
    }
    if (action === 'islamic-takaful-motor') {
      handleActionResult(setTakafulMotor(S, btn.dataset.on === '1'));
      return;
    }
    if (action === 'islamic-takaful-home') {
      handleActionResult(setPropertyTakaful(S, btn.dataset.id, btn.dataset.on === '1'));
      return;
    }

    if (action === 'register-syndicate') {
      handleActionResult(registerProfessionalSyndicate(S));
      return;
    }

    if (action === 'pick-postgrad-uni') {
      const tier = btn.dataset.tier || 'masters_mba';
      uiState.postgradUni = { ...(uiState.postgradUni || {}), [tier]: btn.dataset.uid || null };
      /* The pick belongs to the life, not the session: save it so a
         reload quotes the same institution the player picked. */
      S.education.postgradUniPick = { ...(S.education.postgradUniPick || {}), [tier]: btn.dataset.uid || null };
      renderApp();
      return;
    }

    if (action === 'pick-postgrad-subject') {
      const tier = btn.dataset.tier || 'masters_mba';
      uiState.postgradSubject = { ...(uiState.postgradSubject || {}), [tier]: btn.dataset.subject || null };
      S.education.postgradSubjectPick = { ...(S.education.postgradSubjectPick || {}), [tier]: btn.dataset.subject || null };
      renderApp();
      return;
    }

    if (action === 'enroll-postgrad') {
      handleActionResult(enrollPostgraduateProgram(S, btn.dataset.tier || 'masters_mba', btn.dataset.funding || 'cash', btn.dataset.uid || null, btn.dataset.subject || null));
      return;
    }

    if (action === 'start-apprenticeship') {
      handleActionResult(startApprenticeship(S, btn.dataset.trade || ''));
      return;
    }

    /* Weak35-D: evening/open degree, adult basic skills, leaving a
       course or an apprenticeship. */
    if (action === 'adult-learning') {
      handleActionResult(adultLearningAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'grow-creator') {
      handleActionResult(growCreatorOrExpertChannel(S, btn.dataset.niche || 'tech_finance'));
      return;
    }

    if (action === 'cast-vote') {
      handleActionResult(castVote(S, btn.dataset.priority || 'economy'));
      return;
    }

    if (action === 'cast-absentee-vote') {
      handleActionResult(castAbsenteeVote(S, btn.dataset.priority || 'economy'));
      return;
    }

    if (action === 'register-creator-paper') {
      handleActionResult(registerCreatorPaper(S));
      return;
    }

    if (action === 'run-campaign') {
      handleActionResult(runCampaign(S, btn.dataset.level || 'council'));
      return;
    }

    if (action === 'resign-office') {
      handleActionResult(resignOffice(S));
      return;
    }

    /* ---- TURN ADVANCEMENT & SCENES ---- */
    if (action === 'advance-one') {
      /* Six-lives D: choosing to advance closes any queued year review
         instead of leaving it standing over the new month. */
      uiState.yearReview = []; uiState.yearReviewSeen = 0;
      clearToast(); /* last month's toast does not sit over this month's Gazette */
      const before = snapshotTurn(S);
      const yearBefore = S.year;
      const yearlyStep = S.pacing === 'yearly';
      uiState.skipReceipt = null; /* v364: the receipt belongs to the skip that produced it */
      let res;
      try { res = advanceQuietMonths(S); }
      catch (err) { console.error('[world-life] advance failed', err); try { healWaitingScenes(S); } catch (_) {} uiState.activeTab = 'life'; showToast(S.activeScene ? `Advance hit a problem and stopped. Answer this card first: ${S.activeScene.title}.` : 'Advance hit a problem and stopped. Time did not move. Try again; your save is intact.'); renderApp(); return; }
      if (res.fault) showToast(`Time did not move, and that was a fault. ${S.activeScene ? 'Answer this card first: ' + S.activeScene.title + '.' : 'Try advance again.'}`);
      try { evaluateProgress(S); } catch (e) { console.warn('[world-life] progress evaluation failed', e); }
      /* Quiet-month aggregation: an adult press that ran more than one
         month reports as the aggregated span it was, never as one month. */
      uiState.turnResult = (!yearlyStep && res.stepsRun > 1)
        ? buildTurnResult(S, before, 'fastforward', res.stepsRun)
        : buildTurnResult(S, before, S.pacing === 'monthly' ? 'month' : 'year');
      if (res.pausedForScene || res.gameOver || res.fault) uiState.activeTab = 'life';
      /* Weak18-D: a bundle stopped before a deadline says so, naming
         the person waiting; pressing advance again lets it lapse. */
      if (res.stopReason === 'deadline') showToast(`Stopped before a deadline ran out: ${res.stopTitle}. Answer it, or press advance again to let it lapse.`);
      /* v2.49 W118 — the year-in-review card: only on a single advance that
         turned the calendar. v375: the year is queued even when that advance
         also opened a scene. The card still never covers a waiting scene (the
         render skips it while S.activeScene is set), but the review is no
         longer LOST — before this, a scene in the year-crossing month dropped
         that year's review for good, and year-end months are scene-heavy. */
      /* v342 reviewer fix: this used to store ONE ended year. The review card
         blocks pointer clicks, but the advance button keeps focus and Space /
         Enter re-fires it under the open card; if a later year-crossing then
         pauses for a scene, the stored year went stale (card said 2024 over a
         2026 page). Now every crossed year is QUEUED, oldest first, and the
         card steps through them with a "Year i of n" label. */
      /* Opening pass: a childhood step IS a year, and the Gazette already reports it, so the year-in-review card was a second full-screen card for the same year
         (three clicks a year). A yearly step now shows the Gazette only; the review card stays for the adult years, where a calendar year takes twelve steps. */
      if (S.year > yearBefore && !S.gameOver && !yearlyStep) {
        if (!uiState.yearReview.length) uiState.yearReviewSeen = 0;
        /* v721 NO REVIEW FOR YEARS THIS LIFE DID NOT LIVE. After a hand-over the heir's birth year is
           real but the journal starts at the hand-over, so a single advance could queue a review for
           every year he was somebody else's child (29 quiet cards in the audit life). The run starts
           at the year the life became the player's; a save with no such record starts at its birth
           year, as before. */
        const firstOwnYear = Number(S.lifeStartYear) || Number(S.player?.birthYear) || S.year;
        for (let y = Math.max(yearBefore, firstOwnYear); y < S.year; y++) {
          /* A year with nothing recorded gets no card: repeated quiet-year
             cards taught the player to skip the review unread. */
          const recorded = (S.journal || []).some(j => j && j.year === y && j.text);
          if (recorded && !uiState.yearReview.includes(y)) uiState.yearReview.push(y);
        }
      }
      renderApp();
      return;
    }

    if (action === 'fast-forward-year') {
      uiState.yearReview = []; uiState.yearReviewSeen = 0;
      clearToast();
      const before = snapshotTurn(S);
      const pacingBefore = S.pacing;
      let res;
      try { res = fastForwardTurns(S, 12); }
      catch (err) { console.error('[world-life] skip ahead failed', err); try { healWaitingScenes(S); } catch (_) {} uiState.activeTab = 'life'; showToast(S.activeScene ? `Skip ahead hit a problem and stopped. Answer this card first: ${S.activeScene.title}.` : 'Skip ahead hit a problem and stopped. Time did not move. Try again; your save is intact.'); renderApp(); return; }
      try { evaluateProgress(S); } catch (e) { console.warn('[world-life] progress evaluation failed', e); }
      uiState.turnResult = buildTurnResult(S, before, 'fastforward', res.stepsRun);
      /* v364 — THE SKIP RECEIPT (GAME DESIGN CALLS, mine, unsourced):
         a skip used to leave the player with no account of what it did, and
         the dock's only explanation was a title= tooltip (invisible on a
         phone). This records three RECORDED facts and nothing else:
         - how far the clock moved. fastForwardTurns runs advanceSingleTurn
           once per step; that is 1 month when the life is on monthly pacing
           and 1 year on yearly pacing, so the span is stepsRun in the unit
           the run used, never a guessed average.
         - why it stopped: an open decision (pausedForScene), the end of the
           life (gameOver), or the 12-step cap.
         - the pacing before and after, printed only when it changed.
         No "you missed", no summary of events: the Gazette card is the
         account of what happened, this strip only says how far it went. */
      /* The unit is decided by the turn rule, not by the pacing label: below
         18 advanceSingleTurn takes the childhood branch (one YEAR per step),
         at 18+ one month. Reading it off pacing was wrong for any save whose
         pacing had been changed by hand (a monthly save at 17 skipped a year
         and the strip said "1 month"). The span for a childhood run comes
         from the recorded year delta. */
      const yearlyRun = before.age < 18;
      const span = yearlyRun ? Math.max(0, S.year - before.year) : res.stepsRun;
      uiState.skipReceipt = {
            stopTitle: res.stopTitle || null,
            unit: yearlyRun ? 'year' : 'month',
            span: yearlyRun ? span : res.stepsRun,
            stop: S.gameOver ? 'gameover'
              : res.pausedForScene ? 'scene'
                : yearlyRun ? 'child'
                  : 'cap',
            pacingBefore,
            pacingAfter: S.pacing,
          };
      if (res.pausedForScene || S.gameOver) uiState.activeTab = 'life';
      /* STOP-CLASS: a skip stopped by a recruiter offer lands on the
         Timeline card that answers it, where the player pressed. */
      if (res.stopReason === 'offer' || res.fault) uiState.activeTab = 'life';
      showToast(res.stepsRun > 0
        ? (res.pausedForScene ? `Skipped ${span} ${yearlyRun ? 'year' : 'month'}${span === 1 ? '' : 's'}. It stopped at a decision${res.stopTitle ? ': ' + res.stopTitle : ''}.` : `Skipped ${span} ${yearlyRun ? 'year' : 'month'}${span === 1 ? '' : 's'}.`)
        : res.fault ? `Time did not move, and that was a fault. Answer this card first${res.stopTitle ? ': ' + res.stopTitle : ''}.`
        : res.stopReason === 'deadline'
          ? `Skip ahead stopped before a deadline ran out: ${res.stopTitle}. Answer it, or press again to let it lapse.`
          : `Skip ahead did not move time. Answer this card first${res.stopTitle ? ': ' + res.stopTitle : ''}.`);
      renderApp();
      /* v364: the story the skip produced used to sit below the fold with
         the page still at the top, so the player saw the HUD and the tab
         grid first. Only a skip scrolls; a normal advance keeps its place. */
      scrollTurnResultIntoView();
      return;
    }

    if (action === 'choose-scene') {
      clearToast();
      const idx = Number(btn.dataset.idx || 0);
      S._sceneAmountInput = document.getElementById(S.activeScene?.amountInput?.id || 'scene-amount-input')?.value;
      const before = snapshotTurn(S);
      const choiceResult = resolveActiveSceneChoice(S, idx);
      if (!choiceResult.ok) {
        const reason = choiceResult.reason === 'circumstances_changed'
          ? 'That situation has changed. No choice was made.'
          : choiceResult.reason === 'missing_effect'
            ? 'That notice was already settled. Nothing more to decide.'
            /* v599 - never tell a player with a full life to start over because a notice card would not parse */
            : 'That choice is not available right now. Choose another option.';
        showToast(reason);
        renderApp();
        return;
      }
      try { evaluateProgress(S); } catch (e) { console.warn('[world-life] progress evaluation failed', e); }
      uiState.turnResult = buildTurnResult(S, before, 'choice');
      renderApp();
      return;
    }

    if (action === 'dismiss-turn-result') {
      uiState.turnResult = null;
      uiState.skipReceipt = null; /* v364: closing the paper closes its receipt */
      renderApp();
      return;
    }

    if (action === 'continue-as-child') {
      const nextGen = continueAsChild(S, btn.dataset.id, { keepFamilyHome: btn.dataset.keepHome === '1' });
      if (nextGen) {
        S = nextGen;
        resetLifeScopedUi(uiState);
        setPersonSpendPending(null);
        uiState.newLifeDraft = {}; clearNewLifeDraft();
        uiState.activeTab = 'life';
        saveGameToStorage(S);
        showToast(`Continuing as ${S.player.fullName}`);
        renderApp();
      }
      return;
    }

    if (action === 'do-activity') {
      /* Snapshot before, build a turn-result-style card after, so a habit
         shows exactly what it did (numbers per stat) instead of a bare
         toast. The changed HUD bars also flash via uiState.statFlash. */
      const beforeAct = snapshotTurn(S);
      const res = doDailyActivity(S, btn.dataset.id);
      if (res && res.ok) {
        const r = buildTurnResult(S, beforeAct, 'choice');
        r.title = res.actLabel ? `${res.actLabel}, what it did` : 'Habit, what it did';
        if (Array.isArray(res.deltas) && res.deltas.length) {
          r.vitalDeltas = res.deltas.map(d => ({ label: d.label, delta: d.delta }));
        }
        uiState.turnResult = r;
        uiState.statFlash = [...new Set((res.deltas || []).map(d => d.key))];
      }
      handleActionResult(res);
      uiState.statFlash = null;
      return;
    }

    if (action === 'pay-zakat') {
      handleActionResult(payAnnualZakat(S));
      return;
    }

    /* ---- PEOPLE, COURTSHIP, MARRIAGE & CHILDREN ---- */
    if (action === 'npc-interact') {
      handleActionResult(interactWithPerson(S, btn.dataset.id, btn.dataset.kind));
      return;
    }

    /* v2.12 W5 — Circle verbs (item 6): distinct actions, not npc-interact kinds. */
    if (action === 'npc-call') {
      handleActionResult(callPerson(S, btn.dataset.id));
      return;
    }

    if (action === 'npc-visit') {
      handleActionResult(visitPerson(S, btn.dataset.id));
      return;
    }

    if (action === 'npc-gift' || action === 'npc-ask-help' || action === 'npc-talk') {
      const open = action === 'npc-gift' ? openGiftScene : action === 'npc-ask-help' ? openAskHelpScene : openConversationScene;
      const r = open(S, btn.dataset.id);
      if (r.ok) uiState.activeTab = 'life'; // the scene waits on the Timeline tab
      handleActionResult(r);
      return;
    }

    if (action === 'fulfill-promise') {
      const person = S.people[btn.dataset.id];
      const r = fulfillPromise(S, person, btn.dataset.pid);
      showToast(r.ok ? 'Promise honoured!' : r.reason);
      saveGameToStorage(S);
      renderApp();
      return;
    }

    if (action === 'courtship-action') {handleActionResult(courtshipAction(S,btn.dataset.id,btn.dataset.kind));return;}
    if (action === 'courtship-reconnect') {handleActionResult(reconnectCourtship(S,btn.dataset.id));return;}
    if (action === 'meet-partner') {
      handleActionResult(introducePartnerProspect(S, btn.dataset.channel));
      return;
    }

    if (action === 'cohabit') {
      handleActionResult(moveInTogetherCohabitation(S));
      return;
    }

    if (action === 'propose-engagement') {
      handleActionResult(proposeEngagement(S, btn.dataset.tier, btn.dataset.qaima === '1'));
      return;
    }

    if (action === 'toggle-prenup') {
      handleActionResult(toggleEngagementPrenup(S));
      return;
    }

    if (action === 'celebrate-wedding') {
      const r = celebrateWedding(S, btn.dataset.venue);
      if (S.activeScene) uiState.activeTab = 'life';
      handleActionResult(r);
      return;
    }

    if (action === 'toggle-baby') {
      const spId = btn.dataset.spouse || null;
      const on = spId ? !!(S.marriage.tryingBySpouse || {})[spId] : S.marriage.tryingForBaby;
      const r = setTryingForBaby(S, !on, spId);
      showToast(r.msg);
      saveGameToStorage(S);
      renderApp();
      return;
    }

    if (action === 'set-contraception') {
      handleActionResult(setContraception(S, btn.dataset.spouse, btn.dataset.method));
      return;
    }

    if (action === 'pregnancy-care') {
      handleActionResult(setPregnancyCareRoute(S, btn.dataset.route));
      return;
    }

    if (action === 'adopt-child') {
      handleActionResult(adoptChild(S));
      return;
    }
    if (action === 'foster-child') {
      handleActionResult(fosterChildAction(S));
      return;
    }
    if (action === 'convert-foster') {
      handleActionResult(convertFosterPlacement(S));
      return;
    }
    if (action === 'family-leave') {
      handleActionResult(startFamilyLeave(S, btn.dataset.kind));
      return;
    }
    if (action === 'end-family-leave') {
      handleActionResult(endFamilyLeave(S, btn.dataset.mode));
      return;
    }
    if (action === 'return-full-time') {
      handleActionResult(restoreFullTime(S));
      return;
    }
    if (action === 'work-pattern') {
      const k = btn.dataset.kind;
      handleActionResult(
        k === 'second-take' ? startSecondJob(S, btn.dataset.job)
        : k === 'second-quit' ? quitSecondJob(S)
        : k === 'consent-ask' ? askSecondJobConsent(S)
        : k === 'sab-start' ? startSabbatical(S, Number(btn.dataset.months), btn.dataset.purpose)
        : k === 'sab-end' ? endSabbatical(S, true)
        : k === 'downshift' ? startDownshift(S)
        : restoreFullTimeHours(S));
      return;
    }
    if (action === 'pro-sport') {
      const k = btn.dataset.kind;
      handleActionResult(
        k === 'academy' ? enterAcademy(S, btn.dataset.track)
        : k === 'trial' ? seekContract(S, btn.dataset.track)
        : k === 'sign' ? signContract(S)
        : k === 'decline' ? declineOffer(S)
        : k === 'load' ? setTrainingLoad(S, btn.dataset.load)
        : k === 'doping' ? setDopingStance(S, normalizeProSport(S).dopingStance === 'clean' ? 'shortcut' : 'clean')
        : k === 'retire' ? retireFromSport(S)
        : startPostCareer(S, btn.dataset.post));
      return;
    }
    if (action === 'claim-child-benefit') {
      handleActionResult(claimChildBenefit(S));
      return;
    }
    if (action === 'join-union') { handleActionResult(joinUnion(S)); return; }
    if (action === 'leave-union') { handleActionResult(leaveUnion(S)); return; }
    if (action === 'call-strike') { handleActionResult(callStrike(S)); return; }
    if (action === 'file-tribunal') { handleActionResult(fileTribunalClaim(S)); return; }
    if (action === 'challenge-noncompete') { handleActionResult(challengeNonCompete(S)); return; }
    if (action === 'buyout-noncompete') { handleActionResult(buyOutNonCompete(S)); return; }
    if (action === 'request-remote') { handleActionResult(requestRemoteWork(S)); return; }
    if (action === 'end-remote') { handleActionResult(endRemoteWork(S)); return; }
    if (action === 'work-abroad') { handleActionResult(workFromAbroad(S, Number(btn.dataset.months) || 3)); return; }
    if (action === 'demand-wages') { handleActionResult(demandWages(S)); return; }
    if (action === 'work-contract') {
      const k = btn.dataset.kind;
      handleActionResult(
        k === 'convert-agency' ? convertAgencyToPermanent(S)
        : k === 'deal' ? takeClawbackDeal(S, btn.dataset.deal)
        : changeContract(S, k, { pattern: btn.dataset.pattern || null,
            vehicle: btn.dataset.vehicle || null, ir35: btn.dataset.ir35 || null }));
      return;
    }
    if (action === 'cancel-placement') {
      handleActionResult(cancelPlacementApplication(S));
      return;
    }
    if (action === 'donor-cycle') {
      handleActionResult(startDonorCycle(S, btn.dataset.kind));
      return;
    }
    if (action === 'start-surrogacy') {
      handleActionResult(startSurrogacy(S));
      return;
    }
    if (action === 'cancel-surrogacy') {
      handleActionResult(cancelSurrogacy(S));
      return;
    }

    if (action === 'old-age-care') {
      handleActionResult(chooseOldAgeCare(S, btn.dataset.kind));
      return;
    }

    if (action === 'preventive') {
      handleActionResult(preventiveAction(S, btn.dataset.kind, btn.dataset.id));
      return;
    }

    if (action === 'civic-local') {
      handleActionResult(civicLocalAction(S, btn.dataset.kind, btn.dataset.id, { leaning: btn.dataset.id, tier: btn.dataset.id, level: btn.dataset.id, ground: btn.dataset.ground }));
      return;
    }

    if (action === 'redress') {
      handleActionResult(redressAction(S, btn.dataset.kind, btn.dataset.id, { route: btn.dataset.route, stance: btn.dataset.stance }));
      return;
    }

    if (action === 'care-funding') {
      handleActionResult(careFundingAction(S, btn.dataset.kind));
      return;
    }

    if (action === 'ip') {
      handleActionResult(ipAction(S, btn.dataset.kind, btn.dataset.id));
      return;
    }

    if (action === 'tax-file') {
      handleActionResult(taxAction(S, 'file'));
      return;
    }

    if (action === 'tenure') {
      handleActionResult(tenureAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'home-leisure') {
      handleActionResult(homeLeisureAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'youth') {
      handleActionResult(youthPathwaysAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'school-youth') {
      handleActionResult(schoolYouthAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }
    if (action === 'nomad-second') {
      handleActionResult(nomadSecondHomeAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'luxury') {
      handleActionResult(luxuryAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'benefits') {
      handleActionResult(benefitsAction(S, btn.dataset.kind, btn.dataset.id));
      return;
    }

    if (action === 'credit-enf') {
      handleActionResult(creditEnforcementAction(S, btn.dataset.kind, btn.dataset.id));
      return;
    }

    if (action === 'retire-abroad') {
      handleActionResult(retireAbroadAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'flatshare') {
      handleActionResult(flatshareAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'mortgage-life') {
      handleActionResult(mortgageLifecycleAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'property-chain') {
      handleActionResult(propertyChainAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'home-retrofit') {
      handleActionResult(homeRetrofitAction(S, btn.dataset.kind, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'cycle-split') {
      cycleHouseholdSplit(S);
      saveGameToStorage(S);
      renderApp();
      return;
    }

    if (action === 'reunify-family') {
      handleActionResult(sponsorFamilyReunification(S));
      return;
    }

    if (action === 'divorce') {
      uiState.activeTab='life';
      handleActionResult(initiateDivorce(S, btn.dataset.spouse||null, btn.dataset.mode,{assetMode:btn.dataset.assets||'sell'}));
      return;
    }

    if(action==='child-support-action'){handleActionResult(supportChildAfterSeparation(S,btn.dataset.cid,btn.dataset.kind));return;}
    if (action === 'child-program') {
      handleActionResult(enrollChildInProgram(S, btn.dataset.cid, btn.dataset.kind, btn.dataset.pid));
      return;
    }

    /* v2.12 W5 — Children verbs (item 6). */
    if (action === 'child-play') {
      handleActionResult(playWithChild(S, btn.dataset.cid));
      return;
    }

    if (action === 'child-teach') {
      handleActionResult(teachChild(S, btn.dataset.cid));
      return;
    }

    if (action === 'child-outing') {
      handleActionResult(takeChildOut(S, btn.dataset.cid));
      return;
    }

    if (action === 'child-homework') {
      handleActionResult(helpChildWithHomework(S, btn.dataset.cid));
      return;
    }

    /* ---- CAREER, EDUCATION, LICENSING BOARDS, VENTURES & GIGS ---- */
    if (action === 'toggle-job-qual') {
      uiState.jobShowAll = !uiState.jobShowAll;
      renderApp();
      return;
    }
    if (action === 'clear-job-search') {
      uiState.jobQuery = '';
      renderApp();
      return;
    }

    /* ---- EDUCATION (v2.5) ---- */
    if (action === 'choose-school') {
      handleActionResult(chooseSchool(S, btn.dataset.id));
      return;
    }

    if (action === 'change-school') {
      handleActionResult(changeSchool(S, btn.dataset.id));
      return;
    }

    if (action === 'set-track') {
      handleActionResult(setTrack(S, btn.dataset.id));
      return;
    }

    if (action === 'set-effort') {
      handleActionResult(setStudyEffort(S, btn.dataset.effort));
      return;
    }

    if (action === 'hire-tutor') {
      handleActionResult(hireTutor(S));
      return;
    }

    if (action === 'learning') {
      handleActionResult(learningAction(S, btn.dataset.kind, btn.dataset.cid, { subject: btn.dataset.subject, hours: btn.dataset.hours }));
      return;
    }

    if (action === 'join-club') {
      handleActionResult(joinClub(S, btn.dataset.id));
      return;
    }

    if (action === 'apply-scholarship') {
      handleActionResult(applyScholarship(S, btn.dataset.id));
      return;
    }

    if (action === 'apply-internship') {
      handleActionResult(applyInternship(S, btn.dataset.id));
      return;
    }

    if(action==='education-withdraw-confirm'){
      const u=S.education.university;if(!u)return;
      settleLoanOnWithdrawal(S,u);
      S.education.history=S.education.history||[];S.education.history.push({kind:'withdrawn',name:u.name,majorLabel:u.majorLabel,year:S.year});S.education.university=null;S.education.stage='completed';if(u.international&&S.legal.residency.kind==='student_visa')transitionResidency(S,'grace_period',{permitName:'Study withdrawn · 60-day grace period',graceMonthsLeft:2});handleActionResult({ok:true,msg:'You left the degree. Prior university fees are not refunded.'});return;
    }
    if (action === 'apply-university') {
      handleActionResult(applyToUniversity(S, btn.dataset.uid, btn.dataset.major,btn.dataset.funding||'auto'));
      return;
    }
    if (action === 'sit-exam') {
      handleActionResult(sitExamOrLicensingBoard(S, btn.dataset.kind, btn.dataset.id));
      return;
    }

    if (action === 'apply-job') {
      /* v2.8 §5 — applying is a process: hard gates refuse plainly at once,
         anything that passes goes to a real interview scene on the Timeline
         tab, and the scene's choices resolve through the same interview
         scorer applyForJob uses. If a scene cannot be queued, fall back to
         the immediate path so the application is never silently lost. */
      /* Two-lives Slice C: resolve by the listing's own id, never by
         position in a recomputed list — a stale card must not apply
         for a different job. Employer and track must still match. */
      const jobs = listAvailableJobs(S);
      const chosen = jobs.find(j => j.id === btn.dataset.jid
        && j.employer === btn.dataset.employer && j.track === btn.dataset.track);
      if (!chosen) {
        handleActionResult({ ok: false, msg: 'That listing has changed since the page loaded. Refresh the job board and apply from the current listing.' });
        return;
      }
      const pre = checkJobApplication(S, chosen);
      if (!pre.ok) {
        handleActionResult(pre);
        return;
      }
      if (queueScene(S, buildJobInterviewScene(S, chosen))) {
        saveGameToStorage(S);
        showToast(`Interview at ${chosen.employer}, open the Timeline tab to answer.`);
        renderApp();
      } else {
        handleActionResult(applyForJob(S, chosen));
      }
      return;
    }

    if (action === 'set-workmode') {
      handleActionResult(setWorkMode(S, btn.dataset.mode || 'normal'));
      return;
    }

    if (action === 'job-takeon') {
      handleActionResult(takeOnWork(S, btn.dataset.kind));
      return;
    }

    if (action === 'job-train') {
      handleActionResult(trainQualify(S, btn.dataset.kind, btn.dataset.id || null));
      return;
    }

    if (action === 'job-ask') {
      handleActionResult(askForMore(S, btn.dataset.kind));
      return;
    }

    if (action === 'ask-sponsorship') {
      handleActionResult(askEmployerSponsorship(S));
      return;
    }
    if (action === 'sponsor-transfer') {
      const newEmployer = document.getElementById('sponsor-transfer-employer')?.value?.trim();
      handleActionResult(requestSponsorTransfer(S, newEmployer));
      return;
    }
    if (action === 'job-transfer') {
      handleActionResult(requestTransfer(S));
      return;
    }

    if (action === 'job-leave') {
      handleActionResult(requestLeave(S, btn.dataset.kind));
      return;
    }

    if (action === 'job-promote') {
      handleActionResult(applyPromotion(S));
      return;
    }

    if (action === 'job-people') {
      handleActionResult(peopleAtWork(S, btn.dataset.act, btn.dataset.pid));
      return;
    }

    if (action === 'job-resign-notice') {
      handleActionResult(requestResign(S));
      return;
    }

    if (action === 'job-walkout') {
      handleActionResult(walkOut(S));
      return;
    }

    if (action === 'ask-raise') {
      handleActionResult(requestRaiseOrPromotion(S));
      return;
    }

    if (action === 'retire-early' || action === 'pot-payout-choice' || action === 'equity-release') {
      /* Weak21-D later-life money decisions (retirementMoney owns them). */
      if (action === 'pot-payout-choice') { handleActionResult(choosePotPayout(S, btn.dataset.mode)); return; }
      if (action === 'equity-release') { handleActionResult(takeEquityRelease(S, btn.dataset.pid)); return; }
      const r = retireFromCareer(S, { early: true });
      if (r.ok) {
        const potOut = payOutPensionPot(S);
        if (potOut.monthlyTopUp > 0) S.career.monthlyPension = (S.career.monthlyPension || 0) + potOut.monthlyTopUp;
      }
      handleActionResult(r);
      return;
    }

    if (action === 'retire') {
      /* v2.15 W2 — the pension pot pays out at retirement: it becomes a
         monthly top-up on top of the state pension (pot / 240 months),
         on the same monthlyPension the settlement pays. */
      const r = retireFromCareer(S);
      if (r.ok) {
        const potOut = payOutPensionPot(S);
        if (potOut.monthlyTopUp > 0) S.career.monthlyPension = (S.career.monthlyPension || 0) + potOut.monthlyTopUp;
      }
      handleActionResult(r);
      return;
    }

    /* v2.15 W2 — career market actions (Career tab). */
    if (action === 'cm-offer-accept') {
      handleActionResult(acceptHeadhunterOffer(S));
      return;
    }

    if (action === 'cm-offer-decline') {
      handleActionResult(declineHeadhunterOffer(S));
      return;
    }

    if (action === 'cm-offer-negotiate') {
      handleActionResult(negotiateWithOffer(S));
      return;
    }

    if (action === 'cm-pension-optout') {
      handleActionResult(optOutPension(S));
      return;
    }

    if (action === 'cm-pension-optin') {
      handleActionResult(optInPension(S));
      return;
    }

    /* v2.18 W1 (§1) — real work inside the job: the player resolves a
       piece of work by choosing hard / corner / help / difficult. */
    if (action === 'career-work') {
      handleActionResult(resolveCareerWork(S, btn.dataset.choice));
      return;
    }

    if (action === 'cm-mentor-ask') {
      handleActionResult(askMentor(S, btn.dataset.pid));
      return;
    }

    if (action === 'cm-mentor-advice') {
      handleActionResult(askMentorAdvice(S));
      return;
    }

    if (action === 'cm-mentor-intro') {
      handleActionResult(askMentorIntroduction(S));
      return;
    }

    if (action === 'cm-rival-collaborate' || action === 'cm-rival-compete' || action === 'cm-rival-undermine') {
      const kind = action === 'cm-rival-collaborate' ? 'collaborate' : action === 'cm-rival-compete' ? 'compete' : 'undermine';
      handleActionResult(rivalAction(S, kind));
      return;
    }

    if (action === 'side-gig') {
      handleActionResult(takeSideOrStudentGig(S, btn.dataset.kind, Number(btn.dataset.idx || 0)));
      return;
    }

    /* ---- REAL ESTATE, 3D BLUEPRINT ROOMS, UPGRADES, STAFF & LAND ---- */
    if (action === 'set-prop-market') {
      uiState.propMarket = btn.dataset.mkt === 'home' ? 'home' : 'local';
      renderApp();
      return;
    }

    if(action==='choose-property-style'){
      uiState.reUnitId=btn.dataset.unit;
      renderApp();
      return;
    }

    if(action==='people-decision'){handleActionResult(answerPeopleDecision(S,btn.dataset.id,btn.dataset.accept==='yes'));return;}
    if(action==='spouse-decision'){handleActionResult(answerSpouseDecision(S,btn.dataset.spouse,btn.dataset.accept==='yes'));return;}
    if(action==='relationship-step'){handleActionResult(relationshipAction(S,btn.dataset.spouse,btn.dataset.step));return;}
    if(action==='player-affair'){handleActionResult(playerAffairAction(S,btn.dataset.step,btn.dataset.channel||'social'));return;}
    if(action==='repair-ceiling-water'){handleActionResult(settleWaterDamage(S,btn.dataset.id));return;}
    if(action==='child-school-year'){handleActionResult(enrollChildSchoolYear(S,btn.dataset.cid,btn.dataset.tier));return;}
    if(action==='child-school-waitlist'){handleActionResult(joinSchoolWaitingList(S,btn.dataset.cid,btn.dataset.tier));return;}
    if(action==='child-school-waitlist-leave'){handleActionResult(leaveSchoolWaitingList(S,btn.dataset.cid));return;}
    if(action==='child-course'){const sel=document.querySelector(`[data-child-degree="${btn.dataset.cid}"]`);handleActionResult(enrollChildCourse(S,btn.dataset.cid,sel?sel.value:null));return;}
    if(action==='support-review'){handleActionResult(requestSupportReview(S,btn.dataset.id));return;}
    if(action==='divorce-settlement'){handleActionResult(divorceSettlementAction(S,btn.dataset.id,btn.dataset.kind));return;}
    if(action==='cohabitant-separate'){handleActionResult(applyCohabitantSeparation(S,S.relations.partnerId));return;}
    if(action==='coparent-schedule'){handleActionResult(proposeSchedule(S,btn.dataset.id,Number(btn.dataset.nights),btn.dataset.via||'agree'));return;}
    if(action==='coparent-holiday'){handleActionResult(setHolidaySplit(S,btn.dataset.id,btn.dataset.plan||'alternate'));return;}
    if(action==='coparent-relocate'){handleActionResult(requestRelocation(S,btn.dataset.id,{mover:'player',via:'agree'}));return;}
    if(action==='stepparent'){handleActionResult(stepParentAction(S,btn.dataset.cid,btn.dataset.kind||'bond'));return;}
    if(action==='buy-rural-cabin'){handleActionResult(buyRuralCabin(S));return;}
    if (action === 'buy-compound-unit') {
      handleActionResult(buyCompoundOrDistrictUnit(S, {
        country: btn.dataset.country || S.country,
        devId: btn.dataset.dev,
        unitId: btn.dataset.unit || uiState.reUnitId,
        /* Full review A: the button carries the plan and finish the
           quote was printed for, so the charge is the quote. */
        finishId: btn.dataset.finish || uiState.reFinishId || 'standard',
        planId: btn.dataset.plan || uiState.rePlanId || 'cash'
      }));
      return;
    }

    if (action === 'ask-tenant-consent') {
      handleActionResult(askTenantWorkConsent(S, btn.dataset.id, btn.dataset.work, btn.dataset.offer));
      return;
    }

    if (action === 'fit-out-unit') {
      handleActionResult(fitOutCommercialUnit(S, btn.dataset.id));
      return;
    }

    if (action === 'upgrade-finish') {
      handleActionResult(upgradePropertyFinishing(S, btn.dataset.pid, btn.dataset.fid));
      return;
    }

    if (action === 'furnish-room') {
      /* The dossier and the Std/Lux buttons send the room NUMBER (e.g. 105).
         Resolve it to the real room on the pictured home's own plan first:
         never furnish the wrong room, never fall back to another property,
         never charge for a preview. The shape actually pictured is the
         Explorer preview shape when one is picked, else the home's shape. */
      const picturedShape = (S.housing.properties.find(p => p.id === btn.dataset.pid) || S.housing.properties.flatMap(p => p.units || []).find(u => u.id === btn.dataset.pid))?.shape || null;
      const target = resolveFurnishTarget(S.housing.properties, btn.dataset.pid, picturedShape, btn.dataset.room);
      if (!target.ok) {
        handleActionResult({ ok: false, msg: target.msg });
        return;
      }
      const { prop, room } = target;
      const quality = btn.dataset.q || 'standard';
      const res = furnishPropertyRoom(S, prop.id, room.key, quality, { roomNo: room.no });
      if (res && res.ok) {
        /* New writes store the room NUMBER (old generic-key entries are
           migrated to their numbers, so old saves keep working). */
        prop.furnishedRooms = migrateFurnishedRoomsToNumbers(prop.furnishedRooms, prop.shape);
        res.msg = `Furnished room ${room.no} (${room.name}) in ${prop.name}!`;
        handleActionResult(res);
        return;
      }
      if (res && !res.ok && /^Need /.test(res.msg || '')) {
        /* Could not afford it: name the price, the room, and the cheapest
           real option for this room in plain words. The cheapest price
           comes from furnishingOptions — the same list the choices show —
           never a flat number. (Budget is the cheapest style, so the
           cheapest style is worked out live rather than assumed.) */
        const priceMatch = res.msg.match(/^Need (.+?) to furnish/);
        const price = priceMatch ? priceMatch[1] : '';
        const cheapest = furnishingOptions(S, prop, room.key)
          .reduce((a, b) => (!a || b.priceLocal < a.priceLocal ? b : a), null);
        if (cheapest && furnishingStyleKey(quality) !== cheapest.key) {
          res.msg = `Need ${price} to furnish room ${room.no} (${room.name}) as ${quality}. Cheapest is ${cheapest.styleName} at ${formatMoney(Math.round(cheapest.priceLocal), S.country)}, try that button for this room instead.`;
        } else {
          res.msg = `Need ${price} to furnish room ${room.no} (${room.name}).`;
        }
        handleActionResult(res);
        return;
      }
      handleActionResult(res);
      return;
    }

    if (action === 'buy-room-item') {
      handleActionResult(buyRoomItem(S, btn.dataset.pid, btn.dataset.room, btn.dataset.kind, btn.dataset.slot, btn.dataset.item));
      return;
    }
    if (action === 'repair-room-item') {
      handleActionResult(repairRoomItem(S, btn.dataset.pid, btn.dataset.room, btn.dataset.slot));
      return;
    }
    if (action === 'sell-room-item') {
      handleActionResult(sellRoomItem(S, btn.dataset.pid, btn.dataset.room, btn.dataset.slot));
      return;
    }

    /* v2.12 item 4b — a hallway / guest toilet / open void is not a room
       you furnish, but tapping it now opens its real record (number,
       name, size, floor, what it is) on the Real Estate tab instead of
       a bare info message. */
    if (action === 'room-info') {
      uiState.roomDetail = {
        key: btn.dataset.room || '',
        no: btn.dataset.no || '',
        name: btn.dataset.name || '',
        m2: Number(btn.dataset.m2 || 0),
        floor: btn.dataset.floor || ''
      };
      renderApp();
      return;
    }

    if (action === 'close-room-detail') {
      uiState.roomDetail = null;
      renderApp();
      return;
    }

    /* v2.12 item 1 — a listing the player cannot afford is a plan:
       save-for-this (whole listing price) and set-a-goal (the deposit
       that unlocks the buy) both create a staged goal in S.goals. A
       plot has no deposit, so its set-a-goal is the same full-price
       goal as save-for-this. */
    if (action === 'save-for-listing') {
      const kind = btn.dataset.kind === 'land' ? 'land' : 'compound';
      const full = Number(btn.dataset.full || 0);
      const down = Number(btn.dataset.down || 0);
      const deposit = btn.dataset.mode === 'deposit' && down > 0 && down < full;
      handleActionResult(createSaveGoal(S, {
        kind,
        refId: btn.dataset.ref || '',
        label: btn.dataset.name || (kind === 'land' ? 'this plot' : 'this home'),
        target: deposit ? down : full,
        deposit
      }));
      return;
    }

    /* v2.12 item 1 — view cheaper: only the listings whose down payment
       (compounds) or deed price (lands) fits cash + savings + loan
       capacity. A plain toggle, not a dead filter. */
    if (action === 'toggle-affordable-only') {
      uiState.reAffordableOnly = !uiState.reAffordableOnly;
      renderApp();
      return;
    }

    /* v2.12 item 1 — compare: pick up to two listings; the table above
       the catalogue shows them side by side (price, size, location,
       running costs). Picking a third drops the oldest. */
    if (action === 'compare-listing') {
      const key = `${btn.dataset.kind === 'land' ? 'land' : 'compound'}:${btn.dataset.ref || ''}`;
      const list = Array.isArray(uiState.reCompare) ? [...uiState.reCompare] : [];
      const at = list.indexOf(key);
      if (at >= 0) {
        list.splice(at, 1);
        showToast('Removed from comparison.');
      } else {
        if (list.length >= 2) {
          list.shift();
          showToast('Comparing the two latest picks. The oldest was dropped.');
        }
        list.push(key);
      }
      uiState.reCompare = list;
      renderApp();
      return;
    }

    if (action === 'clear-compare') {
      uiState.reCompare = [];
      renderApp();
      return;
    }

    if (action === 'install-upgrade') {
      handleActionResult(installPropertyUpgrade(S, btn.dataset.pid, btn.dataset.upg));
      return;
    }

    if (action === 'toggle-staff') {
      handleActionResult(toggleHouseholdStaff(S, btn.dataset.role, btn.dataset.home||null));
      return;
    }

    if (action === 'buy-land') {
      handleActionResult(purchaseLandPlot(S, btn.dataset.id));
      return;
    }

    if (action === 'dev-buy-plot') {
      const size = Number(document.getElementById('dev-size')?.value) || 0;
      const floors = Number(document.getElementById('dev-floors')?.value) || 0;
      const district = document.getElementById('dev-district')?.value || null;
      { const pd = ensurePropertyDev(S); pd.form = { ...(pd.form || {}), size, floors, district }; }
      const city = S.city || getCountry(S.country).cities[0];
      const dq = district ? developDistrictQuote(S, district, size, floors) : null;
      handleActionResult(buyPlot(S, { country: S.country, era: S.year, city, sizeSqm: size, floors, district, perPlotSqm: dq ? dq.perPlotSqm : null, kind: district ? 'apartments' : null }));
      return;
    }
    if (action === 'dev-rename-project') {
      const name = document.getElementById('dev-name-' + btn.dataset.id)?.value || '';
      handleActionResult(renameProject(S, btn.dataset.id, name));
      return;
    }
    /* v498 the construction company's own land path: buy a plot at the market price, then choose what goes on it. */
    if (action === 'cc-buy-land') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      const city = S.city || (S.country === 'egy' ? 'Alexandria' : null);
      const district = btn.dataset.district || null;
      if (!district) { showToast('That district is not on the sheet.'); return; }
      const sizeSqm = Number(btn.dataset.size) || 600;
      const floors = Number(btn.dataset.floors) || 5;
      const bought = buyPlot(S, { country: S.country, era: S.year, city, sizeSqm, floors, district, perPlotSqm: Number(btn.dataset.per) || null, payer: biz });
      handleActionResult(bought);
      return;
    }
    if (action === 'cc-build') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      const kind = btn.dataset.kind;
      const crew = (biz.construction?.crews || []).find(x => !x.projectId && !x.incomplete);
      const contractor = document.getElementById('cc-contractor')?.value || ensurePropertyDev(S).form?.contractor || 'standard';
      const res = startProject(S, btn.dataset.plot, { unitTypeId: (BUILD_KINDS.find(k => k.id === kind) || {}).unitTypeId || 'apartment', buildKind: kind, builder: { companyId: biz.id, crewId: crew ? crew.id : null }, contractor });
      handleActionResult(res);
      return;
    }
    if (action === 'dev-start') {
      const contractor = document.getElementById('dev-contractor')?.value || 'standard';
      const phase = document.getElementById('dev-phase')?.value || 'all';
      handleActionResult(startProject(S, btn.dataset.id, { unitTypeId: 'apartment', buildKind: 'apartments', contractor, phase }));
      return;
    }
    if (action === 'dev-offplan') {
      handleActionResult(sellOffPlan(S, btn.dataset.id));
      return;
    }
    if (action === 'dev-delay-pay' || action === 'dev-delay-accept') {
      handleActionResult(resolveBuildDelay(S, btn.dataset.id, action === 'dev-delay-pay' ? 'pay' : 'accept'));
      return;
    }
    /* v659 view - a closed builder's site: hand it to another property company of his, or write it off after a second tap. */
    if (DEV_CLOSED_ACTIONS.includes(action)) {
      const res = devClosedBuilderAction(S, uiState, action, btn.dataset);
      if (res.rerenderOnly) { renderApp(); return; }
      handleActionResult(res);
      return;
    }
    if (action === 'dev-start-company') {
      const contractor = document.getElementById('dev-contractor')?.value || ensurePropertyDev(S).form?.contractor || 'standard';
      const phase = document.getElementById('dev-phase')?.value || 'all';
      handleActionResult(startProject(S, btn.dataset.id, { unitTypeId: 'apartment', buildKind: 'apartments', builder: { companyId: btn.dataset.biz }, contractor, phase }));
      return;
    }
    /* v493 — the construction company's own account, staff, crews, gear and supplier. Every one of these moves money
       or people in the company's own records, never the player's cash, except the two account buttons. */
    if (action === 'cc-family-name') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      handleActionResult(correctFamilyName(S, document.getElementById('cc-family-' + biz.id)?.value || ''));
      return;
    }
    if (action === 'cc-account-in' || action === 'cc-account-out') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      const amount = Number(document.getElementById('cc-amount-' + biz.id)?.value) || 0;
      const moved = action === 'cc-account-in' ? moveIntoCompany(S, biz, amount) : moveOutOfCompany(S, biz, amount);
      /* v527 — moving money in resumes a suspended company build now: the missed instalments and the interest are taken in order */
      if (moved && moved.ok && action === 'cc-account-in') {
        const back = resumeSuspendedBuilds(S, biz).filter(x => x.res.ok);
        if (back.length) moved.msg += ' ' + back.map(x => `${x.project.name || 'The build'} is running again: ${Math.round(x.res.paid).toLocaleString('en-US')} taken for the missed instalments.`).join(' ');
      }
      handleActionResult(moved);
      return;
    }
    if (action === 'cc-hire-applicant') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      handleActionResult(hireApplicant(S, biz, btn.dataset.role, btn.dataset.applicant));
      return;
    }
    if (action === 'cc-topup') {
      /* the button does the thing it names: it works the shortfall out again when pressed and pays the arrears down,
         so pressing twice cannot pay the same debt twice */
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      handleActionResult(coverCompanyShortfall(S, biz));
      return;
    }
    if (action === 'cc-cut-wages' || action === 'cc-sell-gear' || action === 'cc-loan' || action === 'cc-close'
        || action === 'cc-list-sale' || action === 'cc-sell-company' || action === 'cc-loan-last') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      if (action === 'cc-cut-wages') handleActionResult(cutWages(S, biz, (Number(btn.dataset.percent) || 10) / 100));
      else if (action === 'cc-sell-gear') handleActionResult(sellAllGear(S, biz));
      else if (action === 'cc-loan') handleActionResult(loanCoverShortfall(S, biz));
      else if (action === 'cc-close') handleActionResult(closeCompany(S, biz));
      else if (action === 'cc-loan-last') handleActionResult(takeLastResortLoan(S, biz));
      else if (action === 'cc-list-sale') handleActionResult(listCompanyForSale(S, biz));
      else handleActionResult(sellCompany(S, biz));
      return;
    }
    if (action === 'cc-jump') {
      const el = document.getElementById(btn.dataset.target || 'cc-work');
      if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (action === 'cc-bid') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      rollTenders(S, biz);
      const discount = (Number(btn.dataset.discount) || 0) / 100;
      handleActionResult(bidTender(S, biz, btn.dataset.tender, discount));
      return;
    }
    if (action === 'cc-sell-lot') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      handleActionResult(sellGearLot(S, biz, btn.dataset.lot));
      return;
    }
    if (action === 'cc-gear-service') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      handleActionResult(repairSiteGear(S, biz, btn.dataset.lot));
      return;
    }
    if (action === 'cc-fire' || action === 'cc-crew-form' || action === 'cc-crew-disband' || action === 'cc-supplier' || action === 'cc-gear') {
      const biz = companyById(S, btn.dataset.biz);
      if (!biz) { showToast('That company is not yours.'); return; }
      ensureConstruction(S, biz);
      if (action === 'cc-fire') handleActionResult(fireSiteStaff(S, biz, btn.dataset.employee));
      else if (action === 'cc-crew-form') handleActionResult(formCrew(S, biz));
      else if (action === 'cc-crew-disband') handleActionResult(disbandCrew(S, biz, btn.dataset.crew));
      else if (action === 'cc-supplier') handleActionResult(setSupplier(S, biz, btn.dataset.supplier));
      else handleActionResult(buySiteGear(S, biz, btn.dataset.type, btn.dataset.tier || 'standard', btn.dataset.lease === '1'));
      return;
    }    if (action === 'open-company') {
      uiState.activeTab = 'work';
      uiState.workSub = 'ventures';
      uiState.bizDesk = 'owned';
      uiState.bizCompany = btn.dataset.biz;
      uiState.bizTab = btn.dataset.area || 'overview';
      renderApp();
      window.scrollTo(0, 0);
      return;
    }
    if (action === 'dev-rent') {
      handleActionResult(rentUnit(S, btn.dataset.id));
      return;
    }
    if (action === 'dev-sell') {
      handleActionResult(sellUnit(S, btn.dataset.id));
      return;
    }
    if (action === 'dev-run-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(openSupermarketBusiness(S, unit));
      return;
    }
    if (action === 'dev-online-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(launchOnline(S, unit));
      return;
    }
    if (action === 'dev-grow-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(growFloor(S, unit, btn.dataset.with));
      return;
    }
    if (action === 'dev-newfloor-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(buildNewFloor(S, unit));
      return;
    }
    if (action === 'dev-sco-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(addScoLane(S, unit));
      return;
    }
    if (action === 'dev-ads-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(setAdsLevel(S, unit, btn.dataset.level || 'off'));
      return;
    }
    if (action === 'dev-offline-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(takeOnlineDown(S, unit));
      return;
    }
    if (action === 'dev-hire-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(hireSupermarketStaff(S, unit, btn.dataset.role || ''));
      return;
    }
    if (action === 'dev-fire-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(fireSupermarketStaff(S, unit, btn.dataset.role || btn.dataset.emp || ''));
      return;
    }
    if (action === 'dev-repair-gear') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      if (!unit || !unit.business) { handleActionResult({ ok: false, msg: 'You do not run this floor.' }); return; }
      handleActionResult(repairGearLot(S, unit.business, btn.dataset.lot || '', (cost, label) => {
        if ((Number(S.money.cash) || 0) < cost) return { ok: false, msg: `Not enough cash for the service (${formatMoney(cost, unit.business.country || S.country)}).` };
        walletMove(S, -cost, label, 'business');
        return { ok: true };
      }));
      return;
    }
    if (action === 'dev-replace-gear') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      if (!unit || !unit.business) { handleActionResult({ ok: false, msg: 'You do not run this floor.' }); return; }
      handleActionResult(replaceGearLot(S, unit.business, btn.dataset.lot || '', btn.dataset.tier || 'standard', (cost, label) => {
        if ((Number(S.money.cash) || 0) < cost) return { ok: false, msg: `Not enough cash for the replacement (${formatMoney(cost, unit.business.country || S.country)}).` };
        walletMove(S, -cost, label, 'business');
        return { ok: true };
      }));
      return;
    }
    if (action === 'dev-stop-super') {
      const unit = ensurePropertyDev(S).units.find(x => x.id === btn.dataset.id);
      handleActionResult(stopRunningSupermarket(S, unit));
      return;
    }
    if (action === 'dev-rent-vacant') {
      handleActionResult(rentVacantIn(S, btn.dataset.project || ''));
      return;
    }
    if (action === 'dev-sell-vacant') {
      handleActionResult(sellVacantIn(S, btn.dataset.project || ''));
      return;
    }
    /* v531 — the spec screen: open, change a field, confirm (start or set on a build under way), cancel */
    if (action === 'open-land-spec') {
      const land = S.housing.lands.find(l => l.id === btn.dataset.lid);
      const bp = land && land.buildProject;
      const spec = bp && bp.spec ? { ...bp.spec, catalogueYear: bp.spec.catalogueYear ?? S.year } : bp ? { ...defaultSpec(), typeId: bp.typeId === 'building' ? 'apartment_building' : 'detached_villa', finishId: bp.finishId || 'standard', coverage: 60, floors: 2, catalogueYear: S.year } : { ...defaultSpec(), catalogueYear: S.year };
      uiState.landSpec = { lid: btn.dataset.lid, spec };
      renderApp();
      return;
    }
    if (action === 'land-spec-set') {
      if (uiState.landSpec) {
        const f = btn.dataset.field, v = btn.dataset.value;
        const cur = { ...uiState.landSpec.spec };
        if (f === 'liftCount') delete cur.liftCountAsked;
        if (f === 'liftRoom') delete cur.liftRoomAsked;
        const typePatch = f === 'typeId' && SPEC_TYPE_DEFAULTS[v] ? { ...SPEC_TYPE_DEFAULTS[v] } : {};
        const patch = f.startsWith('design_') ? { design: { ...(cur.design||{}), [f.slice(7)]: v } } : f === 'amenity' ? { amenities: cur.amenities?.includes(v) ? cur.amenities.filter(x=>x!==v) : [...(cur.amenities||[]), v] }
          : f.startsWith('svc_') ? { services: { ...(cur.services||{}), [f.slice(4)]: ['satellite','insulation','chute','solar','led','threePhase'].includes(f.slice(4)) ? v==='1' : v } }
          : { [f]: ['pool','lobby','doorman','letterboxes','armouredDoor','pitchedRoof','gateMotor','gatePedestrian','stepFreeEntrance','penthouse'].includes(f) ? v==='1' : ['floors', 'coverage', 'bedrooms', 'bathrooms', 'units', 'flatsPerFloor', 'liftCount', 'liftCapacity', 'liftSpeed', 'toiletsPerFloor','shops','shopFrontage','shopDepth','boundaryHeight','ceiling','lobbySize'].includes(f) ? Number(v) : v };
        const _land=S.housing.lands.find(l=>l.id===uiState.landSpec.lid); uiState.landSpec.spec = normaliseSpec({ ...cur, fresh: !_land?.buildProject, ...patch, ...typePatch }, { year: S.year, plotM2: _land?.areaM2, dimensions: _land?.dimensions });
      }
      renderApp();
      return;
    }
    if (action === 'build-route') { handleActionResult(resolveBuildFailure(S, btn.dataset.lid, btn.dataset.route)); return; }
    if (action === 'elevator-route') { handleActionResult(resolveElevator(S, btn.dataset.pid, btn.dataset.eid, btn.dataset.route)); return; }
    if (action === 'plot-history') { const r=btn.dataset.route; const spec=uiState.landSpec?.lid===btn.dataset.lid?uiState.landSpec.spec:{...defaultSpec(),catalogueYear:S.year,fresh:true}; handleActionResult(r.startsWith('permit_')?applyBuildingPermit(S,btn.dataset.lid,spec,r==='permit_facilitate'?'facilitate':r==='permit_without'?'build_without':'apply'):resolvePlotHistory(S,btn.dataset.lid,r)); return; }
    if (action === 'land-spec-cancel') { uiState.landSpec = null; renderApp(); return; }
    if (action === 'land-spec-confirm' || action === 'land-spec-confirm-loan') {
      const ls = uiState.landSpec; if (!ls) return;
      const land = S.housing.lands.find(l => l.id === ls.lid);
      const res = land && land.buildProject ? respecLandBuild(S, ls.lid, ls.spec) : startCustomConstructionOnLand(S, ls.lid, ls.spec, { requirePermit: true, ...(action === 'land-spec-confirm-loan' ? { loanYears: 15 } : {}) });
      if (res && res.ok) uiState.landSpec = null;
      handleActionResult(res);
      return;
    }

    if(action==='collect-personal-loan'){handleActionResult(settlePersonalReceivable(S,btn.dataset.id));return;}
    if(action==='write-off-tenant-debt'){handleActionResult(writeOffTenantDebt(S,btn.dataset.id));return;}
    /* v676df - A RENT DEBT IN A LIVE TENANCY CAN BE WRITTEN OFF FROM FINANCE. The card offered Write it off only when a receivable
       record already existed, and a tenancy's arrears become one only when a settled month adopts them: during an eviction, when
       nothing collects the balance and the record may not exist yet, the row printed the money with no control over it at all.
       The button now carries the property, and the record is made at the press if it is missing. */
    if(action==='write-off-rent-debt'){
      const prop=(S.housing?.properties||[]).find(p=>p.id===btn.dataset.prop);
      const t=prop&&prop.landlord&&prop.landlord.tenant;
      if(!t){handleActionResult({ok:false,msg:'That rental contract is over.'});return;}
      const owed=tenantArrearsLocal(S,prop,t);
      if(!(owed>0)){handleActionResult({ok:false,msg:'Nothing is owed on it.'});return;}
      const rec=ensureTenancyReceivable(S,prop,t,owed);
      handleActionResult(writeOffTenantDebt(S,rec.id));
      return;
    }
    if(action==='pay-player-rent-arrears'){handleActionResult(payPlayerRentArrears(S));return;}
    if(action==='debt-relief-apply'){handleActionResult(applyDebtRelief(S,btn.dataset.id));return;}
    if(action==='travel-insurance-buy'){const dr=debtReliefTravelSummary(S);handleActionResult(buyTravelInsurance(S,{tripCostLocal:dr.insurance.tripCostLocal,tier:dr.insurance.tier}));return;}
    if(action==='flight-disruption-settle'){const pd=S.travelProtection?.pendingDisruption;handleActionResult(pd?settleFlightDisruption(S,pd,btn.dataset.id):{ok:false,msg:'No disrupted flight is waiting.'});return;}
    if(action==='cure-mortgage-arrears'){handleActionResult(cureMortgageArrears(S,btn.dataset.id));return;}
    if(action==='mortgage-forbearance'){handleActionResult(agreeMortgageForbearance(S,btn.dataset.id));return;}
    if(action==='rent-arrears-plan'){handleActionResult(agreeRentArrearsPlan(S));return;}
    if(action==='apply-social-housing'){handleActionResult(applySocialHousing(S));return;}
    if(action==='accept-social-housing'){handleActionResult(acceptSocialHousing(S));return;}
    if(action==='enter-shelter'){handleActionResult(enterShelter(S));return;}
    if(action==='buy-shared-ownership'){handleActionResult(buySharedOwnership(S,btn.dataset.id,25));return;}
    if(action==='staircase-shared'){handleActionResult(staircaseSharedOwnership(S,btn.dataset.id,10));return;}
    if(action==='repair-player-rental'){handleActionResult(repairPlayerRentalDamage(S,btn.dataset.id));return;}
    if (action === 'rent-home') {
      handleActionResult(rentHousingUnit(S, btn.dataset.id));
      return;
    }

    if (action === 'fund-parent-retirement') {
      setPersonSpendPending(`fund:${btn.dataset.id}`);
      renderApp();
      return;
    }
    if (action === 'fund-parent-retirement-cancel') {
      setPersonSpendPending(null);
      renderApp();
      return;
    }
    if (action === 'fund-parent-retirement-confirm') {
      setPersonSpendPending(null);
      handleActionResult(fundParentRetirement(S, btn.dataset.id));
      return;
    }

    if (action === 'cancel-parent-retirement') {
      handleActionResult(cancelParentRetirementSupport(S, btn.dataset.id));
      return;
    }

    /* Weak30-A family money: two taps, the first names the amount or the
       signature on the button, the second does it (the retirement-pledge
       pattern). The quote is re-read at the second tap, so a price that
       moved since the card rendered is refused, never charged stale. */
    if (action === 'family-money-cancel') {
      setPersonSpendPending(null);
      renderApp();
      return;
    }
    if (action === 'family-money') {
      const op = btn.dataset.op, id = btn.dataset.id;
      const key = `fam:${op}:${id}:${btn.dataset.amt || ''}:${btn.dataset.rate || ''}:${btn.dataset.kind || ''}`;
      if (getPersonSpendPending() !== key) {
        setPersonSpendPending(key);
        renderApp();
        return;
      }
      setPersonSpendPending(null);
      const amt = Number(btn.dataset.amt || 0);
      const open = openFamilyMoneyFor(S, id);
      if (op === 'lend' || op === 'borrow')
        handleActionResult(takeFamilyLoan(S, id, op, amt, { termMonths: 12, withInterest: btn.dataset.rate === 'interest' }));
      else if (op === 'forgive') handleActionResult(open.loan ? forgiveFamilyLoan(S, open.loan.id) : { ok: false, msg: 'No open family loan to forgive.' });
      else if (op === 'ask-forgive') handleActionResult(open.loan ? askFamilyForgiveness(S, open.loan.id) : { ok: false, msg: 'No open family loan to ask about.' });
      else if (op === 'guarantee') handleActionResult(signGuarantee(S, id, btn.dataset.kind));
      else if (op === 'refuse-guarantee') handleActionResult(refuseGuarantee(S, id));
      else if (op === 'support-set') handleActionResult(setFamilySupport(S, id, amt));
      else if (op === 'support-pause') handleActionResult(pauseFamilySupport(S, id));
      else if (op === 'support-stop') handleActionResult(stopFamilySupport(S, id));
      return;
    }

    /* v619 - two taps: the first names the amount on the button, the second spends it. */
    if (action === 'buy-parents-home') {
      setPersonSpendPending(`home:${btn.dataset.id}`);
      renderApp();
      return;
    }
    if (action === 'buy-parents-home-cancel') {
      setPersonSpendPending(null);
      renderApp();
      return;
    }
    if (action === 'buy-parents-home-confirm') {
      setPersonSpendPending(null);
      handleActionResult(buyParentsHomeGift(S, btn.dataset.id));
      return;
    }
    if (action === 'cast-open') {
      uiState.activeTab = 'people';
      renderApp();
      const target = btn.dataset.id;
      setTimeout(() => { const el = document.getElementById(`person-${target}`); if (el) el.scrollIntoView({ block: 'start' }); }, 80);
      return;
    }

    if (action === 'move-into-prop') {
      handleActionResult(moveIntoOwnedProperty(S, btn.dataset.id));
      return;
    }

    if (action === 'move-out-lease-prop') {
      handleActionResult(moveOutAndLeaseProperty(S, btn.dataset.id));
      return;
    }
    if (action === 'toggle-rent-prop') {
      handleActionResult(togglePropertyRental(S, btn.dataset.id));
      return;
    }

    /* ---- FINANCE, BANKS, 3D CREDIT CARDS, GOLD VAULT, MARKETS & HAWALA ---- */
    if (action === 'set-lifestyle') {
      /* Weak15-D: only the four named standards exist. */
      if (['frugal', 'comfortable', 'generous', 'lavish'].includes(btn.dataset.mode))
        S.money.lifestyleMode = btn.dataset.mode;
      saveGameToStorage(S);
      renderApp();
      return;
    }
    if (action === 'join-leisure') {
      handleActionResult(joinLeisureSubscription(S, btn.dataset.kind,
        btn.dataset.term ? Number(btn.dataset.term) : null));
      return;
    }
    if (action === 'freeze-leisure') {
      handleActionResult(freezeLeisureSubscription(S, btn.dataset.kind, 2));
      return;
    }
    if (action === 'renew-leisure') {
      handleActionResult(renewLeisureContract(S, btn.dataset.kind));
      return;
    }
    if (action === 'switch-energy') {
      handleActionResult(switchEnergyTariff(S, btn.dataset.kind));
      return;
    }
    /* Weak37-A household admin & moving. */
    if (action === 'ha-move') { handleActionResult(registerMove(S, btn.dataset.kind)); return; }
    if (action === 'ha-move-pack') { handleActionResult(registerMove(S, btn.dataset.kind, true)); return; }
    if (action === 'ha-move-store') { handleActionResult(registerMove(S, btn.dataset.kind, false, 3)); return; }
    if (action === 'ha-update-record') { handleActionResult(updateAddressRecord(S, btn.dataset.kind)); return; }
    if (action === 'ha-redirect') { handleActionResult(startMailRedirect(S, Number(btn.dataset.kind) || 6)); return; }
    if (action === 'ha-final-meter') { handleActionResult(settleFinalMeterReading(S)); return; }
    if (action === 'ha-switch') { handleActionResult(switchHouseholdContract(S, btn.dataset.kind)); return; }
    if (action === 'ha-revert-switch') { handleActionResult(revertSwitch(S, btn.dataset.kind)); return; }
    if (action === 'ha-mobile-plan') { handleActionResult(setMobilePlan(S, btn.dataset.kind)); return; }
    if (action === 'ha-smart-meter') { handleActionResult(installSmartMeter(S)); return; }
    if (action === 'ha-prepay') { handleActionResult(convertToPrepay(S)); return; }
    if (action === 'ha-topup') { handleActionResult(topUpPrepay(S)); return; }
    if (action === 'ha-prepay-exit') { handleActionResult(convertFromPrepay(S)); return; }
    if (action === 'ha-water-meter') { handleActionResult(installWaterMeter(S)); return; }
    if (action === 'ha-tv-buy') { handleActionResult(buyTvLicence(S)); return; }
    if (action === 'ha-tv-declare') { handleActionResult(declareNoLiveTv(S)); return; }
    if (action === 'ha-tv-evade') { handleActionResult(evadeTvLicence(S)); return; }
    if (action === 'start-recovery') {
      /* Weak25-B: the button carries the printed quote; the press
         refuses if the price moved since the panel rendered. */
      handleActionResult(startRecovery(S, btn.dataset.kind,
        btn.dataset.cost === '' ? null : Number(btn.dataset.cost)));
      return;
    }
    if (action === 'cancel-leisure') {
      /* Weak15-D/16-B: a recurring membership can be cancelled; the
         charge stops from the next settlement. */
      handleActionResult(cancelLeisureSubscription(S, btn.dataset.kind));
      return;
    }

    if (action === 'set-remit') {
      S.money.remittanceMonthlyLocal = Number(btn.dataset.amt || 0);
      showToast(S.money.remittanceMonthlyLocal > 0 ? 'Monthly money to your parents updated.' : 'Monthly money home paused.');
      saveGameToStorage(S);
      renderApp();
      return;
    }

    if (action === 'switch-bank') {
      const bRow = getBanksFor(S.country, S.year).find(b => b.name === btn.dataset.name);
      if (!bRow) { showToast('That bank does not exist here in ' + S.year + '.'); return; }
      S.money.bankName = bRow.name;
      S.money.bankId = bRow.id;
      showToast(`Switched primary banking to ${S.money.bankName}.`);
      saveGameToStorage(S);
      renderApp();
      return;
    }

    if (action === 'bank-deposit') {
      const amt = Math.floor(S.money.cash * Number(btn.dataset.pct || 0.5));
      handleActionResult(depositToSavings(S, amt));
      return;
    }

    if (action === 'bank-withdraw') {
      handleActionResult(withdrawFromSavings(S, S.money.savings));
      return;
    }

    if (action === 'buy-cd') {
      const cObj = getCountry(S.country);
      const amt = eraLocalCost(cObj.monthlyBasket2026.rentStandard * 2, S.country, S.year);
      handleActionResult(buyBankCertificate(S, amt, [1, 3, 5].includes(Number(btn.dataset.term)) ? Number(btn.dataset.term) : 1));
      return;
    }

    if (action === 'take-loan') {
      handleActionResult(takePersonalLoan(S, Number(btn.dataset.amt || 0), 3));
      return;
    }

    if (action === 'student-loan-overpay') {
      handleActionResult(overpayStudentLoan(S, Number(btn.dataset.amt || 0)));
      return;
    }
    if (action === 'student-loan-idr') {
      handleActionResult(electIncomeRepayment(S));
      return;
    }

    /* v2.12 — the staff loan: the rate comes from staffLoanTerms (the
       bank's own deposit rate), so the button, the Work tab perk line
       and the booked loan all name the same number. */
    if (action === 'take-staff-loan') {
      const terms = staffLoanTerms(S);
      if (!terms.eligible) {
        handleActionResult({ ok: false, msg: 'Staff loans are only for bank staff.' });
        return;
      }
      handleActionResult(takeStaffLoan(S, Number(btn.dataset.amt || 0), 3, terms.staffRate));
      return;
    }

    if (action === 'open-card') {
      handleActionResult(openCreditCard(S, btn.dataset.id));
      return;
    }

    if (action === 'balance-transfer') {
      handleActionResult(doBalanceTransfer(S, btn.dataset.from, btn.dataset.to));
      return;
    }

    if (action === 'arrange-overdraft') {
      handleActionResult(arrangeOverdraft(S));
      return;
    }

    if (action === 'pawn-item') {
      handleActionResult(pawnItem(S, btn.dataset.id));
      return;
    }

    if (action === 'redeem-pawn') {
      handleActionResult(redeemPawn(S, btn.dataset.id));
      return;
    }

    if (action === 'settle-rto') {
      handleActionResult(settleRentToOwnEarly(S, btn.dataset.id));
      return;
    }

    if (action === 'pay-card') {
      handleActionResult(payCreditCard(S, btn.dataset.id, btn.dataset.full === '1'));
      return;
    }

    if (action === 'close-card') {
      handleActionResult(closeCreditCard(S, btn.dataset.id));
      return;
    }

    if (action === 'card-limit-request') {
      handleActionResult(requestCardLimitIncrease(S, btn.dataset.id));
      return;
    }

    if (action === 'repay-home-debt') {
      handleActionResult(repayPropertyDebtEarly(S, btn.dataset.id, btn.dataset.mode === 'all' ? null : undefined));
      return;
    }

    /* v2.12 W6: real uses for a held card. */
    if (action === 'card-limit') {
      handleActionResult(cardLimitBenefit(S, btn.dataset.id));
      return;
    }

    if (action === 'card-pay') {
      handleActionResult(payWithCard(S, btn.dataset.id, btn.dataset.item));
      return;
    }

    if (action === 'card-use-perk') {
      handleActionResult(useCardPerk(S, btn.dataset.id, btn.dataset.item));
      return;
    }

    if (action === 'buy-gold') {
      handleActionResult(buyGold21k(S, Number(btn.dataset.grams || 10)));
      return;
    }

    if (action === 'sell-gold') {
      handleActionResult(sellGold21k(S, Number(btn.dataset.grams || 10)));
      return;
    }

    if (action === 'buy-asset') {
      handleActionResult(investInMarketAsset(S, btn.dataset.id, Number(btn.dataset.amt || 0)));
      return;
    }

    if (action === 'sell-asset') {
      handleActionResult(liquidateMarketAsset(S, btn.dataset.id));
      return;
    }

    if (action === 'crypto-custody') {
      handleActionResult(moveCryptoCustody(S, btn.dataset.id));
      return;
    }

    if (action === 'donate-charity') {
      handleActionResult(donateToCharity(S, btn.dataset.id, Number(btn.dataset.amt || 0)));
      return;
    }

    if (action === 'consumer-claim') {
      handleActionResult(claimWarranty(S, btn.dataset.id, btn.dataset.remedy));
      return;
    }

    if (action === 'consumer-paid-repair') {
      handleActionResult(payForRepair(S, btn.dataset.id));
      return;
    }

    if (action === 'consumer-return') {
      handleActionResult(returnOnlinePurchase(S, btn.dataset.id));
      return;
    }

    if (action === 'consumer-dispute') {
      handleActionResult(disputeCardCharge(S, btn.dataset.id));
      return;
    }

    if (action === 'consumer-recover') {
      handleActionResult(recoverFromScam(S, btn.dataset.id));
      return;
    }

    if (action === 'consumer-freeze') {
      handleActionResult(freezeAccounts(S));
      return;
    }

    if (action === 'consumer-protect') {
      handleActionResult(buyProtection(S, btn.dataset.id));
      return;
    }

    if (action === 'digital') {
      handleActionResult(digitalAction(S, btn.dataset.sub, btn.dataset.id, btn.dataset.arg));
      return;
    }

    if (action === 'volunteer-shift') {
      handleActionResult(volunteerShift(S, btn.dataset.id));
      return;
    }

    if (action === 'found-foundation') {
      handleActionResult(foundFoundation(S, btn.dataset.id, Number(btn.dataset.amt || 0) || null));
      return;
    }

    if (action === 'foundation-add') {
      handleActionResult(addToFoundation(S, Number(btn.dataset.amt || 0)));
      return;
    }

    if (action === 'prof-cpd') {
      handleActionResult(doCpd(S, btn.dataset.id));
      return;
    }

    if (action === 'prof-renew') {
      handleActionResult(renewLicence(S));
      return;
    }

    if (action === 'prof-insurance') {
      handleActionResult(buyMalpracticeCover(S));
      return;
    }

    if (action === 'prof-reinstate') {
      handleActionResult(applyReinstatement(S));
      return;
    }
    /* Weak26-D: funeral and advance wishes. */
    if (action === 'funeral-wish') { handleActionResult(recordFuneralWish(S, btn.dataset.id, btn.dataset.tier || 'standard')); return; }
    if (action === 'funeral-plan-buy') { handleActionResult(buyPrepaidFuneralPlan(S, btn.dataset.id, btn.dataset.tier || 'standard', 36)); return; }
    if (action === 'funeral-plan-cancel') { handleActionResult(cancelPrepaidFuneralPlan(S)); return; }
    if (action === 'funeral-plot-buy') { handleActionResult(buyGravePlot(S, false)); return; }
    if (action === 'organ-donor-register') { handleActionResult(registerOrganDonor(S)); return; }
    if (action === 'organ-donor-tell') { handleActionResult(tellFamilyOrganDonor(S)); return; }
    if (action === 'organ-donor-withdraw') { handleActionResult(withdrawOrganDonor(S)); return; }
    if (action === 'advance-directive') { handleActionResult(recordAdvanceDirective(S, btn.dataset.id)); return; }
    if (action === 'funeral-arrange') { handleActionResult(arrangeFuneralFor(S, btn.dataset.id, btn.dataset.kind || 'burial', btn.dataset.tier || 'standard')); return; }
    if (action === 'bereavement-leave') { handleActionResult(claimBereavementLeave(S, btn.dataset.id)); return; }
    /* Weak37-D: death administration and bereavement residuals. */
    if (action === 'death-admin') { handleActionResult(deathAdminAction(S, btn.dataset.sub, btn.dataset.id, btn.dataset.arg)); return; }

    if (action === 'send-remittance') {
      const amt = Number(document.getElementById('remit-amount')?.value) || Number(btn.dataset.amt || 0);
      const recipientId = document.getElementById('remit-recipient')?.value || null;
      handleActionResult(sendInternationalRemittance(S, btn.dataset.ch, amt, recipientId));
      return;
    }

    /* ---- LIFESTYLE: 3D CARS, SHOPPING, HAJJ/TRAVEL, MEDICAL & COURTS ---- */
    if (action === 'get-licence') {
      handleActionResult(obtainOrRenewDrivingLicence(S));
      return;
    }

    if (action === 'pick-car-color') {
      uiState.carColorIdx = Number(btn.dataset.idx || 0);
      renderApp();
      return;
    }

    if (action === 'buy-showroom-car') {
      handleActionResult(buyShowroomCar(
        S,
        btn.dataset.id,
        uiState.carTrimId || 'base',
        Number(uiState.carColorIdx || 0),
        btn.dataset.loan === '1'
      ));
      return;
    }

    if (action === 'buy-used-car') { /* v399 - second-hand lot */
      handleActionResult(buyUsedCar(S, btn.dataset.ref, { loan: btn.dataset.loan === '1' }));
      return;
    }

    if (action === 'repair-car') {
      handleActionResult(repairCar(S, btn.dataset.id, btn.dataset.repair));
      return;
    }

    if (action === 'pay-car-insurance') {
      handleActionResult(payCarInsurance(S, btn.dataset.id));
      return;
    }

    if (action === 'pay-car-service') {
      handleActionResult(payCarService(S, btn.dataset.id));
      return;
    }

    if (action === 'renew-car-registration') {
      handleActionResult(renewCarRegistration(S, btn.dataset.id));
      return;
    }

    if (action === 'enforcement-resolve') { /* Weak32-D */
      handleActionResult(resolvePendingOffence(S, btn.dataset.choice));
      return;
    }
    if (action === 'enforcement-zone-mode') {
      handleActionResult(setZoneMode(S, btn.dataset.mode));
      return;
    }
    if (action === 'enforcement-zone-pay') {
      handleActionResult(payZoneArrears(S));
      return;
    }
    if (action === 'car-inspection') {
      handleActionResult(takeInspection(S, btn.dataset.id));
      return;
    }
    if (action === 'car-inspection-repair') {
      handleActionResult(payInspectionRepair(S, btn.dataset.id));
      return;
    }
    if (action === 'car-writeoff') {
      handleActionResult(btn.dataset.kind === 'assess'
        ? assessWriteOff(S, btn.dataset.id)
        : settleWriteOff(S, btn.dataset.id, btn.dataset.kind));
      return;
    }

    if (action === 'equity-grant') { /* Weak33-D */
      handleActionResult(acceptGrant(S));
      return;
    }
    if (action === 'equity-exercise') {
      handleActionResult(exerciseOptions(S, btn.dataset.id));
      return;
    }
    if (action === 'equity-sell') {
      handleActionResult(sellShares(S, btn.dataset.id));
      return;
    }
    if (action === 'equity-plan-join') {
      handleActionResult(joinSharePlan(S));
      return;
    }
    if (action === 'equity-plan-withdraw') {
      handleActionResult(withdrawSharePlan(S));
      return;
    }
    if (action === 'equity-eot-sell') {
      handleActionResult(sellToEmployeeTrust(S, btn.dataset.id));
      return;
    }
    if (action === 'equity-eot-stay') {
      handleActionResult(sellToEmployeeTrust(S, btn.dataset.id, { stayManager: true }));
      return;
    }
    if (action === 'equity-social-found') {
      handleActionResult(foundSocialEnterprise(S));
      return;
    }
    if (action === 'equity-trustee-join') {
      handleActionResult(becomeTrustee(S));
      return;
    }
    if (action === 'equity-trustee-resign') {
      handleActionResult(resignTrustee(S));
      return;
    }
    if (action === 'equity-coop-join') {
      handleActionResult(joinCooperative(S));
      return;
    }
    if (action === 'equity-coop-leave') {
      handleActionResult(leaveCooperative(S));
      return;
    }

    if (action === 'vc-moto-train') { /* Weak34-B */
      handleActionResult(startMotoTraining(S, btn.dataset.cat));
      return;
    }
    if (action === 'vc-moto-test') {
      handleActionResult(takeMotoTest(S));
      return;
    }
    if (action === 'vc-moto-buy') {
      handleActionResult(buyMotorcycle(S, btn.dataset.cat));
      return;
    }
    if (action === 'vc-moto-sell') {
      handleActionResult(sellMotorcycle(S));
      return;
    }
    if (action === 'vc-moto-winter') {
      handleActionResult(toggleMotoWinter(S));
      return;
    }
    if (action === 'vc-moto-pillion') {
      handleActionResult(toggleMotoPillion(S));
      return;
    }
    if (action === 'vc-classic-buy') {
      handleActionResult(buyClassic(S, btn.dataset.id, btn.dataset.storage));
      return;
    }
    if (action === 'vc-classic-restore') {
      handleActionResult(startClassicRestoration(S));
      return;
    }
    if (action === 'vc-classic-sell') {
      handleActionResult(sellClassic(S));
      return;
    }
    if (action === 'vc-company-accept') {
      const kind = btn.dataset.kind;
      handleActionResult(kind === 'petrol-noprivate'
        ? acceptCompanyCar(S, 'petrol', { privateUse: false })
        : acceptCompanyCar(S, kind));
      return;
    }
    if (action === 'vc-company-fuel') {
      handleActionResult(toggleCompanyFuelBenefit(S));
      return;
    }
    if (action === 'vc-company-end') {
      handleActionResult(endCompanyCarChoice(S));
      return;
    }
    if (action === 'vc-season-take') {
      handleActionResult(takeSeasonLoan(S));
      return;
    }
    if (action === 'vc-cycle-take') {
      handleActionResult(takeCycleScheme(S));
      return;
    }
    if (action === 'vc-transit-take') {
      handleActionResult(takeTransitPass(S));
      return;
    }
    if (action === 'vc-transit-end') {
      handleActionResult(endTransitPass(S));
      return;
    }

    if (action === 'set-transport-mode') { /* weak20-B */
      handleActionResult(setTransportMode(S, btn.dataset.mode));
      return;
    }

    if (action === 'sell-car') {
      handleActionResult(sellVehicle(S, btn.dataset.id));
      return;
    }

    if(action==='biz-product-launch'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(launchBusinessProduct(S,biz,btn.dataset.product));return;}
    if(action==='biz-improve'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(improveBusiness(S,biz,btn.dataset.kind));return;}
    if(action==='biz-international'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(openInternationalBusiness(S,biz,btn.dataset.dest));return;}
    if(action==='biz-benefit'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);const emp=biz?.staff?.find(e=>e.id===btn.dataset.staff);handleActionResult(toggleEmployeeBenefit(S,biz,emp,btn.dataset.benefit));return;}
    if(action==='biz-staff-action'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);const emp=biz?.staff?.find(e=>e.id===btn.dataset.staff);handleActionResult(manageEmployee(S,biz,emp,btn.dataset.kind));return;}
    if(action==='biz-staff-request'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);const emp=biz?.staff?.find(e=>e.id===btn.dataset.staff);handleActionResult(answerEmployeeRequest(S,biz,emp,btn.dataset.accept==='yes'));return;}
    if(action==='cc-brief'){
      const biz=companyById(S,btn.dataset.biz); if(!biz){showToast('That company is not yours.');return;}
      const num=id=>{const el=document.getElementById(id); return el?Number(el.value)||0:0;};
      const headcount={}; for(const role of SITE_ROLES) headcount[role]=num(`cc-brief-${role}-${biz.id}`);
      const res=setStaffingBrief(S,biz,{on:btn.dataset.on==='1',budgetLocal:num(`cc-brief-budget-${biz.id}`),headcount});
      handleActionResult(res); return;
    }
    if(action==='biz-sector'){uiState.bizSector=btn.dataset.sector;renderApp();return;}
    if(action==='biz-employee'){uiState.bizEmployee=btn.dataset.staff;/* v560 - the Team row's Open button used to set the selection and redraw the same screen, so it did nothing: the person's own panel lives on the Hiring and shifts desk. From the Team tab it now opens that desk on that person. */if(btn.dataset.open)uiState.bizTab='more-team';renderApp();return;}
    if(action==='input-choice'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(inputAction(S,biz,btn.dataset.kind,btn.dataset.input,btn.dataset.value));return;}
    if(action==='catalog-shelf-order'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(shelfOrder(S,biz,btn.dataset.item,Number(btn.dataset.days)||7));return;}
    if(action==='catalog-choice'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(catalogAction(S,biz,btn.dataset.kind,btn.dataset.item,btn.dataset.value));return;}
    if(action==='branch-choice'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(branchAction(S,biz,btn.dataset.kind,btn.dataset.index,btn.dataset.value));return;}if(action==='growth-choice'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(growthAction(S,biz,btn.dataset.kind,btn.dataset.value,operatingBase(S,biz)));return;}
    if(action==='operating-choice'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(operatingAction(S,biz,btn.dataset.kind,btn.dataset.value));return;}
    if(action==='company-action'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(companyAction(S,biz,btn.dataset.kind,btn.dataset.value));return;}
    if(action==='npc-company'){handleActionResult(npcCompanyAction(S,btn.dataset.person,btn.dataset.biz,btn.dataset.kind,btn.dataset.kind==='fund'?btn.closest('.npc-company-controls').querySelector('.npc-company-fund').value:btn.dataset.value));return;}
    if(action==='estate-review'){handleActionResult(estateReviewAction(S,btn.dataset.review,btn.dataset.kind));return;}
    if(action==='company-trust-plan'){handleActionResult(trustPlanAction(S,(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz),btn.dataset.person));return;}
    if(action==='company-trust-replace'){handleActionResult(replaceTrustee(S,btn.dataset.trust,btn.dataset.person));return;}
    if(action==='company-trust-fund'){handleActionResult(trustTopup(S,btn.dataset.trust));return;}
    if(action==='company-marital-agreement'){const b=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(companyAgreementAction(S,b,btn.dataset.couple,btn.dataset.rule));return;}
    if(action==='divorce-share-negotiate'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(negotiateDivorceShares(S,biz,btn.dataset.person,Number(btn.dataset.pct),btn.dataset.offer,btn.dataset.mode,Number(btn.dataset.amount)));return;}
    if(action==='divorce-share-buyout'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(buyoutDivorceShares(S,biz,btn.dataset.person,Number(btn.dataset.amount)));return;}
    if(action==='company-competition'){handleActionResult(competitionAction(S,(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz),btn.dataset.kind));return;}
    if(action==='company-compliance'){handleActionResult(complianceAction(S,(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz),btn.dataset.kind));return;}
    if(action==='company-contract'){handleActionResult(contractAction(S,(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz),btn.dataset.kind,btn.dataset.item,btn.dataset.scale));return;}
    if(action==='company-hiring'){handleActionResult(hiringAction(S,(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz),btn.dataset.kind,btn.dataset.item,btn.dataset.value));return;}
    if(action==='company-receivable'){handleActionResult(receivablesAction(S,(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz),btn.dataset.kind,btn.dataset.value));return;}
    if(action==='company-specialty'){handleActionResult(upgradeSpecialty(S,(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz)));return;}
    if(action==='company-migrate'){const b=(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz);handleActionResult(convertWithTrial(S,b));return;}
    if(action==='family-rota'){const b=(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz);handleActionResult(changeFamilyRota(S,b,btn.dataset.employee,btn.dataset.hours));return;}
    if(action==='family-share'){const b=(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz);handleActionResult(familyShareAction(S,b,btn.dataset.kind,btn.dataset.person,btn.dataset.pct,btn.dataset.amount));return;}
    if(action==='family-stake-offer'){handleActionResult(negotiateFamilyStake(S,(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz),btn.dataset.person,btn.dataset.kind,Number(btn.dataset.pct),btn.dataset.offer,Number(btn.dataset.amount)));return;}
    if(action==='company-governance'){handleActionResult(governanceAction(S,(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz),btn.dataset.kind,btn.dataset.value));return;}
    if(action==='family-council'){const b=(S.career.businesses||[]).find(x=>x.id===btn.dataset.biz);handleActionResult(governanceAction(S,b,btn.dataset.kind));return;}
    if(action==='family-manager'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(hireFamilyManager(S,biz,btn.dataset.person,btn.dataset.switch==='yes'));return;}
    if(action==='family-hire'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(hireFamily(S,biz,btn.dataset.person,btn.dataset.role,btn.dataset.switch==='yes',Number(btn.dataset.hours||40)));return;}
    if(action==='server-choice'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(serverAction(S,biz,btn.dataset.kind,btn.dataset.kind==='custom-cloud'?JSON.stringify(Object.fromEntries([...btn.closest('.custom-cloud').querySelectorAll('[data-resource]')].map(el=>[el.dataset.resource,el.value]))):btn.dataset.value,techBase(S,biz)));return;}
    if(action==='tech-action'){const biz=(S.career.businesses||[]).find(b=>b.id===btn.dataset.biz);handleActionResult(techAction(S,biz,btn.dataset.kind,btn.dataset.value));return;}
    if(action==='biz-tab'){uiState.bizTab=btn.dataset.area;if(uiState.bizView==='home'||uiState.bizView==='branch')uiState.bizView='detail';renderApp();return;}
    if(action==='biz-company'){uiState.bizCompany=btn.dataset.biz;uiState.bizTab='overview';renderApp();return;}
    /* v533 — the four business screens: list → business → branch, and back. */
    if(action==='sell-family-stake'){
      /* Slice C: sell a family/inherited stake back to its owner. One
         record removed, one ledgered payment, exactly once. */
      const owner=S.people?.[btn.dataset.owner];
      const biz=(owner?.ownedBusinesses||[]).find(b=>b&&b.id===btn.dataset.biz&&!b.dead);
      const stake=biz?playerFamilyStakes(S).find(st=>st.biz===biz&&st.owner===owner):null;
      if(!stake){showToast('That stake is no longer on the record.');renderApp();return;}
      const value=familyStakeBookValue(stake);
      /* The owner pays from money the owner actually holds: a stake is
         never sold for money minted because the owner could not pay. */
      const ownerCountry=owner.residenceCountry||S.country;
      const ownerSavingsPlayer=Math.round(convertCurrency(Math.max(0,Number(owner.career?.savingsLocal)||0),ownerCountry,S.country,S.year));
      if(value>ownerSavingsPlayer){showToast(`${owner.firstName||'The owner'} holds ${formatMoney(ownerSavingsPlayer,S.country)} and cannot pay the ${formatMoney(value,S.country)} book value of your stake today. The stake stays yours; nothing was sold.`);renderApp();return;}
      const listName=stake.source==='divorce'?'divorceCoOwners':'familyCoOwners';
      biz[listName]=(biz[listName]||[]).filter(c=>c.personId!=='player');
      biz.equityOwned=Math.min(100,(Number(biz.equityOwned)||0)+stake.percent);
      if(owner.career)owner.career.savingsLocal=Math.max(0,(Number(owner.career.savingsLocal)||0)-convertCurrency(value,S.country,ownerCountry,S.year));
      if(value>0)walletMove(S,value,`Sold your ${stake.percent}% stake in ${biz.name} to ${owner.firstName||'the owner'}`,'business');
      recordJournal(S,`You sold your ${stake.percent}% stake in ${biz.name} to ${owner.fullName||owner.firstName} for ${formatMoney(value,S.country)}. The monthly profit share from it ends.`,'business');
      showToast(`Stake sold for ${formatMoney(value,S.country)}.`);
      saveGameToStorage(S);renderApp();return;
    }
    if(action==='biz-open'){uiState.bizCompany=btn.dataset.biz;uiState.bizView='home';/* A builder opens on its site, the first thing it owns; every other business opens on its overview. */const opened=(S.career?.businesses||[]).find(b=>b&&b.id===btn.dataset.biz);uiState.bizTab=(opened&&isConstructionCompany(opened))?'more-site':'overview';renderApp();return;}
    if(action==='biz-back'){uiState.bizView='list';uiState.bizPlan=null;renderApp();return;}
    if(action==='biz-plan'){uiState.bizPlan=btn.dataset.type;uiState.bizDesk='owned';uiState.bizView='plan';renderApp();return;}
    if(action==='biz-more'){uiState.bizView='detail';renderApp();return;}
    /* v618 - the branch's own close, two taps: the first asks, the second closes it and lands on the parent business. */
    if(action==='biz-branch-close'){S.career._closeBranchConfirm=btn.dataset.biz;renderApp();return;}
    if(action==='biz-branch-close-cancel'){S.career._closeBranchConfirm=null;renderApp();return;}
    if(action==='biz-branch-close-confirm'){
      const cId=btn.dataset.biz;S.career._closeBranchConfirm=null;
      const cRes=closeBranch(S,cId);
      handleActionResult(cRes);
      if(cRes&&cRes.ok){uiState.bizBranch=null;uiState.bizView='home';renderApp();}
      return;
    }
    if(action==='biz-branch'){uiState.bizCompany=btn.dataset.biz;uiState.bizBranch=btn.dataset.branch;uiState.bizView='branch';renderApp();return;}
    if(action==='biz-desk'){uiState.bizDesk=btn.dataset.desk;renderApp();return;}
    if(action==='shop-finance'){uiState.activeTab='finance';uiState.finSub=btn.dataset.sub||'banks';renderApp();return;}
    if(action==='shop-category'){uiState.shopCat=btn.dataset.cat;uiState.shopPage=0;uiState.shopShelfStart=null;renderApp();return;}
    if(action==='shop-page'){uiState.shopPage=Math.max(0,Number(btn.dataset.page)||0);renderApp();return;}
    if(action==='car-class-pick'){uiState.carClass=btn.dataset.class||'all';uiState.carPage=0;renderApp();return;}
    if(action==='car-page'){uiState.carPage=Math.max(0,Number(btn.dataset.page)||0);renderApp();return;}
    if(action==='travel-region'){uiState.vacRegion=btn.dataset.region||'all';uiState.vacPage=0;renderApp();return;}
    if(action==='travel-page'){uiState.vacPage=Math.max(0,Number(btn.dataset.page)||0);renderApp();return;}
    if(action==='shop-open-shelf'){uiState.shopShelfStart=Number(btn.dataset.start);renderApp();return;}
    if (action === 'buy-shop-item') {
      handleActionResult(purchaseShopCatalogItem(S, btn.dataset.id, btn.dataset.pay || 'cash', {cardId:btn.dataset.cardId||null, channel:btn.dataset.channel||'store'}));
      return;
    }

    /* v2.12 W6: shop verbs 2–4 — compare, save for later, ask, remove. */
    if (action === 'compare-shop-item') {
      handleActionResult(compareShopItems(S, btn.dataset.id, btn.dataset.with || null));
      return;
    }

    if (action === 'save-shop-item') {
      handleActionResult(saveShopItemForLater(S, btn.dataset.id));
      return;
    }

    if (action === 'remove-shop-wishlist') {
      handleActionResult(removeShopWishlist(S, btn.dataset.id));
      return;
    }

    if (action === 'ask-shop-item') {
      handleActionResult(askShopkeeperAboutItem(S, btn.dataset.id));
      return;
    }

    if (action === 'sell-item') {
      handleActionResult(resellInventoryItem(S, btn.dataset.id));
      return;
    }

    if (action === 'repair-item') {
      handleActionResult(repairShopItem(S, btn.dataset.id));
      return;
    }

    if (action === 'replace-item') {
      handleActionResult(replaceShopItem(S, btn.dataset.id));
      return;
    }

    if (action === 'sell-item-parts') {
      handleActionResult(sellShopItemForParts(S, btn.dataset.id));
      return;
    }

    if (action === 'take-trip') {
      handleActionResult(takeVacationOrPilgrimage(S, btn.dataset.id));
      return;
    }

    /* v2.12 W6: plan it (creates the plan record), compare destinations. */
    if (action === 'plan-trip') {
      handleActionResult(planTrip(S, btn.dataset.id));
      return;
    }

    if (action === 'cancel-trip') {
      handleActionResult(cancelTripPlan(S, btn.dataset.id));
      return;
    }

    if (action === 'compare-trip') {
      handleActionResult(compareTrips(S, btn.dataset.id, btn.dataset.with || null));
      return;
    }

    if (action === 'visit-hospital') {
      handleActionResult(visitHospitalCheckup(S, btn.dataset.sector || 'public'));
      return;
    }

    if (action === 'treat-condition') {
      handleActionResult(runDiseaseTreatment(S, btn.dataset.id, btn.dataset.care || 'public'));
      return;
    }

    if (action === 'med-diag') {
      handleActionResult(runDiagnosticTestOrMed(S, btn.dataset.kind, btn.dataset.id));
      return;
    }

    if (action === 'elective') {
      handleActionResult(electiveAction(S, btn.dataset.kind, btn.dataset.id, { tier: btn.dataset.tier, route: btn.dataset.route, dest: btn.dataset.dest, addon: btn.dataset.addon === '1' }));
      return;
    }

    if (action === 'surgery-ivf') {
      handleActionResult(undergoSurgeryOrFertility(S, btn.dataset.kind, btn.dataset.id));
      return;
    }

    if (action === 'file-lawsuit') {
      handleActionResult(launchCivilLawsuit(S, btn.dataset.id));
      return;
    }

    if (action === 'commit-crime') {
      handleActionResult(commitRiskyCrime(S, btn.dataset.id));
      return;
    }

    /* ---- PASSPORT, GULF KAFALA, IQAMA MUMAYAZA & CHANCENKARTE ---- */
    if (action === 'renew-passport') {
      handleActionResult(renewPassport(S, btn.dataset.country || null));
      return;
    }

    if (action === 'renew-permit') {
      handleActionResult(renewCurrentPermit(S));
      return;
    }

    if (action === 'claim-asylum') {
      handleActionResult(claimAsylum(S));
      return;
    }

    if (action === 'appeal-asylum') {
      handleActionResult(appealAsylumRefusal(S));
      return;
    }

    if (action === 'voluntary-departure') {
      handleActionResult(leaveVoluntarily(S));
      return;
    }

    if (action === 'appeal-entry-ban') {
      handleActionResult(appealEntryBan(S, btn.dataset.country));
      return;
    }

    if (action === 'travel-document') {
      handleActionResult(applyTravelDocument(S));
      return;
    }

    if (action === 'apply-family-route') {
      handleActionResult(applyFamilyRoute(S));
      return;
    }

    if (action === 'apply-citizenship') {
      handleActionResult(applyCitizenship(S));
      return;
    }

    if (action === 'renounce-citizenship') {
      handleActionResult(renounceCitizenship(S, btn.dataset.country));
      return;
    }

    if (action === 'withdraw-visa') {
      handleActionResult(withdrawVisaApplication(S, btn.dataset.key));
      return;
    }

    if (action === 'return-home') {
      handleActionResult(returnToHomeCountry(S));
      return;
    }

    if (action === 'set-gulf-target') {
      uiState.gulfTarget = btn.dataset.dest || 'uae';
      renderApp();
      return;
    }

    if (action === 'apply-gulf') {
      handleActionResult(applyGulfWorkChannel(S, btn.dataset.dest, btn.dataset.channel));
      return;
    }

    if (action === 'apply-premium-res') {
      handleActionResult(applyPremiumOrGoldenResidency(S, btn.dataset.dest, btn.dataset.tier));
      return;
    }

    if (action === 'apply-chancenkarte') {
      handleActionResult(applyGermanChancenkarte(S));
      return;
    }

    if(action==='apply-overseas-scholarship'){handleActionResult(applyOverseasScholarship(S,btn.dataset.dest,btn.dataset.level));return;}
    if (action === 'apply-study-abroad') {
      handleActionResult(applyStudyAbroad(S, btn.dataset.dest, btn.dataset.major || 'cs',{uniId:btn.dataset.uni,level:btn.dataset.level,funding:btn.dataset.funding}));
      return;
    }

    if (action === 'apply-skilled-abroad') {
      handleActionResult(applyDirectSkilledVisa(S, btn.dataset.dest));
      return;
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'new-life-form') {
      e.preventDefault();
      /* v2.49 W116 — Enter inside an early-step field must advance the
         opening, never start the life before step 3 (played risk: Enter in
         the birth-year field submitted the form). */
      if ((uiState.nlStep || 1) < 3) {
        uiState.nlStep = Math.min(3, (uiState.nlStep || 1) + 1);
        renderApp();
        return;
      }
      if (nlSaveTimer) { clearTimeout(nlSaveTimer); nlSaveTimer = null; }
      const fd = new FormData(e.target);
      const country = String(fd.get('country') || 'egy');
      const birthYear = Number(fd.get('birthYear') || 1998);
      const gender = String(fd.get('gender') || 'm');
      const familyTier = String(fd.get('familyTier') || 'middle');
      const firstName = String(fd.get('firstName') || '').trim();
      const familyName = String(fd.get('familyName') || '').trim();
      const ambition = String(fd.get('ambition') || 'global_passport');
      const city = String(fd.get('city') || '').trim();
      const familyStructure = String(fd.get('familyStructure') || '').trim();
      const siblingRaw = String(fd.get('siblingCount') || 'random').trim();
      const siblingCount = ['0','1','2','3','4','5'].includes(siblingRaw) ? Number(siblingRaw) : undefined;
      const randomizeAll = String(fd.get('randomizeAll') || '') === '1';

      // The seed itself comes from one OS-entropy draw (crypto), then the
      // whole life runs on the seeded RNG from that seed — the only
      // unseeded draw in the game. The seed is stored on the save, so a
      // life is reproducible from its save file.
      /* v530: whatever is stored is copied aside before a new life can take the key; if it cannot be kept, no new life starts. */
      if (!backupCurrent(localStorage)) { showToast('Your current life could not be copied aside, so a new life was not started.'); return; }
      const seedDraw = new Uint32Array(1);
      globalThis.crypto.getRandomValues(seedDraw);
      S = createNewLifeState({
        seed: (seedDraw[0] % 900000000) + 10000,
        country,
        birthYear,
        gender,
        familyTier,
        firstName: firstName || undefined,
        familyName: familyName || undefined,
        ambition,
        city: city || undefined,
        familyStructure: familyStructure || undefined,
        siblingCount,
        randomizeAll
      });
      ensureExtendedState(S);
      uiState.showNewLifeModal = false;
      uiState.newLifeDraft = {};
      clearNewLifeDraft();
      resetLifeScopedUi(uiState);
      setPersonSpendPending(null);
      uiState.activeTab = 'life';
      uiState.nlStep = 1;
      /* v2.49 W116 — the Chapter One birth card replaces the old welcome
         toast as the first thing a new life sees (design call: one
         greeting, not two). Its words are the recorded birth journal
         entry, so no text is invented for the card. */
      uiState.chapterOne = true;
      uiState.chapterOneLife = chapterCardLifeId(S);
      saveGameToStorage(S);
      renderApp();
    }
  });

  /* Escape closes the New Life wizard and nothing else (see ui/keyboard.js):
     the wizard fills the screen, so a keyboard player needs a way out of it. */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (escapeActionFor(uiState) !== 'close-new-life') return;
    e.preventDefault();
    uiState.showNewLifeModal = false;
    saveGameToStorage(S);
    renderApp();
  });

  // v2.16 W1 — apply the saved theme to <html> at boot, before the first
  // render, so the page never flashes the wrong theme (renderApp also
  // sets it on #app on every render).
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.theme = getSavedTheme();
  }
  renderApp();
}
