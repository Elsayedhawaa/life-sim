/* Weak35-D — apprenticeship depth and adult learning: the country
   table. One row per country (18), read by tradesPostgrad.js (the
   apprenticeship owner since weak20-C) and adultLearning.js (the
   evening/open degree and adult basic-skills owner), so the panel,
   the quote and the monthly tick cannot disagree about which system
   a life is in.
 *
 * Every figure is MODELLED game tuning shaped like the real system
 * and labelled modelled wherever it prints; no line claims a statute
 * or a sourced price. Route and institution names are the real system
 * names, era-gated where the name is young (the UK apprenticeship
 * levy from 2017, the Open University teaching from 1971, IGNOU from
 * 1985). Fees are months of the country's own entry wage in the
 * save's year, so they era-scale with the wage the player could earn
 * instead of studying. Egypt and the Gulf are honestly thin: a
 * workshop place under a master, open education that is mostly a
 * paper route, no student-loan product (weak30-B) — said in the
 * words, never dressed up as a German dual system. */

/* appr.strength: 'strong' dual/chamber systems where a training
   place that loses its employer is usually re-placed, 'mid' where a
   provider helps but the place can still end, 'thin' where the place
   is the employer and losing them ends it. employerEndPct is the
   modelled chance a year the employer ends the place (closure,
   insolvency, sponsor withdrawal); transferProtected means the
   system finds a new training employer instead of ending the
   apprenticeship (from transferFrom where that protection is young).
   dayReleaseDays is study time inside the 40-hour apprentice week,
   at studyPlace — it is not extra hours on top of the job. */
export const ADULT_LEARNING_COUNTRY = {
  egy: {
    appr: { strength: 'thin', dayReleaseDays: 0.5, studyPlace: 'a technical training centre (modelled half day)',
      levyFrom: null, levyWords: 'There is no apprenticeship levy here: the place is a master workshop that takes you on, and the state training centres carry only part of the teaching (modelled).',
      employerEndPct: 10, transferProtected: false,
      systemWords: 'A thin route, honestly: most training is inside one workshop under a master craftsman, the certificate is only as strong as the training behind it, and there is no chamber to find you a new place if the workshop closes (modelled).' },
    degree: { openName: 'Cairo University Open Education', openFrom: 1991,
      eveningName: 'evening (intisab) study at a public university',
      eveningFeeMonths: 0.25, openFeeMonths: 0.35, sponsorShare: 0.5, clawbackMonths: 24 },
    basic: { provider: 'the state adult-literacy authority (mahw al-ummiya) and local classes',
      literacyFeeMonths: 0.05, numeracyFeeMonths: 0.05, digitalFeeMonths: 0.4, basicFreeFrom: null,
      basicWords: 'Adult literacy classes run through the state literacy authority and local centres for a small fee (modelled); places are real but uneven outside the big cities.' },
  },
  sau: {
    appr: { strength: 'thin', dayReleaseDays: 1, studyPlace: 'a TVTC technical college',
      levyFrom: null, levyWords: 'There is no apprenticeship levy here: training runs through TVTC colleges and the employer who sponsors you (modelled).',
      employerEndPct: 8, transferProtected: false,
      systemWords: 'A thin route for a sponsored worker, honestly: your residence is tied to your sponsor, so an employer who ends the training can end your right to stay as well (modelled). Citizens train through TVTC with the state carrying more of the cost.' },
    degree: { openName: 'Saudi Electronic University', openFrom: 2011,
      eveningName: 'evening study at a local university',
      eveningFeeMonths: 0.8, openFeeMonths: 0.7, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'state adult-education classes',
      literacyFeeMonths: 0.05, numeracyFeeMonths: 0.05, digitalFeeMonths: 0.4, basicFreeFrom: null,
      basicWords: 'Adult classes are a state service, aimed first at citizens (modelled); a sponsored worker pays a small fee and studies outside work hours.' },
  },
  uae: {
    appr: { strength: 'thin', dayReleaseDays: 0.5, studyPlace: 'an applied-technology institute (modelled half day)',
      levyFrom: null, levyWords: 'There is no apprenticeship levy here: the place is an employer who trains you, and applied-technology institutes carry the classroom part (modelled).',
      employerEndPct: 8, transferProtected: false,
      systemWords: 'A thin route for a sponsored worker, honestly: your residence is tied to your sponsor, so an employer who ends the training can end your right to stay as well (modelled).' },
    degree: { openName: 'Hamdan Bin Mohammed Smart University', openFrom: 2002,
      eveningName: 'evening study at a local university',
      eveningFeeMonths: 0.9, openFeeMonths: 0.75, sponsorShare: 0.5, clawbackMonths: 24 },
    basic: { provider: 'adult-education centres',
      literacyFeeMonths: 0.1, numeracyFeeMonths: 0.1, digitalFeeMonths: 0.5, basicFreeFrom: null,
      basicWords: 'Adult classes run through education centres for a fee (modelled); most are aimed at citizens, and a sponsored worker fits them around the job.' },
  },
  gbr: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'college day release (off-the-job training)',
      levyFrom: 2017, levyWords: 'Since 2017 large employers pay an apprenticeship levy that funds the training (modelled): the teaching is paid for, your wage is the employer’s, and a provider is expected to help find a new employer if yours folds.',
      levyWordsBefore: 'There is no apprenticeship levy yet in this era (modelled; it arrives in 2017): training money comes through providers and government programmes, and if your employer folds the place usually ends with them.',
      employerEndPct: 5, transferProtected: false, transferFrom: 2017,
      systemWords: 'A real route with a provider and off-the-job training, but the place still depends on one employer keeping you (modelled).' },
    degree: { openName: 'The Open University', openFrom: 1971,
      eveningName: 'part-time evening degree at a local university',
      eveningFeeMonths: 0.9, openFeeMonths: 1.1, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'further-education colleges and adult education services',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.3, basicFreeFrom: 2001,
      basicWords: 'Reading, writing and maths courses for adults are free at further-education colleges in the modern era (modelled); before that a small fee stood.' },
  },
  usa: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'classroom hours with the training provider',
      levyFrom: null, levyWords: 'There is no national apprenticeship levy here: a registered apprenticeship is an employer programme with classroom hours, strong in the union trades and thin outside them (modelled).',
      employerEndPct: 6, transferProtected: false,
      systemWords: 'A patchy route, honestly: excellent where a union or a big employer runs it, and simply not on offer in many places and trades (modelled).' },
    degree: { openName: 'correspondence and online degree study', openFrom: 1960,
      eveningName: 'evening degree at a local college',
      eveningFeeMonths: 0.8, openFeeMonths: 0.75, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'adult education centres and community colleges',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.4, basicFreeFrom: 1966,
      basicWords: 'Adult basic education is a public service through local centres (modelled free in the modern era); quality and waiting lists vary by place.' },
  },
  deu: {
    appr: { strength: 'strong', dayReleaseDays: 1.5, studyPlace: 'Berufsschule (vocational school)',
      levyFrom: null, levyWords: 'There is no levy to pay as an apprentice: the company pays your wage and the state pays the Berufsschule, and the chamber (IHK/HWK) examines you at the end (modelled).',
      employerEndPct: 3, transferProtected: true,
      systemWords: 'The strongest route in this game, as in life: company and Berufsschule together, a chamber exam, and a certificate employers across the country read the same way (modelled). If your company folds, the chamber helps place you with another training company.' },
    degree: { openName: 'FernUniversität in Hagen', openFrom: 1974,
      eveningName: 'part-time evening study at a local university or Fachhochschule',
      eveningFeeMonths: 0.2, openFeeMonths: 0.25, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'the Volkshochschule (adult education centre)',
      literacyFeeMonths: 0.05, numeracyFeeMonths: 0.05, digitalFeeMonths: 0.3, basicFreeFrom: null,
      basicWords: 'The Volkshochschule in almost every town runs reading, writing and maths courses for adults for a small fee (modelled).' },
  },
  can: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'technical training blocks at a college',
      levyFrom: null, levyWords: 'There is no national levy here: provinces run the apprenticeship, you work for an employer and take technical training blocks at a college toward the Red Seal (modelled).',
      employerEndPct: 5, transferProtected: false,
      systemWords: 'A solid provincial route, with the Red Seal certificate read across the country at the end (modelled).' },
    degree: { openName: 'Athabasca University (distance study)', openFrom: 1970,
      eveningName: 'part-time evening degree at a local university',
      eveningFeeMonths: 0.7, openFeeMonths: 0.7, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'adult learning centres and colleges',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.3, basicFreeFrom: 1980,
      basicWords: 'Adult literacy and numeracy upgrading is a public service in most provinces in the modern era (modelled free); before that a small fee stood.' },
  },
  aus: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'TAFE training',
      levyFrom: null, levyWords: 'There is no levy on you: the employer pays your wage and government incentives help carry the training, with TAFE doing the teaching (modelled).',
      employerEndPct: 5, transferProtected: false,
      systemWords: 'A real earn-and-learn route with a Certificate III at the end that employers read nationally (modelled).' },
    degree: { openName: 'Open Universities Australia', openFrom: 1993,
      eveningName: 'part-time evening degree at a local university',
      eveningFeeMonths: 0.85, openFeeMonths: 0.85, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'TAFE and adult community education',
      literacyFeeMonths: 0.05, numeracyFeeMonths: 0.05, digitalFeeMonths: 0.3, basicFreeFrom: null,
      basicWords: 'TAFE runs adult literacy and numeracy courses for a small fee (modelled), with fee help for people out of work.' },
  },
  nld: {
    appr: { strength: 'strong', dayReleaseDays: 1, studyPlace: 'an MBO college (one day a week)',
      levyFrom: null, levyWords: 'There is no levy on you: in BBL work-based learning the employer pays your wage for four days and the MBO college teaches you on the fifth (modelled).',
      employerEndPct: 4, transferProtected: true,
      systemWords: 'A strong work-based route: four days earning, one day at college, and an MBO diploma at the end (modelled). If the employer folds, the college helps find another placement.' },
    degree: { openName: 'Open Universiteit', openFrom: 1984,
      eveningName: 'part-time evening study (deeltijd) at a local university or hogeschool',
      eveningFeeMonths: 0.5, openFeeMonths: 0.5, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'ROC adult education (educatie)',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.3, basicFreeFrom: 1996,
      basicWords: 'Adult basic education through the ROC colleges is a public service in the modern era (modelled free); before that a small fee stood.' },
  },
  fra: {
    appr: { strength: 'strong', dayReleaseDays: 1, studyPlace: 'a CFA training centre',
      levyFrom: null, levyWords: 'Employers pay a training levy (taxe d’apprentissage) that funds the CFA centres (modelled): the teaching is paid for and your wage is the employer’s.',
      employerEndPct: 4, transferProtected: true,
      systemWords: 'A strong alternance route: employer and CFA centre together, with a CAP/BP certificate at the end (modelled). If the employer folds, the CFA helps find another.' },
    degree: { openName: 'CNED distance study', openFrom: 1960,
      eveningName: 'evening study (cours du soir) at a local university',
      eveningFeeMonths: 0.25, openFeeMonths: 0.3, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'adult training centres and associations',
      literacyFeeMonths: 0.05, numeracyFeeMonths: 0.05, digitalFeeMonths: 0.3, basicFreeFrom: null,
      basicWords: 'Adult reading, writing and maths courses run through training centres and associations for a small fee (modelled).' },
  },
  jpn: {
    appr: { strength: 'mid', dayReleaseDays: 0.5, studyPlace: 'a vocational school (modelled half day)',
      levyFrom: null, levyWords: 'There is no apprenticeship levy and no dual system here: training is a vocational school plus an employer who teaches the job, and the skill-test certificate is the proof at the end (modelled).',
      employerEndPct: 5, transferProtected: false,
      systemWords: 'A school-first route, honestly: the classroom part is real, but the earn-while-you-learn place inside one company is thinner than in Germany (modelled).' },
    degree: { openName: 'The Open University of Japan', openFrom: 1985,
      eveningName: 'evening division (yakan) study at a local university',
      eveningFeeMonths: 0.7, openFeeMonths: 0.5, sponsorShare: 0.5, clawbackMonths: 24 },
    basic: { provider: 'municipal adult classes',
      literacyFeeMonths: 0.05, numeracyFeeMonths: 0.05, digitalFeeMonths: 0.4, basicFreeFrom: null,
      basicWords: 'Municipal classes for adults run for a small fee (modelled); basic schooling here is near-universal, so the courses are small.' },
  },
  ita: {
    appr: { strength: 'mid', dayReleaseDays: 0.5, studyPlace: 'training provider hours (modelled half day)',
      levyFrom: null, levyWords: 'There is no levy on you: the apprenticeship contract (apprendistato) carries training hours with a provider beside the job (modelled).',
      employerEndPct: 6, transferProtected: false,
      systemWords: 'A real contract route, honestly uneven by region and by employer (modelled).' },
    degree: { openName: 'a telematic (online) university', openFrom: 2003,
      eveningName: 'part-time study (tempo parziale) at a local university',
      eveningFeeMonths: 0.4, openFeeMonths: 0.7, sponsorShare: 0.5, clawbackMonths: 24 },
    basic: { provider: 'adult education centres (CPIA)',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.3, basicFreeFrom: 2015,
      basicWords: 'Adult education centres (CPIA) run basic courses as a public service in the modern era (modelled free); before that a small fee stood.' },
  },
  sgp: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'ITE training',
      levyFrom: null, levyWords: 'There is no levy on you: an ITE traineeship pays a wage while the institute carries the teaching (modelled).',
      employerEndPct: 5, transferProtected: false,
      systemWords: 'A structured earn-and-learn route with a Nitec certificate at the end (modelled).' },
    degree: { openName: 'Singapore University of Social Sciences (part-time and online)', openFrom: 2005,
      eveningName: 'part-time evening degree at a local university',
      eveningFeeMonths: 0.85, openFeeMonths: 0.75, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'adult learning institutes',
      literacyFeeMonths: 0.1, numeracyFeeMonths: 0.1, digitalFeeMonths: 0.3, basicFreeFrom: null,
      basicWords: 'Adult basic courses run through learning institutes with subsidies for citizens (modelled small fee).' },
  },
  bra: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'SENAI/SENAC training',
      levyFrom: null, levyWords: 'Industry pays a levy that funds SENAI/SENAC (modelled): the teaching is paid for, and the jovem aprendiz contract pays your wage.',
      employerEndPct: 6, transferProtected: false,
      systemWords: 'A real levy-funded training system, honestly strongest for the young and in the industrial states (modelled).' },
    degree: { openName: 'Universidade Aberta do Brasil (distance study)', openFrom: 2006,
      eveningName: 'evening (noturno) degree at a local university',
      eveningFeeMonths: 0.5, openFeeMonths: 0.3, sponsorShare: 0.5, clawbackMonths: 24 },
    basic: { provider: 'EJA adult and youth education classes',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.3, basicFreeFrom: 1988,
      basicWords: 'EJA classes for adults who missed school are a public service in the modern era (modelled free); before that a small fee stood.' },
  },
  ind: {
    appr: { strength: 'thin', dayReleaseDays: 1, studyPlace: 'an ITI (Industrial Training Institute)',
      levyFrom: null, levyWords: 'There is no levy funding your place: an ITI course and an apprenticeship under the Apprentices Act are the route, and places are competed for (modelled).',
      employerEndPct: 8, transferProtected: false,
      systemWords: 'A thin route, honestly: ITI seats and formal apprenticeship places are far fewer than the young people who want them, and much trade learning is informal beside a master (modelled).' },
    degree: { openName: 'IGNOU (Indira Gandhi National Open University)', openFrom: 1985,
      eveningName: 'evening study at a local college',
      eveningFeeMonths: 0.2, openFeeMonths: 0.15, sponsorShare: 0.5, clawbackMonths: 24 },
    basic: { provider: 'adult literacy missions and local centres',
      literacyFeeMonths: 0.02, numeracyFeeMonths: 0.02, digitalFeeMonths: 0.3, basicFreeFrom: null,
      basicWords: 'Adult literacy programmes run through state missions and local centres for a token fee (modelled); reach is uneven outside the towns.' },
  },
  che: {
    appr: { strength: 'strong', dayReleaseDays: 1, studyPlace: 'a vocational school (Berufsfachschule)',
      levyFrom: null, levyWords: 'There is no levy on you: the company pays your wage, the canton pays the vocational school, and the federal EFZ certificate ends it (modelled).',
      employerEndPct: 3, transferProtected: true,
      systemWords: 'One of the strongest routes in this game: most school-leavers train this way and the EFZ is read everywhere (modelled). If the company folds, the canton helps place you again.' },
    degree: { openName: 'FernUni Schweiz (distance study)', openFrom: 1992,
      eveningName: 'part-time evening study at a local university or Fachhochschule',
      eveningFeeMonths: 0.4, openFeeMonths: 0.5, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'adult education providers and cantonal programmes',
      literacyFeeMonths: 0.1, numeracyFeeMonths: 0.1, digitalFeeMonths: 0.4, basicFreeFrom: null,
      basicWords: 'Adult basic courses run through cantonal programmes and providers for a fee (modelled), with help for people out of work.' },
  },
  swe: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'workplace learning beside upper-secondary study',
      levyFrom: null, levyWords: 'There is no apprenticeship levy: vocational training sits inside upper-secondary school with workplace learning, paid for by the municipality (modelled).',
      employerEndPct: 4, transferProtected: true,
      systemWords: 'A school-carried route: the municipality holds your place, so one employer folding does not end your training (modelled).' },
    degree: { openName: 'distance study at a Swedish university', openFrom: 1977,
      eveningName: 'part-time evening study at a local university',
      eveningFeeMonths: 0.15, openFeeMonths: 0.15, sponsorShare: 0.75, clawbackMonths: 24 },
    basic: { provider: 'municipal adult education (Komvux)',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.2, basicFreeFrom: 1968,
      basicWords: 'Komvux municipal adult education is a public service (modelled free in the modern era): reading, writing and maths courses beside a job are an ordinary thing here.' },
  },
  tur: {
    appr: { strength: 'mid', dayReleaseDays: 1, studyPlace: 'a vocational education centre (mesleki eğitim merkezi)',
      levyFrom: null, levyWords: 'There is no levy on you: you work in the workplace and attend the vocational centre, with state support toward the apprentice wage in the modern era (modelled).',
      employerEndPct: 7, transferProtected: false,
      systemWords: 'A real workplace-and-centre route, honestly dependent on the master and the workshop keeping you (modelled).' },
    degree: { openName: 'Anadolu University open education (Açıköğretim)', openFrom: 1982,
      eveningName: 'evening (ikinci öğretim) study at a local university',
      eveningFeeMonths: 0.3, openFeeMonths: 0.2, sponsorShare: 0.5, clawbackMonths: 24 },
    basic: { provider: 'public education centres (halk eğitim merkezi)',
      literacyFeeMonths: 0, numeracyFeeMonths: 0, digitalFeeMonths: 0.3, basicFreeFrom: 1981,
      basicWords: 'Public education centres run adult literacy courses as a public service in the modern era (modelled free); before that a small fee stood.' },
  },
};

export const adultLearningProfile = country =>
  ADULT_LEARNING_COUNTRY[country] || ADULT_LEARNING_COUNTRY.egy;

/* Apprenticeship system facts for a country in a year: the levy and
   the transfer protection are era-gated where they are young (the UK
   levy and provider re-placement duty are modelled from 2017; before
   that a British place that lost its employer simply ended, at the
   higher modelled rate). */
export function apprenticeshipSystemFor(country, year) {
  const a = adultLearningProfile(country).appr;
  const y = Number(year) || 2026;
  const levyLive = a.levyFrom != null && y >= a.levyFrom;
  const transferProtected = !!a.transferProtected
    || (a.transferFrom != null && y >= a.transferFrom);
  const employerEndPct = country === 'gbr' && !levyLive
    ? a.employerEndPct + 3 : a.employerEndPct;
  return { ...a, levyLive, transferProtected, employerEndPct,
    levyWords: a.levyFrom != null && !levyLive && a.levyWordsBefore ? a.levyWordsBefore : a.levyWords };
}

/* The adult-learning record. An old save starts with nothing
   invented: no course, no certificates, no sponsorship, and loading
   it moves no money. A malformed record heals to the shell; a real
   one keeps its figures. */
export function ensureAdultLearningRecord(S) {
  if (!S.adultLearning || typeof S.adultLearning !== 'object'
      || Array.isArray(S.adultLearning))
    S.adultLearning = { active: null, basic: {}, history: [], pick: 'business', sponsorship: null };
  const r = S.adultLearning;
  if (!r.basic || typeof r.basic !== 'object' || Array.isArray(r.basic)) r.basic = {};
  if (!Array.isArray(r.history)) r.history = [];
  if (typeof r.pick !== 'string' || !r.pick) r.pick = 'business';
  const a = r.active;
  if (a && (typeof a !== 'object' || Array.isArray(a) || !a.kind
      || !Number.isFinite(Number(a.totalMonths))
      || !Number.isFinite(Number(a.elapsedMonths)))) r.active = null;
  const sp = r.sponsorship;
  if (sp && (typeof sp !== 'object' || Array.isArray(sp) || !sp.employer
      || !Array.isArray(sp.tails))) r.sponsorship = null;
  return r;
}
