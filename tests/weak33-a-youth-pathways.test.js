/* Weak33 slice A: youth pathways — homeschooling, boarding
   school, gap year / working holiday, au pair, child trust /
   junior savings. Before (measured on weak32 bf3f03d4):
   "homeschool", "boarding school", "working holiday" and
   "junior ISA" in zero files under src/ and tests/; "au pair"
   only a job label and a staff row; "gap year" only a recruiter
   test variable. All figures modelled and labelled. Quote =
   charge throughout, and no loop prints money: a teaching
   parent gives up paid hours, boarding fees only leave, a
   working holiday nets casual wages less tax and living costs
   inside a closing age window, au pair pocket money is capped
   by an hours cap, and junior savings are capped, locked until
   18 and paid to the child, never back to the parent. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const yp = await import('../src/systems/youthPathways.js');
const data = await import('../src/data/youthPathwaysData.js');
const eco = await import('../src/systems/economyEngine.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  return S;
};
const kid = (S, id, age, name = 'Maya') => {
  S.people[id] = { id, firstName: name, fullName: `${name} Test`, age, alive: true,
    gender: 'f', residenceCountry: S.country,
    vitals: { smarts: 60, happiness: 70, health: 90, stress: 10 },
    rel: { affection: 70, resentment: 0 }, schoolExamStanding: 70, career: {} };
  S.relations.childIds.push(id);
  return S.people[id];
};
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);
const advance = (S, months) => {
  for (let i = 0; i < months; i++) {
    S.month = S.month % 12 + 1;
    if (S.month === 1) S.year++;
    yp.tickYouthPathwaysAfterSettlement(S);
  }
};

/* 1. The tables cover exactly the 18 countries, era gates are
      real, and no-system countries are honest. */
{
  assert.deepEqual(Object.keys(yp.YOUTH_COUNTRY).sort(), [...COUNTRY_IDS].sort(),
    'the modelled table covers the 18 countries and no others');
  const banned2025 = COUNTRY_IDS.filter(id => data.homeschoolStatusFor(id, 2025) === 'banned');
  assert.deepEqual(banned2025.sort(), ['deu', 'egy', 'swe', 'tur'],
    'homeschooling is banned or unrecognised in Germany, Egypt, Sweden and Turkey in 2025');
  assert.equal(data.homeschoolStatusFor('fra', 2019), 'legal', 'France was a declaration before 2021');
  assert.equal(data.homeschoolStatusFor('fra', 2025), 'restricted', 'France needs authorisation from 2021');
  assert.equal(data.homeschoolStatusFor('usa', 1985), 'restricted', 'the USA was restricted state by state');
  assert.equal(data.homeschoolStatusFor('usa', 2025), 'legal', 'the USA is legal in every state now');
  assert.equal(data.homeschoolStatusFor('swe', 2005), 'restricted', 'Sweden restricted before 2011');
  assert.equal(data.homeschoolStatusFor('bra', 2020), 'restricted', 'Brazil sat in legal grey before 2022');
  assert.equal(data.homeschoolStatusFor('bra', 2025), 'legal', 'Brazil regulated it from 2022');
  assert.deepEqual(data.workingHolidayDestinationsFor('egy', 2025), [],
    'no working-holiday route is invented for an Egyptian passport');
  assert.deepEqual(data.workingHolidayDestinationsFor('sau', 2025), [],
    'no working-holiday route is invented for a Saudi passport');
  assert.deepEqual(data.workingHolidayDestinationsFor('ind', 2021), [],
    'India had no modelled route before 2022');
  assert.deepEqual(data.workingHolidayDestinationsFor('ind', 2025), ['gbr'],
    'India enters Britain\'s Youth Mobility ballot from 2022');
  assert.ok(data.workingHolidayDestinationsFor('gbr', 2025).includes('aus'),
    'a British passport can work a holiday in Australia');
  assert.ok(!data.auPairHostsFor(2025).includes('gbr'),
    'Britain\'s au pair route is closed in 2025');
  assert.ok(data.auPairHostsFor(2019).includes('gbr'),
    'Britain hosted au pairs before 2021');
  assert.equal(data.juniorSchemeFor('gbr', 2008).label, 'Child Trust Fund',
    'the Child Trust Fund window is real');
  assert.equal(data.juniorSchemeFor('gbr', 2008).seed2026, 250,
    'the Child Trust Fund government seed');
  assert.equal(data.juniorSchemeFor('gbr', 2025).label, 'Junior ISA',
    'the Junior ISA replaced it');
  assert.equal(data.juniorSchemeFor('can', 2025).matchPct, 0.20,
    'the RESP grant matches a fifth');
  const D = mk('deu', 12, 2025);
  assert.equal(yp.homeschoolQuote(D, 'player').words,
    'Homeschooling is not an option in Germany in 2025: school attendance itself is compulsory (Schulpflicht): home education is not a lawful route and fines follow absence (modelled). You stay in school.',
    'the German ban is whole');
  const E = mk('egy', 40, 2025); kid(E, 'c1', 10);
  assert.equal(yp.homeschoolQuote(E, 'c1').words,
    'Homeschooling is not an option in Egypt in 2025: school attendance is compulsory and home education is not recognised for exams or progression (modelled). Maya stays in school.',
    'the Egyptian non-recognition is whole');
  assert.equal(yp.workingHolidayQuote(mk('gbr', 25, 2025), 'usa').words,
    'No working-holiday route is modelled into United States (modelled): the United States has no working holiday visa, and exchange-visitor routes are a different system, not built here.',
    'the missing US working holiday is whole');
  assert.equal(yp.workingHolidayQuote(mk('egy', 25, 2025), 'aus').words,
    'Australia does not take working holidaymakers from Egypt (modelled eligibility table). No working-holiday route is modelled for a passport from Egypt at all.',
    'the Egyptian eligibility truth is whole');
}

/* 2. Homeschooling: quote = charge, parent time priced, club
      offset, September year, inspection, return transition,
      player-as-child paid by family. */
{
  const S = mk('gbr', 40, 2025);
  kid(S, 'c1', 10);
  S.career.job = { monthlyGross: 4000, title: 'Clerk' };
  const q = yp.homeschoolQuote(S, 'c1');
  assert.equal(q.words,
    'Educating Maya at home in United Kingdom (modelled): It is lawful here: education is compulsory, school is not: parents may educate at home and the council may ask how (modelled). Curriculum and materials 580 GBP a year and exam entry 240 GBP a year, charged each September (820 GBP in all, first year on starting). Your time is the real cost: while you teach at home and hold a job, 15% of your monthly pay is given up to shorter hours (modelled, about 600 GBP a month on your current pay), taken once however many children you teach. The family registers and may be asked how the education is going (modelled). A home-education club for friends and group work costs 39 GBP a month (modelled) and is what keeps exam standing rising; without it standing holds still and loneliness bites a little. Returning to school later is allowed, with a settling term.',
    'the homeschool quote is whole, parent time priced in it');
  const before = S.money.cash;
  const started = yp.startHomeschool(S, 'c1', true);
  assert.equal(started.ok, true, started.msg);
  assert.equal(before - S.money.cash, 820, 'first year quote = charge, to the unit');
  assert.equal(started.msg,
    'Maya left school to be educated at home in United Kingdom (modelled): 820 GBP for the first year of curriculum and exam entry, paid from cash, and a home-education club at 39 GBP a month for friends and group work. Your teaching time comes out of your working hours.',
    'the start journal is whole');
  assert.equal(S.people.c1.schooling.status, 'homeschool', 'the schooling record says home education');

  /* A month of club plus shorter hours, exact. */
  S.month = 7;
  const mBefore = S.money.cash;
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.equal(mBefore - S.money.cash, 639, 'club 39 plus 600 lost pay, exact');
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.equal(mBefore - S.money.cash, 639, 'the tick is deduped by month, never double-charged');

  /* September: the next year charged, standing up 1 with club. */
  S.year = 2026; S.month = 9;
  const sBefore = S.money.cash;
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.equal(sBefore - S.money.cash, 1490, 'September: 850 curriculum and exams, 40 club, 600 lost pay');
  assert.equal(S.people.c1.schoolExamStanding, 71, 'standing rises 1 with a club, bounded under a paid year');
  assert.ok(journalHas(S,
    'Home education year for Maya: 850 GBP curriculum and exam entry charged (modelled, paid from cash). Club, group work and exam practice keep standing rising a little.'),
    'the September journal is whole');
  assert.ok(journalHas(S,
    'Teaching at home costs 600 GBP a month in shorter working hours (modelled: 15% of pay), taken once however many children are taught.'),
    'the lost-pay journal is whole');

  /* Return to school: a settling term, not a free toggle. */
  const returned = yp.returnToSchool(S, 'c1');
  assert.equal(returned.msg,
    'Maya returned to school after 2 years of home education (modelled). The first term is a settling term: new teachers, new routines, exam standing down a little while it becomes ordinary.',
    'the return journal is whole');
  assert.equal(S.people.c1.schoolExamStanding, 70, 'the settling term costs the point the club year gained');
  assert.equal(S.youthPathways.homeschool.c1, undefined, 'home education has ended');

  /* No club: standing holds, happiness dips. */
  const N = mk('gbr', 40, 2025);
  kid(N, 'c1', 10);
  yp.startHomeschool(N, 'c1', false);
  N.year = 2026; N.month = 9;
  yp.tickYouthPathwaysAfterSettlement(N);
  assert.equal(N.people.c1.schoolExamStanding, 70, 'no club, no standing rise');
  assert.equal(N.people.c1.vitals.happiness, 68, 'loneliness bites a little without a club');

  /* Inspection where it is real: France warns, then ends it. */
  const F = mk('fra', 40, 2025);
  kid(F, 'c1', 10);
  F.money.cash = 100000;
  assert.equal(yp.homeschoolQuote(F, 'c1').status, 'restricted', 'France restricts from 2021');
  yp.startHomeschool(F, 'c1', false);
  for (let yr = 2026; yr <= 2036 && F.youthPathways.homeschool.c1; yr++) {
    F.year = yr; F.month = 9;
    yp.tickYouthPathwaysAfterSettlement(F);
  }
  assert.equal(F.youthPathways.homeschool.c1, undefined, 'a second poor inspection ends it');
  assert.ok(journalHas(F,
    'The home-education inspection for Maya found gaps to close (modelled warning 1). A second poor inspection ends home education here.'),
    'the inspection warning is whole');
  assert.ok(journalHas(F,
    'A second poor inspection ended home education for Maya in France (modelled): the education provided was judged not suitable, and a school place follows.'),
    'the inspection ending is whole');

  /* The player as a schoolchild: family pays, time is theirs. */
  const P = mk('gbr', 12, 2025);
  P.money.cash = 5000;
  const pr = yp.startHomeschool(P, 'player', true);
  assert.equal(pr.ok, true, pr.msg);
  assert.equal(pr.msg,
    "You left school to be educated at home in United Kingdom (modelled): 820 GBP for the first year of curriculum and exam entry, paid from your family's savings, and a home-education club at 39 GBP a month for friends and group work. Your parents' time is the real cost.",
    'the player-as-child start is whole');
  assert.equal(P.money.cash, 5000, 'family savings paid, not the child\'s cash');
  assert.equal(P.education.schoolName, 'Home education (modelled)', 'the school name says home education');
}

/* 3. Boarding: termly quote = charge, means-tested bursary,
      sibling discount bounded, arrears lose the place,
      homesickness bounded. */
{
  const S = mk('gbr', 40, 2025);
  kid(S, 'c1', 12); kid(S, 'c2', 10, 'Tom');
  S.career.job = { monthlyGross: 3000, title: 'Clerk' };
  S.money.cash = 100000;
  const q = yp.boardingQuote(S, 'c1');
  assert.equal(q.words,
    'A boarding place for Maya in United Kingdom (modelled): independent boarding schools, with means-tested bursaries that can reach the whole fee (modelled). List fee 13,475 GBP a term, 3 terms a year (September, January, April). A means-tested bursary on your income and savings covers 38% of the fee (modelled), so the term fee is 8,355 GBP. Exeat travel home adds 116 GBP a term, so 8,471 GBP a term in all, first term on starting. The first year is homesick for most children (modelled); exam standing rises a little more than a day school, less than the best international year. Two unpaid terms lose the place.',
    'the boarding quote is whole, bursary in it');
  const before = S.money.cash;
  const started = yp.startBoarding(S, 'c1');
  assert.equal(started.ok, true, started.msg);
  assert.equal(before - S.money.cash, 8471, 'first term quote = charge, exeat included');
  assert.equal(S.people.c1.vitals.happiness, 67, 'the first nights away cost happiness');

  /* Sibling discount: 10% off the bursaried fee, bounded. */
  const sib = yp.boardingTermQuote(S, 'c2');
  assert.equal(sib.siblingPct, 0.10, 'the second boarding child gets 10%');
  assert.equal(sib.feeLocal, 7519, 'sibling fee exact: 8,355 less 10%, rounded');
  assert.equal(sib.termLocal, 7635, 'sibling term exact with exeat');

  /* September term charged again, exact, journal whole. */
  S.month = 9;
  const tBefore = S.money.cash;
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.equal(tBefore - S.money.cash, 8471, 'September term quote = charge');
  assert.ok(journalHas(S,
    'Boarding term for Maya: 8,471 GBP charged (modelled, paid from cash: fee after a 38% bursary plus exeat travel home).'),
    'the term journal is whole');

  /* A rich family gets no bursary. */
  const R = mk('gbr', 40, 2025);
  kid(R, 'c1', 12);
  R.career.job = { monthlyGross: 20000, title: 'Director' };
  assert.equal(yp.boardingBursaryPct(R, 'gbr'), 0, 'no bursary on a high income');
  assert.match(yp.boardingQuote(R, 'c1').words,
    /No bursary on your income and savings \(modelled means test\), so the term fee is the full 13,475 GBP\./,
    'the no-bursary truth is in the quote');

  /* Two unpaid terms lose the place. */
  const A = mk('gbr', 40, 2025);
  kid(A, 'c1', 12);
  A.career.job = { monthlyGross: 20000, title: 'Director' };
  A.money.cash = 20000;
  yp.startBoarding(A, 'c1');
  A.money.cash = 0; A.month = 9;
  yp.tickYouthPathwaysAfterSettlement(A);
  assert.ok(A.youthPathways.boarding.c1, 'one unpaid term keeps the place');
  assert.ok(journalHas(A,
    'The 13,591 GBP boarding term for Maya could not be paid and went into arrears: 13,591 GBP now stands (modelled). A second unpaid term loses the place.'),
    'the arrears warning is whole');
  A.year = 2026; A.month = 1;
  yp.tickYouthPathwaysAfterSettlement(A);
  assert.equal(A.youthPathways.boarding.c1, undefined, 'two unpaid terms lose the place');
  assert.ok(journalHas(A,
    'Two boarding terms for Maya stand unpaid (27,711 GBP in arrears, modelled), so the school withdrew the place. A day school at home follows, and the arrears stays owed.'),
    'the withdrawn place is whole');

  /* The year's effect, bounded between paid local and
     international. */
  const Y = mk('gbr', 40, 2025);
  kid(Y, 'c1', 12);
  Y.career.job = { monthlyGross: 3000, title: 'Clerk' };
  Y.money.cash = 200000;
  yp.startBoarding(Y, 'c1');
  Y.year = 2026; Y.month = 9;
  yp.tickYouthPathwaysAfterSettlement(Y);
  assert.equal(Y.people.c1.schoolExamStanding, 73, 'boarding standing +3 a year, bounded');
  assert.ok(journalHas(Y,
    "Maya's first boarding year is done (modelled): homesickness easing, exam standing up a little, friends made the slow way."),
    'the homesick first year is whole');
}

/* 4. Gap year: three shapes priced, settled monthly, once,
      experience capped at a year. */
{
  const S = mk('gbr', 18, 2025);
  assert.equal(yp.gapYearQuote(S, 'work').words,
    'A working gap year at home (modelled): 12 months casual work at home, saving what living costs do not take. Casual work pays about 1,830 GBP a month before living costs of about 743 GBP, so about 1,087 GBP a month is saved. It counts as experience (modelled, at most 1 year of career experience) and it happens once.',
    'the working gap year is whole');
  assert.equal(yp.gapYearQuote(S, 'travel').words,
    'A travelling gap year at home (modelled): 12 months travelling, with no wage coming in. It costs about 1,552 GBP a month, 18,624 GBP over the year. It counts as experience (modelled, at most 1 year of career experience) and it happens once.',
    'the travelling gap year is whole, cost named');
  const before = S.money.cash;
  const started = yp.startGapYear(S, 'work');
  assert.equal(started.ok, true, started.msg);
  advance(S, 12);
  assert.equal(S.money.cash - before, 13044, '12 months at 1,087 net, exact');
  assert.equal(S.youthPathways.gap, null, 'the year ends by itself');
  assert.equal(S.career.yearsExperience, 1, 'experience capped at 1 year');
  assert.ok(journalHas(S,
    'Your working gap year ended (modelled): 12 months, 13,044 GBP netted, and a year of experience on the record. What comes next starts now.'),
    'the gap year ending is whole');
  assert.equal(yp.gapYearQuote(S, 'work').words,
    'You already took your gap year (modelled: once in a life).',
    'once in a life, said plainly');
  assert.equal(yp.gapYearQuote(mk('gbr', 30, 2025), 'work').words,
    'A gap year here is for ages 17 to 24, between school and what comes next (modelled); you are 30.',
    'the age window is whole');
}

/* 5. Working holiday: proof of funds, fee exact, tax and
      living costs monthly, age and eligibility locks, overstay
      into the visa record. */
{
  const S = mk('gbr', 25, 2025);
  S.money.cash = 50000;
  const q = yp.workingHolidayQuote(S, 'aus');
  assert.equal(q.words,
    'A working holiday in Australia (modelled): 12 months for ages 18 to 35, a fee of 337 GBP (650 AUD, modelled), and proof of 2,522 GBP in funds (4,860 AUD, modelled) held before you go — the funds stay yours, the fee does not come back. Work: work is capped at 6 months with one employer (modelled); specified farm work can earn a second year, which is not modelled here. Casual work pays about 1,917 GBP a month, less 15% tax (288 GBP) and about 1,111 GBP living costs, so about 518 GBP a month is saved (modelled). English improves while you are there, a bounded amount. Staying past the end is overstaying, with the usual consequences.',
    'the working holiday quote is whole, both monies named');
  const before = S.money.cash;
  const started = yp.startWorkingHoliday(S, 'aus');
  assert.equal(started.ok, true, started.msg);
  assert.equal(before - S.money.cash, 337, 'fee quote = charge; proof of funds stays yours');
  S.month = 7;
  const mBefore = S.money.cash;
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.equal(S.money.cash - mBefore, 518, 'a month nets wages less tax less living, exact');

  /* Proof of funds binds before any charge. */
  const P = mk('gbr', 25, 2025);
  P.money.cash = 1000;
  const refused = yp.startWorkingHoliday(P, 'aus');
  assert.equal(refused.ok, false, 'proof of funds refuses');
  assert.equal(refused.msg,
    'A working holiday in Australia needs proof of 2,522 GBP in funds plus the 337 GBP fee (modelled), and you hold 1,000 GBP in cash. Nothing was charged and no visa was granted.',
    'the proof-of-funds refusal is whole');
  assert.equal(P.money.cash, 1000, 'nothing was charged');

  /* Age window and the India ballot era gate. */
  assert.equal(yp.workingHolidayQuote(mk('gbr', 36, 2025), 'aus').words,
    'A working holiday in Australia is for ages 18 to 35 (modelled); you are 36. The window has closed for good.',
    'the closed window is whole');
  assert.equal(yp.workingHolidayQuote(mk('ind', 25, 2021), 'gbr').words,
    'United Kingdom does not take working holidaymakers from India until 2022 (modelled eligibility table). No working-holiday route is modelled for a passport from India at all.',
    'the India era gate is whole');
  const I = mk('ind', 25, 2025);
  assert.equal(yp.workingHolidayQuote(I, 'gbr').ok, true, 'India to Britain opens from 2022');

  /* Overstay: living costs land, no wage, ban and history. */
  const O = mk('gbr', 25, 2025);
  O.money.cash = 50000;
  yp.startWorkingHoliday(O, 'aus');
  advance(O, 12);
  assert.ok(journalHas(O,
    'Your working holiday time in Australia has run out (modelled). Come home on time, or overstay and carry the record of it.'),
    'the time-up warning is whole');
  const oBefore = O.money.cash;
  advance(O, 2);
  assert.equal(oBefore - O.money.cash, 2222, 'overstay months cost living, earn nothing');
  const ended = yp.endWorkingHoliday(O, true);
  assert.equal(ended.msg,
    'You came home from Australia after overstaying your working holiday by 2 months (modelled). The stay netted 3,994 GBP and the experience counts, but the overstay is on your record. Australia bans you from re-entering until 2028 (modelled entry ban).',
    'the overstay ending is whole');
  assert.equal(O.legal.entryBans.aus, 2028, 'the entry ban lands in the visa record');
  assert.equal(O.legal.overstayHistory.length, 1, 'the overstay history is recorded');
  assert.equal(O.legal.overstayHistory[0].months, 2, 'the overstay months are recorded');
  assert.equal(yp.workingHolidayQuote(O, 'aus').ok, false, 'once per country, even after overstay');
}

/* 6. Au pair: pocket money, hours cap, language bounded,
      safeguarding exit and rematch, hosting from the other
      side, closed routes honest. */
{
  const S = mk('gbr', 20, 2025);
  S.money.cash = 20000;
  const q = yp.auPairQuote(S, 'deu', 12);
  assert.equal(q.words,
    'An au pair placement in Germany (modelled): 12 months living with a host family, room and food included, pocket money 233 GBP a month (275 EUR, modelled) for at most 30 hours a week of childcare and light housework. The agency or programme fee is 331 GBP upfront (modelled) and a language course about 166 GBP for the stay. A language course is part of the arrangement and the host family contributes to it (modelled). German improves a bounded amount. If the family does not fit, you can ask the agency to rematch or leave early: the fee is not refunded, but nobody can make you stay (modelled safeguarding).',
    'the au pair quote is whole, hours cap and safeguarding in it');
  const before = S.money.cash;
  const started = yp.startAuPair(S, 'deu', 12, true);
  assert.equal(started.ok, true, started.msg);
  assert.equal(before - S.money.cash, 497, 'agency fee plus course quote = charge');
  S.month = 7;
  const mBefore = S.money.cash;
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.equal(S.money.cash - mBefore, 233, 'pocket money lands monthly, exact');
  assert.equal(S.languageLearning.german.points, 2, 'language gains 2 points a month, bounded');
  advance(S, 11);
  assert.equal(S.youthPathways.aupair, null, 'the placement ends on time');
  assert.ok(S.languageLearning.german.points <= 24, 'language gain capped at 24 for one stay');

  /* Safeguarding exit: leave early, fee gone, flight exact. */
  const L = mk('gbr', 20, 2025);
  L.money.cash = 20000;
  yp.startAuPair(L, 'deu', 12, true);
  L.month = 7;
  yp.tickYouthPathwaysAfterSettlement(L);
  const lBefore = L.money.cash;
  const left = yp.auPairSafeguardingExit(L, 'leave');
  assert.equal(left.ok, true, left.msg);
  assert.ok(left.flightLocal > 0, 'the flight home is charged');
  assert.equal(lBefore - L.money.cash, left.flightLocal, 'flight quote = charge');
  assert.match(left.msg, /nobody|agency fee is not refunded/,
    'the safeguarding terms are in the journal');
  assert.equal(L.youthPathways.aupair, null, 'the placement is over');

  /* Closed route and age cap are honest. */
  assert.equal(yp.auPairQuote(mk('fra', 20, 2025), 'gbr').words,
    'Au pair placements in United Kingdom are closed since 2021 (modelled): the au pair route closed in 2021 (modelled), so placements after 2020 are not offered.',
    'the closed British route is whole');
  assert.equal(yp.auPairQuote(mk('gbr', 28, 2025), 'deu').words,
    'An au pair placement in Germany is for ages 18 to 26 (modelled); you are 28.',
    'the au pair age cap is whole');

  /* Hosting: agency fee, pocket money out, hours cap binds. */
  const H = mk('deu', 35, 2025);
  kid(H, 'c1', 5);
  H.money.cash = 50000;
  assert.equal(yp.hostAuPairQuote(H).words,
    'Hosting an au pair in Germany (modelled): a young person lives with your family for 12 months, helps with the children at most 30 hours a week, and gets room, food and pocket money of 275 EUR a month. The agency fee is 390 EUR upfront (modelled). The hours cap binds you as host, and the au pair can leave if the fit is wrong (modelled safeguarding).',
    'the hosting quote is whole');
  const hBefore = H.money.cash;
  const hosted = yp.startHostAuPair(H);
  assert.equal(hosted.ok, true, hosted.msg);
  assert.equal(hBefore - H.money.cash, 390, 'hosting agency fee quote = charge');
  H.month = 7;
  const hmBefore = H.money.cash;
  yp.tickYouthPathwaysAfterSettlement(H);
  assert.equal(hmBefore - H.money.cash, 275, 'pocket money paid monthly, exact');
  assert.equal(yp.hostAuPairQuote(mk('egy', 35, 2025)).words,
    'Hosting an au pair is not modelled in Egypt in 2025 (modelled).',
    'no hosting system invented for Egypt');
}

/* 7. Junior savings: cap binds, match and seed real, growth
      modelled and can fall, parent cannot raid, payout to the
      child at 18, own account in net worth only. */
{
  const S = mk('gbr', 40, 2025);
  kid(S, 'c1', 8);
  S.money.cash = 100000;
  assert.equal(yp.juniorQuote(S, 'c1').words,
    "A Junior ISA for Maya in United Kingdom (modelled): pay in up to 8,665 GBP a year. The money is Maya's, locked until 18, and grows or falls with the market (modelled, not guaranteed: between -3% and +8% a year). A parent cannot raid it, and there is no early withdrawal.",
    'the Junior ISA quote is whole');
  assert.equal(yp.openJunior(S, 'c1').msg,
    'Opened a Junior ISA for Maya in United Kingdom (modelled). Up to 8,665 GBP a year may be paid in; it is locked until 18 and nobody can raid it.',
    'the opening journal is whole');
  const before = S.money.cash;
  const dep = yp.depositJunior(S, 'c1', 20000);
  assert.equal(dep.msg,
    "Paid 8,665 GBP into Maya's Junior ISA (modelled). Balance 8,665 GBP, locked until 18. Only 8,665 GBP of the 20,000 GBP asked for went in: the yearly cap binds (modelled).",
    'the capped deposit is whole');
  assert.equal(before - S.money.cash, 8665, 'deposit quote = charge at the cap');
  assert.equal(yp.depositJunior(S, 'c1', 100).msg,
    "The 8,665 GBP yearly cap on Maya's Junior ISA is already paid in full this year (modelled). Nothing more can go in until January.",
    'the full cap refuses whole');
  assert.equal(yp.withdrawJunior(S, 'c1').msg,
    "Maya's Junior ISA holds 8,665 GBP and it is Maya's money, locked until 18 (modelled). A parent cannot raid it and there is no early withdrawal, for any reason.",
    'the raid refusal is whole — the refusal is the feature');
  assert.equal(netWorthLines(S).find(l => l.id === 'juniorSavings'), undefined,
    'a child\'s account is never the parent\'s net worth');

  /* Growth can fall, and says so. */
  S.year = 2026; S.month = 1;
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.ok(journalHas(S,
    "Maya's Junior ISA fell 3% last year (modelled market, not guaranteed): −260 GBP, balance 8,405 GBP, still locked until 18."),
    'the falling year is whole, not guaranteed means it');
  assert.equal(S.youthPathways.junior.c1.balanceLocal, 8405, 'growth applied exact');

  /* RESP match and Child Trust Fund seed. */
  const C = mk('can', 40, 2025);
  kid(C, 'c1', 8);
  C.money.cash = 100000;
  yp.openJunior(C, 'c1');
  assert.equal(yp.depositJunior(C, 'c1', 2500).msg,
    "Paid 2,500 CAD into Maya's RESP education savings (modelled), and the government matched 490 CAD. Balance 2,990 CAD, locked until 18.",
    'the RESP grant is whole');
  const G = mk('gbr', 40, 2008);
  kid(G, 'c1', 3);
  assert.equal(yp.juniorQuote(G, 'c1').words,
    "A Child Trust Fund for Maya in United Kingdom (modelled): pay in up to 5,435 GBP a year, with a government opening payment of 151 GBP. The money is Maya's, locked until 18, and grows or falls with the market (modelled, not guaranteed: between -3% and +8% a year). A parent cannot raid it, and there is no early withdrawal.",
    'the Child Trust Fund quote is whole, seed in it');
  yp.openJunior(G, 'c1');
  assert.equal(G.youthPathways.junior.c1.balanceLocal, 151, 'the government seed lands');

  /* Payout at 18 goes to the child, not the parent. */
  const T = mk('gbr', 40, 2025);
  kid(T, 'c1', 17);
  T.money.cash = 100000;
  yp.openJunior(T, 'c1');
  yp.depositJunior(T, 'c1', 5000);
  T.people.c1.age = 18;
  const tBefore = T.money.cash;
  T.month = 7;
  yp.tickYouthPathwaysAfterSettlement(T);
  assert.equal(T.money.cash, tBefore, 'the payout never touches the parent\'s cash');
  assert.ok(journalHas(T,
    "Maya turned 18 and the Junior ISA paid out to Maya (modelled): 5,000 GBP, of which 5,000 GBP was paid in over the years. It was always Maya's money, and now it is in Maya's hands."),
    'the payout journal is whole');
  assert.equal(T.youthPathways.junior.c1, undefined, 'the account closed at 18');

  /* The player's own account: net worth counts it, payout
      lands in their cash. No deposit-withdraw farm exists
      because there is no withdrawal before 18 at all. */
  const P = mk('gbr', 17, 2025);
  P.money.cash = 10000;
  yp.openJunior(P, 'player');
  yp.depositJunior(P, 'player', 3000);
  const nw = netWorthLines(P).find(l => l.id === 'juniorSavings');
  assert.equal(nw.value, 3000, 'own junior savings count at balance');
  assert.equal(nw.label, 'Junior savings, locked until 18', 'the net-worth line is named');
  assert.equal(yp.withdrawJunior(P, 'player').ok, false, 'even the owner cannot withdraw before 18');
  P.player.age = 18;
  const pBefore = P.money.cash;
  P.month = 7;
  yp.tickYouthPathwaysAfterSettlement(P);
  assert.equal(P.money.cash - pBefore, 3000, 'payout lands in the player\'s cash exact');
}

/* 8. Old-save safety, settlement integration, schooling tick
      respect, and the panel where education lives. */
{
  const S = mk('gbr', 50, 2025);
  delete S.youthPathways;
  ensureExtendedState(S);
  assert.deepEqual(S.youthPathways.homeschool, {}, 'an old save homeschools nobody');
  assert.equal(S.youthPathways.whv, null, 'an old save is on no working holiday');
  const cash = S.money.cash;
  S.month = 9;
  yp.tickYouthPathwaysAfterSettlement(S);
  assert.equal(S.money.cash, cash, 'an old save with none of these is charged nothing');
  const kept = { homeschool: {}, boarding: {}, junior: { c9: { who: 'c9', country: 'gbr',
      label: 'Junior ISA', balanceLocal: 1234, paidInLocal: 1000, paidThisYearLocal: 0,
      paidYear: 2025, growthYear: 2025 } },
    gap: null, whv: null, aupair: null, hostAupair: null, experience: 0,
    gapDone: false, whvUsed: [], aupairDone: false, lastTickAbs: null };
  S.youthPathways = kept;
  ensureExtendedState(S);
  assert.equal(S.youthPathways.junior.c9.balanceLocal, 1234, 'a plausible holding is kept exactly');
  S.youthPathways = { homeschool: 'broken', junior: [1, 2], whv: 'x' };
  ensureExtendedState(S);
  assert.deepEqual(S.youthPathways.homeschool, {}, 'a broken record heals empty');
  assert.equal(S.youthPathways.whv, null, 'a broken pathway heals to none');

  /* The settlement itself charges the January boarding term. */
  const T = mk('gbr', 40, 2025, { month: 12 });
  kid(T, 'c1', 12);
  T.career.job = { monthlyGross: 20000, title: 'Director' };
  T.money.cash = 200000;
  yp.startBoarding(T, 'c1');
  T.year = 2026; T.month = 1;
  eco.settleHouseholdMonth(T);
  assert.ok(journalHas(T,
    'Boarding term for Maya: 14,120 GBP charged (modelled, paid from cash: fee plus exeat travel home).'),
    'settlement charges the term, journal truthful');
  assert.ok(T.ledger.some(e => /Boarding school term fee/.test(e.label || '')),
    'the term fee lands in the ledger');

  /* A homeschooled child is not slipped to the free local
     school by the schooling tick. */
  const H = mk('gbr', 40, 2025);
  kid(H, 'c1', 10);
  yp.startHomeschool(H, 'c1', true);
  const standingBefore = H.people.c1.schoolExamStanding;
  H.year = 2026; H.month = 9;
  const { tickChildSchooling } = await import('../src/systems/educationFunding.js');
  tickChildSchooling(H);
  assert.equal(H.people.c1.schooling.status, 'homeschool',
    'the schooling tick leaves home education alone');
  assert.equal(H.people.c1.schoolExamStanding, standingBefore,
    'no free-local standing slip on a homeschooled child');

  /* The panel lives on the Education tab, buttons reachable. */
  const P = mk('gbr', 40, 2025);
  kid(P, 'c1', 10);
  P.career.job = { monthlyGross: 4000, title: 'Clerk' };
  const html = renderEducationTabHtml(P, {});
  const text = strip(html);
  assert.ok(text.includes('Youth pathways'), 'the panel lives on the Education tab');
  assert.ok(text.includes('Educate Maya at home'), 'the homeschool button is reachable');
  assert.ok(text.includes('Boarding place for Maya'), 'the boarding button is reachable');
  assert.ok(text.includes('Open Junior ISA for Maya'), 'the junior button is reachable');
  assert.ok((html.match(/data-action="youth"/g) || []).length >= 4,
    'every section carries working buttons, no handler-only actions');
  const Y = mk('gbr', 22, 2025);
  const yText = strip(renderEducationTabHtml(Y, {}));
  assert.ok(yText.includes('Start a working gap year'), 'the gap year button is reachable');
  assert.ok(yText.includes('Working holiday in Australia'), 'the working holiday button is reachable');
  assert.ok(yText.includes('Au pair in Germany'), 'the au pair button is reachable');
  const E = mk('egy', 25, 2025);
  const eText = strip(renderEducationTabHtml(E, {}));
  assert.ok(eText.includes('No working-holiday route is modelled for a passport from Egypt'),
    'the panel says the no-route truth in Egypt');
}

/* 9. Pathways do not run beside a job or a paid school year. */
{
  const S = mk('gbr', 22, 2025);
  S.career.job = { monthlyGross: 2500, title: 'Clerk' };
  assert.equal(yp.gapYearQuote(S, 'work').words,
    'You hold a job as Clerk (modelled); a gap year starts after leaving it, not beside it.',
    'no gap year beside a job');
  assert.equal(yp.workingHolidayQuote(S, 'aus').words,
    'You hold a job as Clerk (modelled); a working holiday starts after leaving it, not beside it.',
    'no working holiday beside a job');
  assert.equal(yp.auPairQuote(S, 'deu').words,
    'You hold a job as Clerk (modelled); an au pair placement starts after leaving it, not beside it.',
    'no au pair placement beside a job');
  const P = mk('gbr', 40, 2025);
  kid(P, 'c1', 10);
  P.people.c1.schoolEnrollment = { until: 2026 * 12 + 9 };
  assert.equal(yp.homeschoolQuote(P, 'c1').words,
    'Maya has a paid school year already running (modelled), so home education starts when that year ends, not beside it.',
    'no home education beside a paid year');
  assert.equal(yp.boardingQuote(P, 'c1').words,
    'Maya has a paid school year already running (modelled), so a boarding place starts when that year ends, not beside it.',
    'no boarding beside a paid year');
}

console.log('weak33-a youth pathways OK');
