/* Weak37 slice C: school & youth daily life — wraparound care
   (childminder, babysitter, breakfast / after-school / holiday
   clubs), the school year (uniform, meals, trip, hardship
   waiver, parents' evening and the named-subject report,
   detention and truancy, homework, music / swimming / sport
   clubs), and the teen transition (paper round, Saturday job,
   careers advice, subject choices, the application and
   personal statement, Clearing, halls vs private rent,
   freshers and societies). Before (measured on weak36
   bddfc361): "babysitter", "breakfast club", "parents
   evening", "truancy", "Saturday job", "careers advice",
   "personal statement", "student accommodation", "halls of
   residence" and "freshers" in zero files under src/. The
   existing owners are read, not rebuilt: teacher review,
   September intake, youth pathways, SEN, nursery and
   enrichment clubs, the automatic childcare bill and pocket
   money, child benefit and nursery subsidy, free school
   meals help, the automatic teen job and its age law, school
   tracks, and flatshare halls. All figures modelled and
   labelled; quote = charge throughout; no loop prints money. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const sy = await import('../src/systems/schoolYouth.js');
const data = await import('../src/data/schoolYouthData.js');
const eco = await import('../src/systems/economyEngine.js');
const cd = await import('../src/systems/childDevelopment.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: opts.tier || 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 500000; S.pacing = 'monthly';
  return S;
};
const kid = (S, id, age, name = 'Maya') => {
  S.people[id] = { id, firstName: name, fullName: `${name} Test`, age, alive: true,
    gender: 'f', residenceCountry: S.country,
    vitals: { smarts: 60, happiness: 70, health: 90, stress: 10 },
    rel: { affection: 70, resentment: 0 }, schoolExamStanding: 70, career: {},
    traits: { ambition: 60 } };
  S.relations.childIds.push(id);
  return S.people[id];
};
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);

/* 1. The table covers exactly the 18 countries, era gates are
      real, and no-system cases are honest. */
{
  assert.deepEqual(Object.keys(sy.SCHOOL_YOUTH_COUNTRY).sort(), [...COUNTRY_IDS].sort(),
    'the modelled table covers the 18 countries and no others');
  assert.equal(data.applicationSystemFor('gbr', 1980), 'UCCA', 'Britain applied through UCCA before UCAS');
  assert.equal(data.applicationSystemFor('gbr', 2025), 'UCAS', 'UCAS now');
  assert.equal(data.applicationSystemFor('fra', 2010), 'Admission Post-Bac', 'France before Parcoursup');
  assert.equal(data.applicationSystemFor('fra', 2025), 'Parcoursup', 'Parcoursup now');
  assert.equal(data.applicationSystemFor('usa', 1970), 'direct application to each college', 'the USA before the Common App');
  assert.equal(sy.SCHOOL_YOUTH_COUNTRY.swe.school.mealMonth, 0, 'Swedish school meals are free');
  assert.equal(sy.SCHOOL_YOUTH_COUNTRY.egy.apply.statement, false, 'tansik has no personal statement');
  assert.equal(sy.SCHOOL_YOUTH_COUNTRY.gbr.apply.clearing, 'clearing', 'Clearing is British');
  const old = mk('gbr', 40, 1980); kid(old, 'c1', 8);
  assert.equal(sy.wraparoundQuote(old, 'c1', 'breakfast').words,
    'No breakfast club is modelled in the United Kingdom in 1980: it reaches ordinary families from 1995 (modelled). A childminder or a babysitter is the road in this era. Nothing is charged.',
    'the era lock is whole');
  const egy = mk('egy', 40, 2025); kid(egy, 'c1', 13);
  assert.equal(sy.teenWorkQuote(egy, 'c1', 'paper-round').words,
    'No paper round is modelled in Egypt (modelled): children do not deliver the papers here. A Saturday job from age 15 is the road.',
    'the missing paper round is whole');
  const swe = mk('swe', 40, 2025); kid(swe, 'c1', 8);
  assert.equal(sy.schoolYearQuote(swe, 'c1').words,
    'The school year for Maya in Sweden (modelled): uniform 795 SEK for the year, school meals are free at the point of use here, so meals cost nothing, and 1 school trip 495 SEK. No hardship waiver stands on this record. Exactly 1,290 SEK is charged once for 2025, and the same year is never charged twice.',
    'free Swedish meals are whole');
}

/* 2. Wraparound care: quote = charge, sibling discount,
      subsidy through the existing claim, monthly tick deduped,
      arrears end it, and no double charge with nursery or the
      automatic childcare bill. */
{
  const S = mk('gbr', 40, 2025);
  kid(S, 'c1', 8); kid(S, 'c2', 6, 'Tom');
  const q = sy.wraparoundQuote(S, 'c1', 'afterschool');
  assert.equal(q.words,
    'An after-school club for Maya in the United Kingdom (modelled; registered childminders, school breakfast and after-school clubs, and penalty notices for unauthorised absence (modelled)): the hours after school until the end of the working day, on school days. The list price is 173 GBP a month, with no subsidy standing on your record. Exactly 173 GBP a month is charged, first month on starting, and 2 unpaid months end the arrangement. It ends by itself at age 15.',
    'the after-school quote is whole');
  const before = S.money.cash;
  const started = sy.startWraparound(S, 'c1', 'afterschool');
  assert.equal(started.ok, true, started.msg);
  assert.equal(before - S.money.cash, 173, 'first month quote = charge, to the unit');
  assert.equal(started.msg,
    'Maya started an after-school club in the United Kingdom (modelled): exactly 173 GBP a month, first month charged now.',
    'the start journal is whole');

  const sib = sy.wraparoundQuote(S, 'c2', 'afterschool');
  assert.equal(sib.words,
    'An after-school club for Tom in the United Kingdom (modelled; registered childminders, school breakfast and after-school clubs, and penalty notices for unauthorised absence (modelled)): the hours after school until the end of the working day, on school days. The list price is 173 GBP a month, less the 10% sibling discount while a brother or sister is in the same form, 156 GBP, with no subsidy standing on your record. Exactly 156 GBP a month is charged, first month on starting, and 2 unpaid months end the arrangement. It ends by itself at age 15.',
    'the sibling discount is whole');
  sy.startWraparound(S, 'c2', 'afterschool');

  /* Subsidy reads the free-school-meals claim, the existing owner. */
  S.benefitsSupport.claims.schoolMeals = { country: 'gbr', status: 'active' };
  assert.equal(sy.wraparoundQuote(S, 'c2', 'breakfast').words,
    'A breakfast club for Tom in the United Kingdom (modelled; registered childminders, school breakfast and after-school clubs, and penalty notices for unauthorised absence (modelled)): the hour before school, breakfast included, on school days. The list price is 58 GBP a month, less a 20% subsidy through your free school meals and school-cost help claim (modelled). Exactly 46 GBP a month is charged, first month on starting, and 2 unpaid months end the arrangement. It ends by itself at age 12.',
    'the subsidy quote is whole');

  /* Monthly tick: both clubs, sibling price recomputed, deduped. */
  S.month = 7;
  const mBefore = S.money.cash;
  sy.tickSchoolYouthAfterSettlement(S);
  assert.equal(mBefore - S.money.cash, 250,
    'July: 125 each after the sibling discount both ways and the subsidy');
  sy.tickSchoolYouthAfterSettlement(S);
  assert.equal(mBefore - S.money.cash, 250, 'the tick is deduped by month, never double-charged');

  /* Two unpaid months end the arrangement; arrears is net worth. */
  const A = mk('gbr', 40, 2025, { cash: 1000 });
  kid(A, 'c1', 8);
  sy.startWraparound(A, 'c1', 'childminder');
  A.money.cash = 0; A.month = 7;
  sy.tickSchoolYouthAfterSettlement(A);
  assert.ok(A.schoolYouth.care['c1:childminder'], 'one unpaid month keeps the childminder');
  A.month = 8;
  sy.tickSchoolYouthAfterSettlement(A);
  assert.equal(A.schoolYouth.care['c1:childminder'], undefined, 'two unpaid months end it');
  assert.ok(journalHas(A,
    'Two months of the childminder for Maya stand unpaid (1,730 GBP in arrears, modelled), so the arrangement ended. The arrears stays owed.'),
    'the arrears ending is whole');
  assert.equal(netWorthLines(A).find(l => l.id === 'schoolYouthArrears')?.value, -1730,
    'arrears count once in net worth');

  /* No double charge: nursery place refuses a childminder, and
     a childminder replaces the automatic under-6 bill. */
  const N = mk('gbr', 40, 2025);
  const nKid = kid(N, 'c1', 3);
  nKid.nursery = { id: 'standard', label: 'Nursery', year: 2025 };
  assert.equal(sy.wraparoundQuote(N, 'c1', 'childminder').words,
    'Maya has a paid nursery place this year (modelled), which already buys this care. A childminder beside it would charge for the same hours twice, so nothing is charged.',
    'the nursery double-charge lock is whole');
  const C = mk('gbr', 40, 2025);
  kid(C, 'c1', 3);
  C.career.employed = true; C.career.job = { monthlyGross: 3000, title: 'Clerk' };
  assert.equal(eco.childcareMonthlyCost(C).total, 305, 'the automatic bill stands before a childminder');
  sy.startWraparound(C, 'c1', 'childminder');
  assert.equal(eco.childcareMonthlyCost(C).total, 0, 'the childminder replaces the automatic bill');
  assert.equal(eco.childcareMonthlyCost(C).coveredKids, 1, 'the covered child is named');
}

/* 3. The school year: uniform, meals and trip with the
      hardship waiver, once a year; parents' evening and the
      named-subject report; homework and clubs bounded. */
{
  const S = mk('gbr', 40, 2025);
  kid(S, 'c1', 8);
  assert.equal(sy.schoolYearQuote(S, 'c1').words,
    'The school year for Maya in the United Kingdom (modelled): uniform 290 GBP for the year, school meals 58 GBP a month for the 9 term months, 522 GBP in all, and 1 school trip 77 GBP. No hardship waiver stands on this record. Exactly 889 GBP is charged once for 2025, and the same year is never charged twice.',
    'the school-year quote is whole');
  const before = S.money.cash;
  const paid = sy.paySchoolYear(S, 'c1');
  assert.equal(before - S.money.cash, 889, 'school year quote = charge');
  assert.equal(paid.msg,
    'The school year for Maya is paid for 2025 (modelled): uniform, meals and the school trip, exactly 889 GBP, paid from cash.',
    'the school-year journal is whole');
  assert.equal(sy.paySchoolYear(S, 'c1').ok, false, 'the same year is never charged twice');

  const H = mk('gbr', 40, 2025);
  kid(H, 'c1', 8);
  H.benefitsSupport.claims.schoolMeals = { country: 'gbr', status: 'active' };
  assert.equal(sy.schoolYearQuote(H, 'c1').words,
    'The school year for Maya in the United Kingdom (modelled): uniform 290 GBP for the year, school meals 58 GBP a month for the 9 term months, 522 GBP in all, and 1 school trip 77 GBP. The hardship waiver through your free school meals and school-cost help claim (modelled) takes 100% off meals and the trip and 50% off uniform. Exactly 145 GBP is charged once for 2025, and the same year is never charged twice.',
    'the hardship waiver is whole');

  const evening = sy.attendParentsEvening(S, 'c1');
  assert.equal(evening.msg,
    "Parents' evening for Maya and the school report for 2025 (modelled): Mathematics 65/100, English 63/100, Science 64/100, History 72/100, Geography 70/100, Art 75/100. Art is the strongest subject and English is where the work is.",
    'the report names its subjects, whole');
  assert.equal(sy.attendParentsEvening(S, 'c1').msg,
    "This year's parents' evening for Maya already happened (modelled), and the school report is on the record. One evening a year.",
    'one evening a year, whole');
  assert.equal(sy.schoolReportFor(S, 'c1').subjects.length, 6, 'six named subjects stand on the record');

  /* Homework and clubs: term charge, September effect bounded,
     two-club cap shared with enrichment clubs. */
  assert.equal(sy.setHomeworkRoutine(S, 'c1', 'steady').msg,
    'Maya keeps a steady homework routine (modelled): the work is done the evening it is set, exam standing rises a little over the school year, and detention and truancy grow less likely.',
    'the homework journal is whole');
  const cq = sy.schoolClubQuote(S, 'c1', 'music');
  assert.equal(cq.words,
    'The music club for Maya (modelled): choir, orchestra or band practice after school. Exactly 87 GBP a term, 3 terms a year (September, January, April), first term on joining. Over a school year it gives happiness +2, smarts +1, bounded, and no more however long it runs.',
    'the club quote is whole');
  const cBefore = S.money.cash;
  sy.joinSchoolClub(S, 'c1', 'music');
  assert.equal(cBefore - S.money.cash, 87, 'first term quote = charge');
  sy.joinSchoolClub(S, 'c1', 'swimming');
  assert.equal(sy.schoolClubQuote(S, 'c1', 'sport').words,
    'Maya already has 2 clubs this year (modelled), school and enrichment together. A third leaves no week for school or sleep.',
    'the two-club cap is whole');
  S.month = 9;
  const sBefore = S.money.cash;
  sy.tickSchoolYouthAfterSettlement(S);
  assert.equal(sBefore - S.money.cash, 174, 'September charges both club terms, exact');
  assert.equal(S.people.c1.schoolExamStanding, 71, 'steady homework lifts standing 1 over the year');
  assert.equal(S.people.c1.vitals.happiness, 72, 'music lifts happiness 2, bounded');
  assert.equal(S.people.c1.vitals.health, 92, 'swimming lifts health 2, bounded');
}

/* 4. Detention and truancy: bounded, once a year, parent
      consequence where a fine is real, none invented where
      it is not. */
{
  const D = mk('deu', 40, 2025);
  kid(D, 'c1', 14);
  D.people.c1.schoolExamStanding = 40;
  sy.setHomeworkRoutine(D, 'c1', 'light');
  const before = D.money.cash;
  const hit = sy.schoolConductYear(D, 'c1');
  assert.equal(hit.kind, 'truancy', 'the German truancy year lands');
  assert.equal(before - D.money.cash, 490, 'the penalty notice is charged once, exact');
  assert.equal(hit.msg,
    'Truancy: Maya skipped school and the school found out (modelled). Exam standing slips a little. A penalty notice of exactly 490 EUR was charged to you as the parent (modelled), once, and the school wants a meeting.',
    'the truancy journal is whole');
  assert.equal(D.people.c1.schoolExamStanding, 39, 'standing slips 1, bounded');
  assert.equal(sy.schoolConductYear(D, 'c1'), null, 'conduct is once a school year at most');

  const P = mk('gbr', 15, 2026);
  P.education.stage = 'high'; P.education.schoolId = 'x';
  P.education.schoolName = 'Test School'; P.education.academicSkill = 40;
  P.education.studyEffort = 'coasting';
  sy.setHomeworkRoutine(P, 'player', 'light');
  const pHit = sy.schoolConductYear(P, 'player');
  assert.equal(pHit.msg,
    'Truancy: you skipped school and the school found out (modelled). Exam standing slips a little. The school told your parents and wants a meeting; any penalty notice is theirs as parents, never charged to you (modelled).',
    'the player truancy journal is whole');
}

/* 5. Teen work: age and hours law, pay exact, half saved,
      pocket money beside it, no double job, yearly childhood
      tick pays 12 months and never a thirteenth. */
{
  const T = mk('gbr', 16, 2025, { month: 9 });
  const q = sy.teenWorkQuote(T, 'player', 'saturday-job');
  assert.equal(q.words,
    'A Saturday job for you in the United Kingdom (modelled): lawful from age 16, 8 hours a week inside the 12-hour school-week cap (modelled law), paying exactly 403 GBP a month. Half is saved on the record and half is yours to spend; pocket money of 59 GBP a month from your parents stands beside it, unchanged, because the two are different money. At 8 hours a week or under exam standing does not slip for the work (modelled). It ends by itself at 18.',
    'the Saturday job quote is whole, pocket money beside it');
  assert.equal(eco.childPocketMoneyMonthly(T), 59, 'pocket money is the existing owner\'s figure');
  const started = sy.startTeenWork(T, 'player', 'saturday-job');
  assert.equal(started.msg,
    'You started a Saturday job in the United Kingdom (modelled): 8 hours a week inside the 12-hour school-week cap, exactly 403 GBP a month, half of it saved.',
    'the teen job journal is whole');
  const cash = T.money.cash;
  sy.tickSchoolYouthYearly(T);
  assert.equal(T.money.cash - cash, 4836, '12 months of pay on the yearly childhood turn, exact');
  assert.equal(T.schoolYouth.teenWork.player.savedLocal, 2412, 'half saved, never more than half');
  sy.tickSchoolYouthYearly(T);
  assert.equal(T.money.cash - cash, 4836, 'never a thirteenth month in one year');

  const young = mk('gbr', 40, 2025);
  kid(young, 'c1', 12);
  assert.equal(sy.teenWorkQuote(young, 'c1', 'paper-round').words,
    'A paper round here is lawful from age 13 to 17 in a school week (modelled law); Maya is 12.',
    'the age law is whole');
  kid(young, 'c2', 13, 'Tom');
  const paper = sy.teenWorkQuote(young, 'c2', 'paper-round');
  assert.equal(paper.ok, true, paper.words);
  assert.equal(paper.hours, 6, 'the paper round sits inside the hours cap');
  sy.startTeenWork(young, 'c2', 'paper-round');
  young.month = 7;
  sy.tickSchoolYouthAfterSettlement(young);
  assert.equal(young.people.c2.career.savingsLocal, Math.floor(paper.monthlyLocal / 2),
    'half of a child\'s pay is saved where the record can see it');
  /* The automatic part-time job does not start beside a chosen one. */
  young.people.c2.age = 16;
  young.people.c2.traits.ambition = 90;
  cd.tickChildDevelopmentYear(young, young.people.c2);
  assert.equal(young.people.c2.development?.partTimeJob, undefined,
    'no automatic job beside the chosen paper round');
  const auto = mk('gbr', 40, 2025);
  kid(auto, 'c1', 16);
  auto.people.c1.development = { partTimeJob: { kind: 'shop assistant', monthly: 100 } };
  assert.equal(sy.teenWorkQuote(auto, 'c1', 'saturday-job').words,
    'Maya already has part-time work on the record (modelled). One job beside school, never two.',
    'the double-job lock is whole');
}

/* 6. Careers advice, subject choices feeding routes, the
      application, personal statement, Clearing and the honest
      no-statement system. */
{
  const A = mk('gbr', 17, 2025);
  assert.equal(sy.careersAdviceQuote(A, 'player').words,
    'Careers advice for you in the United Kingdom (modelled): the school careers adviser, free, as schools here provide it. It reads the school report and the subjects on the record and names which subject set feeds which university route, and it strengthens a later application a bounded amount. Once a year.',
    'the careers advice quote is whole');
  assert.equal(sy.attendCareersAdvice(A, 'player').msg,
    'You had careers advice at school in the United Kingdom (modelled), free. The adviser read the school report and named which subjects feed which university route.',
    'the careers advice journal is whole');
  assert.equal(sy.chooseSubjectSet(A, 'player', 'humanities').msg,
    'You chose humanities (modelled): History, Geography, Literature, Languages — the road to law, media, education and business. A university route outside these subjects asks for a higher score at application (modelled).',
    'the subject choice is whole');
  assert.equal(sy.applicationQuote(A, 'medicine').words,
    'Applying for medicine through UCAS in the United Kingdom (modelled): 5 choices on one application, a fee of exactly 28 GBP, and a personal statement to draft, up to 3 drafts, each strengthening the application a bounded amount. The modelled bar for this route is 97/100. humanities does not feed this route (modelled): the application bar stands 5 points higher, because the subjects this course asks for are not on the record. If the score lands within 5 points of the bar, Clearing is the road to a late place (modelled). The fee buys a decision, not a place; enrolment and tuition stay with the university itself.',
    'the application quote is whole, subjects feeding the bar');
  const cash = A.money.cash;
  const app = sy.startApplication(A, 'medicine');
  assert.equal(app.chargedLocal, 28, 'application fee quote = charge, family savings paying');
  assert.equal(A.money.cash, cash, 'the child\'s own cash is untouched when family pays');
  assert.equal(app.msg,
    'You applied for medicine through UCAS (modelled): exactly 28 GBP, paid from your family\'s savings, bar 97/100. The personal statement is yours to draft.',
    'the application journal is whole');
  assert.equal(sy.draftPersonalStatement(A).msg,
    'Personal statement draft 1 of 3 is written (modelled): the application stands a bounded amount stronger, and no fee was charged for your own words.',
    'the draft journal is whole');
  A.month = 7;
  sy.draftPersonalStatement(A);
  A.education.highSchoolScore = 93;
  assert.equal(sy.settleApplication(A).msg,
    'Clearing through UCAS found a late place for medicine (modelled): exam score 93/100 and 3 points of application strength against a bar of 97/100, inside the 5-point clearing reach. Enrolment and tuition are the university\'s own next step.',
    'the Clearing decision is whole');

  const E = mk('egy', 17, 2025);
  assert.equal(sy.applicationQuote(E, 'medicine').words,
    'Applying for medicine through tansik placement stages in Egypt (modelled): 1 choice on one application, a fee of exactly 440 EGP, and no personal statement in this system — placement runs on the exam score alone, so no statement is invented. The modelled bar for this route is 92/100. No subject set is chosen yet (modelled), so no route is fed or closed by subjects. If the score lands within 5 points of the bar, a late or waiting-list round is the road to a place (modelled). The fee buys a decision, not a place; enrolment and tuition stay with the university itself.',
    'the tansik quote is whole, no statement invented');
  sy.startApplication(E, 'medicine');
  assert.equal(sy.draftPersonalStatement(E).msg,
    'tansik placement stages has no personal statement (modelled): placement runs on the exam score alone, so there is nothing to draft and nothing is charged.',
    'the no-statement lock is whole');
  E.education.highSchoolScore = 90;
  assert.equal(sy.settleApplication(E).outcome, 'late-round place', 'the late round lands');
}

/* 7. Student living: halls vs private rent through the
      flatshare owner, freshers once, societies capped. */
{
  const U = mk('gbr', 19, 2025);
  U.education.university = { name: 'Test University', majorLabel: 'Business',
    yearInProgram: 1, totalYears: 3, elapsedMonths: 0, country: 'gbr' };
  const q = sy.studentLivingQuote(U);
  assert.equal(q.words,
    'Student accommodation in halls of residence (modelled): exactly 611 GBP a month all in, deposit 471 GBP held as your money, bills inside the one payment; private rent in a shared house (modelled): exactly 732 GBP a month all in, deposit 663 GBP held as your money; living at home with your parents costs the board you already pay, and no second rent stands beside it. Freshers week costs exactly 77 GBP once in the first year and a society exactly 39 GBP a year, at most 2 societies, each a bounded lift and no more (modelled).',
    'the student living comparison is whole');
  const cash = U.money.cash;
  const fresh = sy.joinFreshers(U);
  assert.equal(cash - U.money.cash, 77, 'freshers quote = charge');
  assert.equal(fresh.msg,
    'Freshers week at Test University (modelled): exactly 77 GBP for the wristband, the societies fair and the first nights out. New faces everywhere, sleep in short supply, and the year feels started.',
    'the freshers journal is whole');
  assert.equal(sy.joinFreshers(U).ok, false, 'freshers is once, at the start');
  sy.joinSociety(U, 'debate society');
  sy.joinSociety(U, 'music society');
  assert.equal(sy.joinSociety(U, 'film society').msg,
    'You already hold 2 societies this year (modelled). A third leaves no week for the degree.',
    'the society cap is whole');
  const joined = sy.schoolYouthAction(U, 'halls-join');
  assert.equal(joined.ok, true, joined.msg);
  assert.equal(U.housing.monthlyRent, 611, 'halls rent is the flatshare owner\'s figure, charged once there');
  assert.equal(U.housing.playerLease.deposit, 471, 'the halls deposit is the quoted deposit');
}

/* 8. Old saves heal, the panel renders both sides, and a life
      with nothing chosen is charged nothing. */
{
  const old = mk('gbr', 40, 2025);
  kid(old, 'c1', 8);
  delete old.schoolYouth;
  const cash = old.money.cash;
  ensureExtendedState(old);
  assert.deepEqual(Object.keys(old.schoolYouth.care), [], 'an old save starts with no care arranged');
  sy.tickSchoolYouthAfterSettlement(old);
  assert.equal(old.money.cash, cash, 'loading and ticking an old save moves no money');
  old.schoolYouth = { care: { bad: 'x' }, teenWork: null, arrearsLocal: 'x' };
  ensureExtendedState(old);
  assert.deepEqual(old.schoolYouth.care, {}, 'a broken record heals empty');
  assert.equal(old.schoolYouth.arrearsLocal, 0, 'broken arrears heal to nothing owed');

  const parent = mk('gbr', 40, 2025);
  kid(parent, 'c1', 8);
  const parentText = strip(renderEducationTabHtml(parent, {}));
  assert.ok(parentText.includes('School and youth daily life'), 'the panel renders for a parent');
  assert.ok(parentText.includes('Breakfast club for Maya'), 'the breakfast club button renders with its price');
  assert.ok(parentText.includes("Parents' evening and school report (Maya)"), 'the parents evening button renders');
  const teen = mk('gbr', 16, 2025);
  teen.education.stage = 'high';
  const teenText = strip(renderEducationTabHtml(teen, {}));
  assert.ok(teenText.includes('Saturday job for You'), 'the Saturday job button renders for the player');
  assert.ok(teenText.includes('Careers advice for You'), 'careers advice renders for the player');
}

console.log('weak37-c school-youth: all assertions passed');
