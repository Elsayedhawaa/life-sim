import { egyptHouseholdFor } from '../data/economy.js';
import { deathInServiceQuote } from './insuranceCompletion.js'; /* Weak29-C */
import { recordJobStart, recordJobEnd, recordPromotion, recordGraduation } from './deedRecords.js';
import { findOrCreateCompany, liveEmployerNames } from './npcCompanies.js';
import{employerFoundedYear,employerDisplayName,employerEraFrom,isPlaceholderEmployer,employerHasRenameChain}from'../data/employerFounded.js';
import { EXTRA_COMPANIES_E } from '../data/countryDepth.js';
import { islamicBankingEntry } from '../data/islamicBankingBasis.js';
import { worldEventEffects } from './worldEvents.js';
import { bestBankCdRate, personalLoanRate } from './economyEngine.js';
import { jobReach } from './commute.js';
import { isSeriousCondition } from './mortalityModel.js';
import { payShape, payRatio } from './payShape.js';
import { sectorOf } from '../ui/jobIcons.js';
import { familyNameInterviewPoints, internshipReferencePoints } from './familyName.js';
import{recordCivilLoss}from'./civilClaims.js';
import{careerHours,firmTenureMonths,firmYearsService}from'./careerSchedule.js';
import { settleContractLeaving, CONTRACT_TYPES, WORK_PATTERNS_SHAPES } from './workContracts.js'; /* Weak36-C */
import{usStatePension}from './usRetirement.js';
import {hasCurrentLanguage} from '../data/languageQualifications.js';
import {annualUniversityBudget,universityBudgetRange} from '../data/universityCosts.js';
import {degreeProgramFor,programsForCountry} from '../data/degreePrograms.js';
import {canonicalUniversityId,canonicalUniversityName,universitySectorLabel,universityFoundedYear,universityCity} from '../data/institutions.js';
/* ============================================================================
   World Life 2.0 — Education, National Exams, Conscription, Career & Business
   Strict age-outs, real exam cutoffs (Tansik / UCAS / SAT / Abitur), authentic
   conscription rules, CV-verified job offers, boss politics, and enterprises.
   ========================================================================== */

import { presentAbroadDestinations, studyAbroadOpen, restoreAbroadDecision } from './studyAbroadScenes.js';
import { stageSchoolFits, schoolGenderFits, normalizeLanguages } from '../core/stateTruth.js';
import { familyCoversUniversity,chargeFamilyEducation,recordEducationFeeCharge,heldScholarshipLive,settleLoanOnWithdrawal,reviewScholarshipRenewal } from './educationFunding.js';
import { narrativeLoanQuote,studentLoanOpen,enrolmentKey } from './narrativeLoans.js';
import { studentLoanTermsWords, refreshStudentLoanPayment } from './studentLoanRepayment.js';
import { rand, randInt, pick, chance, clamp } from '../core/rng.js';
import { nextId, recordJournal, recordJournalCapped, walletMove, moveBalance, queueScene, clearScenesByKey, ensureExtendedState, studentDefermentLapsed, privateHealthCoverActive } from '../core/schema.js';
import { isInJail, recordInterviewPenalty, recordJobBar } from './jail.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney, cashHoldWords, conscriptionRuleFor, conscriptionGenderFits } from '../data/countries.js';
import { eraSalary, wageFactor, statutoryMinMonthlyGross, jobLegalFloorGross, eraLocalCost, eraUsdCost, convertCurrency, computePayslip, contractRuleFor, statutoryWeekFor, vacationEntitlementDays, noticeAndSeveranceFor, eraDepositRates, statutoryRetirementAge, statutoryMinPensionMonthly } from '../data/economy.js';
import {
  MAJORS,
  CAREER_TRACKS,
  getSchoolsFor,
  getUniversitiesFor,
  getEmployersFor
} from '../data/institutions.js';
import { SCHOLARSHIPS, scholarshipName, INTERNSHIPS, CLUBS, clubInYear, SCHOOL_TRACKS, tracksOpenIn, trackOpenIn, EGY_TANSIK_REAL, EGY_TANSIK_UNI_DELTA, TRACK_SYSTEM_INFO } from '../data/educationExtras.js';
import {
  V1_CAREER_TRACKS,
  EXTRA_MODERN_TRACKS,
  V1_COMPANIES_BY_COUNTRY,
  EXTRA_REAL_COMPANIES
} from '../data/megaCareerEduMedical.js';
import { emitFact, spawnUniversityPeer, spawnWorkplaceCast, rememberDeed } from './soulEngine.js';
import { payFreezeSentence } from './moneyTruth.js';
import { licenceById, licenceLabel, licenceLock, licencePayBoost, licenceRenewalLapsed, licencesForTrackHere, recordLicenceEarned, degreeCountryFor, uaeTier1Exempt, egyptSyndicateFor, practiceLicenceFor, recognitionState, licenceCountsHere } from './professionalLicences.js';
import { ensureTeacherRecord, writeSchoolReview, closeTeacherRecord, schoolReviewJournalLine } from './schoolReview.js';
import { tradeQualificationBlock } from './tradesPostgrad.js';
import { basicSkillsBlock, basicSkillsGateApplies } from './adultLearning.js'; /* Weak35-D */
import { playerNeedGrowthAdj, playerTutoringGrowthAdj, playerExamAccommodationAdj, playerTutoringExamAdj, playerUniversityAccommodationAdj } from './learningSupport.js'; /* Weak28-C */
/* v2.18 W1 (§1) — real work inside the job: one piece of work a month,
   resolved by the player's choice. The ONLY call the engine makes in. */
import { maybeAssignCareerWork } from './careerWork.js';
import { transitionResidency,grantGameGraduatePermit } from './visaMigrationEngine.js';
import { GULF_SPONSOR_ARCHETYPES } from '../data/visasAndMarriage.js';
import {
  listAllBusinessVentures,
  createBusiness,
  expandBusiness,
  sellBusiness,
  setBusinessMode as setBusinessModeEngine
} from './businessEngine.js';
/* v2.11 W1 — listAllBusinessVentures now lives in businessEngine.js
   (the one merged, era-filtered catalogue); re-exported here so every
   existing caller keeps working. */
export { listAllBusinessVentures };

function buildHighSchoolStrategyScene(S) {
  const cObj = getCountry(S.country);
    const examName = S.country === 'gbr' && S.year < 1988 ? 'O-levels & A-Levels' : cObj.examSystem.name;
    const tutorLabel = cObj.examSystem.tutoringLabel;
    const tutorBudget=eraLocalCost((cObj.examSystem.tutoringMonthly2026||0)*3,S.country,S.year);
    const canFamilyAffordTutor=familyCanAffordSchool(S,tutorBudget);

    return {
      key: 'high_school_strategy',
      category: 'career',
      title: 'Secondary school: choose your study routine',
      text: `Your school years lead to an admission score at 18. A harder routine improves your prospects but adds stress.${canFamilyAffordTutor ? ' A tutor costs money, and your family can cover it, which lifts the score further.' : ' Tutoring costs money your family does not have, so the harder routines here are your own work.'} You can change your routine in Education.`,
      choices: [
        {
          label: canFamilyAffordTutor
            ? `Study hard with ${tutorLabel}`
            : `Study hard on your own with past papers`,
          effect: (st) => {
            st.education.studyEffort = 'hard';
            if(canFamilyAffordTutor)hireTutor(st);
            st.player.vitals.stress = clamp(st.player.vitals.stress + 14);
            recordJournal(
              st,
              canFamilyAffordTutor
                ? `You threw yourself into ${examName} prep backed by ${tutorLabel}.`
                : `Without private tutoring money, you committed to disciplined self-study for ${examName}.`,
              'career'
            );
          }
        },
        {
          label: 'Keep a balanced study routine (steady academic growth)',
          effect: (st) => {
            st.education.studyEffort = 'normal';
            recordJournal(st, `You balanced ${examName} coursework with friendships and sleep.`, 'career');
          }
        },
        {
          label: 'Coast through classes and focus on street smarts & hobbies',
          effect: (st) => {
            st.education.studyEffort = 'coasting';
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6);
            recordJournal(st, `You treated secondary school lightly, saving your energy for life outside the classroom.`, 'career');
          }
        }
      ]
    };
}

/* v2.47.2 — the named school matters: its own academicBoost (a real field
   on every SCHOOLS row, previously written but never read) scales the tier
   baseline, so two private schools genuinely differ and a weak private can
   lag a strong state school. DESIGN CALL (game balance, not a real-world
   figure): baselines chosen so the average school in each tier keeps the
   old flat value (state 0.8, private ~1.5 at the mean 1.32-1.58 boost,
   international ~2.4) — era balance is unchanged, only the spread is new. */
const SCHOOL_TIER_BASE = { state: 0.8, private: 1.0, international: 1.5 };
export function schoolYearlyBoost(S, school) {
  const tier = school?.tier || S?.education?.schoolTier || 'state';
  const base = SCHOOL_TIER_BASE[tier] ?? 0.8;
  return Math.round(base * (Number(school?.academicBoost) || 1) * 100) / 100;
}
/* The boost in plain words. A pupil's studies do not grow "+0.96 a year" on
   any screen a person reads: about a point a year, about two, and so on. */
export function schoolBoostWords(S, school) {
  const n = Math.round(schoolYearlyBoost(S, school));
  return n <= 0 ? 'less than a point a year' : `about ${n} point${n === 1 ? '' : 's'} a year`;
}

/* The cause chain behind a school year's growth, for the Education tab's
   "what this school does for you": each input in plain words. */
export function schoolGrowthCauseRows(S) {
  const edu = S.education;
  const school = getSchoolsFor(S.country, S.year).find(sc => sc.id === edu.schoolId);
  const rows = [];
  rows.push({ label: edu.schoolName || (school ? school.name : 'Your school'), detail: school
    ? `${school.tier === 'state' ? 'State' : school.tier === 'private' ? 'Private' : 'International'} school in ${school.city || 'your city'}. On its own it adds ${schoolBoostWords(S, school)} to your studies.`
    : `A school of this kind adds ${schoolBoostWords(S, null)} to your studies.` });
  rows.push({ label: 'Your effort', detail: edu.studyEffort === 'hard' ? 'Studying hard adds about 2 points a year before the slow-down near the top, and it trains your mind. It adds stress too.' : edu.studyEffort === 'normal' ? 'Steady effort adds about a point a year before the slow-down near the top.' : 'Coasting lets your marks slip by about 2 points a year.' });
  rows.push({ label: 'Tutoring', detail: edu.privateTutoring ? 'Tutoring adds about a point a year while it is paid for.' : 'No tutoring this year.' });
  rows.push({ label: 'Your natural ability', detail: `Smarts ${Math.round(S.player.vitals.smarts)}/100: ${S.player.vitals.smarts >= 70 ? 'a quick mind, your studies grow faster' : S.player.vitals.smarts >= 45 ? 'an ordinary pace, neither helping nor holding you back much' : 'studying comes slower, so effort and tutoring matter more'}.` });
  rows.push({ label: 'Where it lands', detail: `Projected leaving-exam score today: ${examProjection(S)}/100 (74% studies, 26% ability, plus effort and tutoring at exam time).` });
  return rows;
}


/* v712 THE SCHOOL RECORD MOVES WITH THE STAGE. A life that went through primary into
   secondary kept its primary school on file: the stage advanced and nothing wrote the
   school he then attended, so the School file read "Neighbourhood government primary
   school" while the stage said "Ready for university". The stage change is now the one
   place that records the school for that stage, keeping his tier and city, and keeping
   his current school when it already fits the stage he is entering. */
/* A stage is read off the school's own name. "School" alone does not make a school a
   primary one: Tawfikia Secondary School is a school and is not for a six-year-old, so the
   primary test excludes anything that names a later stage. */
export { stageSchoolFits, schoolGenderFits } from '../core/stateTruth.js';
export function schoolFitsPupil(S, school, stage) {
  return stageSchoolFits(school?.name, stage) && schoolGenderFits(school?.name, S?.player?.gender);
}
/* A pending study-abroad application is a real commitment on the record:
   local enrolment waits for its decision, and every screen names it. */
export function pendingStudyApplication(S) {
  const apps = S?.legal?.pendingVisaApplications || [];
  return apps.find(a => a && (a.key === 'study_abroad' || a.kind === 'study')) || null;
}
export function pendingStudyName(S) {
  const app = pendingStudyApplication(S);
  if (!app) return null;
  return app.study?.uniName || app.study?.name || String(app.label || '').replace(/^Study abroad:\s*/, '') || 'a university abroad';
}
function schoolForStage(S, stage) {
  const edu = S.education;
  const pool = getSchoolsFor(S.country, S.year) || [];
  if (!pool.length) return null;
  const fits = (sc) => stageSchoolFits(sc.name, stage) && schoolGenderFits(sc.name, S.player?.gender);
  const city = String(S.city || '').toLowerCase();
  const current = pool.find(sc => sc.id === edu.schoolId) || null;
  if (current && fits(current)) return current;
  const candidates = pool.filter(fits);
  const tier = edu.schoolTier || current?.tier || null;
  /* The tier the family pays for outranks the city: a state pupil must not
     land in a paid international school at the next stage just because it
     is the one in his city. */
  return candidates.find(sc => String(sc.city || '').toLowerCase() === city && (!tier || sc.tier === tier))
    || candidates.find(sc => !tier || sc.tier === tier)
    || candidates.find(sc => String(sc.city || '').toLowerCase() === city)
    || candidates[0]
    || current;
}
/* The language a school teaches, at the level the years in it have reached.
   A newborn knows only the home language; English arrives with schooling.
   An Experimental Language School teaches in English from the first year, so
   by twelve its pupil is past Basic — the card used to still read "English
   (Basic)" after six years there. Levels by age (game design): English-medium
   (experimental/international/british/american/stem) Basic at 6, Intermediate
   at 9, Fluent at 12; a national school teaches English as a subject, Basic
   at 9, Intermediate at 15. French/German-system schools do the same for
   French/German. normalizeLanguages keeps the highest, so a certificate is
   never downgraded by a school year. */
export function ensureSchoolLanguage(S, school) {
  const edu = S.education;
  if (!school || !Array.isArray(edu.languages)) return;
  const age = Number(S.player?.age) || 0;
  if (age < 6) return;
  const sys = schoolSystemFor(school, S.country);
  const experimental = /experimental language/i.test(String(school.name || ''));
  const englishMedium = experimental || ['international', 'british', 'american', 'stem', 'ib'].includes(sys);
  const add = entry => { edu.languages = normalizeLanguages([...edu.languages, entry]); };
  if (sys === 'french') add(age >= 12 ? 'French (Fluent)' : age >= 9 ? 'French (Intermediate)' : 'French (Basic)');
  if (sys === 'german') add(age >= 12 ? 'German (Fluent)' : age >= 9 ? 'German (Intermediate)' : 'German (Basic)');
  const homeEnglish = ['gbr', 'usa', 'can', 'aus', 'sgp'].includes(S.country);
  if (!homeEnglish) {
    if (englishMedium) add(age >= 12 ? 'English (Fluent)' : age >= 9 ? 'English (Intermediate)' : 'English (Basic)');
    else if (age >= 15) add('English (Intermediate)');
    else if (age >= 9) add('English (Basic)');
  }
}

/* A school the card could only name plainly ("the local primary school")
   stays plain on the record. It does not turn into a named secondary
   school the family never chose. */
export function genericSchoolName(tier, stage) {
  const level = stage === 'primary' ? 'primary' : 'secondary';
  if (tier === 'international') return `An international ${level} school`;
  if (tier === 'private') return `A private ${level} school`;
  return `The local ${level} school`;
}
function recordSchoolForStage(S, stage) {
  const sc = schoolForStage(S, stage);
  if (!sc) return null;
  const edu = S.education;
  edu.schoolId = sc.id;
  edu.schoolName = edu.schoolNameGeneric ? genericSchoolName(sc.tier, stage) : sc.name;
  edu.schoolTier = sc.tier;
  ensureSchoolLanguage(S, sc);
  return sc;
}

export function tickEducationYearly(S) {
  const age = S.player.age;
  /* Six-lives D: an impossible stage for the age is repaired to the
     age's own stage before fees, reviews or transitions read it. */
  if (age < 6 && S.education.stage !== 'infancy') { S.education.stage = 'infancy'; S.education.schoolId = null; S.education.schoolName = null; }
  else if (age >= 6 && age < 12 && ['middle', 'high', 'graduated_high', 'university', 'completed'].includes(S.education.stage) && !S.education.university) S.education.stage = 'primary';
  const cObj = getCountry(S.country);
  const edu = S.education;

  /* THE TEACHER OF THE YEAR JUST ENDED, captured before anything below moves
     the pupil: a stage change, a fee-driven move to a state school, or
     graduation must not hand the review to a teacher who never taught him.
     Effort and tutoring are captured with it, before tutoring expires. A
     pupil who only starts school this tick (age 6) has no year to review. */
  const reviewTeacher = age >= 7 && ['primary', 'middle', 'high'].includes(edu.stage)
    ? ensureTeacherRecord(S) : null;
  const reviewSnapshot = { effort: edu.studyEffort, privateTutoring: !!edu.privateTutoring };

  /* Age 6: Start Primary School */
  if (age === 6 && edu.stage === 'infancy') {
    edu.stage = 'primary';
    const schools = getSchoolsFor(S.country, S.year);
    /* v711: ONE SCHOOL PER LIFE. This used to fall back to schools[0] whenever the stored
       school was not in this year's list, so a life whose school was chosen at 5 silently
       started primary at the neighbourhood state school while the Education tab still
       named the one he picked. A stored school is kept; the default is used only when
       there is no school at all. */
    const chosen = schools.find(s => s.id === edu.schoolId) || (edu.schoolId ? null : schoolForStage(S, 'primary'));
    if (chosen) {
      edu.schoolId = chosen.id;
      if (!edu.schoolNameGeneric) edu.schoolName = chosen.name;
      edu.schoolTier = chosen.tier;
    }
    if (chosen) ensureSchoolLanguage(S, chosen);
    recordJournal(S, `Started primary school at ${edu.schoolName}.`, 'milestone');
  }

  /* A weak year can mean repeating it. Coasting with low marks holds the
     stage for a year; the second time through, marks recover some ground.
     Nobody repeats twice for the same stage. */
  const repeatHold = (stage, bar) => {
    if (edu.repeatedStage === stage) return false;
    if (edu.studyEffort !== 'coasting' || edu.academicSkill >= bar) return false;
    edu.repeatedStage = stage;
    edu.repeatedYears = (edu.repeatedYears || 0) + 1;
    edu.academicSkill = clamp(edu.academicSkill + 4, 25, 99);
    recordJournal(S, `Your marks were too low to move up, so you repeat the year at ${edu.schoolName || 'school'}. It stings, and the work is easier the second time.`, 'education');
    return true;
  };
  if (age >= 12 && edu.stage === 'primary' && !repeatHold('primary', 42)) {
    edu.stage = 'middle';
    recordSchoolForStage(S, 'middle');
  }
  if (age >= 15 && edu.stage === 'middle' && !repeatHold('middle', 46)) {
    edu.stage = 'high';
    recordSchoolForStage(S, 'high');
    queueScene(S, buildHighSchoolStrategyScene(S));
  }

  /* A named high school recorded for a primary or middle pupil by an
     older save (Bronx High School of Science at age ten) is replaced by
     a school that fits, keeping tier and city, before fees or language
     read it. A secondary/academy name can be an all-through school, so
     only the high-school-only names are repaired here; the school list
     locks every misfit row and the fee fallback never picks one. */
  if (['primary', 'middle'].includes(edu.stage) && edu.schoolName
      && /\bhigh school\b|lyc[e\u00e9]e|gymnasium/i.test(edu.schoolName)
      && !/middle|preparatory|prep\b|primary|elementary/i.test(edu.schoolName))
    recordSchoolForStage(S, edu.stage);

  /* v720 the attended school's own language sits on the record, whichever way he got there
     (chosen at five, changed at ten, or moved by a stage). */
  if(['primary','middle','high'].includes(edu.stage)){
    const attended = getSchoolsFor(S.country,S.year).find(sc=>sc.id===edu.schoolId);
    ensureSchoolLanguage(S, attended);
    /* No Thanaweya track at 12: below the choosing age the record holds no
       track; at that age the school's own track is put on it. */
    /* A curriculum system (IB, British, American) is the school's own from
       day one; only the home-system track — Thanaweya in Egypt — waits for
       the choosing age. */
    const homeSys = HOME_SYSTEM[S.country] || 'national';
    const curTrack = (SCHOOL_TRACKS[S.country] || []).find(tr => tr.id === edu.trackId);
    if (age < trackMinAge(S) && curTrack && trackSystemFor(curTrack, S.country) === homeSys) edu.trackId = null;
    else if (!edu.trackId && attended) syncTrackToSchool(S, attended);
  }

  if(['primary','middle','high'].includes(edu.stage)&&edu.schoolPaidYear!==S.year){
    settleSchoolFee(S);
    edu.schoolPaidYear=S.year;
  }
  // Tutoring is purchased for the current school year, not a lifetime free boost.
  if(edu.privateTutoring&&edu.tutorPaidYear!==S.year){edu.privateTutoring=false;recordJournal(S,'Your paid tutoring period ended. Renew it from the Education tab if you still want it.','career');}

  /* Annual Academic Skill growth during K-12 */
  if (['primary', 'middle', 'high'].includes(edu.stage)) {
    const schoolBoost = schoolYearlyBoost(S, getSchoolsFor(S.country, S.year).find(sc => sc.id === edu.schoolId));
    const effortBoost = edu.studyEffort === 'hard' ? 2.2 : edu.studyEffort === 'normal' ? 0.8 : -1.6; /* Slice E: normal effort holds roughly steady; coasting really falls behind */
    /* Weak28-C: subject tutoring and a recorded learning need join the
       same growth line, bounded: tutoring of both kinds together caps
       at 1.6 a year, an unsupported recorded need drags at most 1.2,
       support lifts 0.4. No record, no change. */
    const tutorBoost = Math.min(1.6, (edu.privateTutoring ? 1.2 : 0) + playerTutoringGrowthAdj(S));
    const learningAdj = playerNeedGrowthAdj(S);
    /* Marks slow down near the top and can fall when coasting. The slow-down
       starts late on purpose: with the old curve even a tutored pupil who
       worked hard at a top school for twelve years scored about 90, under
       the real public cutoffs for medicine (93.2 in 2024), dentistry,
       pharmacy and physiotherapy, so those majors were shut to everyone.
       Now sustained hard study with tutoring at a state school reaches the
       low nineties, hard study alone the mid eighties, and normal effort
       the high sixties: clinical majors are hard, not impossible. Game
       design numbers; the cutoffs themselves are the real ones. */
    /* A child's smarts cannot sit at 99-100 from age 8 to 12: scene and club
       nudges stacked a gifted seed straight to the ceiling and pinned it
       there while the school score read 70. The yearly tick caps smarts by
       age (90 at 8, 94 at 12, 99 at 17 — game design), and ability pulls
       marks toward it, so a bright child's score cannot lag 30 points
       behind the mind the card claims. */
    const smartsCap = Math.min(99, 82 + age);
    if (S.player.vitals.smarts > smartsCap) S.player.vitals.smarts = smartsCap;
    const catchUp = Math.max(0, (S.player.vitals.smarts - 18) - edu.academicSkill) * 0.05;
    const rawGain = schoolBoost + effortBoost + tutorBoost + learningAdj + (S.player.vitals.smarts - 55) * 0.03 + catchUp;
    const gain = rawGain > 0 ? rawGain * clamp((115 - edu.academicSkill) / 60, 0.25, 1) : rawGain;
    edu.academicSkill = clamp(edu.academicSkill + gain, 20, 97);
    if (edu.studyEffort === 'hard') {
      if (S.player.vitals.smarts < 85) S.player.vitals.smarts = clamp(S.player.vitals.smarts + 1);
      S.player.vitals.stress = clamp(S.player.vitals.stress + 4);
    }
  }

  /* THE YEARLY REVIEW, signed by the teacher who taught the year. It reads the
     grade the growth above left, the year's journal, effort, tutoring and the
     previous review; the full text lives on the Education tab, the journal
     carries one line naming the teacher and the mark. Then the current
     teacher is re-read, so a stage change or a fee-driven school move above
     names the new teacher from this September, with the old one archived. */
  if (reviewTeacher) {
    const review = writeSchoolReview(S, reviewTeacher, reviewSnapshot);
    if (review) {
      /* Keyed by person and which of their reviews this is, in words: a
         "(school year YYYY)" tail is digits, and the repeat cap strips
         digits, so it never made the line a new record. */
      recordJournal(S, schoolReviewJournalLine(review), 'school');
    }
  }
  if (['primary', 'middle', 'high'].includes(edu.stage) && age < 18) ensureTeacherRecord(S);

  /* Age 17->18 Transition: Sit National Secondary Exam & Issue Adult ID/Passport! */
  if (age === 18 && edu.stage === 'high') {
    if (S.legal.passports.length > 0) {
      /* v624 - A PASSPORT IS NOT RE-DATED OVER THE VISAS ALREADY IN IT. This wrote the current year over the booklet at 18,
         so his passport read issued 1996 while carrying a UK visa issued in 1994: a stamp older than the book it sits in.
         The book is dated the year before the earliest foil it carries, and keeps the country's validity from there; with
         no foil, nothing changes. */
      const pp = S.legal.passports[0];
      const valid = cObj.passportValidityYears || 7;
      let earliestVisa = Infinity;
      for (const v of (S.legal.touristVisas || [])) { const y = Number(v && v.issuedYear); if (Number.isFinite(y) && y < earliestVisa) earliestVisa = y; }
      const issued = Number.isFinite(earliestVisa) && earliestVisa < S.year ? earliestVisa - 1 : S.year;
      pp.issuedYear = issued;
      pp.expiresYear = issued + valid;
    }
    /* Weak28-C: exam accommodation (extra time etc.) and subject
       tutoring join the score, tutoring of both kinds capped at +3. */
    const rawScore = edu.academicSkill * 0.74 + S.player.vitals.smarts * 0.26 + (edu.studyEffort === 'hard' ? 3 : edu.studyEffort === 'coasting' ? -4 : 0) + Math.min(3, (edu.privateTutoring ? 2 : 0) + playerTutoringExamAdj(S)) + playerExamAccommodationAdj(S) + randInt(S, -3, 5);
    const finalScore = clamp(Math.round(rawScore), 30, 99);
    edu.examFailed = finalScore < 45;
    edu.highSchoolScore = finalScore;
    edu.stage = 'graduated_high';
    /* The final review above was the last one this teacher signs; graduation
       archives the record instead of leaving a current teacher on an adult. */
    closeTeacherRecord(S, 'graduated');

    const dad = S.relations.fatherId ? S.people[S.relations.fatherId] : null;
    if (dad && dad.alive) {
      if (finalScore >= 88) rememberDeed(S, dad, 'proud_moment', `Scored ${finalScore}% in ${cObj.examSystem.name}!`, { affection: 10, respect: 15 });
      else if (finalScore < 58 && dad.traits.pride >= 68) rememberDeed(S, dad, 'disappointed', `Disappointed by ${finalScore}% exam result.`, { respect: -8 });
    }

    /* Realistic Family Coming-of-Age Graduation Seed for Middle / Affluent / Wealthy Households */
    const gradGiftFactors = { struggling: 0, working: 0.12, middle: 0.45, upper_middle: 1.25, wealthy: 3.20, very_wealthy: 3.20 };
    const giftMult = gradGiftFactors[S.familyTier] || 0;
    if (giftMult > 0) {
      const midMo = eraSalary(cObj.annualSalaryTiers2026.mid / 12, S.country, S.year);
      const wantedGift=Math.round(midMo*giftMult);
      const gradSeed=chargeFamilyEducation(S,wantedGift)?wantedGift:0;
      // One gift, split 65% savings / 35% cash (was: 100% to savings PLUS
      // 35% to cash — the family was accidentally gifting 135%).
      moveBalance(S, 'savings', Math.round(gradSeed * 0.65), 'Family coming-of-age graduation gift (savings share)', 'family');
      walletMove(S, Math.round(gradSeed * 0.35), `Family coming-of-age graduation gift`, 'family');
    }

    recordJournal(
      S,
      edu.examFailed
        ? `Results day: your admission score is ${finalScore}/100. Most university courses are shut to you at that score. Work, a trade, or studying and sitting again are the honest routes.`
        : `Results day: your admission score is ${finalScore}/100. University and career paths are now open.`,
      'milestone'
    );

    presentPostHighSchoolCrossroads(S);
  }

  /* Slice E resit: a failed leaving exam can be sat again at 19 or 20.
     A year of study moves the score; it is not a free pass and the second
     result replaces the first on the record. */
  if ((age === 19 || age === 20) && edu.stage === 'graduated_high' && edu.examFailed && !edu.university) {
    edu.examAttempts = (edu.examAttempts || 1) + 1;
    edu.academicSkill = clamp(edu.academicSkill + (edu.studyEffort === 'hard' ? 7 : edu.studyEffort === 'coasting' ? -2 : 4) + (edu.privateTutoring ? 3 : 0), 20, 97);
    const resit = clamp(Math.round(edu.academicSkill * 0.74 + S.player.vitals.smarts * 0.26 + playerExamAccommodationAdj(S) + randInt(S, -5, 5)), 30, 99);
    edu.highSchoolScore = resit;
    edu.examFailed = resit < 45;
    recordJournal(S, edu.examFailed
      ? `You sat the leaving exam again and scored ${resit}/100. It is still below the pass mark, so university stays shut for now.`
      : `You sat the leaving exam again and scored ${resit}/100. This time you passed, and university paths are open.`, 'milestone');
  }

  /* Strict High-School / Tansik Age-Out Invariant (Fixes M2: never a schoolboy at 21+!) */
  if (age >= 21 && edu.stage === 'graduated_high' && !edu.university) {
    edu.stage = 'completed';
    S.money.parentalAllowanceActive = false;
    evaluateConscriptionCheck(S);
  }
}

const CLINICAL_MAJOR_IDS = new Set(['medicine', 'dentistry', 'pharmacy', 'nursing', 'veterinary', 'physiotherapy']);

export function uniSupportsMajor(uniName, majorId) {
  if (CLINICAL_MAJOR_IDS.has(majorId)) {
    const n=String(uniName||'');
    /* Egypt: the public universities run the clinical faculties (medicine,
       dentistry, pharmacy, nursing, veterinary, physiotherapy) — Cairo was
       the only one listed, so a Thanaweya score that cleared Mansoura or
       Alexandria medicine still had nowhere to go. Private clinical
       faculties are the named ones that run them (MUST and 6 October:
       medicine/dentistry/pharmacy; MSA: dentistry/pharmacy/physiotherapy;
       MIU: pharmacy). AUC/GUC/BUE/AASTMT/Nile run no clinical faculty. */
    if (/^(Cairo University|Alexandria University|Ain Shams University|Mansoura University|Tanta University|Zagazig University|Helwan University|Assiut University|Menoufia University)$/.test(n)) return true;
    if (/Misr University for Science and Technology|6 October University/.test(n)) return ['medicine','dentistry','pharmacy','physiotherapy'].includes(majorId);
    if (/Modern Sciences and Arts University/.test(n)) return ['dentistry','pharmacy','physiotherapy'].includes(majorId);
    if (/Misr International University/.test(n)) return majorId==='pharmacy';
    return (majorId==='medicine' && /^(UCL|NUS|Harvard)$/.test(n)) || (majorId==='dentistry' && n==='NUS')
      || (/Karolinska/i.test(n));
  }
  const name=String(uniName||'');
  if (name==='Harvard') return ['engineering','cs','psychology','law'].includes(majorId);
  if (/Karolinska/i.test(name)) return CLINICAL_MAJOR_IDS.has(majorId)||majorId==='psychology';
  if (/HEC|Bocconi|Singapore Management|^SMU$|FGV/i.test(name)) return ['business','cs','law','psychology'].includes(majorId);
  if (/Delft|ETH Zurich|EPFL|KTH|Chalmers|KFUPM|King Fahd|Polytechnique|Politecnico|Fictional.*Technology|Middle East Technical|Istanbul Technical/i.test(name)) return ['engineering','architecture','cs'].includes(majorId);
  if (/Sciences Po/i.test(name)) return ['business','law','media','psychology'].includes(majorId);
  if (majorId==='vocational') return false; // University list is not a trade-school directory.
  return true;
}

/* ============================================================================
   v2.7 — EXAM PROJECTION, TANSIK CUTOFFS, LOCK REASONS, AFFORDABILITY,
   TRACK/SCHOOL SYSTEMS. One source of truth: the Education tab, the
   crossroads scenes and the apply actions all read these helpers, so a
   button can never promise what the action refuses.
   ========================================================================== */

/* Deterministic 0..1 hash — stable across renders, so a cutoff never
   changes between two looks at the same year. */
function hash01(str) {
  let h = 7;
  for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) % 997;
  return h / 997;
}

/* The exam projection: what the player would score IF they sat the national
   secondary exam today. Same shape as the real exam formula at age 18
   (academicSkill x 0.74 + smarts x 0.26), plus effort and tutoring — but no
   exam-day luck, because this is a projection, not a result. Studying hard
   raises it, coasting lowers it. */
export function examProjection(S) {
  const edu = S.education;
  const skill = edu.academicSkill || 0;
  const smarts = S.player.vitals.smarts || 55;
  const effortAdj = edu.studyEffort === 'hard' ? 3 : edu.studyEffort === 'coasting' ? -4 : 0;
  const tutorAdj = Math.min(3, (edu.privateTutoring ? 2 : 0) + playerTutoringExamAdj(S)) + playerExamAccommodationAdj(S);
  return clamp(Math.round(skill * 0.74 + smarts * 0.26 + effortAdj + tutorAdj), 30, 99);
}

export function hasExamResult(S) {
  return S.education.highSchoolScore != null;
}

/* The score a major needs at ONE university in ONE year. Egypt: the real
   national minimum (2024, or 2023 when the game year is 2023) as the base,
   plus a modelled per-university spread and a small modelled yearly drift —
   so no two public universities ever show the same table. Other countries:
   the major's base bar plus a modelled per-university spread. Private
   universities take 12 points off the bar (the long-standing rule: private
   admission is easier, the fees are the barrier). Returns
   { cutoff, modelled } — modelled is true whenever the base is not a real
   published national figure for that year. */
export function tansikCutoffFor(countryId, uni, majorId, year) {
  const major = MAJORS.find(m => m.id === majorId);
  if (!major) return { cutoff: 60, modelled: true };
  let base = major.minExam;
  let realBase = false;
  if (countryId === 'egy') {
    const table = EGY_TANSIK_REAL[year];
    if (table && table[majorId] != null) {
      base = table[majorId];
      realBase = true;
    } else if (EGY_TANSIK_REAL[2024][majorId] != null) {
      base = EGY_TANSIK_REAL[2024][majorId];
    }
  }
  let delta = 0;
  /* Yearly movement, modelled: one cohort shift per country and year, so
     the whole table moves together (as in real life) and is never identical
     two years running — while the gap between universities keeps its real
     order (Mansoura, Alexandria and Cairo highest, regional lowest). The
     shift steps 0.35 points a year on a 7-year cycle, so adjacent years
     always differ; the small per-country term keeps countries from moving
     in lockstep. */
  const yearShift = (((year % 7) - 3) * 0.35) + ((hash01(countryId) - 0.5) * 0.6);
  if (uni.sector === 'public') {
    if (countryId === 'egy') {
      const name = String(uni.name || '').toLowerCase();
      for (const [key, d] of Object.entries(EGY_TANSIK_UNI_DELTA)) {
        if (name.includes(key)) { delta = d; break; }
      }
    } else {
      delta = (hash01(`${uni.id}|${majorId}`) - 0.5) * 3;
    }
  }
  let cutoff = base + delta + yearShift;
  /* Private admission is easier than the public tansik bar — the fees are
     the barrier, not the score (modelled: 10 points under the public bar
     in Egypt, 5 on the selectivity index elsewhere). */
  if (uni.sector === 'private') cutoff -= countryId === 'egy' ? 10 : 5;
  if (countryId !== 'egy') {
    // A labelled game selectivity index, not a percentage from real admissions.
    const offsets={medicine:7,dentistry:6,pharmacy:4,engineering:3,architecture:2,cs:4,psychology:-1,business:0,law:2,media:-4,education:-5};
    cutoff=(uni.cutoff ?? 70)+(offsets[majorId]??0)+yearShift+(hash01(`${uni.id}|${majorId}`)-.5)*2-(uni.sector==='private'?5:0);
  }
  cutoff = clamp(Math.round(cutoff * 10) / 10, 40, 99);
  return { cutoff, modelled: !(countryId === 'egy' && realBase) };
}

export function eligibleMajorsFor(S, uni, score = null) {
  const s = score ?? S.education.highSchoolScore ?? Math.round(S.education.academicSkill || 65);
  return programsForCountry(S.country,uni,S.year).filter(m => (!m.graduateEntry || S.education.degrees.length > 0) && s >= tansikCutoffFor(S.country, uni, m.id, S.year).cutoff && uniSupportsMajor(uni.name, m.id) && !S.education.degrees.includes(m.id));
}

export function presentPostHighSchoolCrossroads(S) {
  const cObj = getCountry(S.country);
  const score = S.education.highSchoolScore || 65;
  const unis = getUniversitiesFor(S.country, S.year, S.player.gender);

  /* Full university list: every university in the country is a choice.
     Picking one opens the major picker — the PLAYER picks the major,
     the game never picks it for them. */
  const choices = unis.map(uni => {
    const majors = eligibleMajorsFor(S, uni, score);
    const tuit = annualUniversityBudget(S,uni);
    const range=universityBudgetRange(S,uni,majors);
    const aff = universityAffordability(S, uni);
    return {
      label: `${uni.name}, ${universitySectorLabel(uni)}${range.max > 0 ? ` · about ${aboutMoney(range.min, S.country)}${range.max!==range.min?` to ${aboutMoney(range.max,S.country)}`:''} a year` : ''} · ${majors.length} major${majors.length === 1 ? '' : 's'} open to you (score ${score}%) · ${aff.short}`,
      available: st => eligibleMajorsFor(st, uni, score).length > 0,
      lockReason: `No majors meet your current admission score at ${uni.name}.`,
      effect: (st) => {
        presentUniversityMajorPicker(st, uni);
      }
    };
  });

  if (studyAbroadOpen(S)) choices.push({ exit: true, label: 'Study abroad (admission, English and funding rules apply)', effect: st => presentAbroadDestinations(st) });
  choices.push({
    exit: true,
    label: 'Skip university and start work now',
    effect: (st) => {
      st.education.stage = 'completed';
      st.money.parentalAllowanceActive = false;
      recordJournal(st, `You chose to enter adult working life directly after ${cObj.examSystem.name}.`, 'career');
      evaluateConscriptionCheck(st);
    }
  });

  queueScene(S, {
    key: 'post_highschool_choice',
    navigation: true,
    category: 'career',
    title: 'After school: university or work?',
    text: `Your admission score is ${score}/100. Browse a university to see eligible majors and funding, or start working. ${unis.length ? '' : ' No universities are listed for this country and year.'}`,
    choices
  }, true);
}

export function presentUniversityMajorPicker(S, uni) {
  const cObj = getCountry(S.country);
  const score = S.education.highSchoolScore || 65;
  const majors = eligibleMajorsFor(S, uni, score);
  const tuit = annualUniversityBudget(S,uni);
  const aff = universityAffordability(S, uni);

  const choices = majors.map(m => ({
    label: `${m.label} (${m.level}, ${m.years} years, about ${aboutMoney(annualUniversityBudget(S,uni,m.id),S.country)} a year). Entry index ${tansikCutoffFor(S.country, uni, m.id, S.year).cutoff}/100 at ${uni.name}. Your score: ${score}%.`,
    available: st => universityAffordability(st, uni,m.id).status !== 'cannot',
    lockReason: universityAffordability(S, uni, m.id).line + ' Options: a scholarship (Education tab), a cheaper university, or work first.',
    effect: (st) => {
      applyToUniversity(st, uni.id, m.id);
    }
  }));
  choices.push({
    exit: true,
    label: 'Choose a different university',
    effect: (st) => {
      presentPostHighSchoolCrossroads(st);
    }
  });
  choices.push({
    exit: true,
    label: 'Decide later, leave university for now',
    effect: (st) => {
      st.education.stage = 'completed';
      st.money.parentalAllowanceActive = false;
      recordJournal(st, `You left ${uni.name} undecided after ${cObj.examSystem.name}.`, 'career');
      evaluateConscriptionCheck(st);
    }
  });

  queueScene(S, {
    key: `pick_major_${uni.id}_${S.year}`,
    navigation: true,
    category: 'career',
    title: `${uni.name}: Pick Your Major`,
    text: `Select a programme to see its annual budget. Your admission score is ${score}/100. ${uni.feeBasis || 'Fees here are estimates, not official quotes.'} Clinical programmes require additional supervised training and licensing; a degree alone is not a licence.`,
    choices
  }, true);
}

// Restore only supported, still-valid education decisions. Rebuild on a
// queue-only shadow so loading does not count a second event or change RNG.
export function restoreEducationDecision(S, saved) {
  const key = String(saved?.key || '');
  const shadow = { ...S, activeScene: null, sceneQueue: [], sceneCounts: {}, titleCounts: {}, cooldowns: {} };
  if (key === 'high_school_strategy') {
    if (S.education.stage !== 'high') return null;
    return { ...saved, ...buildHighSchoolStrategyScene(S) };
  } else if (key === 'post_highschool_choice') {
    if (S.education.university || !['graduated_high', 'completed'].includes(S.education.stage)) return null;
    presentPostHighSchoolCrossroads(shadow);
  } else if (key.startsWith('pick_major_')) {
    if (S.education.university) return null;
    const uni = getUniversitiesFor(S.country, S.year).find(u => key === `pick_major_${u.id}_${S.year}`);
    if (!uni) return null;
    presentUniversityMajorPicker(shadow, uni);
  } else if (key.startsWith('abroad_')) {
    const r = restoreAbroadDecision(S); return r ? { ...saved, ...r } : null;
  } else return null;
  return shadow.activeScene ? { ...saved, ...shadow.activeScene } : null;
}

export function enrollInUniversity(S, uniObj, majorId, scholarshipPct = 0) {
  /* One enrolment gate for every caller (domestic application, study abroad):
     the university record carries its own country — a missing one is refused,
     never read as the player's country, which would price a foreign degree
     in home money and stamp the degree with the wrong country. */
  if (!uniObj?.country) return {ok:false,msg:'That university record has no country.'};
  if (S.education.university) return {ok:false,msg:'You are already enrolled at university. Finish or leave first.'};
  if (S.player.age < 18) return {ok:false,msg:'University opens at 18, after your secondary exam.'};
  if (!['graduated_high', 'completed'].includes(S.education.stage)) return {ok:false,msg:'Finish secondary school and sit the national exam first.'};
  if ((S.education.degrees || []).includes(majorId)) return {ok:false,msg:'You already hold a degree in this subject.'};
  const major = degreeProgramFor(uniObj.country,majorId,uniObj,S.year);
  if (!major) return {ok:false,msg:'Unknown programme.'};
  if (!uniSupportsMajor(uniObj.name,majorId)) return {ok:false,msg:'Programme not available here.'};
  if (major.graduateEntry && !S.education.degrees.length) return {ok:false,msg:'A first degree is required for this professional pathway.'};
  const annualTuition = annualUniversityBudget(S,uniObj,majorId);

  const uniName = canonicalUniversityName(uniObj.name, uniObj.id);
  S.education.stage = 'university';
  S.education.university = {
    id: uniObj.id,
    name: uniName,
    country: uniObj.country,
    majorId: major.id,
    majorLabel: major.label,
    yearInProgram: 1,
    enrolledMonth:S.year*12+S.month,elapsedMonths:0,progressMonth:S.year*12+S.month,
    totalYears: major.years,
    qualificationLevel:major.level,
    pathwayNote:major.note,
    annualTuition,
    scholarshipPct
  };

  if (S.legal.military.applicable && S.legal.military.status === 'deferred_minor') {
    S.legal.military.status = 'deferred_student';
  }



  spawnUniversityPeer(S, uniName, major.label);
  /* Four-lives Slice A: enrolling moves you to the university's city.
     MIT is in Cambridge, not Chicago; Hull is not Manchester. The
     move is journalled in the same line, never a silent teleport. */
  const uniCity = universityCity(uniObj, S.year);
  let moveNote = '';
  if (uniCity && uniObj.country === S.country && uniCity !== S.city) {
    moveNote = ` You moved from ${S.city} to ${uniCity} for university.`;
    S.city = uniCity;
    if (S.housing && ['small_town', 'village'].includes(S.housing.settlement)) S.housing.settlement = 'suburb';
  }
  S.education.university.city = uniCity || S.city;
  recordJournal(S, `Matriculated at ${uniName} reading ${major.label} (${major.years}-year program).${moveNote}`, 'milestone');
  /* Two-lives Slice C: enrolling from the Education tab clears the Gazette
     post-school decision, so the same choice is never offered twice and a
     second enrolment cannot be started from a stale card. */
  clearScenesByKey(S, scene => scene?.key === 'post_highschool_choice' || String(scene?.key || '').startsWith('pick_major_'));
  return { ok: true };
}

/* ============================================================================
   EDUCATION ACTIONS (v2.5) — choose/change school, track, study effort,
   tutor, clubs, named scholarships, internships, university applications.
   Every money move goes through the ledger; every outcome is journaled.
   ========================================================================== */

export function ensureEduExtras(S) {
  const edu = S.education;
  if (edu.trackId === undefined) edu.trackId = null;
  if (!Array.isArray(edu.clubs)) edu.clubs = [];
  if (!Array.isArray(edu.scholarships)) edu.scholarships = [];
  if (!Array.isArray(edu.internships)) edu.internships = [];
  if (edu.awardedScholarship === undefined) edu.awardedScholarship = null;
  return edu;
}

/* v719 - one charge, one record. The amount is the year's fee taken once, in the month the school
   year rolls over; nothing here turns it into a monthly figure. The row and the journal line name
   the school, the school year and the pocket it came from, so money that moves is never invisible. */
function recordSchoolFeeCharge(S, school, fee, payer) {
  const edu = S.education;
  const amount = Math.round(Number(fee) || 0);
  const month = Math.max(1, Math.min(12, Number(S.month) || 1));
  if (!Array.isArray(edu.feeCharges)) edu.feeCharges = [];
  const prev = edu.feeCharges[edu.feeCharges.length - 1];
  edu.feeCharges.push({ year: S.year, month, amount, payer, school: school?.name || edu.schoolName || 'your school', schoolYear: S.year, country: S.country });
  edu.feeCharges = edu.feeCharges.slice(-12);
  /* Ledger records every year; journal only when something changed. */
  if (prev && prev.amount === amount && prev.payer === payer && prev.school === (school?.name || edu.schoolName)) return;
  const money = formatMoney(amount, S.country);
  const text = payer === 'family'
    ? `School fees: ${money} for ${edu.schoolName} (school year ${S.year}), paid from your family's savings.`
    : payer === 'self'
      ? `School fees: ${money} for ${edu.schoolName} (school year ${S.year}), paid from your own money.`
      : `School fees: ${money} for ${edu.schoolName} (school year ${S.year}) could not be paid by you or your family, so this school year was waived.`;
  recordJournal(S, text, 'money');
}

/* v720 ONE FACT FOR THE SCHOOL FEE. The card and the yearly charge decided the payer separately, so
   a card could say "you pay it" for a fee nobody could pay, and the year was then stamped paid with
   no money moved. Both read schoolFeePayer now: family, self, or cannot. */
export function schoolFeePayer(S, school) {
  const fee = school ? schoolAnnualFee(S, school) : 0;
  if (!(fee > 0)) return { fee: 0, payer: 'none' };
  if (familyCanAffordSchool(S, fee)) return { fee, payer: 'family' };
  if ((Number(S?.money?.cash) || 0) >= fee) return { fee, payer: 'self' };
  return { fee, payer: 'cannot' };
}

/* The realistic fallback is a state school, not only a strictly free one: no school in the Egyptian
   pool charges nothing, so the old zero-fee test could never fire there and the year was marked paid
   with nothing charged. */
function cheapestStateSchool(S) {
  const pool = (getSchoolsFor(S.country, S.year) || []).filter(sc => sc.tier === 'state');
  if (!pool.length) return null;
  /* The fallback school must take pupils at this stage: the cheapest
     state row in New York is a high school, and a seven-year-old whose
     fees went unpaid was moved into it. */
  const stage = S.education?.stage;
  const fitting = ['primary', 'middle', 'high'].includes(stage)
    ? pool.filter(sc => stageSchoolFits(sc.name, stage)) : pool;
  return (fitting.length ? fitting : pool).slice()
    .sort((a, b) => schoolAnnualFee(S, a) - schoolAnnualFee(S, b))[0];
}

/* The yearly charge, decided by the same helper the card reads. A fee neither pocket can pay moves
   him to the cheapest state school first; if that cannot be paid either the year is waived and the
   record says so, rather than being stamped paid in silence. */
export function settleSchoolFee(S) {
  const edu = S.education;
  let school = getSchoolsFor(S.country, S.year).find(sc => sc.id === edu.schoolId) || null;
  if (!school) return;
  let plan = schoolFeePayer(S, school);
  if (plan.payer === 'cannot') {
    const state = cheapestStateSchool(S);
    if (state && state.id !== school.id) {
      const left = school.name;
      edu.schoolId = state.id; edu.schoolName = state.name; edu.schoolTier = state.tier; edu.trackId = null;
      school = state;
      plan = schoolFeePayer(S, school);
      recordJournal(S, `Fees at ${left} could not be paid. You moved to ${school.name}.`, 'career');
    }
  }
  if (!(plan.fee > 0)) return;
  if (plan.payer === 'family' && chargeFamilyEducation(S, plan.fee)) { recordSchoolFeeCharge(S, school, plan.fee, 'family'); return; }
  if (plan.payer === 'self') { walletMove(S, -plan.fee, `Annual school fees: ${school.name}`, 'education'); recordSchoolFeeCharge(S, school, plan.fee, 'self'); return; }
  recordSchoolFeeCharge(S, school, plan.fee, 'waived');
}

/* One fee truth: the fee for a named school year. A choice made before the
   child starts quotes the starting year, not the year the card was read in,
   so the school-choice card and the Education tab cannot print two fees for
   the same first year. */
export function schoolAnnualFee(S, school, year = S.year) {
  return eraLocalCost(school.annualTuition2026 || 0, S.country, year);
}

/* Can the family cover a school fee without the player paying?
   Wealthy and upper-middle families cover any school; middle families
   cover fees up to about six months of a mid-tier salary; working and
   struggling families can only cover a free or near-free state school. */
export function familyCanAffordSchool(S,fee){return fee<=0||familyCoversUniversity(S,fee,S.country);}

/* ============================================================================
   v2.7 — LOCK REASONS, AFFORDABILITY, SCHOOL SYSTEMS. The tab shows a
   locked action with its plain reason instead of a live button that leads
   to a refusal; the apply functions below read the same helpers.
   ========================================================================== */

function hasCertifiedLanguage(S, re) {
  return hasCurrentLanguage(S,re);
}
/* IELTS 7 means certified English, not school "English (Basic)". A pass at
   IELTS/TOEFL stores 'English (C1)'; an international school stores
   'English (Fluent)'. Either counts. Exported: the gig system reads the
   same rule (one source of truth, not a second English check). */
export function hasCertifiedEnglish(S) {
  return hasCertifiedLanguage(S, /English \(C1\)|English \(advanced\)|English \(Fluent\)|IELTS/);
}

/* Why this scholarship cannot be applied for yet — null when it can.
   Gates, in order: age, degree, stage, score, language, work, leadership. */
export function scholarshipLockReason(S, sch) {
  const edu = S.education;
  if (S.player.age < 17) return 'Apply from age 17';
  if (sch.availableFrom && S.year < sch.availableFrom) return 'Not available until ' + sch.availableFrom;
  if(sch.country!=='eu'&&sch.country!==S.country)return 'Study-country scholarship, not available in your current country';
  if (sch.level === 'postgrad' && edu.degrees.length === 0) return 'Needs a degree';
  if (sch.level === 'undergrad' && edu.degrees.length > 0) return 'For students before their first degree';
  if (sch.level === 'undergrad' && !['graduated_high', 'completed', 'university'].includes(edu.stage)) {
    return 'Needs your secondary exam results first';
  }
  const bestScore = (sch.level === 'postgrad' || edu.degrees.length > 0)
    ? Math.round(edu.academicSkill || 0)
    : (edu.highSchoolScore ?? Math.round(edu.academicSkill || 0));
  if (bestScore < sch.minScore) return `Needs ${sch.minScore}% (about GPA ${sch.requiresGPA}), yours is about ${bestScore}%`;
  if (sch.requiresIELTS && !hasCertifiedEnglish(S)) return `Needs IELTS ${sch.requiresIELTS}`;
  if (sch.requiresGerman && !hasCertifiedLanguage(S, /German/)) return 'Needs German (Goethe B2)';
  if (sch.requiresFrench && !hasCertifiedLanguage(S, /French/)) return 'Needs French (TEF/DELF)';
  if (sch.requiresWork && (S.career.yearsExperience || 0) < sch.requiresWork) {
    return `Needs ${sch.requiresWork} year${sch.requiresWork === 1 ? '' : 's'} of work`;
  }
  if (sch.requiresLeadership && !edu.clubs.some(c => ['student_union', 'enactus'].includes(c))) {
    return 'Needs a leadership role (Student Union or Enactus)';
  }
  return null;
}

/* Why this internship cannot be applied for yet — null when it can. */
export function internshipLockReason(S, intn) {
  if (intn.availableFrom && S.year < intn.availableFrom) return 'Not available until ' + intn.availableFrom; /* Phase 6 era gate */
  const edu = S.education;
  if (!edu.university) return 'Enrol at university first';
  if(intn.country!==S.country)return 'Available in '+getCountry(intn.country).name+' only';
  if((edu.internships||[]).some(x=>x.status==='active'))return 'Finish the active training job first';
  const auth=canLegallyWorkInCurrentCountry(S);if(!auth.allowed||auth.sponsorSearch)return 'You need permission to work here';
  if(auth.partTimeOnly&&careerHours(S)+20>20)return 'A student visa allows 20 hours of work a week, and your job already uses them.';
  if(careerHours(S)+20>70)return 'Training job20h plus existing employment exceeds70h model limit';
  if (intn.requiresMajor.length && !intn.requiresMajor.includes(edu.university.majorId)) {
    return `For ${intn.requiresMajor.join('/').toUpperCase()} students, you study ${edu.university.majorLabel}`;
  }
  return null;
}

/* Who pays for a school move, and whether it is affordable — so the "Move
   here" button never leads to a dead refusal. */
export function schoolAffordability(S, school, year = S.year) {
  const fee = schoolAnnualFee(S, school, year);
  const familyPays = familyCanAffordSchool(S, fee);
  const youCanPay = S.money.cash >= fee;
  return { fee, familyPays, youCanPay, affordable: familyPays || youCanPay };
}

function cheapestPublicUniversity(S) {
  const pubs = getUniversitiesFor(S.country, S.year).filter(u => u.sector === 'public');
  if (!pubs.length) return null;
  return pubs.slice().sort((a, b) => (a.annualTuition2026 || 0) - (b.annualTuition2026 || 0))[0];
}

export function scholarshipPctOf(sch){return sch?.coverage==='full'?1:sch?.coverage==='partial'?0.5:0;}
function playerHasFullScholarship(S, uni) {
  const edu = S.education;
  if (!edu.awardedScholarship || !heldScholarshipLive(S) || !scholarshipPctOf(edu.awardedScholarship)) return null;
  const award=SCHOLARSHIPS.find(x=>x.id===edu.awardedScholarship.schId);if(award?.level==='postgrad')return null;
  if(award&&award.country!=='eu'&&award.country!==uni.country)return null;
  const req = edu.awardedScholarship.reqUni;
  if(req&&!(String(uni.id).includes(req)||(req==='auc'&&/american university in cairo/i.test(uni.name))))return null;
  const sch = SCHOLARSHIPS.find(x => x.id === edu.awardedScholarship.schId);
  return sch || { name: 'Your scholarship' };
}

/* Who pays for this university, and whether it is affordable — shown BEFORE
   the player chooses, never as a refusal after. status: 'covered' (family
   or scholarship pays), 'you-can-start' (you can pay the first year
   yourself, but nobody covers the years after), 'cannot'. */
export function universityAffordability(S, uni,majorId=null) {
  const edu=S.education;
  const annualTuition = annualUniversityBudget(S,uni,majorId);
  const cash = S.money.cash || 0;
  const sch = playerHasFullScholarship(S, uni);
  if (sch) {
    const pct=scholarshipPctOf(edu.awardedScholarship);
    return {
      annualTuition, status: pct>=1?'covered':'you-can-start', short: pct>=1?'scholarship pays it in full':'scholarship pays half',
      line: pct>=1?`Your ${scholarshipName(sch, S.year)} pays the university fees in full. You can afford this.`:`Your ${scholarshipName(sch, S.year)} pays half the university fees. You still need ${formatMoney(Math.round(annualTuition/2), S.country)} a year.`,
      paths: []
    };
  }
  if (annualTuition <= 0) {
    return {
      annualTuition, status: 'covered', short: 'free',
      line: 'No university fees to pay. You can afford this.',
      paths: []
    };
  }
  const programmeYears=majorId?(degreeProgramFor(S.country,majorId,uni,S.year)?.years||4):4;
  if (S.player.age < 30 && familyCoversUniversity(S, annualTuition, S.country,{years:programmeYears})) {
    return {
      annualTuition, status: 'covered', short: 'parents can pay from savings',
      line: `Your family covers ${formatMoney(annualTuition, S.country)} a year for the ${programmeYears}-year degree from savings (estimated family funds, after keeping an emergency buffer).`,
      paths: []
    };
  }
  const paths = [];
  const cheap = cheapestPublicUniversity(S);
  if (cheap && cheap.id !== uni.id) {
    paths.push(`A cheaper university: ${cheap.name} (public, ${formatMoney(annualUniversityBudget(S, cheap), S.country)}/yr).`);
  }
  paths.push('A full scholarship, see Named Scholarships below; winning one pays university fees in full.');
  paths.push(studentLoanOpen(S)
    ? `An estimated student loan can cover the degree. ${studentLoanTermsWords(S)} Payments and interest wait while you are enrolled in that degree; one student loan at a time.`
    : `There is no student-loan product in ${countryNameInSentence(S.country)} in ${S.year}, so a loan cannot cover these fees.`);
  paths.push('Work for a year first, save, then reapply.');
  if (cash >= annualTuition) {
    return {
      annualTuition, status: 'you-can-start', short: 'you can pay the first year yourself',
      line: `Your family cannot cover the ${formatMoney(annualTuition, S.country)} a year, but you hold ${formatMoney(cash, S.country)} in cash, enough for the first year, not for the years after.`,
      paths
    };
  }
  return {
    annualTuition, status: 'cannot', short: 'you cannot afford it yet',
    line: `Your family cannot cover the ${formatMoney(annualTuition, S.country)} a year, and ${cash < 0 ? cashHoldWords(cash, S.country) : `you hold only ${formatMoney(cash, S.country)} in cash`}.`,
    paths
  };
}

/* ============================================================================
   SCHOOL SYSTEMS (v2.7). The track follows the school. A track whose system
   is not the school's system needs a school that teaches it — the game says
   which school, what it costs and what is lost, before the player chooses.
   ========================================================================== */

/* Home system per country: the system a plain state/private school teaches. */
const HOME_SYSTEM = {
  egy: 'national', sau: 'national', uae: 'national', gbr: 'british', usa: 'american',
  deu: 'german', can: 'national', aus: 'national', nld: 'national', fra: 'french',
  jpn: 'national', ita: 'national', sgp: 'national', bra: 'national', ind: 'national',
  che: 'national', swe: 'national', tur: 'national'
};

const CROSS_SCHOOL_SYSTEMS = new Set(['british', 'american', 'french', 'ib', 'stem']);

/* Which school system a track belongs to. Tracks with no cross-system
   marker belong to the country's home system (e.g. AP/Honours in the USA,
   A-Levels in Britain, Thanaweya Amma in Egypt). */
export function trackSystemFor(track, countryId) {
  const s = `${String(track.id || '')} ${String(track.label || '')}`.toLowerCase();
  if (/igcse|a-level|alevel/.test(s)) return 'british';
  if (/american/.test(s)) return 'american';
  if (/\bib\b|international baccalaureate/.test(s)) return 'ib';
  if (/french|baccalaur|coll[eè]ge/.test(s)) return 'french';
  if (/stem/.test(s)) return 'stem';
  if (/german|deo|abitur|gymnasium|realschule/.test(s)) return 'german';
  if (/btec|vocational|cte|\bvet\b|tecnico|polytechnic/.test(s)) return 'vocational';
  return HOME_SYSTEM[countryId] || 'national';
}

/* Which school system a school teaches, from its name, then its tier. */
export function schoolSystemFor(school, countryId) {
  if (!school) return HOME_SYSTEM[countryId] || 'national';
  const n = String(school.name || '').toLowerCase();
  if (/stem/.test(n)) return 'stem';
  if (/british|english school|modern english/.test(n)) return 'british';
  if (/american/.test(n)) return 'american';
  if (/french|sainte|st-marc|saint-marc|collège/.test(n)) return 'french';
  if (/german|deo/.test(n)) return 'german';
  if (/\bib\b/.test(n)) return 'ib';
  if (school.tier === 'international') return 'international';
  return HOME_SYSTEM[countryId] || 'national';
}

export function trackSystemInfo(track, countryId) {
  return TRACK_SYSTEM_INFO[trackSystemFor(track, countryId)] || TRACK_SYSTEM_INFO.national;
}

/* Does this track need a different school than the player's current one?
   Only cross-system tracks (British/American/French/IB/STEM) away from home
   need their own school; in-system streams (Science vs Literary, AP vs
   standard, BTEC, Gymnasium vs Realschule) switch freely. */
export function trackNeedsOwnSchool(S, track) {
  const ts = trackSystemFor(track, S.country);
  if (!CROSS_SCHOOL_SYSTEMS.has(ts)) return false;
  if (ts === (HOME_SYSTEM[S.country] || 'national')) return false;
  const mySchool = getSchoolsFor(S.country, S.year).find(x => x.id === S.education.schoolId);
  const mySys = schoolSystemFor(mySchool, S.country);
  if (ts === mySys) return false;
  if (mySys === 'international' && ['british', 'american', 'french', 'ib'].includes(ts)) return false;
  return true;
}

/* Cheapest school teaching a system, for the "what it costs" line. */
export function cheapestSchoolForSystem(S, system) {
  const schools = getSchoolsFor(S.country, S.year)
    .filter(sc => schoolSystemFor(sc, S.country) === system
      || (system === 'ib' && schoolSystemFor(sc, S.country) === 'international'));
  if (!schools.length) return null;
  return schools.slice().sort((a, b) => (a.annualTuition2026 || 0) - (b.annualTuition2026 || 0))[0];
}

/* When a track is actually chosen. Thanaweya Amma Science/Literary is a
   secondary-school choice (age 15 in Egypt), not a preparatory one at 12;
   the same holds for Tawjihi and the other final-exam streams. School-type
   systems that really do split at 12 (Germany, Netherlands, Switzerland)
   keep 12. */
export function trackMinAge(S) {
  return ['deu', 'nld', 'che'].includes(S?.country) ? 12 : 15;
}

/* The curriculum follows the school record: an IB school puts the pupil
   on the IB track, never on Thanaweya framing left over from before. Before
   the track-choosing age there is no track on the record at all. */
export function syncTrackToSchool(S, school) {
  const edu = S.education;
  const sys = schoolSystemFor(school, S.country);
  if ((Number(S.player?.age) || 0) < trackMinAge(S) && sys === (HOME_SYSTEM[S.country] || 'national')) { edu.trackId = null; return null; }
  const tracks = SCHOOL_TRACKS[S.country] || [];
  const current = tracks.find(t => t.id === edu.trackId);
  if (current && trackSystemFor(current, S.country) === sys) return current;
  if (sys === 'international' && current && ['ib','british','american','french'].includes(trackSystemFor(current, S.country))) return current;
  const next = tracks.find(t => trackSystemFor(t, S.country) === sys)
    || (sys === 'international' ? tracks.find(t => ['ib','british','american','french'].includes(trackSystemFor(t, S.country))) : null);
  edu.trackId = next ? next.id : null;
  return next;
}
export function chooseSchool(S, schoolId) {
  const edu = ensureEduExtras(S);
  if (S.player.age >= 6 && edu.stage !== 'infancy') {
    return { ok: false, msg: 'School is already under way. Use Change School instead.' };
  }
  const school = getSchoolsFor(S.country, S.year).find(x => x.id === schoolId);
  if (!school) return { ok: false, msg: 'That school is not in this country.' };
  if (!stageSchoolFits(school.name, 'primary'))
    return { ok: false, msg: `${school.name} is not a primary school. Pick one for a child starting school.` };
  if (!schoolGenderFits(school.name, S.player.gender))
    return { ok: false, msg: `${school.name} is a ${S.player.gender === 'f' ? "boys'" : "girls'"} school. It is not open to you.` };
  edu.schoolId = school.id;
  edu.schoolName = school.name;
  edu.schoolNameGeneric = false;
  edu.schoolTier = school.tier;
  edu.schoolCity = school.city || S.city;
  syncTrackToSchool(S, school);
  recordJournal(S, `Your family chose ${school.name} (${school.tier})${edu.schoolCity && edu.schoolCity !== S.city ? ` in ${edu.schoolCity}; you board there in term time and come home to ${S.city}` : ''} for your schooling.`, 'milestone');
  return { ok: true, msg: `School set to ${school.name}.` };
}

export function changeSchool(S, schoolId) {
  const edu = ensureEduExtras(S);
  if (S.player.age < 6 || !['primary', 'middle', 'high'].includes(edu.stage)) {
    return { ok: false, msg: 'You can only change school between ages 6 and 17.' };
  }
  const school = getSchoolsFor(S.country, S.year).find(x => x.id === schoolId);
  if (!school) return { ok: false, msg: 'That school is not in this country.' };
  if (school.id === edu.schoolId) return { ok: false, msg: `You already attend ${school.name}.` };
  if (!stageSchoolFits(school.name, edu.stage))
    return { ok: false, msg: `${school.name} does not take pupils at your stage (${edu.stage} school). Pick a school for your age.` };
  if (!schoolGenderFits(school.name, S.player.gender))
    return { ok: false, msg: `${school.name} is a ${S.player.gender === 'f' ? "boys'" : "girls'"} school. It is not open to you.` };
  const fee = schoolAnnualFee(S, school);
  const familyPays = familyCanAffordSchool(S, fee);
  if (!familyPays && S.money.cash < fee) {
    return { ok: false, msg: `${school.name} costs ${formatMoney(fee, S.country)} a year and neither your family nor you can cover it right now.` };
  }
  if(familyPays&&fee>0){chargeFamilyEducation(S,fee);recordEducationFeeCharge(S,{amount:fee,payer:'family',institution:school.name,period:`school year ${S.year}`});}
  if (!familyPays && fee > 0) {walletMove(S, -fee, `First-year fees at ${school.name}`, 'education');recordEducationFeeCharge(S,{amount:fee,payer:'self',institution:school.name,period:`school year ${S.year}`});}
  edu.schoolPaidYear=S.year;
  const oldName = edu.schoolName;
  const oldSchool = getSchoolsFor(S.country, S.year).find(x => x.id === edu.schoolId);
  const oldSys = schoolSystemFor(oldSchool, S.country);
  edu.schoolId = school.id;
  edu.schoolName = school.name;
  edu.schoolNameGeneric = false;
  edu.schoolTier = school.tier;
  edu.schoolCity = school.city || S.city;
  edu.academicSkill = clamp(edu.academicSkill + (school.tier === 'international' ? 2 : school.tier === 'private' ? 1 : 0));
  /* v2.7 — the track follows the school. Moving to a school that teaches a
     different system switches the track with it (and says so); moving
     inside the same system keeps the track. */
  const newSys = schoolSystemFor(school, S.country);
  let trackNote = '';
  if (oldSys !== newSys) {
    const tracks = SCHOOL_TRACKS[S.country] || [];
    const next = tracks.find(t => trackSystemFor(t, S.country) === newSys)
      || (newSys === 'international'
        ? tracks.find(t => ['ib', 'british', 'american', 'french'].includes(trackSystemFor(t, S.country)))
        : null);
    if (next) {
      edu.trackId = next.id;
      trackNote = ` Your track switches to ${next.label}. That is the track this school teaches.`;
    } else {
      edu.trackId = null;
      trackNote = ' Your old track does not exist at this school. Pick a new track below.';
    }
  }
  /* A move is a new teacher from the day he arrives, not from the next yearly
     tick: the old record is archived and the new one named here. */
  const newTeacher = ensureTeacherRecord(S);
  const schoolCityNote = edu.schoolCity && edu.schoolCity !== S.city
    ? ` The school is in ${edu.schoolCity}; you board there in term time and come home to ${S.city}.` : '';
  recordJournal(S, `You moved from ${oldName || 'your old school'} to ${school.name} (${school.tier}${familyPays ? ', family covers the fees' : `, you paid ${formatMoney(fee, S.country)}`}).${schoolCityNote}${newTeacher ? ` Your teacher there is ${newTeacher.name}.` : ''}${trackNote}`, 'milestone');
  return { ok: true, msg: familyPays ? `Moved to ${school.name}, your family covers the fees.${trackNote}` : `Moved to ${school.name}, you paid ${formatMoney(fee, S.country)} for the first year.${trackNote}` };
}

export function setTrack(S, trackId) {
  const edu = ensureEduExtras(S);
  const minAge = trackMinAge(S);
  if (S.player.age < minAge || S.player.age > 17 || !['middle', 'high'].includes(edu.stage)) {
    return { ok: false, msg: `You pick a school track in secondary school, from age ${minAge} to 17.` };
  }
  const tracks = SCHOOL_TRACKS[S.country] || [];
  const track = tracks.find(t => t.id === trackId);
  if (!track) return { ok: false, msg: 'That track is not offered in this country.' };
  if (!trackOpenIn(track, S.year))
    return { ok: false, msg: `The ${track.label} track does not exist in ${S.year}.` };
  if (edu.trackId === trackId) return { ok: false, msg: `You are already on the ${track.label} track.` };
  /* v2.7 — the track follows the school. A cross-system track is not a free
     switch: it needs a school that teaches that system. Say which school,
     what it costs and what is lost — the move itself happens in My School. */
  if (trackNeedsOwnSchool(S, track)) {
    const sys = trackSystemFor(track, S.country);
    const info = TRACK_SYSTEM_INFO[sys] || TRACK_SYSTEM_INFO.national;
    const cheapest = cheapestSchoolForSystem(S, sys);
    const curSys = TRACK_SYSTEM_INFO[schoolSystemFor(getSchoolsFor(S.country, S.year).find(x => x.id === edu.schoolId), S.country)] || TRACK_SYSTEM_INFO.national;
    return {
      ok: false,
      msg: `The ${track.label} track is taught at ${info.schoolNoun}s, not at ${edu.schoolName || 'your school'}. ${cheapest ? `The cheapest here is ${cheapest.name} (${formatMoney(schoolAnnualFee(S, cheapest), S.country)}/yr). ` : `No ${info.schoolNoun} is listed here. `}Move schools first (see My School above). Switching also means leaving the ${curSys.label.toLowerCase()}: you lose your current track and start the new system's exams from scratch.`
    };
  }
  edu.trackId = trackId;
  edu.academicSkill = clamp(edu.academicSkill + 1);
  recordJournal(S, `You chose the ${track.label} track at school.`, 'career');
  return { ok: true, msg: `Now on the ${track.label} track.` };
}

export function setStudyEffort(S, effort) {
  const edu = ensureEduExtras(S);
  if (!['hard', 'normal', 'coasting'].includes(effort)) return { ok: false, msg: 'Unknown study effort.' };
  if (!['primary', 'middle', 'high', 'university'].includes(edu.stage)) {
    return { ok: false, msg: 'You are not in school or university right now.' };
  }
  if (edu.studyEffort === effort) return { ok: false, msg: 'You are already studying that way.' };
  edu.studyEffort = effort;
  /* Weak13-A: switching the routine paid out instantly (+1 smarts and
     +4 stress for hard, +2 happiness for coasting), so toggling the
     buttons farmed vitals in one sitting. The routine's effects are
     the yearly tick's: marks, smarts and stress move over the school
     year, not on the click. */
  recordJournal(S, effort === 'hard' ? 'You committed to studying hard every evening.' : effort === 'normal' ? 'You settled into a steady, balanced study routine.' : 'You decided to coast through classes and enjoy life instead.', 'career');
  return { ok: true, msg: effort === 'hard' ? 'Studying hard now. Marks and stress move over the school year, not today.' : effort === 'normal' ? 'Steady, balanced study routine. Marks move over the school year.' : 'Coasting now. Marks will slip over the school year, not today.' };
}

export function hireTutor(S) {
  const edu = ensureEduExtras(S);
  if (S.player.age < 12 || S.player.age > 17 || !['middle', 'high'].includes(edu.stage)) {
    return { ok: false, msg: 'Private tutoring is for secondary school, ages 12 to 17.' };
  }
  if (edu.privateTutoring) return { ok: false, msg: 'You already have a private tutor.' };
  const cObj = getCountry(S.country);
  const fee = eraLocalCost((cObj.examSystem.tutoringMonthly2026 || 0) * 3, S.country, S.year);
  const familyPays = familyCanAffordSchool(S,fee);
  if (!familyPays && S.money.cash < fee) {
    return { ok: false, msg: `${cObj.examSystem.tutoringLabel} for this school year costs ${formatMoney(fee, S.country)} and you cannot cover it.` };
  }
  if(familyPays&&fee>0)chargeFamilyEducation(S,fee);
  if (!familyPays && fee > 0) {walletMove(S, -fee, `Private tutoring (${cObj.examSystem.tutoringLabel})`, 'education');}
  edu.tutorPaidYear=S.year;
  edu.privateTutoring = true;
  /* Weak28-C residual: hiring paid out +4 academic skill on the click,
     the same instant-farm shape weak13-A removed from effort and clubs.
     The tutor's help is the yearly growth and the exam line, over the
     school year that was paid for. */
  recordJournal(S, `You started ${cObj.examSystem.tutoringLabel}${familyPays ? ' (family covers the fees)' : ` (you paid ${formatMoney(fee, S.country)} for this school year)`}.`, 'career');
  return { ok: true, msg: familyPays ? 'Tutor hired, your family covers the fees.' : `Tutor hired, you paid ${formatMoney(fee, S.country)} for this school year.` };
}

export function joinClub(S, clubId) {
  const edu = ensureEduExtras(S);
  const club = clubInYear(CLUBS.find(c => c.id === clubId), S.year, S.month);
  if (!club) return { ok: false, msg: 'That club does not exist.' };
  if (edu.clubs.includes(clubId)) return { ok: false, msg: `You are already in ${club.label}.` };
  /* Weak13-A: every club paid its full effect on joining and there was
     no limit, so one sitting joined all eight school clubs for +13
     smarts and +21 happiness. Two clubs at a time at each level
     (modelled): each one takes real evenings. Old saves keep the
     clubs they already hold; only new joins are capped. */
  const sameLevel = edu.clubs.filter(id => CLUBS.find(c => c.id === id)?.level === club.level).length;
  if (sameLevel >= 2) return { ok: false, msg: `You are already in two ${club.level} clubs. Two at a time is the limit: each club takes real evenings.` };
  if (club.level === 'school') {
    if (S.player.age < 6 || S.player.age > 17 || !['primary', 'middle', 'high'].includes(edu.stage)) {
      return { ok: false, msg: `${club.label} is a school club. Join between ages 6 and 17.` };
    }
  } else {
    if (!edu.university) return { ok: false, msg: `${club.label} is a university club. Join while you are enrolled at university.` };
  }
  edu.clubs.push(clubId);
  const fx = club.effects || {};
  if (fx.smarts) S.player.vitals.smarts = clamp(S.player.vitals.smarts + fx.smarts);
  if (fx.happiness) S.player.vitals.happiness = clamp(S.player.vitals.happiness + fx.happiness);
  if (fx.health) S.player.vitals.health = clamp(S.player.vitals.health + fx.health);
  recordJournal(S, `You joined ${club.label}.`, 'career');
  return { ok: true, msg: `Joined ${club.label}!` };
}

/* The odds are the award's own competition, moved by how far past its
   bar the applicant stands: scraping the minimum is a long shot, a
   score well above it is a strong application, and no eligible
   application is ever a certainty or a hopeless one. */
export function scholarshipWinChance(S, sch) {
  const edu = S.education;
  const score = Number(edu.highSchoolScore ?? edu.academicSkill ?? 0);
  const margin = score - (Number(sch.minScore) || 0);
  const base = Number(sch.acceptanceRate) || 0.1;
  return Math.max(0.02, Math.min(0.9, base * (0.5 + Math.max(0, margin) / 20)));
}
export function applyScholarship(S, schId) {
  const edu = ensureEduExtras(S);
  const sch = SCHOLARSHIPS.find(x => x.id === schId);
  if (!sch) return { ok: false, msg: 'That scholarship does not exist.' };
  if (edu.scholarships.some(a => a.id === schId && a.status === 'awarded')) {
    return { ok: false, msg: `You already hold the ${scholarshipName(sch, S.year)}.` };
  }
  if (edu.scholarships.some(a => a.id === schId && a.year === S.year)) {
    return { ok: false, msg: `You already applied for the ${scholarshipName(sch, S.year)} this year.` };
  }
  /* Weak17-B: one held award at a time. Winning a second award used to
     silently overwrite the first, so the earlier win vanished with no
     word. An expired held award is cleared and named instead. */
  if (edu.awardedScholarship && !heldScholarshipLive(S)) {
    const stale = SCHOLARSHIPS.find(x => x.id === edu.awardedScholarship.schId);
    edu.awardedScholarship = null;
    recordJournal(S, `Your ${stale ? scholarshipName(stale, S.year) : 'scholarship'} award lapsed unused: an award must be taken up within three years of winning it.`, 'career');
  }
  if (edu.awardedScholarship) {
    const held = SCHOLARSHIPS.find(x => x.id === edu.awardedScholarship.schId);
    return { ok: false, msg: `You already hold the ${held ? scholarshipName(held, S.year) : 'scholarship award'}. Use it for a course before applying for another award; one award at a time, and it must be taken up within three years of winning.` };
  }
  /* v2.7 — one source of truth with the tab: the same gates the tab locks
     on are the gates the action refuses on, with the same plain reason. */
  const lock = scholarshipLockReason(S, sch);
  if (lock) return { ok: false, msg: `The ${scholarshipName(sch, S.year)}: ${lock}.` };
  const winChance = scholarshipWinChance(S, sch);
  const won = chance(S, winChance);
  edu.scholarships.push({ id: schId, status: won ? 'awarded' : 'rejected', year: S.year });
  if (won) {
    edu.awardedScholarship = { schId, coverage: sch.coverage, reqUni: sch.reqUni || null, wonYear: S.year };
    if(edu.university&&sch.level!=='postgrad'&&playerHasFullScholarship(S,edu.university)){edu.university.fundingSource='scholarship';edu.university.scholarshipPct=scholarshipPctOf(sch);edu.awardedScholarship=null;
      const covered = Math.round((Number(edu.university.annualTuition) || 0) * scholarshipPctOf(sch));
      if (covered > 0) recordEducationFeeCharge(S, { amount: covered, payer: 'scholarship', institution: edu.university.name, period: `university year ${S.year}` });}
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 8);
    recordJournal(S, `You WON the ${scholarshipName(sch, S.year)}. It pays the institution directly against your fees; it is never paid into your cash.`, 'milestone');
    return { ok: true, msg: `You won the ${scholarshipName(sch, S.year)}! ${sch.coverage==='partial'?'Half your university fees are covered, paid straight to the institution.':'Full funding secured, paid straight to the institution against your fees.'} Take it up within three years or it lapses.` };
  }
  S.player.vitals.happiness = clamp(S.player.vitals.happiness - 2);
  const score = Math.round(Number(edu.highSchoolScore ?? edu.academicSkill ?? 0));
  const why = `You met the bar (${score} against a minimum of ${sch.minScore}), but the award is competitive: about ${Math.round(winChance * 100)} in 100 applications at your standing succeed, and stronger applications took this year's places.`;
  recordJournal(S, `Your ${scholarshipName(sch, S.year)} application was turned down. ${why}`, 'career');
  return { ok: false, msg: `The ${scholarshipName(sch, S.year)} turned you down this year. ${why} You can try again next year.` };
}

export function applyInternship(S, intId) {
  const edu = ensureEduExtras(S);
  const intn = INTERNSHIPS.find(x => x.id === intId);
  if (!intn) return { ok: false, msg: 'That training job does not exist.' };
  if(edu.internships.some(a=>a.id===intId&&a.status==='completed'))return{ok:false,msg:'You already completed this training job.'};
  if(edu.internships.some(a=>a.id===intId&&a.year===S.year))return{ok:false,msg:'Already applied for this training job this year.'};
  const lock=internshipLockReason(S,intn);if(lock)return{ok:false,msg:lock};
  const winProb = Math.min(0.95, 0.45 + (edu.academicSkill || 55) / 200);
  const won = chance(S, winProb);
  if (!won) {
    edu.internships.push({ id: intId, status: 'rejected', year: S.year });
    recordJournal(S, `Your application for the ${intn.label} was turned down.`, 'career');
    return { ok: false, msg: `The ${intn.label} went to another candidate.` };
  }
  edu.internships.push({id:intId,status:'active',year:S.year,started:S.year*12+S.month,lastMonth:S.year*12+S.month,completedMonths:0,paidTotal:0,payCountry:S.country,monthlyPay:Math.round(convertCurrency(intn.monthlyPayUsd2026,'usa',S.country,S.year)),hoursPerWeek:20});
  recordJournal(S,'Accepted '+intn.label+'.20h/week; pay and completion arrive through monthly work, not upfront.','career');
  return{ok:true,msg:'Training job accepted.20h/week, monthly pay after worked months. No upfront payment.'};
}

export function applyToUniversity(S, uniId, majorId,funding='auto') {
  const edu = ensureEduExtras(S);
  if(S.postgrad?.active||S.pendingRelocation)return {ok:false,msg:'Finish current after your first degree study or your pending move first.'};
  const pendingStudy = pendingStudyApplication(S);
  if (pendingStudy) return { ok: false, msg: `Your application to ${pendingStudyName(S)} is still waiting for a decision. Local enrolment opens once that decision lands.` };
  if (edu.university) return { ok: false, msg: 'You are already enrolled at university. Finish or leave first.' };
  if (S.player.age < 18) return { ok: false, msg: 'University opens at 18, after your secondary exam.' };
  if (!['graduated_high', 'completed'].includes(edu.stage)) {
    return { ok: false, msg: 'Finish secondary school and sit the national exam first.' };
  }
  const uni = getUniversitiesFor(S.country, S.year, S.player.gender).find(u => u.id === canonicalUniversityId(uniId));
  if (!uni) {
    const later = getUniversitiesFor(S.country, 9999).find(u => u.id === canonicalUniversityId(uniId));
    if (later && canonicalUniversityId(uniId) === 'sau_kfupm' && S.player.gender === 'f' && S.year < 2019)
      return { ok: false, msg: `King Fahd University of Petroleum and Minerals did not admit women in ${S.year}. Its first women students entered in 2019.` };
    if (later) return { ok: false, msg: `${canonicalUniversityName(later.name, later.id)} did not exist in ${S.year}. It was founded in ${universityFoundedYear(later)}.` };
    return { ok: false, msg: 'That university is not in this country.' };
  }
  const major = degreeProgramFor(S.country,majorId,uni,S.year);
  if (!major) return { ok: false, msg: 'That major does not exist.' };
  if (major.graduateEntry && !edu.degrees.length) return {ok:false,msg:'Complete a first degree before this graduate-entry professional pathway.'};
  if (edu.degrees.includes(majorId)) return { ok: false, msg: `You already hold a degree in ${major.label}.` };
  if (!uniSupportsMajor(uni.name, majorId)) {
    return { ok: false, msg: `${major.label} is not available at ${uni.name}.` };
  }
  /* Weak17-B: a second degree is admitted on university performance,
     not on a school score from decades earlier. Modelled on the same
     0-100 index; a first degree still reads the school result. */
  const score = edu.degrees.length ? Math.round(edu.academicSkill || 0)
    : (edu.highSchoolScore ?? Math.round(edu.academicSkill || 65));
  const bar = tansikCutoffFor(S.country, uni, majorId, S.year).cutoff;
  if (score < bar) {
    return { ok: false, msg: edu.degrees.length
      ? `${major.label} at ${uni.name} needs ${bar}% in ${S.year}. Your university standing is about ${score}%, so a second degree there is shut; try a programme or university with a lower admission cutoff.`
      : `${major.label} at ${uni.name} needs ${bar}% in ${S.year}. You scored ${score}%. Try a programme or university with a lower admission cutoff.` };
  }
  const annualTuition = annualUniversityBudget(S,uni,majorId);
  const aff = universityAffordability(S, uni,majorId);
  const heldScholarship = playerHasFullScholarship(S, uni); const hasFullScholarship = !!heldScholarship; const heldPct = heldScholarship ? scholarshipPctOf(edu.awardedScholarship) : 0;
  /* Use the same family rule as the admission screen and monthly billing. */
  /* A held scholarship pays first: the family is not also charged for
     the same fees in the same enrolment. */
  /* Weak17-B: parents pay for a first degree only under 30, the same
     gate the admission screen and postgraduate route already used;
     the engine used to charge rich parents for a 45-year-old. An
     explicit family choice may still save a held award for later
     (it lapses in three years); the automatic route spends it first. */
  const familyPaysTuition = !['self','scholarship','loan'].includes(funding)
    &&(funding==='family'||!hasFullScholarship)&&S.player.age<30
    &&familyCoversUniversity(S, annualTuition, S.country,{years:major.years});
  if(funding==='family'&&!familyPaysTuition)return {ok:false,msg:S.player.age>=30
    ? 'At your age university fees are your own bill; your parents no longer pay for a degree.'
    : `Your parents do not have enough estimated savings for the whole ${major.years}-year degree after keeping an emergency buffer.`};
  /* Weak17-B: a loan route where no student-loan product exists used
     to enrol the student with fundingSource 'loan' and no loan booked,
     so the degree was free. Quote first, enrol only with a real loan.
     A held award reduces the principal and is spent on this degree. */
  const loanPaysTuition=funding==='loan';
  let loanQuote=null,loanPrincipal=0;
  if(loanPaysTuition){
    if((S.money.loans||[]).some(l=>l.narrativeKind==='student'))return {ok:false,msg:'You already have a student loan; a second one is not offered.'};
    if(!studentLoanOpen(S))return {ok:false,msg:`There is no student-loan product in ${countryNameInSentence(S.country)} in ${S.year}. Pay from cash, family or a scholarship.`};
    loanPrincipal=Math.round(annualTuition*major.years*(1-heldPct));
    if(!(loanPrincipal>0))return {ok:false,msg:'There are no university fees left to borrow for on this course, so no student loan is needed.'};
    loanQuote=narrativeLoanQuote(S,'student',loanPrincipal);
    if(!loanQuote)return {ok:false,msg:'The estimated student loan could not be quoted, so enrolment did not go through.'};
  }
  if(funding==='scholarship'&&!hasFullScholarship)return {ok:false,msg:'Win an eligible first-degree scholarship first.'};
  const familyCovers = familyPaysTuition;
  const scholarshipPays=hasFullScholarship&&!['self','family','loan'].includes(funding);
  /* The cash gate is the share this route actually charges: saving a
     held award by paying yourself means the full fee, not half. */
  const cashShare=scholarshipPays?(1-heldPct):1;
  if (!familyCovers && !loanPaysTuition && annualTuition > 0 && S.money.cash < annualTuition*cashShare) {
    /* v2.7 — the refusal names the total and the parts, and offers the real
       paths, like the wedding refusal: never a dead "you need money". */
    const total = annualTuition * major.years;
    return {
      ok: false,
      msg: `${uni.name} costs ${formatMoney(annualTuition, S.country)} a year, ${formatMoney(total, S.country)} over the ${major.years}-year ${major.label} degree.${scholarshipPays && heldPct > 0 ? ` Your scholarship covers ${Math.round(heldPct * 100)}% of the fees, paid straight to the institution, so your share is ${formatMoney(Math.round(annualTuition * (1 - heldPct)), S.country)} a year.` : ''} ${cashHoldWords(S.money.cash, S.country, true)} in cash and need at least ${formatMoney(Math.round(annualTuition * cashShare), S.country)} in hand to start. ${aff.paths.join(' ')}`
    };
  }
  if(funding==='self'&&S.money.cash<annualTuition)return {ok:false,msg:'You need a first-year cash buffer to self-fund.'};
  const pct = scholarshipPays ? heldPct : 0;
  if(familyPaysTuition&&!chargeFamilyEducation(S,annualTuition))return {ok:false,msg:'Parent savings changed. Choose another funding route.'};
  if (scholarshipPays || (loanPaysTuition && heldPct > 0)) edu.awardedScholarship = null;
  const enrolled = enrollInUniversity(S, uni, majorId, pct);
  if (!enrolled.ok || !edu.university) return { ok: false, msg: enrolled.msg || 'Enrolment did not go through. No second enrolment was started.' };
  edu.university.fundingSource = scholarshipPays ? 'scholarship' : familyPaysTuition ? 'family' : loanPaysTuition ? 'loan' : 'self';
  if(loanPaysTuition){
    if(heldPct>0){edu.university.scholarshipPct=heldPct;
      recordEducationFeeCharge(S,{amount:Math.round(annualTuition*heldPct),payer:'scholarship',institution:uni.name,period:`university year ${S.year}`});}
    S.money.loans.push({...loanQuote,id:nextId(S,'narrloan'),label:loanQuote.label,country:S.country,narrativeKind:'student',missedMonths:0,deferredFor:enrolmentKey(edu.university),loanStartElapsed:0});
    recordJournal(S,`You took a modelled student loan of ${formatMoney(loanPrincipal,S.country)} for ${uni.name}. ${studentLoanTermsWords(S)} Payments and interest wait while you are enrolled in this degree.`,'money');
  }
  if(familyPaysTuition){edu.university.familyMonthsRemaining=12;edu.university.familyPaidTotal=annualTuition;
    recordEducationFeeCharge(S, { amount: annualTuition, payer: 'family', institution: uni.name, period: `university year ${S.year}` });}
  if(scholarshipPays && pct > 0) recordEducationFeeCharge(S, { amount: Math.round(annualTuition * pct), payer: 'scholarship', institution: uni.name, period: `university year ${S.year}` });
  return { ok: true, msg: `Enrolled at ${uni.name}, ${major.label}${pct === 1.0 ? ' (fully funded)' : pct > 0 ? ` (partial award: half your university fees are covered, you pay ${formatMoney(Math.round(annualTuition / 2), S.country)} a year)` : ''}!` };
}

/* Progress University & Conscription Monthly when age 18+ */
export function tickInternshipsMonthly(S){const edu=ensureEduExtras(S),now=S.year*12+S.month;for(const a of edu.internships){if(a.status!=='active'||a.lastMonth===now||now<=a.started)continue;const i=INTERNSHIPS.find(x=>x.id===a.id);a.lastMonth=now;if(!i)continue;if(S.country!==i.country){a.status='withdrawn';a.reason='Moved away from placement';continue;}const auth=canLegallyWorkInCurrentCountry(S);if(!auth.allowed||(auth.partTimeOnly&&careerHours(S)+20>20)||careerHours(S)+20>70){a.paused=true;continue;}a.paused=false;const pay=Math.round(convertCurrency(a.monthlyPay,a.payCountry,S.country,S.year));if(pay)walletMove(S,pay,i.label+' monthly worked pay','career');a.paidTotal+=a.monthlyPay;a.completedMonths++;S.player.vitals.stress=clamp(S.player.vitals.stress+2);if(a.completedMonths>=i.months){a.status='completed';edu.academicSkill=clamp((edu.academicSkill||55)+2);S.player.vitals.happiness=clamp(S.player.vitals.happiness+4);recordJournal(S,'Completed '+i.label+' after '+a.completedMonths+' worked months.','milestone');}}}
export function tickUniversityAndConscriptionMonthly(S) {
  tickInternshipsMonthly(S);
  tickMilitaryBoardMonthly(S);
  /* A student deferment lasts only while he is a student. Military and National Service Act 127/1980, art. 8: the
     postponement runs "until they obtain the qualification for which deferment was granted", and the age during the
     deferment may not pass 28. War Resisters' International's Egypt report (last revision 21 July 1998) puts the same
     rule for this era: "Postponement is possible for students for the duration of their studies or until they are 28".
     A graduate is therefore not a deferred student any more, and neither is a student who has turned 28: he is simply
     liable, and the call-up has not reached him yet. This runs before the graduation block below so the month he
     graduates is still handled by the graduation path (draft, exemption, or the abroad deferral). */
  const milLapse = S.legal.military;
  if (milLapse && studentDefermentLapsed(S)) {
    /* An exemption already on the record, or one he qualifies for now, wins: a man whose student deferment ends is not
       put on the roll if the board would have exempted him anyway. Only a man with no exemption falls to liable. */
    const lapseExemption = milLapse.exemptionReason ? { reason: milLapse.exemptionReason } : conscriptionExemptionFor(S);
    if (lapseExemption) {
      applyConscriptionExemption(S, lapseExemption.reason);
      recordJournal(S, 'Your student deferment ended when you took your degree. The exemption on your record stands.', 'milestone');
    } else {
      milLapse.status = 'liable';
      recordJournal(
        S,
        S.education.degrees.length > 0
          ? 'Your student deferment ended when you took your degree. Your name is on the conscription roll now, waiting for the call-up.'
          : `You turned ${getCountry(S.homeCountry).conscription?.deferStudentUntilAge || 28}, so the student deferment ends there. Your name is on the conscription roll now, waiting for the call-up.`,
        'milestone'
      );
    }
  }
  /* Weak16-C: outside Egypt there was no board at all unless he
     graduated or formally skipped university, so a liable man who
     drifted into work was never called. From 20, at home, not
     studying, the board decides (Egypt keeps its own board card). */
  if (milLapse?.applicable && S.homeCountry !== 'egy' && S.country === S.homeCountry
      && S.player.age >= 20 && !S.education.university
      && ['deferred_minor', 'liable'].includes(milLapse.status)) {
    evaluateConscriptionCheck(S);
  }
  /* 1. University Progression on September / academic year rollover */
  const activeUni=S.education.university,now=S.year*12+S.month;
  if(activeUni){if(activeUni.elapsedMonths==null)activeUni.elapsedMonths=Math.max(0,((activeUni.yearInProgram||1)-1)*12);if(activeUni.progressMonth!==now){activeUni.elapsedMonths++;activeUni.progressMonth=now;}activeUni.yearInProgram=Math.min(activeUni.totalYears,Math.floor(activeUni.elapsedMonths/12)+1);}
  /* Weak17-B: university standing is real. Effort used to be a dead
     button at university (the yearly tick only read it at school) and
     graduation was pure elapsed time: coasting at 20% standing with a
     full-time job graduated on schedule. Modelled yearly review at
     each 12-month boundary: hard study lifts standing, coasting drops
     it, heavy paid work drags it. Under 40% is a weak year: first a
     warning, a second in a row repeats the year (fees keep running;
     a loan-funded repeat year is added to the loan), a third in a row
     is dismissal. Old saves review from the next boundary, never
     retroactively. */
  if(activeUni&&activeUni.elapsedMonths>0&&activeUni.elapsedMonths%12===0&&activeUni.standingReviewedAt!==activeUni.elapsedMonths){
    activeUni.standingReviewedAt=activeUni.elapsedMonths;
    const edu=S.education;
    const hours=careerHours(S);
    const workDrag=hours>=35?3:hours>=20?1:0;
    /* Weak28-C: a written transition plan's accommodations lift the
       university year by a bounded point. */
    const delta=(edu.studyEffort==='hard'?3:edu.studyEffort==='coasting'?-4:1)-workDrag+playerUniversityAccommodationAdj(S);
    edu.academicSkill=clamp((edu.academicSkill??55)+delta,20,97);
    if(edu.studyEffort==='hard')S.player.vitals.stress=clamp(S.player.vitals.stress+2);
    const standing=Math.round(edu.academicSkill);
    /* Scholarship renewal reviews first at the same boundary: an award
       lost on results presents its funding choice before any repeat or
       dismissal, and that boundary is a grace year for standing. */
    reviewScholarshipRenewal(S);
    if(standing<40&&activeUni.fundingSource!=='scholarship_ended'){
      activeUni.weakYears=(activeUni.weakYears||0)+1;
      if(activeUni.weakYears>=3){
        settleLoanOnWithdrawal(S,activeUni);
        edu.history=edu.history||[];
        edu.history.push({kind:'dismissed',name:activeUni.name,majorLabel:activeUni.majorLabel,year:S.year});
        edu.university=null;edu.stage='completed';
        recordJournal(S,`Dismissed from ${activeUni.name}: your standing stayed under 40% (${standing}%) through a repeated year, so the university ended your ${activeUni.majorLabel} place. Fees already paid are not refunded.`,'milestone');
        evaluateConscriptionCheck(S);
      }else if(activeUni.weakYears===2||activeUni.elapsedMonths>=activeUni.totalYears*12){
        activeUni.elapsedMonths-=12;
        activeUni.standingReviewedAt=activeUni.elapsedMonths;
        activeUni.yearInProgram=Math.min(activeUni.totalYears,Math.floor(activeUni.elapsedMonths/12)+1);
        let loanNote='';
        if(activeUni.fundingSource==='loan'){
          const loan=(S.money.loans||[]).find(l=>l.narrativeKind==='student'&&l.deferredFor===enrolmentKey(activeUni));
          if(loan){
            const extra=Math.round(convertCurrency((Number(activeUni.annualTuition)||0)*(1-(activeUni.scholarshipPct||0)),activeUni.country||S.country,loan.country||S.country,S.year));
            if(extra>0){loan.balance+=extra;loan.amount=(loan.amount||0)+extra;refreshStudentLoanPayment(S,loan);
              loanNote=` The repeated year's fees (${formatMoney(extra,loan.country||S.country)}) were added to your student loan.`;}
          }
        }
        recordJournal(S,`You must repeat a year of ${activeUni.majorLabel} at ${activeUni.name}: standing under 40% (${standing}%) ${activeUni.weakYears>=2?'two years running':'in your final year'}, so the degree is not awarded yet. Fees keep running for the repeated year.${loanNote}`,'career');
      }else{
        recordJournal(S,`Academic warning at ${activeUni.name}: your standing is ${standing}%, under the 40% line. Another weak year means repeating a year.`,'career');
      }
    }else if(activeUni.weakYears){
      activeUni.weakYears=0;
      recordJournal(S,`Your standing at ${activeUni.name} recovered to ${standing}%, clear of the 40% warning line.`,'career');
    }
  }
  if (activeUni&&S.education.university===activeUni&&activeUni.elapsedMonths>=activeUni.totalYears*12) {
    const u=activeUni;
    if (u.yearInProgram >= u.totalYears) {
      /* GRADUATION! */
      if (!S.education.degrees.includes(u.majorId)) {
        S.education.degrees.push(u.majorId);
      }
      recordGraduation(S, { majorId: u.majorId, majorLabel: u.majorLabel, university: u.name, country: u.country });
      if (!S.education.degreeCountries || typeof S.education.degreeCountries !== 'object') {
        S.education.degreeCountries = {};
      }
      if (u.country) S.education.degreeCountries[u.majorId] = u.country; /* a legacy record with no country stamps none, not the player's */
      const gradUniName = u.name;
      const gradMajorLabel = u.majorLabel;
      const gradCountry = u.country;
      S.education.university = null;
      S.education.stage = 'completed';
      S.money.parentalAllowanceActive = false;
      S.player.vitals.smarts = clamp(S.player.vitals.smarts + 5);
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 10);

      emitFact(S, 'GRADUATED_UNI', { uniName: gradUniName, majorLabel: gradMajorLabel });
      recordJournal(S, `Graduated from ${gradUniName} with a degree in ${gradMajorLabel}!`, 'milestone');

      /* Authentic Egyptian Healthcare Pipeline: Imtiyaz Completed -> Medical Syndicate Registration -> Takleef Choice! */
      if (S.country === 'egy' && ['medicine', 'dentistry', 'pharmacy', 'nursing'].includes(u.majorId)) {
        const cObjG = getCountry('egy');
        const takleefPay = eraSalary(cObjG.annualSalaryTiers2026.entry / 12 * 1.05, 'egy', S.year);
        queueScene(S,buildHealthcareGraduateScene(S,{majorId:u.majorId,uniName:gradUniName,pay:takleefPay,year:S.year,country:S.country}));
      }

      /* If studying abroad on a Student Visa, transition automatically to Post-Study Work Visa (PSW / OPT / PGWP / Job-Seeker)! */
      if (S.legal.residency.kind === 'student_visa' && gradCountry === S.country) {
        grantGameGraduatePermit(S,'bachelor',u.majorId);
      }

      evaluateConscriptionCheck(S);
      /* Weak18-B: graduate offers queue behind whatever card is on
         screen instead of vanishing because a scene was open at
         the graduation month. queueScene already queues. */
      if (S.legal.military.status !== 'active_duty') {
        presentGraduateOrJobSearchOffers(S, `Graduate Recruitment, ${gradUniName}`);
      }
    }
  }

  /* 2. Active Conscription Duty Countdown */
  if (S.legal.military.status === 'active_duty') {
    S.legal.military.monthsRemaining -= 1;
    if (S.legal.military.monthsRemaining <= 0) {
      S.legal.military.status = 'completed';
      S.legal.military.travelPermitted = true;
      /* Weak16-C veteran record: what was served, and when it ended,
         stays on the record the certificate readers already use. */
      S.legal.military.veteran = true;
      S.legal.military.servedMonths = S.legal.military.termMonths || S.legal.military.servedMonths || null;
      S.legal.military.dischargeYear = S.year;
      S.legal.military.dischargeMonth = S.month;
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 9);
      recordJournal(
        S,
        `Completed mandatory military service and received your Final Completion Certificate. You can renew your passport and travel abroad again.`,
        'milestone'
      );
    }
  }
}

/* Authentic Conscription Check (Egypt Male Tagneed, UAE/Singapore National Service) */
/* The exemptions the board grants on facts about the man rather than on the yearly draw: the pre-1980 cohort, the only
   son, dual nationality, and a medical fail. The draft below and the lapse of a student deferment both ask this one
   question, so a man whose deferment ends falls to the exemption he already qualifies for before he falls to "liable".
   The batch-surplus draw (the lots) stays in evaluateConscriptionCheck: that is a board decision made in a year, not
   something a lapse triggers. */
export function conscriptionExemptionFor(S) {
  const mil = S.legal?.military;
  if (!mil || !mil.applicable) return null;
  const rule = conscriptionRuleFor(S.homeCountry, S.year);
  if (!rule || !conscriptionGenderFits(rule, S.player.gender))
    return { reason: S.year < (getCountry(S.homeCountry).conscription?.startYear || 0)
      ? 'born before the service law' : 'Service ended before call-up' };
  if (S.homeCountry === 'egy') {
    const hasBrother = S.relations.siblingIds.map(id => S.people[id]).some(sb => sb && sb.alive && sb.gender === 'm');
    if (!hasBrother) return { reason: 'Only Son (Waheed Family Exemption)' };
    if (S.legal.citizenships.length > 1) return { reason: 'Dual Nationality Security Exemption' };
    if (S.player.vitals.health < 65) return { reason: 'Medical / Batch Surplus Exemption' };
  } else if ((S.player.vitals.health ?? 100) < 55) {
    /* Weak16-C: every board has a medical; the modelled fail line
       outside Egypt is lower than Egypt's own. */
    return { reason: 'Medical Exemption' };
  }
  return null;
}

function applyConscriptionExemption(S, reason) {
  const mil = S.legal.military;
  mil.status = 'exempt';
  mil.exemptionReason = reason;
  if (reason === 'born before the service law' || reason === 'pre_law_cohort') return; /* old saves stored the record id */
  mil.travelPermitted = true;
  recordJournal(
    S,
    reason === 'Only Son (Waheed Family Exemption)'
      ? 'Received a Final Military Exemption Certificate (Only-Son Family Exemption) at the mobilization board.'
      : reason === 'Dual Nationality Security Exemption'
        ? 'Granted Dual-Nationality Military Exemption.'
        : reason === 'Not selected at the board'
          ? 'The board did not select you for service this cohort . Your file is closed and you are free of the call-up.'
          : 'Granted Medical / Batch Surplus Exemption at the military screening board!',
    'visa'
  );
}

export function militaryTermMonths(S) {
  const grad = S.education.degrees.length > 0;
  /* Era term (modelled): wartime Egypt kept men longer; every other
     term is the era window's own graduate/non-graduate split. */
  if (S.homeCountry === 'egy' && S.year < 1979) return grad ? 18 : 36;
  const rule = conscriptionRuleFor(S.homeCountry, S.year)
    || getCountry(S.homeCountry).conscription || {};
  return grad ? (rule.gradMonths || 12) : (rule.nonGradMonths || 24);
}

export function evaluateConscriptionCheck(S) {
  const mil = S.legal.military;
  if (!mil.applicable) return;
  if (mil.status === 'completed' || mil.status === 'exempt' || mil.status === 'active_duty') return;
  if (S.player.age < 18) return;
  if (S.country !== S.homeCountry) return; // Abroad deferral until return
  const rule = conscriptionRuleFor(S.homeCountry, S.year);
  if (!rule || !conscriptionGenderFits(rule, S.player.gender)) {
    /* The law ended or was suspended before this cohort was taken:
       the file closes, nobody is drafted under a dead law. */
    mil.status = 'exempt';
    const firstWindow = Math.min(...(getCountry(S.homeCountry).conscription?.windows || [{ from: Infinity }]).map(w => w.from));
    mil.exemptionReason = S.year < firstWindow ? 'born before the service law' : 'Service ended before call-up';
    mil.travelPermitted = true;
    if (S.year >= firstWindow) recordJournal(S, 'Compulsory service ended before your call-up reached you. The board closed your file.', 'visa');
    return;
  }
  if (S.player.age > (rule.maxAge || 30)) {
    mil.status = 'exempt';
    mil.exemptionReason = `Past the age of liability (${rule.maxAge || 30})`;
    mil.travelPermitted = true;
    recordJournal(S, 'You passed the age of military liability. The board closed your file with an exemption for age, and your travel papers are clear.', 'visa');
    return;
  }
  /* Citizen-only service does not take a man who no longer holds the
     citizenship (Singapore also takes permanent residents). He stays
     liable on paper rather than exempt, so naturalising reopens it. */
  if (rule.citizenOnly && !(S.legal.citizenships || []).includes(S.homeCountry)
      && !(S.homeCountry === 'sgp' && S.legal.residency?.kind === 'permanent_resident')) return;
  /* A student deferment is not Egypt-only: while he is actually
     studying and under the board's age cap, the call-up waits. */
  if (S.education.university && S.player.age < (rule.deferStudentUntilAge || 28)) {
    mil.status = 'deferred_student';
    return;
  }
  const exemption = conscriptionExemptionFor(S);
  if (exemption) {
    applyConscriptionExemption(S, exemption.reason);
    return;
  }
  if (S.homeCountry === 'egy' && chance(S, 0.22)) {
    applyConscriptionExemption(S, 'Medical / Batch Surplus Exemption');
    return;
  }
  /* Selective boards (lottery, surplus, civilian diversion) decide
     once, modelled: not selected closes the file instead of rolling
     every month until the draw finally takes him. */
  if (rule.callUpChance != null && !mil.callUpDecided) {
    mil.callUpDecided = true;
    if (!chance(S, rule.callUpChance)) {
      applyConscriptionExemption(S, 'Not selected at the board');
      return;
    }
  }

  /* Drafted into active service! */
  const hasUniDegree = S.education.degrees.length > 0;
  const durationMos = militaryTermMonths(S);

  mil.status = 'active_duty';
  mil.monthsRemaining = durationMos;
  mil.termMonths = durationMos;
  mil.inductedYear = S.year;
  mil.travelPermitted = false;
  if (S.career.employed && S.career.job) recordJobEnd(S, 'left');
  if (S.career.employed) {
    S.career.employed = false;
    S.career.job = null;
  }
  recordJournal(
    S,
    `Inducted for ${durationMos} months of mandatory national military service (${hasUniDegree ? 'Graduate Reserve Cohort' : 'Standard Conscript Term'}). Overseas travel permits are paused until discharge.`,
    'visa'
  );
}

/* The mobilization board as a step the player takes, not a journal line
   that happens to him. Egypt, male, 18 to 30, at home, not a deferred
   student: report and the board decides (exemption on the record, the
   surplus draw, or induction for the era term); put it off and travel
   papers stay blocked until he reports, with the card back next year.
   Other conscription countries keep their existing path. An old save
   already past 30 is closed by the age rule, never drafted late. */
export function militaryBoardDue(S) {
  const mil = S.legal?.military;
  return !!(mil?.applicable && S.homeCountry === 'egy' && S.country === 'egy'
    && S.player.gender === 'm' && S.player.age >= 18 && S.player.age <= 30
    && ['deferred_minor', 'liable'].includes(mil.status)
    && !S.education.university);
}
export function buildMilitaryBoardScene(S) {
  if (!militaryBoardDue(S)) return null;
  const term = militaryTermMonths(S);
  const grad = S.education.degrees.length > 0;
  const parent = [S.relations.motherId, S.relations.fatherId].map(id => S.people[id]).find(x => x && x.alive);
  return {
    key: `military_board_${S.year}`,
    baseId: 'military_board',
    category: 'visa',
    maxPerLife: 99,
    recurring: true,
    militaryBoardSnapshot: { year: S.year },
    title: 'The mobilization board',
    text: `Your name is on the conscription roll. In Egypt a man reports to the mobilization board, is examined, and is either exempted, deferred, or taken for service: ${term} months for a ${grad ? 'graduate' : 'non-graduate'} in ${S.year}. Until the board closes your file, travel papers and some jobs stay blocked.${parent ? ` ${parent.firstName} has been asking when you will go and finish it.` : ''}`,
    choices: [
      { label: 'Report to the board and be examined', effect: st => {
          st.legal.military.boardAskedYear = st.year;
          evaluateConscriptionCheck(st);
          const mil = st.legal.military;
          if (mil.status === 'active_duty') recordJournal(st, `The board examined you and took you. ${mil.monthsRemaining} months of service start now; your family saw you off.`, 'milestone');
          else if (mil.status === 'exempt') recordJournal(st, 'The board examined you and closed your file. Your exemption certificate is on record.', 'milestone');
        } },
      { label: 'Ask for a student deferment', available: () => !!S.education.university, lockReason: () => 'A deferment needs a university place you are actually studying in.', effect: st => {
          st.legal.military.status = 'deferred_student';
          st.legal.military.boardAskedYear = st.year;
          recordJournal(st, 'The board deferred your service while you are a student. It ends with your degree, or at 28.', 'visa');
        } },
      { label: 'Put it off another year', effect: st => {
          st.legal.military.status = 'liable';
          st.legal.military.travelPermitted = false;
          st.legal.military.boardAskedYear = st.year;
          st.player.vitals.stress = clamp(st.player.vitals.stress + 4);
          recordJournal(st, 'You did not report to the mobilization board. Your travel papers stay blocked until you do, and the roll keeps your name.', 'visa');
        } }
    ]
  };
}
export function restoreMilitaryBoardScene(S, saved) {
  return saved?.militaryBoardSnapshot ? buildMilitaryBoardScene(S) : null;
}
export function tickMilitaryBoardMonthly(S) {
  const mil = S.legal?.military;
  if (!mil?.applicable) return;
  if (S.homeCountry === 'egy' && S.country === 'egy' && S.player.age >= 31
      && ['deferred_minor', 'liable', 'deferred_student'].includes(mil.status)) {
    evaluateConscriptionCheck(S);
    return;
  }
  if (!militaryBoardDue(S)) return;
  if (mil.boardAskedYear === S.year) return;
  if (S.activeScene?.baseId === 'military_board' || (S.sceneQueue || []).some(x => x?.baseId === 'military_board')) return;
  const scene = buildMilitaryBoardScene(S);
  if (scene) queueScene(S, scene, true);
}

/* ============================================================================
   JOB MARKET (92+ TRACKS, 582+ COMPANIES), LICENSING BOARDS & 52+ VENTURES
   ========================================================================== */

/* v420 DESIGN CALLS (tuning, not anchored salaries): the modern track titles did not exist as jobs in early eras.
   Before the listed year a track keeps its pay and requirements but reads the job name people really had: "data
   scientist" was coined in 2008, "UX" in 1993, "SOC analyst"/CISO came with the 1990s, "cloud" with AWS in 2006,
   "product manager" grew out of brand management. The track is never removed: an early era keeps the same number of
   Career tracks. Rungs map one to one (5 titles each), so saved careers keep their level. */
const ERA_TRACK_TITLES = {
  software: [{ before: 1990, label: 'Systems Programming', rungs: ['Trainee Systems Programmer', 'Systems Programmer', 'Senior Systems Programmer', 'Systems Software Manager', 'Director of Computing Services'] }, { before: 2009, label: 'Software Engineering' }],
  tech: [{ before: 1990, label: 'Computer Programming', rungs: ['Junior Programmer', 'Programmer', 'Senior Programmer', 'Programming Manager', 'Director of Data Processing'] }],
  analytics: [{ before: 1990, label: 'Statistics & Management Reporting', rungs: ['Statistical Clerk', 'Statistician', 'Senior Statistician', 'Reporting Manager', 'Director of Management Information'] }, { before: 2010, label: 'Business Analyst', rungs: ['Junior Business Analyst', 'Business Analyst', 'Senior Business Analyst', 'Business Analysis Manager', 'Head of Business Analysis'] }],
  data_science: [{ before: 2010, label: 'Statistics & Applied Mathematics', rungs: ['Junior Statistician', 'Statistician', 'Senior Statistician', 'Principal Statistician', 'Chief Statistician'] }],
  cybersecurity: [{ before: 2000, label: 'Computer Security', rungs: ['Computer Security Operator', 'Security Analyst', 'Systems Security Engineer', 'Security Architect', 'Information Security Manager'] }],
  /* v670 - THE ERA'S OWN WORD. The work existed in 1997 under another name, so the board prints that name until the modern
     one arrives, and never two names for the same job in the same year. Web development in 1997 is a webmaster's job. */
  web_development: [{ before: 2005, label: 'Webmaster', rungs: ['Webmaster', 'Senior Webmaster', 'Web Manager', 'Head of New Media', 'Director of New Media'] }],
  /* Solar installation is real work in 1997: Egypt's state renewables body dates from 1986 and PV was used on remote
     electrification through the 1990s, even if the trade was thin. The modern name starts at its own year. */
  renewable_energy: [{ before: 2010, label: 'Solar Installer', rungs: ['Solar Installer', 'Senior Solar Installer', 'Solar Site Supervisor', 'Solar Projects Manager', 'Head of Solar Projects'] }],
  product_design: [{ before: 2000, label: 'Industrial & Product Design', rungs: ['Junior Industrial Designer', 'Industrial Designer', 'Senior Industrial Designer', 'Design Director', 'VP of Design'] }],
  cybersecurity_analyst: [{ before: 2000, label: 'Information Security', rungs: ['Security Analyst', 'Information Security Engineer', 'Security Architect', 'Information Security Manager', 'Chief Information Security Officer'] }],
  sovereign_pe: [{ before: 2005, label: 'Merchant & Investment Banking', rungs: ['Junior Merchant Banking Associate', 'Merchant Banking Lead', 'Principal Merchant Banker', 'Director of Merchant Banking'] }],
  media_film: [{ before: 2008, label: 'Cinema & Broadcast Production' }],
  hospitality_luxury: [{ before: 2017, label: '5-Star Resort & Luxury Hotel Management' }],
  product: [{ before: 2000, label: 'Product & Brand Management', rungs: ['Assistant Brand Manager', 'Brand Manager', 'Senior Brand Manager', 'Product Group Director', 'VP of Product Marketing'] }],
  /* weak11-d: the extra tracks' modern labels leaked into early eras (Jebel Ali port opened 1979,
     DIFC in 2004, mRNA as a job label is 2020s, sukuk issuance is 2000s). The work is older than
     the label, so the era prints its own words; rungs and pay are untouched. Years are modelled
     label bounds, not founding claims. */
  petroleum_energy: [{ before: 1975, label: 'Petroleum & Upstream Energy' }],
  supply_chain_ports: [{ before: 1980, label: 'Maritime Ports & Shipping' }, { before: 2000, label: 'Maritime Ports, Suez & Shipping' }],
  urban_masterplan: [{ before: 1990, label: 'Architecture & Urban Planning' }],
  mining_minerals: [{ before: 2010, label: 'Mining, Gold & Phosphate' }],
  agritech_food: [{ before: 2010, label: 'Agriculture, Food & Cold Chain' }],
  edtech_curriculum: [{ before: 2010, label: 'International School Leadership' }],
  biotech_genomics: [{ before: 2020, label: 'Biotechnology & Genomics R&D' }],
  international_arb: [{ before: 2004, label: 'International Commercial Arbitration' }],
  robotics_automation: [{ before: 2010, label: 'Industrial Robotics & Automation' }],
  islamic_finance: [{ before: 2000, label: 'Islamic Banking & Treasury' }],
  renewable_solar: [{ before: 2015, label: 'Renewable Solar & Desalination' }]
};
/* v420 DESIGN CALL (tuning): first year a V1 emerging track exists as a job, where the data's own availableFrom is too early. Cloud/DevOps follows AWS 2006 and the DevOps term 2009. (Mobile apps 2008 and digital content 2005 already come from the track data's own availableFrom; w435 pins both.) */
/* v670 - WHEN A TRACK FIRST EXISTS. A gated track is ABSENT before its year, not greyed out and not shown as "not yet
   available": a 1997 board does not know the future. Each year below is either sourced or a documented estimate.
     mobile_app_development 2008 - the App Store opened in July 2008 and created the job (apple.com newsroom, 2018).
     telecom_5g 2019 - first commercial 5G, South Korea, April 2019 (World Bank, Entering the 5G Era: Lessons from Korea).
     cybersecurity, cybersecurity_analyst 2005 - the modern security title. The work is older and lives on the systems
       administrator track under its own 1997 name; the board does not print a 1997 job called Computer Security Operator.
     data_science 2008 - the title is attributed to Patil and Hammerbacher that year (estimate; the coinage is well attested).
     cloud_devops_engineer 2009 - Debois and the first DevOpsDays (estimate).
     social_media_management 2007 (estimate).
     ai_ml 2010, ai_automation 2015 (estimates).
     digital_content_creator keeps the catalogue's own 2005 (its availableFrom), which w435 pins.
     last_mile_delivery_ops 2014, ev_technician 2012 (estimate, every country but Egypt; see ERA_TRACK_START_BY_COUNTRY), automotive_ev 2010, fintech_product 2012, ecommerce_growth 2012,
       ecommerce_operations 1998 (estimate).
     biotech_genomics is NOT gated: the work existed in 1997 (mRNA research and genomics R&D were real Cairene laboratory
       jobs then), so the board prints its own name and the gate would delete a track the year really had.
     bpo 2003 - call centres exist in the world by 1990, but Egypt's BPO industry is a 2000s industry, and a 1997 Cairene
       could not get that job here. Gated globally at 2003 so no country prints it early. */
export const ERA_TRACK_START = {
  cloud_devops_engineer: 2009, mobile_app_development: 2008, telecom_5g: 2019,
  cybersecurity: 2005, cybersecurity_analyst: 2005, data_science: 2008, social_media_management: 2008,
  ai_ml: 2014, ai_automation: 2022, last_mile_delivery_ops: 2014,
  ev_technician: 2012, automotive_ev: 2010, fintech_product: 2012, ecommerce_growth: 2012,
  ecommerce_operations: 1998, bpo: 2003,
  /* v705: a solar installer is not a 1997 Cairo post. The track's own era-pay note
     already called it "a young trade" before 2005; now the row is absent until then. */
  renewable_energy: 2005,
  /* Slice E: software QA as a named occupation is a 1990s job (modelled estimate); a 1960 board printed QA Engineer at firms that did not exist. */
  qa_engineering: 1995
};
/* A country's own first year for a track, where the world estimate above is wrong for it. ev_technician in Egypt: 2018, the year the first public EV
   charging station opened (11 Feb 2018: Ahram Online, english.ahram.org.eg/NewsContentP/1/290785, and Masrawy of the same date); no earlier EV service post is
   sourced there. Every other country keeps the 2012 estimate in ERA_TRACK_START. */
/* era-c1: quant_risk in Egypt starts in 2009, an ESTIMATE, not a fact. The track's own availableFrom is 1985, which put "Junior Quantitative Risk Specialist,
   EFG Hermes" on the 1997 board. No dated source says when an Egyptian bank or broker first had a quantitative risk function. The earliest sourced
   driver found is the Central Bank of Egypt's strategy for implementing the Basel Accords, announced to the banks at an expanded meeting in October 2009
   (cbe.org.eg/en/laws-regulations/regulations/basel/strategy); the Basel II regulations followed on 18 December 2012 (cbe.org.eg/en/laws-regulations/regulations/basel/basel-ii).
   Those are rule dates, so a desk may be somewhat later and the year is kept as the first year a source points to. Every other country keeps the catalogue's 1985. */
/* Four-lives Slice A: online retail and web work reached Egypt years
   after the USA. A 1998 Cairo board does not list Online Retail
   Operations or a Webmaster post; Egyptian e-commerce is a 2010s
   industry (Jumia Egypt 2012) and web-studio work a 2000s one.
   Modelled first years, stated here. */
const ERA_TRACK_START_BY_COUNTRY = { ev_technician: { egy: 2018 }, quant_risk: { egy: 2009 },
  ecommerce_operations: { egy: 2010, sau: 2005, uae: 2005 },
  ecommerce_growth: { egy: 2012 },
  web_development: { egy: 2002, sau: 2000, uae: 2000 } };
const trackStartFor = (id, country) => ERA_TRACK_START_BY_COUNTRY[id]?.[country] ?? ERA_TRACK_START[id];
/* Slice E: every track carries an explicit era field. Tracks whose data row
   has no availableFrom are either gated above (ERA_TRACK_START), renamed by
   era (ERA_TRACK_TITLES), or listed here as all-era because the occupation
   itself predates 1960. No track is era-silent any more. */
export const TRACK_ERA_FIELDS = (() => {
  const out = {};
  const allEra = ['business','accounting','investment','marketing','sales','hr','consulting','product','medicine','surgery','pediatrics','cardiology','nursing','pharmacy','dentistry','psychology','veterinary','physiotherapy','law','prosecutor','engineering','architect','civil_eng','tech','analytics','product_design','teaching','academia','hospitality','aviation','media','government','trades','entry','software','finance','pharma'];
  for (const id of allEra) out[id] = { availableFrom: 1960, basis: 'all-era: the occupation predates 1960; era titles rename it where the modern name is younger' };
  for (const [id, year] of Object.entries(ERA_TRACK_START)) out[id] = { availableFrom: year, basis: 'gated: see ERA_TRACK_START basis notes' };
  for (const vt of (V1_CAREER_TRACKS || [])) if (vt.availableFrom && !out[vt.id]) out[vt.id] = { availableFrom: Number(vt.availableFrom), availableUntil: vt.availableUntil && vt.availableUntil < 9000 ? Number(vt.availableUntil) : null, basis: 'track data row' };
  for (const et of (EXTRA_MODERN_TRACKS || [])) if (!out[et.id]) out[et.id] = { availableFrom: Number(et.availableFrom) || 1960, basis: 'track data row' };
  out.bpo = { availableFrom: 2003, basis: 'gated: see ERA_TRACK_START basis notes' };
  return out;
})();
/* v625 ERA PAY (design calls, mine, disclosed): the era title above changes the job's name but the listing kept pricing it as
   the modern occupation. In 1997 Cairo that put a junior statistician (1,106 EGP) above a junior software engineer (728), a
   computer security operator on the same figure, and a repair technician on 983 - a technician above a graduate engineer.
   Before the modern job existed the same track was an ordinary graduate or trade post, so it is priced as one. Each figure is
   a multiplier on the country's own entry wage, set below the software track's 1.48 and above the cashier/entry floor of
   0.78-0.88; the rung multipliers are unchanged, so the whole ladder moves down with the entry rung. */
const ERA_TRACK_PAY = {
  data_science: [{ before: 2010, payMult: 1.20 }],        /* "Statistics & Applied Mathematics" - a statistics post, not a data scientist */
  cybersecurity: [{ before: 2000, payMult: 1.30 }],      /* "Computer Security" - an operations post */
  cybersecurity_analyst: [{ before: 2000, payMult: 1.30 }],
  web_development: [{ before: 2000, payMult: 1.35 }],    /* a web studio's hand, not a platform engineer */
  legacy_pc_support: [{ before: 2000, payMult: 1.05 }],  /* computer repair technician */
  renewable_energy: [{ before: 2005, payMult: 1.10 }],   /* solar installer, a young trade */
  ecommerce_operations: [{ before: 2005, payMult: 1.10 }] /* online retail operations, before online retail */
};
/* v625 ONE ROLE, ONE ROW (design call, mine): three pairs of tracks are the same occupation listed twice, and in 1997 Cairo
   two of them landed on the same employer in the same year - core `software` next to V1 `tech` (Junior Software Engineer and
   Junior Developer, both IBM Egypt, 728 and 983 EGP), and `aviation` next to `aviation_pilot` (both First Officer at EgyptAir).
   The V1 twin is left out of the market when it resolves to the same employer as the core track, unless the player already has
   experience on the twin, so an existing career still sees its own track's listing. The track itself is never removed: saves
   resolve, and two different firms hiring for the same trade stay two listings. */
const MARKET_ALIAS = { tech: 'software', cybersecurity_analyst: 'cybersecurity', aviation_pilot: 'aviation', business: 'finance' };
/* era-c1: one employer, one name. The roster spells the same bank two ways (the core finance list says "NBE (National Bank of Egypt)",
   the V1 banking list says "National Bank of Egypt"), so a same-employer test on the raw string let the bank list twice on one board,
   225 EGP apart in 1997. Both spellings fold to the full name here, for the comparison only; the name the player sees is untouched. */
const EMPLOYER_SAME_FIRM = { 'nbe (national bank of egypt)': 'national bank of egypt', 'national bank of egypt (nbe)': 'national bank of egypt' };
export function sameFirmKey(name) { const k = String(name || '').trim().toLowerCase(); return EMPLOYER_SAME_FIRM[k] || k; }
export function eraTrackTitles(trackId, year) {
  const v = (ERA_TRACK_TITLES[trackId] || []).find(e => year < e.before);
  return v || null;
}
export function getMergedCareerTracks(year = 2026, country = null) {
  const map = {};
  /* 1. Core 10 normalized tracks */
  for (const [id, tr] of Object.entries(CAREER_TRACKS)) {
    map[id] = { ...tr, id };
  }
  /* 2. All 61 V1 deep career tracks (era-aware for legacy vs emerging roles!) */
  for (const vt of (V1_CAREER_TRACKS || [])) {
    if (map[vt.id]) continue;
    const ind = String(vt.industry || '');
    if (vt.availableFrom && year < Number(vt.availableFrom)) continue;
    if (vt.availableUntil && year > Number(vt.availableUntil)) continue;
    if (trackStartFor(vt.id, country) && year < trackStartFor(vt.id, country)) continue;
    if (ind.startsWith('legacy_') && year > 1998) continue;
    if (ind.startsWith('emerging_') && year < 1996) continue;
    if (ind === 'emerging_ai_automation' && year < 2016) continue;
    if (ind === 'emerging_social_media' && year < 2008) continue;

    const lvls = Array.isArray(vt.levels) && vt.levels.length ? vt.levels : [{ level: 0, title: vt.label, baseSalaryEGP: 96000, requirements: {} }];
    const base0 = Math.max(36000, Number(lvls[0].baseSalaryEGP || 84000));
    const isDoctorOrDentist = ['medicine', 'dentistry'].includes(vt.requiresDegree);
    const rawPayMult = Number((base0 / 90000).toFixed(2));
    /* Pay inversion root was access, not the pay level: senior-priced tech
       posts were open to a no-degree applicant (SKILL_GATED_TRACKS below
       now gates them by degree or code-track experience, and a pilot
       licence gates First Officer). */
    const payMult = isDoctorOrDentist ? Math.max(1.22, rawPayMult) : clamp(rawPayMult, 0.78, vt.id === 'aviation' ? 2.25 : 4.1);
    map[vt.id] = {
      id: vt.id,
      label: vt.label,
      industry: vt.industry || 'business',
      reqDegrees: vt.requiresDegree ? [vt.requiresDegree] : [],
      payMult,
      visaDemand: vt.requiresDegree ? 0.68 : 0.25,
      rungs: lvls.map((lv, idx) => ({
        level: idx,
        title: lv.title || `${vt.label} L${idx + 1}`,
        minExp: Number(lv.requirements?.years || idx * 2),
        /* v2.8 — keep the rung's own one-line description ("what the job
           actually involves") so the market listing can show it. */
        desc: lv.desc || null,
        mult: Number(Math.max(1.0, isDoctorOrDentist && idx >= 2 ? ((lv.baseSalaryEGP || base0) / base0) * 1.18 : (lv.baseSalaryEGP || base0) / base0).toFixed(2))
      }))
    };
  }
  /* THE TRACKS THE OLD 2.25 CAP CLIPPED (level-0 base above 202,500; not doctors, not aviation, which keeps its own shape and the 2.25 cap).
     Level 0 now reads its own base: P0 = payMult = base0 / 90,000. A top rung may not end higher than it did before that change, because the sourced
     Egyptian software and data bands (cvpromaker.com July 2026, paylab.com/eg) already sit below those tops: Ptop = 2.25 x (top base / base0), the old
     value. Between the two, with P = payMult x rung mult, each rung reads P_i = P0^(1-t) x Ptop^t, where t = ln(base_i / base0) / ln(top base / base0).
     So the rung sits on the geometric path from entry to top by its own base: strictly increasing within a track, no random term, and two tracks tie at a
     rung only if their bases tie. The rung mult is P_i / payMult. */
  for (const vt of (V1_CAREER_TRACKS || [])) {
    const tr = map[vt.id];
    if (!tr || vt.id === 'aviation' || !vt.levels?.length || ['medicine', 'dentistry'].includes(vt.requiresDegree)) continue;
    const x0 = Math.max(36000, Number(vt.levels[0].baseSalaryEGP || 84000));
    if (x0 / 90000 <= 2.25) continue;
    const n = vt.levels.length, xt = Number(vt.levels[n - 1].baseSalaryEGP);
    if (n < 2 || !(xt > x0)) continue;
    const P0 = tr.payMult, Ptop = 2.25 * (xt / x0);
    tr.rungs = tr.rungs.map((r, i) => {
      if (i === 0) return r;
      const t = Math.log(Number(vt.levels[i].baseSalaryEGP) / x0) / Math.log(xt / x0);
      return { ...r, mult: Number((Math.pow(P0, 1 - t) * Math.pow(Ptop, t) / P0).toFixed(3)) };
    });
  }
  /* 3. All 31 Extra Web-Researched Modern Tracks */
  for (const et of (EXTRA_MODERN_TRACKS || [])) {
    if (map[et.id]) continue;
    if (et.availableFrom && year < et.availableFrom) continue;
    if (country && ERA_TRACK_START_BY_COUNTRY[et.id]?.[country] && year < ERA_TRACK_START_BY_COUNTRY[et.id][country]) continue; /* era-c1: a country's own first year, same table the V1 loop reads */
    map[et.id] = {
      id: et.id,
      label: et.label,
      industry: et.id.includes('ai') || et.id.includes('cyber') || et.id.includes('cloud') || et.id.includes('devops') ? 'tech' : 'consulting',
      reqDegrees: et.reqDegrees || [],
      payMult: et.payMult || 1.35,
      visaDemand: et.visaDemand || 0.75,
      rungs: extraTrackTitles(et).map((title, level) => ({ level, title, minExp: [0, 2, 5, 9][level], mult: [1.0, 1.55, 2.25, 3.3][level] }))
    };
  }
  for (const id of Object.keys(ERA_TRACK_TITLES)) {
    const tr = map[id], v = eraTrackTitles(id, year);
    if (!tr || !v) continue;
    const rungs = tr.rungs.map((r, k) => ({ ...r, title: (v.rungs && v.rungs[k]) || r.title }));
    map[id] = { ...tr, label: v.label, rungs };
  }
  /* v625: the era occupation's pay, not the modern one's (see ERA_TRACK_PAY) */
  for (const id of Object.keys(ERA_TRACK_PAY)) {
    const tr = map[id];
    if (!tr) continue;
    const v = ERA_TRACK_PAY[id].find(e => year < e.before);
    if (v) map[id] = { ...tr, payMult: v.payMult };
  }
  /* v670 - THE GATE APPLIES TO THE WHOLE BOARD, not only to the deep tracks: a core or extra track that arrives later is
     absent before its year, so no screen can print a 1997 5G engineer or a 1997 BPO agent. */
  for (const id of Object.keys(ERA_TRACK_START)) {
    if (year < Number(trackStartFor(id, country))) delete map[id];
  }
  /* Weak12 slice D: the era field travels with the board row. TRACK_ERA_FIELDS
     held every track's first year, but merged rows carried none of it, so a
     screen could not say when a tech niche opens without re-deriving the
     gate. availableFrom here is the binding year for this country. */
  for (const tr of Object.values(map)) {
    const era = TRACK_ERA_FIELDS[tr.id];
    if (era) {
      tr.availableFrom = Math.max(era.availableFrom || 1960, trackStartFor(tr.id, country) || 1960);
      if (era.availableUntil) tr.availableUntil = era.availableUntil;
      tr.eraBasis = era.basis;
    }
  }
  return map;
}

/* Titles for the researched modern tracks. A track's field is the label up to its first "&" or comma ("Real Estate Development", not "Real"); a field is never turned into a job by gluing a rank onto it.
   Tracks that name an occupation rather than a field use that occupation's own ranks. */
const EXTRA_TRACK_RANKS = {
  aviation_pilot: ['First Officer', 'Senior First Officer', 'Captain', 'Senior Captain'],
  /* v705: these four tracks were gluing their label onto a rank ("Junior 5-Star Resort
     Specialist", "Junior Cinema Specialist"). Each now uses the occupation's own ranks. */
  diplomacy_policy: ['Attaché', 'Second Secretary', 'First Secretary', 'Counsellor'],
  media_film: ['Production Assistant', 'Assistant Producer', 'Producer', 'Executive Producer'],
  hospitality_luxury: ['Guest Relations Associate', 'Front Office Supervisor', 'Rooms Division Manager', 'General Manager'],
  renewable_solar: ['Solar Installation Technician', 'Solar Crew Lead', 'Solar Project Supervisor', 'Solar Operations Manager'],
  /* Batch24 playtest: the same glue, found in lives - "Principal
     International School system Specialist", "Director of Diagnostic",
     "Junior International Commercial Arbitration (DIFC/LCIA)
     Specialist". These tracks name an occupation too. */
  edtech_curriculum: ['Curriculum Coordinator', 'Head of Curriculum', 'Academic Director', 'Director of Education'],
  clinical_psych: ['Assistant Psychologist', 'Clinical Psychologist', 'Senior Clinical Psychologist', 'Consultant Clinical Psychologist'],
  international_arb: ['Junior Associate, Arbitration', 'Associate, Arbitration', 'Counsel, Arbitration', 'Partner, Arbitration'],
  radiology_imaging: ['Radiology Resident', 'Consultant Radiologist', 'Senior Consultant Radiologist', 'Head of Radiology'],
  cardiology_surg: ['Cardiology Resident', 'Consultant Cardiologist', 'Senior Consultant Cardiologist', 'Head of Cardiology'],
  sovereign_pe: ['Investment Analyst', 'Investment Manager', 'Investment Director', 'Chief Investment Officer'],
  sports_medicine: ['Sports Physiotherapist', 'Senior Sports Physiotherapist', 'Head of Sports Recovery', 'Director of Sports Medicine'],
};
export function extraTrackField(label) { return String(label || '').split('&')[0].split(',')[0].trim(); }
export function extraTrackTitles(et) {
  if (EXTRA_TRACK_RANKS[et.id]) return EXTRA_TRACK_RANKS[et.id];
  const f = extraTrackField(et.label);
  return [`Junior ${f} Specialist`, `${f} Lead`, `Principal ${f} Specialist`, `Director of ${f}`];
}

const REAL_FALLBACK_COMPANIES = {
  egy: {
    aviation: ['EgyptAir', 'Air Cairo', 'Nesma Airlines'],
    hospitals: ['Dar Al Fouad Hospital', 'As-Salam International Hospital', 'Kasr Al-Ainy Teaching Hospital', 'Saudi German Hospital Cairo'],
    tech: ['Vodafone Intelligent Solutions (_VOIS)', 'Fawry', 'Instabug', 'Valeo Cairo', 'Paymob'],
    engineering: ['Orascom Construction', 'Elsewedy Electric', 'Hassan Allam Holding', 'Arab Contractors'],
    banking: ['CIB (Commercial International Bank)', 'National Bank of Egypt (NBE)', 'EFG Hermes', 'QNB Alahli'],
    default: ['Orascom Group', 'Elsewedy Industrial Group', 'Mansour Group', 'Fawry']
  },
  sau: {
    aviation: ['Saudia', 'Riyadh Air', 'Flynas'],
    hospitals: ['King Faisal Specialist Hospital', 'Dr. Sulaiman Al Habib Medical Group', 'National Guard Health Affairs'],
    tech: ['SDAIA', 'STC Solutions', 'Elm Company', 'Mozn AI'],
    engineering: ['Saudi Aramco', 'SABIC', 'ROSHN Group', 'ACWA Power'],
    banking: ['Al Rajhi Bank', 'Saudi National Bank (SNB)', 'Riyad Bank', 'Jadwa Investment'],
    default: ['Saudi Aramco', 'SABIC', 'STC Group', 'Public Investment Fund (PIF)']
  },
  uae: {
    aviation: ['Emirates Airline', 'Etihad Airways', 'Flydubai', 'Air Arabia'],
    hospitals: ['Cleveland Clinic Abu Dhabi', 'Mediclinic Middle East', 'American Hospital Dubai'],
    tech: ['G42', 'Careem', 'Noon', 'Talabat'],
    engineering: ['ADNOC', 'Emaar Properties', 'Mubadala', 'DP World'],
    banking: ['First Abu Dhabi Bank (FAB)', 'Emirates NBD', 'ADCB'],
    default: ['Mubadala', 'Emaar Group', 'ADNOC', 'Majid Al Futtaim']
  },
  usa: {
    aviation: ['Delta Air Lines', 'United Airlines', 'American Airlines'],
    hospitals: ['Mayo Clinic', 'Johns Hopkins Hospital', 'Cleveland Clinic', 'Mass General Brigham'],
    tech: ['Google', 'Apple', 'Microsoft', 'Stripe', 'OpenAI'],
    default: ['JPMorgan Chase', 'Microsoft', 'General Electric', 'Deloitte US']
  },
  gbr: {
    aviation: ['British Airways', 'Virgin Atlantic', 'easyJet'],
    hospitals: ['Guy’s & St Thomas’ NHS Trust', 'University College London Hospitals', 'Bupa Cromwell Hospital'],
    tech: ['Google DeepMind', 'ARM', 'Revolut', 'Monzo'],
    default: ['Barclays', 'AstraZeneca', 'Rolls-Royce', 'Unilever UK']
  },
  deu: {
    aviation: ['Lufthansa', 'Eurowings', 'Airbus Operations Hamburg'],
    hospitals: ['Charité – Universitätsmedizin Berlin', 'Universitätsklinikum Heidelberg', 'LMU Klinikum Munich'],
    tech: ['SAP', 'Siemens Digital Industries', 'Celonis', 'Infineon'],
    default: ['Siemens AG', 'BMW Group', 'Allianz', 'Bosch']
  },
  che: {
    aviation: ['SWISS (Swiss International Air Lines)', 'Edelweiss Air'],
    hospitals: ['Inselspital Bern', 'Universitätsspital Zürich (USZ)', 'Hôpitaux Universitaires de Genève (HUG)'],
    tech: ['Google Zurich', 'ABB', 'Logitech', 'Sonova'],
    engineering: ['ABB', 'Sika', 'Holcim', 'Stadler Rail'],
    banking: ['UBS', 'Julius Baer', 'Pictet', 'Zürcher Kantonalbank'],
    default: ['Nestlé', 'Novartis', 'Roche', 'Swiss Re']
  },
  swe: {
    aviation: ['SAS (Scandinavian Airlines)', 'Norwegian Air Sweden'],
    hospitals: ['Karolinska Universitetssjukhuset', 'Sahlgrenska Universitetssjukhuset', 'Akademiska sjukhuset'],
    tech: ['Spotify', 'Ericsson', 'Klarna', 'King'],
    engineering: ['Volvo Group', 'ABB Sweden', 'Sandvik', 'Atlas Copco'],
    banking: ['SEB', 'Handelsbanken', 'Swedbank', 'Nordea'],
    default: ['Volvo Group', 'Ericsson', 'H&M Group', 'IKEA']
  },
  tur: {
    aviation: ['Turkish Airlines', 'Pegasus Airlines', 'SunExpress'],
    hospitals: ['Acıbadem Healthcare Group', 'Memorial Hospitals Group', 'Medipol Mega University Hospital'],
    tech: ['Getir', 'Trendyol', 'Turkcell', 'Hepsiburada'],
    engineering: ['Turkish Aerospace Industries (TUSAŞ)', 'Aselsan', 'Rönesans Holding', 'Enka İnşaat'],
    banking: ['Ziraat Bankası', 'Garanti BBVA', 'İşbank', 'Akbank'],
    default: ['Koç Holding', 'Sabancı Holding', 'Turkish Airlines', 'Arçelik']
  }
};

/* A moved / reunited spouse's pay is a REAL job in her field at a real
   company in the new country — never a converted figure (v86.62 correction,
   ported here). Track from the person's own track, else title keywords,
   else degree; rung by age/experience; employer from the real-company pool;
   salary from the era salary table x track pay x rung. Nurses get the
   nursing ladder (Staff Nurse -> Director of Nursing), not doctor titles. */
const NURSING_RUNGS = [
  { level: 0, title: 'Staff Nurse', mult: 0.55 },
  { level: 1, title: 'Senior Staff Nurse', mult: 0.75 },
  { level: 2, title: 'Charge Nurse', mult: 1.05 },
  { level: 3, title: 'Nursing Sister / Matron', mult: 1.45 },
  { level: 4, title: 'Director of Nursing', mult: 2.1 }
];

function trackFromTitle(title) {
  const t = (title || '').toLowerCase();
  if (/nurs/.test(t)) return 'nursing';
  if (/doctor|physician|surgeon|medic|dentist/.test(t)) return 'medicine';
  if (/engineer|architect/.test(t)) return 'engineering';
  if (/software|developer|programmer|data scientist|cyber/.test(t)) return 'software';
  if (/account|financ|bank|invest|audit/.test(t)) return 'finance';
  if (/pharmac/.test(t)) return 'pharma';
  if (/lawyer|attorney|solicitor|advocate/.test(t)) return 'law';
  if (/teacher|lecturer|professor/.test(t)) return 'teaching';
  return null;
}

function trackFromDegree(degree) {
  return { medicine: 'medicine', cs: 'software', engineering: 'engineering', business: 'finance', pharmacy: 'pharma', law: 'law', education: 'teaching' }[degree] || null;
}

export function findRealJobForPerson(S, person, countryId) {
  if (!person || !person.career) return null;
  const oldTitle = person.career.title || '';
  const trackId = (person.career.track && CAREER_TRACKS[person.career.track])
    ? person.career.track
    : trackFromTitle(oldTitle)
    || trackFromDegree((person.education?.degrees || [])[0])
    || 'trades';
  const expYears = person.career.yearsExperience || Math.max(0, (person.age || 25) - 22);
  const rungIdx = Math.min(4, Math.floor(expYears / 4));
  let title, mult, payMult, industry;
  if (trackId === 'nursing') {
    const rung = NURSING_RUNGS[rungIdx];
    title = rung.title;
    mult = rung.mult;
    payMult = (CAREER_TRACKS.medicine?.payMult || 1.52);
    industry = 'medicine';
  } else {
    const track = CAREER_TRACKS[trackId] || CAREER_TRACKS.trades;
    const rung = track.rungs[Math.min(rungIdx, (track.rungs.length || 1) - 1)] || track.rungs[0];
    title = rung?.title || oldTitle || 'Staff';
    mult = rung?.mult || 1;
    payMult = track.payMult || 1;
    industry = track.industry || trackId;
  }
  const employer = pickRealCompanyForTrack(countryId, S.year, trackId === 'nursing' ? 'medicine' : trackId, industry, S);
  if(!employer)return null;
  title = titleAtEmployer(title, employer);
  const baseEntry = eraSalary(getCountry(countryId).annualSalaryTiers2026.entry / 12, countryId, S.year);
  const monthlyGross = Math.round(baseEntry * payShape(countryId, trackId, payMult, mult));
  // NPCs keep the flat career shape (title/employer/track/monthlyIncomeNative)
  // and also carry a job object for any code that reads career.job.
  person.career.title = title;
  person.career.employer = employer;
  person.career.track = trackId;
  person.career.monthlyIncomeNative = monthlyGross;
  person.career.employed = true;
  person.career.job = {
    employer, title, track: trackId, level: rungIdx, monthlyGross,
    startYear: S.year, monthsInRole: 0, monthsAtFirm: 0, performance: 65, workMode: 'normal', bossId: null
  };
  person.residenceCountry = countryId;
  return person.career.job;
}

const SLOP_COMPANY_RE = /Continental .* Partners|National Group|Global .* Corp|Generic /i;

export const JOB_EMPLOYER_SECTORS={
 software:'tech',medicine:'hospitals',engineering:'engineering',finance:'banking',pharma:'healthcare',law:'law',teaching:'schools',bpo:'telecom',trades:'retail',
 business:'banking',accounting:'accounting',investment:'banking',marketing:'fmcg',sales:'retail',hr:'fmcg',consulting:'consulting',product:'tech',
 surgery:'hospitals',pediatrics:'hospitals',cardiology:'hospitals',nursing:'hospitals',pharmacy:'hospitals',dentistry:'dental',psychology:'hospitals',veterinary:'veterinary',physiotherapy:'hospitals',prosecutor:'government',architect:'architecture',civil_eng:'engineering',
 petroleum_energy:'oil_gas',renewable_solar:'emerging_renewables',islamic_finance:'banking',sovereign_pe:'banking',urban_masterplan:'architecture',aviation_pilot:'aviation',radiology_imaging:'hospitals',cardiology_surg:'hospitals',biotech_genomics:'healthcare',fintech_product:'tech',supply_chain_ports:'logistics',hospitality_luxury:'hotels',semiconductor_vlsi:'tech',robotics_automation:'manufacturing',quant_risk:'banking',international_arb:'law',diplomacy_policy:'government',media_film:'media',telecom_5g:'telecom',agritech_food:'manufacturing',real_estate_dev:'engineering',edtech_curriculum:'schools',clinical_psych:'hospitals',automotive_ev:'emerging_ev',mining_minerals:'mining',ecommerce_growth:'emerging_ecommerce',aerospace_sat:'engineering',sports_medicine:'hospitals'
};
/* v705 AN EMPLOYER HOLDS ONLY THE WORK IT DOES (second audit pass, realism review).
   The employer pool is chosen by a sector bucket, and two buckets are too coarse to
   be believable: 'government' put a Junior Foreign Service Specialist at the Ministry
   of Health, and 'media' put a Junior Cinema Specialist at Al-Ahram, a newspaper. The
   rule now reads the employer's own name:
     - a ministry or public body holds the work its name names, and a body whose field
       cannot be read holds only the plain civil-service track;
     - a newspaper holds print and reporting work, not film; a broadcaster or a studio
       holds film; a hotel holds hotel work.
   A track with no employer that can hold it is not offered at all: a shorter board that
   reads true beats a longer one that does not. (Design call: the field words below are
   mine, read off the employer names already in the data.) */
const GOV_FIELD_TRACKS = {
  health: ['medicine', 'nursing', 'pharmacy', 'psychology', 'physiotherapy', 'radiology_imaging', 'cardiology', 'cardiology_surg', 'pediatrics', 'surgery', 'dentistry', 'clinical_psych', 'sports_medicine', 'biotech_genomics'],
  foreign: ['diplomacy_policy'],
  education: ['teaching', 'academia', 'edtech_curriculum'],
  justice: ['law', 'prosecutor', 'international_arb'],
  finance: ['finance', 'accounting', 'investment', 'islamic_finance', 'quant_risk', 'business'],
  petroleum: ['petroleum_energy'],
  telecom: ['telecom_5g', 'software', 'cybersecurity', 'cybersecurity_analyst'],
  transport: ['supply_chain_ports', 'civil_eng'],
  agriculture: ['agritech_food'],
  electricity: ['renewable_energy'],
  housing: ['civil_eng', 'architect', 'urban_masterplan'],
  culture: ['media', 'media_film'],
  planning: ['urban_masterplan', 'civil_eng'],
  manpower: ['hr'],
  defence: ['government'],
};
const GOV_NAME_FIELD = [
  [/health|hospital|medical/i, 'health'],
  [/foreign/i, 'foreign'],
  [/education|school|universit/i, 'education'],
  [/justice|prosecut|attorney|court/i, 'justice'],
  [/financ|econom|tax|treasur/i, 'finance'],
  [/petroleum|oil|gas/i, 'petroleum'],
  [/communication|telecom|information technology/i, 'telecom'],
  [/transport|railway|road/i, 'transport'],
  [/agricultur/i, 'agriculture'],
  [/electric|energy|renewab/i, 'electricity'],
  [/housing|construction|urban/i, 'housing'],
  [/culture|antiquit|tourism/i, 'culture'],
  [/planning/i, 'planning'],
  [/manpower|labour|labor/i, 'manpower'],
  [/defen[cs]e|military|army/i, 'defence'],
];
const PRINT_EMPLOYER_RE = /ahram|youm7|shorouk|newspaper|press|gazette|herald|journal|publisher|cnbc|bloomberg|bbc|cnn|sky news|al arabiya|al jazeera|news channel|news network|\btimes\b|\bpost\b|tribune|chronicle|observer|\bdaily\b|economist|forbes|reuters|financial times/i;
const SCREEN_EMPLOYER_RE = /tv|television|radio|broadcast|ertu|cinema|film|studio|pictures|production/i;
const HOTEL_EMPLOYER_RE = /hotel|resort|hilton|marriott|m[o\u00f6]venpick|sheraton|four seasons|ritz|hyatt|rotana|intercontinental/i;
/* era-c1: a teller works at a counter. A brokerage, an investment bank, an asset manager, an insurer, an audit firm, a sovereign fund or a bank with no branches has no counter, so the entry rung "Junior Analyst / Teller" reads "Junior Financial Analyst" there (not "Junior Analyst", which the business track already uses on the same board), at the same pay. */
export const NO_COUNTER_EMPLOYER_RE = /^efg hermes|^goldman sachs|^morgan stanley|^fidelity|^pwc|^deloitte|^allianz|^public investment fund|^difc partners|^mubadala|^manulife|^sun life|^brascan|^brookfield|^julius baer|^swiss re|^zurich insurance|^mnt-halan|^n26|^revolut|^nubank|canary wharf/i;
export function titleAtEmployer(title, employer) {
  return /\s*\/\s*Teller$/i.test(title || '') && NO_COUNTER_EMPLOYER_RE.test(employer || '') ? 'Junior Financial Analyst' : title;
}
const CONVENTIONAL_EGY_BANK_RE = /^cib\b|commercial international|national bank of egypt|^nbe\b|banque misr|alexandria|alexbank|egyptian british|aaib|arab african|qnb|hsbc|emirates nbd|credit agricole|mashreq|ahli united/i;
export function employerCanHold(name, trackId) {
  const n = String(name || ''), t = String(trackId || '');
  if (!n) return false;
  /* The name rules only touch the three families where a bucket is too coarse to be
     believable. Every other track keeps its sector pool untouched. */
  if (['media', 'media_film', 'journalism'].includes(t)) {
    /* A newspaper, a wire service or a news channel cannot hold film production. */
    if (PRINT_EMPLOYER_RE.test(n)) return t !== 'media_film';
    return true;
  }
  if (['hospitality', 'hospitality_luxury', 'tourism'].includes(t)) {
    if (HOTEL_EMPLOYER_RE.test(n)) return true;
    if (/bank|ministry|authority|stock exchange|sovereign fund/i.test(n)) return false;
    return true;
  }
  /* era-c1: a bank holds the desks it has. Islamic banking work is not done at a conventional bank or at a brokerage (EFG Hermes was
     listed for it). CONVENTIONAL_EGY_BANK_RE names the conventional Egyptian banks in the employer data; islamic_finance takes any other
     bank (Faisal Islamic Bank of Egypt is in the data for it). Where no employer can hold the work the track is not offered, as v705
     already does for the ministries. */
  if (t === 'islamic_finance') return !!islamicBankingEntry(n); /* a bank qualifies only if it has an Islamic banking operation (data/islamicBankingBasis.js), in any country; employerCandidates adds the year gate */
  /* era-c1: a quantitative risk seat is not a retail-bank desk. It stays with the investment house (EFG Hermes, a brokerage and investment bank) and is refused by the conventional and the Islamic retail banks. */
  if (t === 'quant_risk') return !CONVENTIONAL_EGY_BANK_RE.test(n) && !/islamic|adib/i.test(n);
  /* Bank of Alexandria is a commercial bank (alexbank.com), not a central bank or a state body: it holds banking tracks as well as the finance ones. Every other "bank of" name keeps the old rule. */
  if (/^bank of alexandria\b/i.test(n)) return t === 'banking' || (GOV_FIELD_TRACKS.finance || []).includes(t);
  if (/central bank|bank of |stock exchange|investment authority|sovereign fund/i.test(n)) {
    return (GOV_FIELD_TRACKS.finance || []).includes(t);
  }
  if (/ministry|authority|government|municipal|council|directorate/i.test(n)) {
    const field = (GOV_NAME_FIELD.find(([re]) => re.test(n)) || [])[1];
    if (!field) return ['government', 'entry'].includes(t);
    return (GOV_FIELD_TRACKS[field] || []).includes(t);
  }
  /* Slice E industry pairing sanity: a sector bucket is not a licence to
     pair any firm in it with any track. Chip work sits at chip firms, farm
     tech at farm/food firms; where no firm in the pool does that work the
     row is withheld rather than printed at Spotify or a watchmaker. */
  if (t === 'semiconductor_vlsi') return /semiconductor|chip|microsystems|u-blox|sensirion|asml|\barm\b|intel|nvidia|tsmc|micron|infineon|stmicro|nxp|broadcom|qualcomm|applied materials|lam research|tokyo electron|renesas|onsemi|microchip|analog devices|texas instruments|si-vision|silex|micronic|samsung/i.test(n);
  if (t === 'agritech_food') return /syngenta|bayer|corteva|agritech|farm|food|nestl|danone|unilever|bühler|buhler|arla|orkla|ülker|ulker|eti\b|essity/i.test(n);
  if (t === 'robotics_automation') return /robot|automation|abb|fanuc|kuka|siemens|bosch|hitachi|schindler|atlas copco|sandvik/i.test(n);
  return true;
}
export function employerCandidates(country,year,trackId,industry){
 const sector=JOB_EMPLOYER_SECTORS[trackId]||industry||trackId;
 const pool=V1_COMPANIES_BY_COUNTRY?.[country]?.[sector]||[];
 const direct=Object.prototype.hasOwnProperty.call(CAREER_TRACKS,trackId)?getEmployersFor(country,trackId):[];
 const extraAll=[...(EXTRA_REAL_COMPANIES||[]),...EXTRA_COMPANIES_E];
 const extra=extraAll.filter(c=>c.country===country&&(c.industry===sector||c.industry===trackId)&&(!c.founded||c.founded<=year)).map(c=>c.name);
 /* Dated = a founding/era year on record somewhere for this name in this
    country (pool row, extra row, or the founding table). Slice E: an
    undated employer is excluded from pre-1990 boards instead of being
    printed as if it had always existed; from 1990 it may appear. */
 const dated=new Set(); const earliest=new Map();
 const noteYear=(n,y)=>{if(n&&y){dated.add(n);if(!earliest.has(n)||y<earliest.get(n))earliest.set(n,y)}};
 for(const list of Object.values(V1_COMPANIES_BY_COUNTRY?.[country]||{}))for(const c of list||[])if(c)noteYear(c.name,c.founded||c.availableFrom);
 for(const c of extraAll)if(c.country===country)noteYear(c.name,c.founded);
 const isDated=n=>dated.has(n)||employerEraFrom(n)!=null||employerHasRenameChain(n);
 let names=[...new Set([...direct,...pool.filter(c=>(!c.founded||c.founded<=year)&&(!c.availableFrom||c.availableFrom<=year)).map(c=>c.name),...extra])]
  .filter(n=>n&&!SLOP_COMPANY_RE.test(n)&&!isPlaceholderEmployer(n))
  .filter(n=>{const f=employerEraFrom(n);return f==null||f<=year;})
  .filter(n=>{const e=earliest.get(n);return e==null||e<=year;})
  .filter(n=>year>=1990||isDated(n));
 /* No placeholder fallback: when every named firm is too young or undated
    for the year, the track row is withheld. A generic label printed as a
    real employer was the placeholder defect. */
 names=[...new Set(names.map(n=>employerDisplayName(n,year)))].filter(n=>!isPlaceholderEmployer(n));
 if(['civil_eng','urban_masterplan','real_estate_dev'].includes(trackId))names=names.filter(n=>/construction|bechtel|contract|hassan|orascom|r[oö]nesans|en.?ka|roshn|vinci|bouygues|skanska|aec|arup|tata projects|larsen|obayashi|shimizu|taisei|hyundai.*construct|samsung.*c.?t|implenia|peab|enka|webuld|webuild|heijmans|bam\b|nexity|mattamy|tridel|mirvac|stockland|capitaLand|city developments|dlf|cyrela|mrv/i.test(n));
 if(trackId==='prosecutor')names=names.filter(n=>/prosecut|justice|attorney|court/i.test(n));
 names=names.filter(n=>employerCanHold(n,trackId));
 if(trackId==='islamic_finance')names=names.filter(n=>islamicBankingEntry(n).from<=year);
 return names;
}
/* An employer that dismissed you after formal warnings does not hire you straight back. GAME DESIGN (not a real-world figure): 5 years after a dismissal, 3 after a redundancy (the length of a crisis). */
export function recentlyDismissedFrom(S){return ((S&&S.career&&S.career.dismissedFrom)||[]).filter(d=>S.year-d.year<(d.kind==='redundant'?3:5)).map(d=>d.employer);}
function pickRealCompanyForTrack(country,year,trackId,industry,S){
 let names=employerCandidates(country,year,trackId,industry);
 const barred=recentlyDismissedFrom(S);const open=names.filter(n=>!barred.includes(n));if(open.length)names=open;
 names=liveEmployerNames(S,country,names); /* v2.47 — a folded firm hires nobody */
 return names.length?names[(year+trackId.length*3)%names.length]:null;
}

export function getRequiredForeignBoardForJob(S, trackId, reqDegrees = []) {
  ensureExtendedState(S);
  const held = S.credentials.licenses || [];
  const missing = lic => ({
    id: lic.id, label: licenceLabel(lic, S),
    /* The reason is the next step on the record: papers, exam,
       supervised months left, or renewal — never a bare "no". */
    reason: licenceRenewalLapsed(S, lic)
      ? `Your ${licenceLabel(lic, S)} renewal has lapsed. Renew it on the Education tab. You cannot practise on a lapsed licence.`
      : (recognitionState(S, lic).record ? recognitionState(S, lic).lock : null)
        || licenceLock(S, lic)
        || recognitionState(S, lic).lock,
  });
  /* Batch20: regulated work needs the licence of the country of
     practice. A degree earned here is the home route; a foreign
     degree needs recognition (papers, exam, supervised practice)
     in every country, named licence where one exists, generic
     where none does. Only tracks whose one required degree is the
     regulated degree are gated, so a software post that also
     accepts engineering is not blocked by an engineer licence. */
  const REGULATED = ['medicine', 'dentistry', 'pharmacy', 'nursing', 'veterinary', 'physiotherapy', 'law'];
  const degree = reqDegrees.length === 1 && REGULATED.includes(reqDegrees[0]) ? reqDegrees[0] : null;
  /* A flying post needs this country's commercial pilot licence, degree or
     no degree: First Officer was open to anyone with no licence at all.
     Grandfather: a pilot already in the job keeps it (old save). */
  if ((trackId === 'aviation' || trackId === 'aviation_pilot')
      && !(S.career?.employed && S.career?.job?.track === trackId)) {
    const lic = licenceById(`lic_pilot_${S.country}`);
    if (lic && !licenceCountsHere(S, lic)) return missing(lic);
  }
  /* Licence-country enforcement: a foreign-trained regulated degree needs
     recognition in the country of practice (practiceLicenceFor is the
     foreign route — PLAB/USMLE/generic recognition). A home-trained
     degree is the home route and is never sent down the foreign route.
     Grandfather: someone already in that job on an old save keeps it;
     the gate bites on a new application. */
  if (degree && (S.education.degrees || []).includes(degree)
      && degreeCountryFor(S, degree) !== S.country
      && !(S.career?.employed && S.career?.job?.track === trackId)) {
    if (!(degree === 'medicine' && S.country === 'uae' && uaeTier1Exempt(S))) {
      const lic = practiceLicenceFor(S.country, degree);
      if (lic && !licenceCountsHere(S, lic)) return missing(lic);
    }
  }
  /* A lapsed renewal stops practice even for a home-trained doctor. */
  if (degree && (S.education.degrees || []).includes(degree)) {
    const lic = practiceLicenceFor(S.country, degree);
    if (lic && held.includes(lic.id) && licenceRenewalLapsed(S, lic)) return missing(lic);
  }
  const isEng = trackId === 'engineering' || reqDegrees.includes('engineering');
  if (isEng && S.country === 'sau' && S.year >= 2018
      && degreeCountryFor(S, 'engineering') !== 'sau'
      && !held.includes('lic_sau_sce')) {
    return missing(licenceById('lic_sau_sce'));
  }
  return null;
}

export function matchingLicensePayBoost(S,reqDegrees=[]){
  return licencePayBoost(S, reqDegrees);
}

/* The market line for a rung with no licence or postgraduate boost: the country's entry salary tier, that year's wage index, the track's pay multiplier and the rung's. Used to price posts that are written as US-dollar amounts so they sit on the same line as every other job in the country. */
export function marketMonthlyGross(country, year, trackId, level) {
  const tr = getMergedCareerTracks(year)[trackId];
  const rung = tr && (tr.rungs.find(r => r.level === level) || tr.rungs[0]);
  if (!tr || !rung) return 0;
  const base = eraSalary(getCountry(country).annualSalaryTiers2026.entry, country, year);
  return Math.max(Math.round((base / 12) * payShape(country, trackId, tr.payMult, rung.mult)), statutoryMinMonthlyGross(country, year, { month: 6 }));
}
/* A monthly pay written as 2026 US dollars at US wages, in this country's currency: scaled by how this country's market pays the same rung compared with the USA's. The USA is unchanged. */
export function usdMonthlyPayToLocal(country, year, usdMonthly, trackId = 'business', level = 1) {
  const here = marketMonthlyGross(country, year, trackId, level);
  const us = marketMonthlyGross('usa', 2026, trackId, level);
  if (!(here > 0) || !(us > 0)) return Math.round(convertCurrency(usdMonthly, 'usa', country, year));
  return Math.round(usdMonthly * here / us);
}

/* GAME DESIGN (tuned near sourced ranges, not source-verified): an internship pays a fraction of what the same market pays an entry-level hire. The share is set per country from one published intern-pay figure (2024-26) divided by this game's own 2025-26 figure for that country, so it still moves with local wages over the years.
   USA 1.0: NACE 2026 guide, bachelor's interns $23.35/h, about $4,040 a month full time.
   Sources: UK ISE 2024 intern salary 24,159 GBP/yr; Germany JobTeaser 2026 average 1,713 EUR/mo; France legal minimum 4.50 EUR/h (service-public.gouv.fr, 2026), about 683 EUR/mo, used as the figure because no average was found;
   Brazil Nube 2025 average bolsa R$ 1,362; Egypt Wuzzuf 2026 typical 2,500-5,000 EGP (large firms 6,000-8,000); Turkey 2025 legal intern wage 6,631 TRY (Legal500); India Internshala median 8,000 INR; Singapore Straits Times 2025 stipends 1,000-1,500 SGD;
   Switzerland 2,000-2,500 CHF (frontaliers-grandest.eu); UAE Indeed Dubai 3,793 AED; Italy 500-600 EUR (Randstad, regional minimums above the 300 EUR national floor); Japan 1,100-1,500 JPY/h (viviane.jp) at about 160 h; Netherlands 367 EUR average (Eerste Kamer 2024 report) rounded up.
   Weak or borrowed: Saudi Arabia reuses the UAE share, Sweden uses a 7-person pay table (offentligaloner.se, 21,600 SEK). Canada, Australia are left at the US-scaled figure. */
const INTERN_PAY_SHARE = { usa: 1, gbr: 0.86, deu: 0.49, fra: 0.24, bra: 0.43, egy: 0.48, tur: 0.26, ind: 0.2, sgp: 0.33, che: 0.42, uae: 0.45, sau: 0.45, ita: 0.24, jpn: 0.6, nld: 0.12, swe: 0.72 };
export function internMonthlyPayToLocal(country, year, usdMonthly) {
  return Math.round(usdMonthlyPayToLocal(country, year, usdMonthly) * (INTERN_PAY_SHARE[country] ?? 1));
}

export function listAvailableJobs(S) {
  const cObj = getCountry(S.country);
  const degrees = S.education.degrees;
  const merged = getMergedCareerTracks(S.year, S.country);
  const jobs = [];

  for (const [trackId, track] of Object.entries(merged)) {
    /* A sovereign wealth fund job exists only where a state fund of that name does: Saudi (PIF), UAE (ADIA, Mubadala), Singapore (GIC), Egypt (Sovereign Fund of Egypt). Elsewhere the same degree uses the investment and finance tracks. Jobs already held are untouched. */
    if (trackId === 'sovereign_pe' && !['sau', 'uae', 'sgp', 'egy'].includes(S.country)) continue;
    const qualifiedByDegree = track.reqDegrees.length === 0 || track.reqDegrees.some(d => degrees.includes(d));
    const trackExp = S.career.trackExperience[trackId] || 0;

    let bestRung = track.rungs[0];
    for (const r of track.rungs) {
      if (trackExp >= r.minExp) bestRung = r;
    }

    const employer = pickRealCompanyForTrack(S.country, S.year, trackId, track.industry, S);
    if(!employer)continue;
    const baseAnnual = eraSalary(cObj.annualSalaryTiers2026.entry, S.country, S.year);
    const licBoost = matchingLicensePayBoost(S,track.reqDegrees);
    const pgList = S.postgrad?.completed || [];
    const pgBoost = pgList.some(p => p.tier === 'fellowship_phd') ? 1.42 : pgList.length > 0 ? 1.26 : 1.0;
    const monthlyGross = Math.max(Math.round((baseAnnual / 12) * payShape(S.country, trackId, track.payMult, bestRung.mult, track.industry) * licBoost * pgBoost), statutoryMinMonthlyGross(S.country, S.year, { month: S.month }));
    const missingBoard = qualifiedByDegree ? getRequiredForeignBoardForJob(S, trackId, track.reqDegrees) : null;
    const gate = ageGateFor(trackId, bestRung.level, bestRung.title);

    jobs.push({
      id: `${S.country}_${trackId}_${bestRung.level}`,
      track: trackId,
      trackLabel: track.label,
      industry: track.industry || 'general',
      level: bestRung.level,
      title: titleAtEmployer(bestRung.title, employer),
      employer,
      city: S.city,
      monthlyGross,
      qualifiedByDegree,
      missingBoard,
      reqDegrees: track.reqDegrees,
      minExp: bestRung.minExp,
      ageMax: gate.ageMax,
      ageReason: gate.why
    });
  }
  /* v625 one role, one row: when a V1 twin of a core track lands at the same employer in the same year (Junior Software
     Engineer and Junior Developer, both IBM Egypt), only the core row is listed. Two firms hiring for the same trade stay two
     listings, and the player's own track is always listed, so nobody loses the market for the career they are already on. */
  const employerOf = new Map(jobs.map(j => [j.track, j.employer]));
  const listed = jobs.filter(j => {
    const core = MARKET_ALIAS[j.track];
    /* one trade entered twice (Pilot / Aviation and Commercial Airline Pilot): the twin is hidden whoever the employer is. Other twins (tech and software) differ in pay, so they still need the same employer. */
    if (!core || (sameFirmKey(employerOf.get(core)) !== sameFirmKey(j.employer) && !(j.track === 'aviation_pilot' && employerOf.has(core)))) return true;
    return (S.career?.trackExperience?.[j.track] || 0) > 0;
  });
  /* The board leads with the work your degree opens: a post that needs
     the one degree you hold first, then a post that accepts it, then
     open-entry work, then work you cannot do yet. Pay orders each group.
     Before this the list was identical with and without a degree. */
  for (const j of listed) j.degreeFit = recruitFit(S, j);
  return listed.sort((a, b) =>
    (b.degreeFit - a.degreeFit)
    || ((b.qualifiedByDegree ? 1 : 0) - (a.qualifiedByDegree ? 1 : 0))
    || ((a.missingBoard ? 1 : 0) - (b.missingBoard ? 1 : 0))
    || (b.monthlyGross - a.monthlyGross)
    || String(a.title).localeCompare(String(b.title)));
}

export function canLegallyWorkInCurrentCountry(S) {
  const res = S.legal.residency.kind;
  if (['citizen', 'permanent_resident', 'work_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'protection'].includes(res)) {
    return { allowed: true };
  }
  if (res === 'student_visa') {
    return { allowed: true, partTimeOnly: true };
  }
  if (res === 'grace_period') {
    /* Slice C: grace is a sponsor-search window, not a work permit and
       not a deadlock. Full-time sponsor jobs may be applied for and
       taken (hireIntoJob converts the status); part-time gigs,
       internships and recruiter moves stay blocked until then. */
    return { allowed: true, sponsorSearch: true };
  }
  return { allowed: false, reason: 'No permission to work in this country (no papers, or they have run out).' };
}

/* ============================================================================
   v2.8 — JOB CARD DATA (W1 §2: payslip contract, ladder, performance,
   benefits). One record per thing, and the card reads the same records the
   systems use:
   - Leave balance lives on the job itself: job.leave = { annualDays,
     usedDays, year }. Annual days come from vacationEntitlementDays (the
     country's law + tenure); trips and leave actions spend usedDays; the
     balance resets when the year turns. Nothing else stores leave.
   - Performance parts live on the job: job.performanceParts. The manager's
     view is BLENDED from the boss's live relationship record each time it is
     read, so the relationship moves the review.
   - Employer health cover is a flag, S.insurance.employerHealth, set by
     syncEmployerBenefits from the country's contract rules (mandatory /
     NHS / public = covered; typical / limited = not confirmed, so no
     cover). syncEmployerBenefits also re-derives the ONE cover flag,
     S.medical.healthInsurance (private policy OR employer cover), so
     gaining or losing a job updates cover at once. The treatment-cost
     model discounts private care only for cover actually held — a private
     policy pays about a quarter, an employer plan about 45% off, no
     confirmed cover is charged in full — and the Medical tab says
     exactly that.
   ========================================================================== */

/* v395: a degree id shown to the player in plain sentence case ("cs" reads "computer science"), never in capitals. */
export function degreeLabel(d) { return ({ cs: 'computer science' })[d] || String(d || ''); }
export function degreeList(arr, joiner = ' or ') { return (arr || []).map(degreeLabel).join(joiner); }
/* Current study is real study. A final-year computer science student was told
   developer jobs need programming and to go study computer science, as if the
   degree he was finishing did not exist. The skill a course teaches counts
   while he is on it; the degree itself still lands only when he finishes. */
export function currentStudyIn(S, degreeIds) {
  const u = S?.education?.university;
  /* Weak35-D: a part-time evening/open degree counts as current
     study only after a year served — enrolment alone is not skill. */
  const adult = S?.adultLearning?.active;
  if (!u && adult?.kind === 'degree' && (degreeIds || []).includes(adult.subjectId)
      && (Number(adult.elapsedMonths) || 0) >= 12) {
    const year = Math.floor(adult.elapsedMonths / 12) + 1;
    const total = Math.max(year, Math.round(adult.totalMonths / 12));
    return { uni: null, year, total, finalYear: year >= total,
      words: `in year ${year} of ${total} studying ${degreeLabel(adult.subjectId)} part-time (${adult.route === 'open' ? 'open' : 'evening'} degree)` };
  }
  if (!u || !(degreeIds || []).includes(u.majorId)) return null;
  const year = Math.max(1, Number(u.yearInProgram) || 1);
  const total = Math.max(year, Number(u.totalYears) || year);
  return { uni: u, year, total, finalYear: year >= total,
    words: year >= total ? `in the final year of ${degreeLabel(u.majorId)} at ${u.name}` : `in year ${year} of ${total} studying ${degreeLabel(u.majorId)} at ${u.name}` };
}
/* v395: ONE condition for staff travel, used by the trip price (completeLifeSystems), the job card chip and the benefits perk line,
   so the three can never disagree. Aviation track jobs and any pilot title fly standby. */
export function hasStaffTravel(job) { return !!job && (job.track === 'aviation' || job.track === 'aviation_pilot' || /pilot/i.test(job.title || '')); }
function hashStr(s) {
  let h = 0;
  for (let i = 0; i < String(s).length; i++) h = (h * 31 + String(s).charCodeAt(i)) >>> 0;
  return h;
}

export function employerHealthCover(S) {
  const rule = contractRuleFor(S.country);
  const kind = rule.employerHealth;
  if (kind === 'mandatory') return { covered: true, certain: true, kind, label: 'Health insurance, through your employer (required by law)', detail: rule.note };
  if (kind === 'nhs' || kind === 'public') return { covered: true, certain: true, kind, label: 'Health cover, the public system', detail: rule.note };
  if (kind === 'typical') return { covered: false, certain: false, kind, label: 'Health insurance, not guaranteed with this job', detail: `${rule.note} This employer may or may not offer a plan. There is no record of this employer's policy, so it is shown as unconfirmed rather than assumed.` };
  return { covered: false, certain: false, kind, label: 'No health insurance from this job', detail: rule.note };
}

/* v2.12 — the two employer perks are real systems now, decided here next
   to employerHealthCover so the Work tab, the Bank tab and the Medical
   tab can never disagree about them. Industry comes from the same merged
   tracks the job card reads, so the perk line and the eligibility check
   are the same condition.
   Staff loan (finance / banking jobs): bank staff borrow at about the
   bank's own 1-year certificate rate (floored just over it, weak4),
   while anyone else pays the deposit anchor + 5.5 points + shift. The rate is
   derived from the country's own deposit rates for this era, never typed
   in. takeStaffLoan in economyEngine.js books the loan at this rate.
   Staff treatment (medicine / nursing jobs): hospital staff get private
   specialist treatment at their own hospital for about a quarter of the
   full bill. treatmentCostLocal in mortalityModel.js charges exactly
   that, so the Medical tab's prices and the charge agree. */
export function staffLoanTerms(S) {
  const job = S.career?.job;
  const industry = job ? (getMergedCareerTracks(S.year)[job.track] || {}).industry || 'general' : 'general';
  const eligible = !!(S.career?.employed && job && (industry === 'finance' || industry === 'banking' || job.track === 'finance'));
  const rates = eraDepositRates(S.country, S.year);
  /* Weak4 balance probes: the raw cd1Yr anchor ignored the bank's
     own rate factor and the world-event shift the certificate
     actually pays, so in Egypt staff borrowed at 14% against a
     24.8% certificate (borrow-to-print). Weak5-D: the floor reads
     the BEST certificate rate in the country, not the borrower's
     current bank — switching banks after borrowing is free, so a
     floor on the low bank still printed (Egypt 2025 staff 16.9%
     against a 27.7% certificate one switch away). Staff floors at
     best + 0.5pp, still under the standard personal rate, which
     floors at best + 1.5pp. */
  const staffRate = Number(Math.max(rates.cd1Yr, bestBankCdRate(S) + 0.005).toFixed(4));
  /* The "usual personal rate" is personalLoanRate itself, so the staff
     card and the personal loan cards name the same number the booking
     charges (v404; the formula copy here is gone, weak5-D). */
  const standardRate = personalLoanRate(S);
  return { eligible, staffRate, standardRate };
}

export function staffTreatmentEligible(S) {
  const job = S.career?.job;
  if (!S.career?.employed || !job) return false;
  const industry = (getMergedCareerTracks(S.year)[job.track] || {}).industry || 'general';
  return industry === 'medicine' || industry === 'nursing' || job.track === 'medicine' || job.track === 'nursing';
}

/* v2.9 — ONE health-cover flag: S.medical.healthInsurance is the single
   source of truth for "you currently have health cover". It is DERIVED —
   a private policy you bought (S.insurance.health) OR confirmed cover
   from your current job (S.insurance.employerHealth, set below from the
   country's contract rules). Every writer calls this after changing
   either source, so the three flags can never disagree again: gain a job
   with cover and cover appears; resign and employer cover goes with the
   job unless you hold a private policy; cancelling the private policy
   leaves employer cover alone. */
export function syncHealthCover(S) {
  if (!S.medical) S.medical = { conditions: [], fertilityScore: 82, healthInsurance: false };
  if (!S.insurance) S.insurance = { health: false, auto: false, home: false, employerHealth: false };
  /* Weak15-B: a policy in its waiting month is not cover yet, so the
     derived flag must not grant the employer-plan share either. */
  S.medical.healthInsurance = !!(privateHealthCoverActive(S) || S.insurance.employerHealth);
}

export function syncEmployerBenefits(S) {
  ensureExtendedState(S);
  if (!S.insurance) S.insurance = { health: false, auto: false, home: false };
  if (S.insurance.employerHealth === undefined) S.insurance.employerHealth = false;
  S.insurance.employerHealth = !!(S.career?.employed && S.career?.job && employerHealthCover(S).covered);
  /* Resigning (or moving to a job without cover) drops employer cover;
     a private policy, if held, keeps S.medical.healthInsurance true. */
  syncHealthCover(S);
}

/* The contract, the leave balance and the performance breakdown for the
   current job. Backfills old saves (jobs hired before v2.8 have none of
   this) and resets the leave year when the year turns. Called by the
   monthly tick and by the Career tab render — both read the same object. */
var _promotionEligibility; // var: set during a circular module load, before this line runs
export function registerPromotionEligibility(fn) { _promotionEligibility = fn; }
var _seniorRungActions;
export function registerSeniorRungActions(actions) { _seniorRungActions = actions; }
export const SENIOR_RUNG_LEVEL = 3; // design: rungs at or above this level need an application

/* Weak7-D: eligibility for a senior rung is a decision, not a notice.
   Apply now and face the interview, pay for a short course first and
   apply stronger later, or stay in this rung for now. The course and
   the application are the Career tab's own actions, registered by
   careerActions because that module imports this one. */
export function buildSeniorRungScene(S, snapshot = null) {
  const job = S?.career?.job;
  if (!job || !S.career.employed) return null;
  const track = getMergedCareerTracks(S.year)[job.track];
  const nextRung = track?.rungs?.[job.level + 1];
  if (!nextRung || nextRung.level < SENIOR_RUNG_LEVEL) return null;
  const snap = snapshot || { track: job.track, level: nextRung.level, employer: job.employer, year: S.year };
  if (snap.track !== job.track || snap.level !== nextRung.level || snap.employer !== job.employer) return null;
  const courseFee = Math.round(eraUsdCost(400, S.country, S.year));
  const courseDone = (job.actionState?.training || [])
    .some((t) => t.kind === 'course' && t.year === S.year && t.month === S.month);
  const elig = _promotionEligibility ? _promotionEligibility(S) : null;
  return {
    key: `senior_rung_ready_${job.track}_${nextRung.level}_${snap.year}`,
    baseId: 'senior_rung_ready', category: 'career', urgent: true,
    maxPerLife: 99, recurring: true, seniorRungSnapshot: snap,
    title: `You Are Eligible for ${nextRung.title}`,
    text: `You meet the requirements for ${nextRung.title} at ${job.employer}. This step is not automatic. Applying now opens an interview with your manager. A short course first costs ${formatMoney(courseFee, S.country)} and a month of evenings, and counts toward the rung. Staying in your current rung leaves the step for a later review, and you can also apply later under Career.`,
    choices: [
      {
        label: `Apply for ${nextRung.title} now`,
        available: () => !!(_seniorRungActions?.apply && elig?.eligible),
        lockReason: () => elig && !elig.eligible
          ? `You cannot apply yet: ${elig.missing.join('; ')}.`
          : 'The promotion application is not open right now.',
        effect: (st) => {
          const r = _seniorRungActions?.apply(st);
          if (r?.ok && st.career.job) {
            st.career.job.seniorDecision = { level: nextRung.level, year: st.year, month: st.month, choice: 'applied' };
          } else if (r?.msg) recordJournal(st, r.msg, 'career');
        },
      },
      {
        label: `Take a short course first · ${formatMoney(courseFee, S.country)}`,
        available: (st) => !!_seniorRungActions?.train && st.money.cash >= courseFee && !courseDone,
        lockReason: () => courseDone
          ? 'You already took a short course this month.'
          : `The course is ${formatMoney(courseFee, S.country)} and you hold ${formatMoney(S.money.cash, S.country)} in cash.`,
        effect: (st) => {
          const r = _seniorRungActions?.train(st, 'course');
          if (r?.ok && st.career.job) {
            st.career.job.seniorDecision = { level: nextRung.level, year: st.year, month: st.month, choice: 'course_first' };
          } else if (r?.msg) recordJournal(st, r.msg, 'career');
        },
      },
      {
        label: 'Stay in my current rung for now',
        effect: (st) => {
          if (!st.career.job) return;
          st.career.job.seniorDecision = { level: nextRung.level, year: st.year, month: st.month, choice: 'stayed' };
          st.player.vitals.stress = clamp(st.player.vitals.stress - 2);
          recordJournal(st, `You met the bar for ${nextRung.title} at ${job.employer} and chose to stay in your current rung for now. The step stays open at a later review.`, 'career');
        },
      },
    ],
  };
}
export function restoreSeniorRungScene(S, saved) {
  return saved?.seniorRungSnapshot ? buildSeniorRungScene(S, saved.seniorRungSnapshot) : null;
}

export function jobEmploymentFraction(job) {
  return job?.employmentFraction === 0.45 || /^part-time/i.test(job?.title || '') ? 0.45 : 1;
}

export function getJobContract(S) {
  ensureExtendedState(S);
  const job = S.career?.job;
  if (!job) return null;
  const yearsService = firmYearsService(job);
  const rules = contractRuleFor(S.country);
  const annualDays = vacationEntitlementDays(S.country, yearsService);
  if (!job.leave || job.leave.year !== S.year) {
    /* Weak13-A: negotiated extra days are part of the yearly contract,
       so they carry into the new year; only the used days reset. The
       old reset silently took back what "ask for more" had granted. */
    const extraDays = job.leave?.extraDays || 0;
    job.leave = { annualDays: annualDays + extraDays, usedDays: 0, year: S.year, extraDays };
  } else if (job.leave.annualDays !== annualDays + (job.leave.extraDays || 0)) {
    /* v2.8 §3 (W2): extra days granted by a successful "ask for more"
       live in job.leave.extraDays so they survive this recompute. */
    job.leave.annualDays = annualDays + (job.leave.extraDays || 0);
  }
  if (!job.performanceParts) {
    const p = clamp(job.performance ?? 65, 0, 100);
    job.performanceParts = { attendance: clamp(p + 2, 0, 100), quality: p, teamwork: clamp(p - 2, 0, 100), managerView: clamp(p, 0, 100) };
  }
  const probationMonths = rules.probationMonths;
  const onProbation = firmTenureMonths(job) < probationMonths;
  const notice = noticeAndSeveranceFor(S.country, yearsService);
  const isPartTime = jobEmploymentFraction(job) < 1;
  /* Weak36-C: the card names the contract the job record actually
     carries; absent terms are the permanent contract of old saves. */
  const terms = job.contractTerms && CONTRACT_TYPES[job.contractTerms.type] ? job.contractTerms : null;
  const contractType = terms && (terms.type !== 'permanent' || terms.pattern)
    ? `${CONTRACT_TYPES[terms.type].label}${terms.pattern ? `, ${WORK_PATTERNS_SHAPES[terms.pattern]?.label.toLowerCase() || terms.pattern}` : ''}`
    : isPartTime ? 'Part-time contract' : onProbation ? 'Permanent contract, on trial period at work' : 'Permanent contract';
  const merged = getMergedCareerTracks(S.year);
  const industry = merged[job.track]?.industry || 'general';
  /* Weak13-A: a granted better shift lives on the job record, so the
     contract card and the ask can never disagree about the roster. */
  const shift = job.daytimeShift
    ? (isPartTime ? 'Part-time, mostly daytime shifts, agreed with your manager' : 'Mostly daytime shifts, agreed with your manager')
    : isPartTime ? 'Part-time roster, about 20 hours a week' : shiftFor(job.track, industry, Number(job.weeklyHours) || weeklyHoursForTrack(job.track, statutoryWeekFor(S.country)));
  /* v395: the team line shows ONLY people on file. The old team size was a hash of employer and title and the direct-report count was a
     guess from the job level; neither is data, so both are gone. */
  const colleagues = (S.relations?.colleagueIds || []).filter(id => S.people?.[id]?.alive && S.people[id].role === 'colleague').length;
  const manager = job.bossId && S.people?.[job.bossId]?.alive ? (S.people?.[job.bossId]?.fullName || null) : null;
  return {
    rules, yearsService, annualDays,
    leave: job.leave,
    remainingLeave: Math.max(0, job.leave.annualDays - job.leave.usedDays),
    probationMonths, onProbation, contractType, notice, shift, colleagues, manager,
    location: getCountry(S.country).name
  };
}

/* Performance broken into what drives it. The manager's view is blended
   50/50 from the stored part and the boss's LIVE relationship record
   (affection + respect + trust), so a boss who likes you rates you better
   and a boss you have crossed rates you worse. */
export function getPerformanceParts(S) {
  const contract = getJobContract(S);
  if (!contract) return null;
  const job = S.career.job;
  const parts = job.performanceParts;
  const boss = job.bossId && S.people[job.bossId]?.alive ? S.people[job.bossId] : null;
  let managerView = parts.managerView;
  let bossRel = null;
  if (boss?.rel) {
    bossRel = { affection: boss.rel.affection, respect: boss.rel.respect, trust: boss.rel.trust };
    managerView = Math.round((parts.managerView + (boss.rel.affection + boss.rel.respect + boss.rel.trust) / 3) / 2);
  }
  return {
    attendance: Math.round(parts.attendance),
    quality: Math.round(parts.quality),
    teamwork: Math.round(parts.teamwork),
    managerView: Math.round(managerView),
    overall: Math.round(job.performance ?? 65),
    boss: boss ? { name: boss.fullName, rel: bossRel } : null
  };
}

/* The real ladder for the current job's track, era-gated through
   getMergedCareerTracks. Each rung shows its pay (same formula as the job
   market: entry salary × track pay × rung mult × licence/postgrad boosts)
   and its requirements with met / not-met and where you stand. No rung
   without a stated requirement; aviation flight hours are derived from
   years and marked modelled. */
export function getLadderForJob(S) {
  const job = S.career?.job;
  if (!job) return null;
  const merged = getMergedCareerTracks(S.year);
  const track = merged[job.track] || CAREER_TRACKS[job.track];
  if (!track || !Array.isArray(track.rungs)) return null;
  const cObj = getCountry(S.country);
  const degrees = S.education.degrees || [];
  const trackExp = S.career.trackExperience[job.track] || 0;
  const baseAnnual = eraSalary(cObj.annualSalaryTiers2026.entry, S.country, S.year);
  const licBoost = matchingLicensePayBoost(S,track.reqDegrees||[]);
  const pgList = S.postgrad?.completed || [];
  const pgBoost = pgList.some(p => p.tier === 'fellowship_phd') ? 1.42 : pgList.length > 0 ? 1.26 : 1.0;
  const board = getRequiredForeignBoardForJob(S, job.track, track.reqDegrees || []);
  const rungs = track.rungs.map(r => {
    const pay = Math.max(Math.round((baseAnnual / 12) * payShape(S.country, job.track, track.payMult, r.mult, track.industry) * licBoost * pgBoost * jobEmploymentFraction(job)), Math.round(statutoryMinMonthlyGross(S.country, S.year, { month: S.month }) * jobEmploymentFraction(job)));
    const reqs = [
      { label: `${r.minExp} year${r.minExp === 1 ? '' : 's'} in this track`, met: trackExp >= r.minExp, detail: `you have ${trackExp}` }
    ];
    if ((track.reqDegrees || []).length) {
      const held = track.reqDegrees.some(d => degrees.includes(d));
      reqs.push({ label: `Degree in ${degreeList(track.reqDegrees)}`, met: held, detail: held ? `you hold ${degreeList(degrees, ', ')}` : 'not held yet' });
    }
    if (board) reqs.push({ label: board.label, met: false, detail: board.reason || 'not held yet, sit it on the Education tab' });
    reqs.push({ label: 'Performance 72% or better', met: Math.round(job.performance ?? 0) >= 72, detail: `yours is ${Math.round(job.performance ?? 0)}%` });
    if (job.track === 'aviation' && r.minExp > 0) {
      reqs.push({ label: `About ${r.minExp * 750} flying hours`, met: trackExp >= r.minExp, detail: `about ${trackExp * 750} so far`, modelled: true });
    }
    return { level: r.level, title: r.title, pay, current: r.level === job.level, metAll: reqs.every(q => q.met), reqs };
  });
  const next = rungs.find(r => r.level === job.level + 1) || null;
  return { trackLabel: track.label, rungs, next, currentLevel: job.level };
}

/* Projected monthly pension if you retired today — the SAME formula
   retireFromCareer pays. Weak15-A rebuilt its basis, which was
   naive in three ways at once: (1) with no job it invented an entry
   salary in the country you stood in, so 30 years worked in Egypt
   and a move to Britain at 66 paid a British pension of 67% of a
   British entry wage never earned there (measured: 1,561/mo);
   (2) one year of work already paid 23.5% of salary for life;
   (3) a single month at a huge salary before retiring set the
   pension, uncapped. Now: years and last gross come from the
   contribution record accruePensionMonth writes for THIS country
   (an older save with no record falls back to yearsExperience and
   a current job's gross, and invents no salary where there is no
   job and this is not the home country), accrual is 1.5% a year
   plus a small base that itself accrues over the first decade,
   capped at 68%, and pensionable pay is capped at three times the
   entry wage — an insurable-wage ceiling, modelled. Citizens /
   permanent residents only, as before. */
export function projectedPension(S) {
  const entryMonthly = eraSalary(getCountry(S.country).annualSalaryTiers2026.entry / 12, S.country, S.year);
  const rec = S.career.pensionRecord?.[S.country];
  const yearsHere = rec ? rec.months / 12 : null;
  const years = yearsHere ?? (S.career.yearsExperience || 0);
  const expFactor = Math.min(0.68, years * 0.015 + Math.min(10, years) * 0.01);
  const citizen = S.legal.citizenships.includes(S.country) || S.legal.residency.kind === 'permanent_resident';
  /* A recorded last gross is money of its year; index it to today
     the way the pension itself is indexed after retirement. */
  const recGross = rec?.lastGross > 0
    ? rec.lastGross * eraLocalCost(10000, S.country, S.year) / eraLocalCost(10000, S.country, rec.lastYear || S.year)
    : 0;
  const grossBasis = S.career.job?.monthlyGross
    || recGross
    || (!rec && S.homeCountry === S.country && years > 0 ? entryMonthly : 0);
  const pensionableGross = Math.min(grossBasis, entryMonthly * 3);
  let statePension=S.country==='usa'?usStatePension(S).monthly:citizen&&years>0&&pensionableGross>0?Math.round(pensionableGross*expFactor):0;
  /* v670 - the state's own pension floor, from the pension table and never from the wage ladder (see PENSION_MINIMUM_ROWS).
     Where the year has no sourced floor, the computed figure stands alone and the gap is returned so a screen can say so. */
  const pensionFloor = statutoryMinPensionMonthly(S.country, S.year);
  if (statePension > 0 && pensionFloor.monthly != null) statePension = Math.max(statePension, pensionFloor.monthly);
  const potTopUp=S.career.market?.pension?.paidOut?.monthlyTopUp||0;
  return { monthly: statePension+potTopUp, citizen, expFactor, pensionFloor, yearsHere, pensionableGross };
}

/* Simplified shared game accrual, not a country-specific legal entitlement. */
export function computeEndOfService(S) {
  const job = S.career?.job;
  if (!job) return { eligible: false, amount: 0, yrsServed: 0 };
  const yrsServed = firmYearsService(job);
  if (!['sau', 'uae', 'egy'].includes(S.country) || yrsServed < 2 || !(job.monthlyGross > 0)) {
    return { eligible: false, amount: 0, yrsServed };
  }
  const basicPay = job.monthlyGross * 0.65;
  const yrsFirst5 = Math.min(5, yrsServed);
  const yrsAfter5 = Math.max(0, yrsServed - 5);
  return { eligible: true, amount: Math.round(basicPay * (yrsFirst5 * (21 / 30) + yrsAfter5 * 1.0)), yrsServed, model: 'shared simplified rule, not set by law entitlement', basicPayShare: .65 };
}

/* ============================================================================
   v2.8 — JOB MARKET INSIDE INFORMATION + INTERVIEW AS A SCENE (§5)
   One interview rule, used two ways: applyForJob resolves it at once (the
   path the tests and the graduate-offer flow call), while the Apply button
   queues a real interview scene whose choices resolve through the same
   scorer. A rejection always says why — never a silent "no".
   ========================================================================== */

/* The hard gates on any full-time application, in order. The market listing
   and the Apply button read this same function — a job that shows as
   eligible really is one the player can take. */
/* AGE GATES (deploy 17). The board used to offer a Junior Software Engineer and a
   House Officer post to a man of 113, with qualifications as the only barrier.
   The gate follows the role's own demands where the data has them, and a plain
   upper bound where it does not:
     - a first hospital post stops at 45, because nobody takes a first-year
       resident that late;
     - work that is physical stops taking new people at 58 (aircrew, site trades,
       emergency services);
     - professional sport stops at 40;
     - everything else stops at 70, which keeps the board open to a 60-year-old
       who needs the money and still closes it to a man of 113.
   The numbers are a game balance choice, not a claim about any country's law. */
const FIRST_POST = /medicine|nurs|pharmac|dentist|vet|house_officer|resident/i;
const PHYSICAL = /aviation|pilot|flight|construction|mining|fire|police|military|security|sport|athlet|labour|labor|watchman|porter|driver/i;
export function ageGateFor(trackId, level, title) {
  const t = `${trackId || ''} ${title || ''}`;
  if (FIRST_POST.test(t) && (Number(level) || 0) === 0) return { ageMax: 45, why: 'A first hospital post is not offered past 45.' };
  if (/sport|athlet/i.test(t)) return { ageMax: 40, why: 'Nobody signs a first professional contract at this age.' };
  if (PHYSICAL.test(t)) return { ageMax: 58, why: 'This work stops taking new people at 58.' };
  return { ageMax: 70, why: 'This board stops taking applications at 70.' };
}

/* Weak18-B: dismissed, then hired higher. A poor reference after
   three warnings used to cost nothing at the next employer: the
   same month, a dismissed analyst could be hired a grade or two
   above the seat they were fired from, because no gate read the
   dismissal record. For two years after a dismissal for cause,
   with no job held since to rebuild the reference, a HIGHER grade
   than the one lost is closed; the same grade or lower stays open,
   and any grade opens once another job has been held or the two
   years pass. Redundancy is not dismissal and never blocks. */
export function dismissedJumpBlock(S, jobOffer) {
  if (!S?.career || S.career.employed || S.career.job) return null;
  const entries = (S.career.dismissedFrom || []).filter(d => d && d.kind !== 'redundant');
  let latest = entries.slice().sort((a, b) =>
    ((Number(b.year) || 0) * 12 + (Number(b.month) || 1)) - ((Number(a.year) || 0) * 12 + (Number(a.month) || 1)))[0] || null;
  const history = S.career.jobHistory || [];
  if (!latest) {
    const ended = history.filter(j => j?.endReason === 'dismissed').slice(-1)[0];
    if (ended) latest = { employer: ended.employer, year: ended.endYear, month: ended.endMonth,
      track: ended.track, level: ended.level, title: ended.title };
  }
  if (!latest || !Number.isFinite(Number(latest.year))) return null;
  const dismissedAt = Number(latest.year) * 12 + (Number(latest.month) || 1);
  const now = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  if (now < dismissedAt || now - dismissedAt > 24) return null;
  const heldSince = history.some(j => j && j.startYear != null
    && (Number(j.startYear) * 12 + (Number(j.startMonth) || 1)) > dismissedAt);
  if (heldSince) return null;
  const offerLevel = Number(jobOffer?.level) || 0;
  const lostLevel = latest.level != null && Number.isFinite(Number(latest.level)) ? Number(latest.level) : null;
  const reopenYear = Math.floor((dismissedAt + 24 - 1) / 12);
  if (lostLevel != null && offerLevel > lostLevel) {
    return `You were dismissed from ${latest.employer}${latest.title ? ` as ${latest.title}` : ''} and your reference says so. No employer hires you into a higher grade than the one you were dismissed from until that reference is rebuilt: take the same grade or lower first, or wait until ${reopenYear + 1}.`;
  }
  if (lostLevel == null && offerLevel >= 3) {
    return `You were dismissed from ${latest.employer} and your reference says so. No employer hires you straight into a senior grade on that reference: take a lower grade first, or wait until ${reopenYear + 1}.`;
  }
  return null;
}

/* Weak18-B: health gate for physical work. Age was gated, a serious
   active condition only grounded pilots, and a man at 20% health
   could be hired onto a building site or a fire crew. */
export function physicalHealthBlock(S, jobOffer) {
  const t = `${jobOffer?.track || ''} ${jobOffer?.title || ''}`;
  if (!PHYSICAL.test(t) && !/sport|athlet/i.test(t)) return null;
  const serious = (S.medical?.conditions || []).find(c => isSeriousCondition(c.id) && !c.managed);
  const health = Number(S.player?.vitals?.health ?? 100);
  if (serious) {
    return `${jobOffer.employer || 'This employer'} cannot hire you for physical work while you are being treated for ${String(serious.label || serious.name || serious.id).replace(/_/g, ' ')}. Get it managed first, then this post opens.`;
  }
  if (health < 35) {
    return `Your health is ${Math.round(health)}%. This is physical work and no employer passes you fit for it today. Recover first, then this post opens.`;
  }
  return null;
}

export function checkJobApplication(S, jobOffer, opts = {}) {
  /* ONE gate: the listing card (jobEligibility/describeJobRequirements) and
     this hire check must not disagree. Everything is re-derived from the
     player's own record and this year's track catalogue — an offer's
     qualifiedByDegree flag, its minExp and its ageMax are listing-time
     claims, not proof, so a stale or hand-built offer cannot walk a
     69-year-old with no degree and no track experience into a senior post
     the card showed as closed. opts.forRecordRepair skips only the
     retirement/board-age stop (naming an existing job is not a new hire). */
  /* Re-applying for the job you already hold is not a new hire: it
     used to re-hire you and reset monthsInRole to 0. Same employer,
     same track, same level is the same seat — refuse it and leave
     tenure alone. A different level at the same firm is a real move
     and still goes through. Record repair names an existing job, so
     it is exempt. */
  if (!opts.forRecordRepair && S.career?.employed && S.career.job
      && S.career.job.employer === jobOffer.employer
      && S.career.job.track === jobOffer.track
      && (Number(S.career.job.level) || 0) === (Number(jobOffer.level) || 0)) {
    return { ok: false, msg: `You already hold this job: ${S.career.job.title} at ${jobOffer.employer}. Applying for your own seat changes nothing, so nothing was reset.` };
  }
  if (S.player.age < 18) return { ok: false, msg: 'Must be 18+ for full-time employment.' };
  if (isInJail(S)) return { ok: false, msg: 'You are inside this month. No employer hires from a cell.' };
  /* Weak23-D: an unspent conviction bars the matching trust posts
     (money/law after dishonesty, care/teaching after violence) until
     the record is spent. Other posts stay open, with the interview
     penalty below. Record repair names an existing job, so it is
     exempt like the other new-hire stops. */
  if (!opts.forRecordRepair) {
    const recordBar = recordJobBar(S, jobOffer.track);
    if (recordBar) return { ok: false, msg: recordBar };
  }
  const track = getMergedCareerTracks(S.year, S.country)[jobOffer.track];
  if (!track) return { ok: false, msg: 'That kind of work does not exist here in this year.' };
  const rung = (track.rungs || []).find(r => r.level === jobOffer.level) || (track.rungs || [])[0];
  const gate = ageGateFor(jobOffer.track, jobOffer.level, jobOffer.title);
  if (S.player.age > gate.ageMax) return { ok: false, msg: gate.why };
  if (!opts.forRecordRepair) {
    if (S.career?.retired) return { ok: false, msg: 'You are retired. This board takes nobody back full-time. If you take a post, your pension stops while you work.' };
    const retireAge = statutoryRetirementAge(S.country, S.player.gender, S.year);
    if (S.player.age > retireAge) return { ok: false, msg: `This board stops taking new full-time applications at ${retireAge}, the retirement age in ${countryNameInSentence(S.country)}.` };
  }
  if (S.legal.military.status === 'active_duty') {
    return { ok: false, msg: 'Finish active military service before starting civilian employment.' };
  }
  const reqDegrees = track.reqDegrees || [];
  if (S.education.university && reqDegrees.length > 0) {
    const studying = currentStudyIn(S, reqDegrees);
    return { ok: false, msg: studying
      ? `You are ${studying.words}. Finish the degree first, then this post opens (or use Part-Time & Side Gigs!).`
      : 'Finish university before taking a degree-track post (or use Part-Time & Side Gigs!).' };
  }
  const workAuth = canLegallyWorkInCurrentCountry(S);
  if (!workAuth.allowed) {
    return { ok: false, msg: workAuth.reason };
  }
  /* v2.15 W2 — a signed non-compete (from a headhunter move) blocks
     rejoining that employer until it expires. */
  const nc = S.career?.market?.nonCompete;
  if (nc && jobOffer.employer === nc.employer && S.year <= nc.untilYear) {
    return { ok: false, msg: `You signed a non-compete with ${nc.employer} until ${nc.untilYear}. You cannot work for them until then.` };
  }
  const heldDegrees = S.education.degrees || [];
  if (reqDegrees.length && !reqDegrees.some(d => heldDegrees.includes(d))) {
    return { ok: false, msg: `Requires a degree in ${degreeList(reqDegrees)}.` };
  }
  const minExp = rung?.minExp || 0;
  const trackExp = S.career.trackExperience?.[jobOffer.track] || 0;
  if (trackExp < minExp) {
    return { ok: false, msg: `Needs ${minExp} year${minExp === 1 ? '' : 's'} on this track. You have ${trackExp}.` };
  }
  const skillGate = SKILL_GATED_TRACKS[jobOffer.track];
  if (skillGate && !skillGate.degrees.some(d => heldDegrees.includes(d))
      && !currentStudyIn(S, skillGate.degrees)
      && !skillGate.viaTracks.some(t => (S.career.trackExperience?.[t] || 0) > 0)) {
    return { ok: false, msg: `Needs ${skillGate.need}. Study ${degreeList(skillGate.degrees)} or work a post that writes code first.` };
  }
  /* A flying post needs a current medical certificate (the same rule dutyEligibility.js cites). Simplified: while one of the serious conditions is active, no airline will hire you to fly. Not a statement of aviation law. */
  const flying = jobOffer.track === 'aviation' && /pilot|first officer|captain/i.test(jobOffer.title || '');
  const grounding = flying && (S.medical?.conditions || []).find(c => isSeriousCondition(c.id));
  if (grounding) {
    return { ok: false, msg: `${jobOffer.employer} cannot hire you to fly while you are being treated for ${String(grounding.label || grounding.name || grounding.id).replace(/_/g, ' ')}: a pilot needs a current medical certificate.` };
  }
  const missingBoard = getRequiredForeignBoardForJob(S, jobOffer.track, reqDegrees);
  if (missingBoard) {
    return { ok: false, msg: `This job needs ${missingBoard.label}. ${missingBoard.reason || 'Sit it on the Education tab under Languages & professional licences.'}` };
  }
  /* Weak20-C: senior trade posts need the certificate (or the long
     experience route), in the hire gate and on the card alike. */
  if (!opts.forRecordRepair) {
    const tradeBlock = tradeQualificationBlock(S, jobOffer);
    if (tradeBlock) return { ok: false, msg: tradeBlock };
    /* Weak35-D: functional/digital skills gates, same sentence on
       the card and in the hire gate. */
    const basicBlock = basicSkillsBlock(S, jobOffer);
    if (basicBlock) return { ok: false, msg: basicBlock };
  }
  if (!opts.forRecordRepair) {
    const jump = dismissedJumpBlock(S, jobOffer);
    if (jump) return { ok: false, msg: jump };
    const healthBlock = physicalHealthBlock(S, jobOffer);
    if (healthBlock) return { ok: false, msg: healthBlock };
  }
  return { ok: true, workAuth };
}

/* The interview score — same formula as before (Smarts, experience,
   Charisma, Wasta, tailored attire, one seeded roll). Returns the score, the
   verdict, and the weakest area so a rejection can say WHY. */
export function scoreJobInterview(S, jobOffer) {
  const smarts = S.player.vitals.smarts || 0;
  const historyYears = (S.career.jobHistory || []).reduce((n, j) => n + Math.max(0, ((j.endYear || S.year) - (j.startYear || S.year))), 0);
  const expYears = Math.max(S.career.yearsExperience || 0, historyYears);
  const charisma = S.skills?.charisma || 45;
  const charismaBonus = (charisma - 45) * 0.30;
  const wastaBonus = ((S.skills?.wasta || 35) - 35) * 0.22;
  const attireBonus = S.player.appearance?.tailored ? 6 : 0;
  /* v2.8 §3 (W2): a strong reference from your manager or a colleague
     counts in the interview — stored by peopleAtWork on the old job. */
  const referenceBonus = S.career.job?.actionState?.reference
    ? Math.min(10, S.career.job.actionState.reference.strength / 10)
    : 0;
  /* v319 GAME DESIGN: panels quietly read age as risk past 50 (ageism,
     not ability): −0.4 interview points per year over 50, capped at −8.
     Under 50: no effect. Numbers are a game call, not a study. */
  const age = S.player?.age ?? 25;
  const agePenalty = age > 50 ? Math.min(8, (age - 50) * 0.4) : 0;
  /* Two-lives Slice C (2026-12-18): practised work skill counts in the
     interview. A decade of delivered work raised skills the panel never
     read, so a proven worker scored like a new graduate. Average skill
     above 50 adds up to +10; no skill record adds nothing. */
  const skillLevels = Object.values(S.career.workSkills || {}).map(r => Number(r?.level)).filter(Number.isFinite);
  const avgSkill = skillLevels.length ? skillLevels.reduce((a, b) => a + b, 0) / skillLevels.length : null;
  const skillBonus = avgSkill == null ? 0 : clamp((avgSkill - 50) * 0.25, 0, 10);
  /* Weak23-D: employers read an unspent record. The penalty eases
     as the conviction ages and ends when the record is spent
     (modelled, jail.js owns the figure). */
  const recordPenalty = recordInterviewPenalty(S);
  const score = smarts * 0.55 + Math.min(30, expYears * 4) + charismaBonus + wastaBonus + attireBonus + referenceBonus + familyNameInterviewPoints(S) + internshipReferencePoints(S) + skillBonus + randInt(S, 5, 32) - agePenalty - recordPenalty;
  const parts = [
    { key: 'knowledge', value: smarts },
    { key: 'experience', value: Math.min(100, expYears * 12) },
    { key: 'interview presence', value: charisma },
    ...(avgSkill == null ? [] : [{ key: 'practised skill', value: Math.round(avgSkill) }])
  ];
  const weakest = parts.reduce((a, b) => (b.value < a.value ? b : a)).key;
  const hired = score >= 46;
  /* Say when age actually cost the offer: without the penalty they
     would have cleared the bar. */
  const ageCostThem = !hired && agePenalty > 0 && (score + agePenalty) >= 46;
  const ageLine = ageCostThem ? ` The panel also quietly weighed your age (${Math.round(age)}) against you, without that, the offer was yours.` : '';
  /* Say when the record cost the offer, the same honesty as age. */
  const recordCostThem = !hired && recordPenalty > 0 && (score + recordPenalty) >= 46;
  const recordLine = recordCostThem ? ' Your unspent criminal record weighed against you at the panel; without it, the offer was yours. The weight eases as the conviction ages and ends when the record is spent (modelled).' : '';
  const reason = hired
    ? `Interview score ${Math.round(score)}/100 (needed 46), ${jobOffer.employer} offered you the job.`
    : `Interview score ${Math.round(score)}/100 (needed 46). Your weakest area was ${weakest}, and ${jobOffer.employer} hired another candidate who was stronger there. Build ${weakest === 'knowledge' ? 'Smarts' : weakest === 'experience' ? 'years of experience' : weakest === 'practised skill' ? 'practised work skill by delivering hard assignments' : 'Charisma'} and try again.${ageLine}${recordLine}`;
  return { score, hired, weakest, reason, agePenalty, ageCostThem, recordPenalty, recordCostThem, skillBonus, avgSkill: avgSkill == null ? null : Math.round(avgSkill) };
}

/* The gross on the offer letter: a student-visa hire is part-time only at
   45% of the listed gross (the visa system's real rule); strong Charisma or
   tailored attire negotiates a little more. */
function offerGross(S, jobOffer, workAuth) {
  const negotiationMult = (S.skills?.charisma || 45) >= 72 ? 1.07 : (S.player.appearance?.tailored ? 1.03 : 1.0);
  return Math.round((workAuth.partTimeOnly ? jobOffer.monthlyGross * 0.45 : jobOffer.monthlyGross) * negotiationMult);
}

/* The hire itself — one place, used by both the immediate path and the
   interview-scene path. Unchanged behaviour: job record, PSW/grace visa
   upgrade with the UK salary threshold, boss spawn, income-surge fact,
   journal line. */
/* v2.15 W2 — exported so a headhunter offer hires through the same one
   path; extra.exactGross hires at the exact offered gross, so the offer
   letter and the pay match. */
export function hireIntoJob(S, jobOffer, workAuth, extra = {}) {
  /* Gulf sponsor transfer: the permit names a sponsor. Taking a job with a
     different employer needs the old sponsor's no-objection (NOC) first,
     unless the contract year is served or the sponsor is a paper ("ghost")
     sponsor. A refusal keeps the old job and the old sponsor; a granted
     transfer writes the new employer onto the permit, so the sponsor on
     the record is always the employer who pays the wage. */
  const res0 = S.legal?.residency;
  if (res0?.kind === 'gulf_iqama' && res0.sponsorName && jobOffer.employer !== res0.sponsorName && !S.legal.citizenships.includes(S.country)) {
    const arch = GULF_SPONSOR_ARCHETYPES[res0.sponsorArchetype];
    const servedYear = (S.career.job?.monthsInRole || 0) >= 12 || !S.career.job;
    const freeToMove = servedYear || ['ghost', 'multinational', 'generous', 'family_sponsor'].includes(res0.sponsorArchetype);
    if (!freeToMove && arch && !chance(S, arch.grantsTransferNocChance)) {
      recordJournal(S, `${res0.sponsorName} refused the no-objection letter for a transfer to ${jobOffer.employer}. Your permit still names ${res0.sponsorName}, so the move cannot go ahead yet.`, 'visa');
      return { ok: false, msg: `${res0.sponsorName} refused the transfer letter. Your sponsor is still ${res0.sponsorName}.` };
    }
    const oldSponsor = res0.sponsorName;
    transitionResidency(S, 'gulf_iqama', { permitName: res0.permitName, sponsorName: jobOffer.employer, sponsorArchetype: 'fair', expiresYear: S.year + 2, expiresMonth: S.month, familySponsored: res0.familySponsored, force: true });
    if (S.legal.ghostSponsor) S.legal.ghostSponsor = null;
    recordJournal(S, `Sponsor transfer approved: your permit moved from ${oldSponsor} to ${jobOffer.employer}. ${jobOffer.employer} is now the sponsor who pays your wage.`, 'visa');
  }
  /* Phase A: a work-visa sponsor follows the job too. The permit kept
     naming the old employer after a job change outside the Gulf. */
  if (res0?.kind === 'work_visa' && res0.sponsorName && jobOffer.employer !== res0.sponsorName
      && !S.legal.citizenships.includes(S.country)) {
    const oldSponsor = res0.sponsorName;
    transitionResidency(S, 'work_visa', { permitName: res0.permitName, sponsorName: jobOffer.employer,
      sponsorArchetype: res0.sponsorArchetype, expiresYear: res0.expiresYear, expiresMonth: res0.expiresMonth,
      familySponsored: res0.familySponsored, force: true });
    recordJournal(S, `Your work permit sponsor moved from ${oldSponsor} to ${jobOffer.employer}, the employer who now pays your wage.`, 'visa');
  }
  /* Never taken below the legal minimum (jobLegalFloorGross, the same rule the monthly tick repairs to). exactGross is the unfloored door
     (headhunter offers), so it is floored here. */
  const rawGross = extra.exactGross != null ? Math.round(extra.exactGross) : offerGross(S, jobOffer, workAuth);
  const gross = Math.max(rawGross, jobLegalFloorGross(S.country, S.year, S.month, { title: workAuth.partTimeOnly ? 'Part-Time' : '' }));
  const prevGross = S.career.job?.monthlyGross || 0;
  /* Two-lives Slice C: being rehired by the same firm is not a first
     day. Firm tenure and the performance record carry over; only the
     seat clock restarts. A different firm starts clean, as before. */
  const prevJob = S.career.job;
  const rehire = prevJob && prevJob.employer === jobOffer.employer ? prevJob : null;
  if (S.career.job) recordJobEnd(S, 'left');

  S.career.employed = true;
  S.career.unemployedMonths = 0;
  S.career.unemployment = null; /* v2.38 — re-employment ends the benefit */
  /* A retired man who takes a post comes out of retirement, by design, and the pension is paid only while retired is set. Say so in the
     journal where it happens, so no hire path (an application, the family company's post, the analyst offer) ends a pension unannounced. */
  if (S.career.retired) recordJournal(S, 'You came out of retirement to take a post. Your pension stops while you work.', 'career');
  S.career.retired = false;
  S.career.job = {
    id: jobOffer.id, /* v2.45.x - keep the offer id: the family company post marker and the country_track_level ids used to be dropped here */
    employer: jobOffer.employer,
    city: jobOffer.city || S.city,
    title: workAuth.partTimeOnly ? `Part-Time ${jobOffer.title}` : jobOffer.title,
    employmentFraction: workAuth.partTimeOnly ? 0.45 : 1,
    track: jobOffer.track,
    level: jobOffer.level,
    monthlyGross: gross,
    /* v625: the week this role keeps, stored on the job so the work model, the warnings and the contract card all read the
       same figure the listing showed. Part-time keeps the 20-hour student-visa week. */
    weeklyHours: workAuth.partTimeOnly ? 20 : weeklyHoursForTrack(jobOffer.track, statutoryWeekFor(S.country)),
    startYear: S.year, startedAtAbs: S.year*12+S.month, firstPayFraction: 0.5, payIndexYear: S.year,
    monthsInRole: 0, monthsAtFirm: rehire ? (Number(rehire.monthsAtFirm ?? rehire.monthsInRole) || 0) : 0,
    performance: rehire ? (Number(rehire.performance) || 68) : 68,
    ...(rehire?.performanceParts ? { performanceParts: { ...rehire.performanceParts } } : {}),
    workMode: 'normal',
    bossId: null
  };
  /* v2.47 — the employer is a real firm in the save, not just a name:
     link the job to its roster company (the family post is not one). */
  if (S.career.job.id !== 'family_company_post') {
    const co = findOrCreateCompany(S, S.career.job.employer, S.career.job.track);
    if (co) S.career.job.companyId = co.id;
  }
  recordJobStart(S, S.career.job);

  /* If on PSW / Chancenkarte / Grace Period in a host country and hired in skilled role, upgrade to Sponsored Work Visa! */
  if (['post_study_work', 'grace_period'].includes(S.legal.residency.kind) && !S.legal.citizenships.includes(S.country)) {
    /* Enforce UK £38,700 / £41,700 Skilled Worker Salary Threshold (with <26 New Entrant & NHS Medicine/Teaching exemptions!) */
    if (S.country === 'gbr' && S.year >= 2024) {
      const annualOffer = gross * 12;
      const discounted = S.player.age < 26 || ['medicine', 'nursing', 'teaching'].includes(jobOffer.track);
      const minThreshold = eraSalary(discounted ? 30960 : (S.year >= 2025 ? 41700 : 38700), 'gbr', S.year);
      if (annualOffer >= minThreshold) {
        transitionResidency(S, 'work_visa', {
          permitName: `UK Skilled Worker Visa (${discounted ? 'New Entrant / Health Scale' : 'Standard Threshold'})`,
          sponsorName: jobOffer.employer,
          expiresYear: S.year + 3,
          graceMonthsLeft: 0,
          force: true
        });
        S.legal.blockedAccount = null;
      }
    } else {
      const newKind = (S.country === 'sau' || S.country === 'uae') ? 'gulf_iqama' : 'work_visa';
      /* GAME DESIGN (mine, unsourced) v2.31: the EU Blue Card is not any German
         work visa — it needs the real salary bar (2024 anchors: 45,300 EUR/yr
         standard, 41,042 EUR/yr for shortage tracks), era-scaled like the UK
         branch above. Below the bar the correct step is a plain German work visa. */
      const deuBlueCardBar = S.country === 'deu'
        ? eraSalary(['medicine', 'nursing', 'teaching', 'engineering', 'software', 'pharma'].includes(jobOffer.track) ? 41042 : 45300, 'deu', S.year)
        : 0;
      transitionResidency(S, newKind, {
        permitName: (S.country === 'sau') ? 'Saudi Work Iqama' : (S.country === 'uae') ? 'UAE Residence Visa' : (S.country === 'deu' ? ((gross * 12) >= deuBlueCardBar ? 'German EU Blue Card' : 'German Work Visa (below the EU Blue Card salary bar)') : `${getCountry(S.country).adjective} Skilled Work Visa`),
        sponsorName: jobOffer.employer,
        sponsorArchetype: 'fair',
        expiresYear: S.year + 2,
        graceMonthsLeft: 0,
        force: true
      });
      S.legal.blockedAccount = null;
    }
  }

  /* GAME DESIGN (mine, unsourced) v2.32: an existing German work-visa holder
     whose new qualifying hire clears the Blue Card salary bar upgrades to the
     Blue Card — the bar is salary-based, not first-visa-based. */
  if (S.country === 'deu' && S.legal.residency.kind === 'work_visa'
      && !S.legal.citizenships.includes('deu')
      && S.legal.residency.permitName !== 'German EU Blue Card') {
    const bar = eraSalary(['medicine', 'nursing', 'teaching', 'engineering', 'software', 'pharma'].includes(jobOffer.track) ? 41042 : 45300, 'deu', S.year);
    if ((gross * 12) >= bar) {
      transitionResidency(S, 'work_visa', {
        permitName: 'German EU Blue Card',
        sponsorName: jobOffer.employer,
        sponsorArchetype: 'fair',
        expiresYear: S.year + 2,
        graceMonthsLeft: 0,
        force: true
      });
    }
  }

  const { boss } = spawnWorkplaceCast(S, jobOffer.employer, jobOffer.track, gross);
  S.career.job.bossId = boss.id;
  /* v2.8 — the contract record (leave balance, performance parts) and the
     employer health flag are set at hire, from the one getJobContract /
     syncEmployerBenefits pair. */
  getJobContract(S);
  syncEmployerBenefits(S);

  if (gross > prevGross * 1.4) {
    emitFact(S, 'INCOME_SURGE', { employer: jobOffer.employer, monthlyGross: gross });
  }
  recordJournal(
    S,
    `Accepted an offer as ${S.career.job.title} at ${jobOffer.employer} (${formatMoney(gross, S.country)}/month gross), reporting to ${boss.fullName}.`,
    'career'
  );
  S.career.lastApplication = {
    employer: jobOffer.employer, title: jobOffer.title, hired: true,
    reason: `Offer accepted, ${S.career.job.title} at ${jobOffer.employer}, ${formatMoney(gross, S.country)}/mo gross${extra.score != null ? ` (interview ${extra.score}/100)` : ''}.`,
    year: S.year, month: S.month
  };
  return { ok: true, msg: `Hired at ${jobOffer.employer}!` };
}

export function applyForJob(S, jobOffer) {
  if (isInJail(S)) return { ok: false, msg: 'You are inside this month. No employer hires from a cell.' };
  const pre = checkJobApplication(S, jobOffer);
  if (!pre.ok) return { ok: false, msg: pre.msg };
  const scored = scoreJobInterview(S, jobOffer);
  if (!scored.hired) {
    recordJournal(S, `Interviewed at ${jobOffer.employer} for ${jobOffer.title}, but another candidate edged you out.`, 'career');
    S.career.lastApplication = {
      employer: jobOffer.employer, title: jobOffer.title, hired: false,
      reason: scored.reason, year: S.year, month: S.month
    };
    return { ok: false, msg: scored.reason };
  }
  return hireIntoJob(S, jobOffer, pre.workAuth);
}

/* Resolve an interview scene: the player's approach adds a small modifier
   (at most +8 / at least −6) on top of the one interview score — the base
   score still decides. Records the outcome on S.career.lastApplication so
   the Career tab shows what happened. */
export function resolveJobInterview(S, jobOffer, approach = 'preparation') {
  const pre = checkJobApplication(S, jobOffer);
  if (!pre.ok) {
    S.career.lastApplication = {
      employer: jobOffer.employer, title: jobOffer.title, hired: false,
      reason: pre.msg, year: S.year, month: S.month
    };
    recordJournal(S, `Your application for ${jobOffer.title} at ${jobOffer.employer} could not go ahead: ${pre.msg}`, 'career');
    return { ok: false, hired: false, msg: pre.msg };
  }
  const base = scoreJobInterview(S, jobOffer);
  let mod = 0;
  if (approach === 'experience') mod = Math.max(-6, Math.min(8, (S.career.yearsExperience || 0) * 2));
  else if (approach === 'preparation') mod = Math.max(-6, Math.min(8, Math.round(((S.player.vitals.smarts || 50) - 50) / 5)));
  else if (approach === 'charm') mod = Math.max(-6, Math.min(8, Math.round(((S.skills?.charisma || 45) - 45) / 5)));
  const score = base.score + mod;
  if (score < 46) {
    /* v319: same age-cost line as the one interview rule — the scene
       path must never tell a different story than applyForJob. */
    const ageLine = (base.agePenalty > 0 && (score + base.agePenalty) >= 46)
      ? ` The panel also quietly weighed your age (${Math.round(S.player?.age ?? 0)}) against you, without that, the offer was yours.` : '';
    const recordLine = (base.recordPenalty > 0 && (score + base.recordPenalty) >= 46)
      ? ' Your unspent criminal record weighed against you at the panel; without it, the offer was yours. The weight eases as the conviction ages and ends when the record is spent (modelled).' : '';
    const reason = `Interview score ${Math.round(score)}/100 (needed 46). Your weakest area was ${base.weakest}, and ${jobOffer.employer} hired another candidate who was stronger there. Build ${base.weakest === 'knowledge' ? 'Smarts' : base.weakest === 'experience' ? 'years of experience' : 'Charisma'} and try again.${ageLine}${recordLine}`;
    recordJournal(S, `Interviewed at ${jobOffer.employer} for ${jobOffer.title}, but another candidate edged you out.`, 'career');
    S.career.lastApplication = {
      employer: jobOffer.employer, title: jobOffer.title, hired: false,
      reason, year: S.year, month: S.month
    };
    return { ok: false, hired: false, msg: reason };
  }
  return hireIntoJob(S, jobOffer, pre.workAuth, { approach, score: Math.round(score) });
}

/* The interview as a scene (same mechanism as every other life scene):
   apply → this scene on the Timeline tab → answer → offer or rejection with
   a reason. The title carries the year so the same employer applied to in
   different years never counts as a repeated card. */
export function buildJobInterviewScene(S, jobOffer) {
  const detail = describeJobOffer(S, jobOffer);
  return {
    key: `job_interview_${S.country}_${jobOffer.track}_${S.year}_${S.month}_${S.turn}`,
    baseId: 'job_interview',
    maxPerLife: 99,
    category: 'career',
    title: `Job Interview, ${jobOffer.title}, ${jobOffer.employer} (${S.year})`,
    text: `The hiring manager at ${jobOffer.employer} in your city interviews you for ${jobOffer.title}. ${detail.involves ? `${detail.involves} ` : ''}They ask about your experience, and why they should pick you over every other candidate. How do you answer?`,
    choices: [
      {
        label: (S.career.yearsExperience || 0) > 0 ? 'Lead with your experience, walk them through what you have actually done' : 'Lead with what you have done so far. School, projects, anything you have built',
        effect: (st) => { resolveJobInterview(st, jobOffer, 'experience'); }
      },
      {
        label: 'Lead with preparation, show you researched the company and the role',
        effect: (st) => { resolveJobInterview(st, jobOffer, 'preparation'); }
      },
      {
        label: 'Lean on charm and connections, win the room, name people you know',
        effect: (st) => { resolveJobInterview(st, jobOffer, 'charm'); }
      }
    ]
  };
}

/* Every requirement on a listing, with met / not-met and the reason in plain
   words. The listing, the "Qualified Only" filter and the Apply button all
   read this — one eligibility rule, not three. */
const SKILL_GATED_TRACKS = {
  web_development: { label: 'Can write code', need: 'markup and scripting', degrees: ['cs', 'engineering'], viaTracks: ['software', 'tech', 'qa_engineering', 'legacy_pc_support', 'legacy_mainframe', 'analytics'] },
  /* Phase B pay inversion: senior-priced tech posts (AI automation, mobile,
     cloud, security, data) were open-entry, so a no-degree applicant
     outpaid degree entry several times over. They now need the degree or
     time on a track that writes code — earned, never closed for good. */
  ai_automation: { label: 'Can build software', need: 'programming and data work', degrees: ['cs', 'engineering'], viaTracks: ['software', 'tech', 'data_science', 'ai_ml', 'analytics', 'data_analyst'] },
  mobile_app_development: { label: 'Can write code', need: 'programming', degrees: ['cs', 'engineering'], viaTracks: ['software', 'tech', 'web_development', 'qa_engineering'] },
  cloud_devops_engineer: { label: 'Can run systems', need: 'systems and scripting', degrees: ['cs', 'engineering'], viaTracks: ['software', 'tech', 'legacy_pc_support', 'cybersecurity'] },
  cybersecurity_analyst: { label: 'Can secure systems', need: 'networks and security', degrees: ['cs', 'engineering'], viaTracks: ['software', 'tech', 'cybersecurity', 'legacy_pc_support'] },
  data_analyst: { label: 'Can work with data', need: 'statistics and spreadsheets/SQL', degrees: ['cs', 'engineering', 'business'], viaTracks: ['analytics', 'data_science', 'accounting', 'finance'] }
};
export function describeJobRequirements(S, job) {
  const rows = [];
  const degrees = S.education.degrees || [];
  if (job.reqDegrees && job.reqDegrees.length) {
    const held = job.reqDegrees.find(d => degrees.includes(d));
    const studying = held ? null : currentStudyIn(S, job.reqDegrees);
    rows.push({
      label: `Degree in ${degreeList(job.reqDegrees)}`,
      met: !!held,
      reason: held
        ? `Your ${degreeLabel(held)} degree covers this`
        : studying
          ? `You are ${studying.words}. The degree is yours when you finish, and this post opens then.`
          : `Needs ${degreeList(job.reqDegrees)}, you hold ${degrees.length ? degreeList(degrees, ', ') : 'no degree yet'}`
    });
    /* A board is only meaningful once the degree is held (same rule the
       listing used before: missingBoard is only computed when qualified). */
    if (held) {
      const missingBoard = getRequiredForeignBoardForJob(S, job.track, job.reqDegrees || []);
      rows.push({
        label: 'Licence / board',
        met: !missingBoard,
        reason: missingBoard ? `Needs ${missingBoard.label}${missingBoard.reason ? '. ' + missingBoard.reason : ''}` : 'Licence held (or none needed here)'
      });
    }
  } else {
    rows.push({ label: 'Degree', met: true, reason: 'No degree needed for this job' });
    const missingBoard = getRequiredForeignBoardForJob(S, job.track, job.reqDegrees || []);
    if (missingBoard) rows.push({ label: 'Licence / board', met: false,
      reason: `Needs ${missingBoard.label}${missingBoard.reason ? '. ' + missingBoard.reason : ''}` });
  }
  /* era-c1: a job that needs a skill asks for it. Webmaster at a web design studio was open to a business graduate who had never
     written a line of markup. The skill is shown as a row like the degree: met by a computing degree, or by time on a track that
     writes code, so it is earned, never closed for good. GAME DESIGN (not a statistic): which tracks teach it. */
  const gate = SKILL_GATED_TRACKS[job.track];
  if (gate) {
    const viaDegree = gate.degrees.find(d => degrees.includes(d));
    const viaTrack = gate.viaTracks.find(t => (S.career.trackExperience?.[t] || 0) > 0);
    const viaStudy = viaDegree || viaTrack ? null : currentStudyIn(S, gate.degrees);
    rows.push({
      label: gate.label,
      met: !!(viaDegree || viaTrack || viaStudy),
      reason: viaDegree ? `Your ${degreeLabel(viaDegree)} degree covers it`
        : viaTrack ? 'You have worked on a track that writes code'
        : viaStudy ? `Your current study covers it: you are ${viaStudy.words}.`
        : `Needs ${gate.need}. Study ${degreeList(gate.degrees)} or work a post that writes code first`
    });
  }
  const tradeBlock = tradeQualificationBlock(S, job);
  if (tradeBlock || (job.track === 'trades' && (Number(job.level) || 0) >= 2)
      || (['renewable_energy', 'ev_technician'].includes(job.track) && (Number(job.level) || 0) >= 1)) {
    rows.push({ label: 'Trade qualification', met: !tradeBlock,
      reason: tradeBlock || 'Your trade certificate or track experience covers this post' });
  }
  if (basicSkillsGateApplies(job)) {
    const basicBlock = basicSkillsBlock(S, job);
    rows.push({ label: 'Basic skills', met: !basicBlock,
      reason: basicBlock || 'Your schooling or adult basic-skills certificates cover this post (modelled)' });
  }
  const trackExp = S.career.trackExperience[job.track] || 0;
  rows.push({
    label: 'Experience on this track',
    met: trackExp >= (job.minExp || 0),
    reason: (job.minExp || 0) === 0 ? 'No time on this track needed' : `Needs ${job.minExp} year${job.minExp === 1 ? '' : 's'} on this track. You have ${trackExp}`
  });
  rows.push({
    label: 'Age 18+',
    met: S.player.age >= 18,
    reason: S.player.age >= 18 ? `You are ${S.player.age}` : `You are ${S.player.age}, full-time work opens at 18`
  });
  { const r = jobReach(S, job); rows.push({ label: 'Getting there', met: r.met, reason: r.reason }); }
  const workAuth = canLegallyWorkInCurrentCountry(S);
  rows.push({
    label: 'Right to work here',
    met: !!workAuth.allowed,
    reason: !workAuth.allowed
      ? workAuth.reason
      : workAuth.sponsorSearch
        ? 'Grace period: you may take a sponsor job, and taking it restores your work status'
        : workAuth.partTimeOnly
          ? 'Student visa, part-time only, at 45% of the listed pay'
          : 'You may work here'
  });
  if (S.education.university && job.reqDegrees && job.reqDegrees.length > 0 && !currentStudyIn(S, job.reqDegrees)) {
    rows.push({ label: 'Finished university', met: false, reason: 'Finish university before taking a degree-track post' });
  }
  if (S.legal.military.status === 'active_duty') {
    rows.push({ label: 'Military service', met: false, reason: 'Finish active military service first' });
  }
  /* Weak18-B: the card says what the hire gate will do — a dismissed
     jump and a physical-health block are rows, not surprises. */
  const jump = dismissedJumpBlock(S, job);
  if (jump) rows.push({ label: 'Reference', met: false, reason: jump });
  const healthBlock = physicalHealthBlock(S, job);
  if (healthBlock) rows.push({ label: 'Fitness for physical work', met: false, reason: healthBlock });
  return rows;
}

export function jobEligibility(S, job) {
  const rows = describeJobRequirements(S, job);
  /* The age gate is part of eligibility, so the card, the reason line and the Apply
     button all follow one answer instead of three. (Deploy 17.) */
  const gate = job.ageMax ? { ageMax: job.ageMax, why: job.ageReason } : ageGateFor(job.track, job.level, job.title);
  const age = Number(S.player.age) || 0;
  /* v721 THE BOARD STOPS AT RETIREMENT. A flat ceiling of 70 offered a 70-year-old nine full-time
     posts. New full-time posts now end at the country's own retirement age for the life's year, and
     a man already retired is offered none: taking a post ends the retirement and the pension stops while he works (hireIntoJob).
     (Egypt: Law 148/2019 art 1(10) and art 41; Labour Law 14/2025 arts 171-172). */
  const retireAge = statutoryRetirementAge(S.country, S.player.gender, S.year);
  const pastRetirement = age > Math.min(gate.ageMax, retireAge);
  const alreadyRetired = !!S.career?.retired;
  const ageMet = !pastRetirement && !alreadyRetired;
  const ageWhy = alreadyRetired
    ? 'You are retired. This board takes nobody back full-time. If you take a post, your pension stops while you work.'
    : (age > retireAge ? `This board stops taking new full-time applications at ${retireAge}, the retirement age in ${countryNameInSentence(S.country)}.` : gate.why);
  const ageRow = { label: 'Age', met: ageMet, reason: ageMet ? `You are ${age}.` : ageWhy };
  /* When age is what closes the card it leads the list: a degree can be earned
     later, a birth year cannot, so the card's one "Not yet" line says age first. */
  if (ageMet) rows.push(ageRow); else rows.unshift(ageRow);
  const blocked = rows.filter(r => !r.met);
  return { eligible: blocked.length === 0, rows, blockedBy: blocked.map(r => r.reason) };
}

/* Plain-words duty lines for tracks whose rung carries no description of its
   own (the core 10 tracks and the modern tracks have titles but no desc;
   the V1 tracks keep their own rung desc). Generic by industry, never a
   made-up company or job title. */
const INDUSTRY_DUTY_LINES = {
  medicine: 'Treating patients, keeping records, and covering on-call shifts.',
  nursing: 'Patient care on the ward, medication rounds, and handover notes.',
  healthcare: 'Patient care, clinical records, and shift handovers.',
  aviation: 'Flying rostered sectors, pre-flight checks, and crew briefings.',
  banking: 'Client accounts, lending files, and end-of-day book check.',
  finance: 'Accounts, reports, and month-end close.',
  tech: 'Building, testing, and shipping software with the team.',
  software: 'Building, testing, and shipping software with the team.',
  education: 'Lessons, marking, and parents’ meetings.',
  teaching: 'Lessons, marking, and parents’ meetings.',
  engineering: 'Drawings, site visits, and calculations that have to be right.',
  law: 'Files, hearings, and client advice.',
  consulting: 'Client work, decks, and deadlines.',
  retail: 'Serving customers, stocking shelves, and the till.',
  hospitality: 'Guests, service, and long shifts on your feet.',
  security: 'Patrols, gate checks, and incident reports.',
  media: 'Stories, deadlines, and edits.',
  business: 'Reports, meetings, and hitting the month’s numbers.'
};

/* v396 SHIFT WORDING BY TRACK. DESIGN CALL (mine): the contract said "Office hours" for pilots and the listing used the loose industry bucket.
   One function, keyed by the real track id first (through the sector map the icons use), then the industry bucket. The wording is
   descriptive of how that kind of job is rostered, not a statistic. */
export function shiftFor(trackId, industry, weeklyHours) {
  const sector = sectorOf(trackId);
  if (sector === 'aviation') return 'Rostered flying duties: variable days, nights, early starts and layovers';
  if (['dentistry', 'psychology', 'veterinary', 'physiotherapy'].includes(trackId)) return 'Clinic hours, appointments through the day';
  if (sector === 'hospital') return 'Rotating shifts: days, nights and on-call weekends';
  if (sector === 'pharmacy') return 'Counter and dispensary hours, some evenings and weekends';
  if (sector === 'teaching') return trackId === 'academia' ? 'Teaching and research hours, mostly weekdays' : 'School day, term-time; holidays follow the school calendar';
  if (sector === 'retail' || sector === 'hospitality' || trackId === 'last_mile_delivery_ops') return 'Shift work, evenings and weekends included';
  if (sector === 'transport') return 'Rostered shifts, including early starts and weekends';
  if (sector === 'trades') return 'Workshop or site hours, weekdays';
  if (weeklyHours) return `Office hours, ${weeklyHours} hours a week`;
  return jobShiftLabel(industry);
}
/* v625 ROLE HOURS (design calls, mine, disclosed). Every listing printed the country's statutory week (Egypt 48) on every
   row, so a resident doctor and a brand manager read the same 48 hours. The country's statutory week stays the baseline
   (economy.js LABOUR_LAW, sourced); these tracks are the ones whose real week is not the office week, as a change on top of
   that baseline so the figure still moves with each country's law:
   - hospital residents: +16 (a full day list plus the on-call nights Egyptian residency runs on), specialist rotas +8, +4
   - clinics (dentistry, physiotherapy, psychology): a booked appointment week, about 0.9 or 0.85 of the office week
   - aviation: a rostered flight-duty week of 40, which is the same shape in every country
   - teaching: a school timetable plus preparation, 32; curriculum work 34
   - customer service: 0.9 of the office week, because the desks run shifts */
const TRACK_WEEKLY_HOURS = {
  medicine: s => s + 16, surgery: s => s + 16, pediatrics: s => s + 16, cardiology: s => s + 16,
  cardiology_surg: s => s + 8, radiology_imaging: s => s + 8, sports_medicine: s => s + 4,
  dentistry: s => Math.round(s * 0.9), physiotherapy: s => Math.round(s * 0.9),
  psychology: s => Math.round(s * 0.85), clinical_psych: s => Math.round(s * 0.85),
  aviation: () => 40, aviation_pilot: () => 40,
  teaching: () => 32, edtech_curriculum: () => 34,
  bpo: s => Math.round(s * 0.9),
  /* era-c1 ROLE HOURS BY SECTOR (design estimates, mine, not statistics): 29 of 31 rows on the 1997 Egyptian board printed the 48-hour
     statutory week, so a bank clerk and a site engineer read the same. Desk and office roles (banking and finance, analysis, HR,
     marketing, software, design, diplomacy) now print the 40-hour office week, capped at the country's own statutory week so a country
     with a shorter law keeps its figure (Australia 38). A university post reads 34 on the same cap. Roles that work the full statutory
     week (retail, hotels, law, accounting, consulting, engineering sites, media) and every rule above are unchanged. No source gives
     these per-sector figures, so they are estimates and are labelled as such here. */
  ...Object.fromEntries(['finance', 'business', 'investment', 'islamic_finance', 'sovereign_pe', 'quant_risk', 'analytics', 'hr', 'marketing', 'product', 'diplomacy_policy', 'software', 'tech', 'qa_engineering', 'web_development', 'product_design', 'legacy_mainframe'].map(id => [id, s => Math.min(s, 40)])),
  academia: s => Math.min(s, 34)
};
/* The week a listing shows. Everything not named above keeps the country's own statutory week.
   era-c1 0045: the week is no longer defaulted to 40 here. 40 is the office cap, so a missing statutory week used to look
   right on every desk row and wrong on every other one, silently; a missing week is a loud failure now. */
export function weeklyHoursForTrack(trackId, statutoryWeek) {
  const base = Number(statutoryWeek);
  if (!Number.isFinite(base) || base <= 0) throw new Error('weeklyHoursForTrack: no set by law week for track ' + trackId + ' (got ' + statutoryWeek + ')');
  const rule = TRACK_WEEKLY_HOURS[trackId];
  return rule ? rule(base) : base;
}
function jobShiftLabel(industry) {
  const ind = String(industry || '');
  if (/medic|nurs|health/.test(ind)) return 'Shift work, including nights and weekends';
  if (/aviation|pilot|airline/.test(ind)) return 'Rostered shifts, including nights and early starts';
  if (/security|hospitality|retail|food/.test(ind)) return 'Shift work, including weekends';
  return 'Weekdays, daytime hours';
}

/* Everything a listing shows beyond title and pay — computed from the real
   systems, never invented: the rung's own description (or the industry line;
   when neither exists the listing says nothing rather than boilerplate),
   the ladder with the next rung and its pay, the contract (with the real
   probation months), the real weekly hours for the country, the shift, the
   location, the pension (its amounts vary per job, so it stays per
   listing), and the gross → net breakdown through W1's computePayslip —
   the same function the job card reads, so the market and the card can
   never disagree. What is the same for every job in the country — medical
   cover, sick leave, the standard annual-leave days — is NOT repeated on
   every listing; it is printed once above the market (see the market
   header in views.js). Only annual leave above the country's standard
   (earned by years on the track) prints per listing, as leaveAboveStandard.
   One remaining gap, stated not hidden: no per-offer contract-type data
   exists, so every offer is the standard permanent full-time offer; only
   the probation months vary by country. */
export function describeJobOffer(S, job) {
  const tracks = getMergedCareerTracks(S.year);
  const track = tracks[job.track] || {};
  const rungs = track.rungs || [];
  const rung = rungs.find(r => r.level === job.level) || rungs[0] || {};
  const trackExp = S.career.trackExperience[job.track] || 0;
  const nextRung = rungs.find(r => r.minExp > trackExp) || null;
  const cObj = getCountry(S.country);
  const baseAnnual = eraSalary(cObj.annualSalaryTiers2026.entry, S.country, S.year);
  const licBoost = matchingLicensePayBoost(S,track.reqDegrees||[]);
  const pgList = S.postgrad?.completed || [];
  const pgBoost = pgList.some(p => p.tier === 'fellowship_phd') ? 1.42 : pgList.length > 0 ? 1.26 : 1.0;
  const nextGross = nextRung ? Math.round((baseAnnual / 12) * payShape(S.country, job.track, track.payMult || 1, nextRung.mult, track.industry) * licBoost * pgBoost) : null;
  const isCit = S.legal.citizenships.includes(S.country) || S.legal.residency.kind === 'permanent_resident';
  /* W1's payslip (landed after this round started): the market reads the
     same function as the job card — one source of truth, not two. */
  const slip = computePayslip(job.monthlyGross, S.country, S.year, isCit, 'normal', { household: egyptHouseholdFor(S) });
  const pay = { gross: slip.gross, incomeTax: slip.incomeTax, socialSecurity: slip.socialSecurity, net: slip.net, year: S.year };
  const contract = contractRuleFor(S.country);
  const vacDays = vacationEntitlementDays(S.country, trackExp);
  const baseDays = vacationEntitlementDays(S.country, 0);
  return {
    involves: rung.desc || INDUSTRY_DUTY_LINES[track.industry] || '',
    rung,
    nextRung,
    nextGross,
    trackExp,
    contract: `Permanent, full-time, ${contract.probationMonths} months' trial period at work`,
    hoursPerWeek: weeklyHoursForTrack(job.track, contract.weeklyHours),
    shift: shiftFor(job.track, track.industry),
    location: cObj.name,
    /* v2.18 purge — only the pension stays per listing (its amounts
       vary with the salary). Medical cover, sick leave and the
       standard annual-leave days are the same for every job in the
       country and print once above the market. */
    benefits: [
      S.country==='usa'?'401(k) optional · Social Security separate':`Pension contribution: ${formatMoney(slip.pensionContribution,S.country)}/mo${slip.employerPension>0?` · Employer ${formatMoney(slip.employerPension,S.country)}/mo`:''}`
    ],
    /* Only when this track's experience earns more leave than the
       country's standard — the standard itself is in the market
       header, so a listing that matches it says nothing. */
    /* v395 BENEFIT CHIPS for the job card. Every value is read from the game's own records (the country's leave rule and sick days,
       the payslip's pension lines, the staff loan terms); a perk shows only where the game really wires one, and no bonus is shown
       because the game keeps no bonus figure per listing. */
    benefitChips: (() => {
      const chips = [
        { kind: 'leave', label: 'Annual leave', value: `${vacDays} days` },
        { kind: 'sick', label: 'Sick leave', value: `${contract.sickDaysPaid} paid days` },
        { kind: 'pension', label: 'Pension', value: S.country === 'usa' ? '401(k) optional' : `${formatMoney(slip.pensionContribution, S.country)} a month${slip.employerPension > 0 ? `, employer adds ${formatMoney(slip.employerPension, S.country)}` : ''}` },
        /* Weak29-C: death in service, priced off this listing's own
           salary by its owner, so the chip and the death settlement
           can never disagree. */
        ...(() => { const dq = deathInServiceQuote(S, job);
          return dq ? [{ kind: 'death', label: 'Death in service', value: `${dq.multiple} time${dq.multiple === 1 ? '' : 's'} annual salary, ${formatMoney(dq.amount, S.country)} to your family (modelled)` }] : []; })(),
      ];
      const ind = track.industry || '';
      if (ind === 'aviation' || hasStaffTravel(job)) chips.push({ kind: 'perk', label: 'Perk', value: 'Staff flights at 10% of the fare' });
      else if (job.track === 'teaching') chips.push({ kind: 'perk', label: 'Perk', value: 'Leave follows the school calendar' });
      else if (ind === 'finance' || ind === 'banking' || job.track === 'finance') { const t = staffLoanTerms(S); chips.push({ kind: 'perk', label: 'Perk', value: `Staff loan rate ${(t.staffRate * 100).toFixed(1)}%, usual ${(t.standardRate * 100).toFixed(1)}%` }); }
      else if (ind === 'medicine' || ind === 'nursing' || job.track === 'medicine' || job.track === 'nursing') chips.push({ kind: 'perk', label: 'Perk', value: 'Staff rate on private treatment at your hospital' });
      return chips;
    })(),
    healthNote: contract.note || '',
    leaveAboveStandard: vacDays > baseDays
      ? `Paid annual leave: ${vacDays} days a year, above the ${baseDays}-day standard here, because you have ${trackExp} yrs on this track.`
      : null,
    pay
  };
}


/* 1 when the job needs a degree the player holds, else 0. */
function recruitFit(S, job) {
  const req = job.reqDegrees || [];
  const held = S.education?.degrees || [];
  if (!req.length || !req.some(d => held.includes(d))) return 0;
  /* The post that names one field, which the player holds, outranks a post that
     accepts several: a medical graduate leads with the house officer post, not with
     a pharmacist vacancy that happens to list medicine as one accepted degree.
     Fit decides this, not pay, so no pay change can flip it. */
  return req.length === 1 ? 2 : 1;
}

export function presentGraduateOrJobSearchOffers(S, customTitle = null, snapshot=null, opts={}) {
  /* Weak18-D: job leads do not chase a retired life. A pensioner is
     not sent headhunter cards about distant openings; the board
     already refuses a retired full-time application, so the card
     could only ever be noise. */
  if (S.career?.retired || S.player.age > statutoryRetirementAge(S.country, S.player.gender, S.year)) return snapshot ? null : undefined;
  const studentPartTime = !!(opts.studentPartTime || snapshot?.studentPartTime);
  const eligible = snapshot?.offers || listAvailableJobs(S)
    .filter(j => j.qualifiedByDegree && !j.missingBoard && checkJobApplication(S,j).ok)
    /* GAME DESIGN: a pilot cadetship is only recruited to graduates whose own degree opens the pilot track (engineering, cs), not offered to every graduate by pay. */
    .filter(j => !/^aviation/.test(j.track || '') || (S.education?.degrees || []).some(d => ['engineering', 'cs', 'computer_science'].includes(d)))
    /* A recruiter leads with the roles your own degree opens, then the open-entry roles, each by pay. Pay alone put a pilot cadetship above a medical or law graduate's own field. */
    .sort((a, b) => (recruitFit(S, b) - recruitFit(S, a)) || (b.monthlyGross - a.monthlyGross));
  /* A wealthy family's graduate is not offered the bottom of the market: roles that pay under 60% of the best offer, and no 'also-ran' third pick, are dropped. Only the offer list is shaped here; an existing job is never touched. */
  const richTier = !snapshot && (S.familyTier === 'wealthy' || S.familyTier === 'very_wealthy');
  if (richTier && eligible.length > 1) {
    const best = eligible[0].monthlyGross;
    for (let i = eligible.length - 1; i > 0; i--) if (eligible[i].monthlyGross < best * 0.6 && recruitFit(S, eligible[i]) === 0) eligible.splice(i, 1);
  }
  if (!eligible.length) return;

  const topOffer = eligible[0];
  const altOffer = snapshot ? eligible[1] : (richTier ? eligible.slice(1).sort((x, y) => y.monthlyGross - x.monthlyGross)[0] || eligible[0] : eligible[Math.min(2, eligible.length - 1)]);
  /* Weak18-D: a student is offered part-time hours at part-time pay,
     quoted and hired at the same figure, through the same
     employmentFraction the student-visa rule already writes. */
  const quotedOffer = (st, offer, auth) => ({
    gross: (auth.partTimeOnly || studentPartTime) ? Math.round(offer.monthlyGross * 0.45) : offer.monthlyGross,
    title: (auth.partTimeOnly || studentPartTime) ? `Part-Time ${offer.title}` : offer.title
  });
  const makeChoice = (offer, steady = false) => {
    const quote = quotedOffer(S, offer, checkJobApplication(S, offer).workAuth);
    return {
      label: `${steady ? 'Take steady role:' : 'Accept'} ${quote.title} at ${offer.employer} (${formatMoney(quote.gross, S.country)}/mo gross${steady ? ', lower pressure' : ''})`,
      effect: (st) => {
        const gate = checkJobApplication(st, offer);
        if (!gate.ok) {
          recordJournal(st, `Job offer no longer available: ${gate.msg}`, 'career');
          return;
        }
        const currentQuote = quotedOffer(st, offer, gate.workAuth);
        hireIntoJob(st, offer, studentPartTime ? { ...gate.workAuth, partTimeOnly: true } : gate.workAuth, { exactGross: currentQuote.gross });
        st.career.job.performance = steady ? 74 : 72;
        st.career.job.workMode = steady ? 'coast' : 'normal';
      }
    };
  };
  const choices = [makeChoice(topOffer)];
  if (altOffer && altOffer.id !== topOffer.id) choices.push(makeChoice(altOffer, true));

  choices.push({
    label: 'Say no and look for work yourself',
    effect: (st) => {
      recordJournalCapped(st, 'turned_down_recruiters', [`Turned down the first job offers and kept looking on your own.`, `You said no to the first recruiters and kept your own plan.`, `Recruiters called and you turned them away to move on your own terms.`], 'career', 3);
    }
  });

  /* v2.18 MERGE DEFECT 1 — the job-offers scene fired twice in one
     calendar year: a player made redundant, hired, and made redundant
     again within months hits the 8-unemployed-months trigger twice in
     the same year (life 22, Egypt 2023: Feb and Nov), and the coherence
     suite counts the repeated title as a defect. A recruiter does not
     come back with the same "new openings" list twice in one year.
     The default-title call (job-search, not graduation) fires at most
     once per calendar year; the next trigger waits for the new year. */
  if (!customTitle&&!snapshot) {
    if ((Number(S.career._lastJobOffersYear) || 0) === S.year) return;
    S.career._lastJobOffersYear = S.year;
  }

  /* Weak18-B: the card states the visa truth of taking an offer.
     A graduate-route holder was shown generic recruiter words with
     no expiry and no word that a sponsor job is what converts the
     route; a grace-period holder was not told the clock at all. */
  const res = S.legal?.residency || {};
  const expiryWords = res.expiresYear
    ? ` It runs to ${['January','February','March','April','May','June','July','August','September','October','November','December'][(Number(res.expiresMonth) || 1) - 1]} ${res.expiresYear}.`
    : '';
  const visaLine = res.kind === 'post_study_work'
    ? ` You are on ${res.permitName || 'a post-study work route'}.${expiryWords} Taking a skilled sponsor job is what moves you onto a work visa before it ends; a job below the sponsor salary bar leaves you on this route until it expires.`
    : res.kind === 'grace_period'
      ? ` You are in a grace window${res.graceMonthsLeft != null ? ` with about ${res.graceMonthsLeft} month${res.graceMonthsLeft === 1 ? '' : 's'} left` : ''}: taking one of these sponsor jobs restores your work status, and waiting it out does not.`
      : res.kind === 'work_visa' || res.kind === 'gulf_iqama'
        ? ` Your permit${res.sponsorName ? ` names ${res.sponsorName}` : ''}.${expiryWords} Taking a job with a different employer moves the sponsor on your permit to that employer.`
        : res.kind === 'student_visa'
          ? ' On a student visa these posts are part-time only, at 45% of the listed pay, until you graduate.'
          : '';
  const offerScene={
    jobOfferSnapshot:snapshot||{offers:[topOffer,...(altOffer&&altOffer.id!==topOffer.id?[altOffer]:[])],country:S.country,year:S.year,studentPartTime},
    key: `job_offers_${S.year}_${S.month}`,
    baseId: `job_offers_${Math.floor(S.player.age / 4)}`,
    maxPerLife: 2,
    category: 'career',
    title: customTitle || (studentPartTime ? 'Part-time work while you study' : `Headhunter & Network Job Leads`),
    text: studentPartTime
      ? `Work that fits around your lectures has come looking for you: part-time hours at part-time pay, in your city, while the degree stays the main job.`
      : `Recruiters and industry contacts in your city come back with concrete openings matching your background.${visaLine}`,
    choices
  };
  if(snapshot)return offerScene;
  queueScene(S,offerScene);
}

export function restoreRecruitmentScene(S,saved){
 if(!String(saved?.key||'').startsWith('job_offers_')||!saved.jobOfferSnapshot||saved.jobOfferSnapshot.country!==S.country)return null;
 const current=presentGraduateOrJobSearchOffers(S,saved.title,saved.jobOfferSnapshot);return current?{...saved,choices:current.choices}:null;
}

/* What each performance part is pulled toward by the actual record:
   quality from practised work skill, attendance from health and stress,
   teamwork from colleagues' live ratings, manager view from the boss's
   respect. No record yet means the part stays where it is. */
export function performanceTargetsFor(S) {
  const job = S?.career?.job;
  const parts = job?.performanceParts || {};
  const skills = Object.values(S?.career?.workSkills || {}).map(r => Number(r?.level)).filter(Number.isFinite);
  const avgSkill = skills.length ? skills.reduce((a, b) => a + b, 0) / skills.length : null;
  const health = Number(S?.player?.vitals?.health ?? 70);
  const stress = Number(S?.player?.vitals?.stress ?? 30);
  const colleagues = (S?.relations?.colleagueIds || [])
    .map(id => S.people?.[id])
    .filter(p => p?.alive && p.role === 'colleague' && p.rel);
  const boss = job?.bossId && S?.people?.[job.bossId]?.alive ? S.people[job.bossId] : null;
  return {
    avgSkill: avgSkill == null ? null : Math.round(avgSkill),
    quality: avgSkill == null ? (parts.quality ?? 65) : clamp(45 + avgSkill * 0.45, 40, 95),
    attendance: clamp((health >= 70 ? 96 : health >= 50 ? 90 : health >= 30 ? 80 : 65) - (stress > 80 ? 6 : 0), 30, 100),
    teamwork: colleagues.length
      ? clamp(colleagues.reduce((a, p) => a + (p.rel.affection + p.rel.respect) / 2, 0) / colleagues.length, 0, 100)
      : (parts.teamwork ?? 60),
    managerView: boss?.rel ? clamp(boss.rel.respect, 0, 100) : (parts.managerView ?? 60)
  };
}

export function tickCareerMonthly(S) {
  if (S.player.age < 18) return;

  /* Slice C: retirement at pension age happens, it is not only a button
     nobody presses while working to 86. Same record and pension formula
     as manual retirement; the pot pays out in the market tick. A
     sponsored worker's status consequence is named, not hidden. */
  if (S.career.employed && S.career.job && !S.career.retired) {
    const retireAge = statutoryRetirementAge(S.country, S.player.gender, S.year);
    if (S.player.age >= retireAge) {
      const employer = S.career.job.employer;
      const sponsored = ['work_visa', 'gulf_iqama'].includes(S.legal.residency.kind);
      const res = retireFromCareer(S);
      if (res.ok) {
        recordJournal(S, `You reached pension age (${retireAge}) and retired from ${employer}. Your pension is ${formatMoney(S.career.monthlyPension, S.country)} a month${sponsored ? `. Your work status was tied to that job: check your Passport page for the grace window, a switch of route, or moving home` : ''}.`, 'milestone');
        return;
      }
    }
  }

  if (!S.career.employed || !S.career.job) {
    /* Weak18-D: the job search comes to the player. A student with no
       job is offered part-time work after a term, not left to find a
       tab; a player with no income at all is approached after three
       months, then yearly, not after eight months and then every
       three years. Retired and active-duty lives are left alone.
       Weak18-B visa urgency still comes first inside its window. */
    if (S.legal.military.status !== 'active_duty' && !S.career.business && !S.career.retired) {
      if (S.education.university) {
        S.career.studentJobSearchMonths = (Number(S.career.studentJobSearchMonths) || 0) + 1;
        if (S.career.studentJobSearchMonths % 6 === 0) {
          presentGraduateOrJobSearchOffers(S, null, null, { studentPartTime: true });
        }
      } else {
        S.career.unemployedMonths += 1;
        /* Weak18-B: a visa clock does not wait. A grace window is about
           two months and a graduate route ends on its expiry date, so
           sponsor-job offers come inside the window — once per window,
           named by its expiry — not after the status they were meant
           to save has lapsed. */
        const res = S.legal?.residency || {};
        const expiryAbs = res.expiresYear ? Number(res.expiresYear) * 12 + (Number(res.expiresMonth) || 1) : null;
        const nowAbs = S.year * 12 + S.month;
        const visaUrgent = res.kind === 'grace_period'
          || (res.kind === 'post_study_work' && expiryAbs != null && expiryAbs - nowAbs <= 6)
          || ((res.kind === 'work_visa' || res.kind === 'gulf_iqama') && !S.legal.citizenships.includes(S.country));
        const visaKey = visaUrgent ? `${res.kind}_${res.expiresYear || ''}_${res.expiresMonth || ''}_${res.sponsorName || ''}` : null;
        if (visaUrgent && S.career._visaJobSearchKey !== visaKey) {
          S.career._visaJobSearchKey = visaKey;
          presentGraduateOrJobSearchOffers(S, res.kind === 'post_study_work'
            ? 'Graduate Route Job Search'
            : res.kind === 'grace_period' ? 'Sponsor Job Search, Grace Window' : 'Work Visa Job Search');
        } else {
          const noIncome = !(Number(S.career.monthlyPension) > 0);
          const firstApproach = noIncome ? 3 : 8;
          if (S.career.unemployedMonths === firstApproach
              || (S.career.unemployedMonths > firstApproach && (S.career.unemployedMonths - firstApproach) % 12 === 0)) {
            presentGraduateOrJobSearchOffers(S);
          }
        }
      }
    }
    return;
  }
  S.career.studentJobSearchMonths = 0;

  const job = S.career.job;
  /* v460 TENURE SPLIT (design call, mine, disclosed): monthsInRole is the
     eligibility counter. It counts from hire on an automatic promotion and is
     reset to 0 by a promotion the player applies for, so it cannot be printed
     as "in the role": a player saw "8 years 10 months in the role" under a
     2027 promotion. monthsAtFirm is the firm tenure and never resets inside
     one job; a save that predates the field is backfilled from monthsInRole
     here, before the increment, so the number starts from the record it has. */
  if (job.monthsAtFirm == null) job.monthsAtFirm = Number(job.monthsInRole) || 0;
  job.monthsInRole += 1;
  job.monthsAtFirm += 1;

  /* v2.8 — the contract (leave balance, performance parts) is kept current
     every month from the one getJobContract record: it resets the leave year
     when the year turns and backfills old saves. */
  getJobContract(S);
  syncEmployerBenefits(S);

  /* v706 THE HOURS ON THE CARD ARE THE HOURS HE WORKS. The listing printed a weekly
     figure that nothing read: Egypt showed 48 on every row because 48 is the country's
     statutory week, and the month cost him nothing for it. The same function that
     prints the number (weeklyHoursForTrack) now prices it: each month the week costs
     stress against the country's own standard week, so a 64-hour hospital week costs
     more than a 40-hour office week and a 32-hour teaching week costs less. The
     numbers are mine, disclosed: +1 stress for every 8 hours over the standard week,
     capped at +4, and -1 for every 16 hours under it, capped at -2. */
  const stdWeek = statutoryWeekFor(S.country);
  /* The contract's own hours, written on the job when he was hired; the listing prints
     the same function's answer, so the board and the month cannot drift apart. */
  const weekHours = Number(job.weeklyHours) || weeklyHoursForTrack(job.track, stdWeek);
  const weekDelta = weekHours - stdWeek;
  if (weekDelta > 0) S.player.vitals.stress = clamp(S.player.vitals.stress + Math.min(4, weekDelta / 8));
  else if (weekDelta < 0) S.player.vitals.stress = clamp(S.player.vitals.stress - Math.min(2, -weekDelta / 16));
  job.weekHours = weekHours;
  job.standardWeek = stdWeek;

  /* Two-lives Slice C (2026-12-18): performance is derived from the work,
     not from a fixed 70 the old drift pulled everyone toward, which stalled
     a steady worker below the 72 promotion bar while the dashboard showed
     quality and attendance numbers nothing moved. Quality follows practised
     skill, attendance follows health and stress, teamwork follows how
     colleagues actually rate you, and the manager's view follows the boss's
     respect. Overall performance is the weighted parts, so the dashboard,
     the promotion bar and the interview score read the same record. */
  {
    const targets = performanceTargetsFor(S);
    const parts = job.performanceParts;
    const move = (key, target, rate = 0.18) => { parts[key] = clamp(parts[key] + (target - parts[key]) * rate, 0, 100); };
    move('quality', targets.quality);
    move('attendance', targets.attendance);
    move('teamwork', targets.teamwork);
    move('managerView', targets.managerView);
    if (job.workMode === 'overtime') {
      S.player.vitals.stress = clamp(S.player.vitals.stress + 3);
      parts.quality = clamp(parts.quality + 0.8, 0, 100);
      parts.managerView = clamp(parts.managerView + 0.5, 0, 100);
    } else if (job.workMode === 'coast') {
      S.player.vitals.stress = clamp(S.player.vitals.stress - 2);
      parts.quality = clamp(parts.quality - 1, 0, 100);
      parts.managerView = clamp(parts.managerView - 0.5, 0, 100);
    }
    const overallTarget = parts.quality * 0.45 + parts.attendance * 0.15 + parts.teamwork * 0.15 + parts.managerView * 0.25;
    const step = clamp((overallTarget - job.performance) * 0.14, -2.5, 2.5);
    job.performance = clamp(job.performance + step, 0, 97);
  }

  /* v3.1 (GAME DESIGN numbers, not medical findings): health feeds back
     into work. Work pace already moves health every month (the workMode
     block above); until this block nothing flowed back, so a player at
     15 health performed exactly like one at 95. Now poor health drags
     performance — the one number reviews, raises, the promotion bar and
     dismissal warnings all read — and each unmanaged serious condition
     adds a smaller drag. Managing a condition lifts its share; recovering
     health lifts the base drag. Sized so a fully healthy player feels
     nothing, and the worst realistic month (1 base + 0.75 conditions)
     still loses to an overtime push (+1.5). */
  const healthNow = S.player.vitals.health;
  const unmanagedSerious = (S.medical?.conditions || []).filter(c => isSeriousCondition(c.id) && !c.managed).length;
  const healthDrag = (healthNow < 30 ? 1 : healthNow < 50 ? 0.5 : 0) + Math.min(0.75, unmanagedSerious * 0.25);
  const prevDragTier = job.healthDragTier || 'none';
  job.healthPerfDrag = healthDrag;
  job.healthDragTier = healthDrag >= 1 ? 'heavy' : healthDrag > 0 ? 'light' : 'none';
  if (healthDrag > 0) {
    job.performance = clamp(job.performance - healthDrag, 0, 100);
    job.performanceParts.attendance = clamp(job.performanceParts.attendance - healthDrag, 0, 100);
    /* v385 REPEAT CAP (design call, mine): the tier-change line is written at most once every 3 years, since a long illness can flip the tier many times. */
    if (job.healthDragTier !== prevDragTier && (S.career.healthDragNoteTurn ?? -99) + 36 <= S.turn) {
      S.career.healthDragNoteTurn = S.turn;
      recordJournalCapped(S, 'health_drag_' + job.healthDragTier, job.healthDragTier === 'heavy'
        ? ['Your health is badly hurting your work. Attendance and reviews are suffering. Poor health drags performance each month until you recover.', 'Poor health is costing you at work: attendance and reviews are slipping until you recover.', 'Work is suffering because of your health. Performance drags each month until you are better.']
        : ['Your health is starting to tell at work. Performance takes a small monthly drag until you recover.', 'Tiredness and poor health are showing at work, with a small monthly drag on performance.', 'You are not at your best at work, and your health is part of it.'], 'career', 3);
    }
  } else if (prevDragTier !== 'none') {
    recordJournalCapped(S, 'health_drag_lifted', ['Back to full strength at work. The health drag on your performance has lifted.', 'You are back to your usual pace at work.', 'Your health stopped holding your work back.'], 'career', 3);
  }

  /* Annual experience & promotion review every 12 months in role */
  if (job.monthsInRole % 12 === 0) {
    S.career.yearsExperience = (S.career.yearsExperience || 0) + 1;
    S.career.trackExperience[job.track] = (S.career.trackExperience[job.track] || 0) + 1;

    const mergedTracks = getMergedCareerTracks(S.year);
    const track = mergedTracks[job.track] || CAREER_TRACKS[job.track];
    const nextRung = track?.rungs[job.level + 1];
    const trackExp = S.career.trackExperience[job.track];

    /* Automatic Promotion when performance & tenure meet bar.
       v2.15 W2 — a mentor's word counts at review time (+6 effective
       performance); a rival ahead of you takes the one seat instead.
       v2.18 W2 — a frozen job is not promoted this year either: pay
       is frozen, so the gross does not rise however well you do. The
       promotion is re-judged at the next yearly review, once the
       freeze lifts; the merit branch below journals the freeze. */
    const payFrozen = (Number(job.payFrozenUntilYear) || 0) >= S.year;
    /* Two-lives Slice C: the yearly review is not a bypass around the
       promotion bar. Raw performance must clear the same 72 the Apply
       button asks for (a mentor no longer lifts 66 over it), a mentor
       or rival counts only while alive and at this firm, and two
       warnings block the automatic step exactly as they block Apply. */
    const atFirm = (rec) => {
      const person = rec?.personId && S.people?.[rec.personId];
      if (!person?.alive) return false;
      if (person.career?.employer) return person.career.employer === job.employer;
      return (S.relations?.colleagueIds || []).includes(rec.personId);
    };
    const rivalRec = atFirm(S.career.market?.rival) ? S.career.market.rival : null;
    const rivalBlocks = !!rivalRec && (rivalRec.performance ?? 0) > job.performance;
    const onPlan = (job.actionState?.warnings || 0) >= 2;
    const check=job.actionState?.licence||{};
    const overdue=(check.medicalDueYear!=null&&check.medicalDueYear<S.year)||(check.simDueYear!=null&&check.simDueYear<S.year)||licencesForTrackHere(S,track?.reqDegrees||[]).some(l=>(S.credentials.licenses||[]).includes(l.id)&&licenceRenewalLapsed(S,l));
    const wouldPromote = nextRung && trackExp >= nextRung.minExp && Math.round(job.performance) >= 72 && !payFrozen && !overdue && !onPlan;
    if(overdue&&nextRung&&trackExp>=nextRung.minExp){const as=job.actionState||(job.actionState={});const fresh=as.promoPauseSeenYear==null||as.promoPauseSeenYear<S.year-1;as.promoPauseSeenYear=S.year;if(fresh)as.promoPauseSinceYear=S.year;/* v385 - REPEAT CAP (design call, mine): the hold is noted when it starts, then once every 5 years, not every year. */if((fresh||S.year-(as.promoPauseNotedYear??-1e9)>=5)&&(S.career.promoHoldNoteYear??-1e9)+5<=S.year&&(S.career.promoHoldNotes||0)<3/* max 3 lines per life; v385 REPEAT CAP (design call, mine): also across jobs */){S.career.promoHoldNoteYear=S.year;S.career.promoHoldNotes=(S.career.promoHoldNotes||0)+1;as.promoPauseNotedYear=S.year;const held=S.year-(as.promoPauseSinceYear??S.year);recordJournal(S,held>=1?`Promotion still on hold: your licence check has been overdue for ${held} year${held===1?'':'s'} and you have met the bar for the next rung. Nothing moves until you renew it under Train & Licences.`:'Promotion on hold: your licence check is overdue. Renew it under Train & Licences.','career');}}
    /* GAME DESIGN (not a real-world figure): the two senior rungs (level 3 and
       above) are not handed out by a tenure clock. Meeting the bar makes you
       eligible; the player applies under Career (the existing promotion
       interview: performance, boss respect, references, mentor, rival, and a
       chance the company has frozen that grade). Lower rungs stay automatic. */
    const needsApplication = !!nextRung && nextRung.level >= SENIOR_RUNG_LEVEL;
    if (wouldPromote && !rivalBlocks && needsApplication) {
      /* The prompt must match what the Apply button will accept, so it asks the
         one promotion eligibility rule (careerActions registers it; that module
         imports this one, so it cannot be imported here). When Apply would
         refuse, the reason is journalled instead of promising a promotion. */
      const elig = _promotionEligibility ? _promotionEligibility(S) : null;
      if (elig && !elig.eligible) {
        recordJournal(S, `You meet the experience and performance bar for ${nextRung.title} at ${job.employer}, but cannot apply yet: ${elig.missing.join('; ')}.`, 'career');
      } else if (elig) {
        if (job.barNotedLevel !== nextRung.level) { job.barNotedLevel = nextRung.level; recordJournal(S, `You now meet the bar for ${nextRung.title} at ${job.employer}. This rung is not automatic: apply for it under Career, or look for the title at another employer.`, 'career'); }
        /* Slice C: eligibility is re-offered at each yearly review while
           it stands, not once per rung per life. A rejected or ignored
           application last year does not strand a senior performer. */
        if (job.seniorPromptLevel !== nextRung.level || (job.seniorPromptYear || 0) < S.year) {
          job.seniorPromptLevel = nextRung.level;
          job.seniorPromptYear = S.year;
          const seniorScene = buildSeniorRungScene(S);
          if (seniorScene) queueScene(S, seniorScene, true);
        }
      }
    }
    if (wouldPromote && !rivalBlocks && !needsApplication) {
      /* The seat is yours, so a later rival run starts counting again. */
      S.career.rivalNoteRun = 0;
      const ratio = payRatio(S.country, job.track, track.payMult, track.rungs[job.level]?.mult || 1, nextRung.mult);
      const promotionFrom={title:job.title,monthlyGross:job.monthlyGross};
      job.level = nextRung.level;
      /* Months in the seat reset, as on the interview path; firm tenure
         stays on monthsAtFirm. */
      if (job.monthsAtFirm == null) job.monthsAtFirm = Number(job.monthsInRole) || 0;
      job.monthsInRole = 0;
      job.title = jobEmploymentFraction(job) < 1 ? `Part-Time ${nextRung.title}` : nextRung.title;
      /* v460: the title changed, so record when it did. The badge prints this
         as "as <title>", separately from the firm tenure above. */
      job.titleSince = S.year * 12 + S.month;
      job.titleSinceTitle = job.title;
      job.monthlyGross = Math.round(job.monthlyGross * ratio); job.payIndexYear=S.year;
      S.career.lastPromotion={at:S.year*12+S.month,year:S.year,month:S.month,employer:job.employer,track:job.track,level:job.level,title:job.title,previousTitle:promotionFrom.title,previousGross:promotionFrom.monthlyGross,monthlyGross:job.monthlyGross};
      recordPromotion(S, { employer: job.employer, title: job.title, previousTitle: promotionFrom.title, noticedBy: job.bossId && S.people?.[job.bossId]?.alive ? S.people[job.bossId].fullName : null });
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 8);
      emitFact(S, 'INCOME_SURGE', { employer: job.employer, monthlyGross: job.monthlyGross });
      recordJournal(
        S,
        `Promoted to ${job.title} at ${job.employer}! Monthly pay rose to ${formatMoney(job.monthlyGross, S.country)}.`,
        'milestone'
      );
    } else {
      /* Inflation / merit adjustment — v2.18 W2: a frozen job's gross
         does not rise that year. The freeze is set on the job record
         (payFrozenUntilYear) when a crisis year is warned about, and
         the player is told on the payslip; the rise is skipped here,
         once, with a journal line — not silently. */
      const payFrozen = (Number(job.payFrozenUntilYear) || 0) >= S.year;
      if (payFrozen) {
        if (job.payFreezeNotedYear !== S.year) {
          job.payFreezeNotedYear = S.year;
          recordJournalCapped(S, 'pay_freeze_note', [`No yearly rise this year at ${job.employer}. ${payFreezeSentence(job)} You stay on ${formatMoney(job.monthlyGross, S.country)} a month.`, `Another year without a rise at ${job.employer}. ${payFreezeSentence(job)} Your pay is still ${formatMoney(job.monthlyGross, S.country)} a month.`, `No rise again at ${job.employer}. ${payFreezeSentence(job)} You stay on ${formatMoney(job.monthlyGross, S.country)} a month.`], 'career', 3);
        }
      } else {
        const previousGross = job.monthlyGross;
        const listed=listAvailableJobs(S).find(j=>j.track===job.track);
        const rung=(track?.rungs||[]).find(r=>r.level===job.level);
        const baseRung=(track?.rungs||[]).find(r=>r.level===listed?.level);
        const market=listed&&rung?Math.round(listed.monthlyGross*payRatio(S.country,job.track,track.payMult,baseRung?.mult||1,rung.mult)*jobEmploymentFraction(job)):previousGross;
        const headroom=job.performance>=65?1.25:1.10;
        const requested=Math.round(previousGross*(job.performance>=65?1.055:1.02));
        // No retrospective pay cut, but no endless above-market compounding.
        /* Pay does not fall behind the market line: the raise is at least the country's own wage-index growth since the last review (a frozen year is caught up when it thaws). In a low-inflation country that is below the usual merit step, so nothing changes there; where wages move 15-25% a year it stops pay sinking to a third of the market reference. Still capped by the merit ceiling below. A save without the field starts from last year, so nothing is paid retroactively. */
        const idxFrom=Number.isFinite(job.payIndexYear)?job.payIndexYear:S.year-1;
        const wageGrowth=Math.max(1,wageFactor(S.country,S.year)/Math.max(1e-9,wageFactor(S.country,idxFrom)));
        const indexed=Math.round(previousGross*wageGrowth);
        job.payIndexYear=S.year;
        job.monthlyGross=Math.max(previousGross,Math.min(Math.max(requested,indexed),Math.round(market*headroom)));
        /* The market reference and ceiling are explained once per job, not on all of a career's reviews. */
        const explain=job.payReviewExplained?'':` Pay for this role tops out near ${formatMoney(Math.round(market*headroom),S.country)} a month until you move up.`;
        job.payReviewExplained=true;
        const rose=job.monthlyGross>previousGross;
        /* v385 - REPEAT CAP (design call, mine): a held-pay year is written when the hold starts, then every 3rd held year. Pay itself is unchanged. */
        job.heldPayYears=rose?0:(job.heldPayYears||0)+1;
        /* REPEAT CAP for the review line (mortality-keyed-draws landing, ruled
           by main): a routine review is noise, so the first review at a given
           employer is always written and after that only a rise worth reading
           - 10% or more - is. A change of employer is a first review again.
           Without this a single life logged the identical sentence 24 times
           (journal census shard 2). */
        const firstAtEmployer=job.payReviewLoggedEmployer!==job.employer;
        const loggedGross=firstAtEmployer?previousGross:(job.payReviewLoggedGross||previousGross);
        const cumPct=loggedGross>0?Math.round((job.monthlyGross/loggedGross-1)*100):0;
        const reviewIsNews=firstAtEmployer||cumPct>=10;
        if(rose&&reviewIsNews){job.payReviewLoggedEmployer=job.employer;job.payReviewLoggedGross=job.monthlyGross;}
        if(!rose&&job.heldPayYears>1&&job.heldPayYears%3!==1){/* quiet held year: no line */}
        else if(rose&&!reviewIsNews){/* routine rise: no line */}
        else
        /* The year is in the line so a career of reviews reads as a sequence. */
        recordJournal(S,rose?`Annual pay review at ${job.employer} for ${S.year}: ${formatMoney(previousGross,S.country)} to ${formatMoney(job.monthlyGross,S.country)} a month gross, up ${Math.max(1,Math.round((job.monthlyGross/previousGross-1)*100))}%.${explain}`:`Annual pay review at ${job.employer} for ${S.year}: no rise this year. At ${formatMoney(previousGross,S.country)} a month you already earn more than this role normally tops out at, so your pay is held, not cut.`,'career');
      }
      if (wouldPromote && rivalBlocks) {
        const rivalPerson = S.people[rivalRec.personId];
        /* v385 REPEAT CAP (design call, mine): the rival-promotion line is written at most once every 3 years. */
        if ((S.career.rivalNoteTurn ?? -99) + 36 <= S.turn) { S.career.rivalNoteTurn = S.turn;
        /* How many times this seat has gone to a rival, so the third and fourth
           time read as a run and not as the same sentence again. */
        S.career.rivalNoteRun = (Number(S.career.rivalNoteRun) || 0) + 1;
        /* The count sits in the first sentence, so a fourth blocked year is not
           read as the first one all over again. */
        const runBit = S.career.rivalNoteRun > 1 ? `, the ${S.career.rivalNoteRun}${S.career.rivalNoteRun === 2 ? 'nd' : S.career.rivalNoteRun === 3 ? 'rd' : 'th'} year running` : '';
        recordJournalCapped(S, 'rival_promotion', [
          `The ${nextRung.title} promotion went to ${rivalPerson ? rivalPerson.firstName : 'your rival'} this year${runBit}. Their performance is higher than yours. Outperform them and the next seat is yours.`,
          `${rivalPerson ? rivalPerson.firstName : 'Your rival'} got the ${nextRung.title} seat again${runBit}. Your rating has to beat theirs.`,
          `No ${nextRung.title} promotion this year${runBit}: ${rivalPerson ? rivalPerson.firstName : 'your rival'} rated higher.`
        ], 'career', 3); }
      }
    }

    /* Check UAE Golden Visa automatic eligibility on high salary! */
    if (
      S.country === 'uae' &&
      S.year >= 2019 &&
      !S.legal.citizenships.includes('uae') &&
      S.legal.residency.kind !== 'golden_visa' &&
      job.monthlyGross >= 30000
    ) {
      transitionResidency(S, 'golden_visa', {
        permitName: '10-Year UAE Golden Visa (Self-Sponsored)',
        expiresYear: S.year + 10,
        force: true
      });
      recordJournal(S, `Crossing 30,000 AED/month qualified you for the self-sponsored 10-Year UAE Golden Visa. Your residency no longer depends on an employer!`, 'visa');
    }
  }

  /* v2.18 W1 (§1) — real work inside the job: a new piece of work is
     assigned monthly, a missed deadline lands, and a skill never used
     falls a little. Only employed months reach here. */
  maybeAssignCareerWork(S);
}

export function requestRaiseOrPromotion(S) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  const job = S.career.job;
  const key = `raise_ask_${S.year}`;
  if (S.cooldowns[key] && S.turn < S.cooldowns[key]) {
    return { ok: false, msg: 'Wait at least a year between formal compensation reviews.' };
  }

  /* v2.18 W2 — a frozen job gets no raise, however strong the case:
     pay is frozen while the crisis lasts. Refused before the cooldown
     is spent, so the player can ask again once the freeze lifts. */
  if ((Number(job.payFrozenUntilYear) || 0) >= S.year) {
    return { ok: false, msg: `${job.bossId && S.people[job.bossId] ? S.people[job.bossId].firstName : 'Management'} cannot give a raise this year. ${payFreezeSentence(job)}` };
  }
  S.cooldowns[key] = S.turn + 12;

  const boss = job.bossId ? S.people[job.bossId] : null;
  const bossRespect = boss ? boss.rel.respect : 60;
  const score = job.performance * 0.6 + bossRespect * 0.4;

  if (score >= 68) {
    const bumpPct = score >= 82 ? 0.16 : 0.10;
    job.monthlyGross = Math.round(job.monthlyGross * (1 + bumpPct));
    if (boss) boss.rel.respect = clamp(boss.rel.respect + 4);
    recordJournal(S, `Negotiated a ${Math.round(bumpPct * 100)}% raise with ${boss ? boss.firstName : 'management'} at ${job.employer}. Now earning ${formatMoney(job.monthlyGross, S.country)}/mo.`, 'career');
    return { ok: true, msg: `Raise approved (+${Math.round(bumpPct * 100)}%)!` };
  } else {
    if (boss && boss.traits.pride > 70) boss.rel.resentment = clamp(boss.rel.resentment + 6);
    recordJournal(S, `${boss ? boss.fullName : 'Management'} turned down your raise request, citing performance and budget targets.`, 'career');
    return { ok: false, msg: 'Raise declined, raise performance or boss rapport first.' };
  }
}

/* Wages a sponsor paid late are owed money. When the job ends, the final
   settlement pays them; they never quietly disappear with the job. */
export function settleWageArrears(S, how = 'final settlement') {
  const arrears = S.career?.wageArrears;
  if (!arrears || !(arrears.amount > 0)) return 0;
  const amount = Math.round(arrears.amount);
  const employer = arrears.employer || 'your employer';
  walletMove(S, amount, `Back-pay owed by ${employer}, paid in the ${how}`, 'money');
  recordJournal(S, `${employer} paid ${formatMoney(amount, S.country)} of owed wages in the ${how}.`, 'money');
  S.career.wageArrears = { amount: 0, months: 0, employer, country: S.country };
  return amount;
}

export function resignCurrentJob(S) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'No active job.' };
  const oldEmp = S.career.job.employer;

  // Settle this actual role's modeled accrual once; no imported statutory promise.
  let gratuityNote = '';
  const eos = computeEndOfService(S);
  if (eos.eligible) {
    const rawGratuity = eos.amount;
    const yrsServed = eos.yrsServed;
    if (S.legal.residency.sponsorArchetype === 'strict' && chance(S, 0.5)) {
      const loss=recordCivilLoss(S,'unpaid_wages',rawGratuity,oldEmp);
      if(loss)loss.evidence={kind:'modeled end-service statement',jobId:S.career.job.id,monthsInRole:S.career.job.monthsInRole,monthlyGross:S.career.job.monthlyGross,model:eos.model};
      gratuityNote = ` Kept back ${formatMoney(rawGratuity,S.country)} under the accrual rule. Dispute recorded under Lifestyle > Courts; no employer assets are identified, so paid review cannot recover cash yet.`;
    } else {
      walletMove(S, rawGratuity, `End-of-service money (${yrsServed} years at ${oldEmp})`, 'money');
      gratuityNote = ` Collected ${formatMoney(rawGratuity, S.country)} under the end-of-service rule.`;
    }
  }

  settleWageArrears(S);
  settleContractLeaving(S, true); /* Weak36-C: bonus/bond/relocation taper repaid on voluntary leaving */
  recordJobEnd(S, 'resigned');
  S.career.employed = false;
  S.career.job = null;
  syncEmployerBenefits(S);

  /* Sponsored Expat Realism: resigning puts you on a 60-day grace countdown unless Citizen / PR / Golden Visa! */
  if (['work_visa', 'gulf_iqama'].includes(S.legal.residency.kind) && !S.legal.citizenships.includes(S.country)) {
    transitionResidency(S, 'grace_period', {
      permitName: `60-Day Visa Grace Period (Ex-${oldEmp})`,
      graceMonthsLeft: 2,
      force: true
    });
    recordJournal(S, `Resigned from ${oldEmp}.${gratuityNote} Your sponsored residency entered a 60-day grace window. Secure a new sponsor or return home before it expires.`, 'visa');
  } else {
    recordJournal(S, `Resigned from your position at ${oldEmp}.${gratuityNote}`, 'career');
  }
  return { ok: true, msg: `Left ${oldEmp}.${gratuityNote ? ' ' + gratuityNote.trim() : ''}` };
}

/* Weak21-D: early claim, modelled. Up to five years before the
   statutory age (never before 55) the state pension can start early
   at a permanent modelled reduction of 0.5% for each month early —
   the shape real early-claim rules take (Germany 0.3%/mo, US about
   0.55%/mo before full retirement age; one modelled rate here).
   Waiting instead keeps the full amount: that trade is the decision.
   The US already models its own 62/67/70 curve, so no second
   reduction is stacked there. */
export function earlyClaimQuote(S) {
  const retireAge = statutoryRetirementAge(S.country, S.player.gender, S.year);
  const age = Number(S.player.age) || 0;
  const monthsEarly = Math.max(0, Math.round((retireAge - age) * 12));
  const eligible = S.country !== 'usa' && age >= 55 && monthsEarly > 0 && monthsEarly <= 60;
  const reductionPct = eligible ? Math.min(30, monthsEarly * 0.5) : 0;
  const full = projectedPension(S);
  const potTopUp = S.career.market?.pension?.paidOut?.monthlyTopUp || 0;
  const stateFull = Math.max(0, full.monthly - potTopUp);
  const stateEarly = Math.round(stateFull * (1 - reductionPct / 100));
  return { eligible, retireAge, monthsEarly, reductionPct, stateFull, stateEarly,
    monthlyEarly: stateEarly + potTopUp, monthlyFull: full.monthly, basis: 'modelled',
    words: eligible
      ? `Retire now at ${age}, ${monthsEarly} months before pension age ${retireAge}: the state pension is permanently reduced by ${reductionPct}% (modelled 0.5% a month early), ${formatMoney(stateEarly, S.country)} a month instead of ${formatMoney(stateFull, S.country)} at ${retireAge}, before income tax. Working part-time before ${retireAge} also reduces the early pension in months you earn over the modelled threshold.`
      : `Early claim opens at 55 and within five years of pension age ${retireAge} (modelled).` };
}

export function retireFromCareer(S, opts = {}) {
  if(S.career.retired)return {ok:false,msg:'You are already retired.'};
  const retireAge = statutoryRetirementAge(S.country, S.player.gender, S.year);
  const early = S.player.age < retireAge ? earlyClaimQuote(S) : null;
  if (S.player.age < retireAge && !(opts.early && early?.eligible)) return { ok: false, msg: early?.eligible
    ? `Standard retirement starts from age ${retireAge} in ${countryNameInSentence(S.country)}. ${early.words}`
    : `Standard retirement starts from age ${retireAge} in ${countryNameInSentence(S.country)}.` };
  /* v2.8 — projectedPension is the one formula: the Benefits card shows
     this same number before you retire. */
  const proj = projectedPension(S);
  if (early?.eligible && opts.early) {
    proj.monthly = early.monthlyEarly;
    S.career.earlyClaim = { age: S.player.age, retireAge, monthsEarly: early.monthsEarly,
      reductionPct: early.reductionPct, year: S.year, month: S.month, basis: 'modelled' };
  }
  recordJobEnd(S, 'retired');
  S.career.employed = false;
  S.career.job = null;
  S.career.retired = true;
  S.career.retirementCountry=S.country;
  S.career.monthlyPension = proj.monthly;
  S.career.statePensionMonthly=Math.max(0,proj.monthly-(S.career.market?.pension?.paidOut?.monthlyTopUp||0));
  S.career.pensionIndexedYear=S.year; // indexation starts the next January, never in the retirement year
  syncEmployerBenefits(S);
  /* Weak14-A: retiring from no recorded work relieved 25 stress and
     journalled a step back after "0 working years". The relief is
     for leaving work; a life with no work record and no pension is
     told so plainly. Singular years read as one year. */
  const workedYears = Number(S.career.yearsExperience) || 0;
  if (workedYears > 0) S.player.vitals.stress = clamp(S.player.vitals.stress - 25);
  const yearsWords = `${workedYears} ${workedYears === 1 ? 'year' : 'years'}`;
  recordJournal(
    S,
    S.career.monthlyPension > 0
      ? `Retired after ${yearsWords} of work, with a pension of ${formatMoney(S.career.monthlyPension, S.country)} a month before income tax.${S.career.earlyClaim ? ` Claimed ${S.career.earlyClaim.monthsEarly} months early at a permanent ${S.career.earlyClaim.reductionPct}% reduction (modelled).` : ''}`
      : workedYears > 0
        ? `Stepped back into retirement after ${yearsWords} of work. No state pension is recorded for you.`
        : 'You reached pension age with no recorded work, so no state pension is recorded for you.',
    'milestone'
  );
  return { ok: true, msg: S.career.earlyClaim ? `Retired early. Your state pension is permanently reduced by ${S.career.earlyClaim.reductionPct}% (modelled) for claiming ${S.career.earlyClaim.monthsEarly} months before pension age.` : 'Retired!' };
}

function isCitizenInCountry(S) {
  return S.legal.citizenships.includes(S.country) || S.legal.residency.kind === 'permanent_resident';
}

/* v2.11 W1 — the business core moved to businessEngine.js. These three
   keep their old export names (and old single-argument call shape: no
   bizId = the first business, the old mirror) so other callers do not
   break; they are thin wrappers now. */
export function launchSmallBusiness(S, typeId, customName = '', opts = {}) {
  /* v2.20 I1 — no resignJob is passed any more: a launch never
     resigns the job, silently or otherwise. createBusiness refuses
     a full-time self-run launch while employed, in plain words. */
  return createBusiness(S, typeId, customName, opts);
}

export function expandSmallBusiness(S, bizId) {
  return expandBusiness(S, bizId);
}

export function sellSmallBusiness(S, bizId) {
  return sellBusiness(S, bizId);
}

/* v2.11 W1 — switch a business between full-time and part-time.
   Going full-time while employed never resigns the job silently
   (v2.20 I1): the engine refuses in plain words, with the
   alternatives named. */
export function setBusinessMode(S, bizId, mode) {
  return setBusinessModeEngine(S, bizId, mode, {});
}

export function buildHealthcareGraduateScene(S,q){
 const valid=st=>st.country===q.country&&q.country==='egy'&&(st.education.degrees||[]).includes(q.majorId)&&!st.career.employed&&!st.career.job&&st.legal.military.status!=='active_duty';
 if(!valid(S))return null;const takleefPay=q.pay;
 /* Batch19: Takleef is the assignment law from 1974; before that it is
    a Ministry assignment. The syndicate is the real one for the degree
    and only from the year it exists (nursing, 1976). */
 const syndicate=egyptSyndicateFor(q.majorId,q.year);
 const assignment=q.year>=1974?'Ministry Takleef assignment':'Ministry assignment';
 const register=st=>{
   if(!syndicate)return;
   st.syndicate={registered:true,name:syndicate.name,joinedYear:st.year};
   const lic=practiceLicenceFor('egy',q.majorId);
   if(lic&&!st.credentials.licenses.includes(lic.id)){
     st.credentials.licenses.push(lic.id);
     recordLicenceEarned(st,lic);
   }
 };
 const acceptJob=(st,doRegister)=>{
                ensureExtendedState(st);
                if(doRegister)register(st);
                st.career.employed = true;
                st.career.job = {
                  employer: 'Ministry of Health / Kasr Al-Ainy',
                  title: q.majorId === 'medicine' ? (q.year>=1974?'Resident Physician (Takleef)':'Resident Physician') : (q.year>=1974?'Clinical Specialist (Takleef)':'Clinical Specialist'),
                  track: q.majorId === 'pharmacy' ? 'pharma' : q.majorId,
                  level: 0,
                  monthlyGross: takleefPay,
                  startYear: st.year,
                  monthsInRole: 0,
                  performance: 74,
                  workMode: 'normal',
                  bossId: null
                };
                recordJobStart(st, st.career.job);
                getJobContract(st);
                syncEmployerBenefits(st);
                recordJournal(st, doRegister&&syndicate?`Registered with the ${syndicate.name} and reported for the ${assignment}.`:`Reported for the ${assignment}${syndicate?` without registering with the ${syndicate.name} yet`:''}.`, 'career');
              };
 const scene={
          key: `egy_takleef_${q.year}`,
          category: 'career',
          title: syndicate?`${syndicate.name} and ${assignment}`:assignment,
          text: `You finished your degree at ${q.uniName}. The Ministry of Health offers you a first job at ${formatMoney(takleefPay, 'egy')} a month.${syndicate?` You can also register with the ${syndicate.name}.`:''}`,
          choices: [
            {
              label: syndicate?`Register with the ${syndicate.name} and accept the ${assignment} (${formatMoney(takleefPay, 'egy')}/mo)`:`Accept the ${assignment} (${formatMoney(takleefPay, 'egy')}/mo)`,
              effect: (st) => acceptJob(st,true)
            },
            {
              label: syndicate?`Register with the ${syndicate.name} only, and turn down the Ministry job`:'Turn down the Ministry job',
              effect: (st) => {
                ensureExtendedState(st);
                register(st);
                st.player.vitals.smarts = clamp(st.player.vitals.smarts + 3);
                recordJournal(st, `${syndicate?`Registered with the ${syndicate.name} and turned`:'Turned'} down the Ministry job.`, 'career');
              }
            },
            ...(syndicate?[{
              label: `Accept the ${assignment} now, register with the ${syndicate.name} later`,
              effect: (st) => acceptJob(st,false)
            }]:[])
          ]
        };
 scene.healthcareGraduateSnapshot=q;
 /* An offer that has gone stale must still be answerable: with every option unavailable the card could never be closed (found in a played hosted life). */
 scene.choices=scene.choices.map(c=>({...c,available:()=>true,effect:st=>{if(!valid(st)){recordJournal(st,`The ${assignment} offer lapsed because your circumstances changed.`,'career');return;}st.education.healthcareGraduateReplies??={};const key=q.majorId+'_'+q.year;if(st.education.healthcareGraduateReplies[key])return;c.effect(st);st.education.healthcareGraduateReplies[key]=true;}}));return scene;
}
export function restoreHealthcareGraduateScene(S,saved){return saved?.healthcareGraduateSnapshot?buildHealthcareGraduateScene(S,saved.healthcareGraduateSnapshot):null;}
