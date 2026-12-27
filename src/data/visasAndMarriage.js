/* ============================================================================
   World Life 2.0 — Authentic Bureaucracy, Visas, Gulf Kafala & Marriage Laws
   Covers Student Pipelines (Sperrkonto, CAS, I-20/OPT/H-1B, GIC/PGWP), Gulf
   Sponsorship, Citizenship Rules, and 15-Country Era-Gated Marriage Profiles.
   ========================================================================== */

/* The rich 7875 marriage table lives in megaCareerEduMedical.js; it has no
   imports of its own, so this import cannot cycle. */
import { FULL_MARRIAGE_PROFILES_7875 } from './megaCareerEduMedical.js';

export const GULF_COUNTRIES = ['sau', 'uae'];

/* gaps3-b: the visa-free table and the tourist-foil coverage live in the
   data file, below every engine, so the funeral card (soulEngine, which
   the visa engine imports) reads the same truth the visa desk reads.
   One owner: visaMigrationEngine re-exports VISA_FREE_EDGES and builds
   its consular rows from TOURIST_VISA_COVERS. Qatar/Kuwait stay out. */
export const VISA_FREE_EDGES = {
  uae: ['gbr', 'deu', 'fra', 'ita', 'nld', 'jpn', 'sau', 'che', 'swe', 'sgp', 'bra', 'tur', 'egy'],
  sau: ['uae', 'tur', 'egy'],
  deu: ['gbr', 'usa', 'can', 'jpn', 'fra', 'ita', 'nld', 'che', 'swe', 'aus', 'sgp', 'bra', 'tur'],
  fra: ['gbr', 'usa', 'can', 'jpn', 'deu', 'ita', 'nld', 'che', 'swe', 'aus', 'sgp', 'bra', 'tur'],
  ita: ['gbr', 'usa', 'can', 'jpn', 'deu', 'fra', 'nld', 'che', 'swe', 'aus', 'sgp', 'bra', 'tur'],
  nld: ['gbr', 'usa', 'can', 'jpn', 'deu', 'fra', 'ita', 'che', 'swe', 'aus', 'sgp', 'bra', 'tur'],
  gbr: ['usa', 'can', 'jpn', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'aus', 'sgp', 'bra', 'tur'],
  usa: ['gbr', 'can', 'jpn', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'aus', 'sgp', 'tur'],
  can: ['gbr', 'usa', 'jpn', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'aus', 'sgp', 'tur'],
  aus: ['gbr', 'usa', 'can', 'jpn', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'sgp', 'tur'],
  jpn: ['gbr', 'usa', 'can', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'aus', 'sgp', 'bra', 'tur'],
  sgp: ['gbr', 'usa', 'can', 'jpn', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'aus', 'bra', 'tur', 'ind'],
  che: ['gbr', 'usa', 'can', 'jpn', 'deu', 'fra', 'ita', 'nld', 'swe', 'aus', 'sgp', 'bra', 'tur'],
  swe: ['gbr', 'usa', 'can', 'jpn', 'deu', 'fra', 'ita', 'nld', 'che', 'aus', 'sgp', 'bra', 'tur'],
  tur: ['jpn', 'sgp', 'bra'],
  bra: ['gbr', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'jpn', 'sgp', 'tur']
};
/* Four-lives Slice A: Schengen membership by year. The area opened
   in 1995 (Germany, France, Netherlands among the first), Italy
   joined in 1997, Sweden in 2001 and Switzerland in 2008. A Swiss
   or Swedish trip before its year is a national visa, and there is
   no Schengen visa at all before 1995. */
export const SCHENGEN_FROM = { deu: 1995, fra: 1995, nld: 1995, ita: 1997, swe: 2001, che: 2008 };
export function schengenCoversInYear(year) {
  return Object.keys(SCHENGEN_FROM).filter(c => Number(year) >= SCHENGEN_FROM[c]);
}
export const TOURIST_VISA_COVERS = {
  schengen_c: ['deu', 'fra', 'ita', 'nld', 'swe', 'che'],
  us_b1b2: ['usa'],
  uk_visitor: ['gbr'],
  can_trv: ['can'],
  jpn_evisa: ['jpn']
};

export const GULF_SPONSOR_ARCHETYPES = {
  multinational: {
    id: 'multinational',
    label: 'Multinational Regional HQ',
    paysOnTimeChance: 0.99,
    renewsPermitChance: 0.98,
    grantsTransferNocChance: 0.94,
    grantsExitReentryChance: 0.99,
    withholdsPassport: false,
    desc: 'Global HR following the rules, medical insurance for dependents, and clean mobility.'
  },
  generous: {
    id: 'generous',
    label: 'Reputable Local Conglomerate',
    paysOnTimeChance: 0.96,
    renewsPermitChance: 0.95,
    grantsTransferNocChance: 0.78,
    grantsExitReentryChance: 0.95,
    withholdsPassport: false,
    desc: 'Respects contracts, pays annual flights, and rewards loyalty.'
  },
  fair: {
    id: 'fair',
    label: 'Standard Private Employer',
    paysOnTimeChance: 0.90,
    renewsPermitChance: 0.90,
    grantsTransferNocChance: 0.60,
    grantsExitReentryChance: 0.86,
    withholdsPassport: false,
    desc: 'Follows labour law reasonably, though paperwork moves slowly.'
  },
  strict: {
    id: 'strict',
    label: 'Strict Traditional Kafeel',
    paysOnTimeChance: 0.84,
    renewsPermitChance: 0.86,
    grantsTransferNocChance: 0.28,
    grantsExitReentryChance: 0.62,
    withholdsPassport: false,
    desc: 'Demands long hours and resists early contract transfers.'
  },
  exploitative: {
    id: 'exploitative',
    label: 'Exploitative Contracting Sponsor',
    paysOnTimeChance: 0.56,
    renewsPermitChance: 0.68,
    grantsTransferNocChance: 0.10,
    grantsExitReentryChance: 0.35,
    withholdsPassport: true,
    desc: 'Delayed wages, contract bait-and-switch risk, and blocked transfers.'
  },
  family_sponsor: {
    id: 'family_sponsor',
    label: 'Relative’s Establishment',
    paysOnTimeChance: 0.88,
    renewsPermitChance: 0.94,
    grantsTransferNocChance: 0.75,
    grantsExitReentryChance: 0.90,
    withholdsPassport: false,
    desc: 'Safe legal cover, mixed with heavy family expectations and blurred boundaries.'
  },
  ghost: {
    id: 'ghost',
    label: '"Free Visa" Paper Sponsor',
    paysOnTimeChance: 0.0,
    renewsPermitChance: 0.45,
    grantsTransferNocChance: 0.70,
    grantsExitReentryChance: 0.75,
    withholdsPassport: false,
    desc: 'Illegal paper sponsorship: no salary paid, you hustle freelance cash work under inspection risk.'
  }
};

/* Batch33 playtest: a 1982 Gulf card offered a "Direct Online
   Application". Before home internet, the same direct route was by
   post; one label function so card, lock, fee and journal agree. */
export function gulfChannelLabel(ch, year) {
  if (ch?.id === 'direct_portal' && Number(year) < 2000) return 'Direct Application by Post';
  return ch?.label || '';
}
export const GULF_ENTRY_CHANNELS = [
  {
    id: 'headhunt',
    label: 'Direct Multinational Headhunt',
    reqDegree: true,
    minExpYears: 3,
    upfrontFeeUsd2026: 0,
    scamRisk: 0.0,
    baseSuccess: 0.34,
    salaryMult: 1.38,
    sponsors: ['multinational', 'generous']
  },
  {
    id: 'internal_transfer',
    label: 'Regional Office Transfer',
    reqEmployed: true,
    minExpYears: 2,
    upfrontFeeUsd2026: 0,
    scamRisk: 0.0,
    baseSuccess: 0.48,
    salaryMult: 1.28,
    sponsors: ['multinational', 'fair']
  },
  {
    id: 'friend_wasta',
    label: 'Expat Friend Referral (Wasta)',
    reqExpatContact: true,
    minExpYears: 0,
    upfrontFeeUsd2026: 0,
    scamRisk: 0.0,
    baseSuccess: 0.68,
    salaryMult: 1.05,
    sponsors: ['fair', 'generous']
  },
  {
    id: 'direct_portal',
    label: 'Direct Online Application',
    reqDegree: false,
    minExpYears: 1,
    upfrontFeeUsd2026: 0,
    scamRisk: 0.02,
    baseSuccess: 0.30,
    salaryMult: 1.00,
    sponsors: ['fair', 'strict', 'generous']
  },
  {
    id: 'agency',
    label: 'Manpower Recruitment Agency',
    reqDegree: false,
    minExpYears: 0,
    upfrontFeeUsd2026: 2600,
    scamRisk: 0.22,
    baseSuccess: 0.64,
    salaryMult: 0.82,
    sponsors: ['strict', 'exploitative', 'fair']
  },
  {
    id: 'free_visa',
    label: '"Free Visa" Broker (High Risk)',
    reqDegree: false,
    minExpYears: 0,
    upfrontFeeUsd2026: 4200,
    scamRisk: 0.35,
    baseSuccess: 0.82,
    salaryMult: 0.0,
    sponsors: ['ghost']
  }
];

export const STUDY_ABROAD_PIPELINES = {
  deu: {
    country: 'deu',
    visaName: 'German National Student Visa (§16b)',
    requirementLabel: 'Sperrkonto (Blocked Account)',
    blockedAccountKind: 'Sperrkonto',
    blockedAmountLocal2026: 11208, // EUR
    monthlyReleaseLocal2026: 934,
    visaFeeUsd2026: 90,
    partTimeWorkAllowed: true,
    postStudyVisaName: '18-Month Job-Seeker Permit',
    postStudyMonths: 18,
    skilledVisaName: 'EU Blue Card / Skilled Worker',
    prYears: 4,
    citizenshipYears: 5
  },
  gbr: {
    country: 'gbr',
    visaName: 'UK Student Route Visa (CAS)',
    requirementLabel: 'CAS + 28-Day Maintenance Funds + IHS',
    blockedAmountLocal2026: 0, // Must hold proof in account, not locked by state, but IHS + visa fee charged
    requiredProofLocal2026: 12006, // GBP
    visaFeeUsd2026: 1650, // Includes IHS healthcare surcharge
    partTimeWorkAllowed: true,
    postStudyVisaName: '2-Year Graduate Route (PSW)',
    postStudyMonths: 24,
    skilledVisaName: 'Skilled Worker Visa (CoS)',
    prYears: 5, // ILR
    citizenshipYears: 6
  },
  usa: {
    country: 'usa',
    visaName: 'US F-1 Student Visa (I-20 & SEVIS)',
    requirementLabel: 'Form I-20 Proof of Funds + 214(b) Embassy Interview',
    blockedAmountLocal2026: 0,
    requiredProofLocal2026: 28000, // USD
    visaFeeUsd2026: 535, // SEVIS $350 + MRV $185
    partTimeWorkAllowed: false, // On-campus only until CPT/OPT
    postStudyVisaName: 'F-1 OPT / STEM OPT',
    postStudyMonths: 12,
    stemPostStudyMonths: 36,
    skilledVisaName: 'H-1B Specialty Occupation (Lottery)',
    h1bLotteryChance: 0.34,
    prYears: 5, // Employer Green Card
    citizenshipYears: 10
  },
  can: {
    country: 'can',
    visaName: 'Canadian Study Permit (LOA + PAL + GIC)',
    requirementLabel: 'Guaranteed Investment Certificate (GIC)',
    blockedAccountKind: 'Canadian GIC',
    blockedAmountLocal2026: 20635, // CAD locked, released over 12 months
    monthlyReleaseLocal2026: 1720,
    visaFeeUsd2026: 210,
    partTimeWorkAllowed: true,
    postStudyVisaName: '3-Year Post-Graduation Work Permit (PGWP)',
    postStudyMonths: 36,
    skilledVisaName: 'Express Entry CRS Skilled Worker',
    prYears: 3,
    citizenshipYears: 6
  },
  che: {
    country: 'che',
    visaName: 'Swiss National Visa D + Residence Permit B (Education)',
    requirementLabel: 'Proof of Funds CHF 21,000/yr (canton-set)',
    blockedAmountLocal2026: 0, // Proof in a Swiss bank account in the student's name, not locked by the state (Zurich/St. Gallen require a Swiss bank)
    requiredProofLocal2026: 21000, // CHF per academic year (Zurich 21,000; Geneva ~24,000; FNIA art. 27 / SEM)
    monthlyReleaseLocal2026: 1750,
    visaFeeUsd2026: 90, // National Visa D fee EUR 90 (Swiss Embassy fee schedule, 1 Apr 2026); VFS notes student applications are generally free of charge for some nationalities
    partTimeWorkAllowed: true, // Max 15 h/week during term, only after 6 months of study; full-time in breaks (SEM)
    postStudyVisaName: '6-Month Job-Seeker Extension (FNIA art. 21(3))',
    postStudyMonths: 6,
    skilledVisaName: 'Swiss Work Permit B (employer-sponsored, quota)',
    prYears: 10, // C settlement permit after 10 years (early C after 5 for well-integrated, FNIA art. 34(4))
    citizenshipYears: 10 // Ordinary naturalisation, Swiss Citizenship Act art. 9; C permit required; dual citizenship allowed
  },
  swe: {
    country: 'swe',
    visaName: 'Swedish Residence Permit for Studies (Migrationsverket)',
    requirementLabel: 'Maintenance Funds SEK 10,656/mo (2026)',
    blockedAmountLocal2026: 0, // Show bank assets / scholarship / sponsor; no locked blocked account (Migrationsverket)
    requiredProofLocal2026: 106560, // SEK 10,656/mo x 10 months (Migrationsverket, applications in 2026)
    monthlyReleaseLocal2026: 10656,
    visaFeeUsd2026: 158, // SEK 1,500 adult application fee (Migrationsverket, 2026) at 9.50 SEK/USD
    partTimeWorkAllowed: true, // Max 15 h/week in term for permits granted on/after 11 Jun 2026; no limit in Jun-Aug
    postStudyVisaName: '12-Month Job-Seeking Residence Permit',
    postStudyMonths: 12, // Up to 12 months after bachelor's/master's; 12-18 months after a PhD
    skilledVisaName: 'Swedish Work Permit (Migrationsverket)',
    prYears: 4, // Permanent residence after 4 years of work permits within 7 years
    citizenshipYears: 8 // From 6 Jun 2026 (Govt Bill 2025/26:175); was 5 before
  },
  tur: {
    country: 'tur',
    visaName: 'Turkish Student Entry Visa + Student Residence Permit',
    requirementLabel: 'Proof of Funds ~$500/mo (bank statement)',
    blockedAmountLocal2026: 0, // No fixed blocked amount; bank statement / scholarship / sponsor letter (Göç İdaresi)
    requiredProofLocal2026: 258000, // TRY: ~$6,000/yr ($500/mo) at 43 TRY/USD (2026 exchange rate); consulates cite $5,000-7,000/yr
    monthlyReleaseLocal2026: 21500,
    visaFeeUsd2026: 60, // Single-entry student visa $60 (Turkish consulates 2026; $185 for US citizens); residence permit card fee 964 TL on arrival
    partTimeWorkAllowed: true, // Undergraduates after the first year, max 24 h/week with a work permit (Law 6735); postgraduates from year one
    postStudyVisaName: '12-Month Job-Seeking Short-Term Residence Permit',
    postStudyMonths: 12, // One-year permit for graduates of Turkish universities (METU); extendable a further year
    skilledVisaName: 'Turkish Work Permit (Çalışma İzni, employer-sponsored)',
    prYears: 8, // Long-term residence permit after 8 years continuous (Law 6458 art. 42-43; student years count at half)
    citizenshipYears: 5 // Ordinary naturalisation, Law 5901 art. 11; 3 years if married to a Turkish citizen
  }
};

export const SKILLED_MIGRATION_RULES = {
  egy: { prYears: 10, citizenshipNaturalization: false, workVisaName: 'Egyptian Work Permit' },
  sau: { prYears: null, citizenshipNaturalization: false, workVisaName: 'Saudi Work Iqama', premiumResidency2026: 800000 },
  uae: { prYears: null, citizenshipNaturalization: false, workVisaName: 'UAE Employment Residence Visa', goldenVisaStartYear: 2019 },
  gbr: { prYears: 5, citizenshipYears: 6, citizenshipNaturalization: true, workVisaName: 'UK Skilled Worker Visa' },
  usa: { prYears: 5, citizenshipYears: 10, citizenshipNaturalization: true, workVisaName: 'US H-1B / L-1 Visa' },
  deu: { prYears: 4, citizenshipYears: 5, citizenshipNaturalization: true, workVisaName: 'EU Blue Card (Germany)' },
  can: { prYears: 3, citizenshipYears: 6, citizenshipNaturalization: true, workVisaName: 'Canadian Work Permit / Express Entry' },
  aus: { prYears: 4, citizenshipYears: 5, citizenshipNaturalization: true, workVisaName: 'Subclass 482 / 189 Skilled Visa' },
  nld: { prYears: 5, citizenshipYears: 5, citizenshipNaturalization: true, workVisaName: 'Dutch Highly Skilled Migrant (HSM)' },
  fra: { prYears: 5, citizenshipYears: 5, citizenshipNaturalization: true, workVisaName: 'Passeport Talent' },
  jpn: { prYears: 8, citizenshipYears: 10, citizenshipNaturalization: true, workVisaName: 'Engineer / Highly Skilled Professional Visa' },
  ita: { prYears: 5, citizenshipYears: 10, citizenshipNaturalization: true, workVisaName: 'Nulla Osta Lavoro / EU Blue Card' },
  sgp: { prYears: 4, citizenshipYears: 8, citizenshipNaturalization: true, workVisaName: 'Singapore Employment Pass (EP)' },
  bra: { prYears: 4, citizenshipYears: 5, citizenshipNaturalization: true, workVisaName: 'VITEM V Work Visa' },
  ind: { prYears: 7, citizenshipYears: 12, citizenshipNaturalization: true, workVisaName: 'Indian Employment Visa' },
  che: { prYears: 10, citizenshipYears: 10, citizenshipNaturalization: true, workVisaName: 'Swiss Work Permit B (quota, employer-sponsored)' }, // C permit after 10 years (early C after 5 for well-integrated, FNIA art. 34(4)); citizenship 10 years, SCA art. 9
  swe: { prYears: 4, citizenshipYears: 8, citizenshipNaturalization: true, workVisaName: 'Swedish Work Permit (Migrationsverket)' }, // PR after 4 years of work permits within 7; citizenship 8 years from 6 Jun 2026 (Govt Bill 2025/26:175; was 5)
  tur: { prYears: 8, citizenshipYears: 5, citizenshipNaturalization: true, workVisaName: 'Turkish Work Permit (Çalışma İzni, employer-sponsored)' } // Long-term residence after 8 years (Law 6458 art. 42); citizenship 5 years (Law 5901 art. 11; 3 if married to a Turkish citizen)
};

/* Weak21-A: naturalisation law per country, one table the eligibility
   owner reads. Every figure here is modelled (labelled wherever the
   player sees it): dual = may a new citizen keep another citizenship,
   language = the level the record must show, selfSupport = the route
   asks for your own income, birth = how a baby born there is treated.
   Germany is era-gated in the engine: dual only from July 2024. */
export const NATURALISATION_LAW = {
  egy: { dual: 'no_route', language: { name: 'Arabic', points: 55, word: 'B1' }, selfSupport: false, birth: 'descent', modelled: true },
  sau: { dual: 'no_route', language: { name: 'Arabic', points: 55, word: 'B1' }, selfSupport: true, birth: 'descent', modelled: true },
  uae: { dual: 'no_route', language: { name: 'Arabic', points: 55, word: 'B1' }, selfSupport: true, birth: 'descent', modelled: true },
  gbr: { dual: 'allowed', language: { name: 'English', points: 55, word: 'B1' }, selfSupport: false, birth: 'conditional', modelled: true },
  usa: { dual: 'allowed', language: { name: 'English', points: 35, word: 'A2' }, selfSupport: false, birth: 'jus_soli', modelled: true },
  deu: { dual: 'allowed', language: { name: 'German', points: 55, word: 'B1' }, selfSupport: true, birth: 'conditional', modelled: true },
  can: { dual: 'allowed', language: { name: 'English', points: 35, word: 'A2' }, selfSupport: false, birth: 'jus_soli', modelled: true },
  aus: { dual: 'allowed', language: { name: 'English', points: 35, word: 'A2' }, selfSupport: false, birth: 'conditional', modelled: true },
  nld: { dual: 'renounce', language: { name: 'Dutch', points: 35, word: 'A2' }, selfSupport: false, birth: 'conditional', modelled: true },
  fra: { dual: 'allowed', language: { name: 'French', points: 55, word: 'B1' }, selfSupport: true, birth: 'conditional', modelled: true },
  jpn: { dual: 'renounce', language: { name: 'Japanese', points: 35, word: 'A2' }, selfSupport: true, birth: 'descent', modelled: true },
  ita: { dual: 'allowed', language: { name: 'Italian', points: 55, word: 'B1' }, selfSupport: true, birth: 'descent', modelled: true },
  sgp: { dual: 'renounce', language: { name: 'English', points: 35, word: 'A2' }, selfSupport: true, birth: 'descent', modelled: true },
  bra: { dual: 'allowed', language: { name: 'Portuguese', points: 35, word: 'A2' }, selfSupport: false, birth: 'jus_soli', modelled: true },
  ind: { dual: 'renounce', language: { name: 'Hindi', points: 35, word: 'A2' }, selfSupport: false, birth: 'descent', modelled: true },
  che: { dual: 'allowed', language: { name: 'German', points: 55, word: 'B1' }, selfSupport: true, birth: 'descent', modelled: true },
  swe: { dual: 'allowed', language: { name: 'Swedish', points: 35, word: 'A2' }, selfSupport: true, birth: 'descent', modelled: true },
  tur: { dual: 'allowed', language: { name: 'Turkish', points: 35, word: 'A2' }, selfSupport: true, birth: 'descent', modelled: true }
};

/* How a baby's citizenships are decided, one owner: descent from both
   parents, birthright where the law gives it, a settled parent where
   that is the rule, and never a stateless baby. */
export function childCitizenshipsAtBirth({ birthCountry, parentCitizenships = [], otherParentCitizenships = [], parentResidencyKind = null }) {
  const set = new Set([...parentCitizenships, ...otherParentCitizenships].filter(Boolean));
  const law = NATURALISATION_LAW[birthCountry];
  if (law?.birth === 'jus_soli') set.add(birthCountry);
  else if (law?.birth === 'conditional'
    && (set.has(birthCountry) || parentResidencyKind === 'permanent_resident')) set.add(birthCountry);
  if (!set.size) set.add(birthCountry); /* statelessness guard (modelled) */
  return [...set];
}


/* ============================================================================
   15-COUNTRY ERA-GATED MARRIAGE, FAMILY & INHERITANCE PROFILES
   ========================================================================== */
export const MARRIAGE_PROFILES = {
  egy: {
    country: 'egy',
    minAgeYearGate: { default: 18, before2008Female: 16 },
    cohabitationLegal: false,
    polygamyAllowedForMuslimMen: true,
    guardianRole: 'traditional_wali_fatiha',
    requiresPremaritalMedical: true,
    medicalScreeningStartYear: 2008,
    mixedMarriagePermitRequired: false,
    hasShabkaGold: true,
    shabkaGramsTiers: { modest: 22, standard: 48, generous: 95 },
    hasMahr: true,
    mahrPrompt2026: { modest: 25000, standard: 75000, generous: 200000 },
    mahrDeferred2026: { modest: 60000, standard: 150000, generous: 400000 },
    hasQaimaList: true, // قائمة المنقولات الزوجية: Bride's furnishings contract enforceable in court
    gehazBrideSharePct: 0.40,
    housingExpectation: 'owned_or_long_lease',
    khulaAvailableFromYear: 2000, // Law No. 1 of 2000
    propertyRegime: 'separate_property_with_qaima',
    inheritanceModel: 'sharia_faraid',
    venues2026: [
      { id: 'family_home', label: 'Family Home Katb Ketab & Dinner', cost: 35000, prestige: 3 },
      { id: 'open_club', label: 'Armed Forces / Sporting Club Open Garden', cost: 145000, prestige: 6 },
      { id: 'nile_ballroom', label: '5-Star Nile Hotel Ballroom', cost: 520000, prestige: 9 }
    ]
  },

  sau: {
    country: 'sau',
    minAgeYearGate: { default: 18, before2019: 16 },
    cohabitationLegal: false,
    polygamyAllowedForMuslimMen: true,
    guardianRole: 'statutory_wali_and_bride_consent', // Codified Royal Decree M/73 (2022)
    requiresPremaritalMedical: true, // Mandatory Saudi premarital genetic/infectious screening (2004+)
    medicalScreeningStartYear: 2004,
    mixedMarriagePermitRequired: true, // Tasreeh Zawaj required for Saudi + non-Saudi
    mixedMarriageMinCitizenAge: 25,
    hasShabkaGold: true,
    shabkaGramsTiers: { modest: 20, standard: 45, generous: 90 },
    hasMahr: true,
    mahrPrompt2026: { modest: 35000, standard: 65000, generous: 130000 }, // SAR
    mahrDeferred2026: { modest: 10000, standard: 25000, generous: 60000 },
    hasQaimaList: false,
    gehazBrideSharePct: 0.0, // Groom furnishes marital home in Saudi custom
    housingExpectation: 'independent_marital_home',
    khulaAvailableFromYear: 1960,
    propertyRegime: 'separate_property',
    inheritanceModel: 'sharia_faraid',
    venues2026: [
      { id: 'family_majlis', label: 'Family Majlis & Istiraha Reception', cost: 28000, prestige: 4 },
      { id: 'qasr_afrah', label: 'Qasr Al-Afrah Wedding Hall (Men & Women Halls)', cost: 85000, prestige: 7 },
      { id: 'riyadh_hotel', label: '5-Star Riyadh / Jeddah Luxury Ballroom', cost: 240000, prestige: 10 }
    ]
  },

  uae: {
    country: 'uae',
    minAgeYearGate: { default: 18 },
    cohabitationLegal: false, // Decriminalized late 2020, civil marriage for non-Muslims from 2022
    cohabitationDecriminalizedYear: 2021,
    civilExpatMarriageFromYear: 2022,
    polygamyAllowedForMuslimMen: true,
    guardianRole: 'statutory_wali_or_civil_expat',
    requiresPremaritalMedical: true,
    medicalScreeningStartYear: 2005,
    mixedMarriagePermitRequired: true, // Emirati marrying foreigner requires court/official approval
    mixedMarriageMinCitizenAge: 23,
    hasShabkaGold: true,
    shabkaGramsTiers: { modest: 20, standard: 50, generous: 100 },
    hasMahr: true,
    mahrPrompt2026: { modest: 20000, standard: 50000, generous: 100000 }, // AED (UAE law caps statutory prompt/deferred ceilings for nationals, though gifts vary)
    mahrDeferred2026: { modest: 30000, standard: 50000, generous: 100000 },
    hasQaimaList: false,
    gehazBrideSharePct: 0.0,
    housingExpectation: 'independent_marital_home',
    khulaAvailableFromYear: 2005,
    propertyRegime: 'separate_property',
    inheritanceModel: 'sharia_or_registered_expat_will',
    venues2026: [
      { id: 'majlis_civil', label: 'Family Majlis / Abu Dhabi Civil Court Ceremony', cost: 18000, prestige: 4 },
      { id: 'marina_hall', label: ' Creek / Corniche Banquet Hall', cost: 95000, prestige: 7 },
      { id: 'palm_ballroom', label: '5-Star Jumeirah / Saadiyat Resort Ballroom', cost: 290000, prestige: 10 }
    ]
  },

  gbr: {
    country: 'gbr',
    minAgeYearGate: { default: 18, before2023WithConsent: 16 },
    cohabitationLegal: true,
    polygamyAllowedForMuslimMen: false,
    guardianRole: 'none',
    requiresPremaritalMedical: false,
    mixedMarriagePermitRequired: false,
    hasShabkaGold: false,
    hasMahr: false,
    hasQaimaList: false,
    prenupEnforceability: 'persuasive_post_2010',
    noFaultDivorceFromYear: 2022, // Divorce, Dissolution and Separation Act 2020 in force 6 Apr 2022
    propertyRegime: 'equitable_needs_sharing',
    inheritanceModel: 'civil_statutory',
    venues2026: [
      { id: 'registry', label: 'Town Hall Registry Office & Pub Dinner', cost: 2800, prestige: 3 },
      { id: 'country_barn', label: 'Countryside Manor / Barn Reception', cost: 19500, prestige: 7 },
      { id: 'mayfair_hotel', label: 'Luxury London / Estate Wedding', cost: 52000, prestige: 9 }
    ]
  },

  usa: {
    country: 'usa',
    minAgeYearGate: { default: 18 },
    cohabitationLegal: true,
    polygamyAllowedForMuslimMen: false,
    guardianRole: 'none',
    requiresPremaritalMedical: false,
    mixedMarriagePermitRequired: false,
    hasShabkaGold: false,
    hasMahr: false,
    hasQaimaList: false,
    prenupEnforceability: 'strong_written_contract',
    noFaultDivorceFromYear: 1970,
    propertyRegime: 'marital_equitable_50_50',
    inheritanceModel: 'civil_statutory',
    venues2026: [
      { id: 'courthouse', label: 'City Courthouse & Intimate Dinner', cost: 3200, prestige: 3 },
      { id: 'garden_venue', label: 'Botanical Garden / Vineyard Venue', cost: 28000, prestige: 7 },
      { id: 'plaza_gala', label: 'Grand Hotel Black-Tie Reception', cost: 78000, prestige: 9 }
    ]
  },

  deu: {
    country: 'deu',
    minAgeYearGate: { default: 18 },
    cohabitationLegal: true,
    polygamyAllowedForMuslimMen: false,
    guardianRole: 'none',
    requiresPremaritalMedical: false,
    mixedMarriagePermitRequired: false,
    hasShabkaGold: false,
    hasMahr: false,
    hasQaimaList: false,
    prenupEnforceability: 'strong_notarized', // Ehevertrag
    noFaultDivorceFromYear: 1977,
    separationMonthsRequired: 12, // Trennungsjahr
    propertyRegime: 'zugewinngemeinschaft', // Community of accrued gains
    inheritanceModel: 'civil_statutory',
    venues2026: [
      { id: 'standesamt', label: 'Standesamt Civil Ceremony & Café', cost: 2600, prestige: 3 },
      { id: 'landgut', label: 'Schloss / Countryside Feier', cost: 18000, prestige: 7 },
      { id: 'grand_schloss', label: 'Historic Castle Weekend Celebration', cost: 45000, prestige: 9 }
    ]
  },

  can: {
    country: 'can',
    minAgeYearGate: { default: 18 },
    cohabitationLegal: true,
    polygamyAllowedForMuslimMen: false,
    guardianRole: 'none',
    requiresPremaritalMedical: false,
    mixedMarriagePermitRequired: false,
    hasShabkaGold: false,
    hasMahr: false,
    hasQaimaList: false,
    prenupEnforceability: 'strong_domestic_contract',
    noFaultDivorceFromYear: 1968,
    propertyRegime: 'marital_equitable_50_50',
    inheritanceModel: 'civil_statutory',
    venues2026: [
      { id: 'city_hall', label: 'City Hall Ceremony & Bistro', cost: 3500, prestige: 3 },
      { id: 'lakeside', label: 'Lakeside Lodge Reception', cost: 26000, prestige: 7 },
      { id: 'fairmont', label: 'Château / Luxury Hotel Gala', cost: 65000, prestige: 9 }
    ]
  }
};

/* ============================================================================
   Merged marriage profiles (World Life 2.1)
   The flat MARRIAGE_PROFILES table above is the engine's own shape (7
   explicit countries). The rich 7875 table in megaCareerEduMedical.js
   carries every country and era, including the recognised-union lists,
   mahr/shabka/gehaz customs, venues and costs. getMarriageProfile returns
   ONE merged profile: the flat fields the engine reads, plus the
   era-resolved recognisedUnions and civilUnionNonMuslimOnly that the
   union-type derivation reads (schema.js readRecognizedUnions /
   readCivilUnionNonMuslimOnly check the flat fields first), plus the merged
   7875 leaves as `fullProfile` (common + era override, leaf objects
   intact). The 7 explicit flat entries are kept verbatim as the base —
   nothing the engine already relies on changes value. Countries with no
   explicit flat entry are derived from their 7875 leaves instead of the
   old generic fx fallback.
   ========================================================================== */

/* Era band for a year, clamped to the seven bands the 7875 profiles carry. */
function wlMarriageEraBand(year) {
  const y = Number(year) || 2026;
  if (y < 1970) return '1960s';
  if (y < 1980) return '1970s';
  if (y < 1990) return '1980s';
  if (y < 2000) return '1990s';
  if (y < 2010) return '2000s';
  if (y < 2020) return '2010s';
  return '2020s';
}

/* Merge a 7875 profile's common leaves with one era's overrides. Leaf
   objects stay intact ({v, src, modelled}); the era wins where it carries
   the leaf. Sub-objects (e.g. costs.venues) are taken whole from the era
   when present, otherwise from common. */
function wlMergeFullProfile(entry, band) {
  const merged = {};
  const era = (entry.eras && entry.eras[band]) || {};
  const sections = new Set([...Object.keys(entry.common || {}), ...Object.keys(era)]);
  for (const sec of sections) {
    merged[sec] = {};
    const cSec = (entry.common && entry.common[sec]) || {};
    const eSec = era[sec] || {};
    for (const key of new Set([...Object.keys(cSec), ...Object.keys(eSec)])) {
      merged[sec][key] = eSec[key] !== undefined ? eSec[key] : cSec[key];
    }
  }
  return merged;
}

function wlLeafValue(merged, section, key) {
  const leaf = merged && merged[section] && merged[section][key];
  return leaf && typeof leaf === 'object' && 'v' in leaf ? leaf.v : undefined;
}

/* No-fault (unilateral) divorce statutes, per country. 1960 is the old
   fallback value, kept where no firm year is established. */
const WL_NO_FAULT_DIVORCE_YEAR = {
  aus: 1975, // Family Law Act 1975
  nld: 1971, // irretrievable breakdown, 1971
  fra: 1975, // divorce by mutual consent, 1975
  jpn: 1960, // fallback — Japan has no unilateral no-fault court divorce; divorce by mutual agreement is the norm
  ita: 1970, // Divorce Act (Legge 898/1970)
  sgp: 2022, // no-fault by mutual agreement, 2022
  bra: 1977, // Divorce Act (Lei 6.515/1977)
  ind: 1976, // mutual-consent divorce, Hindu Marriage Act amendment 1976
  che: 2000, // new divorce law, 2000
  swe: 1974, // Marriage Code 1973, in force 1974. Divorce on either spouse's request, no fault
  tur: 2002 // Civil Code art. 166 (Law 4721, 2002) — irretrievable breakdown
};

/* The three explicit flat entries that predate the no-fault field. Egypt and
   Saudi Arabia have no unilateral no-fault divorce (fault grounds + khula),
   so there is no year — null, not a made-up one. The UAE introduced
   no-fault divorce for non-Muslims with Federal Decree-Law 41/2022. */
const WL_NO_FAULT_DIVORCE_YEAR_EXPLICIT = { egy: null, sau: null, uae: 2022 };

/* Weak-area slice B: the 7875 leaves price eleven venue tiers per country,
   but the flat profile exposed only three, with the same three labels in
   every derived country — an Indian, Brazilian, Australian, Singaporean
   and Japanese wedding all read "Family Home Celebration / Four-Star Hotel
   Reception / Luxury Hotel Gala". Every priced tier is now offered, named
   for how that country actually marries. Labels are presentation; costs
   stay the leaves' modelled figures. */
const WL_VENUE_ORDER = ['registry', 'elopement', 'family_home', 'restaurant', 'local_hall', 'traditional', 'garden', 'hotel_4star', 'resort', 'destination', 'hotel_5star'];
const WL_VENUE_PRESTIGE = { registry: 2, elopement: 2, family_home: 3, restaurant: 4, local_hall: 5, traditional: 6, garden: 6, hotel_4star: 7, resort: 8, destination: 8, hotel_5star: 9 };
const WL_VENUE_LABELS = {
  registry: 'Registry Office & Family Dinner', elopement: 'Elopement, Just the Two of You',
  family_home: 'Family Home Celebration', restaurant: 'Restaurant Reception',
  local_hall: 'Local Hall Reception', traditional: 'Traditional Ceremony & Feast',
  garden: 'Garden Wedding', hotel_4star: 'Four-Star Hotel Reception',
  resort: 'Resort Wedding', destination: 'Destination Wedding', hotel_5star: 'Luxury Hotel Gala',
};
/* Weak19 slice D: the thin countries' top venue tiers name real,
   long-established houses (Taj Mahal Palace 1903, Raffles 1887,
   Copacabana Palace 1923, Hotel Windsor 1883, Imperial Hotel 1890,
   Amstel Hotel 1867, Grand Hôtel 1874) instead of a generic luxury
   gala, so the label is era-true in every year the tier is offered.
   Labels are presentation; costs stay the leaves' modelled figures,
   and the quoted cost is the charged cost. */
const WL_VENUE_LABELS_BY_COUNTRY = {
  ind: { registry: 'Marriage Officer Registration & Family Dinner', family_home: 'Home Mandap & Family Feast', local_hall: 'Banquet Hall Baraat & Reception', traditional: 'Full Traditional Ceremony, Baraat to Vidaai', garden: 'Lawns & Mandap Under the Sky', hotel_4star: 'Four-Star Hotel Sangeet & Reception', restaurant: 'Restaurant Reception with a Thali Feast', resort: 'Resort Wedding in Goa', destination: 'Palace Destination Wedding', hotel_5star: 'Gala at the Taj Mahal Palace, Mumbai' },
  bra: { registry: 'Cartório Ceremony & Family Lunch', family_home: 'Festa em Casa com a Família', local_hall: 'Salão de Festas com Churrasco', traditional: 'Igreja e Recepção Tradicional', garden: 'Casamento no Campo', hotel_4star: 'Hotel Quatro Estrelas com Banda', resort: 'Resort na Praia', destination: 'Destination Wedding em Fernando de Noronha', restaurant: 'Restaurante com Rodízio', hotel_5star: 'Gala no Copacabana Palace' },
  aus: { registry: 'Registry Office & Pub Dinner', family_home: 'Backyard Celebration with Family', local_hall: 'Surf Club / Community Hall Reception', traditional: 'Church Ceremony & Reception', garden: 'Garden Ceremony with a Celebrant', hotel_4star: 'Four-Star Hotel Reception', restaurant: 'Restaurant Reception by the Harbour', resort: 'Beach Resort Wedding in Byron Bay', destination: 'Vineyard Destination Wedding', hotel_5star: 'Gala at the Hotel Windsor, Melbourne' },
  sgp: { registry: 'Registry of Marriages & Family Dinner', family_home: 'Void Deck / Home Celebration', local_hall: 'Community Club Banquet', traditional: 'Tea Ceremony & Traditional Banquet', garden: 'Garden Wedding at the Botanic Gardens', hotel_4star: 'Four-Star Hotel Banquet, Ten Courses', resort: 'Sentosa Resort Wedding', destination: 'Destination Wedding in Bali', restaurant: 'Restaurant Reception, Zi Char Style', hotel_5star: 'Gala at Raffles Hotel' },
  jpn: { registry: 'Municipal Office Registration & Family Dinner', family_home: 'Family Home Celebration', restaurant: 'Kaiseki Restaurant Reception', local_hall: 'Local Wedding Hall', traditional: 'Shinto Shrine Ceremony & Reception', garden: 'Garden Wedding', hotel_4star: 'Four-Star Hotel Reception', resort: 'Onsen Resort Wedding', destination: 'Okinawa Destination Wedding', hotel_5star: 'Gala at the Imperial Hotel, Tokyo' },
  /* Weak2 slice D: the remaining countries read as themselves too.
     sau/uae/gbr/usa/deu/can carry explicit flat profiles with three
     venues; their other eight tiers come from the same modelled leaves
     (wlExplicitVenues below). nld/fra/ita/che/swe/tur already priced
     eleven tiers but wore the generic labels. */
  sau: { registry: 'Court Marriage Contract & Family Dinner', elopement: 'Small Family Contract, No Hall', restaurant: 'Restaurant Walima for Close Family', traditional: 'Traditional Walima Feast', garden: 'Istiraha Garden Reception', hotel_4star: 'Four-Star Hotel Qasr Reception', resort: 'Red Sea Resort Wedding', destination: 'Destination Wedding Abroad' },
  uae: { registry: 'Abu Dhabi Civil Marriage & Family Dinner', elopement: 'Small Civil Ceremony, Close Family Only', restaurant: 'Restaurant Reception on the Corniche', traditional: 'Traditional Emirati Walima', garden: 'Villa Garden Reception', hotel_4star: 'Four-Star Hotel Ballroom', resort: 'Saadiyat Beach Resort Wedding', destination: 'Destination Wedding Abroad' },
  gbr: { registry: 'Register Office & Family Dinner', elopement: 'Gretna Green Elopement', restaurant: 'Gastropub Reception', traditional: 'Parish Church & Village Hall', garden: 'English Garden Wedding', hotel_4star: 'Four-Star Country House Hotel', resort: 'Cornwall Coastal Hotel Wedding', destination: 'Destination Wedding in Italy' },
  usa: { registry: 'County Clerk Licence & Family Dinner', elopement: 'Las Vegas Chapel Elopement', restaurant: 'Restaurant Reception', traditional: 'Church Ceremony & Reception Hall', garden: 'Backyard Garden Wedding', hotel_4star: 'Four-Star Hotel Ballroom', resort: 'Beach Resort Wedding', destination: 'Destination Wedding in Mexico' },
  deu: { registry: 'Rathaus Standesamt, Just the Two of You', elopement: 'Small Standesamt Ceremony, Close Family Only', restaurant: 'Gasthaus Reception', traditional: 'Kirchliche Trauung & Saalfeier', garden: 'Garden Wedding at a Landgut', hotel_4star: 'Four-Star Hotel Feier', resort: 'Baltic Coast Resort Wedding', destination: 'Destination Wedding in Mallorca' },
  can: { registry: 'City Hall Licence & Family Dinner', elopement: 'Small Ceremony at City Hall', restaurant: 'Bistro Reception', traditional: 'Church Ceremony & Community Hall', garden: 'Backyard Garden Wedding', hotel_4star: 'Four-Star Hotel Reception', resort: 'Muskoka Lakeside Resort Wedding', destination: 'Destination Wedding in Mexico' },
  nld: { registry: 'Gemeentehuis Ceremony & Family Dinner', elopement: 'Small Gemeentehuis Ceremony', family_home: 'Home Celebration with Family', restaurant: 'Restaurant Reception on a Canal', local_hall: 'Buurthuis Hall Reception', traditional: 'Church Ceremony & Feestzaal', garden: 'Garden Wedding at a Buitenplaats', hotel_4star: 'Four-Star Hotel Reception', resort: 'North Sea Beach Pavilion Wedding', destination: 'Destination Wedding in Italy', hotel_5star: 'Gala at the Amstel Hotel, Amsterdam' },
  fra: { registry: 'Mairie Ceremony & Family Dinner', elopement: 'Small Mairie Ceremony', family_home: 'Fête à la Maison en Famille', restaurant: 'Bistro Reception', local_hall: 'Salle des Fêtes Reception', traditional: 'Église et Salle des Fêtes', garden: 'Garden Wedding at a Château', hotel_4star: 'Four-Star Hotel Reception', resort: "Côte d'Azur Resort Wedding", destination: 'Destination Wedding in Italy', hotel_5star: 'Palace Hotel Gala in Paris' },
  ita: { registry: 'Comune Ceremony & Family Dinner', elopement: 'Small Comune Ceremony', family_home: 'Festa a Casa con la Famiglia', restaurant: 'Trattoria Reception', local_hall: 'Sala Ricevimenti Reception', traditional: 'Chiesa e Ricevimento Tradizionale', garden: 'Garden Wedding at a Villa', hotel_4star: 'Four-Star Hotel Reception', resort: 'Amalfi Coast Resort Wedding', destination: 'Destination Wedding in Tuscany', hotel_5star: 'Luxury Hotel Gala' },
  che: { registry: 'Zivilstandsamt Ceremony & Family Dinner', elopement: 'Small Zivilstandsamt Ceremony', family_home: 'Family Home Celebration', restaurant: 'Restaurant Reception by the Lake', local_hall: 'Gemeindesaal Reception', traditional: 'Church Ceremony & Gemeindesaal', garden: 'Garden Wedding at a Schloss', hotel_4star: 'Four-Star Hotel Reception', resort: 'Alpine Resort Wedding', destination: 'Destination Wedding in Italy', hotel_5star: 'Luxury Palace Hotel Gala' },
  swe: { registry: 'Borgerlig Vigsel & Family Dinner', elopement: 'Small Borgerlig Vigsel', family_home: 'Home Celebration with Family', restaurant: 'Restaurant Reception with a Smörgåsbord', local_hall: 'Folkets Hus Reception', traditional: 'Church Wedding & Bygdegård', garden: 'Midsummer Garden Wedding', hotel_4star: 'Four-Star Hotel Reception', resort: 'Archipelago Resort Wedding', destination: 'Destination Wedding in Italy', hotel_5star: 'Gala at the Grand Hôtel, Stockholm' },
  tur: { registry: 'Nikah Dairesi Ceremony & Family Dinner', elopement: 'Small Nikah Ceremony', family_home: 'Home Kına and Family Feast', restaurant: 'Restaurant Reception', local_hall: 'Düğün Salonu Reception', traditional: 'Traditional Düğün with Davul Zurna', garden: 'Garden Wedding (Kır Düğünü)', hotel_4star: 'Four-Star Hotel Reception', resort: 'Antalya Resort Wedding', destination: 'Destination Wedding in Bodrum', hotel_5star: 'Luxury Bosphorus Hotel Gala' },
};

/* Weak2 slice D: the six explicit non-Egypt profiles priced only three
   venues while every derived country priced eleven from its leaves.
   The eleven tiers are now offered everywhere: the profile's own three
   rows stand verbatim in the family_home / local_hall / hotel_5star
   slots (ids, labels and costs unchanged, so saved venue choices and
   the flat-table pins still resolve), and the other eight tiers take
   the country's modelled leaf prices, labelled modelled. Egypt keeps
   its three explicit venues: this slice lifts the thin catalogues, it
   does not grow the dominant one. */
function wlExplicitVenues(countryId, flatVenues, merged) {
  if (countryId === 'egy' || !Array.isArray(flatVenues) || flatVenues.length !== 3) return flatVenues;
  const leaves = (merged && merged.costs && merged.costs.venues) || {};
  const slot = { family_home: flatVenues[0], local_hall: flatVenues[1], hotel_5star: flatVenues[2] };
  return WL_VENUE_ORDER.map(id => {
    if (slot[id]) return slot[id];
    const leaf = leaves[id];
    if (!leaf || typeof leaf.v !== 'number') return null;
    return {
      /* gbr's flat first row already owns the id 'registry'; the leaf
         tier keeps a distinct id so a saved choice never resolves to
         the wrong row. */
      id: flatVenues.some(v => v.id === id) ? `${id}_small` : id,
      label: WL_VENUE_LABELS_BY_COUNTRY[countryId]?.[id] || WL_VENUE_LABELS[id],
      cost: leaf.v,
      prestige: WL_VENUE_PRESTIGE[id],
      modelled: true,
    };
  }).filter(Boolean);
}

function wlDivorceFlat(merged) {
  const d = (k) => wlLeafValue(merged, 'divorce', k);
  const cost = d('cost');
  return {
    grounds: d('grounds') || [],
    process: d('process') || '',
    waitingPeriodDays: Number(d('waitingPeriodDays')) || 0,
    costEstimate2026: cost && typeof cost.estimate === 'number' ? cost.estimate : null,
    assetSplit: d('assetSplit') || '',
    custodyDefault: d('custodyDefault') || '',
    supportDefault: d('supportDefault') || '',
    remarriageRules: d('remarriageRules') || '',
    stigma: d('stigma') || '',
  };
}

/* Derive the flat engine fields for a country that has no explicit flat
   entry, from its era-resolved 7875 leaves. */
function wlDeriveFlatProfile(countryId, year, merged) {
  const legal = (k) => wlLeafValue(merged, 'legal', k);
  const customs = (k) => wlLeafValue(merged, 'customs', k);
  const money = (k) => wlLeafValue(merged, 'money', k);
  const venueLeaves = (merged.costs && merged.costs.venues) || {};
  const venuePrice = (id) => {
    const leaf = venueLeaves[id];
    return leaf && typeof leaf.v === 'number' ? leaf.v : undefined;
  };
  const minAgeMale = legal('minAgeMale');
  const guardianText = String(legal('guardianApproval') || '');
  const polygamy = legal('polygamy') || {};
  const mahr = customs('mahr');
  const shabka = customs('shabka');
  const religiousLaw = String(legal('religiousLawApplies') || '');
  const hasMahr = !!(mahr && mahr.exists !== false);
  const hasShabkaGold = !!(shabka && shabka.exists !== false);
  const flat = {
    country: countryId,
    minAgeYearGate: { default: typeof minAgeMale === 'number' ? minAgeMale : 18 },
    cohabitationLegal: legal('cohabitationRecognised') === true,
    polygamyAllowedForMuslimMen: polygamy.allowed === true,
    guardianRole: /wali/i.test(guardianText) ? 'statutory_wali' : 'none',
    requiresPremaritalMedical: wlLeafValue(merged, 'procedure', 'medicalExamRequired') === true,
    mixedMarriagePermitRequired: false,
    hasShabkaGold,
    hasMahr,
    hasQaimaList: false,
    prenupEnforceability: money('prenupEnforceability'),
    noFaultDivorceFromYear: WL_NO_FAULT_DIVORCE_YEAR[countryId] ?? 1960,
    propertyRegime: money('propertyRegime'),
    inheritanceModel: /sharia/i.test(religiousLaw) ? 'sharia_faraid' : 'civil_statutory',
    venues2026: WL_VENUE_ORDER
      .filter(id => venuePrice(id) !== undefined)
      .map(id => ({
        id,
        label: WL_VENUE_LABELS_BY_COUNTRY[countryId]?.[id] || WL_VENUE_LABELS[id],
        cost: venuePrice(id),
        prestige: WL_VENUE_PRESTIGE[id],
        modelled: true,
      })),
    /* Divorce depth on the flat profile, from the same leaves the full
       profile carries: the engine (waiting time, legal fee) and the plan
       card read these instead of one rent-based fee for every country. */
    divorce: wlDivorceFlat(merged)
  };
  if (!flat.venues2026.length) {
    flat.venues2026 = [
      { id: 'family_home', label: 'Family Home Celebration', cost: 3000, prestige: 3 },
      { id: 'hotel_4star', label: 'Four-Star Hotel Reception', cost: 18000, prestige: 7 },
      { id: 'hotel_5star', label: 'Luxury Hotel Gala', cost: 48000, prestige: 9 }
    ];
  }
  if (hasShabkaGold) flat.shabkaGramsTiers = { modest: 16, standard: 40, generous: 85 };
  if (hasMahr && mahr && typeof mahr.rangeLow === 'number' && typeof mahr.rangeHigh === 'number') {
    const low = mahr.rangeLow, high = mahr.rangeHigh;
    flat.mahrPrompt2026 = { modest: low, standard: Math.round((low + high) / 2), generous: high };
    flat.mahrDeferred2026 = { modest: Math.round(low / 2), standard: Math.round((low + high) / 4), generous: Math.round(high / 2) };
  }
  flat.cohabitationAllowedNow = flat.cohabitationLegal;
  flat.medicalRequiredNow = !!(flat.requiresPremaritalMedical && year >= 1960);
  return flat;
}

/* v721 THE CUSTODY DEFAULT, AS THE BUNDLE ALREADY SOURCES IT. The will panel and the death page
   need to say who has a minor child; the game does not model custody, so they print the country's
   sourced default and say plainly that it is the default, not a choice the game enforces. */
export function custodyDefaultFor(countryId, year = 2026) {
  const prof = getMarriageProfile(countryId, year);
  const cd = prof?.fullProfile?.divorce?.custodyDefault || null;
  if (!cd || !cd.v) return null;
  return { text: String(cd.v), source: String(cd.src || ''), modelled: cd.modelled === true };
}

export function getMarriageProfile(countryId, year = 2026) {
  const band = wlMarriageEraBand(year);
  const full = FULL_MARRIAGE_PROFILES_7875 && FULL_MARRIAGE_PROFILES_7875[countryId];
  const merged = full ? wlMergeFullProfile(full, band) : null;
  const recognisedUnions = merged ? wlLeafValue(merged, 'legal', 'recognizedUnions') : undefined;
  const civilUnionNonMuslimOnly = merged ? wlLeafValue(merged, 'legal', 'civilUnionNonMuslimOnly') : undefined;
  const fullProfile = merged ? { country: countryId, label: full.label, era: band, ...merged } : undefined;
  const unionFields = {
    ...(Array.isArray(recognisedUnions) ? { recognizedUnions: recognisedUnions } : {}),
    ...(typeof civilUnionNonMuslimOnly === 'boolean' ? { civilUnionNonMuslimOnly } : {}),
    ...(fullProfile ? { fullProfile } : {})
  };

  if (MARRIAGE_PROFILES[countryId]) {
    const p = MARRIAGE_PROFILES[countryId];
    return {
      ...p,
      ...unionFields,
      // The egy/sau/uae flat entries predate these two fields; fill them
      // from the 7875 leaves / the statute year instead of leaving them
      // undefined. The gbr/usa/deu/can values are untouched (?? keeps them).
      prenupEnforceability: p.prenupEnforceability ?? wlLeafValue(merged, 'money', 'prenupEnforceability'),
      noFaultDivorceFromYear: p.noFaultDivorceFromYear ?? WL_NO_FAULT_DIVORCE_YEAR_EXPLICIT[countryId] ?? null,
      // (was `false || undefined` = undefined for egy/sau; coerce to a real boolean — same falsy meaning)
      cohabitationAllowedNow: !!(p.cohabitationLegal || (p.cohabitationDecriminalizedYear && year >= p.cohabitationDecriminalizedYear)),
      medicalRequiredNow: !!(p.requiresPremaritalMedical && year >= (p.medicalScreeningStartYear || 1960)),
      venues2026: wlExplicitVenues(countryId, p.venues2026, merged),
      divorce: wlDivorceFlat(merged)
    };
  }
  if (full) {
    return { ...wlDeriveFlatProfile(countryId, year, merged), ...unionFields };
  }
  // Unknown country id — keep the old conservative fallback.
  const conservative = countryId === 'ind' || countryId === 'sgp';
  const fxApprox = {
    aus: 1.5, nld: 0.92, fra: 0.92, jpn: 150, ita: 0.92, sgp: 1.35, bra: 5.05, ind: 83.5
  }[countryId] || 1.0;

  return {
    country: countryId,
    minAgeYearGate: { default: 18 },
    cohabitationLegal: !conservative,
    cohabitationAllowedNow: !conservative,
    polygamyAllowedForMuslimMen: false,
    guardianRole: conservative ? 'family_blessing_customary' : 'none',
    requiresPremaritalMedical: false,
    medicalRequiredNow: false,
    mixedMarriagePermitRequired: false,
    hasShabkaGold: countryId === 'ind',
    shabkaGramsTiers: { modest: 16, standard: 40, generous: 85 },
    hasMahr: false,
    hasQaimaList: false,
    prenupEnforceability: 'standard',
    noFaultDivorceFromYear: countryId === 'ita' ? 1970 : 1960,
    propertyRegime: 'marital_equitable_50_50',
    inheritanceModel: 'civil_statutory',
    venues2026: [
      { id: 'civil', label: 'Civil Registry & Family Dinner', cost: Math.round(2800 * fxApprox), prestige: 3 },
      { id: 'classic', label: 'Traditional Banquet & Reception', cost: Math.round(18000 * fxApprox), prestige: 7 },
      { id: 'grand', label: 'Grand Luxury Hotel Wedding', cost: Math.round(48000 * fxApprox), prestige: 9 }
    ]
  };
}
