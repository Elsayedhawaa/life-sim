import { queueChildhoodDecisions, restoreChildhoodScene } from '../systems/childhoodScenes.js';
import { refreshGoalsProgress, migrateGoalDoneFromStages } from '../systems/goalFacts.js';
import { setPropertyValueLocal, migrateHomeValueInPlayerMoney } from '../systems/propertyValue.js';
import { freezeLeaseRents, alignStoredRentToLease, announceHeldDeposits, snapshotTenantPay, announceTenantPayRewrite, computeMarketState } from '../systems/propertyLandlord.js';
export { refreshGoalsProgress };
import {restoreSpouseConversation,spouseConversationCurrent} from '../systems/spouseAutonomy.js';
import { discretionaryLock } from './discretionary.js';
import {restoreCourtshipScene,courtshipSceneCurrent} from '../systems/courtshipLife.js';
import{restoreAgingSignScene}from'../systems/mortalityModel.js';
import{restoreScholarshipEndedScene}from'../systems/educationFunding.js';
import{restoreBusinessFateScene}from'../systems/businessFate.js';
import { migrateBusinesses, restoreBusinessMoveScene } from '../systems/businessEngine.js';
import { repairForSaleListingPremises } from '../systems/businessAcquisitions.js';
import { backfillIdentityRecords } from '../systems/identityRecords.js';
import{restoreLandlordScene,reconcileLeaseRenewalScenes}from'../systems/propertyLandlord.js';
import{restoreInformationScene}from'../systems/completeLifeSystems.js';
import{restoreManagerQuitScene}from'../systems/businessManager.js';
import{restoreStaffQuitScene}from'../systems/businessStaff.js';
import{restoreRelocationBusinessScene,restoreMonthlyResidencyScene,restoreDeportationScene,restoreMoveHomeScene,restoreGulfOfferScene,restoreSponsorExitScene}from'../systems/visaMigrationEngine.js';
import{restoreCareerMobilityScene,restoreCareerReviewScene,restoreCareerWarningScene,restorePromotionInterviewScene}from'../systems/careerActions.js';
import{restoreDiagnosisScene,restoreBurnoutScene,restoreCriticalAdmissionScene}from'../systems/healthDirectorEngine.js';
import{restoreDebtWarningScene,buildInsolvencyScene,debtWarningTarget}from'../systems/economyEngine.js';
import{restoreCrisisWarningScene,restoreRedundancyScene,restoreJobLossReactionScene}from'../systems/careerConsequences.js';
import{restoreNpcWeddingScene,restoreFamilyBackingScene,restoreBereavementScene,restoreParentCareSupportScene,restoreGrownChildGiftScene,restoreNpcBirthScene,restoreNpcFamilyTransitionScene,restorePromiseConfrontationScene}from'../systems/soulEngine.js';
import{restoreHealthcareGraduateScene,restoreRecruitmentScene,restoreMilitaryBoardScene,restoreSeniorRungScene,militaryBoardDue}from'../systems/careerEducationEngine.js';
import{deadlineCapForAdvance,markDeadlineWarned}from'../systems/deadlineGuard.js';
import{restoreWorldNewsScene}from'../systems/worldEvents.js';
import{buildWaterDamageScene}from'../systems/homeWaterDamage.js';
import{tickPeopleAutonomy}from '../systems/peopleAutonomy.js';
/* ============================================================================
   World Life 2.0 — Adaptive Clock & Master Turn Orchestrator (gameLoop.js)
   - Ages 0–17: Yearly turns (fast childhood pacing, zero adult money clutter)
   - Ages 18+: Monthly turns (exact paychecks, bills, visas, pregnancy) +
     Smart Fast-Forward ("Advance 1 Year / Until Event") with instant pause!
   ========================================================================== */

import { chance } from './rng.js';
import { beginSkipAhead, endSkipAhead } from './skipAhead.js';
import { recordJournal, recordJournalCapped, queueScene, sceneIsTimeCritical, ambitionProgress, computeNetWorthLocal, netWorthLines, ensureExtendedState, announcePropertyReprice, announceBookValue, syncPlayerCareerMirror, liquidFundsLocal, guardStoredCountries } from './schema.js';
import { getCountry, formatMoney, setMoneyYear } from '../data/countries.js';
import { eraSalary, goldPricePerGram, priceFactor, housePriceFactor, eraLocalHouseCost, convertCurrency, hasHousePriceSeries } from '../data/economy.js';
import { NEIGHBORHOODS_BY_COUNTRY, EGY_BASE_CORRECTION, FINISHING_TIERS, setLandValueLocal } from '../data/megaRealEstate.js';
import { getHousingFor } from '../data/institutions.js';
import { countryInSentence, restorePeopleDecision, ensureSocialCast, tickNpcAutonomyYearly, maybePickDominoSoulScene, tickPendingEstates } from '../systems/soulEngine.js';
import { restoreKeysScene, restoreHomeScene, districtPpmFor } from '../systems/familyFortune.js';
import { offerJobRecordRepair, restoreJobRecordRepairScene } from '../systems/jobRecordRepair.js';
import { tickFamilyFortuneYearly, tickFamilyFortuneMonthly } from '../systems/familyFortune.js';
import { settleHouseholdMonth, settleChildAllowanceYear, tickAssetsAnnually, redenominateTurkishLiraAt2005, migrateTurLiraOldUnits } from '../systems/economyEngine.js';
import { tickProSportYear } from '../systems/proSport.js'; /* Weak31-C */
import { migrateEgyptDistrictRentV760, migratePremisesValueNative } from '../systems/businessPremises.js';
import { tickCompaniesMonthly, findOrCreateCompany } from '../systems/npcCompanies.js';
import { tickWorld } from '../systems/worldRoster.js';
import { tickHomeLandlord, restoreHomeLandlordScene } from '../systems/homeLandlord.js';
/* v2.15 W3 — social energy: the yearly childhood turn refills the budget
   (childhood has no monthly settlement to do it). */
import { restoreDriftNoticeScene, refillSocialEnergy, migrateOneReachOutMemory } from '../systems/socialEnergy.js'; /* v2.15 W3, v676bl */
import {
  restoreEducationDecision,
  tickEducationYearly,
  tickUniversityAndConscriptionMonthly,
  tickCareerMonthly
} from '../systems/careerEducationEngine.js';
import { tickVisaAndLegalMonthly } from '../systems/visaMigrationEngine.js';
import { tickCareerActionsMonthly } from '../systems/careerActions.js';
import { tickWorkplaceRightsMonthly } from '../systems/workplaceRights.js';
import { tickWorkContractsMonthly } from '../systems/workContracts.js'; /* Weak36-C */
import { tickCoParentingMonthly } from '../systems/coParenting.js'; /* Weak28-B */
import { tickMarriageAndFamilyMonthly,restoreDivorceDecision,restoreEngagementCancellationScene,restoreChildrenStanceScene,restoreBabyNamingScene,restoreAdultChildDisagreementScene,restoreNpcProposalScene,restoreWeddingCardScene } from '../systems/marriageFamilyEngine.js';
import { tickHealthAndMortalityYearly, tickClimateHealth, deliverPendingMedicalResults, pickCuratedLifeScene,restoreCuratedLifeScene, syncPrescriptionLapses, syncChronicCarePlans } from '../systems/healthDirectorEngine.js';
import { tickPreventiveMonthly } from '../systems/preventiveHealth.js'; /* Weak27-D */
import { tickElectiveMonthly } from '../systems/electiveHealth.js'; /* Weak34-C */
import { tickIpMonthly } from '../systems/intellectualProperty.js'; /* Weak28-A */
import { tickDrivingEnforcement } from '../systems/drivingEnforcement.js'; /* Weak32-D */
import { tickEquityOwnership } from '../systems/equityOwnership.js'; /* Weak33-D */
import { tickVehiclesCommute } from '../systems/vehiclesCommute.js'; /* Weak34-B */
import { tickRetireAbroadAfterSettlement } from '../systems/retirementAbroad.js'; /* Weak35-B */
import { tickPropertyChainAfterSettlement } from '../systems/propertyChain.js'; /* Weak36-D */
import { tickSchoolYouthYearly } from '../systems/schoolYouth.js'; /* Weak37-C */
import { getCurrentChapter, noteChapterChange, ambitionStatus, noteAmbitionOutcome, careerRankPct } from '../systems/storyLibrary.js';
import { tickMegaSystemsMonthly, tickLegalCases } from '../systems/completeLifeSystems.js';
import { advancePropertyDevelopment } from '../systems/propertyDev.js';
import { finalizeCompanyMonths } from '../systems/companyConstruction.js'; /* v585 - the month closes on the account */
import { tickShopWearOut, restoreShopWearScene } from '../systems/shopWearOut.js';
import { checkBusinessFate, reconcileFateCard } from '../systems/businessFate.js';
/* v2.18 W2 §3 — job loss reaches the mortgage, spouse, children and visa; crisis years warn, freeze pay and risk redundancy. */
import { checkCareerConsequences } from '../systems/careerConsequences.js';
import { noteRandomLifeEventFired, isRandomLifeSceneCurrent, restoreRandomLifeScene } from '../systems/eventEngine.js';
/* v2.15 W4 — era world events fire on the calendar tick. */
import { tickWorldEvents } from '../systems/worldEvents.js';
import { tickJail, tickLegalRecord } from '../systems/jail.js';
/* v2.15 W2 — career market monthly tick (headhunters, rivals, pension
   growth, teamwork drift). Runs on its own seeded stream, never the
   game's main stream. */
import { tickCareerMarketMonth, openRecruiterOffer, presentRecruiterOffer, restoreRecruiterOfferScene } from '../systems/careerMarket.js';
import { buildCommuteScene, buildSettleScene } from '../systems/commute.js';
import { buildBreakdownScene } from '../systems/carBreakdowns.js';
import { snapshotMajor, announceMajorChanges, tickCarCrashes, restoreMajorScene } from '../systems/majorLifeEvents.js';

import { readSave, writeSave } from './saveSafety.js';
import { recordHouseholdStatement } from '../systems/householdStatements.js';
import { closeOpenJobHistoryIfUnemployed } from '../systems/deedRecords.js';

/* A career review or warning is about one job. Once that job is gone it is a no-op that would keep blocking the turn. */
function careerSnapshotSceneStale(S,scene){
  if(scene?.careerReviewSnapshot)return !restoreCareerReviewScene(S,scene);
  if(scene?.careerWarningSnapshot)return !restoreCareerWarningScene(S,scene);
  return false;
}
/* v651 - A BUSINESS FATE CARD WITH EVERY CHOICE LOCKED IS STALE, NOT A QUESTION. durableFateScene gates each choice on the
   business, the person and the money still being what they were when the card was written; when that stops being true all
   the choices lock together, the card prints "Not available right now" on each, and Next Month stays blocked with no way
   through (audit, his save, May to July 1998). The card describes a situation that no longer holds, so it is dropped like
   any other outdated card, and the journal says so. One owner: the same sweep every other stale card goes through. */
export function fateCardHasNoWayForward(S,scene){
  if(!scene?.businessFateSnapshot||!Array.isArray(scene.choices)||!scene.choices.length)return false;
  return scene.choices.every(c=>!(c&&!c.exit&&!c.dismiss&&(typeof c.available!=='function'||c.available(S))));
}
function reconcileFateScenes(S){
  const one=sc=>{if(!sc||!sc.businessFateSnapshot)return sc;const r=reconcileFateCard(S,sc);if(!r.scene&&r.line)recordJournal(S,r.line,'life');return r.scene;};
  S.sceneQueue=(S.sceneQueue||[]).map(one).filter(Boolean);
  if(S.activeScene&&S.activeScene.businessFateSnapshot){const had=S.activeScene;S.activeScene=one(had);if(!S.activeScene)S.activeScene=null;}
}
/* v658 - THE ONE PLACE THAT DECIDES WHETHER A CARD CAN BE SHOWN. A card drawn with every choice disabled is a hard stop: the
   dock stays locked behind "Answer the decision first" and nothing in the app can clear it. Two cards for the same person
   queued in one month did exactly that (answering the first moved affection, so the second's snapshot no longer matched).
   Every path that opens a card, and the renderer itself, calls this before the card is drawn:
   1. a business fate card whose snapshot went stale is rebuilt from the life as it is now (reconcileFateCard), or dropped
      with a line that names the situation that is gone;
   2. any other open card with no enabled choice (a residency card whose permit already changed, the trainers card with
      the cash below both prices) is closed with a journal line that names the card, and the next waiting card opens.
   Dropping is the last resort and is never silent. promoteAny: also open the next queued card when it is not urgent. */
/* One close line for queue and active alike: named per card, capped
   per card kind, so repeated stale closes never read as one fixed
   sentence repeated (journal census). */
function journalStaleCardClosed(S, scene) {
  recordJournalCapped(S, 'stale_card_' + String(scene?.baseId || scene?.title || 'card').replace(/[\d(),]+/g, '#'),
    [`"${scene?.title || 'That decision'}" was closed: that situation no longer exists, so there was nothing left to decide. No choice was made.`], 'life', 1);
}
export function settleActiveScene(S, promoteAny = false) {
  if (!S) return false;
  let changed = false;
  for (let guard = 0; guard < 25; guard++) {
    reconcileFateScenes(S);
    if (dropStaleNowScenes(S)) changed = true;
    const sc = S.activeScene;
    if (sc && relationshipOrJobSceneStale(S, sc)) {
      S.activeScene = null;
      for (const x of (S.sceneQueue || [])) if (x !== sc && relationshipOrJobSceneStale(S, x)) journalStaleCardClosed(S, x);
      S.sceneQueue = (S.sceneQueue || []).filter(x => x !== sc && !relationshipOrJobSceneStale(S, x));
      journalStaleCardClosed(S, sc);
      changed = true;
      continue;
    }
    if (!sc) {
      const next = (S.sceneQueue || [])[0];
      /* STOP-CLASS self-heal: a queue waiting behind an empty active
         slot is shown, not buried. A head card from an earlier turn
         (or urgent) opens at load, render and advance; a card queued
         this same turn still waits for the month to deal it. */
      const waiting = next && (next.urgent || (Number.isFinite(next.createdTurn) && next.createdTurn < S.turn) || !Number.isFinite(next.createdTurn));
      if (next && ((changed && promoteAny) || waiting)) { S.activeScene = S.sceneQueue.shift(); changed = true; continue; }
      break;
    }
    if (!Array.isArray(sc.choices) || !sc.choices.length || sceneHasAnswerableChoice(S, sc)) break;
    S.activeScene = null;
    S.sceneQueue = (S.sceneQueue || []).filter(x => x !== sc && !(sc.baseId && x && x.baseId === sc.baseId));
    recordJournalCapped(S, 'unanswerable_' + String(sc.baseId || sc.title).replace(/[\d(),]+/g, '#') + '_' + S.year + '_' + S.month,
      [`"${sc.title}" was set aside: nothing on that card could be chosen any more. No choice was made.`], 'life', 1);
    changed = true;
  }
  /* v676t - a card that was set aside above must not free the month while a renewal is still waiting. */
  try { if (reconcileLeaseRenewalScenes(S)) changed = true; } catch (e) { console.warn('[world-life] lease renewal reconcile failed', e); }
  if (changed) { try { saveGameToStorage(S); } catch (e) { console.warn('[world-life] save after scene settle failed', e); } }
  return changed;
}
/* Cards about a marriage or a job die with that marriage or job: a
   marital-crisis or spouse-ask card after separation, a promotion or
   boss card after the job ended, and a job-loss card after new work
   started are questions about a life that is no longer there. */
export function relationshipOrJobSceneStale(S, scene) {
  const key = String(scene?.key || '');
  if (/^(marital_crisis_|household_spouse|spouse_talk_|jobloss_spouse)/.test(key)) {
    const sp = scene.speakerId ? S.people?.[scene.speakerId] : null;
    if (sp) return !sp.alive || !(S.relations?.spouseIds || []).includes(sp.id) || sp.relationshipProgress?.stage === 'separated';
    return !(S.relations?.spouseIds || []).some(id => S.people?.[id]?.alive && S.people[id].relationshipProgress?.stage !== 'separated');
  }
  /* Weak18-A: a proposal or wedding card about a named person dies with
     that courtship or engagement — it never acts on the current partner
     under the old partner's name. */
  if (/^npc_proposal_/.test(key)) return !restoreNpcProposalScene(S, scene);
  if (/^wedding_card_/.test(key)) return !restoreWeddingCardScene(S, scene);
  if (/^divorce_plan_/.test(key)) {
    const id = scene.divorcePlan?.spouseId;
    return !!id && !(S.relations?.spouseIds || []).includes(id);
  }
  if (/^(household_boss|warning_)/.test(key)) return !S.career?.employed || !S.career?.job;
  if (/^jobloss_/.test(key)) return !!S.career?.employed;
  /* STOP-CLASS stale queue: a card whose situation no longer exists is
     closed when it comes up, never held behind another blocker. */
  const ageTurns = Number.isFinite(scene?.createdTurn) ? S.turn - scene.createdTurn : 0;
  if (scene?.baseId === 'promotion_interview' || /^promotion_/.test(key)) {
    if (!S.career?.employed || !S.career?.job) return true;
    const want = String(scene.title || '').replace(/^Promotion interview,\s*/, '');
    if (want && S.career.job.title === want) return true; /* already holds the role */
    if (ageTurns > 12) return true; /* a year-old interview seat is gone */
  }
  if (scene?.baseId === 'annual_review' || /^review_/.test(key)) {
    const y = Number(scene.careerReviewSnapshot?.year) || Number((key.match(/_(\d{4})$/) || [])[1]);
    if (!S.career?.employed || !S.career?.job) return true;
    if (y && y < S.year - 1) return true; /* boss/year moved on */
  }
  if (/^npc_wedding_/.test(key)) {
    const inv = scene.weddingInvite;
    const person = inv?.personId ? S.people?.[inv.personId] : null;
    if (person && !person.alive) return true;
    if (inv && S.legal?.weddingReplies?.[inv.personId + '_' + inv.year]) return true;
    if (inv?.year && inv.year < S.year) return true; /* wedding already happened; the invitee having a spouse is the wedding itself, not staleness */
  }
  if (scene?.speakerId && /^(npc_|ask_|household_|soul_|friend_|family_)/.test(key)) {
    const sp = S.people?.[scene.speakerId];
    if (sp && !sp.alive) return true;
  }
  /* STOP fixture 2 (life 8, 2039): a 2026 commute card and a 2031
     new-baby card sat in the queue for years behind a blocked clock.
     A commute question dies with the job or once a commute is settled,
     and a year-old one is asked fresh by tickCommute if still needed;
     a baby-gift card dies once the baby is no longer a baby. Closed
     at heal, journalled, never held. */
  if (key === 'commute_choice' || scene?.baseId === 'commute_choice') {
    if (!S.career?.employed || !S.career?.job) return true;
    if (S.career.job.commute) return true; /* already settled */
    if (ageTurns > 12) return true;
    if (Number.isFinite(scene?.createdYear) && scene.createdYear < S.year - 1) return true;
  }
  if (/^npc_birth_/.test(key) || scene?.birthSnapshot) {
    const y = Number(scene.birthSnapshot?.year) || Number((key.match(/_(\d{4})$/) || [])[1]);
    if (y && y < S.year - 1) return true; /* the baby is walking by now */
    if (ageTurns > 24) return true;
  }
  if (scene?.key === 'recruiter_offer') return !openRecruiterOffer(S);
  return false;
}
/* Drop stale queued/active cards with an honest line each, then open
   the waiting head. One owner for load, render (via settle) and advance. */
export function healWaitingScenes(S, promoteHead = true) {
  if (!S || S.gameOver) return false;
  openRecruiterOffer(S); /* calendar-expired/stale offer clears, never blocks */
  discardOutdatedRandomScenes(S);
  if (!promoteHead && !S.activeScene) return false;
  return settleActiveScene(S, true);
}

/* Weak18-D — THE QUEUE MUST MAKE SENSE NOW. A card parked behind an
   eight-month bundle and a queue could surface a year later asking
   about a wedding already celebrated (or a couple since parted), a
   mobilization board the player is no longer liable for, a debt
   already paid, or job leads for a job since taken. Each snapshot
   card is revalidated against the record as it stands; a plain card
   older than eighteen months that is not urgent, recurring or a
   navigation menu has outlived its situation and expires. Dropping
   is journalled once per card kind, never silently, and never for a
   lease renewal, whose own reconcile owns it. */
export function sceneStaleNow(S, scene) {
  if (!S || !scene) return false;
  const now = (Number(S.year) || 0) * 12 + (Number(S.month) || 0);
  const key = String(scene.key || '');
  if (key.startsWith('lease_renew_') || scene.navigation === true) return false;
  if (scene.weddingInvite) {
    const inv = scene.weddingInvite;
    const person = S.people?.[inv.personId];
    const partner = S.people?.[inv.partnerId];
    if (!person?.alive || !partner?.alive) return true;
    if (S.legal?.weddingReplies?.[inv.personId + '_' + inv.year]) return true;
    const stillMarried = (person.spouseIds || []).includes(inv.partnerId) || person.spouseId === inv.partnerId;
    if (!stillMarried) return true;
    /* The gift decision belongs to the wedding season, not to a queue
       a year later: six months after the wedding month (an old invite
       with no month ages from the end of its wedding year). */
    const weddingAt = Number.isFinite(Number(inv.month))
      ? (Number(inv.year) || S.year) * 12 + Number(inv.month)
      : (Number(inv.year) || S.year) * 12 + 12;
    return now >= weddingAt + 6;
  }
  if (scene.militaryBoardSnapshot) {
    return !militaryBoardDue(S) || Number(scene.militaryBoardSnapshot.year) < S.year;
  }
  if (scene.debtWarningSnapshot) {
    const t = debtWarningTarget(S, scene.debtWarningSnapshot.key || key);
    return !t || !(t.full > 0);
  }
  if (scene.jobOfferSnapshot) {
    if (S.career?.employed || S.career?.retired) return true;
    const snapYear = Number(scene.jobOfferSnapshot.year);
    return Number.isFinite(snapYear) && S.year - snapYear > 1;
  }
  const created = Number(scene.createdAbsMonth);
  if (Number.isFinite(created) && created > 0 && !scene.urgent && !scene.recurring
      && now - created > 18) return true;
  return false;
}
function dropStaleNowScenes(S) {
  const before = (S.sceneQueue || []).length;
  S.sceneQueue = (S.sceneQueue || []).filter(scene => !sceneStaleNow(S, scene));
  let dropped = before - S.sceneQueue.length;
  if (S.activeScene && sceneStaleNow(S, S.activeScene)) { S.activeScene = null; dropped += 1; }
  if (dropped > 0) {
    recordJournalCapped(S, 'scene_stale_now', [
      'A waiting decision belonged to a situation that has passed, so it was closed. No choice was made.',
      'An old card no longer matched your life as it stands, so it was set aside.',
    ], 'life', 3);
  }
  return dropped;
}
function discardOutdatedRandomScenes(S) {
  dropStaleNowScenes(S);
  reconcileFateScenes(S);
  const kept = [];
  for (const scene of (S.sceneQueue || [])) {
    const stale = careerSnapshotSceneStale(S,scene)||relationshipOrJobSceneStale(S,scene)||fateCardHasNoWayForward(S,scene)||scene.familyBufferId||!isRandomLifeSceneCurrent(scene, S)||!courtshipSceneCurrent(S,scene)||!spouseConversationCurrent(S,scene);
    if (stale) journalStaleCardClosed(S, scene);
    else kept.push(scene);
  }
  S.sceneQueue = kept;
  if (S.activeScene && (careerSnapshotSceneStale(S,S.activeScene)||relationshipOrJobSceneStale(S,S.activeScene)||fateCardHasNoWayForward(S,S.activeScene)||S.activeScene.familyBufferId||!isRandomLifeSceneCurrent(S.activeScene, S)||!courtshipSceneCurrent(S,S.activeScene)||!spouseConversationCurrent(S,S.activeScene))) {
    const closed = S.activeScene; S.activeScene = null;
    journalStaleCardClosed(S, closed);
  }
}


export function saveGameToStorage(S) {
  try {
    /* v2.9 B8(a): the player-career mirror is re-synced at every save, so
       no persisted state ever carries a stale copy. Guarded so a mirror
       fault can never break persistence. */
    try { syncPlayerCareerMirror(S); } catch (e) { console.warn('[world-life] career mirror sync failed', e); }
    if (typeof localStorage !== 'undefined' && S) writeSave(localStorage, S); /* v530: a failed write is recorded and shown, not swallowed */
  } catch (_) {}
}

/* v2.45 — one-time save migration: property values bought under the old
   CPI-only era scaling are re-based onto the BIS house-price curve. Old
   values ≈ anchor2026 × priceFactor(now) (purchase scaling + CPI annual
   revaluation), so dividing by the CPI factor and multiplying by the house
   factor at the current year recovers the corrected value with finish,
   condition and world-event moves preserved multiplicatively. Signed
   instalment/mortgage balances scale by the same ratio so nobody ends up
   underwater because of the correction (design call, disclosed). Rents and
   rental yields stay CPI-scaled — real rents tracked consumer prices. */
function migrateV245HouseRebase(S) {
  if (!S || !S.housing || !Array.isArray(S.housing.properties)) return;
  S.migrations = S.migrations || {};
  if (S.migrations.v245HouseRebase) return;
  S.migrations.v245HouseRebase = true;
  let touched = 0;
  for (const prop of S.housing.properties) {
    const c = prop.country || S.country;
    const cpi = priceFactor(c, S.year);
    const hpi = housePriceFactor(c, S.year);
    if (!(cpi > 0) || Math.abs(hpi - cpi) / cpi < 0.02) continue;
    const ratio = hpi / cpi;
    if (Number.isFinite(prop.nativeValue) && prop.nativeValue > 0) {
      prop.nativeValue = Math.max(1, Math.round(prop.nativeValue * ratio));
      touched++;
    }
    if (Number.isFinite(prop.nativeInstallmentRemaining) && prop.nativeInstallmentRemaining > 0) {
      prop.nativeInstallmentRemaining = Math.round(prop.nativeInstallmentRemaining * ratio);
      prop.nativeMonthlyInstallment = Math.round((prop.nativeMonthlyInstallment || 0) * ratio);
    }
    setPropertyValueLocal(S, prop, { correction: true });
  }
  if (touched > 0) {
    recordJournal(S, `Market correction: historical house prices now follow real property-price history, so ${touched} owned ${touched === 1 ? 'home was' : 'homes were'} re-valued to true ${S.year} levels (mortgage balances moved with them).`, 'money');
  }
}

/* v2.45.x: one-time per-m2 rebase of OWNED homes. The first rebase put
   values on the house-price curve, but inflated catalog 2026 anchors rode
   along (a 1989 Notting Hill flat stayed ~GBP 1.37M). Basis: district
   per-m2 when the listing name names a district, else the catalog's own
   per-m2; anything with no known basis is left untouched. Mortgage
   balances scale with the value change. Runs on every save once, new
   lives included: for catalog-consistent homes the rebase is a no-op. */
function migrateV245PpmRebase(S) {
  if (!S || !S.housing || !Array.isArray(S.housing.properties)) return;
  S.migrations = S.migrations || {};
  if (S.migrations.v245PpmRebase) return;
  S.migrations.v245PpmRebase = true;
  let touched = 0;
  for (const prop of S.housing.properties) {
    const c = prop.country || S.country;
    const area = Math.max(30, Number(prop.areaM2) || 0);
    if (!area || !(Number(prop.nativeValue) > 0)) continue;
    /* v456: the district figure is passed with the catalog price so a district
       row that contradicts this home's own catalog value by more than 2x is
       refused (see districtPpmFor). No city fallback. */
    const cat = prop.catalogId ? (getHousingFor(c, S.year) || []).find(h => h.id === prop.catalogId) : null;
    let ppm = districtPpmFor(c, { name: prop.name, areaM2: area, price2026: cat && cat.price2026 });
    if (!ppm && cat && cat.price2026 && cat.areaM2) ppm = cat.price2026 / Math.max(30, cat.areaM2);
    if (!ppm) continue;
    const rebased = Math.round(eraLocalHouseCost(ppm * area, c, S.year));
    if (rebased > 0 && Math.abs(rebased - prop.nativeValue) / prop.nativeValue > 0.03) {
      const ratio = rebased / prop.nativeValue;
      prop.nativeValue = rebased;
      if (Number(prop.nativeInstallmentRemaining) > 0) {
        prop.nativeInstallmentRemaining = Math.round(prop.nativeInstallmentRemaining * ratio);
        prop.nativeMonthlyInstallment = Math.round((prop.nativeMonthlyInstallment || 0) * ratio);
      }
      setPropertyValueLocal(S, prop, { correction: true });
      touched++;
    }
  }
  if (touched > 0) {
    recordJournal(S, `Market correction: ${touched} owned ${touched === 1 ? 'home was' : 'homes were'} re-valued at real ${S.year} district per-m2 prices (mortgage balances moved with them).`, 'money');
  }
}

/* era-c1 0058 - ONE ENTRY FOR ONE CORRECTION. Two things were wrong with an Egyptian home and both are fixed in the same
   load: the base price was about twice what the home sold for, and the value grew on consumer prices while the market line
   beside it read house prices. The player sees one entry, not two: the home, what it was worth, what it is worth now, why,
   and that no debt was forgiven. The "was" figure is the stored value divided by the base correction when that correction
   has not been applied to this save yet, and the stored value itself when it has, so the number he reads is the number that
   was on his screen before this load in both cases. */
function sayCorrection(S, prop, c, before, after) {
  /* THE FIGURE HE READS IS THE FIGURE HIS CARD SHOWED. The entry names valueInPlayerMoney, the field the card prints, not the
     internal nativeValue, so it cannot tell him his home was worth a number his own screen never showed. */
  const cardWas = Number(prop.correctionCardBefore) > 0 ? Number(prop.correctionCardBefore) : 0;
  const baseApplied = !(S.migrations && S.migrations.egyBaseCorrection === true && S.migrations.egyCorrectionSaid !== false);
  const was = cardWas > 0 ? Math.round(cardWas) : Math.round(before / (baseApplied ? EGY_BASE_CORRECTION : 1));
  const debt = Number(prop.nativeRemaining) > 0 || Number(prop.nativeMonthlyInst) > 0 || Number(prop.nativeInstallmentRemaining) > 0
    ? ' The balance against it moved by the same ratio, so nothing is forgiven and the monthly payment falls with it.' : '';
  /* A SAVE THAT ALREADY CARRIES A CORRECTION LINE IS TOLD ITS LINE IS REPLACED, NOT LEFT WITH TWO. 0055 is published and
     live, so a journal can hold a line giving the old corrected figure. The new entry says the work has been done again
     from the price the home is listed at, which is what happened, rather than reading as a second correction. */
  const replaced = S.migrations && S.migrations.egyCorrectionReplaces === true;
  recordJournal(S, `Market correction: ${prop.name || 'your home'} was worth ${formatMoney(was, c)} and is now ${formatMoney(after, c)}. Its value had been worked out from the wrong price for the home and grown with consumer prices instead of the series this country's house prices use.${replaced ? ' This entry replaces the correction line this journal already carried for this home: the figure has been worked out again from the price the home is listed at, not corrected a second time.' : ''}${debt}`, 'money');
  S.migrations.egyCorrectionSaid = true;
  delete prop.correctionCardBefore;
}

/* The market cycle index for a country in a year: the series the landlord panel already reads. */
function marketIndexAt(countryId, year) {
  return computeMarketState({ year }, countryId).priceIndex;
}

/* era-c1 0057 - ONE SERIES PER COUNTRY, USED EVERYWHERE. Egyptian homes used to grow on consumer prices while the
   landlord panel's market line read the market cycle, so the card could show a 12.15% gain on a home on a screen whose
   own market line said house prices were strong. economyEngine.housePriceGrowth now gives each country one series, and
   this pass moves a home that already grew on the old one onto the new one.
   The ratio is (new series now / new series at valueYear) over (old series now / old series at valueYear), so every
   other multiplier on the home (finish, condition, upgrades, the cycle) is preserved.
   THE EGYPTIAN PATH IS A PROXY: neither the market cycle nor the consumer path was found in a source for Egypt, so
   nothing here is measured. The comment in economyEngine says so as well. */
export function migrateEgyptMarketSeries(S) {
  if (!S || !S.housing || !Array.isArray(S.housing.properties)) return false;
  S.migrations = S.migrations || {};
  if (S.migrations.egyMarketSeries) return false;
  S.migrations.egyMarketSeries = true;
  let moved = 0;
  if (S.migrations.egyCorrectionSaid === true) S.migrations.egyCorrectionReplaces = true;
  for (const prop of S.housing.properties) {
    const c = prop.country || S.country;
    if (hasHousePriceSeries(c)) continue;
    /* THE STORED VALUE IS PUT BACK ON THE CATALOGUE, WHICH IS THE ONLY SOURCED FIGURE THIS HOME HAS. A save that grew on
       consumer prices from a valueYear carries the wrong path compounded in, and 0055 then scaled a figure that was
       already off its own basis, so his card read 1.64x the catalogue for the same row and year. Re-reading the listing
       sets an absolute value rather than multiplying the stored one, so the pass cannot compound and running it twice is
       the same as running it once. The catalogue constant itself is not touched: at 0.5016 the Katameya row already sits
       inside its own 1994 tag. */
    {
      const area = Math.max(30, Number(prop.areaM2) || 0);
      const cat = prop.catalogId ? (getHousingFor(c, S.year) || []).find((h) => h.id === prop.catalogId) : null;
      let ppm = area ? districtPpmFor(c, { name: prop.name, areaM2: area, price2026: cat && cat.price2026 }) : 0;
      if (!ppm && cat && cat.price2026 && cat.areaM2) ppm = cat.price2026 / Math.max(30, cat.areaM2);
      /* THE CATALOGUE'S OWN FINISHING MULTIPLIER, NOT ONE OF MINE. The build path prices a home as base per-m2 x area x
         the finish tier's costMult (views.js), so a super_lux villa is 1.18x the shell. Reading the same tier here keeps
         one home from being priced two ways. */
      const finish = (FINISHING_TIERS || []).find((t) => t.id === (prop.finishing || 'standard'));
      const finishMult = Number(finish && finish.costMult) > 0 ? Number(finish.costMult) : 1;
      const rebased = ppm && area ? Math.round(eraLocalHouseCost(ppm * area, c, S.year) * finishMult) : 0;
      if (rebased > 0 && Number(prop.nativeValue) > 0) {
        const before = Number(prop.nativeValue);
        if (!Number.isFinite(prop.correctionCardBefore)) prop.correctionCardBefore = Number(prop.valueInPlayerMoney) || 0;
        const ratio = rebased / before;
        prop.nativeValue = rebased;
        /* THE FIGURE IS NOW IN THIS YEAR'S MONEY, SO THE HOME STOPS GROWING FROM ITS OLD valueYear. Without this the card
           re-grew the new figure from 1996 to 1998 on top and printed 4,147,469 against a stored 3,698,049: the same
           two-series mismatch that made his card disagree with its own catalogue. */
        prop.valueYear = Number(S.year) || prop.valueYear;
        for (const f of ['nativeInstallmentRemaining', 'nativeMonthlyInst', 'nativeMonthlyInstallment']) {
          if (Number.isFinite(prop[f]) && prop[f] > 0) prop[f] = Math.max(1, Math.round(prop[f] * ratio));
        }
        if (Number.isFinite(prop.nativeRemaining) && prop.nativeRemaining > 0) prop.nativeRemaining = Math.round(prop.nativeRemaining * ratio);
        setPropertyValueLocal(S, prop);
        sayCorrection(S, prop, c, before, Number(prop.valueInPlayerMoney) || rebased);
        moved++;
        continue;
      }
    }
    const from = Math.max(1, Number(prop.valueYear) || S.year);
    const now = Number(S.year) || from;
    const oldRatio = housePriceFactor(c, now) / Math.max(1e-9, housePriceFactor(c, from));
    const newRatio = marketIndexAt(c, now) / Math.max(1e-9, marketIndexAt(c, from));
    const ratio = now === from ? 1 : newRatio / Math.max(1e-9, oldRatio);
    const before = Number(prop.nativeValue) || 0;
    if (!(before > 0)) continue;
    if (Math.abs(ratio - 1) < 0.001) { setPropertyValueLocal(S, prop); sayCorrection(S, prop, c, before, Number(prop.valueInPlayerMoney) || before); moved++; continue; }
    prop.nativeValue = Math.max(1, Math.round(before * ratio));
    setPropertyValueLocal(S, prop);
    sayCorrection(S, prop, c, before, Number(prop.valueInPlayerMoney) || prop.nativeValue);
    moved++;
  }
  return moved > 0;
}

/* era-c1 0055 - THE EGYPTIAN CATALOGUE WAS PRICED AT ABOUT TWICE WHAT THE HOMES SOLD FOR. See EGY_BASE_CORRECTION in
   megaRealEstate.js for the derivation. A save that bought an Egyptian home or plot before this commit carries the old,
   inflated value, so the stored value is corrected once by the same constant and the instalment and mortgage balances
   move with it.
   BOTH SIDES MOVE BECAUSE THIS IS A CORRECTION OF A MODELLING ERROR, NOT A MARKET MOVE. The debt was sized against an
   inflated asset, so halving the house and leaving the balance alone would hand the player a mortgage that no longer
   matches the house. It is not debt forgiveness and must not be read as one: the monthly instalment falls by the same
   ratio, so the obligation in real terms is unchanged.
   The journal says it once, in the same shape as the ppm rebase line, so a one-time drop reads as a fixed error rather
   than as the market moving against him.
   ORDER MATTERS: this runs BEFORE migrateV245PpmRebase. A save that has not had the ppm rebase yet does not need this
   pass at all, because the ppm rebase re-reads the corrected catalogue and would otherwise be corrected twice. */
export function migrateEgyptBaseCorrection(S) {
  if (!S || !S.housing) return false;
  S.migrations = S.migrations || {};
  if (S.migrations.egyBaseCorrection) return false;
  /* THE FLAG IS SET ONLY WHEN THE PASS ACTUALLY RUNS. Setting it before the ppm-rebase check marked a save as corrected
     without correcting it, and there was then nothing left to correct it later. */
  if (!S.migrations.v245PpmRebase) return false;
  S.migrations.egyBaseCorrection = true;
  let touched = 0;
  const scale = (o) => {
    let debtMoved = false;
    if (Number.isFinite(o.nativeValue) && o.nativeValue > 0) o.nativeValue = Math.max(1, Math.round(o.nativeValue * EGY_BASE_CORRECTION));
    for (const f of ['nativeInstallmentRemaining', 'nativeMonthlyInst', 'nativeMonthlyInstallment']) {
      if (Number.isFinite(o[f]) && o[f] > 0) { o[f] = Math.max(1, Math.round(o[f] * EGY_BASE_CORRECTION)); debtMoved = true; }
    }
    if (Number.isFinite(o.nativeRemaining) && o.nativeRemaining > 0) { o.nativeRemaining = Math.round(o.nativeRemaining * EGY_BASE_CORRECTION); debtMoved = true; }
    return debtMoved;
  };
  /* THE LINE NAMES THE HOME AND BOTH FIGURES, AND NEVER A TOTAL. A journal entry that recited his net worth would invite
     him to audit arithmetic in a log he cannot check, and net worth is a screen, not an entry. One line per property, so
     a save with two Egyptian homes can see which one moved and by how much. */
  const say = (what, c, before, after, debtMoved) => {
    recordJournal(S, `Market correction: ${what} was valued at ${formatMoney(before, c)} because its value was being worked out with consumer prices instead of house prices. It is now ${formatMoney(after, c)}, which is what it is worth in ${S.year} money.${debtMoved ? ' The balance against it moved by the same ratio, so nothing is forgiven and the monthly payment falls with it.' : ''}`, 'money');
  };
  for (const prop of Array.isArray(S.housing.properties) ? S.housing.properties : []) {
    const c = prop.country || S.country;
    if (c !== 'egy') continue;
    const before = Number(prop.nativeValue) || 0;
    if (!Number.isFinite(prop.correctionCardBefore)) prop.correctionCardBefore = Number(prop.valueInPlayerMoney) || 0;
    const debtMoved = scale(prop);
    setPropertyValueLocal(S, prop);
    touched++;
    /* era-c1 0058: the entry is written by migrateEgyptMarketSeries, once, covering both corrections. Two entries for one
       correction read like the game thrashing at itself, and the series pass always runs after this one in the same load. */
    if (before > 0 && prop.nativeValue !== before) S.migrations.egyCorrectionSaid = false;
  }
  for (const land of Array.isArray(S.housing.lands) ? S.housing.lands : []) {
    const c = land.country || S.country;
    if (c !== 'egy') continue;
    scale(land);
    touched++;
  }
  return touched > 0;
}

/* v675 - THE DEED AND THE PAGE ARE THE SAME NUMBER, ONCE. Land is the one holding whose value is a pure function of the
   catalogue, so a save that stored a stale figure had no mechanism to correct itself: his 5th Settlement plot held
   881,225 EGP while every screen read 462,480, and a catalogue edit would have moved his net worth with no write and no
   journal line. This runs once per save and writes the writer's own answer over the stored field. No journal line: nothing
   he can see changes, and the journal exists to explain a move a player notices. */
export function migrateV675LandAlignment(S) { /* exported so the alignment can be tested directly */
  if (!S || !S.housing || !Array.isArray(S.housing.lands)) return 0;
  S.migrations = S.migrations || {};
  if (S.migrations.v675LandAlignment) return 0;
  S.migrations.v675LandAlignment = true;
  /* The alignment does not read the stored field to compare: the writer is the only reader of a plot's saved value, so
     nothing here looks at it. */
  for (const land of S.housing.lands) {
    if (!land || typeof land !== 'object') continue;
    setLandValueLocal(S, land);
  }
}

/* v2.45.x — saves that already hold the family company post were hired with a
   generated manager NPC as boss, so work events (and the old generic dismissal
   cards) named a stranger inside the family's own firm. Repoint the boss to a
   living parent, matching what resolvePlace now does at hire. Runs once per
   save; a post whose boss is already a parent is untouched. */
function migrateV245FamilyBoss(S) {
  if (!S || !S.career?.job) return;
  const famCo = S.familyFortune?.company?.name;
  const isFamPost = S.career.job.id === 'family_company_post' || (!!famCo && S.career.job.employer === famCo);
  if (!isFamPost) return;
  S.migrations = S.migrations || {};
  if (S.migrations.v245FamilyBoss) return;
  S.migrations.v245FamilyBoss = true;
  S.career.job.id = 'family_company_post'; /* old saves lost the marker at hire */
  const dad = S.people?.[S.relations?.fatherId], mom = S.people?.[S.relations?.motherId];
  const owner = (dad?.alive && dad) || (mom?.alive && mom) || null;
  if (owner && S.career.job.bossId !== owner.id) {
    S.career.job.bossId = owner.id;
    recordJournal(S, `At ${S.career.job.employer || 'the family company'}, ${owner.firstName} is the one you answer to. It is the family firm.`, 'family');
  }
}

/* v2.47 — link an existing job to its persistent company (npcCompanies.js).
   Old saves hold only the employer NAME; the roster entry is found or
   created from it. The family company post is not a roster firm. */
function migrateV247Companies(S) {
  if (!S || !S.career?.job) return;
  S.migrations = S.migrations || {};
  if (S.migrations.v247Companies) return;
  S.migrations.v247Companies = true;
  const job = S.career.job;
  if (job.companyId || job.id === 'family_company_post' || !job.employer) return;
  const c = findOrCreateCompany(S, job.employer, job.track);
  if (c) job.companyId = c.id;
}

export function loadGameFromStorage() {
  if (typeof localStorage === 'undefined') return null;
  /* v530: readSave keeps the stored text and says why when a life cannot be opened, instead of returning null silently */
  return readSave(localStorage, parsed => {
    {
      /* v627 - A COUNTRY CODE THE GAME CANNOT PRICE IS REPAIRED HERE, BEFORE ANY SETTLEMENT SEES IT - AND BEFORE
         ensureExtendedState, which seeds the world from the player's country. With the guard after it, one bad top-level
         code had already been copied into the school and the bank by the seeding, so the walk found three fields holding
         it and honestly reported three repairs. Checked first, the seeding never sees a code that cannot be priced. */
      const countriesRepaired = guardStoredCountries(parsed);
      /* A tenant's stored pay is read before the load repairs it, so the diary can say the old figure. */
      const tenantPayBefore = snapshotTenantPay(parsed);
      ensureExtendedState(parsed, { deferNotice: true });
      /* v766 - THE BUSINESSES FOR SALE STAND IN THEIR OWN CITIES. A save written while every listing shared one shop is repaired
         here, once: the offers and their asks are the sellers' and do not move, only where each business trades and its rent. */
      let listingsPlaced = 0;
      try { listingsPlaced = repairForSaleListingPremises(parsed); } catch (e) { console.warn('[world-life] for-sale premises repair failed; list opens as saved', e); }
      /* v561 - A REPAIRED SAVE IS WRITTEN BACK. Loading repairs a business in memory: a home or a store becomes a real
         unit with a rent, a branch whose parent is gone goes back to the business it belongs to, and the stored manager
         record takes the roster row's name and wage. Without writing it back, the file on the device kept the home
         business and the ghost manager, and any build without the repair would open it that way again. The repair is
         written the moment the save is read. */
      try {
        delete parsed.businessRepairPending;
        migrateBusinesses(parsed);
        /* v766 - a premises value written before the split moves to the name that says whose money it is. */
        let premisesValuesMoved = 0;
        try { premisesValuesMoved = migratePremisesValueNative(parsed); } catch (e) { console.warn('[world-life] premises value migration failed; record keeps its old field for one load', e); }
        /* v766 - a home's value moves to the name that says whose money it is; the figure does not change basis. */
        let homesValuesMoved = 0;
        try { homesValuesMoved = migrateHomeValueInPlayerMoney(parsed); } catch (e) { console.warn('[world-life] home value migration failed; record keeps its old field for one load', e); }
        /* v624 - THE PLAYER'S OWN NUMBERS AND CHOICES ARE WRITTEN ONCE, THEN PRINTED FROM THE RECORD. The licence number,
           the passport number, the birthplace and the face were all being derived in the renderers, so nothing carried
           them and two screens could disagree. The backfill fills only what a record lacks and the save is written back,
           so the documents keep reading exactly what they read before. */
        const identityFilled = backfillIdentityRecords(parsed);
        /* The repairs are done: say the revaluation now, from the finished state, and write it with the save. */
        /* THE EGYPTIAN CORRECTIONS RUN BEFORE THE ONE WRITE ON THIS PATH. They used to run in the migration block below,
           which is after writeSave, so the scaled value, the flag and the journal line lived in memory for one session and
           were thrown away: the card moved, the stored save did not, and the player got no entry at all. */
        const egyBaseMoved = migrateEgyptBaseCorrection(parsed);
        /* era-c1 0057 runs before the revaluation notice, so the figure the notice prints is the figure the header will show. */
        const egySeriesMoved = migrateEgyptMarketSeries(parsed);
        const announced = announcePropertyReprice(parsed); announceBookValue(parsed);
        /* A let home whose lease carries no signed rent takes the rent it pays today, silently: it moves no figure. */
        const leasesFrozen = freezeLeaseRents(parsed);
        try { alignStoredRentToLease(parsed); } catch (e) { console.warn('[world-life] stored rent alignment failed', e); }
        /* Held tenant deposits became a liability: the headline drops on an old save, so the diary says why, once. */
        const depositsSaid = announceHeldDeposits(parsed);
        const payRewritten = announceTenantPayRewrite(parsed, tenantPayBefore);
        /* A done flag no stage backs is cleared once, and said once, with the Legacy Score before and after. */
        const goalsFixed = migrateGoalDoneFromStages(parsed);
        /* v676bl - the reach-out memories a save already carried twice are merged once, here, before the save is written back. */
        const memoriesMerged = migrateOneReachOutMemory(parsed);
        if (parsed.businessRepairPending || identityFilled || countriesRepaired > 0 || announced || goalsFixed || leasesFrozen || depositsSaid || payRewritten || egyBaseMoved || egySeriesMoved || memoriesMerged || listingsPlaced > 0 || premisesValuesMoved > 0 || homesValuesMoved > 0) { delete parsed.businessRepairPending; writeSave(localStorage, parsed); }
      } catch (_) { try { announcePropertyReprice(parsed); announceBookValue(parsed); } catch (__) {} }
      const restore = scene => {
        if (!scene || scene.familyBufferId) return null;
        if(!scene.eventId&&scene.key==='formal_bankruptcy_filing')return parsed.money.cash<0&&parsed.year>parsed.money.bankruptUntilYear?buildInsolvencyScene(parsed):null;
        if (!scene.eventId && scene.key === 'car_breakdown') return buildBreakdownScene(parsed, scene.carId);
        if (!scene.eventId && scene.key === 'settle_choice') return buildSettleScene(parsed);
        if (!scene.eventId && scene.key === 'commute_choice') return parsed.career?.job && !parsed.career.job.commute ? buildCommuteScene(parsed) : null; /* v393: a saved commute question is rebuilt from the life, like the other keyed scenes */
        if (!scene.eventId&&scene.key==='st_upstairs_pipe_leak')return buildWaterDamageScene(parsed);
        if (!scene.eventId) return restoreChildhoodScene(parsed,scene) || restoreKeysScene(parsed,scene) || restoreBusinessMoveScene(parsed,scene) || restoreHomeScene(parsed,scene) || restoreJobRecordRepairScene(parsed,scene) || restoreScholarshipEndedScene(parsed,scene) || restoreAgingSignScene(parsed,scene) || restorePromotionInterviewScene(parsed,scene) || restoreSeniorRungScene(parsed,scene) || restoreMajorScene(parsed,scene) || restoreSpouseConversation(parsed,scene) || restoreCourtshipScene(parsed,scene) || restoreEngagementCancellationScene(parsed,scene) || restoreNpcProposalScene(parsed,scene) || restoreWeddingCardScene(parsed,scene) || restoreChildrenStanceScene(parsed,scene) || restoreAdultChildDisagreementScene(parsed,scene) || restoreBusinessFateScene(parsed,scene) || restoreLandlordScene(parsed,scene) || restoreHomeLandlordScene(parsed,scene) || restoreManagerQuitScene(parsed,scene) || restoreStaffQuitScene(parsed,scene) || restoreInformationScene(parsed,scene) || restoreHealthcareGraduateScene(parsed,scene) || restoreMilitaryBoardScene(parsed,scene) || restoreRelocationBusinessScene(parsed,scene) || restoreMonthlyResidencyScene(parsed,scene) || restoreBabyNamingScene(parsed,scene) || restoreDeportationScene(parsed,scene) || restoreMoveHomeScene(parsed,scene) || restoreGulfOfferScene(parsed,scene) || restoreSponsorExitScene(parsed,scene) || restoreDebtWarningScene(parsed,scene) || restoreCareerMobilityScene(parsed,scene) || restoreDiagnosisScene(parsed,scene) || restoreJobLossReactionScene(parsed,scene) || restoreRedundancyScene(parsed,scene) || restorePromiseConfrontationScene(parsed,scene) || restoreNpcFamilyTransitionScene(parsed,scene) || restoreNpcBirthScene(parsed,scene) || restoreGrownChildGiftScene(parsed,scene) || restoreParentCareSupportScene(parsed,scene) || restoreBereavementScene(parsed,scene) || restoreCareerWarningScene(parsed,scene) || restoreCareerReviewScene(parsed,scene) || restoreFamilyBackingScene(parsed,scene) || restoreCriticalAdmissionScene(parsed,scene) || restoreBurnoutScene(parsed,scene) || restoreCrisisWarningScene(parsed,scene) || restoreNpcWeddingScene(parsed,scene) || restoreRecruiterOfferScene(parsed,scene) || restoreRecruitmentScene(parsed,scene) || restoreWorldNewsScene(parsed,scene) || restoreCuratedLifeScene(parsed,scene) || restoreDivorceDecision(parsed,scene) || restoreEducationDecision(parsed, scene) || restoreDriftNoticeScene(parsed, scene) || restorePeopleDecision(parsed, scene) || restoreShopWearScene(parsed, scene) || (scene.choices?.every(choice => typeof choice.effect === 'function') ? scene : null);
        return restoreRandomLifeScene(parsed, scene);
      };
      migrateV245HouseRebase(parsed);
      migrateTurLiraOldUnits(parsed); /* pre-2005 Turkish saves re-expressed in old lira */
      migrateEgyptDistrictRentV760(parsed); /* v760: Egyptian leases priced by the withdrawn district index re-priced to the city rate, once, in the journal */
      migrateV245PpmRebase(parsed);
      migrateV675LandAlignment(parsed);
      migrateV245FamilyBoss(parsed);
      migrateV247Companies(parsed);
      const pending = parsed.activeScene;
      /* v599 - A CARD THAT CANNOT BE ANSWERED IS NOT A CARD. A stored scene whose choices lost their effects when it was
         written cannot be played, and leaving it up blocks every future month. It is dropped on load instead; the world it
         describes has already been applied, so nothing is lost and no choice is made for the player. */
      const playable = sc => !!sc && Array.isArray(sc.choices) && sc.choices.length > 0
        && sc.choices.some(c => c && (typeof c.effect === 'function' || c.exit || c.dismiss));
      parsed.activeScene = restore(pending);
      if (parsed.activeScene && !playable(parsed.activeScene)) parsed.activeScene = null;
      parsed.sceneQueue = (parsed.sceneQueue || []).map(restore).filter(sc => sc && playable(sc));
      if (pending && !parsed.activeScene && !parsed.fateNamedDrop) {
        recordJournal(parsed, 'A choice you had put off no longer fitted your life, and it was dropped.', 'life');
      }
      delete parsed.fateNamedDrop;
      /* v676t - A STANDING RENEWAL IS A DECISION, SO IT COMES BACK WITH THE SAVE. A lease card that did not survive the load
         used to leave renewalOffered true with no card anywhere: his save carried two of those for months. The card is rebuilt
         from the life here, so the month cannot be advanced past a renewal the player has not answered. */
      try { reconcileLeaseRenewalScenes(parsed); } catch (e) { console.warn('[world-life] lease renewal restore failed', e); }
      /* STOP-CLASS: a loaded save never sits with cards queued behind
         an empty slot, and stale cards close on load. */
      try { healWaitingScenes(parsed); } catch (e) { console.warn('[world-life] waiting-scene heal failed', e); }
      return parsed;
    }
  });
}

/* v2.13 Worker 4 — REAL net-worth history, going forward only.
   One snapshot per game year, computed with computeNetWorthLocal — the SAME
   function the Finance tab and HUD already use to show net worth, so the
   chart can never disagree with the number on screen. Seeded empty for old
   saves (S.financeHistory is created here on first call); earlier years are
   NEVER backfilled — the chart says plainly where recording started.
   v2.18 W3 — recorded from the yearly advance (advanceSingleTurn), NOT
   from the render. The function is idempotent per year (a second call in
   the same year is a no-op), so the two render call sites (renderApp,
   renderFinanceTabHtml) stay as a safety net for years reached without an
   advance, but the advance is now the one place a new year's snapshot is
   first written — at the end of the turn, after that year's settlement,
   so the value is exactly the number Finance shows. Existing snapshots
   are never rewritten, so chart values cannot change. */
export function recordFinanceHistorySnapshot(S) {
  if (!S) return null;
  if (!Array.isArray(S.financeHistory)) S.financeHistory = [];
  const year = Number(S.year) || 0;
  const existing = S.financeHistory.find(h => h && Number(h.year) === year);
  if (existing) return existing;
  const snap = {
    year,
    month: Number(S.month) || 0,
    age: S.player ? Number(S.player.age) || 0 : 0,
    netWorth: computeNetWorthLocal(S),
    currency: getCountry(S.country).currency
  };
  S.financeHistory.push(snap);
  S.financeHistory.sort((a, b) => Number(a.year) - Number(b.year));
  return snap;
}

/* Evaluate starter & ambition goals cleanly on every turn */

function emitHistoricalHeadlineIfAny(S) {
  if ((S.player?.age || 0) < 10) return; /* no world news written to a baby */
  const cObj = getCountry(S.country);
  const line = cObj.historicalHeadlines?.[S.year];
  if (line && !S.cooldowns[`hist_${S.country}_${S.year}`]) {
    S.cooldowns[`hist_${S.country}_${S.year}`] = 999999;
    recordJournal(S, `${S.year} in ${countryInSentence(S.country)}: ${line}`, 'world');
  }
}

/* THE one ageing site. Everyone — player and NPCs — ages on their own birth
   month, not in January: age = years since birthYear, minus one until the
   birth month arrives. (Behaviour change, stated plainly: a player born in
   November is still 17 in September of the year they turn 18, and NPC ages
   no longer jump a year early in January either.) */
function ageForBirthYear(S, person) {
  /* Opening pass: while a new life is a child (one yearly turn per step) the turn lands on the player's birthday year, so age is always the year minus the
     birth year. Before this, a player born in October to December was age 0 in the second year and everyone else was age 1, for the same birth year.
     Lives started before the rule keep the old arithmetic so no saved child jumps two ages. */
  /* Four-lives Slice A: the yearly turn now lands in the later of
     September and the birth month, so the plain calendar formula is
     the truth in childhood too: a December-born child is not a year
     older in September. */
  if (person === S.player && S.pacing === 'yearly' && S.ageOnYearlyTurn)
    return Math.max(0, S.year - person.birthYear - (S.month < (person.birthMonth || 1) ? 1 : 0));
  const bm = person.birthMonth || 1;
  return Math.max(0, S.year - person.birthYear - (S.month < bm ? 1 : 0));
}

export function ageAllPeople(S) {
  if (!S) return;
  if (S.player) S.player.age = ageForBirthYear(S, S.player);
  for (const p of Object.values(S.people || {})) {
    if (!p || !p.alive || p.id === 'player') continue;
    p.age = ageForBirthYear(S, p);
  }
}

/* v2.10 — WORLD-ONLY TICK (the freeze fix).
   Plain design: while the player's scene is open, the world keeps living
   but the player does not. Each blocked call adds world time to an
   accumulator, S.worldPendingMonths — 1 month per call while the adult
   clock runs monthly, 12 months per call while the childhood clock runs
   yearly (one blocked childhood call is one year of world time). Every
   time 12 months accumulate, one tickNpcAutonomyYearly(S) runs: NPCs get
   their yearly raises and savings, retire, break overdue promises, and
   die by the mortality inside that tick. Their life events accumulate as
   journal lines and queued scenes behind the player's open scene, so the
   player hears about them when they answer.
   What does NOT happen here: the player's scene is never resolved or
   replaced (S.activeScene untouched, same object); the player's own age,
   year, month and turn never advance; no player salary, bills, visa,
   education, career or health ticks run; no new player scene is rolled.
   Honest limit, stated plainly: NPC numeric ages are derived from the
   shared calendar (ageForBirthYear from S.year), so while the player's
   clock is frozen the NPCs' numeric ages cannot advance either. What
   advances is their LIVES — jobs, savings, marriages, births, moves,
   divorces, deaths — not the number on their card. */
export function tickWorldWhileSceneOpen(S) {
  if (!S || S.gameOver || !S.activeScene) return { pausedForScene: !!S?.activeScene, worldTicked: false, worldYears: 0 };
  if (typeof S.worldPendingMonths !== 'number' || !isFinite(S.worldPendingMonths)) S.worldPendingMonths = 0;
  /* tickNpcAutonomyYearly is a YEARLY tick: running a full year of NPC
     life per blocked call would inflate NPC events twelvefold in monthly
     pacing, so world time is banked and spent one year at a time. */
  S.worldPendingMonths += S.pacing === 'monthly' ? 1 : 12;
  let worldYears = 0;
  while (S.worldPendingMonths >= 12) {
    S.worldPendingMonths -= 12;
    tickNpcAutonomyYearly(S);
    worldYears += 1;
  }
  discardOutdatedRandomScenes(S);
  saveGameToStorage(S);
  return { pausedForScene: !!S.activeScene, worldTicked: worldYears > 0, worldYears };
}

/* Advance a single logical step (1 Year if <18, 1 Month if 18+) */
export function advanceSingleTurn(S) {
  if (!S || S.gameOver) return { pausedForScene: false };
  setMoneyYear(S.year);
  ensureExtendedState(S);
  discardOutdatedRandomScenes(S);
  /* v2.10 — THE FREEZE FIX (audit §1): the world used to stop entirely
     while a scene stayed open, because this function returned immediately.
     Now a blocked call runs a world-only step instead (below). The player's
     scene is never auto-resolved and the player's own clock never moves. */
  if (S.activeScene) return tickWorldWhileSceneOpen(S);

  S.turn += 1;
  const majorBefore = snapshotMajor(S);

  if (S.player.age < 18) {
    /* ---- YEARLY CHILDHOOD TURN ---- */
    S.pacing = 'yearly';
    const prevYearChild = S.year;
    S.year += 1;
    /* School year anchor, but never before the birthday month: the
       age on the card must match the date of birth in every month. */
    S.month = Math.max(9, S.player.birthMonth || 1);
    redenominateTurkishLiraAt2005(S, prevYearChild); /* Law 5083: six zeros drop on crossing into 2005 */
    ageAllPeople(S);
    syncPrescriptionLapses(S); /* a one-month course filled last year is recorded lapsed before the health tick reads managed */

    emitHistoricalHeadlineIfAny(S);
    /* v2.15 W4 — a world event whose date range covers this year fires
       now (news scene, prices move). */
    tickWorldEvents(S);
    ensureSocialCast(S);
    tickPendingEstates(S); /* probate due in a childhood year pays then */
    tickNpcAutonomyYearly(S);
    tickPeopleAutonomy(S);
    refillSocialEnergy(S); /* v2.15 W3 — one year-turn is one refill (see import note above). */
    tickEducationYearly(S);
    queueChildhoodDecisions(S); /* opening pass: the first-school choice and the Egyptian childhood cards */
    tickHealthAndMortalityYearly(S);
    tickFamilyFortuneYearly(S); /* v2.21 — childhood years also revalue the fortune and fund the trust */
    settleChildAllowanceYear(S); // v2.7: named pocket money from parents (ages 6–17)
    tickSchoolYouthYearly(S); /* Weak37-C: teen pay, club terms, homework and conduct on the yearly childhood turn, beside pocket money */
    tickProSportYear(S); /* Weak31-C: academy year settles on the yearly childhood turn */
    tickJail(S, 12); /* weak23-D: a minor's sentence serves inside childhood, not at 18 */
    tickLegalRecord(S);
    tickLegalCases(S);
    /* v2.9 B10: refresh the stored gold price on the yearly path too, so a
       child holding gold never carries a stale/zero cache into adulthood. */
    if (S.money) S.money._lastGoldUnitPrice = goldPricePerGram(S.country, S.year, 21);
    /* v2.18 W3 — the year's net-worth snapshot is recorded here, at the
       end of the yearly turn, after every money tick above. */
    recordFinanceHistorySnapshot(S);

    /* Switch seamlessly to Monthly Adaptive Realism at age 18! */
    if (S.player.age >= 18) {
      S.pacing = 'monthly';
      // Keep September: entering adulthood must not rewind the calendar.
      /* A birthday later than September would make the monthly formula read 17 again; move forward to the birth month so the player stays 18. */
      if (S.ageOnYearlyTurn && S.month < (S.player.birthMonth || 1)) S.month = S.player.birthMonth;
    }

    announceMajorChanges(S, majorBefore);
    /* Deal queued scene or occasional childhood story scene */
    if (!S.activeScene && S.sceneQueue.length > 0) {
      S.activeScene = S.sceneQueue.shift();
      settleActiveScene(S, true);
    } else if (!S.activeScene && S.player.age >= 7 && chance(S, 0.42)) {
      const sc = pickCuratedLifeScene(S);
      if (sc && queueScene(S, sc)) noteRandomLifeEventFired(S, sc);
    }
  } else {
    /* ---- MONTHLY ADULTHOOD TURN ---- */
    S.pacing = 'monthly';
    /* NET WORTH, THE MONTH BEFORE. The value of every line net worth is made of (netWorthLines), taken once, here, before this
       turn moves anything, keyed by stable ids. The Finance tab prints the month's change line by line against it. It is not
       written anywhere else, and never mid-turn. */
    { const nwl = netWorthLines(S); S.netWorthLastMonth = { year: S.year, month: S.month, lines: Object.fromEntries(nwl.map(l => [l.id, l.value])), labels: Object.fromEntries(nwl.map(l => [l.id, l.label])) }; }
    S.month += 1;
    let crossedNewYear = false;
    if (S.month > 12) {
      S.month = 1;
      const prevYearAdult = S.year;
      S.year += 1;
      crossedNewYear = true;
      redenominateTurkishLiraAt2005(S, prevYearAdult); /* Law 5083 */
    }

    /* Birth-month ageing (one site — see ageAllPeople above) */
    ageAllPeople(S);
    syncPrescriptionLapses(S); /* last month's course lapses on this turn, before any yearly health tick reads managed */
    syncChronicCarePlans(S); /* Weak23-A: a chronic/mental care plan lapses or starts on this monthly turn too — before, only a January tick, a checkup or opening the Medical tab synced it, so a lapsed plan read managed through months of settlement */

    if (crossedNewYear) {
      emitHistoricalHeadlineIfAny(S);
      tickAssetsAnnually(S);
      tickFamilyFortuneYearly(S); /* v2.21, the family's fortune revalues, its company has a year, trust is funded */
      tickNpcAutonomyYearly(S);
      tickEducationYearly(S); // Enforces strict 21+ Tansik age-out
      tickHealthAndMortalityYearly(S);
    }

    /* v2.15 W4 — fire this month's world events BEFORE the settlement,
       so the month the crisis starts, pay, business revenue and savings
       already feel it. */
    tickWorldEvents(S);
    tickJail(S); /* a month inside is a month not worked: counts down before the settlement */
    tickLegalRecord(S); /* weak23-D: a record becomes spent, probation ends */
    tickLegalCases(S); /* weak23-D: bail hearings fall due, lost charge cards rebuild */

    if (!S.gameOver) {
      /* Visa first: a spouse who becomes undocumented this month must not
         earn a full month's salary in the settlement that follows. */
      tickUniversityAndConscriptionMonthly(S);
      tickCareerMonthly(S);
      tickCareerMarketMonth(S); /* v2.15 W2 — headhunters, rivals, pension growth */
      tickCareerActionsMonthly(S); // v2.8 §3: review, warnings, licence lapse, notice
      tickWorkplaceRightsMonthly(S); // Weak27-B: dues, injury recovery, garden pay, tribunal, wage/injury rolls
      tickWorkContractsMonthly(S); // Weak36-C: agency equal-treatment step, fixed-term expiry/conversion
      tickVisaAndLegalMonthly(S);
      tickPendingEstates(S); /* probate pays the printed shares when the wait ends */
      deliverPendingMedicalResults(S); /* lab results due this month land in the journal */
      offerJobRecordRepair(S); /* old placeholder job record: the player decides, nothing is rewritten for them */
      tickFamilyFortuneMonthly(S); /* v2.21 — seeds the fortune the first time, releases the trust at 18/21/25 */
      settleHouseholdMonth(S);
      tickRetireAbroadAfterSettlement(S); /* Weak35-B: retirement-abroad decision, health premium, pension withholding, permit lapse */
      tickPropertyChainAfterSettlement(S); /* Weak36-D: chain collapse / gazump, auction deadline, equity-loan and self-build interest */
      tickCoParentingMonthly(S); // Weak28-B: arrears garnishment, review triggers, blended costs, holiday split
      tickCompaniesMonthly(S); /* v2.47 — employer firms drift with the world, warn, shed staff, fold */
      tickWorld(S); /* v3 S1 — the world roster stays in sync; entities act in S4 */
      tickHomeLandlord(S); /* v3 S4b — the home landlord reviews rent, ages, dies; the heir inherits */
      checkBusinessFate(S); /* v2.17 W5 §6 — a failing or booming business reaches the rest of the life (bank, spouse, friends) */
      checkCareerConsequences(S); /* v2.18 W2 §3 — job loss reaches the mortgage, spouse, children and visa; crisis years warn, freeze pay and risk redundancy */
      tickMegaSystemsMonthly(S);
      tickClimateHealth(S); /* Weak16-D: the month's weather reaches the body, once */
      tickPreventiveMonthly(S); /* Weak27-D: exposure, rehab, LTC premium, senses, invitations */
      tickElectiveMonthly(S); /* Weak34-C: elective procedure due, outcome, recovery */
      tickIpMonthly(S); /* Weak28-A: royalties/licences settle taxed, rights decisions, claims */
      tickDrivingEnforcement(S); /* Weak32-D: points, bans, zone charges, inspection, pending offences */
      tickEquityOwnership(S); /* Weak33-D: vesting, price path, liquidity, share plan, employee-trust instalments */
      tickVehiclesCommute(S); /* Weak34-B: training, motorcycle running and risk, classic storage and value, schemes ending with the job */
      advancePropertyDevelopment(S); /* v492 — construction instalments, completions and rent from finished units */
      finalizeCompanyMonths(S); /* v585 — the build has paid, so the month's closing balance is the account itself */
      tickShopWearOut(S); /* v405 — one 'your item is failing' scene a month, repair or replace is the player's call */
      tickMarriageAndFamilyMonthly(S);
      tickPeopleAutonomy(S);
      /* v676o - the month has closed, so the statement the slip now prints is kept. Last in the turn on purpose: it is the figures
         the screen shows after the whole turn, and it can never stop the month closing (it catches, counts and returns). */
      closeOpenJobHistoryIfUnemployed(S); /* every job end writes endYear, even direct-assignment paths */
      recordHouseholdStatement(S);
    }
    /* v2.18 W3 — the new year's net-worth snapshot is recorded here, at
       the end of the year-crossing turn, after the January settlement
       above — the same numbers the Finance chart reads. Idempotent per
       year, so a later render can never duplicate it. */
    if (crossedNewYear) recordFinanceHistorySnapshot(S);

    if (!S.gameOver) { tickCarCrashes(S); announceMajorChanges(S, majorBefore); }
    /* Drain queued urgent/follow-up scenes first, then roll Domino Soul reactions or Curated Life scenes */
    if (!S.activeScene && !S.gameOver) {
      if (S.sceneQueue.length > 0) {
        S.activeScene = S.sceneQueue.shift();
        settleActiveScene(S, true);
      } else if (S.player.age >= 60 && !S.willPlan?.draftedYear && !(S.sceneCounts?.st_sixty_estate_reflection)) {
        /* Audit E: bounded delivery — the first month past 60 with no
           scene open, the will card is dealt, not rolled for. */
        const curated = pickCuratedLifeScene(S);
        if (curated && queueScene(S, curated, true)) noteRandomLifeEventFired(S, curated);
      } else if (chance(S, 0.24)) {
        const domino = maybePickDominoSoulScene(S);
        if (domino) {
          queueScene(S, domino);
        } else {
          const curated = pickCuratedLifeScene(S);
          if (curated && queueScene(S, curated)) noteRandomLifeEventFired(S, curated);
        }
      }
    }
  }

  /* v652 - A FATE CARD IS WRITTEN MID-TURN, BEFORE THE MONTH'S SETTLEMENT MOVES THE BUSINESS NUMBERS. Its snapshot then no longer
     matched the life by the time the player saw it (his card: written 1998-08, revenue and cost moved later in the same turn,
     every choice locked on arrival). The card on screen is reconciled at the turn's end, so the player sees true figures. */
  reconcileFateScenes(S);
  if (S.activeScene && fateCardHasNoWayForward(S, S.activeScene)) { const closed = S.activeScene; S.activeScene = null; journalStaleCardClosed(S, closed); }
  syncPlayerCareerMirror(S); // v2.9 B8(a): mirror the real job at every turn end.
  refreshGoalsProgress(S);
  /* v2.10 — record chapter/ambition changes at the turn itself, not only
     when the Timeline renders: both helpers are idempotent (first chapter
     is recorded silently, later changes journalled once each; ambition
     outcome logged once per state), so calling them here and in the
     Timeline render can never double-write. */
  try { noteChapterChange(S, getCurrentChapter(S)); } catch (e) { console.warn('[world-life] chapter note failed', e); }
  try { noteAmbitionOutcome(S, ambitionStatus(S)); } catch (e) { console.warn('[world-life] ambition outcome note failed', e); }
  saveGameToStorage(S);
  return { pausedForScene: !!S.activeScene, gameOver: !!S.gameOver };
}

/* Smart Fast-Forward: runs up to N months (e.g., 12 months = 1 Full Year) and
   immediately stops the moment a decision card or crisis requires the player! */
/* v2.45: scenes a fast-forward may answer for the player (the 'Skip ahead
   advances 1 month only' bug was the skip stopping at every news card).
   Pure acknowledgement cards: one choice that only acknowledges.
   v223 (skip item 1) — A CARD WITH A REAL CHOICE IS THE PLAYER'S, NOT THE SKIP'S. The world news card carries two
   choices ('Carry on' and 'Tighten the belt', which costs happiness), and the skip used to take choice 0 for him
   without showing the card: over 28 skipped months the March 2020 Covid card was answered unseen. The button's own
   title promises it 'stops at the first event that needs you'. Now the skip answers only a card with exactly one
   choice, and only when that choice is a carry-on label; anything with two or more choices stops the skip. */
function sceneIsSkippableDuringFastForward(scene) {
  if (!scene) return false;
  const choices = scene.choices || [];
  /* Only a plain notice card: one button, and that button only closes the
     card. A card with a real choice (two or more buttons, or one button
     that spends money or changes the life) stops the skip, always. */
  if (choices.length !== 1) return false;
  const c = choices[0];
  if (c.dismiss === true) return true;
  if (typeof c.label === 'function') return false;
  return /carry on|understood|^ok$|^okay$|^right$|continue|got it|acknowledge|keep going|read the news|close|done|thanks|thank you/i.test(String(c.label || ''));
}


/* STOP-CLASS invariant: an advance that moves no time must show the
   player what stopped it, on the Timeline, with the action that
   clears it. stepsRun 0 with no scene and no game over is a fault:
   recover by presenting the blocker (offer first, then the waiting
   queue head), log it, journal it capped, and say so in the result.
   Never silent, never a dead save. */
export function guardAdvanceResult(S, res) {
  if (!S || !res || S.gameOver || res.stepsRun > 0 || S.activeScene || res.stopReason === 'deadline') return res; /* Weak18-D: a bundle stopped before a deadline, even at 0 steps, is the warning working, not a fault */
  let recovery = null;
  if (presentRecruiterOffer(S)) recovery = 'offer';
  else if (healWaitingScenes(S) && S.activeScene) recovery = 'queue';
  console.error('[world-life] advance moved no time with nothing on screen', { stopReason: res.stopReason, stopTitle: res.stopTitle, recovery, turn: S.turn, year: S.year, month: S.month, queued: (S.sceneQueue || []).length });
  recordJournalCapped(S, 'advance_noop_fault', ['Time did not move when you pressed advance, and nothing was on screen to answer. That was a fault in the game, not a choice you missed. The waiting decision has been put in front of you now; answer it and time will move.'], 'life', 3);
  return { ...res, fault: true, recovery, pausedForScene: !!S.activeScene,
    stopReason: recovery === 'offer' ? 'offer' : S.activeScene ? 'scene' : 'fault',
    stopTitle: S.activeScene?.title || res.stopTitle || 'time did not move' };
}

export function fastForwardTurns(S, maxSteps = 12, opts = {}) {
  if (!S || S.gameOver) return { stepsRun: 0, pausedForScene: false, stopReason: 'gameover', stopTitle: null };
  /* Weak2 slice C: a quiet-month bundle (deferNonCritical) does not stop
     for a card that can wait — it parks the card and presents it when the
     bundle ends, in the order the cards landed. A time-critical card
     (sceneIsTimeCritical), a recruiter offer and the end of the life
     still stop the bundle the month they land. Skip ahead does not defer:
     its button promises to stop at the first card that needs a choice. */
  healWaitingScenes(S, false); /* stale cards close; the offer check below presents ahead of the queue */
  const deferNonCritical = opts.deferNonCritical === true && S.player.age >= 18;
  const preQueued = new Set(S.sceneQueue || []);
  const parked = [];
  const parkActive = () => { parked.push(S.activeScene); S.activeScene = null; };
  /* Parked cards come back in landing order, ahead of anything queued
     behind them, and the first one opens: the bundle ends on the oldest
     waiting decision, never with decisions buried in the queue. Called
     from the finally below too, so a fault mid-bundle cannot lose a card. */
  const restoreParked = () => {
    if (S.gameOver) { parked.length = 0; return; }
    /* A card landing on the bundle's last month is still active here;
       it landed after everything queued before the bundle, so it
       parks behind them and the oldest waiting card opens. */
    if (S.activeScene && !sceneIsTimeCritical(S.activeScene)
        && (S.sceneQueue || []).some(x => preQueued.has(x))) parkActive();
    if (!parked.length) return;
    /* Landing order: cards already queued before the bundle landed
       first, so a card generated inside it never jumps them. */
    const queue = S.sceneQueue || [];
    const parkedOrdered = [...parked.filter(x => preQueued.has(x)), ...parked.filter(x => !preQueued.has(x))];
    S.sceneQueue = [...queue.filter(x => preQueued.has(x)), ...parkedOrdered, ...queue.filter(x => !preQueued.has(x))];
    parked.length = 0;
    if (!S.activeScene) { S.activeScene = S.sceneQueue.shift(); settleActiveScene(S, true); }
  };
  if (S.activeScene && !sceneIsSkippableDuringFastForward(S.activeScene)
      && !(deferNonCritical && !sceneIsTimeCritical(S.activeScene))) {
    return guardAdvanceResult(S, { stepsRun: 0, pausedForScene: true, stopReason: 'scene', stopTitle: S.activeScene.title || 'a decision' });
  }
  if (S.player.age < 18) {
    /* A plain notice is answered first, like the adult run: otherwise the
       turn only ticks the world, the child's year never moves, and the
       skip still claimed a year. */
    while (S.activeScene && sceneIsSkippableDuringFastForward(S.activeScene)) {
      const r = resolveActiveSceneChoice(S, 0);
      if (!r.ok) break;
    }
    if (S.activeScene) return guardAdvanceResult(S, { stepsRun: 0, pausedForScene: true, stopReason: 'scene', stopTitle: S.activeScene.title || 'a decision' });
    const yearBefore = S.year;
    advanceSingleTurn(S);
    return guardAdvanceResult(S, { stepsRun: Math.max(0, S.year - yearBefore), pausedForScene: !!S.activeScene, stopReason: S.activeScene ? 'scene' : 'child', stopTitle: S.activeScene?.title || null });
  }
  /* Slice C: a recruiter offer is a decision with a deadline. An offer
     already open stops the skip before time moves; an offer that arrives
     during the skip stops it that month. Offer expiry itself is paused
     for skipped months (careerMarket tick), so no offer can expire unseen.
     Job-task deadlines are auto-worked at the player's recent average
     (careerWork), never missed unseen. */
  /* Six-lives D: only an offer the card can actually answer stops the
     skip. A legacy/stale offer record with no open status used to stop
     every skip forever while rendering no card to answer. */
  const openOffer = () => openRecruiterOffer(S);
  if (openOffer()) {
    /* The offer stops the clock only by standing on the Timeline
       with accept / negotiate / refuse on it. */
    const scene = presentRecruiterOffer(S);
    return guardAdvanceResult(S, { stepsRun: 0, pausedForScene: !!scene, stopReason: 'offer',
      stopTitle: scene ? scene.title : 'Recruiter offer' });
  }
  /* Weak18-D: the bundle stops the month before the earliest unwarned
     player deadline it would cross — work, a person's request, a staff
     or manager ask — and names it. Pressing advance again after that
     warning runs the bundle and lets it lapse by choice, so a deadline
     can neither expire unseen inside a bundle nor freeze the clock. */
  const deadlineGuard = deadlineCapForAdvance(S, maxSteps);
  const cappedSteps = deadlineGuard.cap;
  let stepsRun = 0;
  let stoppedForOffer = null;
  beginSkipAhead(S);
  try {
    for (let i = 0; i < cappedSteps; i++) {
      while (S.activeScene && sceneIsSkippableDuringFastForward(S.activeScene)) {
        const r = resolveActiveSceneChoice(S, 0);
        if (!r.ok) break;
      }
      if (deferNonCritical && S.activeScene && !sceneIsTimeCritical(S.activeScene)) parkActive();
      if (S.activeScene || S.gameOver) break;
      const res = advanceSingleTurn(S);
      stepsRun += 1;
      if (res.gameOver) break;
      if (openOffer()) { stoppedForOffer = openOffer(); break; }
    }
  } finally {
    const autoWorked = endSkipAhead(S);
    if (autoWorked > 0) {
      recordJournal(S, `Skip ahead: ${autoWorked} piece${autoWorked === 1 ? '' : 's'} of work done at your usual pace while time passed. No task deadline passed unseen.`, 'career');
    }
    restoreParked();
  }
  /* Answer plain notice cards that landed on the last month too, so the
     skip ends on a clean screen or on a real choice, never on a notice. */
  while (S.activeScene && sceneIsSkippableDuringFastForward(S.activeScene)) {
    const r = resolveActiveSceneChoice(S, 0);
    if (!r.ok) break;
    if (deferNonCritical && !S.activeScene && S.sceneQueue.length > 0 && !S.gameOver) {
      S.activeScene = S.sceneQueue.shift(); settleActiveScene(S, true);
    }
  }
  const stoppedForDeadline = deadlineGuard.deadline && stepsRun >= cappedSteps && !S.gameOver && !stoppedForOffer && !S.activeScene
    ? deadlineGuard.deadline : null;
  for (const w of deadlineGuard.warnings || []) {
    recordJournalCapped(S, 'deadline_warn_' + w.id.replace(/[\d]+/g, '#'),
      [`${w.label.charAt(0).toUpperCase() + w.label.slice(1)} — it will not lapse unseen; answer it in People when you can.`], 'relationship', 2);
  }
  if (stoppedForDeadline) {
    markDeadlineWarned(S, stoppedForDeadline);
    recordJournalCapped(S, 'deadline_guard_' + stoppedForDeadline.id.replace(/[\d]+/g, '#'),
      [`Time stopped before a deadline ran out unseen: ${stoppedForDeadline.label}. Answer it, or press advance again and let it lapse.`], 'life', 3);
  }
  if (stoppedForOffer && !S.gameOver) presentRecruiterOffer(S);
  return guardAdvanceResult(S, { stepsRun, pausedForScene: !!S.activeScene,
    stopReason: S.gameOver ? 'gameover' : stoppedForOffer ? 'offer' : S.activeScene ? 'scene' : stoppedForDeadline ? 'deadline' : 'cap',
    stopTitle: stoppedForOffer ? `Recruiter offer from ${stoppedForOffer.employer}` : S.activeScene?.title || stoppedForDeadline?.label || null });
}

/* QUIET-MONTH AGGREGATION (weak-area slice C, then weak2 slice C). The
   adult advance button used to move one month per press: a life to 85 is
   about 800 presses before any scene is answered, and most of those
   months hold no decision. Slice C bundled 3 quiet months and stopped at
   any real card; measured presses+answers were still 367 (Egypt), 303
   (USA) and 606 (Saudi) on the seeded lives of that round, and 429/429/
   512 on seed12345 lives re-measured at base 2aec6839. Weak2 bundles
   eight months (QUIET_MONTHS_CAP = 8; six was measured first and left
   lives dying at 87-99 at 312-328, so the bundle is eight) and stops only for a time-critical
   card, a recruiter offer with a deadline, or the end of the life;
   cards that can wait are parked and presented, in landing order, when
   the bundle ends. Low-stakes flavour is separately budgeted in
   queueScene (schema.js), so the bundle is not followed by a queue of
   small cards. Plain notice cards are answered and journalled on the
   way, exactly as Skip ahead already did; the same skip-ahead
   protections apply (offer expiry paused, job tasks auto-worked at the
   usual pace), because this is fastForwardTurns with a shorter cap, not
   a second time engine. Childhood is unchanged: one year per press.
   Measured before/after on seeded lives in
   tests/weak2-c-pacing.test.js. */
export const QUIET_MONTHS_CAP = 8;
export function advanceQuietMonths(S, cap = QUIET_MONTHS_CAP) {
  if (!S || S.gameOver) return { stepsRun: 0, pausedForScene: false, stopReason: 'gameover', stopTitle: null };
  if (S.player.age < 18) {
    const res = advanceSingleTurn(S);
    return { stepsRun: 1, pausedForScene: !!S.activeScene, stopReason: S.gameOver ? 'gameover' : S.activeScene ? 'scene' : 'child', stopTitle: S.activeScene?.title || null, ...res };
  }
  return fastForwardTurns(S, Math.max(1, cap), { deferNonCritical: true });
}

/* A card whose every option has gone unavailable is a dead end: the dock is disabled by S.activeScene alone, so the
   month could not advance and the only way out was a reload. Both helpers below keep that from happening. */
function sceneHasAnswerableChoice(S, scene) {
  return (scene.choices || []).some(ch => {
    if (typeof ch.available === 'function' && !ch.available(S)) return false;
    if (discretionaryLock(S, scene, ch)) return false;
    return true;
  });
}

function closeUnanswerableScene(S, scene) {
  S.activeScene = null;
  S.sceneQueue = (S.sceneQueue || []).filter(x => x !== scene && !(scene.baseId && x && x.baseId === scene.baseId));
  /* one line per scene in a life, never one every month the scene is restored */
  recordJournalCapped(S, 'unanswerable_' + String(scene.baseId || scene.title).replace(/[\d(),]+/g, '#'), ['Nothing on that card could be chosen any more, so it was closed. No choice was made.'], 'life', 1);
  try { saveGameToStorage(S); } catch (_) {}
  return { ok: true, noticeOnly: true };
}

/* An action pressed on any tab can open a card on the Timeline. The card is the thing the player has to answer, so the
   app moves to it instead of leaving them on the screen they pressed, with a toast, a disabled month and no card. This
   is how the charge card looked like it never mounted: the crime was pressed on the Courts screen. (Play-test, deploy 17.) */
export function focusOpenedScene(uiState, S) {
  if (!uiState || !S || !S.activeScene) return false;
  if (uiState.activeTab === 'life') return false;
  uiState.activeTab = 'life';
  return true;
}

/* Resolve the player's choice on an open scene cleanly — NEVER logs raw button labels! */
export function resolveActiveSceneChoice(S, choiceIdx) {
  if (!S || !S.activeScene) return { ok: false };
  discardOutdatedRandomScenes(S);
  if (!S.activeScene) return { ok: false, reason: 'circumstances_changed' };
  const scene = S.activeScene;
  /* v676t - A RENEWAL AND A SCENE WAITING AT ONCE ARE BOTH ANSWERED BEFORE THE MONTH MOVES. A queued scene is normally dealt
     at the start of the next month, so answering the last card used to free the month with another decision still in the
     queue. While a lease renewal is one of them, the next waiting card opens straight away instead, and the month stays held
     until the queue is empty. Neither card clears the other: they are separate keys and separate entries. */
  const wasLeaseRenewal = String(scene.key || '').startsWith('lease_renew_');
  if (/^npc_(gift_|ask_help_|conversation_)/.test(scene.baseId || '') && !S.people[scene.speakerId]?.alive) {
    S.activeScene = null;
    recordJournal(S, 'That conversation is no longer possible. No choice was made.', 'relationship');
    saveGameToStorage(S);
    return { ok: false, reason: 'circumstances_changed' };
  }
  // UI data-idx is the original array index, not the position after filtering.
  if (!Number.isInteger(choiceIdx) || choiceIdx < 0) return { ok: false, reason: 'invalid_choice' };
  const chosen = scene.choices[choiceIdx];
  if (!chosen) return { ok: false, reason: 'invalid_choice' };
  if (typeof chosen.available === 'function' && !chosen.available(S)) {
    if (!sceneHasAnswerableChoice(S, scene)) return closeUnanswerableScene(S, scene);
    return { ok: false, reason: 'unavailable' };
  }
  if (discretionaryLock(S, scene, chosen)) {
    if (!sceneHasAnswerableChoice(S, scene)) return closeUnanswerableScene(S, scene);
    return { ok: false, reason: 'unavailable' };
  }
  /* v599 - A STORED CHOICE WHOSE EFFECT DID NOT SURVIVE THE SAVE IS A NOTICE, NOT A LOCK. The effect functions are lost when
     a scene is written to storage, so a card restored from an older save came back with a choice that could not run: the
     card stayed up, the month stayed blocked, and the player was told to start a new life. The world that card described
     has already been applied, so the card closes and the month moves on. */
  /* v624 - A CHOICE THAT ONLY ACKNOWLEDGES IS A NOTICE, NOT A LOST EFFECT. These cards used to carry `effect: () => {}`,
     which put a function on the save state: JSON dropped it, and the net below then told the player their own life had
     moved on. They now mark themselves `dismiss: true`, so the card closes, the acknowledgement is journalled by the
     fallback below, and nothing is written to the state that cannot survive a save. The net still catches a real lost
     effect, which is the case it was built for. */
  if (typeof chosen.effect !== 'function' && !chosen.dismiss && !chosen.exit) {
    S.activeScene = null;
    S.sceneQueue = (S.sceneQueue || []).filter(x => x !== scene && !(scene.baseId && x && x.baseId === scene.baseId));
    recordJournal(S, 'A notice from an older save was closed. Nothing was left to choose.', 'life');
    try { saveGameToStorage(S); } catch (_) {}
    return { ok: true, noticeOnly: true };
  }

  S.activeScene = null;
  const journalHeadBefore = S.journal[0]?.id; /* newest entry, not length: the journal is capped, so its length stops changing */
  delete S.__quietChoice;
  if (typeof chosen.effect === 'function') {
    /* A choice whose effect throws used to take the whole click handler with it: the scene had already been cleared, the
       save was never written and the page was never re-rendered, so the player kept looking at a card whose buttons did
       nothing and a Next Month that stayed disabled. A fault in one effect now costs that choice, not the month. */
    try {
      chosen.effect(S);
    } catch (e) {
      console.warn('[world-life] scene choice effect failed', e);
      recordJournalCapped(S, 'effect_fault_' + String(scene.baseId || scene.title).replace(/[\d(),]+/g, '#'), ['That decision could not be applied, so it was closed. Nothing was changed.'], 'life', 1);
    }
  }
  /* Guarantee outcome is always recorded in human words if effect didn't write one */
  /* v386 (design call, mine): a choice may mark itself quiet (S.__quietChoice) when its own journal line was deliberately skipped by a repeat cap. */
  const quietChoice = !!S.__quietChoice; delete S.__quietChoice;
  if (!quietChoice && (S.journal[0]?.id) === journalHeadBefore) {
    const lbl = typeof chosen.label === 'function' ? chosen.label(S) : chosen.label;
    /* a plain sentence, not a card title and a button label glued with a colon */
    const said = String(lbl).replace(/[.!\s]+$/, '');
    /* v223 S3 - A CARD THAT ONLY ACKNOWLEDGES (dismiss: true) IS ALWAYS "acknowledged". The wording list below knew four button
       texts, so "Right", "Done", "Thanks: I will think about it" and the rest still came out as 'you went with "Right"', a
       button label dropped into a sentence. The choice says what it is; the label no longer has to be on a list. */
    const quoted = !!chosen.dismiss || /^(understood|ok|okay|continue|got it|acknowledge|review expenses without moving money)$/i.test(said);
    /* v388 REPEAT CAP (design call, mine): the fallback line for a choice that wrote no journal text of its own is written at most 3 times per scene and choice in a life, in 2 wordings. */
    recordJournalCapped(S, 'fallback_' + String(scene.baseId || scene.title).replace(/[\d(),]+/g, '#') + '_' + said, quoted ? [`${scene.title}: you acknowledged it.`, `You acknowledged "${scene.title}".`] : [`On "${scene.title}", you chose: ${said}.`, `"${scene.title}": you went with "${said}".`], scene.category || 'life', 3);
  }

  /* Drain next urgent scene if one is waiting */
  if (!S.activeScene && S.sceneQueue.length > 0 && S.sceneQueue[0].urgent) {
    S.activeScene = S.sceneQueue.shift();
    settleActiveScene(S, false);
  }
  /* v676t - answering one decision does not clear another: a renewal still waiting takes the slot, so the month stays held
     until both are answered. And a renewal just answered leaves any other waiting card in the slot rather than in the queue. */
  try { reconcileLeaseRenewalScenes(S); } catch (e) { console.warn('[world-life] lease renewal reconcile failed', e); }
  if (wasLeaseRenewal && !S.activeScene && S.sceneQueue.length > 0) S.activeScene = S.sceneQueue.shift();

  refreshGoalsProgress(S);
  saveGameToStorage(S);
  return { ok: true };
}
