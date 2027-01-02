/* Weak37-C — school & youth daily life: the modelled country
 * table and the pure state record.
 *
 * Audit (2026-12-24, base weak36 bddfc361): "babysitter",
 * "breakfast club", "parents evening", "truancy", "Saturday
 * job", "careers advice", "personal statement", "student
 * accommodation", "halls of residence" and "freshers" in ZERO
 * files under src/; "childminder", "school trip" and "school
 * report" one hit each. What already existed and is NOT rebuilt
 * here: the yearly teacher review (schoolReview), the September
 * intake and 3 terms (schoolCalendar), child development and
 * the automatic teen part-time job (childDevelopment),
 * homeschool / boarding / gap / au pair / junior savings
 * (youthPathways, weak33-A), SEN and subject tutoring
 * (learningSupport, weak28-C), nursery places and enrichment
 * clubs (marriageFamilyEngine), the automatic under-6 childcare
 * bill and pocket money (economyEngine, weak16), child benefit
 * and the nursery subsidy (parentalLeave), free school meals
 * help (benefitsSupport, weak36-B), school tracks
 * (educationExtras) and student halls vs a private flatshare
 * (flatshare, weak35-C). This table prices only the residuals
 * between those owners.
 *
 * Every figure is MODELLED and labelled so wherever it is
 * printed: native 2026 money, era-scaled by the one era cost
 * owner. The outlines follow each country's real shape (British
 * breakfast and after-school clubs and penalty notices for
 * unauthorised absence, German Ganztag all-day school and
 * truancy fines, Swedish free school meals and fritids, UCAS
 * and Clearing, the Common App, Egypt's tansik stages with no
 * personal statement, France's Parcoursup), but prices, ages,
 * hours caps and start years are a simplified table for the 18
 * countries and the 1960-2025 era, not a statute. A form a
 * country does not have says so instead of inventing one:
 * breakfastClubFrom 0 means no breakfast club is modelled.
 *
 * wrap: childminder / breakfast / afterSchool are monthly;
 *   babysitterEvening is one evening; holidayWeek is one week
 *   of holiday club. siblingPct is the discount for a second
 *   child in the same form; subsidyPct is the most the
 *   existing subsidy owners (nursery subsidy, child benefit,
 *   school-meals help) can take off, from subsidyFrom.
 * school: uniform and trip are yearly, mealMonth is a month of
 *   school meals (0 where meals are free), truancyFine is the
 *   modelled parent fine where one is real (0 = a meeting and
 *   a record, no fine), clubTerm is one term of music /
 *   swimming / sport.
 * teen: paperAge is the modelled youngest paper round (0 = no
 *   paper round modelled); hoursCap is school-week hours;
 *   the Saturday-job age itself is read from childDevelopment's
 *   partTimeMinAge, the existing owner, never restated here.
 * apply: label is the application system in force from `from`
 *   (labelBefore before it), fee is the application fee,
 *   statement whether a personal statement is part of it,
 *   clearing 'clearing' | 'late' (a late / waiting-list round)
 *   | 'none', choices how many choices one application holds.
 * student: freshers is the first-week cost, society one
 *   society for a year, label what the first week is called. */
const W = (childminder, babysitterEvening, breakfast, afterSchool, holidayWeek,
  breakfastFrom, afterFrom, holidayFrom, siblingPct, subsidyPct, subsidyFrom) => ({
  childminder, babysitterEvening, breakfast, afterSchool, holidayWeek,
  breakfastFrom, afterFrom, holidayFrom, siblingPct, subsidyPct, subsidyFrom });
const SC = (uniform, mealMonth, trip, truancyFine, clubTerm) =>
  ({ uniform, mealMonth, trip, truancyFine, clubTerm });
const TE = (paperAge, hoursCap) => ({ paperAge, hoursCap });
const AP = (label, from, labelBefore, fee, statement, clearing, choices) =>
  ({ label, from, labelBefore, fee, statement, clearing, choices });
const ST = (freshers, society, label) => ({ freshers, society, label });

export const SCHOOL_YOUTH_COUNTRY = {
  egy: { wrap: W(4000, 400, 600, 900, 1500, 2000, 2000, 2000, 0.10, 10, 1990),
    school: SC(2500, 800, 1500, 0, 1200), teen: TE(0, 12),
    apply: AP('tansik placement stages', 1960, 'tansik placement stages', 500, false, 'late', 1),
    student: ST(1000, 500, 'orientation week'),
    note: 'private nurseries and school clubs carry the wraparound day; there is no state breakfast-club system (modelled)' },
  sau: { wrap: W(2500, 200, 400, 600, 1000, 2010, 2010, 2010, 0.10, 0, 0),
    school: SC(800, 400, 600, 0, 800), teen: TE(0, 10),
    apply: AP('direct university application', 1960, 'direct university application', 0, false, 'none', 1),
    student: ST(500, 300, 'orientation week'),
    note: 'wraparound care is private and school-based, and no childcare subsidy is modelled for it (modelled)' },
  uae: { wrap: W(3000, 250, 500, 750, 1200, 2005, 2005, 2005, 0.10, 0, 0),
    school: SC(1000, 500, 800, 0, 1000), teen: TE(0, 10),
    apply: AP('direct university application', 1960, 'direct university application', 0, false, 'none', 1),
    student: ST(600, 400, 'orientation week'),
    note: 'private schools run the clubs; no childcare subsidy is modelled for them (modelled)' },
  gbr: { wrap: W(900, 60, 60, 180, 180, 1995, 1990, 1990, 0.10, 20, 2005),
    school: SC(300, 60, 80, 80, 90), teen: TE(13, 12),
    apply: AP('UCAS', 1993, 'UCCA', 29, true, 'clearing', 5),
    student: ST(80, 40, 'freshers week'),
    note: 'registered childminders, school breakfast and after-school clubs, and penalty notices for unauthorised absence (modelled)' },
  usa: { wrap: W(1200, 80, 80, 300, 250, 1980, 1980, 1970, 0.10, 10, 1990),
    school: SC(250, 70, 100, 0, 150), teen: TE(11, 18),
    apply: AP('Common App', 1975, 'direct application to each college', 75, true, 'late', 5),
    student: ST(100, 50, 'orientation week'),
    note: 'before- and after-school programmes and summer camps; truancy is a school and court matter, no parent fine is modelled (modelled)' },
  deu: { wrap: W(700, 50, 40, 120, 150, 2005, 2005, 1990, 0.15, 30, 2005),
    school: SC(150, 60, 120, 500, 80), teen: TE(13, 10),
    apply: AP('direct application and numerus clausus allocation', 1960, 'direct application and numerus clausus allocation', 0, false, 'late', 3),
    student: ST(50, 30, 'orientation week (Erstsemesterwoche)'),
    note: 'Tagesmutter childminders and Ganztag all-day school; school attendance is compulsory and truancy can be fined (modelled)' },
  can: { wrap: W(1000, 70, 70, 250, 220, 1990, 1990, 1980, 0.10, 25, 1998),
    school: SC(200, 60, 90, 0, 120), teen: TE(12, 15),
    apply: AP('provincial application centre (OUAC-style)', 1972, 'direct university application', 160, true, 'late', 3),
    student: ST(100, 50, 'orientation week'),
    note: 'licensed home childcare and before- and after-school programmes (modelled)' },
  aus: { wrap: W(1100, 80, 80, 280, 240, 1990, 1990, 1980, 0.10, 30, 2000),
    school: SC(300, 70, 100, 0, 130), teen: TE(11, 12),
    apply: AP('tertiary admissions centre (UAC-style)', 1960, 'tertiary admissions centre (UAC-style)', 80, false, 'late', 5),
    student: ST(80, 40, 'orientation week (O-week)'),
    note: 'family day care and outside-school-hours care, subsidised through the childcare subsidy shape (modelled)' },
  nld: { wrap: W(800, 50, 50, 180, 180, 1990, 1990, 1990, 0.15, 35, 2005),
    school: SC(100, 50, 100, 100, 90), teen: TE(13, 12),
    apply: AP('Studielink', 2007, 'direct enrolment', 0, true, 'late', 4),
    student: ST(60, 40, 'introduction week'),
    note: 'gastouder childminders and buitenschoolse opvang after-school care; truancy is policed by the leerplicht officer (modelled)' },
  fra: { wrap: W(700, 50, 40, 100, 140, 1970, 1970, 1960, 0.15, 40, 1977),
    school: SC(80, 50, 90, 0, 70), teen: TE(0, 10),
    apply: AP('Parcoursup', 2018, 'Admission Post-Bac', 0, true, 'late', 10),
    student: ST(50, 30, 'welcome week'),
    note: 'assistante maternelle childminders, periscolaire care and the cantine (modelled)' },
  jpn: { wrap: W(60000, 5000, 5000, 15000, 20000, 1998, 1998, 1998, 0.10, 30, 2015),
    school: SC(60000, 5000, 30000, 0, 12000), teen: TE(0, 12),
    apply: AP('direct application and the common entrance exam', 1960, 'direct application and the common entrance exam', 30000, true, 'none', 2),
    student: ST(10000, 5000, 'orientation week'),
    note: 'gakudo after-school clubs for working parents; absence is a school matter, no parent fine is modelled (modelled)' },
  ita: { wrap: W(600, 50, 40, 120, 150, 1990, 1990, 1990, 0.10, 25, 2017),
    school: SC(150, 60, 100, 0, 90), teen: TE(0, 10),
    apply: AP('direct university application', 1960, 'direct university application', 50, false, 'late', 1),
    student: ST(50, 30, 'welcome week'),
    note: 'doposcuola after-school care and summer centres (modelled)' },
  sgp: { wrap: W(1000, 80, 80, 250, 220, 2000, 2000, 2000, 0.10, 30, 2001),
    school: SC(150, 60, 80, 0, 120), teen: TE(0, 12),
    apply: AP('direct university application', 1960, 'direct university application', 20, true, 'late', 3),
    student: ST(80, 40, 'orientation week'),
    note: 'student care centres run the after-school hours (modelled)' },
  bra: { wrap: W(1200, 100, 80, 250, 300, 2000, 2000, 2000, 0.10, 15, 2004),
    school: SC(300, 150, 200, 0, 200), teen: TE(0, 10),
    apply: AP('ENEM and Sisu', 2010, 'vestibular entrance exam', 85, false, 'late', 2),
    student: ST(100, 50, 'freshers week (semana do calouro)'),
    note: 'contraturno after-school programmes; no paper round is modelled (modelled)' },
  ind: { wrap: W(15000, 1000, 1000, 3000, 4000, 2000, 2000, 2000, 0.10, 10, 2013),
    school: SC(5000, 2000, 3000, 0, 3000), teen: TE(0, 10),
    apply: AP('CUET and direct application', 2022, 'direct application and entrance exams', 1000, false, 'late', 3),
    student: ST(2000, 1000, 'orientation week'),
    note: 'private day care and after-school centres in the cities (modelled)' },
  che: { wrap: W(1500, 80, 80, 300, 300, 2000, 2000, 2000, 0.10, 20, 2003),
    school: SC(200, 100, 150, 200, 120), teen: TE(13, 10),
    apply: AP('direct university application', 1960, 'direct university application', 100, true, 'none', 2),
    student: ST(80, 50, 'welcome week'),
    note: 'Tagesfamilien childminders and Tagesschule day schools; cantons can fine truancy (modelled)' },
  swe: { wrap: W(3000, 300, 200, 600, 1200, 1970, 1970, 1970, 0.20, 40, 1975),
    school: SC(800, 0, 500, 0, 600), teen: TE(13, 12),
    apply: AP('Antagning.se central application', 2008, 'central application by post', 0, false, 'late', 12),
    student: ST(500, 300, 'nollning welcome weeks'),
    note: 'fritidshem after-school care and school meals free at the point of use (modelled)' },
  tur: { wrap: W(20000, 1500, 1500, 3000, 5000, 2005, 2005, 2005, 0.10, 15, 2012),
    school: SC(4000, 3000, 2500, 0, 2500), teen: TE(0, 10),
    apply: AP('YKS central placement', 2018, 'central placement exam', 1000, false, 'late', 24),
    student: ST(1000, 500, 'orientation week'),
    note: 'private etut-style after-school study centres carry the wraparound day (modelled)' }
};
export function schoolYouthProfile(country) {
  return SCHOOL_YOUTH_COUNTRY[country] || SCHOOL_YOUTH_COUNTRY.usa;
}
/* The application system in force in a year (modelled era gate). */
export function applicationSystemFor(country, year) {
  const a = schoolYouthProfile(country).apply;
  return year >= a.from ? a.label : a.labelBefore;
}

/* Stamp or repair the one record. Old-save safe: an absent
   record starts empty (no care arranged, no club joined, no
   application drafted, so loading an old life moves no money);
   a plausible existing record keeps every arrangement exactly
   and only missing fields are filled. care / schoolYear /
   teenWork / careers are keyed by who: 'player' or a child id.
   care holds at most one arrangement per kind per child, keyed
   `${childId}:${kind}` so breakfast and after-school can both
   stand for one child. */
export function ensureSchoolYouthRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.schoolYouth || typeof S.schoolYouth !== 'object' || Array.isArray(S.schoolYouth)) {
    S.schoolYouth = { care: {}, schoolYear: {}, teenWork: {}, careers: {},
      application: null, studentLife: null, arrearsLocal: 0,
      lastTickAbs: null, modelled: true };
    return S.schoolYouth;
  }
  const y = S.schoolYouth;
  for (const k of ['care', 'schoolYear', 'teenWork', 'careers']) {
    if (!y[k] || typeof y[k] !== 'object' || Array.isArray(y[k])) y[k] = {};
    for (const [who, rec] of Object.entries(y[k])) {
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)) delete y[k][who];
    }
  }
  for (const k of ['application', 'studentLife']) {
    if (y[k] != null && (typeof y[k] !== 'object' || Array.isArray(y[k]))) y[k] = null;
  }
  if (!Number.isFinite(Number(y.arrearsLocal))) y.arrearsLocal = 0;
  if (y.lastTickAbs === undefined) y.lastTickAbs = null;
  if (y.modelled == null) y.modelled = true;
  return y;
}
