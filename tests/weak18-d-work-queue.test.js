/* Weak18 slice D: work playable, request spam, card queue.
   Verified against the stacked base first: the eight-month advance
   bundle guaranteed expiry of three-month people requests, staff
   asks and two-month manager asks unseen, journalled every cycle;
   work was auto-worked inside the bundle with two variants per track
   and no named person on the deadline; queued wedding/military/debt/
   job-lead cards were never revalidated against now; declining a debt
   warning recorded an acknowledgement nothing read; school years
   between five and fifteen asked nothing; students and the no-income
   unemployed waited eight months to three years for work to come to
   them; job news could land on a retired life.
   Fixes pinned here: longer request windows with capped journals and
   an advance that stops before the earliest unwarned deadline once
   (then runs on the next press, so no freeze), person-named work
   with a deadline date, a third variant per track and an ask-for-time
   choice, queue revalidation, debt decline/partial-pay, school-year
   decisions at 7/10/13, student part-time and no-income approaches,
   retired-life job-news filtering and old-age decision cards. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson, queueScene } from '../src/core/schema.js';
import { assignCareerWork, choicesForWork, resolveCareerWork, renderCareerWorkHtml, CAREER_WORK_TEMPLATES } from '../src/systems/careerWork.js';
import { collectPlayerDeadlines, deadlineCapForAdvance, markDeadlineWarned, REQUEST_WINDOW_MONTHS } from '../src/systems/deadlineGuard.js';
import { advanceQuietMonths, sceneStaleNow, settleActiveScene } from '../src/core/gameLoop.js';
import { tickPeopleAutonomy } from '../src/systems/peopleAutonomy.js';
import { personMind } from '../src/systems/personMind.js';
import { tickEmployeeChoice } from '../src/systems/businessPeople.js';
import { buildDebtWarningScene, debtWarningDeclinedRecently } from '../src/systems/economyEngine.js';
import { buildSchoolYearScene, queueChildhoodDecisions, restoreChildhoodScene, SCHOOL_YEAR_DECISION_AGES } from '../src/systems/childhoodScenes.js';
import { presentGraduateOrJobSearchOffers, tickCareerMonthly } from '../src/systems/careerEducationEngine.js';
import { headhunterEligible } from '../src/systems/careerMarket.js';
import { sceneContradictions } from '../src/systems/eventEngine.js';
import { restoreAgingSignScene } from '../src/systems/mortalityModel.js';

const life = (country = 'egy', seed = 7, year = 2026, age = 30, gender = 'm') => {
  const s = createNewLifeState({ country, seed, gender, birthYear: year - age });
  ensureExtendedState(s);
  s.year = year; s.month = 6; s.player.age = age; s.money.cash = 100000;
  s.activeScene = null; s.sceneQueue = []; s.pacing = 'monthly';
  return s;
};
const now = (s) => s.year * 12 + s.month;
const addPerson = (s, id, firstName, role, age = 35) => {
  const p = createPerson(s, { id, firstName, familyName: 'Test', gender: 'f', age, role });
  p.alive = true;
  s.people[id] = p;
  return p;
};

/* ---- work: deadline, person, choices ---- */
{
  for (const [key, t] of Object.entries(CAREER_WORK_TEMPLATES)) {
    assert.equal(t.variants.length, 3, `${key} carries three pieces of work, not two alternating`);
  }
  const s = life();
  const boss = addPerson(s, 'boss1', 'Mona', 'boss', 45);
  const colleague = addPerson(s, 'col1', 'Karim', 'colleague', 28);
  s.relations.colleagueIds = ['col1'];
  s.career.employed = true;
  s.career.job = { track: 'finance', title: 'Banker', employer: 'Test Bank', monthlyGross: 20000, performance: 70, monthsInRole: 12, bossId: 'boss1' };
  const work = assignCareerWork(s);
  assert.equal(work.assignedByName, 'Mona', 'the work record names the boss who set it');
  assert.equal(work.colleagueName, 'Karim', 'the work record names the colleague help would cover');
  assert.equal(work.deadlineAbsMonth, now(s) + work.deadlineMonths, 'the deadline is a month on the record');
  const choices = choicesForWork(work);
  assert.deepEqual(choices.map(c => c.id), ['hard', 'corner', 'help', 'difficult', 'extend'],
    'five choices, asking for time among them');
  assert.match(choices.find(c => c.id === 'help').label, /Karim/, 'the help choice names the colleague');
  assert.match(choices.find(c => c.id === 'extend').label, /Mona/, 'the extension choice names the boss');
  const html = renderCareerWorkHtml(s);
  assert.match(html, /Set by Mona/, 'the card names who set the work');
  assert.match(html, /due (January|February|March|April|May|June|July|August|September|October|November|December) 2026/,
    'the card prints the deadline as a date');
  const respectBefore = boss.rel.respect;
  const leftBefore = work.monthsLeft;
  const extended = resolveCareerWork(s, 'extend');
  assert.equal(extended.ok, true, 'asking for time works');
  assert.equal(work.monthsLeft, leftBefore + 1, 'the deadline moves one month');
  assert.equal(boss.rel.respect, respectBefore - 2, 'the asking costs respect');
  assert.equal(s.career.currentWork, work, 'the work stays open after an extension');
  assert.equal(resolveCareerWork(s, 'extend').ok, false, 'it can only be asked once');
  assert.equal(choicesForWork(work).some(c => c.id === 'extend'), false, 'the spent choice leaves the card');
  const done = resolveCareerWork(s, 'hard', { force: 'success' });
  assert.equal(done.ok, true, 'the work still resolves by choice after an extension');
}

/* ---- request windows and the deadline guard ---- */
{
  assert.equal(REQUEST_WINDOW_MONTHS.people, 9, 'a people request waits nine months, longer than the bundle');
  assert.equal(REQUEST_WINDOW_MONTHS.staff, 9, 'a staff ask waits nine months, longer than the bundle');
  assert.equal(REQUEST_WINDOW_MONTHS.manager, 9, 'a manager ask waits nine months');
  const s = life();
  const friend = addPerson(s, 'friend1', 'Sara', 'friend');
  s.relations.friendIds = ['friend1'];
  personMind(s, friend).pending = { kind: 'help', at: now(s), expiresAt: now(s) + 2, amount: 0, country: s.country };
  const deadlines = collectPlayerDeadlines(s);
  assert.equal(deadlines.length, 1, 'the open request is a collected deadline');
  assert.match(deadlines[0].label, /Sara/, 'the deadline names the person waiting');
  const guard = deadlineCapForAdvance(s, 8);
  assert.equal(guard.cap, 8, 'a people request does not stop the bundle');
  assert.equal(guard.warnings.length, 1, 'it is warned about instead');
  assert.ok(personMind(s, friend).pending.expiresAt > now(s) + 8,
    'its window is extended past the bundle so it cannot expire unseen inside it');
  /* A work deadline does stop the bundle, names the boss, then runs
     when pressed again: warn once, never freeze. */
  const t = life('gbr', 5, 2026, 30, 'f');
  t.legal.military = { applicable: false, status: 'exempt' };
  const boss2 = addPerson(t, 'boss2', 'Dina', 'boss', 45);
  t.career.employed = true;
  t.career.job = { track: 'finance', title: 'Banker', employer: 'Test Bank', monthlyGross: 20000, performance: 70, monthsInRole: 12, bossId: 'boss2', commute: { mode: 'bus', minutesEach: 30, since: 2025 } };
  const w2 = assignCareerWork(t);
  w2.monthsLeft = 2;
  const stopped = advanceQuietMonths(t);
  assert.equal(stopped.stopReason, 'deadline', 'the advance stops before the work deadline lapses');
  assert.match(stopped.stopTitle, /Dina/, 'the stop names the boss waiting');
  assert.equal(t.career.currentWork, w2, 'the work is still open for the player to choose on at the stop');
  const ran = advanceQuietMonths(t);
  assert.ok(ran.stepsRun > 0, 'pressing again moves time: the deadline does not freeze the clock');
}
/* People and staff requests no longer spam the journal. */
{
  const s = life();
  const friend = addPerson(s, 'friend3', 'Nour', 'friend');
  s.relations.friendIds = ['friend3'];
  for (let cycle = 0; cycle < 8; cycle++) {
    personMind(s, friend).pending = { kind: 'help', at: now(s) - 7, expiresAt: now(s) - 1, amount: 0, country: s.country };
    personMind(s, friend).lastDecision = null;
    tickPeopleAutonomy(s);
    s.year += 1;
  }
  const closures = s.journal.filter(j => /^Nour's request waited/.test(j.text));
  assert.ok(closures.length <= 2, `eight lapsed requests journal at most twice, got ${closures.length}`);
  const biz = { id: 'biz1', name: 'Test Shop', country: 'egy', figuresCurrency: 'egy', staff: [] };
  const emp = { id: 'emp1', name: 'Omar Test', role: 'cashier', wageLocal: 5000, morale: 50 };
  biz.staff.push(emp);
  s.career.businesses = [biz];
  tickEmployeeChoice(s, biz, emp);
  assert.ok(emp.request, 'a low-morale employee asks');
  assert.equal(emp.request.expires - emp.request.created, 9, 'the staff ask window is nine months');
}

/* ---- card queue now-sense ---- */
{
  const s = life();
  const brother = addPerson(s, 'bro1', 'Adam', 'brother');
  const wife = addPerson(s, 'wife1', 'Rania', 'in-law');
  brother.spouseIds = ['wife1']; brother.spouseId = 'wife1';
  const wedding = { key: 'npc_wedding_bro1_2025', title: 'Adam Is Getting Married', weddingInvite: { personId: 'bro1', partnerId: 'wife1', year: 2025, giftCost: 100, country: 'egy', place: 'Cairo' }, choices: [{ label: 'Send gift', effect: () => {} }] };
  assert.equal(sceneStaleNow(s, wedding), true, 'a wedding card from last year is stale now');
  wedding.weddingInvite.year = 2026;
  assert.equal(sceneStaleNow(s, wedding), false, 'this season\'s wedding card still stands');
  brother.spouseIds = []; brother.spouseId = null;
  assert.equal(sceneStaleNow(s, wedding), true, 'a wedding card for a couple since parted is stale');
  const military = { key: 'military_board_2024', title: 'The mobilization board', militaryBoardSnapshot: { year: 2024 }, choices: [{ label: 'Report', effect: () => {} }] };
  assert.equal(sceneStaleNow(s, military), true, 'a military board card from an earlier year is stale');
  s.money.loans = [];
  const debt = { key: 'missed_loan_gone_2026_5', title: 'Second Missed Payment', debtWarningSnapshot: { key: 'missed_loan_gone_2026_5', title: 'x', text: 'y' }, choices: [{ label: 'Pay', effect: () => {} }] };
  assert.equal(sceneStaleNow(s, debt), true, 'a debt card for a debt no longer owed is stale');
  s.career.employed = true; s.career.job = { track: 'finance', title: 'Banker', employer: 'Bank' };
  const leads = { key: 'job_offers_2026_5', title: 'Headhunter & Network Job Leads', jobOfferSnapshot: { offers: [], country: 'egy', year: 2026 }, choices: [{ label: 'Accept', effect: () => {} }] };
  assert.equal(sceneStaleNow(s, leads), true, 'job leads are stale once the player has a job');
  const old = { key: 'some_card', title: 'An old question', createdAbsMonth: now(s) - 24, choices: [{ label: 'Yes', effect: () => {} }] };
  assert.equal(sceneStaleNow(s, old), true, 'a plain card parked for two years expires');
  old.urgent = true;
  assert.equal(sceneStaleNow(s, old), false, 'an urgent card is never aged out by the sweep');
  /* The sweep actually clears the queue and the active slot. */
  s.career.employed = false; s.career.job = null;
  s.sceneQueue = [{ ...wedding, weddingInvite: { ...wedding.weddingInvite, year: 2024 } }];
  s.activeScene = { key: 'military_board_2023', title: 'The mobilization board', militaryBoardSnapshot: { year: 2023 }, choices: [{ label: 'Report', effect: () => {} }] };
  settleActiveScene(s, true);
  assert.equal(s.sceneQueue.length, 0, 'the stale queued wedding card is dropped');
  assert.equal(s.activeScene, null, 'the stale active military card is dropped');
  assert.ok(s.journal.some(j => /waiting decision belonged to a situation that has passed/.test(j.text)),
    'dropping a stale card is journalled, never silent');
}

/* ---- debt decline does not freeze or loop ---- */
{
  const s = life();
  s.money.cash = 400;
  s.money.loans = [{ id: 'loan1', label: 'Test loan', balance: 10000, monthlyPayment: 1000, remainingMonths: 12, missedMonths: 2, country: 'egy' }];
  const scene = buildDebtWarningScene(s, { key: 'missed_loan_loan1_2026_6', title: 'Second Missed Payment', text: 'Two payments missed.' });
  const labels = scene.choices.map(c => c.label);
  assert.ok(labels.some(l => /I cannot pay now/.test(l)), 'declining is a plain choice');
  assert.ok(labels.some(l => /Pay what you can now/.test(l)), 'partial payment is offered when cash covers part');
  const partial = scene.choices.find(c => /Pay what you can/.test(c.label));
  partial.effect(s);
  assert.equal(s.money.cash, 0, 'partial payment pays the cash held');
  assert.ok(s.money.loans[0].balance < 10000, 'partial payment reduces the balance');
  const decline = scene.choices[0];
  decline.effect(s);
  assert.equal(debtWarningDeclinedRecently(s, 'missed_loan_loan1'), true,
    'the decline is stamped so the same debt does not warn again for six months');
  assert.ok(s.journal.some(j => /could not pay Test loan and said so plainly/.test(j.text)),
    'the decline journals what runs next');
}

/* ---- school year decision ---- */
{
  assert.deepEqual(SCHOOL_YEAR_DECISION_AGES, [7, 10, 13], 'the school year asks at 7, 10 and 13');
  const s = life('egy', 5, 2026, 10);
  s.ageOnYearlyTurn = true;
  s.education.stage = 'primary';
  s.education.schoolId = 'test_school';
  s.education.schoolName = 'Test Primary School';
  queueChildhoodDecisions(s);
  const card = [s.activeScene, ...s.sceneQueue].find(x => x?.key === 'school_year_decision_10');
  assert.ok(card, 'the school-year card is queued at ten');
  assert.match(card.title, /Test Primary School/, 'the card names the school on the record');
  assert.equal(card.choices.length, 4, 'four ways to spend the year');
  card.choices[0].effect(s);
  assert.equal(s.education.studyEffort, 'hard', 'the choice writes the effort the yearly tick reads');
  assert.equal(s.education.schoolYearFocus.id, 'hard', 'the focus is recorded for next year\'s card');
  const restored = restoreChildhoodScene(s, { key: 'school_year_decision_10' });
  assert.ok(restored?.choices?.length, 'the card restores from a save');
  s.player.age = 25;
  assert.equal(restoreChildhoodScene(s, { key: 'school_year_decision_10' }), null,
    'a school-year card does not follow the player into adulthood');
  const direct = buildSchoolYearScene(life('egy', 5, 2026, 7));
  assert.equal(direct, null, 'no school stage on the record, no school-year card');
}

/* ---- student and no-income job search comes to the player ---- */
{
  const student = life('egy', 9, 2026, 20);
  student.education.university = { id: 'uni1', name: 'Test University' };
  student.education.stage = 'university';
  student.career.employed = false; student.career.job = null;
  for (let i = 0; i < 6; i++) tickCareerMonthly(student);
  const card = [student.activeScene, ...student.sceneQueue].find(x => x?.jobOfferSnapshot);
  assert.ok(card, 'after a term with no job, part-time work comes to the student');
  assert.equal(card.title, 'Part-time work while you study', 'the student card says what it is');
  assert.ok(card.choices.some(c => /Part-Time/.test(c.label)), 'the offers are part-time at part-time pay');
  const broke = life('egy', 13, 2026, 30);
  broke.career.employed = false; broke.career.job = null; broke.money.cash = 0;
  for (let i = 0; i < 3; i++) tickCareerMonthly(broke);
  const leads = [broke.activeScene, ...broke.sceneQueue].find(x => x?.jobOfferSnapshot);
  assert.ok(leads, 'a no-income player is approached after three months, not eight');
}

/* ---- old age: content, and distant job news filtered ---- */
{
  const retired = life('egy', 17, 2026, 72);
  retired.career.retired = true; retired.career.employed = false; retired.career.job = null;
  retired.career.monthlyPension = 5000;
  assert.equal(presentGraduateOrJobSearchOffers(retired), undefined, 'no job leads card for a retired life');
  assert.equal([retired.activeScene, ...retired.sceneQueue].filter(Boolean).length, 0, 'nothing was queued');
  retired.career.employed = true;
  retired.career.job = { track: 'finance', title: 'Banker', employer: 'Bank', performance: 90, monthsInRole: 24 };
  assert.equal(headhunterEligible(retired).ok, false, 'no headhunter approach for a retired life');
  retired.career.employed = false; retired.career.job = null;
  const contradictions = sceneContradictions(retired, {
    title: 'A recruiter calls', text: 'A headhunter has a job offer for you.',
    choices: [{ label: 'Hear the job offer' }],
  });
  assert.ok(contradictions.includes('job news named, retired life'),
    'distant job news is a contradiction on a retired life');
  for (const id of ['aging_retired_days', 'aging_house_help', 'aging_letters']) {
    const scene = restoreAgingSignScene(retired, { key: `${id}_2026`, baseId: id, text: 'x' });
    assert.ok(scene && scene.choices.length === 3, `${id} is a real old-age decision card`);
  }
}

console.log('weak18-d work/queue pass');
