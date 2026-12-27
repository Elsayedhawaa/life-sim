/* ============================================================================
   World Life 2.0 — Canonical 18-Country Profiles, Living Baskets & Era Events
   Tier 1 Hyper-Deep Countries: Egypt, Saudi Arabia, UAE, UK, USA, Germany, Canada
   Tier 2 Full Economic & Legal Countries: Australia, Netherlands, France, Japan,
   Italy, Singapore, Brazil, India, Switzerland, Sweden, Turkey.
   All monetary anchors are 2026 local currency units (scaled by economy.js).
   ========================================================================== */

export const COUNTRIES = {
  egy: {
    id: 'egy',
    name: 'Egypt',
    article: '',
    adjective: 'Egyptian',
    region: 'MENA',
    tier: 1,
    currency: 'EGP',
    currencySymbol: 'EGP',
    flagCode: 'EG',
    defaultReligion: 'muslim',
    passportValidityYears: 7,
    cities: ['Cairo', 'Alexandria', 'New Cairo', 'Sheikh Zayed', 'Mansoura', 'Assiut'],
    examSystem: {
      name: 'Thanaweya Amma',
      code: 'thanaweya',
      tutoringLabel: 'Dorous Khosousia (Private Lessons)',
      tutoringMonthly2026: 4500,
      placementName: 'Tansik (Public University Placement)'
    },
    conscription: {
      enabled: true,
      gender: 'm',
      gradMonths: 12,
      nonGradMonths: 24,
      exemptReasons: ['only_son', 'medical_myopia', 'dual_citizen', 'security_surplus'],
      monthlyStipend2026: 2500, citizenOnly: true, maxAge: 30, deferStudentUntilAge: 28,
      windows: [{ from: 1960, to: 9999, gender: 'm', gradMonths: 12, nonGradMonths: 24 }]
    },
    healthcare: { publicCoveragePct: 0.45, publicQuality: 52, privateQuality: 86, checkup2026: 1800 },
    monthlyBasket2026: {
      foodAdult: 3500,
      foodChild: 2100,
      utilities: 1400,
      transport: 1100,
      phoneInternet: 650,
      rentModest: 5500,
      rentStandard: 11000,
      rentUpscale: 26000
    },
    annualSalaryTiers2026: { entry: 126000, mid: 240000, senior: 480000, lead: 840000, exec: 1500000 },
    historicalHeadlines: {
      1967: 'Six-Day War rattles the region; wartime austerity grips Egyptian households.',
      1973: 'October War & Suez crossing reshape national pride; Gulf oil boom opens new migration doors.',
      1974: 'Infitah (Open Door policy) transforms imports, private business, and Cairo street life.',
      1991: 'Economic reform & float push the pound past 3 EGP to the dollar.',
      2003: 'The pound floats from 3.4 to nearly 6 EGP/USD; imported goods jump overnight.',
      2011: 'January 25th protests fill Tahrir Square; curfews, uncertainty, and fierce debate sweep every home.',
      2016: 'The pound is floated in November and loses about half its value; the big state banks launch 20% certificates of deposit.',
      2020: 'COVID-19 reaches Egypt in the spring; from late March curfews shutter cafes, schools, and airports.',
      2023: 'Steep currency devaluations push families toward gold, real estate installments, and Gulf offers.'
    }
  },

  sau: {
    id: 'sau',
    name: 'Saudi Arabia',
    article: '',
    adjective: 'Saudi',
    region: 'Gulf',
    tier: 1,
    currency: 'SAR',
    currencySymbol: 'SAR',
    flagCode: 'SA',
    defaultReligion: 'muslim',
    passportValidityYears: 10,
    cities: ['Riyadh', 'Jeddah', 'Dammam', 'Khobar', 'Mecca', 'Medina'],
    examSystem: {
      name: 'Tawjihi + Qudurat & Tahsili',
      code: 'qudurat',
      tutoringLabel: 'Qudurat Prep Course',
      tutoringMonthly2026: 900,
      placementName: 'Unified University Admission'
    },
    conscription: { enabled: false, windows: [] },
    healthcare: { publicCoveragePct: 0.85, publicQuality: 80, privateQuality: 90, checkup2026: 450 },
    monthlyBasket2026: {
      foodAdult: 1900,
      foodChild: 1100,
      utilities: 650,
      transport: 750,
      phoneInternet: 380,
      rentModest: 2600,
      rentStandard: 4800,
      rentUpscale: 10500
    },
    annualSalaryTiers2026: { entry: 96000, mid: 180000, senior: 312000, lead: 480000, exec: 780000 },
    expatRules: {
      system: 'kafala_qiwa',
      permitName: 'Iqama',
      exitReentryRequired: true,
      dependentFeeMonthlySAR: 400, // In force from July 2017+
      dependentFeeStartYear: 2017,
      minSalaryForFamilySAR: 6000,
      graceDays: 60
    },
    historicalHeadlines: {
      1973: 'Oil boom unleashes historic infrastructure expansion across Riyadh, Jeddah, and the Eastern Province.',
      1990: 'Gulf War brings regional tension before post-war stability returns.',
      2005: 'King Abdullah Scholarship Program sends tens of thousands of young Saudis to top Western universities.',
      2016: 'Vision 2030 launches a sweeping transformation of Saudi work, entertainment, and housing.',
      2017: 'Expat dependent levy (Murafiqeen fee) begins reshaping expat family budgets across the Kingdom.',
      2018: 'Women take the wheel and cinemas reopen across Riyadh and Jeddah for the first time since 1983.',
      2020: 'COVID-19 lockdowns and VAT hike to 15% test household budgets.',
      2022: 'Personal Status Law codifies marriage, mahr, who the children live with, and guardian rules nationwide.'
    }
  },

  uae: {
    id: 'uae',
    name: 'United Arab Emirates',
    article: 'the',
    adjective: 'Emirati',
    region: 'Gulf',
    tier: 1,
    currency: 'AED',
    currencySymbol: 'AED',
    flagCode: 'AE',
    defaultReligion: 'muslim',
    passportValidityYears: 10,
    cities: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Al Ain'],
    examSystem: {
      name: 'EmSAT / UAE Ministry Secondary',
      code: 'emsat',
      tutoringLabel: 'EmSAT & IELTS Coaching',
      tutoringMonthly2026: 1200,
      placementName: 'NAPO / University Admission'
    },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 11, nonGradMonths: 24, monthlyStipend2026: 6000, startYear: 2014, maxAge: 30, deferStudentUntilAge: 25, windows: [{ from: 2014, to: 9999, gender: 'm', gradMonths: 11, nonGradMonths: 24 }] },
    healthcare: { publicCoveragePct: 0.85, publicQuality: 85, privateQuality: 93, checkup2026: 550 },
    monthlyBasket2026: {
      foodAdult: 2600,
      foodChild: 1500,
      utilities: 950,
      transport: 1050,
      phoneInternet: 480,
      rentModest: 4500,
      rentStandard: 7800,
      rentUpscale: 16500
    },
    annualSalaryTiers2026: { entry: 102000, mid: 228000, senior: 408000, lead: 624000, exec: 1020000 },
    expatRules: {
      system: 'emirates_id',
      permitName: 'UAE Residence Visa & Emirates ID',
      exitReentryRequired: false,
      dependentFeeMonthlyAED: 0,
      minSalaryForFamilyAED: 4000,
      goldenVisaMinSalaryAED: 30000,
      goldenVisaMinPropertyAED: 2000000,
      goldenVisaStartYear: 2019,
      graceDays: 60
    },
    historicalHeadlines: {
      1971: 'The seven Emirates unite to form the UAE; ports and cities rise along the Gulf.',
      1999: 'Burj Al Arab opens as Dubai cements its status as a global trade and tourism hub.',
      2002: 'Dubai lets foreigners own land and buildings, igniting a massive real-estate boom.',
      2009: 'Global credit crunch hits Dubai construction before Abu Dhabi support and Burj Khalifa opening.',
      2019: 'UAE introduces the 10-year Golden Visa for investors, doctors, engineers, and top talent.',
      2020: 'Expo preparations pause for COVID-19 before rapid vaccines reopens Dubai to the world.',
      2022: 'UAE shifts to a Monday–Friday workweek and overhauls residency and civil family laws.'
    }
  },

  gbr: {
    id: 'gbr',
    name: 'United Kingdom',
    article: 'the',
    adjective: 'British',
    region: 'Europe',
    tier: 1,
    currency: 'GBP',
    currencySymbol: '£',
    flagCode: 'GB',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['London', 'Manchester', 'Edinburgh', 'Birmingham', 'Bristol', 'Cambridge'],
    examSystem: {
      name: 'GCSEs & A-Levels',
      code: 'alevels',
      tutoringLabel: 'A-Level Subject Tutoring',
      tutoringMonthly2026: 260,
      placementName: 'UCAS Application'
    },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 24, nonGradMonths: 24, monthlyStipend2026: 1100, maxAge: 21, deferStudentUntilAge: 21, windows: [{ from: 1960, to: 1960, gender: 'm', gradMonths: 24, nonGradMonths: 24, callUpChance: 0.85 }] },
    healthcare: { publicCoveragePct: 0.92, publicQuality: 78, privateQuality: 92, checkup2026: 180 },
    monthlyBasket2026: {
      foodAdult: 340,
      foodChild: 210,
      utilities: 240,
      transport: 170,
      phoneInternet: 55,
      rentModest: 950,
      rentStandard: 1550,
      rentUpscale: 2900
    },
    annualSalaryTiers2026: { entry: 28000, mid: 46000, senior: 76000, lead: 108000, exec: 165000 },
    historicalHeadlines: {
      1975: 'Inflation tops 24% across Britain amid energy strikes and three-day weeks.',
      1986: 'Big Bang deregulation transforms the City of London into a global finance powerhouse.',
      1997: 'Cool Britannia optimism sweeps London as house prices begin a long climb.',
      2008: 'Northern Rock and RBS bailouts shake British banking and freeze graduate hiring.',
      2016: 'Brexit referendum splits households and drops the pound overnight.',
      2020: 'COVID-19 lockdowns and furlough schemes reshape work across the UK.',
      2022: 'Energy bills and mortgage rates surge across Britain; no-fault divorce law takes effect.'
    }
  },

  usa: {
    id: 'usa',
    name: 'United States',
    article: 'the',
    adjective: 'American',
    region: 'North America',
    tier: 1,
    currency: 'USD',
    currencySymbol: '$',
    flagCode: 'US',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['New York', 'San Francisco', 'Austin', 'Chicago', 'Boston', 'Houston'],
    examSystem: {
      name: 'High School GPA & SAT',
      code: 'sat',
      tutoringLabel: 'SAT & AP Prep',
      tutoringMonthly2026: 350,
      placementName: 'Common App Admissions'
    },
    conscription: { enabled: true, gender: 'm', citizenOnly: false, gradMonths: 24, nonGradMonths: 24, monthlyStipend2026: 2000, maxAge: 26, deferStudentUntilAge: 24, windows: [{ from: 1960, to: 1972, gender: 'm', gradMonths: 24, nonGradMonths: 24, callUpChance: 0.35 }] },
    healthcare: { publicCoveragePct: 0.25, publicQuality: 70, privateQuality: 95, checkup2026: 320 },
    monthlyBasket2026: {
      foodAdult: 520,
      foodChild: 320,
      utilities: 260,
      transport: 280,
      phoneInternet: 95,
      rentModest: 1350,
      rentStandard: 2150,
      rentUpscale: 3900
    },
    annualSalaryTiers2026: { entry: 48000, mid: 82000, senior: 132000, lead: 185000, exec: 280000 },
    historicalHeadlines: {
      1979: 'Oil lines and Volcker interest-rate hikes push US mortgage rates into double digits.',
      1999: 'Dot-com euphoria mints overnight startups from Silicon Valley to Boston.',
      2001: 'Dot-com bust and 9/11 tighten airport security and US visa background checks.',
      2008: 'Subprime mortgage crash triggers the Great Recession and mass layoffs.',
      2020: 'COVID-19 lockdowns spark remote work and stimulus checks nationwide.',
      2022: 'Inflation spikes to a 40-year high while tech layoffs and H-1B competition intensify.'
    }
  },

  deu: {
    id: 'deu',
    name: 'Germany',
    article: '',
    adjective: 'German',
    region: 'Europe',
    tier: 1,
    currency: 'EUR',
    currencySymbol: '€',
    flagCode: 'DE',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['Berlin', 'Munich', 'Frankfurt', 'Hamburg', 'Stuttgart'],
    examSystem: {
      name: 'Abitur',
      code: 'abitur',
      tutoringLabel: 'Nachhilfe (Abitur Prep)',
      tutoringMonthly2026: 220,
      placementName: 'Hochschulstart / Uni Admission'
    },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 9, nonGradMonths: 9, monthlyStipend2026: 1200, maxAge: 25, deferStudentUntilAge: 25, windows: [{ from: 1960, to: 1972, gender: 'm', gradMonths: 18, nonGradMonths: 18, callUpChance: 0.75 }, { from: 1973, to: 1989, gender: 'm', gradMonths: 15, nonGradMonths: 15, callUpChance: 0.65 }, { from: 1990, to: 2001, gender: 'm', gradMonths: 12, nonGradMonths: 12, callUpChance: 0.5 }, { from: 2002, to: 2010, gender: 'm', gradMonths: 9, nonGradMonths: 9, callUpChance: 0.35 }] },
    healthcare: { publicCoveragePct: 0.90, publicQuality: 88, privateQuality: 94, checkup2026: 120 },
    monthlyBasket2026: {
      foodAdult: 390,
      foodChild: 230,
      utilities: 270,
      transport: 110,
      phoneInternet: 55,
      rentModest: 820,
      rentStandard: 1320,
      rentUpscale: 2350
    },
    annualSalaryTiers2026: { entry: 42000, mid: 62000, senior: 88000, lead: 118000, exec: 170000 },
    historicalHeadlines: {
      1989: 'The Berlin Wall falls, opening a new era across Germany.',
      1990: 'German Reunification merges East and West.',
      2002: 'Euro banknotes and coins replace the Deutsche Mark.',
      2012: 'EU Blue Card opens streamlined residency for skilled non-EU engineers and doctors.',
      2022: 'European energy shock drives up heating bills; Opportunity Card & citizenship reforms advance.'
    }
  },

  can: {
    id: 'can',
    name: 'Canada',
    article: '',
    adjective: 'Canadian',
    region: 'North America',
    tier: 1,
    currency: 'CAD',
    currencySymbol: 'C$',
    flagCode: 'CA',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa'],
    examSystem: {
      name: 'Provincial Secondary Diploma',
      code: 'ossd',
      tutoringLabel: 'Honours Math & Science Prep',
      tutoringMonthly2026: 280,
      placementName: 'OUAC / Provincial University Portal'
    },
    conscription: { enabled: false, windows: [] },
    healthcare: { publicCoveragePct: 0.88, publicQuality: 80, privateQuality: 90, checkup2026: 140 },
    monthlyBasket2026: {
      foodAdult: 520,
      foodChild: 310,
      utilities: 230,
      transport: 210,
      phoneInternet: 95,
      rentModest: 1550,
      rentStandard: 2350,
      rentUpscale: 3700
    },
    annualSalaryTiers2026: { entry: 50000, mid: 78000, senior: 115000, lead: 152000, exec: 225000 },
    historicalHeadlines: {
      2015: 'Canada launches Express Entry CRS points system for skilled immigrants.',
      2020: 'Border closures and remote work reshape Toronto and Vancouver.',
      2024: 'Canada caps study permits with Provincial Attestation Letters (PAL) and doubles GIC requirements.'
    }
  },

  aus: {
    id: 'aus',
    name: 'Australia',
    article: '',
    adjective: 'Australian',
    region: 'Oceania',
    tier: 2,
    currency: 'AUD',
    currencySymbol: 'A$',
    flagCode: 'AU',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'],
    examSystem: { name: 'ATAR / HSC', code: 'atar', tutoringLabel: 'ATAR Coaching', tutoringMonthly2026: 300, placementName: 'UAC / VTAC' },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 24, nonGradMonths: 24, monthlyStipend2026: 2200, maxAge: 21, deferStudentUntilAge: 21, windows: [{ from: 1965, to: 1972, gender: 'm', gradMonths: 24, nonGradMonths: 24, callUpChance: 0.25 }] },
    healthcare: { publicCoveragePct: 0.88, publicQuality: 85, privateQuality: 92, checkup2026: 130 },
    monthlyBasket2026: { foodAdult: 560, foodChild: 330, utilities: 250, transport: 220, phoneInternet: 85, rentModest: 1750, rentStandard: 2550, rentUpscale: 4100 },
    annualSalaryTiers2026: { entry: 62000, mid: 96000, senior: 140000, lead: 185000, exec: 265000 },
    historicalHeadlines: { 2000: 'Sydney Olympics showcase Australia on the world stage.', 2022: 'Post-pandemic rent and housing squeeze hits Sydney and Melbourne.' }
  },

  nld: {
    id: 'nld',
    name: 'Netherlands',
    article: 'the',
    adjective: 'Dutch',
    region: 'Europe',
    tier: 2,
    currency: 'EUR',
    currencySymbol: '€',
    flagCode: 'NL',
    defaultReligion: 'secular',
    passportValidityYears: 10,
    cities: ['Amsterdam', 'Rotterdam', 'Eindhoven', 'Utrecht'],
    examSystem: { name: 'VWO Diploma', code: 'vwo', tutoringLabel: 'Bijles Exam Prep', tutoringMonthly2026: 220, placementName: 'Studielink' },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 12, nonGradMonths: 12, monthlyStipend2026: 900, maxAge: 25, deferStudentUntilAge: 25, windows: [{ from: 1960, to: 1996, gender: 'm', gradMonths: 14, nonGradMonths: 14, callUpChance: 0.5 }] },
    healthcare: { publicCoveragePct: 0.86, publicQuality: 87, privateQuality: 92, checkup2026: 140 },
    monthlyBasket2026: { foodAdult: 380, foodChild: 220, utilities: 240, transport: 140, phoneInternet: 60, rentModest: 1050, rentStandard: 1650, rentUpscale: 2750 },
    annualSalaryTiers2026: { entry: 40000, mid: 60000, senior: 88000, lead: 120000, exec: 175000 },
    historicalHeadlines: { 2002: 'The Euro replaces the Dutch Guilder.', 2023: 'Housing shortages make Amsterdam rentals fiercely competitive.' }
  },

  fra: {
    id: 'fra',
    name: 'France',
    article: '',
    adjective: 'French',
    region: 'Europe',
    tier: 2,
    currency: 'EUR',
    currencySymbol: '€',
    flagCode: 'FR',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['Paris', 'Lyon', 'Toulouse', 'Marseille'],
    examSystem: { name: 'Baccalauréat', code: 'bac', tutoringLabel: 'Cours Particuliers', tutoringMonthly2026: 210, placementName: 'Parcoursup' },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 10, nonGradMonths: 10, monthlyStipend2026: 800, maxAge: 25, deferStudentUntilAge: 25, windows: [{ from: 1960, to: 1969, gender: 'm', gradMonths: 16, nonGradMonths: 16, callUpChance: 0.7 }, { from: 1970, to: 1991, gender: 'm', gradMonths: 12, nonGradMonths: 12, callUpChance: 0.6 }, { from: 1992, to: 1996, gender: 'm', gradMonths: 10, nonGradMonths: 10, callUpChance: 0.45 }] },
    healthcare: { publicCoveragePct: 0.90, publicQuality: 88, privateQuality: 93, checkup2026: 110 },
    monthlyBasket2026: { foodAdult: 380, foodChild: 220, utilities: 210, transport: 95, phoneInternet: 50, rentModest: 850, rentStandard: 1400, rentUpscale: 2500 },
    annualSalaryTiers2026: { entry: 34000, mid: 50000, senior: 74000, lead: 102000, exec: 155000 },
    historicalHeadlines: { 2002: 'France adopts the Euro.', 2023: 'Pension-age protests fill French boulevards.' }
  },

  jpn: {
    id: 'jpn',
    name: 'Japan',
    article: '',
    adjective: 'Japanese',
    region: 'Asia',
    tier: 2,
    currency: 'JPY',
    currencySymbol: '¥',
    flagCode: 'JP',
    defaultReligion: 'secular',
    passportValidityYears: 10,
    cities: ['Tokyo', 'Osaka', 'Yokohama', 'Kyoto'],
    examSystem: { name: 'Common University Entrance Exam', code: 'kyotsu', tutoringLabel: 'Juku (Cram School)', tutoringMonthly2026: 38000, placementName: 'National / Private Exam' },
    conscription: { enabled: false, windows: [] },
    healthcare: { publicCoveragePct: 0.70, publicQuality: 90, privateQuality: 93, checkup2026: 15000 },
    monthlyBasket2026: { foodAdult: 52000, foodChild: 30000, utilities: 22000, transport: 16000, phoneInternet: 8000, rentModest: 85000, rentStandard: 145000, rentUpscale: 280000 },
    annualSalaryTiers2026: { entry: 3800000, mid: 5800000, senior: 8600000, lead: 12000000, exec: 18500000 },
    historicalHeadlines: { 1991: 'Japan asset bubble bursts, ushering in decades of low inflation.', 2024: 'Bank of Japan ends negative rates as the yen weakens.' }
  },

  ita: {
    id: 'ita',
    name: 'Italy',
    article: '',
    adjective: 'Italian',
    region: 'Europe',
    tier: 2,
    currency: 'EUR',
    currencySymbol: '€',
    flagCode: 'IT',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['Milan', 'Rome', 'Turin', 'Bologna'],
    examSystem: { name: 'Esame di Maturità', code: 'maturita', tutoringLabel: 'Ripetizioni', tutoringMonthly2026: 180, placementName: 'Immatricolazione' },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 10, nonGradMonths: 10, monthlyStipend2026: 700, maxAge: 26, deferStudentUntilAge: 26, windows: [{ from: 1960, to: 1999, gender: 'm', gradMonths: 12, nonGradMonths: 12, callUpChance: 0.55 }, { from: 2000, to: 2004, gender: 'm', gradMonths: 10, nonGradMonths: 10, callUpChance: 0.35 }] },
    healthcare: { publicCoveragePct: 0.88, publicQuality: 82, privateQuality: 90, checkup2026: 110 },
    monthlyBasket2026: { foodAdult: 350, foodChild: 210, utilities: 200, transport: 90, phoneInternet: 45, rentModest: 750, rentStandard: 1250, rentUpscale: 2200 },
    annualSalaryTiers2026: { entry: 28000, mid: 42000, senior: 64000, lead: 90000, exec: 138000 },
    historicalHeadlines: { 2002: 'Euro replaces the Italian Lira.', 2020: 'Northern Italy faces Europe’s earliest COVID-19 lockdown.' }
  },

  sgp: {
    id: 'sgp',
    name: 'Singapore',
    article: '',
    adjective: 'Singaporean',
    region: 'Asia',
    tier: 2,
    currency: 'SGD',
    currencySymbol: 'S$',
    flagCode: 'SG',
    defaultReligion: 'secular',
    passportValidityYears: 10,
    cities: ['Singapore'],
    examSystem: { name: 'Singapore-Cambridge GCE A-Levels', code: 'sg_alevels', tutoringLabel: 'Tuition Centre', tutoringMonthly2026: 450, placementName: 'Joint Admissions' },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 24, nonGradMonths: 24, monthlyStipend2026: 750, startYear: 1967, maxAge: 25, deferStudentUntilAge: 19, windows: [{ from: 1967, to: 9999, gender: 'm', gradMonths: 24, nonGradMonths: 24 }] },
    healthcare: { publicCoveragePct: 0.75, publicQuality: 92, privateQuality: 96, checkup2026: 220 },
    monthlyBasket2026: { foodAdult: 650, foodChild: 380, utilities: 240, transport: 180, phoneInternet: 65, rentModest: 2100, rentStandard: 3600, rentUpscale: 6500 },
    annualSalaryTiers2026: { entry: 54000, mid: 88000, senior: 138000, lead: 195000, exec: 310000 },
    historicalHeadlines: { 1965: 'Singapore becomes an independent republic.', 2023: 'Expat Employment Pass COMPASS framework raises salary bars.' }
  },

  bra: {
    id: 'bra',
    name: 'Brazil',
    article: '',
    adjective: 'Brazilian',
    region: 'Americas',
    tier: 2,
    currency: 'BRL',
    currencySymbol: 'R$',
    flagCode: 'BR',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['São Paulo', 'Rio de Janeiro', 'Curitiba', 'Brasília'],
    examSystem: { name: 'ENEM', code: 'enem', tutoringLabel: 'Cursinho Pré-Vestibular', tutoringMonthly2026: 650, placementName: 'SiSU' },
    conscription: { enabled: true, gender: 'm', citizenOnly: true, gradMonths: 12, nonGradMonths: 12, monthlyStipend2026: 1000, maxAge: 21, deferStudentUntilAge: 21, windows: [{ from: 1960, to: 9999, gender: 'm', gradMonths: 12, nonGradMonths: 12, callUpChance: 0.15 }] },
    healthcare: { publicCoveragePct: 0.65, publicQuality: 60, privateQuality: 88, checkup2026: 420 },
    monthlyBasket2026: { foodAdult: 1100, foodChild: 650, utilities: 450, transport: 380, phoneInternet: 160, rentModest: 1800, rentStandard: 3200, rentUpscale: 6800 },
    annualSalaryTiers2026: { entry: 38000, mid: 72000, senior: 138000, lead: 220000, exec: 380000 },
    historicalHeadlines: { 1994: 'Plano Real tames hyperinflation with a new currency.', 2014: 'Deep recession tests Brazilian households.' }
  },

  ind: {
    id: 'ind',
    name: 'India',
    article: '',
    adjective: 'Indian',
    region: 'Asia',
    tier: 2,
    currency: 'INR',
    currencySymbol: '₹',
    flagCode: 'IN',
    defaultReligion: 'hindu',
    passportValidityYears: 10,
    cities: ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune'],
    examSystem: { name: 'CBSE Class XII + JEE/NEET', code: 'cbse', tutoringLabel: 'Coaching Institute', tutoringMonthly2026: 8500, placementName: 'JoSAA / University talking help' },
    conscription: { enabled: false, windows: [] },
    healthcare: { publicCoveragePct: 0.40, publicQuality: 54, privateQuality: 89, checkup2026: 3500 },
    monthlyBasket2026: { foodAdult: 9500, foodChild: 5500, utilities: 4200, transport: 3800, phoneInternet: 900, rentModest: 15000, rentStandard: 32000, rentUpscale: 75000 },
    annualSalaryTiers2026: { entry: 480000, mid: 1100000, senior: 2400000, lead: 4200000, exec: 7800000 },
    historicalHeadlines: { 1991: 'Economic liberalization opens India’s tech and private sectors.', 2016: 'Demonetization and UPI digital payments transform everyday money.' }
  },

  che: {
    id: 'che',
    name: 'Switzerland',
    article: '',
    adjective: 'Swiss',
    region: 'Europe',
    tier: 2,
    currency: 'CHF',
    currencySymbol: 'CHF',
    flagCode: 'CH',
    defaultReligion: 'christian',
    passportValidityYears: 10,
    cities: ['Zurich', 'Geneva', 'Bern', 'Basel', 'Lausanne'],
    examSystem: {
      name: 'Matura / Maturité',
      code: 'matura',
      tutoringLabel: 'Matura Prep Course',
      tutoringMonthly2026: 350,
      placementName: 'Cantonal Matura & University Admission'
    },
    conscription: {
      enabled: true,
      gender: 'm',
      gradMonths: 6,
      nonGradMonths: 6,
      exemptReasons: ['medical', 'civilian_service'],
      monthlyStipend2026: 1900,
      citizenOnly: true, maxAge: 25, deferStudentUntilAge: 25,
      windows: [{ from: 1960, to: 9999, gender: 'm', gradMonths: 6, nonGradMonths: 6, callUpChance: 0.8 }]
    },
    healthcare: { publicCoveragePct: 0.99, publicQuality: 90, privateQuality: 94, checkup2026: 250 },
    monthlyBasket2026: {
      foodAdult: 650,
      foodChild: 380,
      utilities: 220,
      transport: 150,
      phoneInternet: 90,
      rentModest: 1400,
      rentStandard: 2200,
      rentUpscale: 4200
    },
    annualSalaryTiers2026: { entry: 65000, mid: 85000, senior: 120000, lead: 160000, exec: 250000 },
    historicalHeadlines: {
      1971: 'Women win the vote in federal elections after decades of cantonal holdouts.',
      1992: 'Voters reject joining the European Economic Area; Switzerland stays outside the EU.',
      2002: 'Switzerland joins the United Nations after a referendum ends decades of staying out.',
      2015: 'The franc unpegs from the euro and soars overnight; exporters and cross-border shoppers reel.',
      2020: 'COVID-19 closes schools and borders; the federal government pays short-time work support.',
      2023: 'Credit Suisse collapses and is taken over by UBS in a state-brokered rescue.'
    }
  },

  swe: {
    id: 'swe',
    name: 'Sweden',
    article: '',
    adjective: 'Swedish',
    region: 'Europe',
    tier: 2,
    currency: 'SEK',
    currencySymbol: 'SEK',
    flagCode: 'SE',
    defaultReligion: 'christian',
    passportValidityYears: 5,
    cities: ['Stockholm', 'Gothenburg', 'Malmö', 'Uppsala', 'Umeå'],
    examSystem: {
      name: 'Gymnasiet & Högskoleprovet',
      code: 'gymnasiet',
      tutoringLabel: 'Högskoleprovet Prep',
      tutoringMonthly2026: 600,
      placementName: 'Antagning.se University Admission'
    },
    conscription: {
      enabled: true,
      gender: 'all',
      gradMonths: 11,
      nonGradMonths: 11,
      exemptReasons: ['medical'],
      monthlyStipend2026: 5500,
      citizenOnly: true, maxAge: 25, deferStudentUntilAge: 25,
      windows: [{ from: 1960, to: 2009, gender: 'm', gradMonths: 11, nonGradMonths: 11, callUpChance: 0.45 }, { from: 2017, to: 9999, gender: 'all', gradMonths: 11, nonGradMonths: 11, callUpChance: 0.15 }]
    },
    healthcare: { publicCoveragePct: 0.99, publicQuality: 88, privateQuality: 90, checkup2026: 300 },
    monthlyBasket2026: {
      foodAdult: 3500,
      foodChild: 2000,
      utilities: 1500,
      transport: 900,
      phoneInternet: 400,
      rentModest: 8000,
      rentStandard: 13000,
      rentUpscale: 25000
    },
    annualSalaryTiers2026: { entry: 360000, mid: 480000, senior: 650000, lead: 850000, exec: 1400000 },
    historicalHeadlines: {
      1975: 'A new constitution strips the king of political power; Sweden becomes a ceremonial monarchy.',
      1986: 'Prime Minister Olof Palme is assassinated on a Stockholm street; the murder is never solved.',
      1995: 'Sweden joins the European Union after a narrow referendum.',
      2003: 'Voters reject the euro; Sweden keeps the krona.',
      2020: 'COVID-19 takes a light-touch path. No lockdowns, but high deaths in care homes.',
      2024: 'Sweden joins NATO, ending two centuries of military non-alignment.'
    }
  },

  tur: {
    id: 'tur',
    name: 'Turkey',
    article: '',
    adjective: 'Turkish',
    region: 'Europe',
    tier: 2,
    currency: 'TRY',
    currencySymbol: 'TRY',
    flagCode: 'TR',
    defaultReligion: 'muslim',
    passportValidityYears: 10,
    cities: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya'],
    examSystem: {
      name: 'YKS (University Entrance Exam)',
      code: 'yks',
      tutoringLabel: 'Dershane / YKS Prep Course',
      tutoringMonthly2026: 8000,
      placementName: 'ÖSYM Placement'
    },
    conscription: {
      enabled: true,
      gender: 'm',
      gradMonths: 6,
      nonGradMonths: 6,
      exemptReasons: ['medical', 'only_son_deferment', 'paid_exemption'],
      monthlyStipend2026: 3000,
      citizenOnly: true, maxAge: 30, deferStudentUntilAge: 28,
      windows: [{ from: 1960, to: 2018, gender: 'm', gradMonths: 12, nonGradMonths: 15 }, { from: 2019, to: 9999, gender: 'm', gradMonths: 6, nonGradMonths: 6 }]
    },
    healthcare: { publicCoveragePct: 0.85, publicQuality: 70, privateQuality: 85, checkup2026: 1500 },
    monthlyBasket2026: {
      foodAdult: 12000,
      foodChild: 7000,
      utilities: 6000,
      transport: 3500,
      phoneInternet: 1200,
      rentModest: 25000,
      rentStandard: 45000,
      rentUpscale: 90000
    },
    annualSalaryTiers2026: { entry: 420000, mid: 720000, senior: 1200000, lead: 1800000, exec: 3600000 },
    historicalHeadlines: {
      1974: 'Turkey intervenes in Cyprus; the island splits and sanctions follow.',
      1980: 'A military coup suspends politics; generals rule until 1983.',
      1999: 'The İzmit earthquake kills over 17,000 and exposes shoddy construction.',
      2001: 'Economic crisis forces the lira to float; a banking collapse wipes out savings.',
      2002: 'The AKP wins power and begins two decades of rule.',
      2016: 'A failed coup attempt triggers mass purges across the army, courts and schools.',
      2023: 'Twin earthquakes in Kahramanmaraş kill over 50,000 across the south-east.'
    }
  }
};

export const COUNTRY_IDS = Object.keys(COUNTRIES);
/* Weak16-C conscription eras (modelled, labelled as such wherever a
   term is printed): compulsory service is a country-and-era fact, not
   a permanent flag. Germany called men up until the 2011 suspension,
   France and the Netherlands until the mid-1990s, Italy until 2004,
   Sweden's men until 2009 and everyone selectively from 2017, the UAE
   only from its 2014 law, Singapore from 1967; Saudi Arabia, Canada,
   Japan and India have no peacetime conscription in the playable era.
   Windows carry the era term and, where the board took only a share of
   the cohort (lottery, surplus, civilian-service diversion), a
   modelled callUpChance for that one board decision. Stipends are
   2026 local-currency anchors, era-scaled where they are paid. */
export function conscriptionRuleFor(countryId, year) {
  const c = COUNTRIES[countryId]?.conscription;
  if (!c?.enabled) return null;
  const y = Number(year);
  const w = (c.windows || []).find(x => y >= x.from && y <= x.to);
  return w ? { ...c, ...w } : null;
}
export function conscriptionGenderFits(rule, gender) {
  return !!rule && (rule.gender === 'all' || rule.gender === gender);
}
/* Would this cohort ever face a board? True when a window overlaps the
   years from turning 18 to the country's liability age cap. */
export function conscriptionCohortApplies(countryId, birthYear, gender) {
  const c = COUNTRIES[countryId]?.conscription;
  if (!c?.enabled) return false;
  const from = Number(birthYear) + 18, to = Number(birthYear) + (c.maxAge || 30);
  return (c.windows || []).some(w => w.to >= from && w.from <= to
    && (w.gender === 'all' || w.gender === gender));
}
/* Four-lives Slice A: a city that did not exist yet is not a birthplace,
   a move target or a listing city. New Cairo was decreed in 2000 and
   Sheikh Zayed City founded in 1995; 6 October City dates from 1979.
   Modelled founding years, stated here once. */
export const CITY_FOUNDED_YEAR = { 'New Cairo': 2000, 'Sheikh Zayed': 1995, '6 October City': 1979, 'Capital Gardens': 2016 };
export function cityExistsInYear(city, year) {
  const from = CITY_FOUNDED_YEAR[String(city || '')];
  return !from || Number(year) >= from;
}
export function citiesInYear(countryId, year) {
  const c = COUNTRIES[countryId];
  const list = (c?.cities || []).filter(city => cityExistsInYear(city, year));
  return list.length ? list : (c?.cities || []).slice(0, 1);
}
/* City-country truth: a dateline must never pair London with Egypt.
   Extra cities are university/real cities the short list omits. Every
   UNIVERSITY_CITY in institutions.js must appear here (or in the main
   list): enrolment moves the player to that city, so a missing entry
   (Jouy-en-Josas, Fortaleza, Manipal, …) made a true address read as
   a wrong-country bug. Housing rows likewise sit in real cities the
   short list omits (Miami, Makkah, Hurghada, …); a country name or a
   region in a row's city field is a data bug, never added here.
   Pinned by tests/bug-hunt-ledger-fixes.test.js and
   tests/bug-hunt-72-fixes.test.js. */
const EXTRA_CITIES = { deu:['Bochum','Heidelberg','Freiburg','Göttingen','Tübingen','Aachen','Bonn','Cologne'], gbr:['Oxford','Hull','Leeds','Liverpool','Sheffield','Glasgow','Cardiff','Belfast','St Andrews','Coventry','Durham'], egy:['Giza','6 October City','6th of October','Tanta','Zagazig','Helwan','Menoufia','Port Said','Suez','El Shorouk','Obour City','Obour','Badr','Sadat City','10th of Ramadan','Borg El Arab','New Administrative Capital','Capital Gardens','Ain Sokhna','Hurghada','El Alamein','Shibin El Kom'], usa:['Cambridge','Palo Alto','Ann Arbor','Durham','Berkeley','Stanford','New Haven','Princeton','Los Angeles','Miami','Seattle','Phoenix','Atlanta','Denver'], can:['Waterloo','Kingston','Winnipeg','Edmonton','Hamilton'], aus:['Canberra','Adelaide','Hobart','Wollongong'], nld:['Nijmegen','The Hague','Leiden','Delft','Groningen','Maastricht','Enschede'], fra:['Strasbourg','Grenoble','Montpellier','Nantes','Palaiseau','Jouy-en-Josas'], jpn:['Fukuoka','Kobe','Musashino','Nagoya','Sendai','Sapporo','Chiba'], ita:['Florence','Padua','Pisa','Naples','Catania'], bra:['Campinas','Porto Alegre','Fortaleza','Belo Horizonte'], ind:['Vellore','Chennai','Kolkata','Ahmedabad','Delhi','New Delhi','Tiruchirappalli','Manipal'], che:['St. Gallen','Fribourg'], swe:['Örebro','Lund','Linköping'], tur:['Eskisehir','Trabzon','Erzurum'], sau:['Dhahran','Tabuk','Abha','Thuwal','Makkah','Madinah','NEOM','AMAALA'], uae:['Fujairah','Ras Al Khaimah'] };
/* A region is not a city. Housing rows sell a home on Egypt's North
   Coast (the Sahel strip); stamping that region into S.city made the
   dateline read "North Coast, Egypt" as if it were a town and broke
   city-country truth. The home's city is El Alamein, the real city on
   that coast; North Coast stays as the district. Pinned by
   tests/bug-hunt-72-fixes.test.js. */
export const REGION_HOME_PLACE = { 'North Coast': { city: 'El Alamein', district: 'North Coast' } };
export function homePlaceForRegion(place) {
  return REGION_HOME_PLACE[String(place || '').trim()] || null;
}
export function cityBelongsToCountry(city, countryId) {
  if (!city || !countryId) return false;
  const norm = v => String(v).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const c = COUNTRIES[countryId];
  if (!c) return false;
  return [...(c.cities||[]), ...(EXTRA_CITIES[countryId]||[])].some(n => norm(n) === norm(city));
}

/* The save can carry a city as a display label ("New Cairo") or as a slug ("new_cairo"). Prose reads the label:
   this turns a slug into the country's own label where the country lists one, and title-cases anything else, so a
   raw key never reaches a card. */
export function cityLabel(city, countryId) {
  if (!city) return '';
  const raw = String(city).trim();
  if (!raw) return '';
  const c = COUNTRIES[countryId] || null;
  const slug = raw.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const hit = (c?.cities || []).find(n => n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') === slug);
  if (hit) return hit;
  return raw.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, ch => ch.toUpperCase());
}

/* v459 UNKNOWN COUNTRY (design call, mine, disclosed).
   The lookup used to be `COUNTRIES[id] || COUNTRIES.egy`, so any unknown code
   priced, named and formatted as Egypt with nothing said. A typo in a listing's
   country, a stale save or a half-renamed market then showed Egyptian pounds
   against a property in another country, and no test could see it, because the
   fallback looked like an ordinary value.
   Two behaviours now, split by where the code is running:
   - In Node (the test suite, and any script that imports the game code) an
     unknown code throws, so a typo fails the suite instead of turning into a
     plausible number. That is the loud part. It is keyed on the runtime, not on
     a test-runner flag: a test file run as plain `node tests/x.test.js` is just
     as strict as one run under `node --test`.
   - In play a throw would end the player's session, which is worse than a wrong
     label, so the game keeps running on Egypt's numbers but never quietly: it
     names the bad code once on the console, and the profile it returns carries
     unknownCountry so a screen or a log can point at it.
   A missing code (undefined, null, '') is a different case from a wrong code, and
   keeps the old Egypt default: the game reads it before the player picks a
   country, so it is not evidence of a bad market.
   `setUnknownCountryPolicy` lets a test pin either side: 'throw' forces the
   strict path outside the test runner, 'warn' pins the play path. */
const unknownCountryPolicy = { mode: 'auto' };
const warnedUnknownCountries = new Set();
export function setUnknownCountryPolicy(mode) {
  if (!['auto', 'throw', 'warn'].includes(mode)) throw new Error('unknown country policy: ' + mode);
  unknownCountryPolicy.mode = mode;
  warnedUnknownCountries.clear();
}
/* Strict wherever the game code is not in a browser: the suite, a probe script,
   a build step. The browser is the only place a player is waiting on the screen,
   and that is the one place a throw would cost more than a wrong label. */
const outsideBrowser = () => typeof window === 'undefined';

/* v627 - ONE ANSWER TO "IS THIS CODE STRICT?", SHARED BY EVERY LOOKUP THAT PRICES OR NAMES A COUNTRY.
   getCountry and the exchange-rate table both have to decide whether an unknown code is a loud
   failure or a labelled fallback, and they must decide it the same way, or a save can crash in one
   and be silently mispriced in the other. */
export function unknownCountryStrict() {
  return unknownCountryPolicy.mode === 'throw'
    || (unknownCountryPolicy.mode === 'auto' && outsideBrowser());
}
/* The same once-per-code console warning getCountry uses, so a code named by two lookups is named once. */
export function warnUnknownCountryOnce(key, message) {
  if (!key || warnedUnknownCountries.has(key)) return false;
  warnedUnknownCountries.add(key);
  if (typeof console !== 'undefined' && console.error) console.error('[world-life] ' + message);
  return true;
}

export function getCountry(countryId) {
  const key = countryId == null ? '' : String(countryId).toLowerCase();
  if (key && COUNTRIES[key]) return COUNTRIES[key];
  /* Phase 6: a missing country is not Egypt. Strict outside the browser so
     tests fail loudly; in play it warns once and labels the fallback. */
  const strict = unknownCountryPolicy.mode === 'throw'
    || (unknownCountryPolicy.mode === 'auto' && outsideBrowser());
  if (strict) {
    throw new Error(`Unknown country code "${countryId}". Known codes: ${COUNTRY_IDS.join(', ')}. `
      + 'A country code must name a real market; falling back to Egypt would price the wrong currency and hide the mistake.');
  }
  if (!warnedUnknownCountries.has(key)) {
    warnedUnknownCountries.add(key);
    if (typeof console !== 'undefined' && console.error) {
      console.error(`[world-life] unknown country code "${countryId}": showing Egypt's numbers so play keeps running, `
        + 'but this is a bug. Add the market to COUNTRIES or fix the code.');
    }
  }
  return { ...COUNTRIES.egy, unknownCountry: key };
}

/* Phase 6: the one labelled fallback for a missing country. Strict outside
   the browser so tests fail loudly; in play it warns once and returns 'egy'
   so the screen keeps running. Replaces silent `|| 'egy'` chains. */
export function missingCountry() {
  if (unknownCountryStrict()) {
    throw new Error('Missing country: a country code must name a real market; falling back to Egypt would price the wrong currency and hide the mistake.');
  }
  warnUnknownCountryOnce('', 'missing country: showing Egypt\'s numbers so play keeps running, but this is a bug.');
  return 'egy';
}

/* v2.26 — Arabic-market shared terms. The game was built Egypt-first, and a few
   Egyptian/Arabic terms leaked into shared render paths for every country
   (GAME DESIGN (mine, unsourced) scoping: the Arabic word stays for the three
   deep Arab markets, other countries get a neutral English label). */
/* v676ao - A COUNTRY NAME PRINTED MID-SENTENCE CARRIES ITS OWN ARTICLE.
   English says "no tenant in the United Kingdom", "no tenant in Egypt"; the
   article belongs to the name, not to the sentence around it. It lives on the
   country record (`article`, empty where the name takes none) so every card,
   journal line and message reads it from one place instead of a template
   adding "the" by hand, or forgetting to, which is how "in United Kingdom"
   kept coming back one template at a time. Accepts a country id, a country
   record, or a plain country name. */
export function countryNameInSentence(countryRef) {
  let cObj = null;
  if (countryRef && typeof countryRef === 'object') {
    cObj = countryRef;
  } else if (typeof countryRef === 'string' && countryRef) {
    const key = countryRef.toLowerCase();
    if (COUNTRIES[key]) cObj = COUNTRIES[key];
    else cObj = COUNTRY_IDS.map(id => COUNTRIES[id]).find(c => c.name.toLowerCase() === key) || null;
  }
  if (!cObj) return countryRef == null || countryRef === '' ? getCountry(null).name : String(countryRef);
  const name = cObj.name;
  return cObj.article ? `${cObj.article} ${name}` : name;
}

export function isArabMarket(countryId) {
  return ['egy', 'sau', 'uae'].includes(countryId);
}

export function instalmentsWord(countryId) {
  return isArabMarket(countryId) ? 'Aqsat' : 'instalments';
}

/* Rotating savings circle (ROSCA) naming: Egyptian "Gam'iya" (with the Egyptian
   hard G and the MoneyFellows reference), Gulf "Jam'iya", neutral "Savings
   Circle" elsewhere. Names for the three circle tiers follow the same split. */
export function savingsCircleWord(countryId) {
  return countryId === 'egy' ? "Gam'iya" : isArabMarket(countryId) ? "Jam'iya" : 'Savings Circle';
}

export function savingsCircleTierName(countryId, tier) {
  const egy = countryId === 'egy';
  const arab = isArabMarket(countryId);
  const word = savingsCircleWord(countryId);
  if (tier === 'property') return arab ? `Big Property Down-Payment ${word}` : 'Big Property Down-Payment Circle';
  if (tier === 'wedding') return egy ? `Marriage & Gehaz ${word}` : arab ? `Marriage ${word}` : 'Marriage Circle';
  return arab ? `Neighbourhood Trusted ${word}` : 'Neighbourhood Trusted Circle';
}

/* v2.42 — flavor word for the local currency unit, so ledger copy does not say "pound" to a Germany or Japan life. Singular, lowercase. */
/* Six-lives Slice A: money in a euro country before 1999 is not euros.
   Internal amounts are euro-equivalent; printing converts at the fixed
   conversion rate into the currency then in use (FRF 6.55957, NLG
   2.20371, DEM 1.95583, ITL 1936.27 per euro). formatMoney takes an
   optional year; screens and the turn set the money year once so the
   many existing calls print the year's currency. */
const LEGACY_EURO = { fra: ['FRF', 6.55957], nld: ['NLG', 2.20371], deu: ['DEM', 1.95583], ita: ['ITL', 1936.27] };
let _moneyYear = null;
export function setMoneyYear(year) { _moneyYear = Number(year) || null; }
export function currencyForCountryYear(countryId, year = _moneyYear) {
  const legacy = LEGACY_EURO[countryId];
  if (legacy && Number(year) && Number(year) < 1999) return { code: legacy[0], perEuro: legacy[1] };
  return { code: COUNTRIES[countryId]?.currency || String(countryId || '').toUpperCase(), perEuro: 1 };
}
export function currencyUnitWord(countryId, year = _moneyYear) {
  const code = currencyForCountryYear(countryId, year).code.toUpperCase();
  return ({ EGP: 'pound', GBP: 'pound', EUR: 'euro', FRF: 'franc', NLG: 'guilder', DEM: 'mark', ITL: 'lira', USD: 'dollar', CAD: 'dollar', AUD: 'dollar', SGD: 'dollar', JPY: 'yen', SAR: 'riyal', AED: 'dirham', CHF: 'franc', SEK: 'krona', BRL: 'real', INR: 'rupee', TRY: 'lira' })[code] || 'unit';
}

/* Phase 6: money with no country is not Egyptian money. Strict outside the
   browser; in play it warns once and prints EGP so the screen keeps running. */
function moneyCode(countryIdOrCurrency) {
  const cObj = COUNTRIES[countryIdOrCurrency];
  if (cObj) return cObj.currency;
  if (countryIdOrCurrency) return String(countryIdOrCurrency).toUpperCase();
  if (unknownCountryStrict()) {
    throw new Error('formatMoney called with no country. A missing country must not silently print EGP.');
  }
  warnUnknownCountryOnce('', 'money printed with no country: showing EGP so play keeps running, but this is a bug.');
  return 'EGP';
}

export function formatMoney(amount, countryIdOrCurrency, compact = false, year = _moneyYear) {
  const cur = COUNTRIES[countryIdOrCurrency] ? currencyForCountryYear(countryIdOrCurrency, year) : { code: moneyCode(countryIdOrCurrency), perEuro: 1 };
  const n = (Number(amount) || 0) * cur.perEuro;
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  const code = cur.code;

  if (compact && abs >= 1_000_000) {
    /* Batch47 playtest: a Pagani in Turkey printed 1562500.0M TRY.
       Compact money steps up to B and T like aboutMoney does. */
    const scales = [[1_000_000_000_000, 'T'], [1_000_000_000, 'B'], [1_000_000, 'M']];
    let [div, suffix] = scales.find(([d]) => abs >= d) || scales[2];
    let shown = (abs / div).toFixed(abs / div >= 10 ? 1 : 2);
    if (Number(shown) >= 1000 && suffix !== 'T') {
      div *= 1000; suffix = suffix === 'M' ? 'B' : 'T';
      shown = (abs / div).toFixed(2);
    }
    return `${sign}${shown}${suffix} ${code}`;
  }
  /* v223 - A FRACTIONAL AMOUNT PRINTS TWO DECIMALS, A WHOLE ONE PRINTS NONE. The same screen showed
     "9.7 EGP" beside "9.67 EGP" because toLocaleString drops a trailing zero; the stored value is
     untouched, and a whole amount renders exactly as it did before. */
  const rounded = abs >= 100 ? Math.round(abs) : Math.round(abs * 100) / 100;
  const shown = Number.isInteger(rounded)
    ? rounded.toLocaleString('en-US')
    : rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${sign}${shown} ${code}`;
}

/* Batch34 playtest: seeded lives ended with cash below zero and the
   screens said "You hold -73,404 EGP" - nobody holds a negative
   amount. One wording for the cash in hand, read by every lock,
   refusal and list head that names it: held when it is there,
   below zero by the amount when it is not. The figure never changes. */
export function cashHoldWords(cash, countryId, capital = false) {
  const n = Number(cash) || 0;
  const words = n < 0
    ? `your cash is below zero by ${formatMoney(-n, countryId)}`
    : `you hold ${formatMoney(n, countryId)}`;
  return capital ? words.charAt(0).toUpperCase() + words.slice(1) : words;
}

/* v730 - A UNIT PRICE KEEPS ITS PIASTRES WHATEVER ITS SIZE. formatMoney rounds anything at or over 100 to whole
   units, which is right for a total and wrong for a price a player multiplies: a rent of 1,488.50 a unit printed
   1,489 and the sum under it did not add up. A per-unit figure prints two decimals whenever it has them. */
export function formatUnitMoney(amount, countryIdOrCurrency, year = _moneyYear) {
  const cur = COUNTRIES[countryIdOrCurrency] ? currencyForCountryYear(countryIdOrCurrency, year) : { code: moneyCode(countryIdOrCurrency), perEuro: 1 };
  const n = (Number(amount) || 0) * cur.perEuro;
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  const code = cur.code;
  const exact = Math.round(abs * 100) / 100;
  const shown = Number.isInteger(exact)
    ? exact.toLocaleString('en-US')
    : exact.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${sign}${shown} ${code}`;
}

/* v646 - THE WORD "ABOUT" PROMISES A ROUNDED FIGURE, SO THE FIGURE IS ROUNDED.
   A sentence that reads "about 3,418,577 EGP" gives seven significant figures,
   which is a precision the word denies; a card that says "about" and then an
   exact number is telling the player two things at once. Every "about" money
   sentence goes through here: three significant figures, so 367,250 reads
   367,000 and 3,418,577 reads 3.42M. Figures of a million and up keep the M
   form because the digits after it are the significant ones. */
export function aboutMoney(amount, countryIdOrCurrency) {
  const n = Number(amount) || 0;
  const abs = Math.abs(n);
  const sign = n < 0 ? '\u2212' : '';
  const code = moneyCode(countryIdOrCurrency);
  if (!abs) return `0 ${code}`;
  /* Batch31: an about figure is whole money too — 4.53 EGP a year to
     keep read as an exact bill. Small sums round to whole units,
     never below 1 while there is a sum at all. */
  const scale = Math.max(1, Math.pow(10, Math.floor(Math.log10(abs)) - 2));
  const rounded = Math.max(1, Math.round(abs / scale) * scale);
  if (rounded >= 1_000_000_000_000) return `${sign}${(rounded / 1_000_000_000_000).toFixed(2).replace(/\.?0+$/, '')}T ${code}`;
  if (rounded >= 1_000_000_000) return `${sign}${(rounded / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')}B ${code}`;
  if (rounded >= 1_000_000) return `${sign}${(rounded / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M ${code}`;
  return `${sign}${rounded.toLocaleString('en-US')} ${code}`;
}
