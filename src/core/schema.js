import {playerDepositValue} from './playerDeposit.js';
import { goalIsComplete } from '../systems/goalFacts.js';
import { setPropertyValueLocal } from '../systems/propertyValue.js';
import { setLandValueLocal } from '../data/megaRealEstate.js';
import { ensureWorld } from '../systems/worldRoster.js';
import{ownedCompanyNetValue}from'../systems/companyLiability.js';
import { businessValuation, companyBookValue } from '../data/businessValuation.js';
/* ============================================================================
   World Life 2.0 — Canonical State & Unified Person Schema
   ONE Person shape for player, parents, siblings, classmates, friends, boss,
   coworkers, partner/spouse(s), in-laws, and children.
   ========================================================================== */

import { hashSeed, rand, randInt, pick, clamp, nextId } from './rng.js';
export { nextId };
import { getCountry, formatMoney, COUNTRIES, missingCountry, citiesInYear, cityExistsInYear, homePlaceForRegion, conscriptionCohortApplies } from '../data/countries.js';
import { pickFirstName, pickFamilyName, NAME_POOLS } from '../data/names.js';
import { eraSalary, eraLocalCost, goldPricePerGram,convertCurrency, canPriceCountry, monthlyBasketWithRentLocal } from '../data/economy.js';
import { getSchoolsFor, getBanksFor, HOUSING_CATALOG } from '../data/institutions.js';
import { shapeForKind } from '../data/propertyShape.js';
import { ensureTenureRecord } from '../data/propertyTenureData.js'; /* Weak30-D */
import { ensureHomeLeisureRecord, homeLeisureProfile } from '../data/homeLeisureData.js'; /* Weak32-A */
import { ensureYouthPathwaysRecord } from '../data/youthPathwaysData.js'; /* Weak33-A */
import { ensureDivorceSettlementRecord } from '../data/divorceSettlementData.js'; /* Weak34-A */
import { ensureHomeRetrofitRecord } from '../data/homeRetrofitData.js'; /* Weak33-C */
import { ensureNomadRecord } from '../data/nomadSecondHomeData.js'; /* Weak34-D */
import { ensureLuxuryRecord, LUXURY_TIER_BY_ID } from '../data/luxuryOwnershipData.js'; /* Weak35-A */
import { ensureRetireAbroadRecord } from '../data/retirementAbroadData.js'; /* Weak35-B */
import { ensureBenefitsRecord } from '../data/benefitsSupportData.js'; /* Weak36-B */
import { ensureFlatshareRecord } from '../data/flatshareData.js'; /* Weak35-C */
import { ensureAdultLearningRecord } from '../data/adultLearningData.js'; /* Weak35-D */
import { ensurePropertyChainRecord } from '../data/propertyChainData.js'; /* Weak36-D */
import { ensureSchoolYouthRecord } from '../data/schoolYouthData.js'; /* Weak37-C */
import { getMarriageProfile } from '../data/visasAndMarriage.js';
import { landValueNow } from '../data/megaRealEstate.js';
import { plateFor } from './carPlate.js';
import { normalizeLanguages, normalizeConditions } from './stateTruth.js';
import { carValueInPlayerMoney } from '../systems/carResale.js';
import { SUBSCRIPTIONS, seededLanguagePoints, LANGUAGE_NAMES, CONTRACT_TERMS } from '../systems/leisureLife.js';

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function deriveTraitTags(traits) {
  const tags = [];
  if (traits.warmth >= 70) tags.push('Warm');
  else if (traits.warmth <= 32) tags.push('Cold');

  if (traits.pride >= 72) tags.push('Proud');
  if (traits.materialism >= 72) tags.push('Materialistic');
  else if (traits.materialism <= 28) tags.push('Generous');

  if (traits.traditionalism >= 72) tags.push('Traditional');
  else if (traits.traditionalism <= 28) tags.push('Unconventional');

  if (traits.ambition >= 72) tags.push('Driven');
  if (traits.reliability >= 74) tags.push('Dependable');
  else if (traits.reliability <= 30) tags.push('Flaky');

  if (tags.length === 0) tags.push('Grounded', 'Practical');
  return tags.slice(0, 2);
}

export function createPerson(S, opts = {}) {
  const countryId = opts.nationality || S.country || missingCountry();
  const cObj = getCountry(countryId);
  const gender = opts.gender || (rand(S) < 0.5 ? 'm' : 'f');
  let firstName = opts.firstName || pickFirstName(countryId, gender, () => rand(S), opts.excludeNames || Object.values(S.people || {}).filter(x => x && x.alive !== false).map(x => x.firstName)); /* a new person does not share a first name with someone alive in this life */
  let familyName = opts.familyName || pickFamilyName(countryId, () => rand(S));
  /* One person, one name (batch23 Genesis dedupe). The two draws above are
     independent, so a generated person could be "Morgan Morgan", and once
     a country's first-name pool is used up by people still alive the pick
     falls back to a name already in the life, which could land on the very
     same full name as someone else. Only the generated side is redrawn,
     and only when it actually collides, so a life with no collision keeps
     the exact same random stream. A name the caller supplied on both
     sides is a recorded name and stands. */
  {
    const alive = Object.values(S.people || {}).filter(x => x && x.alive !== false);
    const fullTaken = (f, l) => alive.some(x => String(x.firstName).toLowerCase() === f.toLowerCase() && String(x.familyName).toLowerCase() === l.toLowerCase());
    const doubled = (f, l) => f.toLowerCase() === l.toLowerCase();
    if (!opts.familyName && (doubled(firstName, familyName) || fullTaken(firstName, familyName))) {
      familyName = pickFamilyName(countryId, () => rand(S),
        [firstName, ...alive.filter(x => x.firstName === firstName).map(x => x.familyName)]);
    } else if (!opts.firstName && opts.familyName && (doubled(firstName, familyName) || fullTaken(firstName, familyName))) {
      firstName = pickFirstName(countryId, gender, () => rand(S),
        [familyName, ...alive.map(x => x.firstName)]);
    } else if (opts.firstName && opts.familyName && doubled(firstName, familyName) && !opts.recordedName) {
      /* A generator passing both sides (a child inheriting the surname,
         a wali taking the partner's) could still mint "Mostafa Mostafa".
         Only a name the caller marks recorded stands doubled. */
      firstName = pickFirstName(countryId, gender, () => rand(S),
        [familyName, ...alive.map(x => x.firstName)]);
    }
  }
  /* Four-lives Slice A: age and date of birth are one fact. A person
     created aged 35 with a random birth month still ahead this year
     read 34 on the calendar and 35 on the card (Dana 35/60, Rosie).
     The birth month is drawn first and the birth year follows it, so
     ageForBirthYear and the printed age always agree. */
  /* The birth month is still drawn at its old place in the record
     below, so the seeded stream of every existing life is unchanged;
     age and birth year are reconciled with it after the record is
     built, before anyone reads them. */
  let age = Math.max(0, Number(opts.age ?? 25));
  let birthYear = opts.birthYear ?? (S.year - age);

  const traits = {
    warmth: clamp(opts.traits?.warmth ?? randInt(S, 22, 88)),
    pride: clamp(opts.traits?.pride ?? randInt(S, 20, 88)),
    materialism: clamp(opts.traits?.materialism ?? randInt(S, 18, 86)),
    traditionalism: clamp(opts.traits?.traditionalism ?? (
      (countryId === 'sau' || countryId === 'egy' || countryId === 'uae' || countryId === 'ind')
        ? randInt(S, 45, 92)
        : randInt(S, 18, 75)
    )),
    ambition: clamp(opts.traits?.ambition ?? randInt(S, 25, 88)),
    reliability: clamp(opts.traits?.reliability ?? randInt(S, 30, 90))
  };

  const religion = opts.religion || cObj.defaultReligion || 'secular';
  const wearsHijab = gender === 'f' && religion === 'muslim'
    ? (opts.wearsHijab ?? (rand(S) < (countryId === 'sau' ? 0.90 : countryId === 'egy' || countryId === 'uae' ? 0.72 : 0.35)))
    : false;
  const wearsGulfAttire = (countryId === 'sau' || countryId === 'uae') && (opts.nationality === countryId || !opts.nationality)
    ? (gender === 'm' ? rand(S) < 0.82 : rand(S) < 0.78)
    : false;

  const person = {
    id: opts.id || nextId(S, 'p'),
    firstName,
    familyName,
    fullName: `${firstName} ${familyName}`,
    gender,
    age,
    birthYear,
    birthMonth: opts.birthMonth || randInt(S, 1, 12),
    alive: opts.alive !== false,
    deathYear: null,
    deathCause: null,
    role: opts.role || 'friend',          // father | mother | sibling | classmate | friend | colleague | boss | partner | spouse | child | in_law
    relationLabel: opts.relationLabel || 'Acquaintance',
    waliId: opts.waliId || null,          // father/guardian Person id for a partner (set by the marriage engine)
    nationality: countryId,
    citizenships: Array.isArray(opts.citizenships) ? [...new Set(opts.citizenships)] : [countryId], /* one passport per country, never the same citizenship twice */
    residenceCountry: opts.residenceCountry || S.country || countryId,
    city: opts.city || S.city || cObj.cities[0],
    religion,
    traits,
    traitTags: deriveTraitTags(traits),
    appearance: {
      seed: randInt(S, 1, 999999),
      skinToneIdx: opts.skinToneIdx ?? defaultSkinToneFor(S, countryId),
      faceShapeIdx: opts.faceShapeIdx ?? 0,
      tailored: !!opts.tailored,
      hairStyleIdx: randInt(S, 0, 5),
      hairColorIdx: defaultHairColorFor(S, countryId),
      glasses: rand(S) < 0.22,
      beard: gender === 'm' && age >= 19 ? rand(S) < 0.48 : false,
      wearsHijab,
      wearsGulfAttire
    },
    vitals: {
      health: clamp(opts.health ?? randInt(S, 72, 98)),
      happiness: clamp(opts.happiness ?? randInt(S, 55, 85)),
      stress: clamp(opts.stress ?? randInt(S, 15, 45)),
      smarts: clamp(opts.smarts ?? randInt(S, 45, 92)),
      looks: clamp(opts.looks ?? randInt(S, 42, 92))
    },
    education: {
      degree: opts.degree || null,
      universityName: opts.universityName || null
    },
    career: {
      title: opts.jobTitle || (
        age < 5 ? 'Infant / Preschool'
        : age < 12 ? 'Primary School Pupil'
        : age < 18 ? 'Secondary Student'
        : age < 22 ? 'University Student'
        : 'Seeking Work'
      ),
      employer: opts.employer || null,
      track: opts.track || null,
      monthlyIncomeNative: Math.max(0, Number(opts.monthlyIncomeNative || opts.monthlyIncomeLocal || 0)),
      savingsLocal: Math.max(0, Number(opts.savingsLocal || 0))
    },
    rel: {
      affection: clamp(opts.affection ?? 65),
      respect: clamp(opts.respect ?? 60),
      trust: clamp(opts.trust ?? 65),
      resentment: clamp(opts.resentment ?? 0),
      chemistry: clamp(opts.chemistry ?? randInt(S, 40, 88)),
      lastContactTurn: S.turn || 0,
      lastContactYear: S.year,
      lastContactMonth: S.month,
      memories: [],
      promises: [],
      currentWant: null
    }
  };
  if (opts.birthYear == null)
    person.birthYear = S.year - person.age - (person.birthMonth > (S.month || 1) ? 1 : 0);
  else if (opts.age == null)
    person.age = Math.max(0, S.year - person.birthYear - (person.birthMonth > (S.month || 1) ? 1 : 0));
  /* Six-lives D: the title was picked from the pre-reconciliation age
     (25 by default), so a person created by birth year alone could
     arrive a toddler titled for an adult stage. Re-pick it from the
     reconciled age when no title was named. */
  if (!opts.jobTitle) person.career.title = defaultCareerTitleForAge(person.age);
  return person;
}

function defaultSkinToneFor(S, countryId) {
  if (['gbr', 'deu', 'nld', 'fra', 'ita', 'can', 'aus'].includes(countryId)) return pick(S, [0, 0, 1, 1, 2, 4]);
  if (['egy', 'sau', 'uae', 'bra'].includes(countryId)) return pick(S, [1, 2, 2, 3, 3, 4]);
  if (countryId === 'ind') return pick(S, [2, 3, 3, 4, 4]);
  if (countryId === 'jpn' || countryId === 'sgp') return pick(S, [0, 1, 1, 2]);
  return pick(S, [0, 1, 2, 3, 4]);
}

function defaultHairColorFor(S, countryId) {
  if (['egy', 'sau', 'uae', 'ind', 'jpn', 'sgp'].includes(countryId)) return pick(S, [0, 0, 0, 1]); // dark black / espresso
  return pick(S, [0, 1, 1, 2, 3, 4]); // black, brown, chestnut, blonde, auburn
}

export const FAMILY_TIERS = {
  struggling:   { label: 'Working-Poor Household', birth: 'a working-poor household', salaryMult: 0.55, savingsMonths: 1.5, schoolPref: 'state', homeMode: 'rent_modest' },
  working:      { label: 'Modest Working Family', birth: 'a modest working family', salaryMult: 0.85, savingsMonths: 4,   schoolPref: 'state', homeMode: 'rent_modest' },
  middle:       { label: 'Middle-Class Family',   birth: 'a middle-class family', salaryMult: 1.35, savingsMonths: 10,  schoolPref: 'private', homeMode: 'family_owned' },
  upper_middle: { label: 'Affluent Professional', birth: 'an affluent professional family', salaryMult: 2.50, savingsMonths: 24,  schoolPref: 'private', homeMode: 'family_owned_upscale' },
  wealthy:      { label: 'Established Wealthy', birth: 'an established wealthy family',    salaryMult: 5.20, savingsMonths: 60,  schoolPref: 'international', homeMode: 'family_villa' },
  very_wealthy: { label: 'Very wealthy', birth: 'a very wealthy family',         salaryMult: 40,   savingsMonths: 240, schoolPref: 'international', homeMode: 'family_palace' }
};

/* Four clear wealth classes. The six old family tiers stay as the engine's
   starting numbers, but the player chooses and reads one of four classes:
   Poor, Middle, Rich, Ultra-rich. Old saves map in without losing money or
   support: struggling/working -> Poor, middle/upper_middle -> Middle (an
   upper-middle fortune and trust keep running), wealthy -> Rich,
   very_wealthy -> Ultra-rich. Support and trust rules read the class. */
export const WEALTH_CLASSES = {
  poor:       { id: 'poor', label: 'Poor', tier: 'struggling', note: 'Money is tight. Your parents help only if they truly have it spare. No trust fund.' },
  middle:     { id: 'middle', label: 'Middle', tier: 'middle', note: 'A steady family home. Your parents can help with real limits, and set aside a small trust fund for you.' },
  rich:       { id: 'rich', label: 'Rich', tier: 'wealthy', note: 'Real family money. A trust fund, help with a car and a first home, and parents who can cover a fair ask.' },
  ultra_rich: { id: 'ultra_rich', label: 'Ultra-rich', tier: 'very_wealthy', note: 'Old family money. A full trust fund. Money is never the problem: a fair ask is always covered.' }
};
export const WEALTH_CLASS_OF_TIER = { struggling: 'poor', working: 'poor', middle: 'middle', upper_middle: 'middle', wealthy: 'rich', very_wealthy: 'ultra_rich' };
export function wealthClassOf(S) {
  if (S?.wealthClass && WEALTH_CLASSES[S.wealthClass]) return S.wealthClass;
  return WEALTH_CLASS_OF_TIER[S?.familyTier] || 'middle';
}
export function ensureWealthClass(S) {
  if (S && !WEALTH_CLASSES[S.wealthClass]) S.wealthClass = wealthClassOf(S);
  return S?.wealthClass;
}

export const LIFE_AMBITIONS = {
  balanced:        { id: 'balanced',        label: 'A full, respected life',     desc: 'Build strong family roots, financial security, and a name people trust.' },
  global_passport: { id: 'global_passport', label: 'Cross borders and rise abroad', desc: 'Master exams, navigate visas or Gulf offers, and build an international life.' },
  career_wealth:   { id: 'career_wealth',   label: 'Reach the top of your field', desc: 'Climb to executive or specialist ranks and build serious real-estate & gold wealth.' },
  entrepreneur:    { id: 'entrepreneur',    label: 'Build your own enterprise',   desc: 'Save capital, take calculated risks, and grow a thriving independent company.' },
  family_dynasty:  { id: 'family_dynasty',  label: 'Build a family that lasts',  desc: 'Honour parents, build a lasting marriage, and pass real assets to your children.' }
};

/* Phase 4 start variety: one tap can randomise the whole start, and a
   chosen city / family shape is honoured. Draws here are hashes of the
   seed, so they take nothing from the life's random stream. */
const startHash = (seed, salt) => hashSeed(`${seed}|start|${salt}`) >>> 0;
export const FAMILY_STRUCTURES = ['both_parents', 'single_mother', 'single_father', 'divorced', 'orphan'];
export function randomStartOptions(seed) {
  const countries = Object.keys(COUNTRIES);
  const country = countries[startHash(seed, 'country') % countries.length];
  const birthYear = 1965 + (startHash(seed, 'year') % 44);
  const cities = citiesInYear(country, birthYear);
  const roll = startHash(seed, 'family') % 100;
  return {
    country,
    birthYear,
    gender: startHash(seed, 'gender') % 2 ? 'f' : 'm',
    /* Slice E weights: ultra-rich is rare (5%), not one life in five. */
    wealthClass: (() => { const w = startHash(seed, 'wealth') % 100; return w < 30 ? 'poor' : w < 75 ? 'middle' : w < 95 ? 'rich' : 'ultra_rich'; })(),
    city: cities[startHash(seed, 'city') % Math.max(1, cities.length)],
    familyStructure: roll < 68 ? 'both_parents' : roll < 79 ? 'single_mother'
      : roll < 86 ? 'single_father' : roll < 96 ? 'divorced' : 'orphan'
  };
}

/* Older-sibling weights by country group, 0-5. One owner: the setup
   screen's suggestion and the generated family both read this table, so
   the words on the form can never promise a family the roll cannot make. */
export function siblingWeightsFor(countryId) {
  return ['egy', 'sau', 'uae', 'ind'].includes(countryId)
    ? [10, 22, 30, 21, 11, 6]
    : ['tur', 'bra'].includes(countryId)
    ? [14, 26, 30, 18, 8, 4]
    : ['deu', 'ita', 'jpn', 'sgp'].includes(countryId)
    ? [30, 38, 23, 7, 1, 1]
    : [21, 34, 28, 12, 4, 1];
}
export function siblingCountSuggestion(countryId, birthYear = 1998) {
  const w = siblingWeightsFor(countryId);
  /* The typical range is the shortest run of counts covering at least
     four families in five on these weights; before 1980 a quarter of
     families have one more, so the range shifts up with the roll. */
  let best = [0, 5];
  for (let lo = 0; lo <= 5; lo++) for (let hi = lo; hi <= 5; hi++) {
    const cover = w.slice(lo, hi + 1).reduce((a, b) => a + b, 0);
    if (cover >= 80 && hi - lo < best[1] - best[0]) best = [lo, hi];
  }
  const eraUp = Number(birthYear) < 1980 ? 1 : 0;
  const lo = Math.min(5, best[0] + eraUp), hi = Math.min(5, best[1] + eraUp);
  return { min: 0, max: 5, typicalMin: lo, typicalMax: hi,
    text: `Random gives 0 to 5 older siblings, most often ${lo} to ${hi} here. Choose a number and exactly that many are born before you.` };
}

export function createNewLifeState(opts = {}) {
  const seedInput = opts.seed ?? 20261118;
  if (opts.randomizeAll) opts = { ...opts, ...randomStartOptions(seedInput), randomizeAll: false, siblingCount: undefined };
  const countryId = opts.country || 'egy';
  const cObj = getCountry(countryId);
  const birthYear = clamp(Number(opts.birthYear || 1998), 1960, 2015);
  const wealthClassId = WEALTH_CLASSES[opts.wealthClass] ? opts.wealthClass
    : WEALTH_CLASSES[opts.familyTier] ? opts.familyTier
    : WEALTH_CLASS_OF_TIER[opts.familyTier] || 'middle';
  const familyTierId = FAMILY_TIERS[opts.familyTier] ? opts.familyTier : WEALTH_CLASSES[wealthClassId].tier;
  const tier = FAMILY_TIERS[familyTierId];
  const gender = opts.gender === 'f' ? 'f' : 'm';
  const familyStructure = FAMILY_STRUCTURES.includes(opts.familyStructure)
    ? opts.familyStructure : 'both_parents';
  /* A chosen city that did not exist in the birth year falls back to
     the country's first city of that year: nobody is born in New
     Cairo in 1980. */
  const eraCities = citiesInYear(countryId, birthYear);
  const startCity = eraCities.includes(opts.city) ? opts.city : eraCities[0];
  const cityWasChosen = !!(opts.city && eraCities.includes(opts.city));
  const ambition = LIFE_AMBITIONS[opts.ambition] ? opts.ambition : 'balanced';

  const S = {
    version: '2.0.0',
    ageOnYearlyTurn: true, /* opening pass: childhood turns land on the birthday year, see ageForBirthYear in gameLoop.js */
    seed: seedInput,
    rngState: hashSeed(seedInput),
    seq: 0,
    personSeq: 0, /* person ids only; see nextId in rng.js */
    turn: 0,
    year: birthYear,
    month: 1,
    pacing: 'yearly', // Adaptive: 'yearly' ages 0-17, 'monthly' ages 18+
    gameOver: false,
    rules: { creditLimit: true, capacity: true, repeatCap: true, egyPublicFee: true, egyNosi: true },
    generation: opts.generation || 1,
    dynastyHistory: Array.isArray(opts.dynastyHistory) ? opts.dynastyHistory.slice() : [],

    country: countryId,
    homeCountry: countryId,
    city: startCity,
    homeCity: startCity,
    cityWasChosen,
    familyStructure,
    familyTier: familyTierId,
    wealthClass: wealthClassId,
    ambition,

    player: null,
    people: {}, // id -> Person (single canonical directory!)
    relations: {
      fatherId: null,
      motherId: null,
      siblingIds: [],
      partnerId: null,
      spouseIds: [],
      exSpouseIds: [],
      widowedSpouseIds: [],
      childIds: [],
      friendIds: [],
      colleagueIds: [],
      bossId: null,
      inLawIds: [],
      extendedKinIds: [], /* uncles/aunts on record (the shop uncle); listed in People like any kin */
      guardianId: null /* orphan lives: the adult who raises the child */
    },

    money: {
      cash: 0,              // Liquid checking/wallet cash in current S.country currency
      savings: 0,           // Bank savings balance in current S.country currency
      // v2.7 savings provenance: where the savings balance came from, so the
      // player is never left wondering "I don't remember putting money here".
      savingsDepositsTotal: 0,    // Sum of everything ever moved cash -> savings
      savingsWithdrawalsTotal: 0, // Sum of everything ever moved savings -> cash
      savingsInterestTotal: 0,    // Sum of all savings interest ever credited
      bankId: null,
      bankName: null,
      certificates: [],     // { id, bankName, principal, annualRate, maturityYear, maturityMonth, country }
      goldGrams21k: 0,      // Physical 21K gold holdings (Shabka / bullion hedge)
      loans: [],            // { id, label, balance, monthlyPayment, annualRate, remainingMonths, country }
      repaidLoans: [],      // { id, label, lender, creditorPersonId, amount, repaidYear, repaidMonth } kept after clearing
      creditScore: 680,
      missedRentMonths: 0,
      bankruptUntilYear: 0,
      parentalAllowanceActive: true,
      remittanceMonthlyLocal: 0,
      remittedHomeEgpTotal: 0, // Lifetime total sent home to family, in EGP (v2.16 W2: helped_family) — recorded at each send, never backfilled
      lifestyleMode: 'comfortable', // frugal | comfortable | generous | lavish
      lastMonthSummary: { income: 0, tax: 0, housing: 0, living: 0, debt: 0, support: 0, net: 0 },
      arrangedOverdraft: null, /* Weak29-D: { limitLocal, annualRate, country, agreedAbs, modelled } */
      pawnTickets: [],     /* Weak29-D: { id, item, loanLocal, monthlyInterestLocal, dueAbs, country } */
      rentToOwnPlans: [],  /* Weak29-D: { id, label, itemInvId, monthlyPay, balanceRemaining, totalLocal, cashPriceLocal } */
      lastBalanceTransferAbs: null, /* Weak29-D: 12-month transfer cooldown */
      householdStatements: [], /* v676o - each closed month's household statement, as printed; see systems/householdStatements.js */
      householdStatementFailures: 0,
      familyMoney: { loans: [], guarantees: [], support: [], lastClosedAbsByPerson: {}, lastBadAbsByPerson: {}, refusedGuaranteeAbsByPerson: {}, lastTickAbs: null } /* Weak30-A: family loans, guarantees, standing support; see systems/familyMoney.js */
    },

    housing: {
      mode: 'parents',      // parents | rent | owned | employer_provided
      currentHomeId: null,
      currentHomeName: (familyTierId === 'wealthy' || familyTierId === 'very_wealthy') ? (familyTierId === 'very_wealthy' ? 'Heritage Family Estate' : 'Family Villa')
        : familyTierId === 'upper_middle' ? 'Family home on two floors'
        : familyTierId === 'struggling' ? 'Modest Family Flat'
        : 'Family Apartment',
      currentShape: (familyTierId === 'wealthy' || familyTierId === 'very_wealthy') ? 'villa'
        : familyTierId === 'upper_middle' ? 'duplex'
        : familyTierId === 'struggling' ? 'studio'
        : 'apartment',
      monthlyRent: 0,
      landlordStrictness: 50,
      properties: [],       // { id, catalogId, name, shape, finishing, furnishedRooms:{}, upgrades:[], country, city, rooms, areaM2, nativeValue, valueInPlayerMoney, rentedOut, nativeMonthlyRent, installmentRemaining, nativeInstallmentRemaining, nativeMonthlyInstallment, monthsLeft }
      lands: [],            // { id, catalogId, name, country, city, areaM2, nativeValue, buildProject: null | { typeId, label, shape, finishId, monthsLeft, totalMonths, progressPct } }
      /* Four-lives Slice A: a city the player chose is where they live,
         not "a small town near" it. The seeded small-town/village roll
         only applies when no city was chosen. */
      settlement: (() => { const h = ((Number(seedInput) || 0) * 2654435761 >>> 0) % 100;
        if (cityWasChosen) return h < 40 ? 'city_centre' : 'suburb';
        return countryId === 'sgp' ? (h < 40 ? 'city_centre' : 'suburb')
          : h < 25 ? 'city_centre' : h < 60 ? 'suburb' : h < 85 ? 'small_town' : 'village'; })(),
      staff: []             // { id, roleKey, name, monthlyCostLocal }
    },

    cars: [],               // { id, catalogId, name, body, colorHex, colorName, trimLabel, mods:[], boughtYear, valueLocal, monthlyUpkeep, condition }
    drivingLicence: {
      valid: false,
      issuedYear: null,
      expiresYear: null
    },
    inventory: [],          // Purchased shopping items & appreciating watches/jewelry/luxury goods
    bnplPlans: [],          // Active ValU / Tabby / Tamara / Klarna installment plans { id, label, monthlyPay, monthsLeft }
    creditCards: [],        // Active credit cards { id, catalogId, name, tier, limit, balance, apr, cashbackRate }
    investments: [],        // Stock / ETF / Sukuk / Bond / Crypto positions { assetId, name, kind, valueLocal, costBasisLocal }
    credentials: {
      licenses: [],         // ['lic_uk_plab', 'lic_sau_scfhs', ...]
      languageCerts: [],    // [{ id, label, lang, expiresYear }]
      hajjCompleted: false,
      umrahCount: 0,
      zakatLastYearPaid: 0
    },

    education: {
      stage: 'infancy',     // infancy (0-5) | primary (6-11) | middle (12-14) | high (15-17) | graduated_high | university | completed
      schoolId: null,
      schoolName: null,
      schoolTier: tier.schoolPref,
      studyEffort: 'normal', // coasting | normal | hard
      privateTutoring: false,
      academicSkill: 55,
      highSchoolScore: null,
      teacher: null,       // current named teacher for this school+stage (schoolReview.js)
      teacherHistory: [],  // teachers left behind: school move, stage change, graduation
      schoolReviews: [],   // one yearly review per school year, in order, never recomputed
      university: null,     // { id, name, country, majorId, majorLabel, yearInProgram, totalYears, annualTuition, scholarshipPct }
      degrees: [],          // ['cs', 'medicine', ...]
      degreeRecords: [],    // { majorId, majorLabel, university, country, year, month } at graduation
      /* The home language has its real name, and a newborn knows no other:
         an Alexandria baby used to be born already reading "Arabic ·
         English (Basic)". A second language arrives with the schooling
         that teaches it (ensureSchoolLanguage in careerEducationEngine),
         at the level the years in that school have actually reached. */
      languages: (() => {
        const home = { egy: 'Arabic', sau: 'Arabic', uae: 'Arabic', gbr: 'English', usa: 'English', can: 'English', aus: 'English', sgp: 'English', deu: 'German', che: 'German', nld: 'Dutch', fra: 'French', jpn: 'Japanese', ita: 'Italian', bra: 'Portuguese', ind: 'Hindi', swe: 'Swedish', tur: 'Turkish' }[countryId] || 'Native';
        return [home];
      })()
    },

    career: {
      employed: false,
      job: null,            // { employer, title, track, level, monthlyGross, startYear, monthsInRole, performance, workMode: 'normal'|'overtime'|'coast', bossId }
      yearsExperience: 0,
      trackExperience: {},  // track -> years
      unemployedMonths: 0,
      unemployment: null,  // v2.38: { monthlyBenefit, monthsLeft, startedYear, startedMonth, lastEmployer } after an involuntary job loss
      business: null,       // { id, typeId, name, country, employees, monthlyRev, monthlyCost, capitalInvested, repeatRate }
      businesses: [],       // v2.11: the real list — business above is a live mirror (= businesses[0] or null)
      jobHistory: [],       // { employer, title, track, startYear, startMonth, endYear, endMonth, endReason }
      redundancies: [],     // { employer, title, year, month, deliveredBy }
      promotions: [],       // { employer, title, previousTitle, year, month, noticedBy }
      retired: false,
      monthlyPension: 0
    },

    legal: {
      citizenships: [countryId],
      passports: [
        { country: countryId, issuedYear: birthYear, expiresYear: birthYear + cObj.passportValidityYears }
      ],
      military: {
        /* Weak16-C: liability is cohort-shaped — a German born in 2000
           never faces a board, a Swedish woman born in 2000 does. */
        applicable: conscriptionCohortApplies(countryId, birthYear, gender),
        status: conscriptionCohortApplies(countryId, birthYear, gender) ? 'deferred_minor' : 'not_applicable',
        // deferred_minor | deferred_student | liable | active_duty | completed | exempt
        monthsRemaining: 0,
        exemptionReason: null,
        travelPermitted: true
      },
      residency: {
        kind: 'citizen',    // citizen | student_visa | post_study_work | work_visa | gulf_iqama | golden_visa | permanent_resident | grace_period | undocumented
        country: countryId,
        permitName: `${cObj.adjective} Citizenship`,
        sponsorName: null,
        sponsorArchetype: null,
        expiresYear: null,
        expiresMonth: null,
        graceMonthsLeft: 0,
        yearsInCountryLegally: 0,
        legalMonths: 0,
        studentMonths: 0,
        familySponsored: false
      },
      blockedAccount: null, // { kind: 'Sperrkonto'|'GIC', country, balanceLocal, monthlyReleaseLocal }
      studyAbroadOffer: null,
      gulfOffer: null,
      criminalRecord: false,
      travelBanInCountry: null
    },

    marriage: {
      status: 'single',     // single | dating | engaged | married | divorced | widowed
      stageDetail: null,    // fatiha | shabka | housing_prep | katb_ketab
      engagement: null,     // { partnerId, startedYear, shabkaGrams, mahrPrompt, mahrDeferred, qaimaSigned, qaimaValue, medicalCleared, permitCleared, venueId, housingReady }
      couples: [],          // THE couple record (single source of truth): one entry per
                            // courtship/engagement/marriage; see newCoupleRecord() below.
      contracts: [],        // Compat view of couples[] (one entry per wedding), kept in sync
                            // by syncCoupleToLegacy() for older UI/tests — never written directly.
      householdSplit: 'traditional_provider', // traditional_provider | shared_50_50 | proportional
      tryingForBaby: false,
      tryingBySpouse: {},
      pregnancy: null,      // { motherId, conceptionTurn, dueMonths, babyCount }
      lastBirthByMother: {} // motherId -> year*12+month of her last birth; spacing/recovery reads this
    },

    medical: {
      conditions: [],       // { id, label, severity, sinceYear, managed, annualHealthHit, annualHappinessHit, deathRiskPerYear }
      prescriptions: [],    // { id, medId, label, conditionIds, conditionLabels, issuedPeriod, expiryPeriod, status: active|lapsed, lapsedPeriod, prescriber }
      fertilityScore: 82,
      healthInsurance: false
    },

    activeScene: null,      // Current decision modal/card requiring player choice
    sceneQueue: [],         // Queued follow-up / urgent scenes
    cooldowns: {},          // sceneKey -> turnWhenAvailableAgain
    sceneCounts: {},        // baseSceneId -> lifetime count (prevents repetitive AI/RNG loops!)
    eventFiredTurns: {},    // v2.5 random-event id -> { turn, year, month } it fired (chain delays)
    facts: [],              // Causal world facts emitted for Domino NPC reactions
    ledger: [],             // Audited financial transactions (newest first, capped 400)
    journal: [],            // Clean human story entries (newest first)
    goals: []
  };

  /* Create family name + player + parents + siblings. The surname and the
     first name are separate draws, so a generated life could open as
     "Mitchell Mitchell" or "Hassan Hassan". The generated side is redrawn
     only when the two collide, so every other seeded life is unchanged;
     a name the player typed on both sides is their choice and stands. */
  let familySurname = opts.familyName || pickFamilyName(countryId, () => rand(S));
  let playerFirst = opts.firstName || pickFirstName(countryId, gender, () => rand(S));
  if (playerFirst.toLowerCase() === familySurname.toLowerCase()) {
    if (!opts.familyName) familySurname = pickFamilyName(countryId, () => rand(S), [playerFirst]);
    else if (!opts.firstName) playerFirst = pickFirstName(countryId, gender, () => rand(S), [familySurname]);
  }

  const player = createPerson(S, {
    id: 'player',
    firstName: playerFirst,
    familyName: familySurname,
    gender,
    age: 0,
    birthYear,
    role: 'player',
    relationLabel: 'You',
    nationality: countryId,
    citizenships: [countryId],
    residenceCountry: countryId,
    city: S.city,
    health: randInt(S, 84, 99),
    happiness: 85,
    stress: 5,
    smarts: randInt(S, 52, 92),
    looks: randInt(S, 48, 90)
  });
  S.player = player;
  /* Slice E: starting studies follow ability, not one flat 55 for every
     child, so the leaving-exam distribution can actually spread. */
  S.education.academicSkill = Math.max(25, Math.min(70, Math.round(30 + player.vitals.smarts * 0.35)));
  S.people['player'] = player; // The player IS a Person: every "all people" loop sees them.
  // (Save/load is JSON, so a loaded save carries two copies — ensureExtendedState()
  // re-links S.people['player'] to S.player on every load, so the pointer stays single.)

  /* Older siblings, 0-5, country- and era-weighted: larger families where
     and when they are common, smaller where they are not. Rolled BEFORE
     parent ages so Mother is never under 23 at her first child's birth.
     The whole sibling roll runs on its OWN seeded stream (a hash of the
     life seed, like the parent-job draws): widening the distribution in
     Slice E consumed a different number of main-stream draws, which
     shifted every later roll in seeded lives and moved economy pins
     (clinic units, law margin, repeat cap, owner-run costs) that had not
     changed in the economy itself. So the main stream is advanced by
     exactly the draws the old 0-2 distribution would have taken (the
     legacy simulation below and at sibling creation), and nothing about
     the siblings themselves - count, gender, age, name, traits - touches
     it. A pin moving after this change is this slice failing. */
  let sibStreamState = startHash(seedInput, `siblings|${countryId}|${birthYear}`) || 1;
  const sibRand = () => {
    sibStreamState = (Math.imul(sibStreamState, 1664525) + 1013904223) >>> 0;
    return sibStreamState / 4294967296;
  };
  const legacyPick = pick(S, [0, 1, 1, 2]);
  const legacySibCount = opts.siblingCount != null
    ? Math.max(0, Math.min(5, Math.floor(Number(opts.siblingCount) || 0)))
    : legacyPick;
  const legacySibSpecs = [];
  for (let i = 0; i < legacySibCount; i++) {
    legacySibSpecs.push({ sGen: rand(S) < 0.5 ? 'm' : 'f', sAge: randInt(S, 1, 6) });
  }
  const sibWeights = siblingWeightsFor(countryId);
  let sibCount;
  if (opts.siblingCount != null) {
    sibCount = legacySibCount;
  } else {
    let roll = sibRand() * 100;
    sibCount = 0;
    while (sibCount < 5 && roll >= sibWeights[sibCount]) { roll -= sibWeights[sibCount]; sibCount++; }
    /* Earlier eras ran larger: before 1980 a quarter of families have one
       more older sibling than the modern weights give them. */
    if (birthYear < 1980 && sibCount < 5 && sibRand() < 0.25) sibCount++;
  }
  /* The first legacy-count siblings are the old game's siblings exactly
     (same spec, name and traits from the main stream); only siblings past
     that count are new, and only they draw on the sibling stream. */
  const sibSpecs = [];
  let maxOlderSibAge = 0;
  let sibAgeCursor = Math.max(0, ...legacySibSpecs.map(sp => sp.sAge));
  for (let i = 0; i < sibCount; i++) {
    if (i < legacySibSpecs.length) {
      sibSpecs.push(legacySibSpecs[i]);
    } else {
      const sGen = sibRand() < 0.5 ? 'm' : 'f';
      sibAgeCursor += 1 + Math.floor(sibRand() * 2);
      sibSpecs.push({ sGen, sAge: Math.min(12, sibAgeCursor) });
    }
    if (sibSpecs[i].sAge > maxOlderSibAge) maxOlderSibAge = sibSpecs[i].sAge;
  }

  /* Father & Mother with biologically & culturally realistic ages */
  const minMomAge = Math.max(24, 22 + maxOlderSibAge);
  const momAge = randInt(S, minMomAge, minMomAge + 9);
  const dadAge = momAge + randInt(S, 1, 6);
  /* Weak7-A + Elsayed ruling 2026-12-21: parents' income is scaled
     by the LOCAL RENT-INCLUDED basket (food, utilities, transport,
     phone and standard rent — parents pay rent out of this income),
     not by each country's salary tier read against a PPP basket.
     The basket multiple is Egypt's own that year — Egypt's levels
     are unchanged to the pound — and every other country carries
     the same multiple of its own rent-included basket, so
     poor/middle/rich/ultra mean the same thing against local
     living costs in all 18 countries. MODELLED. */
  const egyMidMonthly = eraSalary(getCountry('egy').annualSalaryTiers2026.mid / 12, 'egy', birthYear);
  const basketMultiple = egyMidMonthly / (monthlyBasketWithRentLocal('egy', birthYear) || 1);
  const baseMidSalary = Math.round(monthlyBasketWithRentLocal(countryId, birthYear) * basketMultiple);
  /* Parents are people, not one fixed pair: job and pay vary by seed
     (hash draws, so the life's random stream does not shift). */
  const dadJobs = (familyTierId === 'wealthy' || familyTierId === 'very_wealthy')
    ? ['Company Director', 'Factory Owner', 'Property Developer', 'Bank Director', 'Shipping Merchant']
    : familyTierId === 'upper_middle'
    ? ['Senior Consultant', 'Hospital Consultant', 'Bank Manager', 'Civil Engineer', 'University Lecturer']
    : familyTierId === 'middle'
    ? ['Accountant', 'School Teacher', 'Bank Clerk', 'Pharmacist', 'Civil Servant', 'Sales Manager', 'Electrician', 'Nurse']
    : ['Technician', 'Bus Driver', 'Shop Assistant', 'Factory Worker', 'Plumber', 'Security Guard', 'Taxi Driver'];
  const momJobs = (familyTierId === 'upper_middle' || familyTierId === 'wealthy' || familyTierId === 'very_wealthy')
    ? ['Specialist Physician', 'University Lecturer', 'Bank Manager', 'Architect', 'School Director']
    : ['School Teacher', 'Nurse', 'Bank Clerk', 'Pharmacist', 'Secretary', 'Shop Assistant', 'Civil Servant'];
  const dadJob = dadJobs[startHash(seedInput, 'dadjob') % dadJobs.length];
  const momJob = momJobs[startHash(seedInput, 'momjob') % momJobs.length];
  const dadMonthly = Math.round(baseMidSalary * tier.salaryMult);
  const momWorks = rand(S) < (countryId === 'sau' && birthYear < 2017 ? 0.25 : 0.58);
  const momMonthly = momWorks ? Math.round(baseMidSalary * tier.salaryMult * 0.72) : 0;

  /* Father, mother and siblings are named before they enter S.people, so
     createPerson's own alive-name guard cannot see them; each generated
     name is checked here against the names already chosen for this
     family. Redraws happen only on a collision: the father's first name
     must not be the family surname ("Hassan Hassan"), the mother must
     not share the father's first name (Deniz is a name for both in
     Turkey, so mother and father could both be Deniz), her own family
     name must not repeat her first name ("Morgan Morgan"), and a
     sibling's first name must not be the surname either. The mother
     sharing the family surname is not a collision: it is a married name
     in some countries and a common-name coincidence in others. */
  let fatherFirst = pickFirstName(countryId, 'm', () => rand(S), [playerFirst]);
  if (fatherFirst.toLowerCase() === familySurname.toLowerCase()) {
    fatherFirst = pickFirstName(countryId, 'm', () => rand(S), [playerFirst, familySurname]);
  }
  const father = createPerson(S, {
    firstName: fatherFirst,
    familyName: familySurname,
    gender: 'm',
    age: dadAge,
    birthYear: birthYear - dadAge,
    role: 'father',
    relationLabel: 'Father',
    nationality: countryId,
    residenceCountry: countryId,
    city: S.city,
    skinToneIdx: player.appearance.skinToneIdx,
    jobTitle: dadJob,
    monthlyIncomeNative: dadMonthly,
    savingsLocal: Math.round((dadMonthly + momMonthly) * tier.savingsMonths),
    affection: randInt(S, 72, 95),
    respect: 70,
    trust: 80
  });

  let motherFirst = pickFirstName(countryId, 'f', () => rand(S), [playerFirst]);
  if (motherFirst.toLowerCase() === fatherFirst.toLowerCase()) {
    motherFirst = pickFirstName(countryId, 'f', () => rand(S), [playerFirst, fatherFirst]);
  }
  let motherFamily = pickFamilyName(countryId, () => rand(S));
  if (motherFamily.toLowerCase() === motherFirst.toLowerCase()) {
    motherFamily = pickFamilyName(countryId, () => rand(S), [motherFirst]);
  }
  const mother = createPerson(S, {
    firstName: motherFirst,
    familyName: motherFamily,
    gender: 'f',
    age: momAge,
    birthYear: birthYear - momAge,
    role: 'mother',
    relationLabel: 'Mother',
    nationality: countryId,
    residenceCountry: countryId,
    city: S.city,
    skinToneIdx: player.appearance.skinToneIdx,
    jobTitle: momWorks ? momJob : 'Homemaker',
    monthlyIncomeNative: momMonthly,
    savingsLocal: Math.round(dadMonthly * (tier.savingsMonths * 0.4)),
    traits: { warmth: randInt(S, 68, 96) },
    affection: randInt(S, 80, 98),
    respect: 72,
    trust: 85
  });

  S.people[father.id] = father;
  S.people[mother.id] = mother;
  S.relations.fatherId = father.id;
  S.relations.motherId = mother.id;
  if (familyStructure === 'single_mother' || familyStructure === 'orphan') {
    father.alive = false; father.absent = true; father.deathYear = birthYear; father.career.monthlyIncomeNative = 0;
  }
  if (familyStructure === 'single_father' || familyStructure === 'orphan') {
    mother.alive = false; mother.absent = true; mother.deathYear = birthYear; mother.career.monthlyIncomeNative = 0;
  }
  if (familyStructure === 'divorced') {
    father.householdWith = father.id; mother.householdWith = 'player';
    father.divorcedFromMother = true; mother.divorcedFromFather = true;
  }
  if (familyStructure === 'orphan') {
    /* Slice E: an orphan newborn has a guardian on record and lives in the
       guardian's home, not in a parentless "Family home" with guardian:null. */
    const gGen = rand(S) < 0.5 ? 'm' : 'f';
    const guardian = createPerson(S, {
      firstName: pickFirstName(countryId, gGen, () => rand(S), [playerFirst, father.firstName, mother.firstName]),
      familyName: familySurname, gender: gGen, age: randInt(S, 32, 55),
      birthYear: birthYear - 40, role: 'guardian', relationLabel: gGen === 'm' ? 'Uncle and guardian' : 'Aunt and guardian',
      nationality: countryId, residenceCountry: countryId, city: S.city,
      skinToneIdx: player.appearance.skinToneIdx, jobTitle: 'Guardian',
      affection: randInt(S, 70, 92), respect: 70, trust: 82,
    });
    guardian.birthYear = birthYear - guardian.age;
    S.people[guardian.id] = guardian;
    S.relations.guardianId = guardian.id;
    S.housing.mode = 'guardian';
    S.housing.currentHomeName = `Your guardian ${guardian.firstName}'s home`;
  }

  /* Create the legacy-count siblings on the main stream exactly as the
     old game did (same draws, same people); simulate any legacy sibling
     the wider distribution dropped, on a throwaway state, so the main
     stream advances identically either way. Siblings past the legacy
     count are created on the sibling stream by swapping rngState. Ids:
     the old siblings consumed seq numbers, and later ids (a business id
     feeds its street-demand hash) must not shift because a family got
     bigger, so seq advances by the legacy count and siblings carry their
     own id space. The life's stream after this block is byte-identical
     to the pre-widening game for the same seed. Person ids come from
     the person counter (weak33b), allocated only for a sibling who is
     actually created: a dropped legacy sibling simulated on a
     throwaway state consumes no person id. The shared seq still
     advances by the legacy count, exactly as main, so later business
     and employee ids do not shift because a family got bigger. */
  const legacySeqBase = S.seq || 0;
  const usedNames = [playerFirst, father.firstName, mother.firstName];
  const sibOpts = (sp, sFirst, affection, sibIndex, allocate = true) => ({
    id: sibIndex < legacySibSpecs.length ? (allocate ? nextId(S, 'p') : 'p_throwaway') : `sibling_${sibIndex + 1}`,
    firstName: sFirst, familyName: familySurname, gender: sp.sGen, age: sp.sAge,
    birthYear: birthYear - sp.sAge, role: 'sibling',
    relationLabel: sp.sGen === 'm' ? 'Brother' : 'Sister',
    nationality: countryId, residenceCountry: countryId, city: S.city,
    skinToneIdx: player.appearance.skinToneIdx, affection, respect: 58, trust: 68
  });
  legacySibSpecs.forEach((sp, sibIndex) => {
    let sFirst = pickFirstName(countryId, sp.sGen, () => rand(S), usedNames);
    if (sFirst.toLowerCase() === familySurname.toLowerCase()) {
      sFirst = pickFirstName(countryId, sp.sGen, () => rand(S), [...usedNames, familySurname]);
    }
    usedNames.push(sFirst);
    const affection = randInt(S, 60, 88);
    if (sibIndex < sibCount) {
      const sib = createPerson(S, sibOpts(sp, sFirst, affection, sibIndex));
      S.people[sib.id] = sib;
      S.relations.siblingIds.push(sib.id);
    } else {
      const legacyState = { seed: S.seed, rngState: S.rngState, seq: 0, people: {}, country: countryId, city: S.city, year: birthYear, turn: 0, month: 1 };
      createPerson(legacyState, sibOpts(sp, sFirst, affection, sibIndex, false));
      S.rngState = legacyState.rngState;
    }
  });
  S.seq = legacySeqBase + legacySibSpecs.length;
  const mainRngState = S.rngState;
  S.rngState = sibStreamState;
  sibSpecs.forEach((sp, sibIndex) => {
    if (sibIndex < legacySibSpecs.length) return;
    let sFirst = pickFirstName(countryId, sp.sGen, sibRand, usedNames);
    if (sFirst.toLowerCase() === familySurname.toLowerCase()) {
      sFirst = pickFirstName(countryId, sp.sGen, sibRand, [...usedNames, familySurname]);
    }
    usedNames.push(sFirst);
    const sib = createPerson(S, sibOpts(sp, sFirst, 60 + Math.floor(sibRand() * 29), sibIndex));
    S.people[sib.id] = sib;
    S.relations.siblingIds.push(sib.id);
  });
  S.rngState = mainRngState;

  /* A BANK AND A SCHOOL BELONG TO AN AGE (v711). A newborn was being given both: the
     country's first bank and a school "preference", so "Your world" listed a school, a
     teacher and a bank for a child who cannot read, and the timeline said his studies
     were growing before he had started. The seed now follows the person: no bank before
     he is old enough to hold an account, and no school before the school decision can be
     taken. A life that starts at school age still gets its school, so an older start is
     never left unenrolled. */
  const startAge = Number(S.player?.age) || 0;
  {
    const banks = getBanksFor(countryId, birthYear);
    if (banks.length) {
      S.money.bankId = banks[0].id;
      S.money.bankName = banks[0].name;
      /* A child does not hold an account of his own. Until he is 18 the record is his
         parents' account and every screen says so, rather than printing a bank next to
         a newborn's name as if he opened it. */
      S.money.bankChildAccount = startAge < 18;
    }
  }

  if (startAge >= 5) {
    const schools = getSchoolsFor(countryId, birthYear + 6);
    const localSchools = schools.filter(s => String(s.city || '').toLowerCase() === String(S.city || '').toLowerCase());
    const schoolPool = localSchools.length ? localSchools : schools;
    const primaryPool = schoolPool.filter(s => /primary|elementary/i.test(s.name)
      || !/secondary|high|preparatory|prep\b|institute|college|academy|lyc[e\u00e9]e|gymnasium|universit/i.test(s.name));
    const chosenSchool = primaryPool.find(s => s.tier === tier.schoolPref) || primaryPool[0]
      || schoolPool.find(s => s.tier === tier.schoolPref) || schoolPool[0];
    if (chosenSchool) {
      S.education.schoolId = chosenSchool.id;
      const primaryishName = /primary|elementary/i.test(chosenSchool.name) || !/secondary|high|preparatory|prep\b|institute|college|academy|lyc[e\u00e9]e|gymnasium|universit/i.test(chosenSchool.name);
      S.education.schoolNameGeneric = !primaryishName;
      S.education.schoolName = primaryishName ? chosenSchool.name : (chosenSchool.tier === 'international' ? 'An international primary school' : chosenSchool.tier === 'private' ? 'A private primary school' : 'The local primary school');
      S.education.schoolTier = chosenSchool.tier;
    }
  }

  /* Initialize Starter Goals */
  S.goals = buildStarterGoals(S);

  /* Opening Life Journal Entry */
  const sibLine = sibCount === 0
    ? 'an only child'
    : `with ${sibCount === 1 ? `your older ${S.people[S.relations.siblingIds[0]].relationLabel.toLowerCase()} ${S.people[S.relations.siblingIds[0]].firstName}` : `${sibCount} older siblings`}`;

  const bornWhere = S.housing.settlement === 'small_town' ? `a small town near ${S.city}`
    : S.housing.settlement === 'village' ? `a village near ${S.city}` : S.city;
  const parentsLine = familyStructure === 'orphan'
    ? `Your parents had died, and your guardian ${S.people[S.relations.guardianId]?.firstName || 'family'} raised you`
    : familyStructure === 'single_mother'
    ? `Your mother ${mother.firstName} (${mother.career.title.toLowerCase()}) raised you; your father had died`
    : familyStructure === 'single_father'
    ? `Your father ${father.firstName} (${father.career.title.toLowerCase()}) raised you; your mother had died`
    : familyStructure === 'divorced'
    ? `${father.firstName} (${father.career.title.toLowerCase()}) and ${mother.firstName} (${mother.career.title.toLowerCase()}) had divorced, and you lived with your mother`
    : `${father.firstName} (${father.career.title.toLowerCase()}) and ${mother.firstName} (${mother.career.title.toLowerCase()})`;
  recordJournal(
    S,
    `Born in ${bornWhere}, ${cObj.name} in ${birthYear} into ${tier.birth || 'a ' + tier.label.toLowerCase()}. ${parentsLine}, ${sibLine}.`,
    'milestone'
  );

  /* If inherited cash/properties from previous generation */
  if (opts.inheritedCash && opts.inheritedCash > 0) {
    walletMove(S, opts.inheritedCash, 'Generational family inheritance', 'inheritance');
  }
  if (Array.isArray(opts.inheritedProperties) && opts.inheritedProperties.length) {
    /* One deed per property: the same inherited home handed over twice
       is one home, not two with the same id. */
    const seenDeeds = new Set();
    for (const prop of opts.inheritedProperties) {
      if (prop && prop.id) {
        if (seenDeeds.has(prop.id)) continue;
        seenDeeds.add(prop.id);
      }
      S.housing.properties.push(prop);
    }
  }
  // v2.45: brand-new lives are priced on the house-price curve from the start,
  // so they must skip the one-time v2.45 house-value re-base migration.
  // v323: brand-new lives are also created in old-lira units already (Turkey
  // pre-2005), so they skip the old-save lira re-expression too.
  S.migrations = { ...(S.migrations || {}), v245HouseRebase: true, v323TurLira: true };

  return S;
}

/* v2.10 — goals are staged quests. Each goal carries `stages`: a label and
   a `check` key. The key is evaluated against live state in views.js
   (goalStageProgress) — the same way goalProgressDetail already reads live
   state — so stages never go stale and refreshGoalsProgress's done-rules
   in gameLoop.js are untouched. */
/* One concrete goal evaluator. Progress is not a judgement of a life. */
/* W108 ambition rebalance — a chosen ambition's meter must measure what its
   own label promises, from recorded state, and never read as a verdict on a
   life (the queue's rule: single/childless is not failure). All GAME DESIGN,
   disclosed:
   - family_dynasty ("Honor parents, build a lasting marriage, and pass real
     assets to your children") used to count only kids+homes. Now four
     quarters matching its description: a real marriage (current or widowed),
     children, a RECORDED act of honoring a parent (a deed memory on the
     father/mother — pre-record lives simply have none recorded), and an
     owned property as the estate asset.
   - career_wealth ("executive or specialist ranks AND real-estate & gold
     wealth") used to count only net worth. Now half net worth vs the 6x
     benchmark and half career rank; the rank fraction is passed in by the
     caller (careerRankPct in storyLibrary) because schema cannot import the
     career-track data without a module cycle. rankPct null (no current job)
     counts 0 with the reason saying so. */
export function hasHonoredParents(S){
 const ids=[S.relations?.fatherId,S.relations?.motherId].filter(Boolean);
 const HONOR=['helped_money','gift','supported_crisis','visited','kept_promise'];
 return ids.some(id=>(S.people?.[id]?.rel?.memories||[]).some(m=>HONOR.includes(m.kind)));
}
/* ONE OWNER for "legal residency or a second passport": the goal's last stage and the ambition both ask this. The ambition used to count
   merely living abroad as done, so the Passport card read "Achieved (100%)" for a life on a visa whose citizenships were Egypt alone. */
export function hasSecondStatusAbroad(S){return (S.legal?.citizenships||[]).length>1||S.legal?.residency?.kind==='permanent_resident';}
export function ambitionProgress(S,rankPct=null){
 const kids=(S.relations?.childIds||[]).length,homes=(S.housing?.properties||[]).length;
 if(S.ambition==='family_dynasty'){
  const married=isMarried(S)||(S.relations?.widowedSpouseIds||[]).length>0;
  const honored=hasHonoredParents(S);
  const q=[['a lasting marriage',married],['children',kids>0],['honouring your parents (recorded)',honored],['an estate asset (a home owned)',homes>0]];
  const met=q.filter(([,ok])=>ok).length;
  return{pct:met*25,complete:met===4,reason:`${met}/4: ${q.map(([l,ok])=>`${ok?'✓':'○'} ${l}`).join(' · ')}. A chosen ambition's checklist, not a measure of a life.`};
 }
 if(S.ambition==='entrepreneur'){const n=S.career?.business?.employees||0;return{pct:Math.min(100,Math.round(n/6*100)),complete:n>=6,reason:`Team: ${n}/6 employees.`};}
 if(S.ambition==='global_passport'){const done=hasSecondStatusAbroad(S);return{pct:done?100:0,complete:done,reason:done?'International-life goal reached.':'Hold permanent residency or a second citizenship.'};}
 if(S.ambition==='balanced'){
 /* A REACHED GOAL IS ONE THE SAVE STILL HOLDS, not a tick stamped once. The rule lives in goalFacts; this asks it, so
    the balanced ambition cannot read 4/4 on a life that no longer holds the home or the work it counted. */
 const ids=['g_grad','g_income','g_home','g_family'],done=ids.filter(id=>{const g=(S.goals||[]).find(x=>x.id===id);return !!g&&goalIsComplete(S,g);}).length;
 return{pct:done*25,complete:done===4,reason:`${done}/4 goals: education, work, home, close people.`};
 }
 const target=Math.max(1,eraSalary(getCountry(S.country).annualSalaryTiers2026.mid,S.country,S.year)*6),worth=computeNetWorthLocal(S);
 const worthPct=Math.max(0,Math.min(100,Math.round(worth/target*100)));
 const rank=rankPct==null?0:Math.max(0,Math.min(100,Math.round(rankPct)));
 const pct=Math.round((worthPct+rank)/2);
 return{pct,complete:worth>=target&&rank>=100,reason:`Net worth ${formatMoney(worth,S.country)} / ${formatMoney(target,S.country)} (${worthPct}%) · career rank ${rankPct==null?'none, no current job':rank+'%'}. A chosen ambition's checklist, not a measure of a life.`};
}

export function buildStarterGoals(S) {
  const ambitionStages = S.ambition === 'global_passport'
    ? [
      { id: 's1', label: 'Hold a second passport or permanent residency', check: 'second_passport' }
    ]
    : S.ambition === 'entrepreneur'
    ? [
      { id: 's1', label: 'Grow the team to 6 employees', check: 'team_of_six' }
    ]
    : S.ambition === 'family_dynasty'
    ? [
      { id: 's1', label: 'Marry (a lasting marriage)', check: 'married_or_widowed' },
      { id: 's2', label: 'Honour your parents, a recorded act', check: 'honored_parents' },
      { id: 's3', label: 'Have a child', check: 'has_child' },
      { id: 's4', label: 'Own a family home', check: 'owns_home' }
    ]
    : S.ambition==='balanced' ? [
      {id:'s1',label:'Education and work goals',check:'balanced_work'},
      {id:'s2',label:'Home goal',check:'balanced_home'},
      {id:'s3',label:'Close people goal',check:'balanced_circle'}
    ] : S.ambition==='career_wealth' ? [
      { id: 's1', label: 'Reach the top rung of your career track', check: 'top_of_career_track' },
      { id: 's2', label: 'Reach 6× the national annual salary in net worth', check: 'worth_6x_salary' }
    ] : [
      { id: 's1', label: 'Reach the top rung of your career track', check: 'top_of_career_track' },
      { id: 's2', label: 'Reach 6× the national annual salary in net worth', check: 'worth_6x_salary' }
    ];
  return [
    {
      id: 'g_grad', label: 'Finish school and get your certificate', done: false,
      stages: [
        { id: 's1', label: 'Earn a certificate', check: 'has_degree' }
      ]
    },
    {
      id: 'g_income', label: 'Earn your own monthly income', done: false,
      stages: [
        { id: 's1', label: 'Earn a monthly income from work or a business', check: 'earning_income' }
      ]
    },
    {
      id: 'g_home', label: 'Get a home of your own', done: false,
      stages: [
        { id: 's1', label: 'Live in a home of your own, rented or owned', check: 'owns_home' }
      ]
    },
    {
      id: 'g_family', label: 'Build close people around you', done: false,
      stages: [
        { id: 's1', label: 'Marry, or build three close bonds', check: 'family_circle' }
      ]
    },
    {
      id: 'g_ambition',
      label: S.ambition === 'global_passport'
        ? 'Get the right to live abroad, or a second passport'
        : S.ambition === 'entrepreneur'
        ? 'Start a company that makes money and employs people'
        : S.ambition === 'family_dynasty'
        ? 'Raise your children well and build family wealth'
        : S.ambition==='balanced'?'Finish the school, work, home and close-people goals':S.ambition==='career_wealth'?'Reach the top of your field and save 6× a yearly salary':'Save 6× a yearly salary',
      done: false,
      stages: ambitionStages
    }
  ];
}

/* v2.12 item 1 — spendable money: cash in hand plus savings. A save goal
   is measured against this live number, never a stored snapshot, so the
   goal can never go stale when the player earns or spends. */
export function liquidFundsLocal(S) {
  if (!S || !S.money) return 0;
  return Math.max(0, (S.money.cash || 0) + (S.money.savings || 0));
}

/* v2.12 item 1 — save-for-this / set-a-goal. A listing the player cannot
   afford is a plan, not a dead row: saving toward it is a staged goal in
   the SAME S.goals array the Timeline renders (the v2.10 staged system —
   no second goal system). `target` is in the player's own currency.
   `deposit` goals save the down payment that unlocks the purchase;
   full goals save the whole listing price. Stages are the v2.10 shape
   (label + check key); goalStageProgress evaluates the check keys
   against live liquid funds, and refreshGoalsProgress marks the goal
   done when the money is saved. */
export function createSaveGoal(S, { kind, refId, label, target, deposit = false } = {}) {
  if (!S || !Array.isArray(S.goals)) return { ok: false, msg: 'Goals are not available yet.' };
  const targetAmt = Math.max(0, Math.round(Number(target) || 0));
  if (targetAmt <= 0) return { ok: false, msg: 'That listing has no price to save toward.' };
  const id = `g_save_${deposit ? 'deposit_' : ''}${kind}_${refId}`;
  const existing = S.goals.find(g => g.id === id);
  if (existing) {
    return { ok: false, msg: existing.done ? `You already saved enough for ${label}.` : `You are already saving for ${label}, track it under Life Goals on the Timeline tab.` };
  }
  const goal = {
    id,
    kind: 'save_property',
    saveKind: kind, // 'compound' | 'land'
    saveRef: refId,
    label: deposit ? `Save the deposit for ${label}` : `Save for ${label}`,
    target: targetAmt,
    done: false,
    stages: [
      { id: 's1', label: `Save a quarter of ${formatMoney(targetAmt, S.country)}`, check: 'save_quarter' },
      { id: 's2', label: `Save half of ${formatMoney(targetAmt, S.country)}`, check: 'save_half' },
      { id: 's3', label: `Save the full ${formatMoney(targetAmt, S.country)}`, check: 'save_full' }
    ]
  };
  S.goals.push(goal);
  recordJournal(S, `Set a goal: save ${formatMoney(targetAmt, S.country)} for ${label}.`, 'money');
  return { ok: true, msg: `Goal set: save ${formatMoney(targetAmt, S.country)} for ${label}. Track it under Life Goals on the Timeline tab.`, goal };
}

/* A named person whose gender the game knows is "he" or "she", never "they". Only fixed phrases about one person are rewritten, and only when exactly one known person (not the player) is named in the line, so a sentence about two people is left alone. */
const PRONOUN_PHRASES = [
  [/\blost their job\b/g, (g) => `lost ${g.pos} job`],
  [/\btheir dream job\b/g, (g) => `${g.pos} dream job`],
  [/\bannounced their engagement\b/g, (g) => `announced ${g.pos} engagement`],
  [/\bthat their marriage\b/g, (g) => `that ${g.pos} marriage`],
  [/\bgodparent to their child\b/g, (g) => `godparent to ${g.pos} child`],
  [/\bleft their parents' home\b/g, (g) => `left ${g.pos} parents' home`],
  [/\bthat they are engaged\b/g, (g) => `that ${g.sub} is engaged`],
  [/\bso they could\b/g, (g) => `so ${g.sub} could`],
  [/\bthey paid\b/g, (g) => `${g.sub} paid`],
  [/\bfriend of theirs\b/g, (g) => `friend of ${g.sub === 'she' ? 'hers' : 'his'}`],
  [/\bhoping they would not mind\b/g, (g) => `hoping ${g.sub} would not mind`],
  [/\bvouch for their work\b/g, (g) => `vouch for ${g.pos} work`],
  [/\bif they are sure\b/g, (g) => `if ${g.sub} is sure`],
  [/\bare they sure\b/g, (g) => `is ${g.sub} sure`],
  [/\bwish they were staying\b/g, (g) => `wish ${g.sub} were staying`],
  [/\bthey stopped calling\b/g, (g) => `${g.sub} stopped calling`],
  [/\bnow they are a stranger\b/g, (g) => `now ${g.sub} is a stranger`],
  [/\band they are good\b/g, (g) => `and ${g.sub} is good`],
  [/\bhas their eye\b/g, (g) => `has ${g.pos} eye`],
  [/\bwelcomed their partner\b/g, (g) => `welcomed ${g.pos} partner`],
  [/\bknocked on their door\b/g, (g) => `knocked on ${g.pos} door`],
  [/\b(helped|thanked|stood by|stood beside|visit|took|asked|embraced|told|congratulated|talked|referred|threw|called) them\b/g, (g, m, v) => `${v} ${g.obj}`]
];
function pronounizeJournal(S, text) {
  if (!/\b(their|them|they)\b/.test(text) || !S?.people) return text;
  let hit = null; const names = new Set(), genders = new Set();
  for (const p of Object.values(S.people)) {
    if (!p || p.id === 'player' || p.role === 'player' || !p.firstName) continue;
    if (!new RegExp(`(^|[^A-Za-z])${p.firstName.replace(/[^A-Za-z]/g, '')}([^A-Za-z]|$)`).test(text)) continue;
    names.add(p.firstName); genders.add(p.gender); hit = p;
  }
  /* two people who share one first name and one gender still name one person in the sentence */
  if (names.size !== 1 || genders.size !== 1 || (hit.gender !== 'f' && hit.gender !== 'm')) return text;
  const g = hit.gender === 'f' ? { sub: 'she', obj: 'her', pos: 'her' } : { sub: 'he', obj: 'him', pos: 'his' };
  let out = text;
  for (const [re, fn] of PRONOUN_PHRASES) out = out.replace(re, (m, ...a) => fn(g, m, ...a));
  return out;
}
/* v387 REPEAT CAP (design call, mine): a note that can recur is written from a list of wordings, in turn, at most `max` times in one life.
   After that the event still happens, but the journal does not say it again. */
/* v223 ONE QUESTION, ONE ANSWER: IS HE MARRIED. Three places answered it three ways: the Married achievement read only the couple
   records (S.marriage.couples), the goals, the event engine and the courtship status read only S.relations.spouseIds, so a life
   whose spouse sat in the relations list with no couple record earned no Married while its goals counted it as married. A married
   couple record OR a spouse on the relations list is married, read here and nowhere else. Nothing is written. */
export function isMarried(S) {
  return (S?.marriage?.couples || []).some(c => c && c.stage === 'married') || (S?.relations?.spouseIds || []).length > 0;
}

/* A student deferment lasts only while he is a student. Military and National Service Act 127/1980, art. 8: the
   postponement runs until the qualification it was granted for is obtained, and the age during the deferment may not
   pass 28 (War Resisters' International's Egypt report, last revision 21 July 1998, puts the same rule for this era).
   The education tick and the marriage readiness list both ask this one question, so no screen says "deferred student"
   about a graduate, even before the state catches up. */
export function studentDefermentLapsed(S) {
  const mil = S?.legal?.military;
  if (!mil || mil.status !== 'deferred_student') return false;
  /* Weak16-C: the age cap is the home country's own (Egypt 28 by the
     Act above; other boards modelled in countries.js). */
  const cap = COUNTRIES[S.homeCountry]?.conscription?.deferStudentUntilAge || 28;
  return (S.education?.degrees?.length || 0) > 0 || (S.player?.age || 0) >= cap;
}

export function recordJournalCapped(S, key, variants, category = 'life', max = 3) {
  if (!S || !variants || !variants.length) return;
  S.journalCaps ??= {};
  const n = S.journalCaps[key] || 0;
  if (n >= max) { S.__quietChoice = true; return; } /* a choice that is skipped here must not get the generic "you chose" line */
  S.journalCaps[key] = n + 1;
  recordJournal(S, variants[n % variants.length], category);
}
/* Grandfathering a cap a writer did not always have: a save written before the cap
   carries no counter, but its journal already holds the lines that were said. The
   first time the capped writer runs, the counter starts at how many of those lines
   are already in the journal (never above the cap), so an old life does not get a
   fresh three sayings of a line it has already heard for years, and nothing is
   said retroactively for the years before the cap existed. `match` is a text
   prefix, a list of prefixes (rotating wordings), or a predicate on the line. */
export function seedJournalCapFromJournal(S, key, match, max = 3) {
  if (!S) return 0;
  S.journalCaps ??= {};
  if (S.journalCaps[key] == null) {
    const test = typeof match === 'function' ? match
      : (text) => (Array.isArray(match) ? match : [match]).some(p => text.startsWith(p));
    S.journalCaps[key] = Math.min(max, (S.journal || []).filter(e => e && typeof e.text === 'string' && test(e.text)).length);
  }
  return S.journalCaps[key];
}
/* v627 - THE SAVE BOUNDARY IS WHERE A COUNTRY CODE IS CHECKED, NOT THE SETTLEMENT.
   convertCurrency now refuses a country it cannot price, and there are hundreds of callers, so a
   stale save holding a dead market would turn into a throw in the middle of a settlement: the month
   would be lost as well as the figure. This walks the loaded save once, before any of that runs, and
   repairs a code the exchange-rate table does not carry to the player's own country (Egypt when even
   that is unpriceable), journalled in plain words so the player is never handed a repair in silence.
   A code that is only missing (undefined, null, '') is left alone: the game reads that before a
   country is chosen and it is not evidence of a bad market. */
const COUNTRY_FIELD_KEYS = new Set(['country', 'residenceCountry', 'figuresCurrency', 'currencyCountry', 'homeCountry', 'nationality', 'countryId', 'market']);
function countryFieldWords(path) {
  if (/^country$/.test(path)) return 'your own country';
  if (/business/i.test(path)) return 'one of your businesses';
  if (/propert|housing|home/i.test(path)) return 'one of your properties';
  if (/passport|citizen|legal/i.test(path)) return 'one of your documents';
  if (/people|relations|person|spouse/i.test(path)) return 'one of the people in your life';
  if (/career|job|employer/i.test(path)) return 'your job';
  return 'a saved record';
}
export function guardStoredCountries(S) {
  if (!S || typeof S !== 'object') return 0;
  const fallback = canPriceCountry(S.country) ? S.country : 'egy';
  const repairs = [];
  const seen = new Set();
  const walk = (node, path, depth) => {
    if (!node || typeof node !== 'object' || depth > 8 || seen.has(node)) return;
    seen.add(node);
    const keys = Array.isArray(node) ? node.map((_, i) => i) : Object.keys(node);
    for (const k of keys) {
      const v = node[k];
      const here = Array.isArray(node) ? `${path}[${k}]` : (path ? `${path}.${k}` : k);
      if (typeof v === 'string' && !Array.isArray(node) && COUNTRY_FIELD_KEYS.has(k) && v.trim() && !canPriceCountry(v)) {
        node[k] = fallback;
        /* ONE REPAIR IS ONE FIELD. The count and the sentence are built from the field paths the walk actually
           changed, so a save that held one bad code is reported as one repair and a save that held three is reported
           as three, and neither can drift from what the object now says. */
        if (!repairs.some(r => r.path === here)) repairs.push({ path: here, from: v, to: fallback });
      } else if (v && typeof v === 'object') walk(v, here, depth + 1);
    }
  };
  walk(S, '', 0);
  if (!repairs.length) return 0;
  /* ONE LOAD, ONE ENTRY PER PATH. The load path can reach the guard more than once for the same save, so the record
     is keyed on the path and the value it held: a repair already recorded is not recorded again, and the journal
     line is written once for the repairs that are new. */
  const prior = S.countryRepairs || [];
  const fresh = repairs.filter(r => !prior.some(p => p && p.path === r.path && p.from === r.from));
  if (!fresh.length) return 0;
  S.countryRepairs = prior.concat(fresh.map(r => ({ year: S.year, path: r.path, from: r.from, to: r.to })));
  if (!Array.isArray(S.journal)) S.journal = [];
  /* The sentence names what the repair actually wrote, never a constant, and never the place: the place is in the
     repair record, and a journal line that named it read "set to Egypt in your own country" - it said it twice. */
  const written = getCountry(fallback).name;
  noteRepair(S, `A country in your record could not be priced, so it has been set to ${written}. `
    + `Everything priced there now uses that country's money.`, 'country-not-priceable');
  return fresh.length;
}

/* v226: the journal keeps the latest N moments; the Timeline says so when it is full. One number, read by the writer and the
   screen. v676bg raised it 350 -> 1000: at 350 his save was already full, so the next thing he did deleted his oldest memory.
   197 bytes an entry, so the extra 650 is about 128 KB raw and about 12 KB gzipped on a save that is 849 KB raw. */
export const JOURNAL_KEEP = 1000;
/* v676 - A REPAIR IS NOT A LIFE EVENT (parent ruling, 5 Dec 2026). The save repair wrote its own bookkeeping into the player's
   month feed, so a migration that corrected an accounting error read as a month that happened, with Cherish, Proud and Regret
   under it. A repair now tags itself (meta.repair) and recordJournal routes its words to the repair log instead of the journal,
   and the feed refuses any entry carrying the tag or one of the repair sentences a save already holds. The words are kept,
   once, for a surface of their own; they are not a page of his life. */
export const REPAIR_MARKERS = [
  'counted as finished without the step it needs',
  'count as money you owe',
  'A country in your record could not be priced',
  'left over from an older way of working it out',
  'Property values now follow',
  'A saved decision no longer matched your current life'
];
/* the maintenance lines a save already holds, which carry no tag because they were written before the tag existed */
export const REPAIR_PATTERNS = [
  /^Fixed .+ at .+ properly \(/,
  /^Patched .+ at .+ cheaply \(/,
  /^The rent on .+ is fixed at .+ for the rest of this lease/
];
export function isRepairEntry(e) {
  if (!e) return false;
  if (e.repair === true) return true;
  const t = String(e.text || '');
  if (REPAIR_MARKERS.some(m => t.includes(m))) return true;
  return REPAIR_PATTERNS.some(re => re.test(t));
}
/* v676 - A SAVE THAT ALREADY HOLDS A REPAIR'S SENTENCE IS CLEANED ONCE, ON LOAD. The repair used to write into the journal, so
   the month feed of every save written before this ruling still carries those sentences. They are lifted into the repair log
   and taken out of the journal, so no surface has to know the difference: the feed, the shelf and the counts all read a
   journal that holds pages and nothing else. */
export function sweepRepairEntries(S) {
  if (!S || !Array.isArray(S.journal)) return 0;
  const keep = [];
  let moved = 0;
  for (const e of S.journal) {
    if (isRepairEntry(e)) { noteRepair(S, e && e.text, String((e && e.text) || '').slice(0, 60)); moved++; }
    else keep.push(e);
  }
  if (moved) S.journal = keep;
  return moved;
}
/* v676c - A SHOP'S MONTHLY REMITTANCE IS NOT A MOMENT (parent ruling, 5 Dec 2026). Every branch abroad wrote one journal line a
   month naming what it sent home, and the feed offered Cherish, Proud and Regret under each. The line is business reporting:
   the shop's own Months list carries that month's net, and the month record now carries the remittance beside it. A save
   written before this rule still holds those lines, so the load lifts them out. */
const REMITTANCE_LINE = /(?: sent home [\u2212-]?[\d,]+ [A-Z]{3}: [\u2212-]?[\d,]+ [A-Z]{3} at [\d.]+ [A-Z]{3} to the [A-Z]{3}\.| lost [\u2212-]?[\d,]+ [A-Z]{3} this month \([\u2212-]?[\d,]+ [A-Z]{3} at [\d.]+ [A-Z]{3} to the [A-Z]{3}\)\.)$/;
export function isBusinessRemittance(e) {
  return !!(e && e.text && REMITTANCE_LINE.test(String(e.text)));
}
/* v676g - A REMITTANCE LINE THAT LEAVES THE JOURNAL LANDS ON ITS MONTH (parent ruling, 5 Dec 2026). The 26 lines lifted out
   of his feed are business reporting, and each one belongs to the branch-month it came from. The line carries the shop, the year,
   the month, the figure that reached the household, the shop's own figure and the rate between them; the month record becomes the
   only owner of that figure, so nothing prints twice and a second load finds no line left to move. A line with no month, or with
   no month on that branch to match, is left in place and named in the returned list rather than given an invented month. */
const REMIT_SENT_LINE = /^(.+?) sent home ([\u2212-]?[\d,]+) ([A-Z]{3}): ([\u2212-]?[\d,]+) ([A-Z]{3}) at ([\d.]+) ([A-Z]{3}) to the ([A-Z]{3})\.$/;
const REMIT_LOST_LINE = /^(.+?) lost ([\u2212-]?[\d,]+) ([A-Z]{3}) this month \(([\u2212-]?[\d,]+) ([A-Z]{3}) at ([\d.]+) ([A-Z]{3}) to the ([A-Z]{3})\)\.$/;
const remitNum = (s) => { const v = Number(String(s).replace(/[\u2212-]/g, '-').replace(/,/g, '')); return Number.isFinite(v) ? v : null; };
const countryForCurrency = (currency) => {
  for (const [id, c] of Object.entries(COUNTRIES)) if (c && c.currency === currency) return id;
  return null;
};
const sameShopName = (a, b) => String(a || '').split(' — ').join(', ').trim() === String(b || '').split(' — ').join(', ').trim();
export function backfillBusinessRemittances(S) {
  const out = { moved: 0, unmatched: [] };
  if (!S || !Array.isArray(S.journal) || !S.career || !Array.isArray(S.career.businesses)) return out;
  for (const e of S.journal) {
    if (!e || !e.text) continue;
    const text = String(e.text);
    const m = text.match(REMIT_SENT_LINE) || text.match(REMIT_LOST_LINE);
    if (!m) continue;
    /* the line names the currency of each figure: the first code after the amount that reached the household, the second after
       the shop's own amount, and the rate reads "EGP to the GBP". */
    const [, shopName, homeRaw, homeCode, bookRaw, bookCode, rateRaw] = m;
    const home = remitNum(homeRaw), book = remitNum(bookRaw), fx = Number(rateRaw);
    const homeCur = countryForCurrency(homeCode);
    const bookCur = countryForCurrency(bookCode);
    const biz = (S.career.businesses || []).find(b => b && !b.dead && sameShopName(b.name, shopName));
    const month = Number(e.month), year = Number(e.year);
    const record = biz && Number.isFinite(month) && month >= 1 && month <= 12 && Number.isFinite(year)
      ? (Array.isArray(biz.history) ? biz.history.find(h => h && Number(h.year) === year && Number(h.month) === month) : null)
      : null;
    if (!biz || !homeCur || !bookCur || home === null || book === null || !Number.isFinite(fx) || !record || record.remittance) {
      out.unmatched.push({ text, why: !biz ? 'no shop by that name' : !record ? 'no month on that branch' : record.remittance ? 'month already carries a money sent home' : 'line did not parse' });
      continue;
    }
    record.remittance = { home, book, bookCur, homeCur, fx };
    out.moved++;
  }
  return out;
}
export function sweepBusinessRemittances(S) {
  if (!S || !Array.isArray(S.journal)) return 0;
  const keep = (S.journal || []).filter(e => !isBusinessRemittance(e));
  const moved = (S.journal || []).length - keep.length;
  if (moved) S.journal = keep;
  return moved;
}
/* v676c - A BRANCH RENAMED BY ITS CITY STILL CARRIES ITS OLD COUNTRY NAME IN THE JOURNAL. The older spelling named a branch
   after the country ("Second shop United Kingdom") where the branch is named after its city today ("Second shop Edinburgh"),
   so his feed printed both names for the same shop. The stored lines take the current name; the rewrite only fires when the
   place in the line is the branch's own country name, so a line that names a real city is never touched. */
export function renameBranchesInJournal(S) {
  if (!S || !Array.isArray(S.journal) || !S.career || !Array.isArray(S.career.businesses)) return 0;
  let changed = 0;
  for (const b of S.career.businesses) {
    if (!b || b.dead || !b.isBranch || !b.name) continue;
    const m = String(b.name).match(/^(.*?)(?:,| — | - )(Second shop|Franchise outlet|Warehouse|Kiosk)\s+(.+)$/);
    if (!m) continue;
    const [, parent, word, city] = m;
    let countryName = '';
    try { countryName = getCountry(b.country || S.country).name; } catch (_) { countryName = ''; }
    if (!countryName || String(city).trim() === countryName) continue;
    const stale = [', ', ' — ', ' - '].map(sep => `${parent}${sep}${word} ${countryName}`);
    for (const e of S.journal) {
      if (!e || !e.text) continue;
      let text = String(e.text), hit = false;
      for (const s of stale) if (text.includes(s)) { text = text.split(s).join(b.name); hit = true; }
      if (hit) { e.text = text; changed++; }
    }
  }
  return changed;
}
/* v676f - ONE SPELLING FOR A BRANCH NAME (play tester, 5 Dec 2026). Two shops in his save are named with a comma before the branch
   type and one with an em dash, because the naming code changed and the older business kept the old spelling: his feed printed
   "Hawaa Specialty — Second shop Manchester" beside "Hawaa Specialty, Second shop Edinburgh". The comma is what the current naming
   code writes and what two of his three branches already hold, so it is the one spelling: a business whose name still carries the
   dash takes the comma, and the journal lines that name it take the new name with it. */
/* v676f - A STORED LINE THAT NAMED A COUNTRY WHERE THE CITY BELONGS (play tester, 5 Dec 2026). The old move template wrote
   "moved to another city in United Kingdom"; the sentence's one fact is that the person moved city, and the country adds nothing he
   did not already know. New lines name the city they moved to; a line already in a save drops the country phrase and keeps the reason. */
export function dropCountryFromMoveLines(S) {
  if (!S || !Array.isArray(S.journal)) return 0;
  let changed = 0;
  const re = / moved to another city in (?:the )?[A-Z][\p{L}.]*(?: [A-Z][\p{L}.]*)*,/u;
  for (const e of S.journal) {
    if (!e || !e.text) continue;
    const text = String(e.text);
    if (!re.test(text)) continue;
    e.text = text.replace(re, ' moved to another city,');
    changed++;
  }
  return changed;
}
export function normaliseBusinessNameSeparators(S) {
  if (!S || !S.career || !Array.isArray(S.career.businesses)) return 0;
  let changed = 0;
  for (const b of S.career.businesses) {
    if (!b || typeof b.name !== 'string' || !b.name.includes(' — ')) continue;
    const oldName = b.name;
    const newName = oldName.split(' — ').join(', ');
    b.name = newName;
    changed++;
    /* the month records carry their own copy of the name, so a Months row or a restatement cannot print the old spelling after the
       business itself has taken the comma. The name is the only thing this touches. */
    for (const h of (Array.isArray(b.history) ? b.history : [])) if (h && typeof h.name === 'string' && h.name.includes(oldName)) h.name = h.name.split(oldName).join(newName);
    for (const e of (S.journal || [])) if (e && e.text && String(e.text).includes(oldName)) e.text = String(e.text).split(oldName).join(newName);
    for (const r of (S.repairLog || [])) if (r && r.text && String(r.text).includes(oldName)) r.text = String(r.text).split(oldName).join(newName);
  }
  return changed;
}
/* v676dl - A PROPERTY NAME CARRIES NO EM DASH TO THE PLAYER. Names in an old save read "New Town Georgian Terrace — Victorian
   Bay-Window Terrace", the separator the game used when that home was bought; the business names were repaired to a comma and the
   property names were not, so the dash printed on the tenant card and in the journal. Same rule as the business repair: the name
   becomes a comma, and the copies that quote the old spelling move with it. w389 could not see it because the dash lives in save
   data, not in a source string. */
export function normalisePropertyNameSeparators(S) {
  if (!S || !S.housing || !Array.isArray(S.housing.properties)) return 0;
  let changed = 0;
  for (const prop of S.housing.properties) {
    if (!prop || typeof prop.name !== 'string' || !prop.name.includes(' — ')) continue;
    const oldName = prop.name;
    const newName = oldName.split(' — ').join(', ');
    prop.name = newName;
    changed++;
    for (const e of (S.journal || [])) if (e && e.text && String(e.text).includes(oldName)) e.text = String(e.text).split(oldName).join(newName);
    for (const r of (S.repairLog || [])) if (r && r.text && String(r.text).includes(oldName)) r.text = String(r.text).split(oldName).join(newName);
  }
  return changed;
}
/* v676dn - A NAME IS A NAME, WHEREVER THE GAME COMPOSED IT. The separator repair covered businesses and properties; people, cars,
   lands and inventory items keep their own name fields and nothing repaired them, which is a half-fix that looks done until a name
   lands in one of those four places. Same rule, same comma, one function for the four. */
export function normaliseOtherNameSeparators(S) {
  if (!S) return 0;
  const comma = (v) => (typeof v === 'string' && v.includes(' — ')) ? v.split(' — ').join(', ') : v;
  let changed = 0;
  const fix = (obj, key) => {
    if (!obj || typeof obj[key] !== 'string' || !obj[key].includes(' — ')) return;
    const oldName = obj[key];
    obj[key] = comma(oldName);
    changed++;
    /* the diary quotes the old spelling of a person's full name; it moves with the name */
    if (key === 'fullName') for (const e of (S.journal || [])) if (e && e.text && String(e.text).includes(oldName)) e.text = String(e.text).split(oldName).join(obj[key]);
  };
  for (const p of Object.values(S.people || {})) { fix(p, 'fullName'); fix(p, 'name'); fix(p, 'firstName'); fix(p, 'lastName'); }
  for (const c of (S.cars || [])) fix(c, 'name');
  for (const l of (S.housing && S.housing.lands) || []) fix(l, 'name');
  for (const it of (S.inventory || [])) fix(it, 'name');
  return changed;
}
/* v676dn - A DASH ALREADY IN THE DIARY IS A LINE THE PLAYER CAN STILL READ. The writers that emitted one are gone (no source
   string holds a dash any more: w389 passes on the whole source), but the lines they wrote are in the save and print as written.
   The repair converts the spaced dash to a comma, the same conversion the names get. Idempotent by construction: after one pass no
   spaced dash is left, so a second pass changes nothing and returns 0. */
export function normaliseJournalDashes(S) {
  if (!S) return 0;
  let changed = 0;
  const fix = (row) => {
    if (!row || typeof row.text !== 'string' || !row.text.includes(' — ')) return;
    row.text = row.text.split(' — ').join(', ');
    changed++;
  };
  for (const e of (S.journal || [])) fix(e);
  for (const r of (S.repairLog || [])) fix(r);
  return changed;
}
export function noteRepair(S, text, key = '', when = null) {
  if (!S || !text) return;
  const k = String(key || text).slice(0, 80);
  if (!Array.isArray(S.repairLog)) S.repairLog = [];
  if (S.repairLog.some(r => r && r.key === k)) return;
  /* v676e - THE LOG KEEPS THE DATE THE JOURNAL WOULD HAVE KEPT. A caller lifting a line out of the month feed passes the date
     that line would have carried (a journal entry has no month unless the pacing is monthly), so a chapter boundary read from
     the log buckets the same pages it bucketed when the line was a journal entry. */
  const year = when && when.year != null ? when.year : S.year;
  const month = when ? when.month : S.month;
  S.repairLog.unshift({ key: k, year, month, text: String(text).trim() });
  if (S.repairLog.length > 50) S.repairLog.length = 50;
}
export function recordJournal(S, text, category = 'life', meta = {}) {
  if (!S || !text) return;
  const clean = pronounizeJournal(S, String(text).trim());
  if (!clean) return;
  if ((meta && meta.repair) || S.__repairing === true) { noteRepair(S, clean, (meta && meta.repairKey) || ''); return; }
  /* Journal ids stay on the shared seq, as they always have: business
     and employee ids hash into market-shock and insurance rolls, so
     moving them moves takings. What journal volume must not move is
     the person counter (nextId), and it no longer does. A save from
     the brief journalSeq shape keeps its lines; new ids come from
     seq, above every suffix that save holds. */
  if (Number.isFinite(S.journalSeq)) delete S.journalSeq;
  S.journal.unshift({
    id: nextId(S, 'j'),
    turn: S.turn,
    year: S.year,
    month: S.pacing === 'monthly' ? S.month : null,
    age: S.player ? S.player.age : 0,
    category, // milestone | relationship | career | money | visa | health | world
    text: clean,
    ...meta
  });
  if (S.journal.length > JOURNAL_KEEP) S.journal.length = JOURNAL_KEEP;
}

/* v2.12 — journal reactions. A reaction is data on the entry itself
   (entry.reaction), so it survives save/load like the entry does. Only the
   three plain-word reactions exist; anything else is refused, never stored.
   Clicking the same reaction again clears it. */
export const JOURNAL_REACTIONS = ['Cherish', 'Proud', 'Regret'];

export function setJournalReaction(S, entryId, reaction) {
  if (!S || !Array.isArray(S.journal)) return { ok: false, msg: 'No journal to react to.' };
  if (!JOURNAL_REACTIONS.includes(reaction)) return { ok: false, msg: 'That is not a reaction you can leave here.' };
  const entry = S.journal.find(e => e && e.id === entryId);
  if (!entry) return { ok: false, msg: 'That journal moment is no longer there.' };
  if (entry.reaction === reaction) {
    delete entry.reaction;
    return { ok: true, msg: 'Reaction removed.' };
  }
  entry.reaction = reaction;
  return { ok: true, msg: `You marked this moment: ${reaction}.` };
}

/* One audited ledger line for ANY balance change. `account` names whose balance
   moved ('cash' | 'savings' | 'card' | 'bnpl' | 'loan' | 'gold' | 'fx'); `delta`
   is the change in that account's balance. Summing lines with account === 'cash'
   reconciles exactly to the cash movement — other accounts are audit, not cash. */
/* v676q - WHICH CASH ROWS ARE THE MONTH'S SETTLEMENT. The household statement is built from the settlement alone (pay, rent in,
   business books, housing, living, debt, support). The ledger also holds everything the player does in the open month and
   everything else that lands (zakat, a purchase, a tenant's deposit returned), stamped to the month it truly happened in. A row
   written INSIDE the settlement, and only there, carries settlement: true, so "the statement net equals the settlement rows
   for that month" is a check that can be made exactly. A held tenant deposit is one of those rows: it is posted inside the
   settlement with its own category, it keeps its own line on the slip, and it counts in the month's net cashflow (v676q). There is ONE writer: recordLedgerEntry reads settlementOpen, and
   settlementOpen is raised in ONE place, runSettlementLedger, which only economyEngine.settleHouseholdMonth calls. Nothing else
   may set the field. A row from before this change has no field, and settlementCashNet says "not known" for such a month. */
let settlementOpen = 0;
export function runSettlementLedger(fn) {
  settlementOpen += 1;
  try { return fn(); } finally { settlementOpen -= 1; }
}
/* the net of the cash rows the settlement wrote for a month, or null when none of that month's rows carry the tag
   (a save from before the tag, or a month whose rows have left the 400-row ledger): the caller must not compare then */
/* v676q - A HELD DEPOSIT IS PART OF THE MONTH'S CASH MOVEMENT, NOT OF ITS INCOME. The statement gives the deposit its own
   line, and P4 has it counted in the net cashflow: a month that held a 43,562 deposit moved 54,875, and reading the net off
   the settlement rows alone left 11,313 and a balancing line of -43,562 on the slip. The settlement's own row for a held
   deposit is therefore tagged with the rest of its rows (schema.recordLedgerEntry, category tenant_deposit), so the net is
   the sum of every row the settlement posted that month. A deposit the PLAYER causes, such as a refund returned to a tenant
   outside the settlement, is posted with settlementOpen at zero and is never tagged. */
export function settlementCashNet(S, month, year) {
  const rows = (S && Array.isArray(S.ledger) ? S.ledger : []).filter(r => r && r.account === 'cash' && r.settlement === true && r.month === month && r.year === year);
  if (!rows.length) return null;
  return Math.round(rows.reduce((n, r) => n + (Number(r.delta) || 0), 0) * 100) / 100;
}
export function recordLedgerEntry(S, delta, label, category = 'general', account = 'cash', balanceAfter = null) {
  if (!S || !Array.isArray(S.ledger)) return;
  const d = Math.round((Number(delta) || 0) * 100) / 100;
  if (d === 0) return;
  const cObj = getCountry(S.country);
  S.ledger.unshift({
    id: nextId(S, 'tx'),
    year: S.year,
    month: S.month,
    age: S.player ? S.player.age : 0,
    label: String(label || (d > 0 ? 'Income received' : 'Payment')),
    category,
    account,
    delta: d,
    balanceAfter: balanceAfter == null ? S.money.cash : balanceAfter,
    currency: cObj.currency,
    ...(settlementOpen > 0 && account === 'cash' && (category === 'monthly_settlement' || category === 'tenant_deposit') ? { settlement: true } : {})
  });
  /* v676y - THE CAP NO LONGER REWRITES A CLOSED MONTH. The ledger keeps the newest 400 lines, so its oldest months fall off;
     the money-in/out chart rebuilt a year's line from whatever was left, so a closed year's total fell month after month as its
     lines left the ledger. His 1996 line read out 738,756 EGP and the chart's Total out 3,980,444; one month later the same 1996
     line read out 533,146 and Total out 3,855,344, because the sixteen 1996-11 lines (in 374,743 / out 205,610) had been dropped
     and a new month had added 80,510 out to 1998. A dropped line's money is now kept in a stored month archive before it leaves,
     so a closed month's line is fixed and never recomputed from what the cap happens to hold. */
  if (S.ledger.length > LEDGER_KEEP) archiveLedgerEntries(S, S.ledger.splice(LEDGER_KEEP));
}

/* v805 - EVERYTHING WRITTEN SINCE THIS MARKER. The ledger is newest first and capped at LEDGER_KEEP lines, so its length is
   not a position: once it is full a new line pushes the oldest one off the end and the count never changes. A caller that
   wants the lines one piece of work wrote takes the newest line before the work as a marker, then reads what sits in front
   of it. Two faults this afternoon came from reading the ledger by a count taken before a write; this is the one place that
   answers "what did this write", and callers read it rather than doing the arithmetic themselves. */
export function ledgerMarker(S) {
  const led = (S && Array.isArray(S.ledger)) ? S.ledger : [];
  return led[0] || null;
}
/* The lines written after the marker, newest first. Empty when there is no marker to read from, which is the honest answer:
   the caller knows nothing was written in front of a line that is not there. */
export function ledgerSince(S, marker) {
  const led = (S && Array.isArray(S.ledger)) ? S.ledger : [];
  if (!marker) return led.slice();
  const at = led.indexOf(marker);
  return at >= 0 ? led.slice(0, at) : [];
}

/* How many lines the ledger keeps in front of him. */
export const LEDGER_KEEP = 400;
/* The money of the lines that left the ledger, one total per month and per currency: an entry keeps its own currency, so an
   archived month converts at the same rate the chart converts a live line. Only the lines the money-in/out chart counts are kept
   (cash-account, not a pure currency conversion); the business-revenue share of the month is kept beside them for the business
   chart. Nothing here is ever recomputed: a month is written once, as its lines leave. */
export function archiveLedgerEntries(S, entries) {
  if (!S || !Array.isArray(entries) || !entries.length) return;
  const a = (S.ledgerArchive && typeof S.ledgerArchive === 'object' && !Array.isArray(S.ledgerArchive)) ? S.ledgerArchive : (S.ledgerArchive = {});
  if (!a.months || typeof a.months !== 'object' || Array.isArray(a.months)) a.months = {};
  for (const e of entries) {
    if (!e || typeof e !== 'object') continue;
    if (e.category === 'fx') continue;
    if (!(e.account === 'cash' || !e.account)) continue;
    const y = Number(e.year) || 0;
    if (!y) continue;
    const m = Number(e.month) || 1;
    const key = String(y * 12 + (m - 1));
    const slot = (a.months[key] && typeof a.months[key] === 'object') ? a.months[key] : (a.months[key] = { year: y, month: m, byCurrency: {} });
    if (!slot.byCurrency || typeof slot.byCurrency !== 'object') slot.byCurrency = {};
    const cur = String(e.currency || '');
    const t = slot.byCurrency[cur] || (slot.byCurrency[cur] = { in: 0, out: 0, bizRevenue: 0 });
    const d = Number(e.delta) || 0;
    if (d > 0) { t.in += d; if (typeof e.label === 'string' && e.label.startsWith('Money taken in by the business: ')) t.bizRevenue += d; } else t.out += Math.abs(d);
  }
}

/* Move money in ANY account through the ledger — the only function allowed to
   assign S.money.savings (cash still goes through walletMove below). Returns
   the amount actually applied. */
export function moveBalance(S, account, delta, label, category = 'general') {
  if (!S) return 0;
  if (account === 'cash') {
    const before = S.money.cash;
    walletMove(S, delta, label, category);
    return Math.round((S.money.cash - before) * 100) / 100;
  }
  if (account === 'savings') {
    const d = Math.round((Number(delta) || 0) * 100) / 100;
    const before = Number(S.money.savings) || 0;
    let after = Math.round((before + d) * 100) / 100;
    if (after < 0) after = 0; // savings never goes negative; the shortfall is not applied
    S.money.savings = after;
    const applied = Math.round((after - before) * 100) / 100;
    recordLedgerEntry(S, applied, label, category, 'savings', after);
    return applied;
  }
  return 0;
}

/* Single canonical cash movement primitive — minors NEVER go into negative debt! */
export function walletMove(S, deltaLocal, label, category = 'general') {
  if (!S) return false;
  const delta = Math.round((Number(deltaLocal) || 0) * 100) / 100;
  if (delta === 0) return true;

  /* Invariant D1: Under-18 minors cannot accumulate negative adult cash debt */
  const isMinor = (S.player?.age ?? 0) < 18;
  const before = S.money.cash;
  let after = Math.round((before + delta) * 100) / 100;
  if (isMinor && after < 0) {
    after = 0;
  }
  S.money.cash = after;
  const actualDelta = Math.round((after - before) * 100) / 100;
  recordLedgerEntry(S, actualDelta, label, category, 'cash', after);
  return true;
}


/* ============================================================================
   THE MONEY LINE RULE (ruled 4 Dec 2026, after the money/journal audit).
   Money a player would notice gets ONE journal line that names the amount and
   says where it came from or went: an inheritance, a funeral contribution, an
   exit package, notice pay, a loan taken, a wedding gift, family help, a
   treatment bill, a sale, a fee, a settlement, a forgiven balance. Write it
   through moneyEvent, which moves the money and writes the sentence in the
   same call, so a new flow cannot do one without the other.
   It does NOT cover the ordinary running of a life: salary, living costs,
   housing, debt payments, business costs and tax. Those settle every month,
   they are already on the payslip, the Finance ledger and last month's
   summary, and a journal line for each of them every month is the spam w386
   exists to stop. The monthly settlement keeps its ledger rows and writes no
   journal line.
   ========================================================================== */
export function moneyEvent(S, deltaLocal, { reason = '', line = null, label = null, category = 'money', journalCategory = null } = {}) {
  if (!S) return false;
  const delta = Math.round((Number(deltaLocal) || 0) * 100) / 100;
  if (delta === 0) return false;
  const money = formatMoney(Math.abs(Math.round(delta)), S.country);
  let text = typeof line === 'function' ? String(line(money) || '') : String(line || '');
  if (!text) text = `${delta > 0 ? 'You received' : 'You paid'} ${money}${reason ? ' ' + reason : ''}.`;
  /* A money line that does not carry its figure is not a money line: the guard
     appends the amount rather than let a silent sentence through. */
  if (!text.includes(money)) text = `${text} The amount was ${money}.`;
  walletMove(S, delta, label || text, category);
  recordJournal(S, text, journalCategory || category);
  /* the entry keeps the figure it moved, so a test can prove no money line is
     written without one (and the diary can sort by it if it ever wants to) */
  const entry = Array.isArray(S.journal) ? S.journal[0] : null;
  if (entry && typeof entry === 'object') entry.moneyAmount = delta;
  return true;
}

/* ONE OWNER OF NET WORTH. netWorthLines is the list of named things the figure is made of, each keyed by a stable id (a home, a plot
   or a company by its own id, never by its name) and valued in whole local currency units; computeNetWorthLocal is exactly their
   sum, so a breakdown printed from these lines equals the header to the unit by construction. */
/* ONE NAMING RULE FOR A COMPANY AND A SHOP INSIDE IT. The company prints its own name; a branch prints
   "<parent> - <city>", the same separator every time. A branch is named "<parent>, <type> <city>" and the
   older spelling used a dash, so the tail is stripped rather than the name being rewritten anywhere. */
const BRANCH_NAME_WORDS = ['Second shop', 'Franchise outlet', 'Warehouse', 'Kiosk', 'Shop', 'Branch'];
/* A branch is stored as "<parent>, <type> <city>". An older build stored a dash between the parent and the type; that spelling is
   rewritten to the comma form, once, so every reader of the name sees one shape. */
export function branchNameCommaForm(name) {
  const text = String(name == null ? '' : name);
  const words = BRANCH_NAME_WORDS.map(w => w.replace(/ /g, '\\s+')).join('|');
  const m = text.match(new RegExp('^(.*?)\\s+[' + String.fromCharCode(0x2014, 0x2013) + '-]\\s+((?:' + words + ')\\b.*)$', 'i'));
  return m && m[1].trim() ? m[1].trim() + ', ' + m[2] : text;
}
export function businessLineLabel(biz) {
  const name = String(biz && biz.name || '').trim() || 'A company';
  if (!biz || !biz.isBranch) return name;
  const words = BRANCH_NAME_WORDS.map(w => w.replace(/ /g, '\\s+')).join('|');
  const m = name.match(new RegExp('^(.*?)(?:\\s*,\\s*|\\s+[\u2014\u2013-]\\s+)(?:' + words + ')\\b(.*)$', 'i'));
  if (!m) return name;
  const parent = m[1].trim();
  const city = String(biz.city || m[2] || '').trim();
  if (!parent) return name;
  return city ? parent + ' - ' + city : parent;
}

/* ONE FIGURE FOR WHAT HIS SHARE OF A COMPANY IS WORTH. The company line of the net-worth list and every sentence that says
   "you own N%" read this, so a stake named in a journal line equals the net-worth line to the unit. Whole household units. */
/* v767 - NET WORTH CARRIES WHAT THE SHOP IS WORTH ON THE BOOKS, NOT WHAT A BUYER WOULD PAY FOR IT. The capitalised earnings multiple is a
   sale price and lives on the card until the shop is actually sold; counting it here put 2.8 years of profit into his score on top of the
   cash that same profit had already paid him. See companyBookValue in businessValuation.js. */
export function companyStakeWorth(S, biz) {
  return convertCurrency(ownedCompanyNetValue(biz, companyBookValue(S, biz)), biz.figuresCurrency || biz.country || S.country, S.country, S.year);
}
/* What a receivable is COUNTED at in net worth, in household money. A personal loan counts at face value; a former tenant's rent
   debt counts up to the debtor's own savings, which is all that can ever be collected from them. */
export function receivableCountedLocal(S, r) {
  const face = Math.max(0, Math.round(Number(r && r.balance) || 0));
  if (!String((r && r.id) || '').startsWith('receivable_prop_')) return face;
  const p = S.people && S.people[r.personId];
  /* A RENT DEBT WITH NO BORROWER ON THE BOOKS COUNTS AT NOTHING. It used to count at face, which put money in net worth that
     nothing can collect: the whole point of this rule is that a rent debt is worth what the debtor actually holds. */
  if (!p) return 0;
  /* v676df - A LIVE TENANCY'S ARREARS COUNT AT NOTHING, WHICH IS THE RULE NET WORTH ALREADY APPLIES. netWorthLines skips a debt
     whose tenancy is still running, but this reader answered at face value, so a writer that asked what the debt was worth (the
     write-off line) told the player his net worth fell by money that was never counted. The rule lives here now, once. */
  { const prop = (S.housing?.properties || []).find(x => x && x.id === r.propId);
    if (prop && prop.landlord && prop.landlord.tenant && prop.landlord.tenant.personId === r.personId) return 0; }
  const native = Math.max(0, Number(p.career && p.career.savingsLocal) || 0);
  const available = Math.max(0, Math.floor(convertCurrency(native, p.residenceCountry || S.country, r.country || S.country, S.year)));
  return Math.min(face, available);
}
/* v676o - HELD HOUSEHOLD STATEMENTS: THE SHAPE, AND THE REPAIR ON LOAD.
   S.money.householdStatements holds one record per closed month, the figures the slip printed. A save from before this has
   no array; one that was hand-edited or damaged can hold anything. The repair makes a missing or non-array value an empty
   array and touches nothing else: entries are never deleted on load, and every reader goes through isHeldStatement, so a
   malformed entry is skipped rather than allowed to break a screen. */
export function isHeldStatement(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
  if (!Number.isInteger(x.month) || x.month < 1 || x.month > 12 || !Number.isInteger(x.year) || typeof x.country !== 'string') return false;
  if (x.nothingSettled === true) return true;
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const rows = (a) => Array.isArray(a) && a.every(l => l && typeof l === 'object' && num(l.amount));
  if (!rows(x.incomeLines)) return false;
  const h = x.household;
  if (!h || typeof h !== 'object' || !num(h.hh) || !num(h.baseHousehold) || !rows(h.shape)) return false;
  const b = x.businesses;
  if (b != null && (typeof b !== 'object' || !num(b.total) || !rows(b.lines) || (b.other != null && (typeof b.other !== 'object' || !num(b.other.amount))))) return false;
  if (x.outside != null && !(Array.isArray(x.outside) && x.outside.every(i => i && typeof i === 'object'
    && typeof i.label === 'string' && num(i.amount) && (i.count == null || (Number.isInteger(i.count) && i.count > 0))))) return false;
  if (x.housingLines != null && !rows(x.housingLines)) return false;
  if (!Array.isArray(x.feeCharges)) return false;
  return num(x.incomeTotal) && num(x.depositHeld) && num(x.serviceCharge) && num(x.remainder) && num(x.netTotal);
}
export function repairHouseholdStatements(S) {
  if (!S || !S.money || typeof S.money !== 'object') return;
  if (!Array.isArray(S.money.householdStatements)) S.money.householdStatements = [];
  if (!Number.isFinite(S.money.householdStatementFailures)) S.money.householdStatementFailures = 0;
}

/* What is still owed on a home loan today: the principal, not the sum of
   every future instalment (which includes interest not yet accrued).
   installmentRemaining is that instalment sum; installmentMarkupShare is
   the unaccrued-interest share of it, recorded at purchase. */
export function propertyDebtPrincipalLocal(prop) {
  const total = Math.max(0, Number(prop?.installmentRemaining) || 0);
  const share = Math.min(0.9, Math.max(0, Number(prop?.installmentMarkupShare) || 0));
  return Math.round(total * (1 - share));
}
export function propertyInstalmentsTotalLocal(prop) {
  return Math.max(0, Math.round(Number(prop?.installmentRemaining) || 0));
}
export function netWorthLines(S) {
  const lines = [];
  if (!S) return lines;
  const put = (id, label, amount) => { const v = Math.round(Number(amount) || 0); if (v !== 0) lines.push({ id, label, value: v }); };
  put('cash', 'Cash', Number(S.money.cash) || 0);
  put('savings', 'Savings', Number(S.money.savings) || 0);
  put('islamicSavings', 'Profit-share savings', Number(S.money.islamic?.savingsBalance) || 0); /* Weak31-A */
  put('deposit', 'Rental contract deposit held', playerDepositValue(S));
  put('rentArrears', 'Rent you owe', -Math.max(0,Number(S.housing?.playerLease?.rentArrears)||0));
  /* P4 - A FORMER TENANT'S RENT DEBT IS COUNTED UP TO WHAT THEY ACTUALLY HOLD. Collection is already capped by the borrower's own
     savings (settlePersonalReceivable pays no more than they have), so counting the full face value put money in net worth that
     could never arrive: a jobless tenant owing 532,394 added 532,394 to his net worth. A rent debt (a receivable_prop_* record)
     counts min(balance, the debtor's savings); a personal loan still counts at face value, and the deceased write-off is unchanged. */
  /* A LIVE TENANCY'S ARREARS ARE NOT COUNTED IN NET WORTH. The debt is real and it is on the tenant's card, but counting it here
     the month the arrears move onto a receivable would lift his net worth by the whole balance with no line saying so: on his save
     that is about 934,000 EGP on the first month played. It enters net worth when the tenancy ends and the debt becomes a claim
     against a person, which is the rule that was already there. */
  { const live = (r) => !!r.propId && (S.housing?.properties||[]).some(p=>p.id===r.propId&&p.landlord?.tenant?.personId===r.personId);
    let owed = 0; for(const r of S.money.personalReceivables||[])if(r.status==='open'&&S.people[r.personId]?.alive&&!live(r))owed+=receivableCountedLocal(S,r); put('receivables','Money people owe you',owed); }
  const circle=S.gamiya;if(circle?.active&&Number.isFinite(circle.paidTotal))put('gamiya',circle.receivedPot?'Gam\'iya still to pay':'Gam\'iya paid in',circle.receivedPot?-(Math.max(0,circle.totalMonths-circle.currentMonth)*circle.monthlyContribution+(circle.arrears||0)):circle.paidTotal);
  const pen=S.career?.market?.pension;if(pen)put('pension','Pension',Math.max(0,Number(pen.pot)||0)+Math.max(0,Number(pen.paidOut?.remaining)||0));
  put('certificates', 'Certificates', (S.money.certificates || []).reduce((n, cd) => n + (Number(cd.principal) || 0), 0));
  put('investments', 'Investments', (S.investments || []).reduce((n, inv) => n + Math.max(0, Number(inv.valueLocal) || 0), 0));
  if ((S.money.goldGrams21k || 0) > 0) {
    /* v2.9 B10: value gold at the LIVE price — the same computation
       tickMegaSystemsMonthly uses for S.money._lastGoldUnitPrice — so a
       child on the yearly path (which never sets the cache) is valued at
       its real value before their first monthly tick. The cache survives
       only as a fallback for a state whose country/year can't price. */
    const liveGold = goldPricePerGram(S.country, S.year, 21);
    const unitPrice = (Number.isFinite(liveGold) && liveGold > 0)
      ? liveGold
      : Number(S.money._lastGoldUnitPrice || 0);
    /* The grams are named, so gold that arrived as a shabka is itemised in
       net worth instead of lifting the total with no line saying why. */
    put('gold', `Gold, ${S.money.goldGrams21k}g of 21K`, unitPrice * S.money.goldGrams21k);
  }
  if (S.legal.blockedAccount) {
    const a=S.legal.blockedAccount;put('blockedAccount','Blocked account',convertCurrency(Number(a.balanceLocal)||0,a.country||S.country,S.country,S.year));
  }
  for (const prop of S.housing.properties) {
    /* GAME DESIGN: the unaccrued mark-up of an instalment plan is a future cost paid through the instalments, not a debt today. installmentMarkupShare (set at purchase, 0 on old saves) is its share of the remaining balance. */
    const propValue = Number(prop.valueInPlayerMoney) > 0 ? Number(prop.valueInPlayerMoney)
      : Math.max(0, convertCurrency(Number(prop.nativeValue) || 0, prop.country || S.country, S.country, S.year));
    /* Weak21-D/Weak24-C: rolled-up equity-release debt is owed against
       the property, including a named unit inside a building; the
       sale quote and the estate read this same line. */
    /* Weak27-C: a shared-ownership home counts only the share owned;
       the association's share is not the player's equity. */
    const sharedShare = prop.sharedOwnership ? Math.max(0, Math.min(100, Number(prop.sharedOwnership.sharePct) || 0)) / 100 : 1;
    const equity = Math.round(propValue * sharedShare) - propertyDebtPrincipalLocal(prop)
      - Math.max(0, Number(prop.equityRelease?.balance) || 0)
      - (Array.isArray(prop.units) ? prop.units.reduce((n, u) => n + Math.max(0, Number(u?.equityRelease?.balance) || 0), 0) : 0);
    put('home:' + prop.id, prop.name || 'A home', equity);
  }
  for (const land of (S.housing.lands || [])) {
    put('land:' + land.id, land.name || 'A plot', Math.max(0, landValueNow(S, land)));
  }
  /* ONE LINE PER CAR, keyed 'car:<id>' like 'home:<id>' and 'land:<id>', each rounded once. A single 'cars' line rounded the
     sum of every car, so a reader that selects a car by id (the death page estate) could not, and would have had to value the
     cars itself. A car's id is its own; a duplicate id (two gifts in one year share 'car_gift_<year>') takes its position. */
  { const seenCar = new Set(); (S.cars || []).forEach((car, i) => { let id = 'car:' + (car.id != null ? car.id : i); if (seenCar.has(id)) id += '#' + i; seenCar.add(id); put(id, car.name || 'A car', carValueInPlayerMoney(S, car)); }); }
  put('collectibles', 'Collectibles', (S.inventory || []).reduce((n, item) => n + (item.appreciates ? Math.max(0, Number(item.valueLocal) || 0) : 0), 0));
  /* Weak35-A: each luxury asset is named like a home or a car,
     at the value luxuryOwnership (the one owner) stores on the
     record, less its arrears. A yacht in the estate is the sale
     of the yacht, never silent cash. */
  for (const a of (S.luxury?.assets || [])) {
    if (!a || !LUXURY_TIER_BY_ID[a.tierId]) continue;
    put('luxury:' + a.id, a.name || 'A luxury asset',
      Math.round(Number(a.valueLocal) || 0) - Math.max(0, Math.round(Number(a.arrearsLocal) || 0)));
  }
  /* Weak28-A: the catalogue of works, granted patents, trademarks and
     live licences is an estate asset like a home or a car. The values
     are stored on the records by intellectualProperty (the one owner
     of the pricing), so this list sums them and never reprices. */
  { const ip = S.ip || {}; const ipValue = ['works', 'patents', 'trademarks'].reduce((n, k) =>
      n + (Array.isArray(ip[k]) ? ip[k] : []).reduce((m, r) => m + Math.max(0, Number(r?.valueLocal) || 0), 0), 0)
      + Math.max(0, Number(ip.licenceValueLocal) || 0);
    put('ipCatalogue', 'Catalogue of works and rights', ipValue); }
  /* Weak33-D: vested shares held (private ones at a modelled half
     for illiquidity), the share-plan balance, employee-trust money
     still owed and the cooperative share at par. The stored figure
     is priced by equityOwnership, the one owner; unvested equity
     and unexercised options count for nothing, they are not yet
     the player's. */
  put('equityOwnership', 'Employee shares, share plan and ownership forms',
    Math.max(0, Math.round(Number(S.equityOwnership?.valueLocal) || 0)));
  /* Weak34-B: the motorcycle and the classic car are estate assets
     named like a car, at the market value vehiclesCommute (the one
     owner) stores on the record; the agreed value insures the
     classic, it is not counted. A cycle-to-work bicycle counts
     only once ownership has transferred, and a season-ticket loan
     still owed is a debt. A company car is the employer's and
     counts for nothing here. */
  { const vc = S.vehiclesCommute || {};
    const conv = (v, country) => Math.max(0, Math.round(convertCurrency(
      Math.max(0, Number(v) || 0), country || S.country, S.country, S.year)));
    if (vc.motorcycle?.name)
      put('motorcycle:' + (vc.motorcycle.id || 'moto'), `Motorcycle: ${vc.motorcycle.name}`,
        conv(vc.motorcycle.valueLocal, vc.motorcycle.country));
    if (vc.classic?.name)
      put('classic:' + (vc.classic.id || 'classic'), `Classic car: ${vc.classic.name}`,
        conv(vc.classic.marketValueLocal, vc.classic.country));
    if (vc.cycleScheme?.owned)
      put('cycleBike', 'Bicycle from the cycle-to-work scheme',
        conv(vc.cycleScheme.valueLocal, vc.cycleScheme.country));
    if (vc.seasonLoan?.balanceLocal > 0)
      put('seasonLoan', 'Season-ticket loan still owed',
        -conv(vc.seasonLoan.balanceLocal, vc.seasonLoan.country)); }
  /* P4 item 4 - MONEY HELD FOR A TENANT IS NOT THE PLAYER'S. The deposit sits in cash, so without this line net worth counted it as
     his own; the liability makes the cash and the debt cancel, and it leaves when the deposit is returned or kept. */
  { let heldDeposits = 0; for (const prop of (S.housing?.properties || []).flatMap(x => x?.units?.length ? x.units : [x])) { const Ld = prop && prop.landlord; const dep = Ld && Ld.deposit; if (dep && dep.held && Number(dep.amountLocal) > 0) heldDeposits += Number(dep.amountLocal); /* amountLocal is already in the player's currency (findTenant converts it at signing): converting it again counted a UK deposit at the pound rate twice */ } put('tenantDeposits', 'Tenant deposits you hold', -Math.round(heldDeposits)); }
  put('loans', 'Loans owed', -S.money.loans.reduce((n, loan) => n + Math.max(0, Number(loan.balance) || 0), 0));
  /* Weak31-B: a deferred care charge is owed against the home; this
     one negative line is how net worth and the estate deduct it
     once (careFunding owns the balance, this only reads it). */
  put('careDeferred', 'Deferred care charge on your home', -Math.max(0, Math.round(Number(S.careFunding?.deferred?.balance) || 0)));
  /* Weak30-A: family money is real money in net worth — what kin owe you
     (including a guarantee recovery claim) counts for you, what you owe kin
     or their estate counts against you, each converted from the money the
     balance is counted in. A guarantee not yet called is a risk, not a
     balance, so it is named on the Finance card and not counted here. */
  { const fm = S.money.familyMoney || {};
    let toYou = 0, youOwe = 0;
    for (const l of fm.loans || []) {
      if (!l || l.status === 'closed') continue;
      const v = Math.round(convertCurrency(Math.max(0, Number(l.balance) || 0), l.country || S.country, S.country, S.year));
      if (l.direction === 'owed_to_player') toYou += v; else youOwe += v;
    }
    put('familyOwedToYou', 'Family money owed to you', toYou);
    put('familyYouOwe', 'Family money you owe', -youOwe); }
  /* The stake you own in the family company (service shares or inheritance) is yours; siblings' and parents' stakes are not, so nothing is counted twice. */
  { const ff = S.familyFortune; if (ff && ff.own && ff.company && !ff.company.sold) put('familyStake', 'Family company stake', Math.max(0, Math.round(convertCurrency((Number(ff.companyLocal) || 0) * (Number(ff.own.player) || 0) / 100, ff.currency || S.homeCountry || S.country, S.country, S.year)))); }
  const businesses = S.career?.businesses?.length ? S.career.businesses : S.career?.business ? [S.career.business] : [];
  const seenBusinesses = new Set();
  for (const biz of businesses) {
    if (!biz || seenBusinesses.has(biz.id)) continue;
    seenBusinesses.add(biz.id);
    /* v624 - S goes in: a construction company is valued on its gear, brand, goodwill and its own account, the same parts its card and every sale read, so money moved into it is still his money. */
    put('company:' + biz.id, businessLineLabel(biz), companyStakeWorth(S, biz));
  }
  for(const t of S.companyTrusts||[]){if(t.status!=='active')continue;const fraction=t.beneficiaries.filter(x=>x.personId==='player').reduce((n,x)=>n+x.fraction,0);put('trust:' + (t.id || t.company?.id), (t.company && t.company.name) || 'A company trust', convertCurrency((ownedCompanyNetValue(t.company,companyBookValue(S,t.company))+t.cash-(t.estateDebt||0))*fraction,t.currency,S.country,S.year)); /* v767 - a trust holding a company carries that company at its books, the same as the stake he holds himself: the sale multiple is what a buyer would pay, and it is not counted until the company is sold. */}
  { let owed = 0; for(const order of S.marriage?.divorceOrders||[])if(order.payer==='player')owed+=convertCurrency(Math.max(0,order.arrears||0),order.country,S.country,S.year); put('divorceArrears','Divorce payments you owe',-owed); }
  put('creditCards', 'Credit cards', -(S.creditCards || []).reduce((n, cc) => n + Math.max(0, Math.round(convertCurrency(Number(cc.balance) || 0, cc.country || S.country, S.country, S.year))), 0));
  { let mahr = 0; for (const c of S.marriage?.couples || []) { if (c.stage === 'married' && (c.partners || []).includes('player') && S.player.gender === 'm') mahr += Math.max(0, (Number(c.money?.mahrDeferred) || 0) - (Number(c.money?.mahrDeferredPaid) || 0)); } put('mahrDeferred', 'Deferred mahr you owe', -mahr); }
  { let arrears = 0; for (const biz of (S.career?.businesses || [])) { if (biz.dead) continue; const book = biz.figuresCurrency || biz.country || S.country; arrears += Math.max(0, Math.round(convertCurrency(Math.max(0, Number(biz.tech?.arrears) || 0) + Math.max(0, Number(biz.enterprise?.arrears) || 0), book, S.country, S.year))); } put('businessArrears', 'Business bills unpaid', -arrears); }
  put('instalments', 'Buy-now-pay-later', -(S.bnplPlans || []).reduce((n, plan) => n + Math.max(0, Math.round(convertCurrency(Number(plan.balanceRemaining??plan.monthlyPay*plan.monthsLeft)||0, plan.country || S.country, S.country, S.year))), 0));
  /* Weak29-D: rent-to-own still owed is debt; a pawned item counts
     only for the share over loan plus interest to collect it. */
  /* Weak32-A: a holiday-club week counts at its modelled resale
     figure less maintenance arrears (the burden is the fees, the
     asset near worthless, and an heir inherits both), a leisure
     home at its depreciated value less fee arrears, and a lodger's
     deposit as money held for someone else. homeLeisure owns the
     pricing; this reads the same stored records and table. */
  { const hl = S.homeLeisure || {};
    const tsValue = (Array.isArray(hl.timeshares) ? hl.timeshares : []).reduce((n, t) => {
      const held = Math.max(0, (Number(S.year) || 0) - (Number(t.boughtYear) || 0));
      const resale = Math.max(Math.round((Number(t.priceLocal) || 0) * 0.01),
        Math.round((Number(t.priceLocal) || 0) * homeLeisureProfile(t.country || S.country).ts.resalePct * Math.pow(0.98, held)));
      return n + resale - Math.max(0, Math.round(Number(t.arrearsLocal) || 0));
    }, 0);
    put('leisure:timeshare', 'Holiday-club week, resale value less arrears', tsValue);
    if (hl.leisureHome) put('leisure:home', hl.leisureHome.kind === 'boat' ? 'Houseboat leisure home' : 'Caravan leisure home',
      Math.round(Number(hl.leisureHome.valueLocal) || 0) - Math.max(0, Math.round(Number(hl.leisureHome.arrearsLocal) || 0)));
    if (hl.lodger) put('lodgerDeposit', 'Lodger deposit held', -Math.max(0, Math.round(Number(hl.lodger.depositLocal) || 0))); }
  /* Weak33-A: the player's own junior savings count at balance
     (locked until 18, but theirs); a child's account is the
     child's money and is never counted as the parent's. */
  /* Weak37-C: wraparound, club and truancy arrears are money
     owed, counted once here. */
  { const due = Math.max(0, Math.round(Number(S.schoolYouth?.arrearsLocal) || 0));
    if (due > 0) put('schoolYouthArrears', 'School and youth arrears owed', -due); }
  { const jr = S.youthPathways?.junior?.player;
    if (jr) put('juniorSavings', 'Junior savings, locked until 18',
      Math.max(0, Math.round(convertCurrency(Number(jr.balanceLocal) || 0, jr.country || S.country, S.country, S.year)))); }
  /* Weak33-C: a standing late-protection penalty, repayment order
     or enforcement bill is money owed; the retrofit and planning
     uplift already sits in the home's own value, counted once. */
  { const hr = S.homeRetrofit || {};
    const due = Math.max(0, Math.round(Number(hr.penaltyDueLocal) || 0));
    if (due > 0) put('retrofitPenaltyDue', 'Deposit, licence and planning penalties owed', -due); }
  put('rentToOwn', 'Rent-to-own still owed', -(S.money.rentToOwnPlans || []).reduce((n, p) => n + Math.max(0, Math.round(convertCurrency(Number(p.balanceRemaining) || 0, p.country || S.country, S.country, S.year))), 0));
  put('pawnEquity', 'Pawned items, your share', (S.money.pawnTickets || []).reduce((n, t) => { const held = Math.max(1, Math.min(3, (S.year * 12 + S.month) - (Number(t.startAbs) || 0))); const equity = Math.max(0, (Number(t.valueLocal) || 0) - (Number(t.loanLocal) || 0) - (Number(t.monthlyInterestLocal) || 0) * held); return n + Math.round(convertCurrency(equity, t.country || S.country, S.country, S.year)); }, 0));
  return lines;
}

/* P4 - NET WORTH, BY COMPONENT. Every line netWorthLines produces is assigned to exactly one named component, so the components add
   up to the figure the game reports by construction: if they did not, this block would be wrong, not the net worth. "Owed to you"
   is its own line, because a debt someone owes him is not spendable cash; a gam'iya still to pay is named on the liabilities side. */
export const NET_WORTH_COMPONENTS = [
  { id: 'cash', label: 'Cash' },
  { id: 'savings', label: 'Savings' },
  { id: 'companies', label: 'Companies' },
  { id: 'property', label: 'Property' },
  { id: 'owedToYou', label: 'Owed to you' },
  { id: 'debt', label: 'Debt' },
  { id: 'gamiya', label: "Gam'iya still to pay" },
  { id: 'everythingElse', label: 'Everything else' }
];
export function netWorthComponentOf(id) {
  const key = String(id == null ? '' : id);
  if (key === 'cash' || key === 'blockedAccount') return 'cash';
  if (key === 'savings' || key === 'islamicSavings' || key === 'pension' || key === 'certificates' || key === 'investments' || key === 'gold' || key === 'equityOwnership') return 'savings'; /* Weak33-D */
  if (key === 'receivables') return 'owedToYou';
  if (key === 'gamiya') return 'gamiya';
  if (key === 'loans' || key === 'creditCards' || key === 'instalments' || key === 'rentToOwn' || key === 'rentArrears' || key === 'divorceArrears' || key === 'tenantDeposits' || key === 'mahrDeferred' || key === 'businessArrears' || key === 'seasonLoan') return 'debt'; /* Weak34-B */
  if (key === 'deposit' || key === 'collectibles' || key === 'cycleBike' || key.startsWith('home:') || key.startsWith('land:') || key.startsWith('car:') || key.startsWith('leisure:') || key.startsWith('motorcycle:') || key.startsWith('classic:') || key.startsWith('luxury:')) return 'property'; /* Weak34-B, Weak35-A */
  if (key === 'familyStake' || key.startsWith('company:') || key.startsWith('trust:')) return 'companies';
  return 'everythingElse';
}
export function netWorthComponents(S) {
  const totals = Object.fromEntries(NET_WORTH_COMPONENTS.map(c => [c.id, 0]));
  for (const l of netWorthLines(S)) {
    let k = netWorthComponentOf(l.id);
    /* Money he has already paid into a circle is his; money still to pay is the debt, and it is named. */
    if (l.id === 'gamiya' && l.value > 0) k = 'savings';
    totals[k] += l.value;
  }
  return NET_WORTH_COMPONENTS.map(c => ({ ...c, value: totals[c.id] }));
}
export function computeNetWorthLocal(S) {
  return netWorthLines(S).reduce((n, l) => n + l.value, 0);
}

/* v676y - ONE BREAKDOWN OF THE CHANGE IN NET WORTH, read by both blocks that print it.
   The monthly statement and the finance tab each built the change themselves from S.netWorthLastMonth: the statement summed
   the stored lines by component, the finance tab listed single lines and folded everything under a readability floor into one
   "Everything else" row. The stored baseline and the current lines were the same in both, so no figure was wrong, but the two
   blocks named different numbers for the same company and the same debt. On his save: the statement printed Companies -24,839
   and Debt +24,298, the finance tab printed Hawaa Specialty -26,645 and Loans owed +19,990, and the branch's +1,806 and the
   tenant deposits' +4,308 sat in "Everything else" (+6,182). -26,645 + 1,806 = -24,839 and 19,990 + 4,308 = 24,298, but a reader
   could not add one block up to the other.
   Now there is one breakdown. Each component of the change carries the named lines that moved inside it, and a line below the
   floor is left out of the list, never out of its component's total. The statement prints the components; the finance tab prints
   the components with their lines under them. Two blocks, one set of figures. */
export function netWorthChangeBreakdown(S, { floor = 0 } = {}) {
  const comps = netWorthComponents(S);
  const totalNow = comps.reduce((n, c) => n + c.value, 0);
  const rec = S && S.netWorthLastMonth;
  if (!rec || !rec.lines || typeof rec.lines !== 'object') return { since: null, components: [], lines: [], total: 0, totalNow, prevTotal: totalNow };
  /* a positive gam'iya line is money already paid in, which the components count as savings (netWorthComponents does the same) */
  const compOf = (id, v) => (id === 'gamiya' && Number(v) > 0) ? 'savings' : netWorthComponentOf(id);
  const prev = {};
  for (const [id, v] of Object.entries(rec.lines)) { const k = compOf(id, v); prev[k] = (prev[k] || 0) + (Number(v) || 0); }
  const prevTotal = Object.values(prev).reduce((n, v) => n + v, 0);
  const nowLines = netWorthLines(S);
  const nowById = Object.fromEntries(nowLines.map(l => [l.id, l]));
  const lines = [...new Set([...Object.keys(rec.lines), ...nowLines.map(l => l.id)])]
    .map(id => ({
      id,
      component: compOf(id, nowById[id] ? nowById[id].value : (rec.lines[id] || 0)),
      label: (nowById[id] && nowById[id].label) || (rec.labels && rec.labels[id]) || id,
      d: (nowById[id] ? nowById[id].value : 0) - (Number(rec.lines[id]) || 0)
    }))
    .filter(l => l.d !== 0);
  const components = comps.map(c => {
    const inside = lines.filter(l => l.component === c.id).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    return {
      id: c.id,
      label: c.label,
      value: c.value,
      d: c.value - (prev[c.id] || 0),
      lines: inside.filter(l => Math.abs(l.d) >= floor),
      hiddenLines: inside.filter(l => Math.abs(l.d) < floor)
    };
  }).filter(c => c.d !== 0).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  return {
    since: { year: Number(rec.year) || 0, month: Number(rec.month) || 0 },
    components,
    lines,
    total: components.reduce((n, c) => n + c.d, 0),
    totalNow,
    prevTotal
  };
}

/* ============================================================================
   ONE COUPLE RECORD — the single source of truth for courtship, engagement,
   wedding, residence, mahr and divorce. Every other marriage view
   (S.marriage.status / .engagement / .contracts[], S.relations.*Ids) is
   derived from couples[] by syncCoupleToLegacy() and must never be written
   directly by engine code.
   ========================================================================== */

const COUPLE_STAGE_UNIONS = new Set(['dating', 'engagement', 'cohabitation']);
const COUPLE_OWN_PATH_UNIONS = new Set(['remarriage_divorce', 'remarriage_widowhood', 'polygamy']);

function eraBandForYear(year) {
  const y = Number(year) || 2026;
  if (y < 1970) return '1960s';
  if (y < 1980) return '1970s';
  if (y < 1990) return '1980s';
  if (y < 2000) return '1990s';
  if (y < 2010) return '2000s';
  if (y < 2020) return '2010s';
  return '2020s';
}

/* Read a recognised-unions list out of a marriage profile, whatever shape the
   profile is in: the flat table's `recognizedUnions` array, the 7875 leaf
   shape `legal.recognizedUnions.v`, or an era override. Returns null when the
   profile carries no list at all (the data worker is still filling it). */
export function readRecognizedUnions(profile, year) {
  if (!profile || typeof profile !== 'object') return null;
  if (Array.isArray(profile.recognizedUnions)) return profile.recognizedUnions;
  const leaf = profile.legal && profile.legal.recognizedUnions;
  if (Array.isArray(leaf)) return leaf;
  if (leaf && Array.isArray(leaf.v)) return leaf.v;
  const eras = profile.eras;
  if (eras && typeof eras === 'object') {
    const era = eras[eraBandForYear(year)] || {};
    const eLeaf = era.legal && era.legal.recognizedUnions;
    if (Array.isArray(eLeaf)) return eLeaf;
    if (eLeaf && Array.isArray(eLeaf.v)) return eLeaf.v;
    const cLeaf = profile.common && profile.common.legal && profile.common.legal.recognizedUnions;
    if (Array.isArray(cLeaf)) return cLeaf;
    if (cLeaf && Array.isArray(cLeaf.v)) return cLeaf.v;
  }
  return null;
}

function readCivilUnionNonMuslimOnly(profile, year) {
  if (!profile || typeof profile !== 'object') return false;
  if (profile.civilUnionNonMuslimOnly === true) return true;
  const leaf = profile.legal && profile.legal.civilUnionNonMuslimOnly;
  if (leaf === true) return true;
  if (leaf && leaf.v === true) return true;
  const eras = profile.eras;
  if (eras && typeof eras === 'object') {
    const era = eras[eraBandForYear(year)] || {};
    const eLeaf = era.legal && era.legal.civilUnionNonMuslimOnly;
    if (eLeaf === true) return true;
    if (eLeaf && eLeaf.v === true) return true;
  }
  return false;
}

function personFaith(person) {
  const f = String((person && (person.faith || person.religion)) || '').toLowerCase().trim();
  return f;
}

/* Default union type for a new couple when the caller gives none — ported from
   v86.63 `_wlMarriageDefaultUnionType` (js/08j:971). Take the country's own
   profile list of recognised unions, in the profile's own order. Throw out
   stage unions (dating, engagement, cohabitation) and unions that have their
   own paths (remarriage, polygamy). Of what is left, the first one wins —
   with one exception: if "civil" is a candidate and the profile says the
   civil union is only for non-Muslims, civil is skipped when either partner's
   recorded faith is Muslim, and the next candidate wins; if neither partner
   is recorded as Muslim (including faith simply not recorded), civil is
   allowed. A caller-given union type always beats this default. If the
   profile has no list at all, fall back to "civil".
   NO country name appears here — the profile decides.
   INTERIM FALLBACK (until the data worker lands recognizedUnions on the flat
   profiles): build a candidate list from the flat profile's own signals —
   a civil-expat-marriage year means civil exists (and, where the profile
   also records mahr, is the non-Muslim route); mahr/polygamy means a
   religious union exists; otherwise civil. This fallback is profile-driven
   only, and the harness verifies both the list path and this path. */
export function deriveUnionType(profile, pa, pb, year = 2026) {
  let recognised = readRecognizedUnions(profile, year);
  let civilNonMuslimOnly = readCivilUnionNonMuslimOnly(profile, year);
  if (!Array.isArray(recognised) || recognised.length === 0) {
    if (profile && typeof profile === 'object') {
      const cands = [];
      if (profile.civilExpatMarriageFromYear && Number(year) >= Number(profile.civilExpatMarriageFromYear)) {
        cands.push('civil');
        civilNonMuslimOnly = true;
      }
      if (profile.hasMahr || profile.polygamyAllowedForMuslimMen) cands.push('religious');
      recognised = cands.length ? cands : ['civil'];
    } else {
      return 'civil';
    }
  }
  const candidates = [];
  for (const u of recognised) {
    if (COUPLE_STAGE_UNIONS.has(u) || COUPLE_OWN_PATH_UNIONS.has(u)) continue;
    candidates.push(u);
  }
  if (candidates.length === 0) return 'civil';
  if (candidates.includes('civil')) {
    if (civilNonMuslimOnly) {
      const fa = personFaith(pa);
      const fb = personFaith(pb);
      if (fa !== 'muslim' && fa !== 'islam' && fb !== 'muslim' && fb !== 'islam') return 'civil';
    } else {
      return 'civil';
    }
  }
  for (const u of candidates) {
    if (u !== 'civil') return u;
  }
  return 'civil';
}

export function newCoupleRecord(S, playerId, spouseId, opts = {}) {
  const now = { year: S.year, month: S.month };
  return {
    id: opts.id || nextId(S, 'cpl'),
    partners: [playerId, spouseId],
    unionType: opts.unionType || 'civil',
    stage: opts.stage || 'dating', // dating | engaged | married | divorced | widowed
    /* v223: a couple rebuilt from an old contract or a bare spouse list has no wedding record. It is stamped with the date the
       record itself holds (opts.since) or with nothing at all; stamping the month it was rebuilt in made the wedding "today". */
    stageSince: opts.undated ? (opts.since || null) : { year: now.year, month: now.month },
    stageHistory: [opts.undated
      ? (opts.since ? { stage: opts.stage || 'dating', year: opts.since.year, month: opts.since.month } : { stage: opts.stage || 'dating' })
      : { stage: opts.stage || 'dating', year: now.year, month: now.month }],
    contractId: opts.contractId || null,
    country: opts.country || S.country,
    year: S.year,
    geography: {
      a: { country: opts.country || S.country, city: S.city, residency: null, visa: null },
      b: { country: opts.country || S.country, city: S.city, residency: null, visa: null },
      // ONE shared spouse-relocation plan: route -> documents -> visa -> arrival.
      plan: {
        liveCountry: opts.country || S.country,
        liveCity: S.city,
        whoMoves: null,       // 'player_only' | 'household' | 'spouse_to_player'
        when: null,
        status: 'none',       // none | planned | documents | visa_pending | visa_granted | arrived | separated
        route: null,          // study | gulf | skilled | golden | family_reunion | return_home
        documents: [],
        visa: { kind: null, feeCharged: false, granted: false },
        feeCharged: false,    // the relocation fee is charged ONCE per plan
        feeAmount: 0,
        reason: null
      }
    },
    money: {
      regime: opts.regime || null,
      prenupSigned: !!opts.prenupSigned,
      mahrPrompt: opts.mahrPrompt || 0,
      mahrPromptPaid: opts.mahrPromptPaid || 0,
      mahrDeferred: opts.mahrDeferred || 0,
      mahrDeferredPaid: opts.mahrDeferredPaid || 0,
      shabkaGrams: opts.shabkaGrams || 0,
      qaimaSigned: !!opts.qaimaSigned,
      qaimaValueLocal: opts.qaimaValueLocal || 0,
      engagementTier: opts.engagementTier || null,
      /* What the player actually paid at the engagement, split so a called-off
         wedding can return the gold/ring from the record and never invent a
         refund for the screening already done. Absent on old saves = unknown. */
      engagementGoldPaidLocal: opts.engagementGoldPaidLocal || 0,
      engagementMedicalPaidLocal: opts.engagementMedicalPaidLocal || 0,
      engagementGoldReturnedLocal: opts.engagementGoldReturnedLocal || 0,
      /* Weak18-C: obligations (mahr/qa'ima) convert with the household and
         moneyCountry says which money they are in now; originalMoney keeps
         the figures as agreed, in the country they were agreed in, so a
         contract never re-labels an old amount. The engagement amounts
         actually paid are history: engagementCountry keeps them in the
         money they were paid in (shabka EGP stays EGP after a move). */
      moneyCountry: opts.moneyCountry || opts.country || null,
      originalMoney: opts.originalMoney || null,
      engagementCountry: opts.engagementCountry || opts.country || null
    },
    engagementStartedAt: opts.engagementStartedAt || null,
    children: [],
    timeline: [],
    polygamy: { allowed: false, existingSpouseLearned: false, reaction: null }
  };
}

/* Slice E: getActiveCouples removed - import scan proved it unused in src, tests and scripts. */
export function getCoupleForSpouse(S, spouseId) {
  if (!S || !spouseId || !S.marriage || !Array.isArray(S.marriage.couples)) return null;
  return S.marriage.couples.find(c =>
    c && c.partners && c.partners.includes(spouseId) &&
    (c.stage === 'dating' || c.stage === 'engaged' || c.stage === 'married')
  ) || null;
}

export function getCoupleForPartner(S, partnerId) {
  return getCoupleForSpouse(S, partnerId);
}

export function setCoupleStage(S, couple, stage) {
  if (!couple) return;
  couple.stage = stage;
  couple.stageSince = { year: S.year, month: S.month };
  if (!Array.isArray(couple.stageHistory)) couple.stageHistory = [];
  couple.stageHistory.push({ stage, year: S.year, month: S.month });
}

/* Push one couple's truth into the legacy views (status, engagement,
   contracts[], relations.*Ids) so older UI and tests keep reading correct
   values while the couple record stays the only writer. Idempotent. */
export function syncCoupleToLegacy(S, couple) {
  if (!S || !couple) return;
  if (!S.marriage) return;
  if (!Array.isArray(S.marriage.contracts)) S.marriage.contracts = [];
  const spouseId = couple.partners.find(id => id !== 'player') || couple.partners[1];
  const spouse = spouseId ? S.people[spouseId] : null;
  const active = couple.stage === 'married';
  const engaged = couple.stage === 'engaged';
  const dating = couple.stage === 'dating';

  if (active) {
    if (!S.relations.spouseIds.includes(spouseId)) S.relations.spouseIds.push(spouseId);
    S.relations.exSpouseIds = S.relations.exSpouseIds.filter(id => id !== spouseId);
    if (S.relations.widowedSpouseIds) S.relations.widowedSpouseIds = S.relations.widowedSpouseIds.filter(id => id !== spouseId);
    if (S.relations.partnerId === spouseId) S.relations.partnerId = null;
    S.marriage.status = 'married';
    S.marriage.engagement = null;
  } else if (engaged) {
    S.relations.partnerId = spouseId;
    if (S.relations.spouseIds.length === 0) S.marriage.status = 'engaged';
    // Keep the flat engagement view (still read by the marriage tab) in sync.
    const prev = S.marriage.engagement || {};
    S.marriage.engagement = {
      partnerId: spouseId,
      startedYear: prev.startedYear || couple.year || S.year,
      tier: couple.money.engagementTier || prev.tier || 'standard',
      shabkaGrams: couple.money.shabkaGrams || 0,
      mahrPrompt: couple.money.mahrPrompt || 0,
      mahrDeferred: couple.money.mahrDeferred || 0,
      qaimaSigned: !!couple.money.qaimaSigned,
      qaimaValueLocal: couple.money.qaimaValueLocal || 0,
      prenupSigned: !!couple.money.prenupSigned,
      engagementGoldPaidLocal: couple.money.engagementGoldPaidLocal || 0,
      engagementMedicalPaidLocal: couple.money.engagementMedicalPaidLocal || 0,
      moneyCountry: couple.money.moneyCountry || couple.country || prev.moneyCountry || null,
      originalMoney: couple.money.originalMoney || prev.originalMoney || null,
      engagementCountry: couple.money.engagementCountry || couple.country || prev.engagementCountry || null,
      country: couple.country || prev.country || null,
      engagementStartedAt: couple.engagementStartedAt || prev.engagementStartedAt || null,
      medicalCleared: prev.medicalCleared !== false,
      permitCleared: prev.permitCleared !== false,
      venueId: prev.venueId || null,
      housingReady: !!prev.housingReady
    };
  } else if (dating) {
    S.relations.partnerId = spouseId;
    if (S.relations.spouseIds.length === 0) S.marriage.status = 'dating';
  }

  if (couple.stage === 'married' || couple.stage === 'divorced' || couple.stage === 'widowed') {
    let contract = S.marriage.contracts.find(c => c.id === couple.contractId) ||
      S.marriage.contracts.find(c => c.spouseId === spouseId && c.active);
    if (!contract) {
      contract = {
        id: couple.contractId || nextId(S, 'mc'),
        spouseId,
        spouseName: spouse ? spouse.fullName : '',
        country: couple.country || S.country,
        year: (couple.stage === 'married' && couple.stageSince?.year) || couple.year || S.year, /* the year of the wedding, not the year you met */
        venueLabel: '',
        mahrPrompt: 0,
        mahrDeferred: 0,
        shabkaGrams: 0,
        qaimaSigned: false,
        qaimaValueLocal: 0,
        prenupSigned: false,
        active: true
      };
      couple.contractId = contract.id;
      S.marriage.contracts.push(contract);
    }
    contract.spouseName = spouse ? spouse.fullName : contract.spouseName;
    contract.country = couple.country || contract.country;
    contract.mahrPrompt = couple.money.mahrPrompt || 0;
    contract.mahrPromptPaid = couple.money.mahrPromptPaid || 0;
    contract.mahrDeferred = couple.money.mahrDeferred || 0;
    contract.mahrDeferredPaid = couple.money.mahrDeferredPaid || 0;
    contract.shabkaGrams = couple.money.shabkaGrams || 0;
    contract.qaimaSigned = !!couple.money.qaimaSigned;
    contract.qaimaValueLocal = couple.money.qaimaValueLocal || 0;
    contract.moneyCountry = couple.money.moneyCountry || contract.moneyCountry || contract.country;
    contract.originalMoney = couple.money.originalMoney || contract.originalMoney || null;
    contract.engagementCountry = couple.money.engagementCountry || contract.engagementCountry || contract.country;
    contract.engagementGoldPaidLocal = couple.money.engagementGoldPaidLocal || 0;
    contract.prenupSigned = !!couple.money.prenupSigned;
    contract.unionType = couple.unionType;
    contract.active = active;
    if (!active) {
      contract.endedYear = S.year;
      contract.endedReason = couple.stage;
    }
  }
}

/* Close a couple (divorce or widowhood): stage, legacy lists, status.
   Divorce/widowhood settle ONLY the owed remainder — callers must have
   already settled mahr via the couple's money fields before calling this. */
export function closeCouple(S, couple, endedReason) {
  if (!S || !couple) return;
  const spouseId = couple.partners.find(id => id !== 'player') || couple.partners[1];
  const spouse = spouseId ? S.people[spouseId] : null;
  setCoupleStage(S, couple, endedReason === 'widowed' ? 'widowed' : 'divorced');
  S.relations.spouseIds = S.relations.spouseIds.filter(id => id !== spouseId);
  if (S.relations.partnerId === spouseId) S.relations.partnerId = null;
  if (endedReason === 'widowed') {
    if (!Array.isArray(S.relations.widowedSpouseIds)) S.relations.widowedSpouseIds = [];
    if (!S.relations.widowedSpouseIds.includes(spouseId)) S.relations.widowedSpouseIds.push(spouseId);
  } else {
    if (!S.relations.exSpouseIds.includes(spouseId)) S.relations.exSpouseIds.push(spouseId);
  }
  if (spouse) {
    spouse.role = endedReason === 'widowed' ? 'widowed_spouse' : 'ex_spouse';
    spouse.relationLabel = endedReason === 'widowed' ? 'Late Spouse' : 'Ex-Spouse';
  }
  if (S.marriage.tryingBySpouse) delete S.marriage.tryingBySpouse[spouseId];
  S.marriage.tryingForBaby = !!(S.marriage.tryingBySpouse && Object.values(S.marriage.tryingBySpouse).some(Boolean));
  if (S.relations.spouseIds.length === 0) {
    S.marriage.status = endedReason === 'widowed' ? 'widowed' : 'divorced';
    S.marriage.tryingForBaby = false;
    if (endedReason === 'widowed') S.marriage.pregnancy = null;
  }
  syncCoupleToLegacy(S, couple);
}

/* A dating/engaged partner who dies is not a spouse: no widowhood, no
   widowed-spouse list, no mahr. The couple record ends, the legacy
   partner/engagement pointers clear, and the status falls back to
   single (or married, if a living spouse remains). One writer, used by
   soulEngine.handleNpcDeath at the death and by the load repair below
   for saves written before this existed — a dead partnerId used to
   stay active forever, blocking every new relationship. */
export function closePartnerOnDeath(S, person) {
  if (!S || !person || !S.relations) return false;
  const pid = person.id;
  const couple = getCoupleForSpouse(S, pid);
  if (couple && couple.stage === 'married') return false; /* spouse path owns widowhood */
  const wasEngaged = S.marriage?.engagement?.partnerId === pid || couple?.stage === 'engaged';
  if (S.relations.partnerId !== pid && !wasEngaged && !couple) return false;
  if (couple) { setCoupleStage(S, couple, 'ended'); couple.endedReason = 'partner_died'; }
  if (S.relations.partnerId === pid) S.relations.partnerId = null;
  if (S.marriage?.engagement?.partnerId === pid) S.marriage.engagement = null;
  if (S.familyFortune?.weddingOffer?.partnerId === pid) S.familyFortune.weddingOffer = null;
  if (S.familyFortune?.weddingPledge?.partnerId === pid) S.familyFortune.weddingPledge = null;
  if (S.marriage) {
    const livingSpouse = (S.relations.spouseIds || []).some(id => S.people?.[id]?.alive);
    S.marriage.status = livingSpouse ? 'married' : 'single';
  }
  person.role = 'ex_partner';
  person.relationLabel = wasEngaged ? (person.gender === 'f' ? 'Late Fiancée' : 'Late Fiancé') : 'Late Partner';
  person.householdWith = pid;
  if (person.courtship) {
    person.courtship.endedAt = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
    person.courtship.endedReason = 'partner_died';
    person.courtship.pending = null;
  }
  return true;
}

/* Build couple records from the legacy parallel records on load (defensive:
   never duplicates, never drops a marriage, never resurrects an ended one).
   A wrongly-stamped legacy union type is corrected when the profile's
   recognised list does not contain it (same rule as v86.63 load migration). */
/* Deeds written before the shape reached the record drew every home as an
   apartment, whatever the listing sold. Fill the shape, and the indoor area
   when the deed has none, from the catalog entry the deed names. A record
   whose entry is gone keeps what it has rather than borrowing a neighbour's. */
export function migratePropertyShapes(S) {
  const props = S?.housing?.properties;
  if (!Array.isArray(props) || !props.length) return 0;
  let fixed = 0;
  for (const p of props) {
    if (!p || typeof p !== 'object' || !p.catalogId) continue;
    if (p.shape && p.areaM2 != null) continue;
    const list = HOUSING_CATALOG[p.country] || [];
    const h = list.find(x => x.id === p.catalogId);
    if (!h) continue;
    if (!p.shape) {
      const shape = shapeForKind(h.kind);
      if (shape) { p.shape = shape; fixed++; }
    }
    if (p.areaM2 == null && h.areaM2) { p.areaM2 = h.areaM2; fixed++; }
  }
  if (fixed && S.housing.currentHomeId) {
    const cur = props.find(p => p && p.id === S.housing.currentHomeId);
    if (cur?.shape) S.housing.currentShape = cur.shape;
  }
  return fixed;
}

export function migrateMarriageToCouples(S) {
  if (!S || !S.marriage) return;
  if (!S.marriage.lastBirthByMother || typeof S.marriage.lastBirthByMother !== 'object') S.marriage.lastBirthByMother = {};
  if (!Array.isArray(S.marriage.couples)) S.marriage.couples = [];
  if (!Array.isArray(S.marriage.contracts)) S.marriage.contracts = [];
  if (!Array.isArray(S.relations.widowedSpouseIds)) S.relations.widowedSpouseIds = [];

  const bySpouse = new Map();
  for (const c of S.marriage.couples) {
    const sid = c && c.partners && (c.partners.find(id => id !== 'player') || c.partners[1]);
    if (sid) bySpouse.set(sid, c);
  }
  const deriveFor = (countryId, year, spouseId) => {
    try {
      const prof = getMarriageProfile(countryId, year);
      const spouse = spouseId ? S.people[spouseId] : null;
      return deriveUnionType(prof, S.player, spouse, year);
    } catch (_) {
      return 'civil';
    }
  };

  // 1. One couple per contract (married, or ended — ended ones stay ended).
  for (const contract of S.marriage.contracts) {
    if (!contract || !contract.spouseId) continue;
    if (bySpouse.has(contract.spouseId)) {
      const existing = bySpouse.get(contract.spouseId);
      existing.contractId = contract.id;
      if (contract.unionType) existing.unionType = contract.unionType;
      continue;
    }
    const ended = contract.active === false;
    const couple = newCoupleRecord(S, 'player', contract.spouseId, {
      id: nextId(S, 'cpl'),
      contractId: contract.id,
      country: contract.country || S.country,
      undated: true,
      since: Number.isFinite(Number(contract.year)) && contract.year ? { year: Number(contract.year), month: Number(contract.month || 1) } : null,
      stage: ended ? (contract.endedReason === 'widowed' ? 'widowed' : 'divorced') : 'married',
      unionType: contract.unionType || deriveFor(contract.country || S.country, contract.year || S.year, contract.spouseId),
      mahrPrompt: contract.mahrPrompt || 0,
      mahrDeferred: contract.mahrDeferred || 0,
      shabkaGrams: contract.shabkaGrams || 0,
      qaimaSigned: !!contract.qaimaSigned,
      qaimaValueLocal: contract.qaimaValueLocal || 0,
      prenupSigned: !!contract.prenupSigned,
      regime: null
    });
    // A legacy stamp the profile does not recognise is corrected, not kept.
    if (!contract.unionType) {
      couple.unionType = deriveFor(contract.country || S.country, contract.year || S.year, contract.spouseId);
    }
    S.marriage.couples.push(couple);
    bySpouse.set(contract.spouseId, couple);
  }

  // 2. One couple per live engagement (no contract yet).
  const eng = S.marriage.engagement;
  if (eng && eng.partnerId && !bySpouse.has(eng.partnerId)) {
    const couple = newCoupleRecord(S, 'player', eng.partnerId, {
      stage: 'engaged',
      unionType: deriveFor(S.country, S.year, eng.partnerId),
      mahrPrompt: eng.mahrPrompt || 0,
      mahrDeferred: eng.mahrDeferred || 0,
      shabkaGrams: eng.shabkaGrams || 0,
      engagementTier: eng.tier || null,
      qaimaSigned: !!eng.qaimaSigned,
      qaimaValueLocal: eng.qaimaValueLocal || 0,
      prenupSigned: !!eng.prenupSigned,
      engagementGoldPaidLocal: eng.engagementGoldPaidLocal || 0,
      engagementMedicalPaidLocal: eng.engagementMedicalPaidLocal || 0,
      engagementStartedAt: eng.engagementStartedAt || null
    });
    S.marriage.couples.push(couple);
    bySpouse.set(eng.partnerId, couple);
  }

  // 3. One couple per live spouse with no contract/engagement (legacy spouse).
  for (const sid of (S.relations.spouseIds || [])) {
    if (!bySpouse.has(sid)) {
      const couple = newCoupleRecord(S, 'player', sid, {
        undated: true,
        stage: 'married',
        unionType: deriveFor(S.country, S.year, sid)
      });
      S.marriage.couples.push(couple);
      bySpouse.set(sid, couple);
    }
  }

  // 4. One couple per live dating partner with no record yet.
  const pid = S.relations.partnerId;
  if (pid && S.people[pid] && S.people[pid].alive && !bySpouse.has(pid)) {
    const couple = newCoupleRecord(S, 'player', pid, {
      stage: S.marriage.status === 'engaged' ? 'engaged' : 'dating',
      unionType: deriveFor(S.country, S.year, pid)
    });
    S.marriage.couples.push(couple);
    bySpouse.set(pid, couple);
  }

  // 4b. Load repair: a dating/engaged partner who is dead (or gone) is
  // not still the partner. Close those couples before the re-sync below
  // would stamp the dead id back into relations.partnerId.
  for (const couple of [...S.marriage.couples]) {
    if (couple.stage !== 'dating' && couple.stage !== 'engaged') continue;
    const sid = couple.partners?.find(id => id !== 'player') || couple.partners?.[1];
    const person = sid ? S.people[sid] : null;
    if (person && !person.alive) closePartnerOnDeath(S, person);
  }
  {
    const pid = S.relations.partnerId;
    const person = pid ? S.people[pid] : null;
    if (pid && person && !person.alive) closePartnerOnDeath(S, person);
    else if (pid && !person) {
      S.relations.partnerId = null;
      if (S.marriage.engagement?.partnerId === pid) S.marriage.engagement = null;
      if (!(S.relations.spouseIds || []).some(id => S.people[id]?.alive)) S.marriage.status = 'single';
    }
    const engPid = S.marriage.engagement?.partnerId;
    if (engPid && S.people[engPid] && !S.people[engPid].alive) closePartnerOnDeath(S, S.people[engPid]);
  }

  // 5. Re-sync the legacy views from the couples (repairs drift, keeps one writer).
  for (const couple of S.marriage.couples) {
    if (couple.stage === 'dating' || couple.stage === 'engaged' || couple.stage === 'married') {
      syncCoupleToLegacy(S, couple);
    }
  }
  // Widowed spouses belong on the widowed list, never the ex list.
  for (const wid of (S.relations.widowedSpouseIds || [])) {
    S.relations.exSpouseIds = S.relations.exSpouseIds.filter(id => id !== wid);
  }
}

/* v2.9 B8(a): S.player.career is a MIRROR of the real job (S.career.job),
   never a record of its own. Nothing reads player.career today (0 reads
   in src/ + tests/), but the player IS in S.people and the person shape is
   uniform, so generic person code assumes .career exists — deleting it
   would risk a crash in an unguarded person.career read/write (e.g.
   soulEngine fulfillPromise / interactWithPerson). The mirror is re-synced
   at every commit point (load, turn end, every save), so it can never go
   stale the way the birth-time "Seeking Work" copy did. */
export function syncPlayerCareerMirror(S) {
  if (!S || !S.player || !S.career) return;
  const pc = S.player.career || (S.player.career = {});
  const job = S.career.job;
  const age = S.player.age || 0;
  if (S.career.employed && job) {
    pc.title = job.title || 'Employed';
    pc.employer = job.employer || null;
    pc.track = job.track || null;
    pc.monthlyIncomeNative = Math.max(0, Number(job.monthlyGross || 0));
    pc.employed = true;
    pc.job = job;
  } else if (S.career.business) {
    pc.title = 'Business Owner';
    pc.employer = S.career.business.name || null;
    pc.track = null;
    pc.monthlyIncomeNative = 0; // business profit flows via the ledger, not a salary
    pc.employed = false;
    pc.job = null;
  } else {
    const inUni = !!(S.education && S.education.university);
    pc.title = S.career.retired ? 'Retired'
      : age < 5 ? 'Infant / Preschool'
      : age < 12 ? 'Primary School Pupil'
      : age < 18 ? 'Secondary Student'
      : (inUni || age < 22) ? 'University Student'
      : 'Seeking Work';
    pc.employer = null;
    pc.track = null;
    pc.monthlyIncomeNative = 0;
    pc.employed = false;
    pc.job = null;
  }
  pc.savingsLocal = Math.max(0, Number((S.money && S.money.savings) || 0));
}

/* The one-income-model migration lives in systems/personIncome.js; it registers itself here so this file imports nothing from the engines. */
/* var, not let: systems/personIncome.js registers its hook while the module graph is still
   evaluating, and a let here is in its temporal dead zone at that moment (schema -> goalFacts ->
   storyLibrary -> careerEducationEngine -> educationFunding -> personIncome). var hoists, so the
   registration lands and this line keeps it instead of resetting it. */
var personIncomeHook = personIncomeHook || null;
export function registerPersonIncomeHook(fn) { personIncomeHook = fn; }

/* v650 — A PERSON RECORD THE LOOPS CAN READ.
   Hand-built and migrated people can arrive with no career, no rel and no relationshipProgress at all. The monthly
   ticks read those three with no guard: tickRelationshipProgression reads sp.rel.trust (relationshipProgression.js:20),
   and tickNpcAutonomyYearly reads person.career.monthlyIncomeNative and walks person.rel.promises (soulEngine.js:815,
   942, 950). One such person threw on every Next Month and the month died with nothing on screen (audit, his save:
   p_900 Yara Hawaa, child, 8, and p_901 Hoda Fahmy, wife, 30).
   The shape is filled once, here, with the same defaults createPerson writes above: not a guard in every loop, and no
   draw from the life's random stream, because a repair must not shift any other outcome. The chemistry default is
   hashed from the person's own id for that reason. The player is skipped: S.player's career is mirrored from S.career
   by syncPlayerCareerMirror, which owns that record. Idempotent: it only ever fills what is missing or not a number. */
function defaultCareerTitleForAge(age) {
  const a = Math.max(0, Number(age) || 0);
  return a < 5 ? 'Infant / Preschool'
    : a < 12 ? 'Primary School Pupil'
    : a < 18 ? 'Secondary Student'
    : a < 22 ? 'University Student'
    : 'Seeking Work';
}

/* v766 - ONE NAME, ONE MONEY (parent ruling, 6 Dec 2026). A person's monthly income was called monthlyIncomeLocal and held the
   money of the country that person lives in, while a tenancy's monthlyIncomeLocal held the player's money: one name, two
   moneys, on the same person in the same month. Poppy Turner's People row read 6,131 and her tenancy's Local read 32,418, both
   said to be "local". The person's field is now monthlyIncomeNative, which is what it always held, and the old name is moved
   across rather than re-read: the same figure under the name that says whose money it is. */
function renamePersonIncomeField(p) {
  if (!p || typeof p !== 'object' || !p.career || typeof p.career !== 'object') return 0;
  if (p.career.monthlyIncomeLocal === undefined) return 0;
  if (p.career.monthlyIncomeNative === undefined || !Number.isFinite(Number(p.career.monthlyIncomeNative))) {
    p.career.monthlyIncomeNative = Number(p.career.monthlyIncomeLocal) || 0;
  }
  delete p.career.monthlyIncomeLocal;
  return 1;
}
/* v766 - A JOB RECORD KEEPS ONE WAGE. A save old enough to carry career.job.monthlyIncomeLocal holds the same money under a second
   name: the hand-over copied it straight into the job's monthlyGross, and monthlyGross is the payslip the person reads. So the
   legacy figure is folded into monthlyGross when the payslip has none, and deleted either way, in one pass, so a later load cannot
   resurrect it. A real payslip is never overwritten (parent ruling, 6 Dec 2026). */
function foldLegacyJobWage(p) {
  const job = p && p.career && p.career.job;
  if (!job || typeof job !== 'object' || job.monthlyIncomeLocal === undefined) return 0;
  const legacy = Number(job.monthlyIncomeLocal) || 0;
  if (!(Number(job.monthlyGross) > 0) && legacy > 0) job.monthlyGross = legacy;
  delete job.monthlyIncomeLocal;
  return 1;
}
export function repairPersonRecord(S, p) {
  if (!p || typeof p !== 'object') return 0;
  let n = 0;
  n += renamePersonIncomeField(p);
  n += foldLegacyJobWage(p);
  /* Weak9-E UI sweep: a person record with no age on it (an old save, a
     hand-built spouse or child) printed "Age undefined" on People and
     read as an infant everywhere age gates a screen. The age is derived
     from the birth year where the record carries one; where it carries
     neither, the relation the record stands in is the only fact left,
     so a spouse reads the player's age, a child a child's age under
     the player, a parent a generation over, anyone else a plain adult.
     Only an absent or non-finite age is filled; a recorded age (even a
     surprising one) never moves. A nameless record likewise gains the
     plain words its screens need instead of an empty heading. */
  if (!Number.isFinite(Number(p.age)) || p.age === null || p.age === '') {
    const rel = S.relations || {};
    const playerAge = Number.isFinite(Number(S.player?.age)) ? Number(S.player.age) : 30;
    p.age = Number.isFinite(Number(p.birthYear)) && p.birthYear !== null
      ? Math.max(0, (Number(S.year) || 0) - Number(p.birthYear))
      : (rel.childIds || []).includes(p.id) ? Math.max(0, Math.min(17, playerAge - 28))
      : (rel.fatherId === p.id || rel.motherId === p.id) ? playerAge + 28
      : ((rel.spouseIds || []).includes(p.id) || (rel.exSpouseIds || []).includes(p.id)
        || rel.partnerId === p.id || (rel.siblingIds || []).includes(p.id)) ? playerAge
      : 30;
    n += 1;
  }
  if (!p.firstName && !p.fullName) { p.firstName = 'Family member'; n += 1; }
  if (!p.fullName) p.fullName = [p.firstName, p.familyName || p.lastName].filter(Boolean).join(' ');
  if (!p.firstName) p.firstName = String(p.fullName).split(' ')[0];
  if (!p.career || typeof p.career !== 'object') {
    p.career = { title: defaultCareerTitleForAge(p.age), employer: null, track: null, monthlyIncomeNative: 0, savingsLocal: 0 };
    n += 1;
  } else {
    if (!Number.isFinite(Number(p.career.monthlyIncomeNative))) p.career.monthlyIncomeNative = 0;
    if (!Number.isFinite(Number(p.career.savingsLocal))) p.career.savingsLocal = 0;
  }
  if (!p.rel || typeof p.rel !== 'object') {
    p.rel = {
      affection: 65, respect: 60, trust: 65, resentment: 0,
      chemistry: 40 + (hashSeed(`${S.seed ?? ''}|${p.id}|rel|chemistry`) % 49),
      lastContactTurn: S.turn || 0, lastContactYear: S.year, lastContactMonth: S.month,
      memories: [], promises: [], currentWant: null,
    };
    n += 1;
  } else {
    if (!Number.isFinite(Number(p.rel.affection))) p.rel.affection = 65;
    if (!Number.isFinite(Number(p.rel.respect))) p.rel.respect = 60;
    if (!Number.isFinite(Number(p.rel.trust))) p.rel.trust = 65;
    if (!Number.isFinite(Number(p.rel.resentment))) p.rel.resentment = 0;
    if (!Array.isArray(p.rel.promises)) p.rel.promises = [];
    if (!Array.isArray(p.rel.memories)) p.rel.memories = [];
  }
  if (!p.traits || typeof p.traits !== 'object') {
    /* No draw and no invention of a personality: every trait at the scale's midpoint, so the person reads as neutral. */
    p.traits = { warmth: 50, pride: 50, materialism: 50, traditionalism: 50, ambition: 50, reliability: 50 };
    n += 1;
  }
  if (!Array.isArray(p.traitTags)) p.traitTags = deriveTraitTags(p.traits);
  if (!p.vitals || typeof p.vitals !== 'object') {
    p.vitals = { health: 85, happiness: 65, stress: 30, smarts: 65, looks: 65 };
    n += 1;
  }
  if (!p.relationshipProgress || typeof p.relationshipProgress !== 'object') {
    /* The engine's own default: relationshipProgression.js and spouseAutonomy.js both open with
       `sp.relationshipProgress ??= {stage:'together'}`. */
    p.relationshipProgress = { stage: 'together' };
    n += 1;
  }
  return n;
}

export function repairPersonRecords(S) {
  if (!S || !S.people) return 0;
  let n = 0;
  for (const [key, p] of Object.entries(S.people)) {
    /* Weak9-E UI sweep: a null entry in the directory threw in Finance
       (companyNpcControls reads .alive off every person) and an entry
       with no id matched the memorial garden's undefined shop-uncle id
       and threw there. A non-record is dropped; a record with no id
       takes the key it is filed under, which is the id every relation
       list already points at. */
    if (!p || typeof p !== 'object' || Array.isArray(p)) { delete S.people[key]; n += 1; continue; }
    if (p === S.player || p.id === 'player' || key === 'player') continue;
    if (!p.id) { p.id = key; n += 1; }
    n += repairPersonRecord(S, p);
  }
  return n;
}
/* THE REVALUATION IS APPLIED AT ONCE, THE ANNOUNCEMENT MAY WAIT FOR THE LOAD TO FINISH. The line names his net worth, and the loader
   repairs businesses after this function runs: a line written here printed a total from before the repair while the header, a
   moment later on the same screen, printed the repaired one, 8 EGP apart. A load asks for the notice to be deferred
   (opts.deferNotice) and calls announcePropertyReprice when every repair is done; every other caller keeps the immediate line.
   The pending figure lives in a WeakMap, never on the save, so a save written between the two steps cannot carry it. */
const pendingPropertyReprice = new WeakMap();
function propertyValueSum(S) { return ((S.housing && S.housing.properties) || []).reduce((n, p) => n + (Number(p && p.valueInPlayerMoney) || 0), 0); }
/* Each home follows its own country's history, so the line names the countries the homes are in, not the household's. */
function propertyCountriesPhrase(S) {
  const ids = [...new Set(((S.housing && S.housing.properties) || []).map(p => (p && p.country) || S.country))];
  const names = ids.map(id => getCountry(id).name);
  if (names.length === 1) return `${names[0]}'s`;
  if (names.length === 2) return `${names[0]}'s and ${names[1]}'s`;
  return 'each home\'s own country\'s';
}
function saysPropertyReprice(S, before, after) {
  const moved = Math.abs(after - before) > Math.max(1, Math.abs(before) * 0.01);
  if (!moved || (S.migrations && S.migrations.propertyValueOwnerAnnounced)) return false;
  /* v676b - a load's notice about its own bookkeeping is a repair, not a month of his life: it goes to the repair log even
     though the notice is said after ensureExtendedState has finished and the load boundary has been lifted. */
  recordJournal(S, `Property values now follow ${propertyCountriesPhrase(S)} house-price history. That takes your net worth ${after > before ? 'up' : 'down'} from ${formatMoney(before, S.country)} to ${formatMoney(after, S.country)}.`, 'money', { repair: true, repairKey: 'property-value-owner' });
  S.migrations = { ...(S.migrations || {}), propertyValueOwnerAnnounced: true };
  return true;
}
/* Says the deferred notice once, from the finished state: the baseline is today's net worth less what the revaluation added, so
   both figures carry every repair the load made. Returns true when it wrote the line. */
/* What the tenants' deposits come to, in the player's currency (a stored deposit is already in it). One owner for the net worth
   liability line and for the load notices that have to state net worth with and without it. */
export function heldDepositsLocal(S) {
  let n = 0;
  for (const prop of (S?.housing?.properties || [])) { const dep = prop?.landlord?.deposit; if (dep && dep.held && Number(dep.amountLocal) > 0) n += Number(dep.amountLocal); }
  return Math.round(n);
}
/* v767 - THE BOOK-VALUE CHANGE IS SAID ONCE, AFTER THE LOAD HAS SETTLED. Net worth now counts what a company is worth on the
   books rather than the capitalised earnings a buyer might pay for it. A figure on his screen moving by a large amount with
   nothing in the journal is the silent move the guard exists to stop, so the first load that carries this says it, with the
   amount worked out from his own companies rather than a constant. It is said here, at the end of the load, because a company's
   capital line and its account are recomputed while the state settles: asked earlier the difference is still zero, and a zero
   that burned the once-only flag would mean the sentence never got said at all. Nothing is written and the flag stays unset
   when the difference really is zero, so a later load can still say it. */
export function announceBookValue(S) {
  /* delta is what the old figure was worth LESS what the books say now, so a positive delta is a drop on his screen. */
  if (!S || (S.migrations && S.migrations.bookValueAnnounced)) return false;
  let delta = 0;
  try {
    const businesses = S.career?.businesses?.length ? S.career.businesses : (S.career?.business ? [S.career.business] : []);
    const seen = new Set();
    for (const biz of businesses) {
      if (!biz || seen.has(biz.id)) continue;
      seen.add(biz.id);
      try {
        const was = convertCurrency(ownedCompanyNetValue(biz, businessValuation({ ...biz, equityOwned: 100 }, S)), biz.figuresCurrency || biz.country || S.country, S.country, S.year);
        delta += was - companyStakeWorth(S, biz);
      } catch (_) {}
    }
  } catch (_) { return false; }
  if (!(Math.abs(delta) >= 1)) return false;
  try {
    recordJournal(S, `You had your businesses valued properly. On the books, not on a hoped-for multiple. Net worth is ${formatMoney(Math.round(Math.abs(delta)), S.country)} ${delta > 0 ? 'lower' : 'higher'} than you thought.`, 'life');
    S.migrations = { ...(S.migrations || {}), bookValueAnnounced: true };
    return true;
  } catch (_) { return false; }
}
export function announcePropertyReprice(S) {
  const pending = S && pendingPropertyReprice.get(S);
  if (!pending) return false;
  pendingPropertyReprice.delete(S);
  try {
    /* P4b - THE FIGURES THE PLAYER LAST SAW. While the held-deposit notice is still to be said, the deposits are still counted as his on
       the screen he last read, so this line states net worth without that liability and the deposit line (which prints next) takes it
       off. Both ends of this line then chain: from what he saw, to the revalued figure, to the final one. */
    const held = S.housing && !S.housing.depositLiabilityNoted ? heldDepositsLocal(S) : 0;
    const after = computeNetWorthLocal(S) + held;
    return saysPropertyReprice(S, after - (propertyValueSum(S) - pending.valuesBefore), after);
  } catch (_) { return false; }
}
/* v676b - EVERYTHING THE LOAD WRITES IS A REPAIR (parent ruling, 5 Dec 2026, after the play test found the maintenance lines
   still in his journal). Hunting migrations one sentence at a time leaves the next one to be found by the player, so the load
   itself is the boundary: while ensureExtendedState runs, recordJournal sends its words to the repair log instead of the month
   feed. A month that happened is written by the settlement, never by a load. */
/* A NAME DOES NOT REPEAT ITS FIRST WORD(S). Cars and shop items bought
   before the catalogue strip carry "Genesis Genesis GV80" / "Nokia Nokia
   3310" in the save, and a senior colleague could be titled "Senior
   Senior Analyst". The stored name/title is repaired once on load, and
   journal lines quoting the old spelling move with it. Idempotent. */
export function normaliseDoubledNames(S) {
  if (!S) return 0;
  let changed = 0;
  const dedupe = (name) => {
    const words = String(name || '').split(' ');
    for (const k of [2, 1]) {
      if (words.length > k * 2 - 1 && words.slice(0, k).join(' ').toLowerCase() === words.slice(k, k * 2).join(' ').toLowerCase())
        return words.slice(k).join(' ');
    }
    return name;
  };
  const fix = (obj, key) => {
    if (!obj || typeof obj[key] !== 'string') return;
    const next = dedupe(obj[key]);
    if (next === obj[key]) return;
    const old = obj[key];
    obj[key] = next;
    changed++;
    for (const e of (S.journal || [])) if (e && e.text && String(e.text).includes(old)) e.text = String(e.text).split(old).join(next);
  };
  for (const c of (S.cars || [])) fix(c, 'name');
  for (const it of (S.inventory || [])) fix(it, 'name');
  for (const it of (S.shopWishlist || [])) fix(it, 'name');
  for (const person of Object.values(S.people || {})) if (person && person.career) fix(person.career, 'title');
  for (const person of Object.values(S.people || {})) {
    if (!person || !person.firstName || person.firstName !== person.familyName) continue;
    const pool = (NAME_POOLS[person.nationality] || NAME_POOLS[S.country] || {}).family || [];
    const next = pool.find(n => n !== person.firstName);
    if (!next) continue;
    const old = `${person.firstName} ${person.familyName}`;
    person.familyName = next; changed++;
    for (const e of (S.journal || [])) if (e && e.text && String(e.text).includes(old)) e.text = String(e.text).split(old).join(`${person.firstName} ${next}`);
  }
  return changed;
}
/* Weak15-B: a private health policy has a waiting month. It used to
   pay three quarters of a bill the same day it was bought, so the
   winning move was to stay uninsured, get diagnosed, buy cover,
   take the discounted treatment and cancel inside the month (one
   premium against a five-figure bill). Real policies carry a
   waiting period before they pay; modelled here as the first month
   held: cover pays from the month after it starts, once a premium
   has actually been billed. A policy with no start stamp (old
   saves, seeded cover) is long-held and pays as before. One owner:
   every bill that reads the private policy reads this. */
export function privateHealthCoverActive(S) {
  if (!S?.insurance?.health) return false;
  const since = Number(S.insurance.healthSinceIdx);
  if (!Number.isFinite(since) || since <= 0) return true;
  return (Number(S.year) || 0) * 12 + (Number(S.month) || 0) > since;
}
export function ensureExtendedState(S, opts) {
  if (!S) return S;
  sweepRepairEntries(S);
  backfillBusinessRemittances(S);
  sweepBusinessRemittances(S);
  const wasRepairing = S.__repairing === true;
  S.__repairing = true;
  try {
    const out = ensureExtendedStateInner(S, opts);
    normaliseBusinessNameSeparators(S);
    normalisePropertyNameSeparators(S);
    normaliseOtherNameSeparators(S);
    normaliseDoubledNames(S);
    normaliseJournalDashes(S);
    renameBranchesInJournal(S);
    dropCountryFromMoveLines(S);
    return out;
  } finally { S.__repairing = wasRepairing; }
}
function ensureExtendedStateInner(S, opts) {
  if (!S) return S;
  ensureWealthClass(S); /* old save: six tiers map to four classes, money and support untouched */
  /* Weak8-E UI sweep: deleting each top-level record in turn showed
     the shells weak6-E seeded were not the whole set. A save with no
     money, housing, education, career or legal.military record (or
     an empty education/medical block, or a player with no vitals)
     threw in up to twenty-five renders, and ensure itself threw on
     housing.lands. Seed the empty shapes a new life starts with,
     only where absent or the wrong type: no balance, job, degree or
     home is invented beyond the shell, and a normal save, which
     carries every field below, is untouched. */
  {
    const age = Number(S.player?.age) || 0;
    const shell = (key, defaults) => {
      if (!S[key] || typeof S[key] !== 'object' || Array.isArray(S[key])) S[key] = {};
      for (const [k, val] of Object.entries(defaults))
        if (S[key][k] === undefined) S[key][k] = typeof val === 'function' ? val() : val;
      return S[key];
    };
    const arrays = (obj, keys) => { for (const k of keys) if (!Array.isArray(obj[k])) obj[k] = []; };
    const finite = (obj, key, fallback) => {
      if (!Number.isFinite(Number(obj[key])) || obj[key] === null || obj[key] === '') obj[key] = fallback;
    };
    const money = shell('money', {
      cash: 0, savings: 0, bankId: null, bankName: null, goldGrams21k: 0,
      creditScore: 680, missedRentMonths: 0, bankruptUntilYear: 0,
      parentalAllowanceActive: age < 18, remittanceMonthlyLocal: 0,
      lifestyleMode: 'comfortable'
    });
    arrays(money, ['certificates', 'loans', 'repaidLoans', 'householdStatements', 'pawnTickets', 'rentToOwnPlans']);
    /* Weak36-E: a bare rent-to-own entry rendered its missing id
       and label as undefined on the finance tab; a plan that
       cannot name itself or its balance loads as no plan. */
    money.rentToOwnPlans = money.rentToOwnPlans.filter(p => p
      && typeof p === 'object' && p.id && p.label
      && Number.isFinite(Number(p.balanceRemaining)));
    /* Weak37-E: a bare pawn ticket rendered its missing item as
       undefined on the cards tab; a ticket that cannot name its
       item or its loan loads as no ticket. */
    money.pawnTickets = money.pawnTickets.filter(t => t
      && typeof t === 'object' && t.id && t.itemName
      && Number.isFinite(Number(t.loanLocal)));
    for (const k of ['cash', 'savings', 'goldGrams21k', 'missedRentMonths', 'bankruptUntilYear', 'remittanceMonthlyLocal'])
      finite(money, k, 0);
    finite(money, 'creditScore', 680);
    if (!money.lastMonthSummary || typeof money.lastMonthSummary !== 'object')
      money.lastMonthSummary = { income: 0, tax: 0, housing: 0, living: 0, debt: 0, support: 0, net: 0 };
    const housing = shell('housing', {
      mode: age < 18 ? 'parents' : 'rent', currentHomeId: null,
      currentHomeName: age < 18 ? 'Family Apartment' : 'Home',
      currentShape: 'apartment', monthlyRent: 0, landlordStrictness: 50
    });
    arrays(housing, ['properties', 'lands', 'staff']);
    finite(housing, 'monthlyRent', 0);
    const education = shell('education', {
      stage: age < 6 ? 'infancy' : age < 12 ? 'primary' : age < 15 ? 'middle' : age < 18 ? 'high' : 'completed',
      schoolId: null, schoolName: null, schoolTier: 'state', studyEffort: 'normal',
      privateTutoring: false, academicSkill: 55, highSchoolScore: null,
      teacher: null, university: null
    });
    arrays(education, ['teacherHistory', 'schoolReviews', 'degrees', 'degreeRecords', 'languages', 'clubs', 'scholarships', 'internships']);
    finite(education, 'academicSkill', 55);
    const career = shell('career', {
      employed: !!(S.career && typeof S.career === 'object' && S.career.job),
      job: null, yearsExperience: 0, unemployedMonths: 0,
      unemployment: null, business: null, retired: false, monthlyPension: 0
    });
    arrays(career, ['businesses', 'jobHistory', 'redundancies', 'promotions']);
    /* Weak27-E: a string job record threw on the life and work
       tabs and in settlement; it carries no title, employer or
       pay to repair, so it loads as no job, never an invented one.
       Weak29-E: a bare job entry rendered "undefined" on the work
       tab for the same reason and loads the same way. */
    if (career.job && (typeof career.job !== 'object' || Array.isArray(career.job)
        || (!career.job.title && !career.job.employer))) {
      career.job = null; career.employed = false;
    }
    /* Weak36-E: an unemployment claim that cannot name its benefit
       or its months left rendered "since undefined" and paid on a
       string figure; it loads as no claim. A claim with no start
       year recorded keeps paying and simply names no start. */
    if (career.unemployment && (typeof career.unemployment !== 'object'
        || Array.isArray(career.unemployment)
        || !Number.isFinite(Number(career.unemployment.monthlyBenefit))
        || Number(career.unemployment.monthlyBenefit) <= 0
        || !Number.isFinite(Number(career.unemployment.monthsLeft))
        || Number(career.unemployment.monthsLeft) <= 0))
      career.unemployment = null;
    else if (career.unemployment
        && !Number.isFinite(Number(career.unemployment.startedYear)))
      career.unemployment.startedYear = null;
    if (!career.trackExperience || typeof career.trackExperience !== 'object' || Array.isArray(career.trackExperience))
      career.trackExperience = {};
    for (const k of ['yearsExperience', 'unemployedMonths', 'monthlyPension']) finite(career, k, 0);
    if (!S.legal || typeof S.legal !== 'object' || Array.isArray(S.legal)) S.legal = {};
    if (!S.legal.military || typeof S.legal.military !== 'object') {
      const liable = conscriptionCohortApplies(S.homeCountry || S.country,
        Number(S.player?.birthYear) || (Number(S.year) - age), S.player?.gender);
      S.legal.military = {
        applicable: liable,
        status: liable ? (age < 18 ? 'deferred_minor' : 'liable') : 'not_applicable',
        monthsRemaining: 0, exemptionReason: null, travelPermitted: true
      };
    } else {
      /* Weak16-C old-save repair: a save written when only six
         countries had a flag carries applicable:false for a German,
         French, Dutch, Italian, Brazilian or Swedish cohort that
         really faced a board, and applicable:true for cohorts the
         era never called (a UAE man born before the 2014 law could
         reach him, a Swedish woman before 2017). Repair the flag
         from the cohort; a finished or exempted record is history
         and is never rewritten, and no service is invented. */
      const mil = S.legal.military;
      const cohort = conscriptionCohortApplies(S.homeCountry || S.country,
        Number(S.player?.birthYear) || (Number(S.year) - age), S.player?.gender);
      if (!['completed', 'exempt', 'active_duty'].includes(mil.status)) {
        if (cohort && !mil.applicable) {
          mil.applicable = true;
          if (!mil.status || mil.status === 'not_applicable')
            mil.status = age < 18 ? 'deferred_minor' : 'liable';
        } else if (!cohort && mil.applicable) {
          mil.applicable = false;
          mil.status = 'not_applicable';
          mil.monthsRemaining = 0;
          mil.travelPermitted = true;
        }
      }
      if (mil.status === 'completed' && mil.veteran === undefined) mil.veteran = true;
    }
    const medical = shell('medical', { fertilityScore: 82, healthInsurance: false });
    /* Weak27-E: a string pending-results record threw on the
       medical tab; it loads as no results awaiting. */
    arrays(medical, ['conditions', 'prescriptions', 'pendingResults']);
    if (S.player && typeof S.player === 'object') {
      if (!S.player.vitals || typeof S.player.vitals !== 'object') S.player.vitals = {};
      for (const [k, val] of Object.entries({ health: 80, happiness: 70, stress: 20, smarts: 55, looks: 55 }))
        finite(S.player.vitals, k, val);
      if (!S.player.appearance || typeof S.player.appearance !== 'object') S.player.appearance = {};
      if (!S.player.traits || typeof S.player.traits !== 'object') S.player.traits = {};
    }
  }
  /* A JOB'S START IS A FACT ABOUT WHEN IT BEGAN, NEVER ABOUT WHEN THE SAVE WAS OPENED.
     Every path that builds a job stamps startYear and startMonth at creation (see the recordJobStart
     calls in careerEducationEngine and visaMigrationEngine). This function runs on LOAD and must not
     stamp anything: writing S.year here turned the load year into a start year, which is an invented
     number becoming a fact. An old save whose job carries no start year is derived from a counter the
     record already keeps - the firm tenure, monthsAtFirm, which never resets inside one job - and where
     even that is missing the start stays null, which reads as unknown. No history row is invented here
     either: the record is written by recordJobStart at the deed, not by opening the save. */
  if (S.career?.job?.employer) {
    const job = S.career.job;
    if (job.startYear == null) {
      /* monthsInRole RESETS to 0 on promotion (careerActions.js), so counting back from it would give
         the promotion date wearing a start's clothes. monthsAtFirm is the firm tenure and never resets
         inside one job (careerSchedule.firmTenureMonths), so it is the counter worth counting from.
         Where that is missing too, the start stays null: unknown, not invented. */
      const firm = Number.isFinite(Number(job.monthsAtFirm)) ? Math.max(0, Math.floor(Number(job.monthsAtFirm))) : null;
      const role = Number.isFinite(Number(job.monthsInRole)) ? Math.max(0, Math.floor(Number(job.monthsInRole))) : null;
      const promotedHere = S.career?.lastPromotion?.employer && S.career.lastPromotion.employer === job.employer;
      const months = firm != null ? firm : (role != null && !promotedHere ? role : null);
      if (months != null) {
        const back = (Number(S.year) || 0) * 12 + (Number(S.month) || 1) - 1 - months;
        job.startYear = Math.floor(back / 12);
        job.startMonth = (back % 12) + 1;
      }
    }
  }
  try { repairHouseholdStatements(S); } catch (_) {}
  /* ONE OWNER FOR A HOME'S VALUE, applied on load: the field is written by propertyValue.js only, so a
     save written by six different formulas opens with the one number. */
  try {
    /* v675 - LAND IS REPRICED ON THE SAME BEAT AS A HOME, AND FIRST. A deed's value is a pure function of the catalogue, so
       it is recomputed and written here on every load, exactly as a home's is, and before the net-worth baseline is taken:
       that way the baseline already carries the aligned plot and the load's notice speaks only for the homes, which is what
       it always spoke for. A reader never writes; this does. */
    for (const land of ((S.housing && S.housing.lands) || [])) setLandValueLocal(S, land);
    const props = (S.housing && S.housing.properties) || [];
    if (props.length) {
      const before = computeNetWorthLocal(S);
      const valuesBefore = propertyValueSum(S);
      /* v676ab: this load-time revaluation is a correction - the game had the value wrong - so it marks the home and the rent follows at the next lease event. */
      for (const prop of props) setPropertyValueLocal(S, prop, { correction: true });
      const after = computeNetWorthLocal(S);
      /* A revaluation that moves his wealth has to say so, once, in his terms: a silent 21% jump is
         worse than a stale number. The flag is a migration marker, not a latch on a fact: the fact
         (the value) is recomputed every load; only the announcement is said once. */
      if (opts && opts.deferNotice) pendingPropertyReprice.set(S, { valuesBefore });
      else saysPropertyReprice(S, before, after);
    }
  } catch (_) {}
  /* v411 review: a partial or corrupted save can reach render with no legal block at all, and the
     tourist-visa init below then throws before the first paint. Seed an empty shell so migration
     can proceed; fields beyond the travel arrays stay absent and readers keep their own guards. */
  if (!S.legal || typeof S.legal !== 'object') S.legal = { passports: [], citizenships: [], touristVisas: [] };
  /* Weak6-E: the same partial save can carry a legal block with no
     residency or passports inside it; seven renders then threw on
     residency.kind. Seed the citizen shell a new life starts with. */
  if (!Array.isArray(S.legal.passports)) S.legal.passports = [];
  if (!Array.isArray(S.legal.citizenships) || !S.legal.citizenships.length)
    S.legal.citizenships = S.country ? [S.country] : [];
  if (!Array.isArray(S.legal.touristVisas)) S.legal.touristVisas = [];
  if (!S.legal.residency || typeof S.legal.residency !== 'object') {
    S.legal.residency = {
      kind: 'citizen', country: S.country,
      permitName: COUNTRIES[S.country] ? `${COUNTRIES[S.country].adjective} Citizenship` : 'Citizenship',
      sponsorName: null, sponsorArchetype: null, expiresYear: null, expiresMonth: null,
      graceMonthsLeft: 0, yearsInCountryLegally: 0, legalMonths: 0, studentMonths: 0, familySponsored: false
    };
  }
  /* Weak6-E UI sweep: a save from before a whole system existed carries
     none of its top-level record, and fourteen renders threw on the
     missing shells (marriage.contracts, cooldowns, journal, ledger,
     city/homeCountry among them). Seed the empty shapes a new life
     starts with, only where absent: no fact is invented beyond what
     the surviving record already says (a spouse list still reads
     married, an ex-spouse list divorced), and every later migration
     below then runs on the same shape it runs on for a current save. */
  if (!S.relations || typeof S.relations !== 'object') S.relations = {};
  for (const k of ['siblingIds', 'spouseIds', 'exSpouseIds', 'widowedSpouseIds', 'childIds', 'friendIds', 'colleagueIds', 'inLawIds', 'extendedKinIds'])
    if (!Array.isArray(S.relations[k])) S.relations[k] = [];
  /* Weak9-E UI sweep: the same id twice in a relation list drew the
     same child or spouse twice on People, every button duplicated.
     One person, one entry: duplicates drop, order and every distinct
     id stay. The player is not their own child or spouse either. */
  for (const k of ['siblingIds', 'spouseIds', 'exSpouseIds', 'widowedSpouseIds', 'childIds', 'friendIds', 'colleagueIds', 'inLawIds', 'extendedKinIds'])
    S.relations[k] = [...new Set(S.relations[k].filter(id => id && id !== 'player'))];
  /* Weak9-E UI sweep: malformed finance records printed their missing
     fields ("undefined months left", a nameless card, a ledger row
     dated "Jan undefined"). Shell each record's read fields only
     where absent or non-finite, coercing numeric strings the way the
     money shell above does; recorded figures never move, and a
     non-record entry drops rather than rendering as a debt. */
  {
    const num = (obj, key, fallback) => {
      const val = Number(obj[key]);
      obj[key] = Number.isFinite(val) && obj[key] !== null && obj[key] !== '' ? val : fallback;
    };
    const records = list => (Array.isArray(list) ? list.filter(r => r && typeof r === 'object' && !Array.isArray(r)) : []);
    S.money.loans = records(S.money.loans);
    S.money.loans.forEach((loan, i) => {
      if (!loan.id) loan.id = `loan_repair_${i}`;
      if (!loan.label) loan.label = 'Loan';
      num(loan, 'balance', 0); num(loan, 'monthlyPayment', 0); num(loan, 'remainingMonths', 0);
    });
    S.money.certificates = records(S.money.certificates);
    S.money.certificates.forEach((cert, i) => {
      if (!cert.id) cert.id = `cd_repair_${i}`;
      if (!cert.bankName) cert.bankName = S.money.bankName || 'Bank';
      if (!cert.country) cert.country = S.country;
      num(cert, 'principal', 0); num(cert, 'annualRate', 0);
      if (!Number.isFinite(Number(cert.maturityYear)) || cert.maturityYear === null) cert.maturityYear = (Number(S.year) || 2025) + 1;
      if (!(Number(cert.maturityMonth) >= 1 && Number(cert.maturityMonth) <= 12)) cert.maturityMonth = Number(S.month) || 1;
    });
    S.creditCards = records(S.creditCards);
    S.creditCards.forEach((card, i) => {
      if (!card.id) card.id = `card_repair_${i}`;
      if (!card.name) card.name = 'Card';
      if (!card.country) card.country = S.country;
      num(card, 'balance', 0); num(card, 'limit', 0); num(card, 'apr', 0);
    });
    if (Array.isArray(S.ledger)) {
      S.ledger = records(S.ledger);
      for (const row of S.ledger) {
        if (!Number.isFinite(Number(row.year)) || row.year === null) row.year = Number(S.year) || 2025;
        if (!(Number(row.month) >= 1 && Number(row.month) <= 12)) row.month = Number(S.month) || 1;
        if (!Number.isFinite(Number(row.age)) || row.age === null) row.age = Number(S.player?.age) || 0;
        if (!row.label) row.label = 'Entry';
        if (!row.category) row.category = 'general';
        if (!row.account) row.account = 'cash';
        num(row, 'delta', 0);
      }
    }
  }
  if (!S.marriage || typeof S.marriage !== 'object') {
    S.marriage = {
      status: S.relations.spouseIds.length ? 'married'
        : S.relations.widowedSpouseIds.length ? 'widowed'
        : S.relations.exSpouseIds.length ? 'divorced' : 'single',
      stageDetail: null, engagement: null, couples: [], contracts: [], divorceOrders: [],
      householdSplit: 'traditional_provider', tryingForBaby: false, tryingBySpouse: {},
      pregnancy: null, lastBirthByMother: {}
    };
  }
  if (!Array.isArray(S.marriage.divorceOrders)) S.marriage.divorceOrders = [];
  /* Weak28-E: a string divorce-order entry, or one whose child
     list is not a list, threw in support settlement. Drop only
     non-object entries where the shell is ensured; a bare object
     order stays and renders honestly (weak12-e: end year not
     recorded), its fields healed below. */
  S.marriage.divorceOrders = S.marriage.divorceOrders.filter(o => o && typeof o === 'object');
  for (const o of S.marriage.divorceOrders) {
    if (!Array.isArray(o.childIds)) o.childIds = [];
    if (!Number.isFinite(Number(o.arrears))) o.arrears = 0;
    if (!Number.isFinite(Number(o.monthlySupport))) o.monthlySupport = 0;
  }
  if (!S.homeCountry) S.homeCountry = S.country;
  if (!S.city) S.city = S.player?.city || (S.country && COUNTRIES[S.country] ? citiesInYear(S.country, S.year)[0] : null) || S.homeCity || null;
  if (!S.homeCity) S.homeCity = S.city;
  if (!S.cooldowns || typeof S.cooldowns !== 'object') S.cooldowns = {};
  if (!S.sceneCounts || typeof S.sceneCounts !== 'object') S.sceneCounts = {};
  if (!Array.isArray(S.sceneQueue)) S.sceneQueue = [];
  if (S.activeScene === undefined) S.activeScene = null;
  for (const k of ['cars', 'journal', 'goals', 'ledger', 'facts', 'dynastyHistory'])
    if (!Array.isArray(S[k])) S[k] = [];
  if (typeof S.gameOver !== 'boolean') S.gameOver = !!(S.player && S.player.alive === false);
  if (typeof S.turn !== 'number') S.turn = 0;
  if (typeof S.seq !== 'number') S.seq = 0;
  if (typeof S.generation !== 'number') S.generation = 1;
  if (!S.pacing) S.pacing = (S.player?.age ?? 0) >= 18 ? 'monthly' : 'yearly';
  /* GAME DESIGN (old-save migration): saves made before owner hours were tracked get six months in which no business slides for lack of hours, so loading never punishes a life that was fine when it was saved. Saves with no business are simply marked. New lives carry the flag from birth. */
  if (!S.rules || typeof S.rules !== 'object') S.rules = {};
  if (S.rules.capacity !== true) {
    S.rules.capacity = true;
    if (Array.isArray(S.career?.businesses) && S.career.businesses.length > 0) S.rules.capacityGraceUntil = Number(S.year) * 12 + Number(S.month || 1) + 6;
  }
  // RNG: repair a missing/corrupt stream from the life's own seed (never silent 0.5).
  if (typeof S.rngState !== 'number') {
    S.rngState = hashSeed(S.seed ?? 'world-life-2');
  }
  /* Mortality draws are keyed (mortDraw), not sequential; S.mortalityRng
     is kept in saves unread for rollback, initialised here as before. */
  if (typeof S.mortalityRng !== 'number') {
    S.mortalityRng = hashSeed(String(S.seed ?? 'world-life-2') + ':mortality');
  }
  // ONE Person directory: the player pointer and the directory entry are one object.
  if (S.player) {
    if (!S.people || typeof S.people !== 'object' || Array.isArray(S.people)) S.people = {}; /* Weak28-E: a string people record threw on load */
    S.people['player'] = S.player;
  }
  /* v650 — every other person's career, rel and relationshipProgress, filled once (see repairPersonRecords). */
  repairPersonRecords(S);
  /* v766 - the player's own career carries the same field, and repairPersonRecords leaves the player out. */
  try { renamePersonIncomeField(S.player); } catch (_) {}
  try { foldLegacyJobWage(S.player); } catch (_) {}
  // Refresh only the selected balanced-goal definition, not earned history.
  if(S.ambition==='balanced'&&Array.isArray(S.goals)){
    const goal=S.goals.find(g=>g.id==='g_ambition');
    if(goal&&!goal.balancedDefinition){const def=buildStarterGoals(S).find(g=>g.id==='g_ambition');goal.label=def.label;goal.stages=def.stages;goal.balancedDefinition=1;}
  }
  syncPlayerCareerMirror(S); // v2.9 B8(a): repair a stale birth-time copy on old saves.
  if (!S.relations) S.relations = {};
  if (!Array.isArray(S.relations.widowedSpouseIds)) S.relations.widowedSpouseIds = [];
  /* Load repair: a region (North Coast) or a country name (Italy) is
     not a city. Saves stamped by the old housing rows open in the real
     city instead; the region stays as the district. */
  {
    const region = homePlaceForRegion(S.city);
    if (region) {
      S.city = region.city;
      if (S.housing && !S.housing.currentDistrict) S.housing.currentDistrict = region.district;
    } else if (S.city && S.country && COUNTRIES[S.country]
        && String(S.city).toLowerCase() === String(COUNTRIES[S.country].name).toLowerCase()) {
      S.city = citiesInYear(S.country, S.year)[0] || S.city;
    }
  }
  /* Extended kin on record stand in the People list. A save from before
     extendedKinIds existed may hold the shop uncle in S.people with no
     list entry (and a stake naming him by personId): list that same man,
     never create a second one. Once the list exists, only the recorded
     stake uncle is added back if missing. */
  if (!Array.isArray(S.relations.extendedKinIds)) {
    S.relations.extendedKinIds = Object.values(S.people || {})
      .filter((x) => x && x.role === 'uncle').map((x) => x.id);
  }
  const stakeUncleId = S.extendedKin?.shopUncle?.personId;
  if (stakeUncleId && S.people?.[stakeUncleId] && !S.relations.extendedKinIds.includes(stakeUncleId)) {
    S.relations.extendedKinIds.push(stakeUncleId);
  }
  if (S.marriage) {
    if (!Array.isArray(S.marriage.couples)) S.marriage.couples = [];
    migrateMarriageToCouples(S);
  }
  if (!S.housing.lands) S.housing.lands = [];
  migratePropertyShapes(S); // a deed always says what it is (see below).
  /* v2.7 savings provenance (backfill for saves made before it existed):
     a balance with no recorded deposits is shown as "saved before this
     record began" in the Banks tab, never silently relabelled. */
  if (S.money) {
    if (S.money.savingsDepositsTotal === undefined) S.money.savingsDepositsTotal = 0;
    if (S.money.savingsWithdrawalsTotal === undefined) S.money.savingsWithdrawalsTotal = 0;
    if (S.money.savingsInterestTotal === undefined) S.money.savingsInterestTotal = 0;
    /* v2.16 W2 — lifetime remittances sent home (helped_family). Old
       saves start at 0: sends before this round were never tracked, and
       the total is recorded going forward, never guessed. */
    if (S.money.remittedHomeEgpTotal === undefined) S.money.remittedHomeEgpTotal = 0;
  }
  /* v2.5 random-events chains: event id -> { turn, year, month } when it
     fired, so a follow-up can check the delay has passed. */
  if (!S.eventFiredTurns) S.eventFiredTurns = {};
  if (!S.housing.staff) S.housing.staff = [];
  if (!S.housing.currentShape) S.housing.currentShape = 'apartment';
  /* v393 WHERE YOU LIVE. DESIGN CALL (mine, disclosed): the life had no record of settlement size. It now holds one of
     city centre, suburb, small town, village. It is set once from the life's seed (a hash, so no draw is taken from the
     life's random stream and no other outcome shifts). The weights (25/35/25/15) are my tuning numbers, not statistics about
     any country. Moving home will let the player choose it (next step). Job reach and the commute read this field. */
  if (!S.housing.settlement) {
    const h = ((Number(S.seed) || 0) * 2654435761 >>> 0) % 100;
    /* city-state (Singapore) has no villages or small towns: its life is city centre or suburb only (design call). */
    S.housing.settlement = S.country === 'sgp' ? (h < 40 ? 'city_centre' : 'suburb') : h < 25 ? 'city_centre' : h < 60 ? 'suburb' : h < 85 ? 'small_town' : 'village';
  }
  /* v493: the life records the day it was born, not only the month and year. Set once from a hash of the seed, so no
     draw is taken from the life's random stream and no other outcome shifts; capped at 28 so every month has the day.
     The licence and the passport print this same date. */
  if (S.player && !S.player.birthDay) {
    const bd = ((Number(S.seed) || 0) * 2654435761 + (Number(S.player.birthYear) || 0)) >>> 0;
    S.player.birthDay = 1 + (bd % 28);
  }
  if (!S.drivingLicence) S.drivingLicence = { valid: false, issuedYear: null, expiresYear: null };
  /* Old saves: a licence with no country was issued where the life
     began. Existing cars and homes are grandfathered: no backdated
     registration, tax or closing-cost debt is invented for them. */
  if (S.drivingLicence.valid && !S.drivingLicence.country)
    S.drivingLicence.country = S.homeCountry || S.country;
  if (!Array.isArray(S.cars)) S.cars = [];
  S.cars = S.cars.filter(car => car && typeof car === 'object');
  for (const car of S.cars) {
    if (!car.id) car.id = nextId(S, 'car');
    if (!car.name) car.name = 'Car';
    if (!car.title) car.title = { country: car.country || S.country, owner: 'player',
      registeredYear: car.boughtYear || S.year, registrationTaxPaidLocal: 0, grandfathered: true };
    /* Weak23-E: a string registration threw when renewal wrote
       the paid year onto it, and a car filed under a country
       that does not exist threw on every tab that priced it.
       The car loads where the life is, like a property does. */
    if (!car.registration || typeof car.registration !== 'object' || Array.isArray(car.registration))
      car.registration = { totalPaid: 0, renewals: 0, paidYear: S.year };
    if (!COUNTRIES[car.country]) car.country = S.country;
    /* Weak20-E: a string car ledger threw in the settled month
       when it wrote the month count onto the string. */
    if (!car.ledger || typeof car.ledger !== 'object' || Array.isArray(car.ledger))
      car.ledger = { price: 0, country: car.country || S.country, fuel: 0, upkeep: 0, months: 0 };
  }
  /* v493: every owned car carries the plate it was registered with and the country it was registered in. Cars from
     saves written before the plate existed are filed once here, from the car's own id, so the plate stays the same
     on every later render and moves with the car when it is sold. */
  for (const car of (S.cars || [])) {
    if (!car.country) car.country = S.country;
    if (!car.plate) car.plate = plateFor(car.country, car.id);
    /* A car's nativeValue is its value in its own country's money. For a
       stored car valueLocal is that same own-country figure, converted at
       read time wherever it is shown or spent as the player's money; for a
       driven car valueLocal is already the player's money. An old save has
       only valueLocal, so the native figure is derived from it once, here. */
    if (car.nativeValue == null || !Number.isFinite(Number(car.nativeValue))) {
      /* Full review A: a stored car's valueLocal is already its own
         country's money; converting it again would relabel it. */
      car.nativeValue = car.moveDecision === 'store'
        ? Math.max(0, Math.round(Number(car.valueLocal) || 0))
        : Math.max(0, Math.round(convertCurrency(Number(car.valueLocal) || 0, S.country, car.country, S.year)));
    }
  }
  /* Weak14-E: a string or bare-entry inventory/wishlist/pets/cars
     record threw on .reduce/.map or rendered data-id undefined
     across tabs. Restore the arrays and the entry ids/names here,
     the one migration point, like the property names below. */
  if (!Array.isArray(S.inventory)) S.inventory = [];
  S.inventory = S.inventory.filter(it => it && typeof it === 'object');
  for (const it of S.inventory) { if (!it.id) it.id = nextId(S, 'inv'); if (!it.name) it.name = 'Saved item'; }
  /* Weak37-E: a string BNPL record threw on .reduce across the
     finance tabs and in settlement; restore the array and drop
     entries that are not plans, like the inventory above. */
  if (!Array.isArray(S.bnplPlans)) S.bnplPlans = [];
  S.bnplPlans = S.bnplPlans.filter(p => p && typeof p === 'object');
  if (!Array.isArray(S.shopWishlist)) S.shopWishlist = []; // v2.12 W6: saved-for-later shop items { id, catalogId, name, priceLocal, addedYear }
  S.shopWishlist = S.shopWishlist.filter(it => it && typeof it === 'object' && it.catalogId);
  for (const it of S.shopWishlist) { if (!it.id) it.id = nextId(S, 'wish'); if (!it.name) it.name = 'Saved item'; }
  if (!Array.isArray(S.tripPlans)) S.tripPlans = []; /* Weak28-E: a string trip-plans record threw on the travel tab */
  S.tripPlans = S.tripPlans.filter(p => p && typeof p === 'object'); // v2.12 W6: planned trips { id, destId, name, country, costLocal, days, departYear, departMonth, papers, visaNeeded, visaLabel, status }
  if (S.shopLastCompare === undefined) S.shopLastCompare = null; // v2.12 W6: last shop comparison { a, b, cheaperId, year }
  if (S.tripLastCompare === undefined) S.tripLastCompare = null; // v2.12 W6: last destination comparison { a, b, cheaperId, year }
  if (!S.creditCards) S.creditCards = [];
  /* Weak5-E: a save missing the money arrays crashed netWorthLines
     (S.money.loans.reduce unguarded). Restore them here, the one
     migration point, like every other array above. */
  if (S.money && typeof S.money === 'object') {
    if (!Array.isArray(S.money.loans)) S.money.loans = [];
    if (!Array.isArray(S.money.certificates)) S.money.certificates = [];
  }
  /* Weak25-E: a string investments record threw on every tab that
     priced the portfolio and in the December tick, a bare or string
     entry rendered undefined on the markets tab, and a string lots
     list threw there too. A position is a record naming its asset
     with finite value and basis; anything else is no position, and
     a lot list is a list of dated lots or empty (the December tick
     already rebuilds a legacy lot for an empty list).
     Gate fix 2026-12-29: a record carrying a real value but no
     asset id is money the player holds, not a bare entry — dropping
     it silently deleted the holding between a quote and its charge
     (zakat quoted on it, then ensure dropped it and charged less).
     It heals to a named legacy holding that can be read and sold;
     a bare or string entry still loads as no position. */
  if (!Array.isArray(S.investments)) S.investments = [];
  S.investments = S.investments.filter(pos =>
    pos && typeof pos === 'object' && !Array.isArray(pos)
    && (pos.assetId || (Number.isFinite(Number(pos.valueLocal)) && Number(pos.valueLocal) > 0)));
  for (const pos of S.investments) {
    const legacy = !pos.assetId;
    if (legacy) {
      pos.assetId = 'legacy_investment';
      if (!pos.name) pos.name = 'Investment (old record)';
    }
    for (const k of ['valueLocal', 'costBasisLocal'])
      pos[k] = Number.isFinite(Number(pos[k])) ? Math.max(0, Number(pos[k])) : 0;
    if (legacy && !pos.costBasisLocal) pos.costBasisLocal = pos.valueLocal;
    if (!Array.isArray(pos.lots)) pos.lots = [];
    pos.lots = pos.lots.filter(lot => lot && typeof lot === 'object' && !Array.isArray(lot));
    for (const lot of pos.lots)
      for (const k of ['principal', 'valueLocal'])
        if (lot[k] !== undefined)
          lot[k] = Number.isFinite(Number(lot[k])) ? Math.max(0, Number(lot[k])) : 0;
  }
  for (const pos of S.investments) {
    if ((pos.kind === 'crypto' || String(pos.assetId).startsWith('cry_'))
        && pos.custody !== 'self') pos.custody = 'exchange';
  }
  /* Weak25-D: the giving record's shell (givingLife.ensureGiving
     owns the detail; this keeps a malformed save from crashing a
     screen that reads the total first). */
  if (!S.giving || typeof S.giving !== 'object' || Array.isArray(S.giving))
    S.giving = { foundation: null, donations: [], totalDonatedLocal: 0, volunteer: null, lastRepMonth: null };
  /* Weak26-C: consumer rights record shell for old saves; the owner
     (consumerRights) repairs the rows inside it. Nothing is invented:
     no warranty, fault or scam appears that was never recorded. */
  if (!S.consumer || typeof S.consumer !== 'object' || Array.isArray(S.consumer))
    S.consumer = { purchases: [], defects: [], transactions: [], incidents: [], protection: {}, frozenUntilAbs: 0, totalRecoveredLocal: 0, totalLostLocal: 0, lastScamAbs: null };
  /* Weak32-B: redress record shell for old saves; the owner
     (redress) repairs the rows inside it. Nothing is invented:
     no complaint, case, disclosure or dispute appears unrecorded. */
  if (!S.redress || typeof S.redress !== 'object' || Array.isArray(S.redress))
    S.redress = { grievances: [], classCases: [], wrongdoing: [], disputes: [], filings: [], lastGrievanceAbs: null, lastClassAbs: null, lastWrongdoingAbs: null, lastDisputeAbs: null, totalRecoveredLocal: 0 };
  /* Weak32-C: digital-life record shell for old saves; the owner
     (digitalLife) repairs the rows inside it. Nothing is invented:
     no breach, clone, exclusion or purchase appears unrecorded. */
  /* Weak33-B: civic/local record shell for old saves; the owner
     (civicLocal) repairs the rows inside it. Nothing is invented:
     no party, summons, recall or tax arrears appears unrecorded. */
  if (!S.civicLocal || typeof S.civicLocal !== 'object' || Array.isArray(S.civicLocal))
    S.civicLocal = { party: null, jury: [], recalls: [], taxHomes: {}, lastJuryServedAbs: null, lastRecallAbs: null, recallImmuneUntilAbs: null, partyCooldownUntilAbs: null, totalDonatedLocal: 0 };
  if (!S.digital || typeof S.digital !== 'object' || Array.isArray(S.digital))
    S.digital = { breaches: [], privacyRequests: [], deepfakes: [], erasedFirms: {}, familyCode: null, monitoringUntilAbs: 0, iap: {}, gambling: {} };
  /* Weak33-D: equity-pay and ownership record shell for old saves;
     the owner (equityOwnership) repairs the rows inside it. Nothing
     is invented: no grant, plan, trust sale or membership appears
     that was never recorded. */
  if (!S.equityOwnership || typeof S.equityOwnership !== 'object' || Array.isArray(S.equityOwnership))
    S.equityOwnership = { grants: [], eotSales: [], sharePlan: null, social: null, trustee: null, cooperative: null, seq: 0, valueLocal: 0, sharePlanCooldownUntilIdx: 0, coopCooldownUntilIdx: 0 };
  for (const k of ['grants', 'eotSales']) {
    if (!Array.isArray(S.equityOwnership[k])) S.equityOwnership[k] = [];
    S.equityOwnership[k] = S.equityOwnership[k].filter(r => r && typeof r === 'object');
  }
  for (const k of ['sharePlan', 'social', 'trustee', 'cooperative'])
    if (S.equityOwnership[k] && (typeof S.equityOwnership[k] !== 'object' || Array.isArray(S.equityOwnership[k])))
      S.equityOwnership[k] = null;
  for (const k of ['seq', 'valueLocal', 'sharePlanCooldownUntilIdx', 'coopCooldownUntilIdx'])
    if (!Number.isFinite(Number(S.equityOwnership[k]))) S.equityOwnership[k] = 0;
  /* Weak34-B: vehicles/commute record shell for old saves; the
     owner (vehiclesCommute) repairs the rows inside it. Nothing is
     invented: no licence, motorcycle, classic, company car or
     scheme appears that was never recorded. */
  if (!S.vehiclesCommute || typeof S.vehiclesCommute !== 'object' || Array.isArray(S.vehiclesCommute))
    S.vehiclesCommute = { motoLicence: null, motoTraining: null, motorcycle: null, classic: null,
      companyCar: null, seasonLoan: null, seasonTicket: null, cycleScheme: null, transitPass: null,
      motoAccidents: [], seq: 0, ridingMonths: 0, companyCooldownUntilIdx: 0,
      seasonCooldownUntilIdx: 0, cycleCooldownUntilIdx: 0, classicCooldownUntilIdx: 0 };
  for (const k of ['motoLicence', 'motoTraining', 'motorcycle', 'classic', 'companyCar',
    'seasonLoan', 'seasonTicket', 'cycleScheme', 'transitPass'])
    if (S.vehiclesCommute[k] && (typeof S.vehiclesCommute[k] !== 'object' || Array.isArray(S.vehiclesCommute[k])))
      S.vehiclesCommute[k] = null;
  if (!Array.isArray(S.vehiclesCommute.motoAccidents)) S.vehiclesCommute.motoAccidents = [];
  S.vehiclesCommute.motoAccidents = S.vehiclesCommute.motoAccidents.filter(r => r && typeof r === 'object');
  for (const k of ['seq', 'ridingMonths', 'companyCooldownUntilIdx', 'seasonCooldownUntilIdx',
    'cycleCooldownUntilIdx', 'classicCooldownUntilIdx'])
    if (!Number.isFinite(Number(S.vehiclesCommute[k]))) S.vehiclesCommute[k] = 0;
  if (!S.credentials || typeof S.credentials !== 'object') S.credentials = { licenses: [], languageCerts: [], hajjCompleted: false, umrahCount: 0, zakatLastYearPaid: 0 };
  /* Weak13-E: a bare credentials record ({}) kept its shape and
     the Education tab threw on licenses.includes. Restore the
     arrays here, the one migration point. */
  if (!Array.isArray(S.credentials.licenses)) S.credentials.licenses = [];
  if (!Array.isArray(S.credentials.languageCerts)) S.credentials.languageCerts = [];
  /* IELTS/language certs dedupe (old saves could hold the same exam twice):
     one record per exam id, the latest expiry wins. Languages dedupe too. */
  if (Array.isArray(S.credentials.languageCerts)) {
    const byId = new Map();
    for (const c of S.credentials.languageCerts) {
      if (!c) continue;
      const k = c.id || c.lang || JSON.stringify(c);
      const prev = byId.get(k);
      if (!prev || (c.expiresYear || 0) > (prev.expiresYear || 0)) byId.set(k, c);
    }
    S.credentials.languageCerts = [...byId.values()];
  }
  if (Array.isArray(S.credentials.licenses)) S.credentials.licenses = [...new Set(S.credentials.licenses)];
  if (Array.isArray(S.education?.languages)) S.education.languages = normalizeLanguages(S.education.languages); /* one entry per language, highest level */
  /* v2.6 mortality model: derived records only — no new tracked habits.
     lastCheckupYear feeds cancer staging; agingDebt accumulates fractional
     fitness-slowed decline; cancerHistory tracks remissions (recurrence). */
  if (!S.medical) S.medical = { conditions: [], fertilityScore: 82, healthInsurance: false };
  if (S.medical.lastCheckupYear === undefined) S.medical.lastCheckupYear = null;
  if (S.medical.lastExerciseYear === undefined) S.medical.lastExerciseYear = null;
  if (S.medical.agingDebt === undefined) S.medical.agingDebt = 0;
  if (!S.medical.agingCooldowns) S.medical.agingCooldowns = {};
  if (!Array.isArray(S.medical.cancerHistory)) S.medical.cancerHistory = [];
  /* Prescription records: an older save has none; healthDirectorEngine
     backfills them from servicePeriods when the desk or the turn asks. */
  if (!Array.isArray(S.medical.prescriptions)) S.medical.prescriptions = [];
  normalizeConditions(S); /* one record per condition; managed/treatment agree */
  /* Weak15-E: a string or bare savings-circle/postgrad record
     threw or rendered NaN months on load; restore the shells a
     new life starts with, never invent an enrolment or a circle. */
  if (!S.gamiya || typeof S.gamiya !== 'object'
    || (S.gamiya.active && !Number.isFinite(Number(S.gamiya.monthlyContribution)))) S.gamiya = null;
  /* Weak31-A old saves: the Islamic finance record starts empty,
     never invented; a malformed balance heals to the shell, a real
     balance is kept exact (islamicFinance.ensureIslamicFinance is
     the same repair at every door that reads it). */
  if (S.money && typeof S.money === 'object') {
    if (!S.money.islamic || typeof S.money.islamic !== 'object' || Array.isArray(S.money.islamic))
      S.money.islamic = { savingsBalance: 0, savingsProfitTotal: 0, savingsOpenedIdx: null, savingsLastProfitIdx: null, charityPaidTotal: 0 };
    for (const k of ['savingsBalance', 'savingsProfitTotal', 'charityPaidTotal'])
      S.money.islamic[k] = Number.isFinite(Number(S.money.islamic[k])) ? Math.max(0, Math.round(Number(S.money.islamic[k]) * 100) / 100) : 0;
  }
  if (!S.syndicate) S.syndicate = { registered: false, name: null, joinedYear: null };
  if (!S.postgrad || typeof S.postgrad !== 'object' || Array.isArray(S.postgrad))
    S.postgrad = { active: null, completed: [] };
  if (!Array.isArray(S.postgrad.completed)) S.postgrad.completed = [];
  if (S.postgrad.active && (typeof S.postgrad.active !== 'object'
    || !S.postgrad.active.label
    || !Number.isFinite(Number(S.postgrad.active.monthsLeft))
    || !Number.isFinite(Number(S.postgrad.active.totalMonths)))) S.postgrad.active = null;
  /* Weak20-C: postgrad dismissal history/cooldown and the trades
     record start empty on old saves; nothing is invented for a life
     that never trained. A malformed trades record restores the shell. */
  if (!Array.isArray(S.postgrad.history)) S.postgrad.history = [];
  if (!S.postgrad.dismissedAt || typeof S.postgrad.dismissedAt !== 'object' || Array.isArray(S.postgrad.dismissedAt)) S.postgrad.dismissedAt = {};
  if (!S.trades || typeof S.trades !== 'object' || Array.isArray(S.trades)) S.trades = { active: null, completed: [], history: [] };
  if (!Array.isArray(S.trades.completed)) S.trades.completed = [];
  if (!Array.isArray(S.trades.history)) S.trades.history = [];
  if (S.trades.active && (typeof S.trades.active !== 'object' || !S.trades.active.tradeId
    || !Number.isFinite(Number(S.trades.active.totalMonths)))) S.trades.active = null;
  /* Weak17-on-main: a string creator record ('tech') is no channel;
     the sponsor-pause settlement writes onto the record and threw
     on the string shape weak16-e sweeps. */
  if (!S.creatorChannel || typeof S.creatorChannel !== 'object' || Array.isArray(S.creatorChannel))
    S.creatorChannel = { niche: null, followers: 0, monthlyIncomeLocal: 0 };
  /* Weak28-A old saves: the rights record starts empty, never invented
     for a life that made nothing; malformed lists heal to empty. */
  if (!S.ip || typeof S.ip !== 'object' || Array.isArray(S.ip))
    S.ip = { works: [], patents: [], trademarks: [], licences: [], claims: [] };
  for (const k of ['works', 'patents', 'trademarks', 'licences', 'claims']) {
    if (!Array.isArray(S.ip[k])) S.ip[k] = [];
    S.ip[k] = S.ip[k].filter(r => r && typeof r === 'object');
  }
  /* Weak16-B old saves: hobby skills and language progress start
     empty, language progress seeded from languages already held so a
     B2 holder does not restart from zero. Subscription records are
     corrected to the catalogue price (streaming was stored at a
     modelled $120 a month no household pays; it is $18) and unknown
     kinds are dropped rather than charged by the generic settlement. */
  if (!S.hobbySkills || typeof S.hobbySkills !== 'object' || Array.isArray(S.hobbySkills)) S.hobbySkills = {};
  for (const [k, rec] of Object.entries(S.hobbySkills)) {
    if (!rec || typeof rec !== 'object' || !Number.isFinite(Number(rec.level))) { delete S.hobbySkills[k]; continue; }
    rec.level = Math.max(0, Math.min(100, Number(rec.level)));
    rec.sessions = Math.max(0, Math.round(Number(rec.sessions) || 0));
  }
  if (!S.languageLearning || typeof S.languageLearning !== 'object' || Array.isArray(S.languageLearning)) S.languageLearning = {};
  /* Weak24-A: every citizenship language seeds and heals, not only
     the first four — a held Dutch B1 is progress, not zero. */
  for (const code of Object.keys(LANGUAGE_NAMES)) {
    const rec = S.languageLearning[code];
    const seeded = seededLanguagePoints(S, code);
    if (!rec || typeof rec !== 'object' || !Number.isFinite(Number(rec.points))) {
      if (seeded > 0) S.languageLearning[code] = { points: seeded, sessions: 0, lastMonthIndex: null };
      else delete S.languageLearning[code];
    } else {
      rec.points = Math.max(seeded, Math.min(100, Number(rec.points)));
      rec.sessions = Math.max(0, Math.round(Number(rec.sessions) || 0));
    }
  }
  if (!S.leisureMemberships || typeof S.leisureMemberships !== 'object' || Array.isArray(S.leisureMemberships)) S.leisureMemberships = {};
  for (const [kind, rec] of Object.entries(S.leisureMemberships)) {
    if (!SUBSCRIPTIONS[kind] || !rec || typeof rec !== 'object') { delete S.leisureMemberships[kind]; continue; }
    rec.monthlyUsd = SUBSCRIPTIONS[kind].monthlyUsd;
    if (!Number.isFinite(Number(rec.paidThrough))) rec.paidThrough = 0;
    /* Weak29-B: a contract record heals to finite month indexes; a
       junk one drops back to the rolling membership it was sold as,
       never to an invented term. */
    if (rec.contract) {
      const c = rec.contract;
      if (!CONTRACT_TERMS[kind] || typeof c !== 'object'
          || !Number.isFinite(Number(c.startMonthIndex))
          || !Number.isFinite(Number(c.endsMonthIndex))
          || Number(c.endsMonthIndex) < Number(c.startMonthIndex)) delete rec.contract;
      else {
        c.startMonthIndex = Math.round(Number(c.startMonthIndex));
        c.endsMonthIndex = Math.round(Number(c.endsMonthIndex));
        c.termMonths = Math.max(1, Math.round(Number(c.termMonths) || (c.endsMonthIndex - c.startMonthIndex)));
        c.frozenUntilMonthIndex = Number.isFinite(Number(c.frozenUntilMonthIndex)) ? Math.round(Number(c.frozenUntilMonthIndex)) : 0;
        c.freezeUsed = !!c.freezeUsed;
      }
    }
  }
  if (!S.leisureContractHistory || typeof S.leisureContractHistory !== 'object' || Array.isArray(S.leisureContractHistory))
    S.leisureContractHistory = {};
  for (const [kind, rec] of Object.entries(S.leisureContractHistory)) {
    if (!CONTRACT_TERMS[kind] || !rec || !Number.isFinite(Number(rec.lastEarlyExitMonthIndex)))
      delete S.leisureContractHistory[kind];
  }
  /* Weak25-B old saves: the dependence record starts empty rather
     than invented from past sessions, and a malformed record heals
     to finite 0-100 figures so no panel or tick renders NaN. */
  if (!S.habitDependence || typeof S.habitDependence !== 'object' || Array.isArray(S.habitDependence))
    S.habitDependence = {};
  for (const [kind, rec] of Object.entries(S.habitDependence)) {
    if (!['alcohol', 'smoking', 'gambling', 'painkillers'].includes(kind)
        || !rec || typeof rec !== 'object') { delete S.habitDependence[kind]; continue; }
    rec.level = Math.max(0, Math.min(100, Number(rec.level) || 0));
    rec.peak = Math.max(rec.level, Math.min(100, Number(rec.peak) || 0));
    rec.cleanMonths = Math.max(0, Math.round(Number(rec.cleanMonths) || 0));
    rec.relapses = Math.max(0, Math.round(Number(rec.relapses) || 0));
    if (rec.treatment && (!Number.isFinite(Number(rec.treatment.monthsLeft)) || rec.treatment.monthsLeft <= 0))
      rec.treatment = null;
  }
  if (S.medical && S.medical.sportInjury
      && !Number.isFinite(Number(S.medical.sportInjury.untilMonthIndex)))
    S.medical.sportInjury = null;
  if (!S.skills) {
    S.skills = { charisma: 45, financialIq: 42, fitness: 50, creativity: 44, wasta: 35 };
  }
  if (S.reputation === undefined) S.reputation = 55;
  /* Weak17-D old saves: reputation is a finite 0-100 figure (a
     string/NaN record rendered NaN/100), the civic record starts
     empty rather than invented, and a creator record with no
     finite audience or income is an empty channel, not a NaN one. */
  if (!Number.isFinite(Number(S.reputation))) S.reputation = 55;
  S.reputation = Math.max(0, Math.min(100, Number(S.reputation)));
  if (!S.civic || typeof S.civic !== 'object' || Array.isArray(S.civic))
    S.civic = { votes: [], campaigns: [], office: null };
  if (!Array.isArray(S.civic.votes)) S.civic.votes = [];
  if (!Array.isArray(S.civic.campaigns)) S.civic.campaigns = [];
  /* Weak22-E: a bare or string office record reached the civic
     card and threw on a missing country; the load path applies
     the same validity rule ensureCivic does, so no seat is
     invented and none renders half-recorded. */
  const civicOffice = S.civic.office;
  if (civicOffice && (typeof civicOffice !== 'object' || Array.isArray(civicOffice)
      || !civicOffice.country
      || !Number.isFinite(Number(civicOffice.termEndsMonthIndex))
      || !Number.isFinite(Number(civicOffice.allowanceLocal))))
    S.civic.office = null;
  /* Weak25-C: same validity rule for a former-office pension. */
  const civicPension = S.civic.pension;
  if (civicPension && (typeof civicPension !== 'object' || Array.isArray(civicPension)
      || !civicPension.country
      || !Number.isFinite(Number(civicPension.amountLocal))
      || Number(civicPension.amountLocal) <= 0))
    S.civic.pension = null;
  /* Weak22-E: a bare completed-postgrad entry rendered
     "undefined" on the education tab; only a recorded
     qualification (tier or label) survives the load. */
  if (Array.isArray(S.postgrad?.completed))
    S.postgrad.completed = S.postgrad.completed.filter(pg =>
      pg && typeof pg === 'object' && (pg.tier || pg.label));
  if (S.creatorChannel && typeof S.creatorChannel === 'object') {
    if (!Number.isFinite(Number(S.creatorChannel.followers))) S.creatorChannel.followers = 0;
    if (!Number.isFinite(Number(S.creatorChannel.monthlyIncomeLocal))) S.creatorChannel.monthlyIncomeLocal = 0;
    S.creatorChannel.followers = Math.max(0, Math.round(Number(S.creatorChannel.followers)));
    S.creatorChannel.monthlyIncomeLocal = Math.max(0, Math.round(Number(S.creatorChannel.monthlyIncomeLocal)));
  }
  if (!S.values) {
    S.values = { integrity: 60, familyDevotion: 65, ambitionDrive: 60 };
  }
  if (!Array.isArray(S.pets)) S.pets = [];
  S.pets = S.pets.filter(pt => pt && typeof pt === 'object');
  for (const pt of S.pets) {
    if (!pt.id) pt.id = nextId(S, 'pet');
    if (!pt.name) pt.name = 'Unnamed pet';
    if (!pt.species) pt.species = 'pet';
    if (!pt.adoptedYear) pt.adoptedYear = S.year;
    /* Weak23-E: string pet health/upkeep rendered NaN on the
       pets tab; the recorded defaults stand instead. */
    for (const [k, dflt] of [['health', 80], ['happiness', 75], ['obedience', 45], ['upkeepUsd', 25]])
      if (!Number.isFinite(Number(pt[k]))) pt[k] = dflt;
  }
  /* Weak15-E: a bare business read "sale of undefined" in the
     estate card and a bare staff record carried no wage or name;
     restore ids and plain names, drop non-records. */
  if (Array.isArray(S.career?.businesses)) {
    S.career.businesses = S.career.businesses.filter(b => b && typeof b === 'object');
    for (const b of S.career.businesses) {
      if (!b.id) b.id = nextId(S, 'biz');
      if (!b.name) b.name = 'Unnamed business';
      /* Weak20-E: a string decision-effects record threw in the
         settled month before the decision normaliser ran. */
      if (!Array.isArray(b.decisionEffects)) b.decisionEffects = [];
      b.decisionEffects = b.decisionEffects.filter(e => e && typeof e === 'object');
      /* Weak24-E: a string or bare receivables book threw in
         the settled month and a string invoice list threw on
         every tab that priced the company; a string desk
         record survived as a desk nobody opened. Each desk
         loads as no desk, and a bill book with no invoice
         list loads as an empty book on cash terms. */
      for (const desk of ['competition', 'compliance', 'customers', 'receivables'])
        if (b[desk] && (typeof b[desk] !== 'object' || Array.isArray(b[desk]))) b[desk] = null;
      if (b.competition && !Array.isArray(b.competition.rivals)) b.competition = null;
      if (b.receivables) {
        if (!Array.isArray(b.receivables.invoices)) b.receivables.invoices = [];
        b.receivables.invoices = b.receivables.invoices.filter(x => x && typeof x === 'object');
        for (const inv of b.receivables.invoices)
          for (const k of ['balance', 'original'])
            if (!Number.isFinite(Number(inv[k]))) inv[k] = 0;
        if (!Array.isArray(b.receivables.history)) b.receivables.history = [];
        if (!['cash', 'net30', 'net60'].includes(b.receivables.terms))
          b.receivables.terms = 'cash';
      }
    }
  }
  /* Weak20-E: a string crash record threw wherever the driver
     loading was read (finance and cars tabs, settled month),
     and a string old-age care record threw in the care tick
     when it wrote the price year onto the string. A crash list
     is a list; care with no kind is no arrangement. */
  if (!Array.isArray(S.carCrashes)) S.carCrashes = [];
  S.carCrashes = S.carCrashes.filter(c => c && typeof c === 'object');
  if (S.oldAgeCare && (typeof S.oldAgeCare !== 'object' || Array.isArray(S.oldAgeCare) || !S.oldAgeCare.kind))
    S.oldAgeCare = null;
  /* Weak23-E old-save shapes (disability / continue-as-child /
     eldercare-pet-car / legal): a string civil-loss, case or
     crime-attempt list threw on the legal tabs and the nav, a
     bare case rendered "undefined", a string will threw when
     the will verb wrote onto it, a string disability or
     unknown-kind care record survived as a paying arrangement
     nobody chose, a string dynasty history spread into single
     letters on continue-as-child, a string previous-generation
     journal threw on the timeline, and a string generation
     concatenated instead of counting. Each record loads as
     the empty form of itself; no claim, case, benefit, care
     arrangement or bequest is invented for it. */
  if (S.legal && typeof S.legal === 'object') {
    if (!Array.isArray(S.legal.civilLosses)) S.legal.civilLosses = [];
    S.legal.civilLosses = S.legal.civilLosses.filter(x => x && typeof x === 'object'
      && x.kind && Number.isFinite(Number(x.amount)));
    for (const loss of S.legal.civilLosses)
      if (loss.defendant && typeof loss.defendant !== 'object') delete loss.defendant;
    if (!Array.isArray(S.legal.cases)) S.legal.cases = [];
    S.legal.cases = S.legal.cases.filter(x => x && typeof x === 'object' && x.charge);
    if (!Array.isArray(S.legal.crimeAttempts)) S.legal.crimeAttempts = [];
    S.legal.crimeAttempts = S.legal.crimeAttempts.filter(x => x && typeof x === 'object');
  }
  if (S.willPlan && (typeof S.willPlan !== 'object' || Array.isArray(S.willPlan)))
    S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  if (S.willPlan && typeof S.willPlan === 'object')
    S.willPlan.charityPct = Number.isFinite(Number(S.willPlan.charityPct))
      ? Math.max(0, Math.min(33, Number(S.willPlan.charityPct))) : 0;
  if (S.disabilityBenefit && (typeof S.disabilityBenefit !== 'object' || Array.isArray(S.disabilityBenefit)))
    S.disabilityBenefit = null;
  if (S.disabilityBenefit && typeof S.disabilityBenefit === 'object'
      && !Number.isFinite(Number(S.disabilityBenefit.monthsPaid)))
    S.disabilityBenefit.monthsPaid = 0;
  if (S.oldAgeCare && !['family', 'home_carer', 'care_home'].includes(S.oldAgeCare.kind))
    S.oldAgeCare = null;
  if (S.oldAgeCare && !Number.isFinite(Number(S.oldAgeCare.monthly)))
    S.oldAgeCare.monthly = 0;
  if (S.dynastyHistory && !Array.isArray(S.dynastyHistory)) S.dynastyHistory = [];
  if (Array.isArray(S.dynastyHistory))
    S.dynastyHistory = S.dynastyHistory.filter(x => x && typeof x === 'object');
  if (S.previousGenerationJournal && !Array.isArray(S.previousGenerationJournal))
    S.previousGenerationJournal = [];
  if (Array.isArray(S.previousGenerationJournal))
    S.previousGenerationJournal = S.previousGenerationJournal.filter(x => x && typeof x === 'object');
  if (S.lifeInsurancePayout && (typeof S.lifeInsurancePayout !== 'object' || Array.isArray(S.lifeInsurancePayout)))
    S.lifeInsurancePayout = null;
  /* Weak29-C old-save shapes: protection policies and payouts that
     are not records are no policy and no payout, never a crash in
     the settlement or the estate record. */
  if (S.deathInServicePayout && (typeof S.deathInServicePayout !== 'object' || Array.isArray(S.deathInServicePayout)))
    S.deathInServicePayout = null;
  if (S.incomeProtectionClaim && (typeof S.incomeProtectionClaim !== 'object' || Array.isArray(S.incomeProtectionClaim)))
    S.incomeProtectionClaim = null;
  if (S.insurance && typeof S.insurance === 'object') {
    for (const key of ['life', 'critical', 'income'])
      if (S.insurance[key] && (typeof S.insurance[key] !== 'object' || Array.isArray(S.insurance[key])))
        S.insurance[key] = null;
  }
  if (S.estateSettlement && (typeof S.estateSettlement !== 'object' || Array.isArray(S.estateSettlement)))
    S.estateSettlement = null;
  /* Weak31-D old-save shape: no estate-depth record means no probate
     route, no digital wish and no dormant record was ever made; it
     loads empty and nothing is invented for the years before. */
  if (!S.estateDepth || typeof S.estateDepth !== 'object' || Array.isArray(S.estateDepth))
    S.estateDepth = { probateRoute: null, contestChoice: 'settle', letterOfWishes: false,
      missingSearch: false, digital: { social: null, recoveryInstruction: false, feePaid: 0 },
      dormant: [], tracedPensionAbs: null, dormantReclaimedTotal: 0 };
  else {
    if (!['diy', 'solicitor'].includes(S.estateDepth.probateRoute)) S.estateDepth.probateRoute = null;
    if (!['settle', 'court'].includes(S.estateDepth.contestChoice)) S.estateDepth.contestChoice = 'settle';
    if (!S.estateDepth.digital || typeof S.estateDepth.digital !== 'object' || Array.isArray(S.estateDepth.digital))
      S.estateDepth.digital = { social: null, recoveryInstruction: false, feePaid: 0 };
    if (!Array.isArray(S.estateDepth.dormant)) S.estateDepth.dormant = [];
    S.estateDepth.dormant = S.estateDepth.dormant.filter(r => r && typeof r === 'object'
      && ['bank', 'pension'].includes(r.kind) && Number(r.amount) > 0);
  }
  /* Weak37-D old-save shape: no death-administration record means no
     kin death was ever administered here; it loads empty and no case,
     fee or survivor claim is invented for the years before. */
  if (!S.deathAdmin || typeof S.deathAdmin !== 'object' || Array.isArray(S.deathAdmin))
    S.deathAdmin = { cases: {}, survivor: null, remembrance: {}, anniversarySeen: {} };
  else {
    if (!S.deathAdmin.cases || typeof S.deathAdmin.cases !== 'object' || Array.isArray(S.deathAdmin.cases)) S.deathAdmin.cases = {};
    for (const [id, c] of Object.entries(S.deathAdmin.cases))
      if (!c || typeof c !== 'object' || Array.isArray(c)) delete S.deathAdmin.cases[id];
    if (S.deathAdmin.survivor != null && (typeof S.deathAdmin.survivor !== 'object' || Array.isArray(S.deathAdmin.survivor))) S.deathAdmin.survivor = null;
    if (!S.deathAdmin.remembrance || typeof S.deathAdmin.remembrance !== 'object' || Array.isArray(S.deathAdmin.remembrance)) S.deathAdmin.remembrance = {};
    if (!S.deathAdmin.anniversarySeen || typeof S.deathAdmin.anniversarySeen !== 'object' || Array.isArray(S.deathAdmin.anniversarySeen)) S.deathAdmin.anniversarySeen = {};
  }
  if (S.generation != null && (!Number.isFinite(Number(S.generation)) || Number(S.generation) < 1))
    S.generation = 1;
  else if (S.generation != null) S.generation = Math.round(Number(S.generation));
  if (S.petRehomeWaitUntilTurn != null && !Number.isFinite(Number(S.petRehomeWaitUntilTurn)))
    S.petRehomeWaitUntilTurn = 0;
  /* Weak24-E old-save shapes (education fund): a string
     education fund threw in the settled month when the course
     wrote the balance onto it, and a string or bare funded
     course rendered "undefined" on the children tab and threw
     when settlement marked it paused. A fund with no balance
     is an empty fund where the life is; a course with no
     degree or tuition is no course. */
  for (const person of Object.values(S.people || {})) {
    if (!person || typeof person !== 'object') continue;
    if (person.educationFund
      && (typeof person.educationFund !== 'object' || Array.isArray(person.educationFund)))
      person.educationFund = { balance: 0, country: S.country };
    if (person.educationFund && typeof person.educationFund === 'object') {
      if (!Number.isFinite(Number(person.educationFund.balance)))
        person.educationFund.balance = 0;
      if (!COUNTRIES[person.educationFund.country])
        person.educationFund.country = S.country;
    }
    const course = person.parentFundedCourse;
    if (course && (typeof course !== 'object' || Array.isArray(course)
      || !course.degree || !Number.isFinite(Number(course.monthlyTuition))))
      person.parentFundedCourse = null;
  }
  /* Weak21-E old-save shapes: a citizenship list carrying a bare
     record threw "unknown country" on the passport tab, string
     legal/student months rendered NaN counted months, a string
     ceremony or application list is no booking and no queue, a
     string career market or pension threw wherever the work tabs
     or the settled month wrote onto it, a string pension payout
     threw in the drawdown, and a string receivables list threw
     on the finance tab. Each record loads as the empty form of
     itself; a citizenship list with nothing real left falls back
     to the home country rather than inventing a nationality. */
  if (S.legal && typeof S.legal === 'object') {
    if (!Array.isArray(S.legal.citizenships)) S.legal.citizenships = [];
    S.legal.citizenships = S.legal.citizenships.filter(c => typeof c === 'string' && COUNTRIES[c]);
    if (!S.legal.citizenships.length && (COUNTRIES[S.homeCountry] || COUNTRIES[S.country]))
      S.legal.citizenships = [COUNTRIES[S.homeCountry] ? S.homeCountry : S.country];
    const res = S.legal.residency;
    if (res && typeof res === 'object') {
      for (const k of ['legalMonths', 'studentMonths'])
        if (res[k] != null)
          res[k] = Number.isFinite(Number(res[k])) ? Math.max(0, Math.round(Number(res[k]))) : 0;
    }
    if (S.legal.citizenshipCeremony
      && (typeof S.legal.citizenshipCeremony !== 'object' || !COUNTRIES[S.legal.citizenshipCeremony.country]))
      S.legal.citizenshipCeremony = null;
    if (!Array.isArray(S.legal.pendingVisaApplications)) S.legal.pendingVisaApplications = [];
    S.legal.pendingVisaApplications = S.legal.pendingVisaApplications.filter(a => a && typeof a === 'object');
  }
  if (S.career && typeof S.career === 'object') {
    if (S.career.market && (typeof S.career.market !== 'object' || Array.isArray(S.career.market)))
      S.career.market = null;
    const pen = S.career.market?.pension;
    if (pen && (typeof pen !== 'object' || Array.isArray(pen))) S.career.market.pension = null;
    else if (pen) {
      if (pen.paidOut && (typeof pen.paidOut !== 'object' || Array.isArray(pen.paidOut))) pen.paidOut = null;
      if (!Number.isFinite(Number(pen.pot))) pen.pot = 0;
    }
  }
  if (S.money && typeof S.money === 'object') {
    if (!Array.isArray(S.money.personalReceivables)) S.money.personalReceivables = [];
    S.money.personalReceivables = S.money.personalReceivables.filter(l => l && typeof l === 'object');
    /* Weak30-A: an old save has no family-money record; it starts empty and
       no loan, guarantee or support is invented for the years before. */
    if (!S.money.familyMoney || typeof S.money.familyMoney !== 'object' || Array.isArray(S.money.familyMoney))
      S.money.familyMoney = { loans: [], guarantees: [], support: [], lastClosedAbsByPerson: {}, lastBadAbsByPerson: {}, refusedGuaranteeAbsByPerson: {}, lastTickAbs: null };
    for (const k of ['loans', 'guarantees', 'support']) {
      if (!Array.isArray(S.money.familyMoney[k])) S.money.familyMoney[k] = [];
      S.money.familyMoney[k] = S.money.familyMoney[k].filter(r => r && typeof r === 'object');
    }
    for (const k of ['lastClosedAbsByPerson', 'lastBadAbsByPerson', 'refusedGuaranteeAbsByPerson'])
      if (!S.money.familyMoney[k] || typeof S.money.familyMoney[k] !== 'object' || Array.isArray(S.money.familyMoney[k]))
        S.money.familyMoney[k] = {};
    if (S.money.personalGiftCounts
      && (typeof S.money.personalGiftCounts !== 'object' || Array.isArray(S.money.personalGiftCounts)))
      S.money.personalGiftCounts = {};
  }
  if (Array.isArray(S.housing?.staff)) {
    S.housing.staff = S.housing.staff.filter(st => st && typeof st === 'object');
    for (const st of S.housing.staff) {
      if (!st.id) st.id = nextId(S, 'stf');
      if (!st.name) st.name = 'Household staff';
      if (!Number.isFinite(Number(st.monthlyCostLocal))) st.monthlyCostLocal = 0;
      else st.monthlyCostLocal = Number(st.monthlyCostLocal);
    }
  }
  /* Weak16-E: a bare or string pregnancy read "Expecting baby in
     undefined months" on the marriage card, and a string landlord
     damage list threw on the home and finance cards, which read
     it without the landlord normaliser. A pregnancy with no
     mother or no due month is no pregnancy; damage is a list. */
  if (S.marriage && typeof S.marriage === 'object') {
    const preg = S.marriage.pregnancy;
    if (preg && (typeof preg !== 'object' || Array.isArray(preg) || !preg.motherId)) {
      S.marriage.pregnancy = null;
    } else if (preg) {
      /* A record naming the mother is a pregnancy even when an old
         save left the due month off; it defaults to a full term
         rather than vanishing and reopening the clinic. */
      preg.dueMonths = Number.isFinite(Number(preg.dueMonths))
        && Number(preg.dueMonths) >= 0 && Number(preg.dueMonths) <= 12
        ? Number(preg.dueMonths) : 9;
      if (!Number.isFinite(Number(preg.babyCount)) || Number(preg.babyCount) < 1)
        preg.babyCount = 1;
      else preg.babyCount = Number(preg.babyCount);
    }
  }
  for (const prop of (Array.isArray(S.housing?.properties) ? S.housing.properties : [])) {
    for (const rec of [prop, ...(Array.isArray(prop?.units) ? prop.units : [])]) {
      if (rec && typeof rec === 'object' && rec.landlord
        && typeof rec.landlord === 'object' && !Array.isArray(rec.landlord.damage))
        rec.landlord.damage = [];
    }
  }
  if (S.housing?.playerLease && typeof S.housing.playerLease === 'object'
    && !Array.isArray(S.housing.playerLease.damage))
    S.housing.playerLease.damage = [];
  /* Weak32-A: holiday club / spare room / allotment / leisure home.
     An old save starts with none of them, so loading it moves no
     money; a plausible record keeps every holding exactly. */
  ensureHomeLeisureRecord(S);
  /* Weak33-A: youth pathways (home education, boarding, gap year,
     working holiday, au pair, junior savings). An old save starts
     with none of them, so loading it moves no money; a plausible
     record keeps every pathway exactly. */
  ensureYouthPathwaysRecord(S);
  /* Weak34-A: divorce settlement depth. An old save's orders gain a
     legacy settlement record and no money moves on load. */
  ensureDivorceSettlementRecord(S);
  /* Weak33-C: retrofit / planning / deposit protection / landlord
     licensing. An old save starts with none of them, so loading
     it moves no money; a plausible record keeps every holding. */
  ensureHomeRetrofitRecord(S);
  /* Weak34-D: nomad visa and second homes. An old save starts
     with no application, no stay and no home designated, so
     loading it moves no money. */
  ensureNomadRecord(S);
  /* Weak35-A: luxury ownership. An old save starts owning no
     yacht, jet, horse, art, watch or wine, so loading it
     moves no money. */
  ensureLuxuryRecord(S);
  /* Weak35-B: retirement abroad and pension portability. An old
     save starts with no application and no stay, so loading it
     moves no money and no pension. */
  ensureRetireAbroadRecord(S);
  /* Weak35-C: flatshare / housemates, the tenant side. An old
     save starts with no shared house, so loading it moves no
     money; a plausible tenancy keeps its housemates exactly. */
  ensureFlatshareRecord(S);
  /* Weak35-D: evening/open degree and adult basic skills. An old
     save starts with no course and no certificates, so loading it
     moves no money. */
  ensureAdultLearningRecord(S);
  /* Weak36-B: benefits and support. An old save starts with no
     claim and no overpayment, so loading it moves no money. */
  ensureBenefitsRecord(S);
  /* Weak36-D: property purchase chain, defects and first-home
     schemes. An old save starts with no deal, no deposit
     account and no scheme used, so loading it moves no money. */
  ensurePropertyChainRecord(S);
  /* Weak37-C: school and youth daily life. An old save starts
     with no care arranged, no club joined and no application
     drafted, so loading it moves no money; a plausible record
     keeps every arrangement exactly. */
  ensureSchoolYouthRecord(S);
  /* Weak17-E: a string or bare university record read "studying
     at undefined", "Year undefined/undefined" and NaN months on
     the life and education cards, and settlement threw writing
     the prepaid flag onto a string. A record naming no
     university or programme is no enrolment; a real one keeps
     its numbers as numbers. A string awarded scholarship is
     no award. */
  if (S.education && typeof S.education === 'object') {
    const uni = S.education.university;
    if (uni && (typeof uni !== 'object' || Array.isArray(uni) || !uni.name || !uni.majorLabel)) {
      S.education.university = null;
      if (S.education.stage === 'university') S.education.stage = 'completed';
    } else if (uni) {
      for (const k of ['annualTuition', 'yearInProgram', 'totalYears', 'elapsedMonths', 'scholarshipPct'])
        if (uni[k] !== undefined)
          uni[k] = Number.isFinite(Number(uni[k])) ? Number(uni[k]) : 0;
    }
    const award = S.education.awardedScholarship;
    if (award && (typeof award !== 'object' || Array.isArray(award) || !award.schId))
      S.education.awardedScholarship = null;
  }
  if (!Array.isArray(S.petMemorials)) S.petMemorials = [];
  S.petMemorials = S.petMemorials.filter(m => m && typeof m === 'object');
  for (const m of S.petMemorials) {
    if (!m.name) m.name = 'Unnamed pet';
    if (!m.species) m.species = 'pet';
    if (!m.adoptedYear) m.adoptedYear = S.year;
    if (!m.diedYear) m.diedYear = S.year;
    if (m.ageYears == null) m.ageYears = 0;
  }
  S.prefs ??= {}; if (S.prefs.hardLifeEvents === undefined) S.prefs.hardLifeEvents = true;
  if (!S.insurance || typeof S.insurance !== 'object' || Array.isArray(S.insurance)) {
    S.insurance = { health: false, auto: false, home: false, employerHealth: false };
  }
  /* v2.8 — employer health cover flag (W1 §2e): true when the current job's
     country makes the employer insure you (or the public system covers you).
     Old saves have no such key — backfill it without touching the rest. */
  if (S.insurance.employerHealth === undefined) S.insurance.employerHealth = false;
  if (!S.willPlan) {
    S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  }
  if (!S.timeBudget) {
    S.timeBudget = { focus: 'balanced' }; // balanced | career_surge | wellness_longevity | family_harmony | mastery_iq
  }
  if (!Array.isArray(S.telemetryHistory)) {
    S.telemetryHistory = [];
  }
  if (!Array.isArray(S.legal.touristVisas)) {
    S.legal.touristVisas = [];
  }
  /* v411 review: saves from before passports/citizenships were tracked render the World tab
     against undefined arrays. Init them empty; renderers already show 'none' for empty lists. */
  if (!Array.isArray(S.legal.passports)) S.legal.passports = [];
  if (!Array.isArray(S.legal.citizenships)) S.legal.citizenships = [];
  /* Real Estate must open on any save shape: a null entry, a property
     with no country, or a missing list crashed the whole tab. Records
     are repaired to the life's own country/city, never invented homes. */
  if (!Array.isArray(S.housing.properties)) S.housing.properties = [];
  if (!Array.isArray(S.housing.lands)) S.housing.lands = [];
  S.housing.properties = S.housing.properties.filter(pr => pr && typeof pr === 'object');
  S.housing.lands = S.housing.lands.filter(l => l && typeof l === 'object');
  for (const pr of S.housing.properties) {
    if (!COUNTRIES[pr.country]) pr.country = S.country;
    if (!pr.city) pr.city = S.city;
    if (!pr.id) pr.id = nextId(S, 'prop');
    if (!pr.name) pr.name = 'Home';
    if (!Number.isFinite(Number(pr.conditionPct))) pr.conditionPct = 100;
    /* Weak36-E: a string pending-sale record threw in the monthly
       sale tick, and a bank record whose rate is not a number
       rendered "NaN%/yr" on the home card. The pending sale loads
       as no sale and the rate as unrecorded, which the card
       already omits; the instalment fields still bill. */
    if (pr.salePending && (typeof pr.salePending !== 'object'
        || Array.isArray(pr.salePending))) pr.salePending = null;
    /* Weak36 integration: a string bankLoan is the lender name
       (weak36-A heals it to a mortgage product), not no loan. */
    if (typeof pr.bankLoan === 'string')
      pr.bankLoan = { kind: 'mortgage', lender: /^(mortgage|bank loan|loan)$/i.test(pr.bankLoan.trim()) ? 'Bank' : (pr.bankLoan || 'Bank') };
    else if (pr.bankLoan && (typeof pr.bankLoan !== 'object'
        || Array.isArray(pr.bankLoan))) pr.bankLoan = null;
    else if (pr.bankLoan
        && !Number.isFinite(Number(pr.bankLoan.annualRate)))
      pr.bankLoan.annualRate = null;
    if (!pr.furnishedRooms || typeof pr.furnishedRooms !== 'object') pr.furnishedRooms = {};
    if (!pr.tenantMode) pr.tenantMode = 'long_term';
    /* Weak30-D: tenure truth on every home. A plausible existing
       record is kept exactly; a migrated leasehold is assumed long
       so loading an old life never cuts a value overnight. */
    ensureTenureRecord(pr, S.year, { country: pr.country });
    /* A tenant's name is the tenant person's name, one record: a stale
       landlord copy must not rename Dana into someone else. */
    const tenantPerson = pr.landlord?.tenant?.personId ? S.people?.[pr.landlord.tenant.personId] : null;
    if (tenantPerson && pr.landlord.tenant.name !== tenantPerson.fullName) pr.landlord.tenant.name = tenantPerson.fullName;
    /* Weak30-E: a string unit list crashed the real-estate and
       people tabs and settlement (units.some/find on a string).
       A home whose units are not a list is a single home, which
       every reader already handles as the absent case. */
    if (pr.units !== undefined && !Array.isArray(pr.units)) delete pr.units;
    if (Array.isArray(pr.units)) {
      pr.units = pr.units.filter(u => u && typeof u === 'object');
      for (const u of pr.units) {
        if (u.units !== undefined && !Array.isArray(u.units)) delete u.units;
        if (!COUNTRIES[u.country]) u.country = pr.country;
        if (!u.city) u.city = pr.city;
        if (!u.name) u.name = u.unitLabel || pr.name;
        if (!Number.isFinite(Number(u.conditionPct))) u.conditionPct = pr.conditionPct;
        ensureTenureRecord(u, S.year, { country: u.country }); /* Weak30-D */
      }
    }
  }
  for (const land of S.housing.lands) {
    if (!COUNTRIES[land.country]) land.country = S.country;
    if (!land.city) land.city = S.city;
    if (!land.name) land.name = 'Plot of land';
    if (land.buildProject && typeof land.buildProject !== 'object') land.buildProject = null;
  }
  /* One person, one name: fullName follows first+family on the record,
     so nobody is renamed between screens (the father Stefan/Maximilian
     split) and no absent person's name churns on load. */
  for (const p of Object.values(S.people || {})) {
    if (!p || typeof p !== 'object') continue;
    if (p.firstName && p.familyName) {
      const recordName = `${p.firstName} ${p.familyName}`.trim();
      if (p.fullName !== recordName) p.fullName = recordName;
    }
    /* Weak5-E: the children card maps ch.citizenships and crashed on
       a child record without it (old save / adopted shape). Backfill
       the home citizenship and a full name from the parts present. */
    if (!Array.isArray(p.citizenships) || !p.citizenships.length)
      p.citizenships = [p.nationality || p.residenceCountry || S.country];
    if (!p.fullName && p.firstName)
      p.fullName = `${p.firstName} ${p.familyName || p.lastName || ''}`.trim();
    /* Weak8-E: a record with neither name part left an empty heading
       on the legacy and chapter screens. The family name alone, or a
       plain placeholder, stands until a real name is recorded. */
    if (!p.fullName)
      p.fullName = p.familyName || p.lastName || (p.id === 'player' ? 'You' : 'A person');
    /* Weak23-E: a bare child record threw "unknown country"
       on the death page's continue-as-child button. A person
       with no recorded residence lives where the life is,
       and a string career is no career record. */
    if (!COUNTRIES[p.residenceCountry])
      p.residenceCountry = COUNTRIES[p.nationality] ? p.nationality : S.country;
    if (p.career && (typeof p.career !== 'object' || Array.isArray(p.career))) p.career = {};
  }
  /* A home moved into in a city outranks the seeded village/small-town
     settlement: living in a Dubai flat is not "a village near Dubai",
     and village job/commute rules stop applying once you live in town. */
  if (['owned', 'rent'].includes(S.housing.mode)
    && ['village', 'small_town'].includes(S.housing.settlement)) {
    S.housing.settlement = 'suburb';
  }
    /* Four-lives Slice A: the calendar age follows the date of birth on
     the record, for the player and every NPC. A save whose age field
     drifted from its birth year (Dana read 35 with a birth year sixty
     years back) is repaired to the birth year's age, never the other
     way round: the printed date of birth is the record. The childhood
     yearly turn lands on/after the birthday month, so the same formula
     holds there too. */
  {
    const ageFromDob = (person) => {
      if (!person || !person.birthYear) return null;
      const bm = person.birthMonth || 1;
      return Math.max(0, S.year - person.birthYear - ((S.month || 1) < bm ? 1 : 0));
    };
    /* Only a real drift is repaired. A one-year difference is the
       birthday-month edge the turn engine owns; Dana's 35 against a
       birth year sixty years back is the drift this fixes. */
    const repairAge = (person) => {
      const a = ageFromDob(person);
      if (a != null && Math.abs((person.age || 0) - a) > 1) person.age = a;
    };
    /* NPCs only: the player's age is owned by the turn engine and its
       birthday-month rule, and a test or save that stages a year must
       not have the player aged by this repair. */
    for (const p of Object.values(S.people || {})) {
      if (!p || !p.alive || p.id === 'player') continue;
      repairAge(p);
    }
    /* A birthplace city that did not exist in the birth year is
       repaired to the country's first city of that year, once, while
       the life is still in its home country and has not moved. */
    if (S.country === S.homeCountry && S.player && !cityExistsInYear(S.city, S.player.birthYear)
        && (S.player.age || 0) < 18) {
      S.city = citiesInYear(S.country, S.player.birthYear)[0];
      S.homeCity = S.city;
      if (['small_town', 'village'].includes(S.housing.settlement)) S.housing.settlement = 'suburb';
    }
  }
  /* v3 S1 — the living-world roster: index every person, company,
     school, bank and landlord into S.world (idempotent, additive only). */
  ensureWorld(S);
  if (personIncomeHook) { try { personIncomeHook(S); } catch (_) {} }
  return S;
}

const MONEY_ASK_SCENE_KEYS = new Set(['ev_money_friend_loan', 'ev_friend_asks_loan', 'ev_money_sibling_loan', 'ev_family_sib_borrows_money', 'ev_family_dad_loan_request', 'ev_back_friend_repays_l2', 'ev_friend_borrows_disappears']);
/* Two-lives Slice C (2026-12-18): a decision the player has already made
   elsewhere must not stay on screen. Enrolling from the Education tab
   left the Gazette post-school decision active, so the same choice was
   offered twice. Clearing removes matching active/queued scenes and
   advances the queue, so the next real decision shows instead. */
export function clearScenesByKey(S, match) {
  if (!S || typeof match !== 'function') return 0;
  let cleared = 0;
  if (Array.isArray(S.sceneQueue)) {
    const before = S.sceneQueue.length;
    S.sceneQueue = S.sceneQueue.filter(q => !match(q));
    cleared += before - S.sceneQueue.length;
  }
  if (S.activeScene && match(S.activeScene)) {
    cleared += 1;
    S.activeScene = Array.isArray(S.sceneQueue) && S.sceneQueue.length ? S.sceneQueue.shift() : null;
  }
  return cleared;
}

/* PACING SCENE BUDGET (weak2 slice C). Measured on seeded lives at base
   2aec6839 (presses + scene answers, offer declines counted as answers):
   egy middle seed12345 d.83 316+113=429, usa middle seed12345 d.69
   279+150=429, sau poor seed12345 d.71 307+205=512. The answer load is
   mostly low-stakes flavour: of 205 Saudi answers, 101 were ev_* random
   cards, 18 annual reviews, 9 introductions, 6 drift notices, 7 aging
   signs; only 14 were urgent. A card is LOW-STAKES here only when it is
   an adult, non-urgent, non-navigation random/system card (it carries an
   eventId, or is one of the named repeatable system cards) whose
   category and identity name nothing that changes the life's course.
   Everything else — urgent, milestone/visa/inheritance/marriage/
   children/business/housing/bank/investment, callbacks and story cards
   (cb_/st_/ad_/ev_chain_/ev_back_/ev_memory_), courtship the player
   opted into, the yearly review, and anything naming death, estate,
   divorce, bankruptcy, warnings, job loss, court, visa, hospital,
   diagnosis, eviction, collections, a loan ask or a promotion — is
   EXEMPT and always presented. Player-initiated tab cards carry no
   eventId and are not in the system list, so a button the player just
   pressed can never be budgeted away.
   Low-stakes cards draw from a token bucket: one token per
   SCENE_BUDGET_MONTHS_PER_TOKEN months, at most SCENE_BUDGET_BURST
   banked. A refused card simply does not come up that month — the
   situation never arose, so no decision is dropped and nothing is
   journalled as missed. */
export const SCENE_BUDGET_MONTHS_PER_TOKEN = 14;
export const SCENE_BUDGET_BURST = 2;
const MAJOR_SCENE_CATEGORIES = new Set(['milestone', 'visa', 'inheritance', 'marriage', 'children', 'business', 'housing', 'bank', 'investment']);
const EXEMPT_SCENE_PREFIX = /^(cb_|st_|ad_|ev_chain_|ev_back_|ev_memory_|courtship_|annual_review$|life_review$|life_reflection)/;
const MAJOR_SCENE_WORDS = /death|died|estate|bereav|grief|divorce|bankrupt|warning|redundan|layoff|fired|dismiss|evict|foreclos|collection|deep in debt|overdue|\bcourt\b|lawsuit|legal|visa|deport|pregnan|baby_naming|childbirth|hospital|critical|diagnos|^Medical|surgery|major_relative|accident|crash|arrest|police|jail|prison|conscription|lease_renew|promotion|job_loss|burnout|crisis_|ev_hard_|credit_theft|_loan|backing|asks for/i;
const LOW_SYSTEM_SCENE = /^(drift_notice_|npc_introduction$|aging_|job_offers_|commute_choice$|household_boss$)/;
export function sceneIsLowStakes(S, scene, urgent = false) {
  if (!S || !scene || urgent || scene.urgent || scene.navigation === true) return false;
  if ((S.player?.age || 0) < 18) return false;
  if (!scene.eventId && !LOW_SYSTEM_SCENE.test(String(scene.baseId || scene.key || ''))) return false;
  if (MAJOR_SCENE_CATEGORIES.has(scene.category)) return false;
  const base = String(scene.baseId || scene.key || '');
  if (EXEMPT_SCENE_PREFIX.test(base)) return false;
  if (MAJOR_SCENE_WORDS.test(base + ' ' + String(scene.title || ''))) return false;
  return true;
}
/* A card that must stop a quiet-month bundle the month it lands: it has a
   deadline, a body, a court, a creditor or a job on the line. Everything
   else may wait until the bundle ends (at most QUIET_MONTHS_CAP months,
   the same wait a queued card already had). */
const TIME_CRITICAL_WORDS = /lease_renew|warning|bankrupt|visa|deport|\bcourt\b|lawsuit|evict|foreclos|collection|critical|diagnos|^Medical|hospital|estate|death|died|bereav|divorce|promotion|job_loss|redundan|layoff|fired|dismiss|arrest|jail|prison|conscription|pregnan|baby_naming|overdue|deep in debt/i;
export function sceneIsTimeCritical(scene) {
  if (!scene) return false;
  if (scene.urgent || scene.navigation === true) return true;
  return TIME_CRITICAL_WORDS.test(String(scene.baseId || scene.key || '') + ' ' + String(scene.title || ''));
}
function sceneBudgetTokens(S) {
  const now = (S.year || 0) * 12 + (S.month || 0);
  if (!S.sceneBudget || typeof S.sceneBudget !== 'object') S.sceneBudget = { tokens: SCENE_BUDGET_BURST, lastAbsMonth: now };
  const b = S.sceneBudget;
  if (typeof b.tokens !== 'number' || !isFinite(b.tokens)) b.tokens = SCENE_BUDGET_BURST;
  if (typeof b.lastAbsMonth !== 'number' || !isFinite(b.lastAbsMonth)) b.lastAbsMonth = now;
  if (now > b.lastAbsMonth) {
    b.tokens = Math.min(SCENE_BUDGET_BURST, b.tokens + (now - b.lastAbsMonth) / SCENE_BUDGET_MONTHS_PER_TOKEN);
    b.lastAbsMonth = now;
  }
  return b;
}

export function queueScene(S, scene, urgent = false) {
  if (!S || !scene || !scene.title || !Array.isArray(scene.choices) || !scene.choices.length) return false;
  const key = scene.key || scene.id || scene.title;
  const baseSig = scene.baseId || scene.title;
  const maxPerLife = scene.maxPerLife ?? (urgent ? 3 : 2);
  /* Scene budget: a low-stakes card with no token does not come up. The
     check runs before every cap below so a refused card consumes no
     per-life, per-title or presentation count; the token is spent only
     when the card is actually queued (see prepared below). */
  const lowStakes = sceneIsLowStakes(S, scene, urgent);
  if (lowStakes && sceneBudgetTokens(S).tokens < 1) return false;

  if (!S.sceneCounts) S.sceneCounts = {};
  if (!S.titleCounts) S.titleCounts = {}; // v2.6: title -> times queued (D3 anti-spam)
  /* Slice E scene repeat guard: the identical card (same title, same text)
     may be presented at most three times in a life, however it is keyed and
     whether it calls itself urgent or recurring. The third presentation says
     it has come up before; a fourth expires instead of looping for decades,
     with one journal line saying the situation closed unresolved. Navigation
     menus are exempt: the way forward is never capped away. */
  let sceneText = scene.text;
  /* The presentation count belongs to this card only. It used to sit on
     the state before the cap/duplicate/cooldown refusals below, so a
     refused card's signature was counted against the next card queued. */
  let pendingSig = null;
  if (scene.navigation !== true) {
    if (!S.scenePresentations || typeof S.scenePresentations !== 'object') S.scenePresentations = {};
    /* Amounts and years change between presentations of the same card, so
       they are stripped from the signature or the loop never counts as a
       repeat and never expires. */
    const sig = (String(scene.title) + '|' + String(scene.text || '')).replace(/[\d][\d,.\s]*/g, '#');
    const seen = S.scenePresentations[sig] || 0;
    if (seen >= 3) {
      S.cooldowns = S.cooldowns || {};
      S.cooldowns[key] = (S.turn || 0) + 120;
      recordJournalCapped(S, 'scene_expired_' + String(baseSig).replace(/[\d(),]+/g, '#'),
        [`"${scene.title}" came up again and again without being settled, so it was closed. Life moved on.`], 'life', 1);
      return false;
    }
    if (seen === 2 && sceneText) sceneText = String(sceneText) + ' This has come up before and still needs an answer.';
    pendingSig = sig;
  }
  /* scene.navigation: a pure browse/back/re-entry menu with no reward, charge or journal line of its own. It is exempt from the per-life and per-title caps so the way forward can never be capped away; the active/queue duplicate guard below still applies. */
  const navigation = scene.navigation === true;
  /* scene.recurring: a scene that the career process itself schedules (the yearly review, a formal warning), keyed per year. The per-life and per-title anti-spam caps do not apply: played defect, the cap dropped every review after the third and the third warning. */
  const recurring = scene.recurring === true;
  if (!navigation && !recurring && (S.sceneCounts[baseSig] || 0) >= maxPerLife) return false;

  /* v2.6 anti-spam invariant (the coherence suite's D3 rule): no single
     TITLE may be queued 4+ times in one life, however many repeatable
     events or job-offer bands share that title. Repeatable random events
     allow up to 99 firings per id, so without this the same card ("A Heavy
     Cold", "A Festival in Your Street", "Headhunter & Network Job Leads")
     can legitimately repeat past the defect threshold once lives routinely
     survive to 52+. Urgent life/death milestones are exempt. */
  if (!urgent && !navigation && !recurring) {
    if (!S.titleCounts) S.titleCounts = {};
    if ((S.titleCounts[scene.title] || 0) >= 3) return false;
  }

  /* GAME DESIGN (tuned, not sourced): one money ask from a friend or relative at a time. After any of these ask scenes is queued, no other ask scene is queued for 9 months, so two people never borrow back to back. */
  if (!urgent && (MONEY_ASK_SCENE_KEYS.has(key) || String(key).startsWith('ask_loan_'))) {
    const nowM = (S.year || 0) * 12 + (S.month || 0);
    if (S.lastMoneyAskMonth != null && nowM - S.lastMoneyAskMonth < 9 && nowM >= S.lastMoneyAskMonth) return false;
    S.lastMoneyAskMonth = nowM;
  }

  /* Prevent duplicate identical card in active slot or queue (Fixes D3/D4 permanently!) */
  if (S.activeScene && (S.activeScene.key === key || S.activeScene.title === scene.title)) return false;
  if (S.sceneQueue.some(q => q.key === key || q.title === scene.title)) return false;

  /* Respect cooldowns unless urgent life/death milestone */
  if (!urgent && S.cooldowns[key] && S.turn < S.cooldowns[key]) return false;

  if (!navigation) S.sceneCounts[baseSig] = (S.sceneCounts[baseSig] || 0) + 1;
  if (!urgent && !navigation) {
    if (!S.titleCounts) S.titleCounts = {};
    S.titleCounts[scene.title] = (S.titleCounts[scene.title] || 0) + 1;
  }

  if (pendingSig) {
    S.scenePresentations[pendingSig] = (S.scenePresentations[pendingSig] || 0) + 1;
  }
  delete S.__pendingSceneSig; /* clear any stale signature an old save carries */
  if (lowStakes) sceneBudgetTokens(S).tokens -= 1;
  const prepared = {
    ...scene,
    text: sceneText,
    key,
    baseId: baseSig,
    urgent: !!urgent,
    createdTurn: S.turn,
    createdYear: S.year,
    /* Weak18-D: the month the card was written, so the queue can tell
       a card that still describes now from one parked behind a bundle
       and a queue until its situation is gone. */
    createdAbsMonth: (Number(S.year) || 0) * 12 + (Number(S.month) || 0)
  };

  if (!S.activeScene) {
    S.activeScene = prepared;
    return true;
  }
  if (urgent && !S.activeScene.urgent) {
    S.sceneQueue.unshift(S.activeScene);
    S.activeScene = prepared;
    return true;
  }
  if (urgent) S.sceneQueue.unshift(prepared);
  else S.sceneQueue.push(prepared);
  return true;
}
