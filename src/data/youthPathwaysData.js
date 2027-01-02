/* Weak33-A — youth pathways: homeschooling, boarding school, gap
 * year / working holiday, au pair, and child trust / junior
 * savings. The modelled country tables and the pure state record.
 *
 * Audit (2026-12-23, base weak32 bf3f03d4): "homeschool" in ZERO
 * files under src/ and tests/; "boarding school" in zero files
 * (every "boarding" hit is onboarding); "working holiday" in zero
 * files; "junior ISA" in zero files ("child trust" only a trust
 * fund test line); "au pair" only a job label and a staff
 * catalogue row; "gap year" only a recruiter test variable. A
 * child could be sent to a paid local or international school
 * (educationFunding) or slip to the free local school, and that
 * was the whole map. What is built here, extending that:
 *  - homeschooling where the law allows it, restricted where it
 *    restricts it, and plainly refused where it bans or does not
 *    recognise it (Germany, Sweden, Turkey, Egypt modelled);
 *  - boarding school with termly fees, a means-tested bursary, a
 *    bounded sibling discount, exeat travel and homesickness;
 *  - a gap year at home, and working-holiday visas on a modelled
 *    origin/destination table with proof of funds, work limits
 *    and tax, plus overstay into the existing visa record;
 *  - au pair placements both ways: going (pocket money, hours
 *    cap, language, a safeguarding exit) and hosting;
 *  - child trust / junior savings: capped contributions, locked
 *    until 18, growth modelled and not guaranteed, paid to the
 *    child at 18, and no way for a parent to raid it.
 *
 * Every figure is MODELLED and labelled so wherever it is
 * printed. The outlines follow each country's real system
 * (Germany's compulsory school attendance, France's 2021
 * authorisation regime, the UK Junior ISA and the Child Trust
 * Fund before it, Canada's RESP grant, Australia's working
 * holiday maker tax, the US J-1 au pair programme, Britain's
 * au pair route closing in 2021), but prices, fees, caps and
 * eligibility lists are a simplified table for the 18 countries
 * and the 1960-2025 era, not a statute. A country with no system
 * says so plainly instead of inventing one.
 *
 * home: homeschooling. status legal|restricted|banned from
 *   statusFrom, statusBefore before it; inspection
 *   none|register|inspect|exam (what the state asks of the
 *   family, modelled); curriculum/examFee native 2026 yearly
 *   curriculum cost and one exam-entry fee; clubMonthly native
 *   2026 home-education club / socialisation group cost; note in
 *   plain words.
 * board: boarding school. exists modelled; termFee native 2026
 *   per term (3 terms a year); exeat native 2026 travel home
 *   per term; bursaryMax largest means-tested share of the fee;
 *   meansThreshold native 2026 household income under which a
 *   bursary starts; note.
 * junior: child trust / junior savings. label; cap native 2026
 *   most that may be paid in per year; from year the named
 *   scheme exists (before it a generic modelled children's
 *   savings account with capBefore); seed native 2026 government
 *   opening payment where one is real (0 = none modelled);
 *   matchPct/matchOn government matching on the first matchOn
 *   paid in each year (0 = none modelled). */
export const YOUTH_COUNTRY = {
  egy: { home: { status: 'banned', statusFrom: 1960, statusBefore: 'banned', inspection: 'none', curriculum: 0, examFee: 0, clubMonthly: 0,
      note: 'school attendance is compulsory and home education is not recognised for exams or progression (modelled)' },
    board: { exists: true, termFee: 60000, exeat: 1500, bursaryMax: 0.30, meansThreshold: 600000, note: 'internal boarding places exist, mostly in private and language schools (modelled)' },
    junior: { label: "children's savings account", cap: 200000, capBefore: 200000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  sau: { home: { status: 'restricted', statusFrom: 1960, statusBefore: 'restricted', inspection: 'exam', curriculum: 3000, examFee: 1000, clubMonthly: 300,
      note: 'home study is tolerated only through external exam entry; ordinary progression runs through a school (modelled)' },
    board: { exists: true, termFee: 20000, exeat: 800, bursaryMax: 0.30, meansThreshold: 300000, note: 'boarding places are uncommon and mostly private (modelled)' },
    junior: { label: "children's savings account", cap: 30000, capBefore: 30000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  uae: { home: { status: 'restricted', statusFrom: 2000, statusBefore: 'banned', inspection: 'register', curriculum: 4000, examFee: 1500, clubMonthly: 400,
      note: 'registered home education exists for resident families, with exams sat externally (modelled); before 2000 it is not modelled as available' },
    board: { exists: true, termFee: 25000, exeat: 600, bursaryMax: 0.25, meansThreshold: 400000, note: 'boarding is offered by a small number of private schools (modelled)' },
    junior: { label: "children's savings account", cap: 40000, capBefore: 40000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  gbr: { home: { status: 'legal', statusFrom: 1960, statusBefore: 'legal', inspection: 'register', curriculum: 600, examFee: 250, clubMonthly: 40,
      note: 'education is compulsory, school is not: parents may educate at home and the council may ask how (modelled)' },
    board: { exists: true, termFee: 14000, exeat: 120, bursaryMax: 1.00, meansThreshold: 60000, note: 'independent boarding schools, with means-tested bursaries that can reach the whole fee (modelled)' },
    junior: { label: 'Junior ISA', cap: 9000, capBefore: 3000, from: 2011, seed: 0, matchPct: 0, matchOn: 0,
      labelBefore: 'Child Trust Fund', fromBefore: 2005, seedBefore: 250 } },
  usa: { home: { status: 'legal', statusFrom: 1993, statusBefore: 'restricted', inspection: 'register', curriculum: 900, examFee: 150, clubMonthly: 60,
      note: 'legal in every state from the early 1990s, with state registration and testing rules (modelled); before that it was restricted state by state' },
    board: { exists: true, termFee: 20000, exeat: 300, bursaryMax: 0.80, meansThreshold: 120000, note: 'private boarding schools, with need-based aid (modelled)' },
    junior: { label: 'custodial account (UTMA-style)', cap: 18000, capBefore: 18000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  deu: { home: { status: 'banned', statusFrom: 1960, statusBefore: 'banned', inspection: 'none', curriculum: 0, examFee: 0, clubMonthly: 0,
      note: 'school attendance itself is compulsory (Schulpflicht): home education is not a lawful route and fines follow absence (modelled)' },
    board: { exists: true, termFee: 9000, exeat: 150, bursaryMax: 0.50, meansThreshold: 70000, note: 'Internat boarding schools, some with means-tested places (modelled)' },
    junior: { label: 'junior depot', cap: 12000, capBefore: 12000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  can: { home: { status: 'legal', statusFrom: 1960, statusBefore: 'legal', inspection: 'register', curriculum: 800, examFee: 200, clubMonthly: 55,
      note: 'legal in every province, with registration and reporting rules that vary (modelled)' },
    board: { exists: true, termFee: 18000, exeat: 350, bursaryMax: 0.60, meansThreshold: 110000, note: 'independent boarding schools with bursary aid (modelled)' },
    junior: { label: 'RESP education savings', cap: 10000, capBefore: 10000, from: 1998, seed: 0, matchPct: 0.20, matchOn: 2500 } },
  aus: { home: { status: 'legal', statusFrom: 1960, statusBefore: 'legal', inspection: 'register', curriculum: 900, examFee: 300, clubMonthly: 60,
      note: 'legal with state registration and a learning plan (modelled)' },
    board: { exists: true, termFee: 15000, exeat: 400, bursaryMax: 0.50, meansThreshold: 130000, note: 'boarding is common for country families, with means-tested assistance (modelled)' },
    junior: { label: 'education investment bond', cap: 15000, capBefore: 15000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  nld: { home: { status: 'restricted', statusFrom: 1960, statusBefore: 'restricted', inspection: 'inspect', curriculum: 600, examFee: 400, clubMonthly: 40,
      note: 'only by exemption from compulsory school attendance, with inspection and state exams (modelled)' },
    board: { exists: true, termFee: 8000, exeat: 100, bursaryMax: 0.40, meansThreshold: 65000, note: 'boarding places are few (modelled)' },
    junior: { label: "children's savings account", cap: 10000, capBefore: 10000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  fra: { home: { status: 'restricted', statusFrom: 2021, statusBefore: 'legal', inspection: 'inspect', curriculum: 700, examFee: 200, clubMonthly: 45,
      note: 'from 2021 home instruction needs prior authorisation and is inspected (modelled); before that it was a declaration' },
    board: { exists: true, termFee: 6000, exeat: 120, bursaryMax: 0.60, meansThreshold: 55000, note: 'internat boarding, public and private, with means-tested grants (modelled)' },
    junior: { label: 'child savings (Livret-style)', cap: 6000, capBefore: 6000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  jpn: { home: { status: 'restricted', statusFrom: 1960, statusBefore: 'restricted', inspection: 'register', curriculum: 60000, examFee: 20000, clubMonthly: 5000,
      note: 'non-attendance is tolerated in practice but progression still runs through school records and exams (modelled)' },
    board: { exists: true, termFee: 600000, exeat: 30000, bursaryMax: 0.40, meansThreshold: 7000000, note: 'boarding schools exist, public and private (modelled)' },
    junior: { label: 'junior NISA-style account', cap: 800000, capBefore: 800000, from: 2016, seed: 0, matchPct: 0, matchOn: 0 } },
  ita: { home: { status: 'legal', statusFrom: 1960, statusBefore: 'legal', inspection: 'exam', curriculum: 500, examFee: 150, clubMonthly: 40,
      note: 'parental instruction is lawful, with a yearly suitability exam at a school (modelled)' },
    board: { exists: true, termFee: 7000, exeat: 120, bursaryMax: 0.40, meansThreshold: 50000, note: 'collegio boarding schools (modelled)' },
    junior: { label: "children's savings account", cap: 10000, capBefore: 10000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  sgp: { home: { status: 'restricted', statusFrom: 2003, statusBefore: 'restricted', inspection: 'inspect', curriculum: 1200, examFee: 400, clubMonthly: 80,
      note: 'compulsory education with exemption only in approved cases, and national exams still apply (modelled)' },
    board: { exists: true, termFee: 12000, exeat: 150, bursaryMax: 0.50, meansThreshold: 90000, note: 'boarding is offered by some international schools (modelled)' },
    junior: { label: 'Child Development Account', cap: 12000, capBefore: 12000, from: 2001, seed: 0, matchPct: 0.50, matchOn: 2000 } },
  bra: { home: { status: 'legal', statusFrom: 2022, statusBefore: 'restricted', inspection: 'register', curriculum: 3000, examFee: 500, clubMonthly: 200,
      note: 'regulated from 2022 with registration and periodic assessment (modelled); before that it sat in legal grey' },
    board: { exists: true, termFee: 15000, exeat: 600, bursaryMax: 0.40, meansThreshold: 150000, note: 'boarding places are uncommon (modelled)' },
    junior: { label: "children's savings account", cap: 30000, capBefore: 30000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  ind: { home: { status: 'legal', statusFrom: 1960, statusBefore: 'legal', inspection: 'none', curriculum: 30000, examFee: 5000, clubMonthly: 2000,
      note: 'lawful and largely unregulated, with open-schooling exams for progression (modelled)' },
    board: { exists: true, termFee: 150000, exeat: 8000, bursaryMax: 0.50, meansThreshold: 1200000, note: 'residential schools are a large, established sector (modelled)' },
    junior: { label: "children's savings account", cap: 500000, capBefore: 500000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  che: { home: { status: 'restricted', statusFrom: 1960, statusBefore: 'restricted', inspection: 'inspect', curriculum: 800, examFee: 300, clubMonthly: 60,
      note: 'cantons decide: authorisation and inspection in most, a teaching qualification asked in some (modelled)' },
    board: { exists: true, termFee: 25000, exeat: 200, bursaryMax: 0.50, meansThreshold: 120000, note: 'international boarding schools, among the most expensive anywhere (modelled)' },
    junior: { label: "children's savings account", cap: 10000, capBefore: 10000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  swe: { home: { status: 'banned', statusFrom: 2011, statusBefore: 'restricted', inspection: 'none', curriculum: 5000, examFee: 1500, clubMonthly: 400,
      note: 'from 2011 home education is allowed only in exceptional circumstances, which in practice means almost never (modelled); before that it was restricted' },
    board: { exists: true, termFee: 90000, exeat: 1500, bursaryMax: 0.40, meansThreshold: 700000, note: 'a small number of boarding schools (modelled)' },
    junior: { label: 'child ISK savings', cap: 120000, capBefore: 120000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } },
  tur: { home: { status: 'banned', statusFrom: 1960, statusBefore: 'banned', inspection: 'none', curriculum: 0, examFee: 0, clubMonthly: 0,
      note: 'school attendance is compulsory and home education is not a recognised route (modelled)' },
    board: { exists: true, termFee: 250000, exeat: 6000, bursaryMax: 0.50, meansThreshold: 1500000, note: 'yatili boarding places, public and private, with scholarship exams (modelled)' },
    junior: { label: "children's savings account", cap: 300000, capBefore: 300000, from: 1960, seed: 0, matchPct: 0, matchOn: 0 } }
};
export function youthProfile(country) {
  return YOUTH_COUNTRY[country] || YOUTH_COUNTRY.usa;
}
/* Homeschooling status in force in a year (modelled era gate). */
export function homeschoolStatusFor(country, year) {
  const h = youthProfile(country).home;
  return year >= h.statusFrom ? h.status : h.statusBefore;
}
/* The junior scheme in force in a year: the named scheme from
   its year, the UK Child Trust Fund in its window, otherwise a
   generic modelled children's savings account. */
export function juniorSchemeFor(country, year) {
  const j = youthProfile(country).junior;
  if (year >= j.from) {
    return { label: j.label, cap2026: j.cap, seed2026: j.seed,
      matchPct: j.matchPct, matchOn2026: j.matchOn, named: j.from > 1960 };
  }
  if (j.labelBefore && year >= j.fromBefore) {
    return { label: j.labelBefore, cap2026: j.cap, seed2026: j.seedBefore,
      matchPct: 0, matchOn2026: 0, named: true };
  }
  return { label: "children's savings account", cap2026: j.capBefore,
    seed2026: 0, matchPct: 0, matchOn2026: 0, named: false };
}

/* Working-holiday destinations, modelled. hosts: origin
   countries whose young people may apply (a simplified list);
   hostsFrom: an origin admitted only from a year (India into
   Britain's Youth Mobility ballot from 2022 modelled); fee and
   funds native 2026 money of the DESTINATION (fee includes any
   health surcharge where one is real, itemised in words);
   wageMonthly/livingMonthly native 2026 casual work and living
   cost while there; taxPct modelled tax on that work; lang the
   language a stay teaches; degree: a degree is required
   modelled (Singapore's Work Holiday Pass). A destination not
   in this table has no working-holiday route modelled, and an
   origin in no hosts list has nowhere to go: both said plainly. */
export const WORKING_HOLIDAY = {
  aus: { hosts: ['gbr', 'deu', 'fra', 'ita', 'nld', 'swe', 'can', 'jpn', 'usa', 'che'],
    from: 1975, ageMax: 35, fee: 670, funds: 5000, months: 12,
    wageMonthly: 3800, livingMonthly: 2200, taxPct: 0.15, lang: 'english',
    workRule: 'work is capped at 6 months with one employer (modelled); specified farm work can earn a second year, which is not modelled here' },
  can: { hosts: ['gbr', 'fra', 'deu', 'ita', 'nld', 'swe', 'aus', 'jpn', 'che', 'tur'],
    from: 1970, ageMax: 35, fee: 272, funds: 2500, months: 12,
    wageMonthly: 3200, livingMonthly: 2100, taxPct: 0.15, lang: 'english',
    workRule: 'an open work permit: most jobs, most employers (modelled)' },
  gbr: { hosts: ['aus', 'can', 'jpn', 'ind'], hostsFrom: { ind: 2022 },
    from: 2008, ageMax: 30, fee: 1074, feeWords: '298 GBP visa fee plus 776 GBP health surcharge for the first year',
    funds: 2530, months: 24,
    wageMonthly: 1900, livingMonthly: 1400, taxPct: 0.20, lang: 'english',
    workRule: 'work is open except self-employment and professional sport (modelled Youth Mobility)' },
  deu: { hosts: ['aus', 'can', 'jpn'],
    from: 2000, ageMax: 30, fee: 75, funds: 3600, months: 12,
    wageMonthly: 1800, livingMonthly: 1100, taxPct: 0.20, lang: 'german',
    workRule: 'work is open, with the usual registration and tax card (modelled)' },
  fra: { hosts: ['can', 'aus', 'jpn', 'bra'],
    from: 1999, ageMax: 30, fee: 99, funds: 2500, months: 12,
    wageMonthly: 1700, livingMonthly: 1100, taxPct: 0.20, lang: 'french',
    workRule: 'work is open for the year (modelled)' },
  jpn: { hosts: ['aus', 'can', 'gbr', 'deu', 'fra'],
    from: 1980, ageMax: 30, fee: 0, funds: 200000, months: 12,
    wageMonthly: 220000, livingMonthly: 150000, taxPct: 0.10, lang: 'japanese',
    workRule: 'work must stay incidental to the holiday, and bars and nightlife work are banned (modelled)' },
  nld: { hosts: ['aus', 'can'],
    from: 1990, ageMax: 30, fee: 76, funds: 2000, months: 12,
    wageMonthly: 1900, livingMonthly: 1300, taxPct: 0.20, lang: 'dutch',
    workRule: 'work is open for the year (modelled)' },
  ita: { hosts: ['aus', 'can'],
    from: 2001, ageMax: 30, fee: 116, funds: 3000, months: 12,
    wageMonthly: 1300, livingMonthly: 1000, taxPct: 0.20, lang: 'italian',
    workRule: 'work is capped at 6 months in all, 3 months with one employer (modelled)' },
  che: { hosts: ['aus', 'can', 'jpn'],
    from: 1990, ageMax: 30, fee: 150, funds: 5000, months: 12,
    wageMonthly: 4200, livingMonthly: 2600, taxPct: 0.15, lang: 'german',
    workRule: 'work is open, canton registration applies (modelled)' },
  swe: { hosts: ['aus', 'can'],
    from: 2001, ageMax: 30, fee: 1500, funds: 15000, months: 12,
    wageMonthly: 22000, livingMonthly: 13000, taxPct: 0.25, lang: 'swedish',
    workRule: 'work is open for the year (modelled)' },
  bra: { hosts: ['fra', 'deu'],
    from: 2013, ageMax: 30, fee: 400, funds: 10000, months: 12,
    wageMonthly: 2500, livingMonthly: 2200, taxPct: 0.10, lang: 'portuguese',
    workRule: 'work is open for the year (modelled)' },
  sgp: { hosts: ['aus', 'can', 'gbr', 'deu', 'fra', 'jpn', 'usa', 'nld', 'che'],
    from: 2007, ageMax: 25, fee: 175, funds: 2000, months: 6, degree: true,
    wageMonthly: 2400, livingMonthly: 1800, taxPct: 0.10, lang: 'english',
    workRule: 'a 6-month Work Holiday Pass for graduates of recognised universities, no extension (modelled)' }
};
export function workingHolidayDestinationsFor(origin, year) {
  return Object.keys(WORKING_HOLIDAY).filter(dest => {
    const d = WORKING_HOLIDAY[dest];
    if (year < d.from) return false;
    if (!d.hosts.includes(origin)) return false;
    if (d.hostsFrom?.[origin] && year < d.hostsFrom[origin]) return false;
    return true;
  });
}

/* Au pair host countries, modelled. pocket native 2026 monthly
   pocket money on top of room and food; hoursWeek the modelled
   cap; agency native 2026 placement/programme fee paid upfront;
   course native 2026 optional language course for the stay;
   ageMax; from/until era gates (Britain's au pair route closed
   in 2021 modelled; the US J-1 programme from 1986 modelled);
   lang the language a stay teaches. */
export const AU_PAIR_HOSTS = {
  deu: { pocket: 280, hoursWeek: 30, agency: 400, course: 200, ageMax: 26, from: 1970, lang: 'german',
    note: 'a language course is part of the arrangement and the host family contributes to it (modelled)' },
  fra: { pocket: 320, hoursWeek: 25, agency: 500, course: 300, ageMax: 30, from: 1970, lang: 'french',
    note: 'French classes are expected alongside the placement (modelled)' },
  usa: { pocket: 783, hoursWeek: 45, agency: 8500, course: 500, ageMax: 26, from: 1986, lang: 'english',
    note: 'the J-1 programme: sponsor agency, childcare hours capped, education credits required (modelled)' },
  gbr: { pocket: 400, hoursWeek: 30, agency: 600, course: 250, ageMax: 27, from: 1970, until: 2020, lang: 'english',
    note: 'the au pair route closed in 2021 (modelled), so placements after 2020 are not offered' },
  nld: { pocket: 340, hoursWeek: 30, agency: 700, course: 250, ageMax: 25, from: 1990, lang: 'dutch',
    note: 'placement runs through a recognised agency (modelled)' },
  che: { pocket: 600, hoursWeek: 30, agency: 900, course: 400, ageMax: 25, from: 1990, lang: 'german',
    note: 'canton rules apply and a language course is required (modelled)' },
  ita: { pocket: 300, hoursWeek: 30, agency: 500, course: 250, ageMax: 30, from: 1970, lang: 'italian',
    note: 'a smaller, informal market (modelled)' },
  swe: { pocket: 3500, hoursWeek: 25, agency: 4000, course: 2000, ageMax: 30, from: 1990, lang: 'swedish',
    note: 'a work permit for au pair work, Swedish study expected (modelled)' }
};
export function auPairHostsFor(year) {
  return Object.keys(AU_PAIR_HOSTS).filter(c => {
    const h = AU_PAIR_HOSTS[c];
    return year >= h.from && (!h.until || year <= h.until);
  });
}

/* Stamp or repair the one record. Old-save safe: an absent
   record starts empty (nobody homeschooled, boarding, away or
   saving, so loading an old life moves no money); a plausible
   existing record keeps every pathway exactly and only missing
   fields are filled. homeschool/boarding/junior are keyed by
   who: 'player' or a child id. */
export function ensureYouthPathwaysRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.youthPathways || typeof S.youthPathways !== 'object' || Array.isArray(S.youthPathways)) {
    S.youthPathways = { homeschool: {}, boarding: {}, junior: {},
      gap: null, whv: null, aupair: null, hostAupair: null,
      experience: 0, gapDone: false, whvUsed: [], aupairDone: false,
      lastTickAbs: null, modelled: true };
    return S.youthPathways;
  }
  const y = S.youthPathways;
  for (const k of ['homeschool', 'boarding', 'junior']) {
    if (!y[k] || typeof y[k] !== 'object' || Array.isArray(y[k])) y[k] = {};
    for (const [who, rec] of Object.entries(y[k])) {
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)) delete y[k][who];
      /* Weak37-E: a bare junior/boarding/homeschool record names
         no country, and the education tab priced it in an unknown
         currency and threw; a record with no country is no record. */
      else if (!rec.country) delete y[k][who];
    }
  }
  for (const k of ['gap', 'whv', 'aupair', 'hostAupair']) {
    if (y[k] != null && (typeof y[k] !== 'object' || Array.isArray(y[k]))) y[k] = null;
  }
  if (!Array.isArray(y.whvUsed)) y.whvUsed = [];
  if (!Number.isFinite(Number(y.experience))) y.experience = 0;
  if (y.gapDone == null) y.gapDone = false;
  if (y.aupairDone == null) y.aupairDone = false;
  if (y.lastTickAbs === undefined) y.lastTickAbs = null;
  if (y.modelled == null) y.modelled = true;
  return y;
}
