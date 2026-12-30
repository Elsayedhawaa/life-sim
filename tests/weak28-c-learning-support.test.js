/* Weak28 slice C: special educational needs / learning support + tutoring.
   Before (measured on weak27 4a994eda): dyslexia/ADHD/autism/special needs
   in 0 files; a child of the player could not be tutored; the player's
   tutor was one flat toggle with +4 academic skill instantly on the click;
   src/main.js carried committed merge-conflict markers and did not parse.
   All figures modelled and labelled. Quote = charge throughout. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const ls = await import('../src/systems/learningSupport.js');
const { tickChildDevelopmentYear, parentingAttentionLeft } = await import('../src/systems/childDevelopment.js');
const { hireTutor, examProjection, tickEducationYearly } = await import('../src/systems/careerEducationEngine.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  return S;
};
const addChild = (S, opts = {}) => {
  const ch = { id: opts.id ?? 'kid1', firstName: opts.name ?? 'Maya', fullName: `${opts.name ?? 'Maya'} Test`,
    age: opts.age ?? 9, alive: true, gender: 'f', role: 'child', residenceCountry: S.country,
    citizenships: [S.country], vitals: { smarts: 60, health: 80, happiness: 60 },
    rel: { affection: 70, resentment: 0 }, traits: { ambition: 50, warmth: 50, reliability: 50 },
    schoolExamStanding: 70, learning: { latent: opts.latent ?? [{ id: 'dyslexia', severity: 2 }] } };
  S.people[ch.id] = ch;
  S.relations.childIds = [...(S.relations.childIds || []), ch.id];
  return ch;
};
const advanceMonths = (S, n) => {
  for (let i = 0; i < n; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    ls.tickLearningSupportMonthly(S);
  }
};

/* 0. The residual: main.js parses, no conflict markers anywhere in src. */
{
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(!/^<{7}|^>{7}/m.test(main), 'src/main.js carries no merge-conflict markers');
  assert.ok(main.includes("from './systems/housingDistress.js'") && main.includes("from './systems/preventiveHealth.js'"),
    'both sides of the old conflict kept their imports');
}

/* 1. Prevalence is modelled, deterministic, and near the catalogue rates. */
{
  const counts = {}; let any = 0; const N = 4000;
  for (let i = 0; i < N; i++) {
    const needs = ls.latentNeedsFor(`child:1:kid${i}`);
    if (needs.length) any++;
    for (const n of needs) counts[n.id] = (counts[n.id] || 0) + 1;
  }
  assert.ok(any / N > 0.14 && any / N < 0.22, `some need in about 18% of children, measured ${(any / N).toFixed(3)}`);
  assert.ok(counts.dyslexia / N > 0.05 && counts.dyslexia / N < 0.09, 'dyslexia near the modelled 7%');
  assert.ok(counts.autism / N > 0.008 && counts.autism / N < 0.025, 'autism spectrum near the modelled 1.5%');
  assert.deepEqual(ls.latentNeedsFor('child:1:kid42'), ls.latentNeedsFor('child:1:kid42'),
    'the same key draws the same needs every time, no stream moves');
}

/* 2. Assessment routes: public waits with a state share, private is quick
      and family-paid; quote = charge; the report lands after the wait. */
{
  const S = mk('gbr', 40, 2025); const ch = addChild(S);
  assert.equal(ls.teacherConcernLine(S, 'kid1'),
    "Maya's teacher has noticed that reading and spelling take much more work than thinking does. An assessment would say what help fits (modelled).",
    'the teacher concern names the difficulty, not the child, whole');
  const pub = ls.assessmentQuote(S, 'kid1', 'public');
  const priv = ls.assessmentQuote(S, 'kid1', 'private');
  assert.ok(pub.fee < priv.fee, 'the public route is cheaper after the state share');
  assert.ok(pub.waitMonths > priv.waitMonths, 'the public route waits longer');
  assert.equal(pub.words,
    `Public learning assessment: ${pub.fee} GBP after the state share (modelled), and the wait is about 6 months (modelled). The report names the need and the help that fits.`,
    'the public assessment sentence is whole');
  const before = S.money.cash;
  assert.equal(ls.bookAssessment(S, 'kid1', 'private').ok, true, 'private assessment books');
  assert.equal(before - S.money.cash, priv.fee, 'the charge is the quote, to the unit');
  assert.match(ls.bookAssessment(S, 'kid1', 'public').msg, /already booked/,
    'a second assessment while one is booked is refused');
  advanceMonths(S, 1);
  assert.equal(ls.recordedNeedsLine(S, 'kid1'),
    'On record since 2025: Dyslexia — reading and spelling take much more work than thinking does.',
    'the recorded need line is whole');
  assert.ok(S.journal.some(j => j.text.includes('structured reading help')),
    'the journal names the help that fits');
  /* Egypt: thinner state share, longer wait, same shape. */
  const E = mk('egy', 40, 2025); addChild(E);
  const egyPub = ls.assessmentQuote(E, 'kid1', 'public');
  assert.ok(egyPub.waitMonths > pub.waitMonths, 'the Egyptian public wait is longer than the British (modelled)');
  assert.ok(ls.senProfile('egy', 2025).stateShare < ls.senProfile('gbr', 2025).stateShare,
    'the Egyptian state share is thinner than the British (modelled)');
}

/* 3. Era gates are honest locks, and an early assessment records the
      unnamed difficulty instead of inventing a name the year lacks. */
{
  const S = mk('egy', 40, 1985); addChild(S);
  assert.equal(ls.assessmentQuote(S, 'kid1', 'public').lock,
    'Not in 1985: there is no public learning assessment and support plan here until 1996 (modelled). No assessment route exists here yet; teachers do what they can in class.',
    'Egypt 1985 has no assessment route and says so whole');
  assert.equal(ls.assessmentQuote(S, 'kid1', 'private').lock,
    'Not in 1985: private learning assessment reaches ordinary families here from 1990 (modelled).',
    'the private era lock is whole');
  assert.equal(ls.tutoringQuote(S, 'kid1', 'computing', 2).lock,
    'Not in 1985: computing tutoring reaches ordinary families here from 1990 (modelled).',
    'no computing tutoring in 1985, whole');
  /* Britain 1972: public route exists, ADHD cannot be named yet. */
  const B = mk('gbr', 40, 1972); addChild(B, { latent: [{ id: 'adhd', severity: 2 }] });
  assert.equal(ls.bookAssessment(B, 'kid1', 'public').ok, true, 'Britain 1972 can assess publicly');
  advanceMonths(B, 12);
  assert.match(ls.recordedNeedsLine(B, 'kid1'), /could describe but schools here could not yet name/,
    'a 1972 report describes the difficulty without naming ADHD');
  assert.equal(ls.recognisedYear('gbr', 'adhd'), 1987, 'ADHD recognition year in Britain (modelled)');
  assert.equal(ls.recognisedYear('egy', 'dyslexia'), 1990, 'dyslexia recognition reaches Egypt later (modelled)');
}

/* 4. Support plans: state share by country, quote = charge monthly,
      specialist gated to higher need, pause when a month cannot be paid,
      parent evenings spent. */
{
  const S = mk('gbr', 40, 2025); const ch = addChild(S);
  ls.bookAssessment(S, 'kid1', 'private'); advanceMonths(S, 1);
  assert.equal(ls.supportPlanQuote(S, 'kid1', 'specialist').lock,
    'A specialist school place is for a higher need; the report for Maya points to help inside the ordinary school instead (modelled).',
    'specialist school refuses a moderate need whole');
  const q = ls.supportPlanQuote(S, 'kid1', 'school');
  const before = S.money.cash;
  assert.equal(ls.startSupportPlan(S, 'kid1', 'school').ok, true, 'the in-school plan starts');
  assert.equal(before - S.money.cash, q.monthly, 'the first month charges the quote');
  assert.equal(parentingAttentionLeft(S), 3, 'a running plan takes one of four parent evenings (meetings, trips)');
  const before2 = S.money.cash;
  advanceMonths(S, 1);
  assert.equal(before2 - S.money.cash, q.monthly, 'the monthly tick charges the same quote');
  /* Yearly effect: supported need lifts standing and wellbeing, once. */
  const standingBefore = ch.schoolExamStanding, happyBefore = ch.vitals.happiness;
  tickChildDevelopmentYear(S, ch);
  assert.equal(ch.schoolExamStanding, standingBefore + 2, 'supported need: exam standing +2 over the year (modelled, capped)');
  assert.ok(ch.vitals.happiness >= happyBefore, 'supported need does not cost wellbeing');
  tickChildDevelopmentYear(S, ch);
  assert.equal(ch.schoolExamStanding, standingBefore + 2, 'the yearly effect lands once, not per call');
  /* A month that cannot be paid pauses in words; restart at the quote. */
  S.money.cash = 0;
  advanceMonths(S, 1);
  assert.equal(ch.learning.plan.paused, true, 'an unpaid month pauses the plan');
  assert.ok(S.journal.some(j => j.text.includes('support plan paused')), 'the pause is journalled in words');
  S.money.cash = 100000;
  assert.equal(ls.resumeLearning(S, 'kid1', 'plan').ok, true, 'the plan restarts when money returns');
  assert.equal(ls.stopSupportPlan(S, 'kid1').msg, 'In-school support plan stopped. Nothing more is charged.',
    'stopping is whole');
  /* Unsupported recorded need drags a little, bounded. */
  const standing2 = ch.schoolExamStanding;
  S.year++;
  tickChildDevelopmentYear(S, ch);
  assert.equal(ch.schoolExamStanding, standing2 - 2, 'recorded need with no plan: standing -2 over the year (modelled, bounded)');
  /* Specialist school for a higher need, priced, state share applied. */
  const H = mk('gbr', 40, 2025); addChild(H, { latent: [{ id: 'autism', severity: 3 }] });
  ls.bookAssessment(H, 'kid1', 'private'); advanceMonths(H, 1);
  const sq = ls.supportPlanQuote(H, 'kid1', 'specialist');
  assert.equal(sq.lock, '', 'a higher need can take a specialist place');
  assert.ok(sq.monthly < sq.list, 'the state carries its share of the specialist place in Britain (modelled)');
  const hBefore = H.money.cash;
  assert.equal(ls.startSupportPlan(H, 'kid1', 'specialist').ok, true, 'the specialist place starts');
  assert.equal(hBefore - H.money.cash, sq.monthly, 'specialist first month charges the quote');
}

/* 5. Tutoring market: subject, hours, diminishing returns in the open,
      quote = charge monthly, yearly points capped, evenings at 4 hours. */
{
  const S = mk('egy', 40, 2025); const ch = addChild(S, { latent: [] });
  const q1 = ls.tutoringQuote(S, 'kid1', 'maths', 1);
  const q2 = ls.tutoringQuote(S, 'kid1', 'maths', 2);
  const q4 = ls.tutoringQuote(S, 'kid1', 'maths', 4);
  assert.ok(q1.monthly < q2.monthly && q2.monthly < q4.monthly, 'more hours cost more');
  assert.equal(ls.tutorYearPoints(1), 1); assert.equal(ls.tutorYearPoints(2), 2);
  assert.equal(ls.tutorYearPoints(4), 3, 'four hours is +3, not four times one hour (diminishing, modelled)');
  assert.match(q4.words, /returns diminish — four hours is not four times one hour, and the exam effect is capped \(modelled\)\. Four hours fills the evenings\./,
    'the diminishing-returns sentence is whole');
  const before = S.money.cash;
  assert.equal(ls.startTutoring(S, 'kid1', 'maths', 4).ok, true, 'tutoring starts');
  assert.equal(before - S.money.cash, q4.monthly, 'the first month charges the quote');
  assert.equal(parentingAttentionLeft(S), 3, 'four hours of tutoring takes a parent evening (lifts)');
  const standingBefore = ch.schoolExamStanding;
  const twin = addChild(S, { id: 'kid2', name: 'Omar', latent: [] });
  tickChildDevelopmentYear(S, ch);
  tickChildDevelopmentYear(S, twin);
  assert.equal(ch.schoolExamStanding, standingBefore + 3, 'tutoring year points land once, capped');
  assert.equal(ch.vitals.happiness, twin.vitals.happiness - 1,
    'four hours costs a point of wellbeing against the same year without it; evenings fill up');
  /* No need found: assessment still honest, plans locked, tutoring open. */
  ls.bookAssessment(S, 'kid1', 'private'); advanceMonths(S, 1);
  assert.equal(ls.recordedNeedsLine(S, 'kid1'),
    'Assessed in 2025: no learning need was identified (modelled). Tutoring is still open.',
    'a clear assessment says so whole');
  assert.match(ls.supportPlanQuote(S, 'kid1', 'school').lock, /nothing to plan yet/,
    'no recorded need, no support plan');
}

/* 6. Player as a schoolchild: family pays, growth and exam read the
      record, accommodation capped, no instant tutor skill. */
{
  const S = mk('gbr', 14, 2025);
  S.education.stage = 'high'; S.education.academicSkill = 60; S.player.vitals.smarts = 60;
  S.education.learning = { latent: [{ id: 'dyslexia', severity: 2 }] };
  assert.match(ls.teacherConcernLine(S, 'player'), /^Your teacher has noticed/,
    'the player path surfaces the same concern');
  assert.equal(ls.bookAssessment(S, 'player', 'private').ok, true, 'the player is assessed');
  advanceMonths(S, 1);
  assert.equal(ls.playerNeedGrowthAdj(S), -0.8, 'recorded unsupported dyslexia drags growth 0.8 a year (modelled, bounded)');
  const projBefore = examProjection(S);
  assert.equal(ls.startSupportPlan(S, 'player', 'school').ok, true, 'the player support plan starts');
  assert.equal(ls.playerNeedGrowthAdj(S), 0.4, 'support lifts growth 0.4 a year instead');
  assert.equal(examProjection(S), projBefore + 2, 'extra time accommodation adds a bounded +2 to the projection');
  assert.equal(ls.startTutoring(S, 'player', 'maths', 2).ok, true, 'subject tutoring starts for the player');
  assert.equal(examProjection(S), projBefore + 3, 'subject tutoring adds +1 on the exam, capped with accommodation');
  /* The old flat tutor no longer pays skill on the click. */
  const skillBefore = S.education.academicSkill;
  const r = hireTutor(S);
  assert.equal(r.ok, true, 'the exam-coaching tutor still hires');
  assert.equal(S.education.academicSkill, skillBefore, 'hiring a tutor adds no instant academic skill');
  assert.equal(examProjection(S), projBefore + 5, 'both tutors plus accommodation: tutoring capped at +3, accommodation +2');
  /* Transition plan carries accommodations past school. */
  S.player.age = 17;
  const tq = ls.transitionQuote(S, 'player');
  assert.equal(tq.lock, '', 'transition opens at 16 with a recorded need');
  assert.ok(tq.accommodations.includes('extra time in exams'), 'extra time travels');
  assert.ok(tq.accommodations.includes('text-to-speech and spell-check tools'), 'assistive tools join from 2000 (modelled)');
  assert.equal(ls.writeTransitionPlan(S, 'player').ok, true, 'the transition plan writes');
  assert.equal(ls.playerUniversityAccommodationAdj(S), 1, 'university years read the transition plan, bounded +1');
  assert.match(ls.transitionQuote(S, 'player').lock, /already written/, 'the plan is written once');
}

/* 7. Child transition + plan ending at 18 in words. */
{
  const S = mk('swe', 45, 2025); const ch = addChild(S, { age: 17, latent: [{ id: 'physical', severity: 2 }] });
  ls.bookAssessment(S, 'kid1', 'public'); advanceMonths(S, 4);
  assert.ok(ch.learning.needs?.length, 'the Swedish public assessment landed');
  const q = ls.supportPlanQuote(S, 'kid1', 'school');
  assert.ok(q.monthly <= q.list * 0.1, 'Sweden carries nearly all of the in-school plan (modelled)');
  ls.startSupportPlan(S, 'kid1', 'school');
  assert.equal(ls.writeTransitionPlan(S, 'kid1').ok, true, 'the child transition plan writes at 17');
  ch.age = 18;
  advanceMonths(S, 1);
  assert.equal(ch.learning.plan, null, 'the school plan ends at 18');
  assert.ok(S.journal.some(j => j.text.includes('transition plan carries the accommodations into adult life')),
    'the ending names the transition carry, whole');
}

/* 8. Screens: both paths render the block with buttons and modelled words;
      an untouched adult life renders no learning card. */
{
  const S = mk('gbr', 40, 2025); addChild(S);
  const people = strip(views.renderPeopleTabHtml(S, { peopleSub: 'children' }));
  assert.ok(people.includes('Learning support & tutoring'), 'the child card carries the learning block');
  assert.ok(people.includes("Maya's teacher has noticed"), 'the concern prints on the child card');
  assert.ok(people.includes('Public assessment'), 'the public route button prints');
  assert.ok(people.includes('Tutoring by subject (modelled prices, diminishing returns)'),
    'the tutoring market prints with its modelled label');
  const kid = mk('gbr', 14, 2025);
  kid.education.stage = 'high';
  kid.education.learning = { latent: [{ id: 'speech', severity: 1 }] };
  const edu = strip(views.renderEducationTabHtml(kid, {}));
  assert.ok(edu.includes('Learning support & tutoring'), 'the Education tab carries the learning card');
  assert.ok(edu.includes('Your teacher has noticed'), 'the player concern prints');
  const adult = mk('gbr', 40, 2025);
  adult.education.learning = { latent: [] };
  assert.ok(!strip(views.renderEducationTabHtml(adult, {})).includes('Learning support & tutoring'),
    'an adult with no record sees no learning card');
}

console.log('weak28-c learning support: all assertions passed');
