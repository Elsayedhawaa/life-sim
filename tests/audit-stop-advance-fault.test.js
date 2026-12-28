/* STOP-CLASS: frozen save Sep 2035, turn 246, open recruiter offer
   expiresTurn 249, seven queued cards, activeScene empty. Both advance
   buttons returned stepsRun 0 with nothing on screen, forever, because
   expiry counted turns that could not move. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { advanceQuietMonths, fastForwardTurns, guardAdvanceResult, healWaitingScenes, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { maybeHeadhunterApproach, declineHeadhunterOffer, presentRecruiterOffer } from '../src/systems/careerMarket.js';

const card = (key, title, extra = {}) => ({
  key, baseId: key, title, category: 'life', text: title + '.',
  choices: [{ label: 'Carry on', dismiss: true }, { label: 'Answer it', effect: () => {} }],
  createdTurn: 200, createdYear: 2031, ...extra,
});
function frozen() {
  const S = createNewLifeState({ country: 'egy', wealthClass: 'middle', birthYear: 1998, seed: 4242 });
  ensureExtendedState(S);
  S.player.age = 37; S.year = 2035; S.month = 9; S.turn = 246; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { title: 'VP Design / CDO', employer: 'Current Firm', track: 'design', level: 6, monthlyGross: 180000, performance: 85, monthsInRole: 40 };
  S.career.market = S.career.market || {};
  S.career.market.offer = {
    recruiterName: 'Nader El-Shafei', employer: 'Orange Egypt', title: 'VP Design / CDO',
    track: 'design', level: 6, monthlyGross: 260432, city: S.city, tradeoffs: [],
    offeredYear: 2035, offeredMonth: 9, fromEmployer: 'Current Firm', fromTrack: 'design',
    expiresTurn: 249, expiresMonthIndex: 2035 * 12 + 12, status: 'open',
  };
  S.activeScene = null;
  S.sceneQueue = [
    card('promotion_VP Design / CDO_2024', 'Promotion interview, VP Design / CDO', { baseId: 'promotion_interview', createdTurn: 110, createdYear: 2024 }),
    card('npc_ask_hossam', 'Hossam asks how you are'),
    card('npc_wedding_p_ibrahim_2034', 'Ibrahim Is Getting Married', { weddingInvite: { personId: 'p_ibrahim', year: 2034 } }),
    card('review_2033', 'Your annual review with Mostafa', { baseId: 'annual_review', careerReviewSnapshot: { year: 2033 } }),
    card('a1', 'A waiting card one'), card('a2', 'A waiting card two'), card('a3', 'A waiting card three'),
  ];
  return S;
}

/* Advance presents the offer on the Timeline instead of a silent no-op,
   and the stale queue cards close with honest journal lines. */
{
  const S = frozen();
  const r = advanceQuietMonths(S);
  assert.equal(r.stepsRun, 0, 'offer stops the clock before time moves');
  assert.equal(r.stopReason, 'offer');
  assert.equal(r.pausedForScene, true, 'the blocker is on screen');
  assert.equal(S.activeScene?.key, 'recruiter_offer', 'offer scene is active on the Timeline');
  assert.match(S.activeScene.text, /Nader El-Shafei/);
  assert.match(S.activeScene.text, /Orange Egypt/);
  assert.deepEqual(S.activeScene.choices.map(c => c.label),
    ['Accept, move to Orange Egypt', 'Ask your job to match it', 'Refuse Orange Egypt and stay']);
  const titles = S.sceneQueue.map(q => q.title);
  assert.ok(!titles.some(t => /Promotion interview/.test(t)), '2024 interview for the role he holds is dropped');
  assert.ok(!titles.some(t => /Ibrahim Is Getting Married/.test(t)), 'past wedding card is dropped');
  assert.ok(!titles.some(t => /annual review/.test(t)), 'stale annual review is dropped');
  assert.ok(S.journal.some(j => /Promotion interview.*was closed: that situation no longer exists/.test(j.text)), 'stale drop is journalled honestly');

  /* Decline through the Timeline card, then the clock moves and the
     remaining queue drains instead of sitting behind an empty slot. */
  const decline = S.activeScene.choices.findIndex(c => /^Refuse/.test(c.label));
  assert.equal(resolveActiveSceneChoice(S, decline).ok, true, 'decline resolves');
  assert.equal(S.career.market.offer, null, 'offer cleared by refusing');
  const before = { year: S.year, month: S.month, turn: S.turn };
  let moved = 0;
  for (let i = 0; i < 12 && !moved; i++) {
    if (S.activeScene) { resolveActiveSceneChoice(S, 0); continue; }
    moved = fastForwardTurns(S, 12).stepsRun;
  }
  assert.ok(moved > 0, 'clock moves after the offer is answered');
  assert.ok(S.turn > before.turn || S.year > before.year || S.month !== before.month, 'state changed');
}

/* Skip ahead gets the same presented blocker, never a silent zero. */
{
  const S = frozen();
  const r = fastForwardTurns(S, 12);
  assert.equal(r.stepsRun, 0);
  assert.equal(S.activeScene?.key, 'recruiter_offer', 'skip presents the offer where pressed');
  assert.equal(r.pausedForScene, true);
}

/* Zero-step with nothing on screen is a named fault with recovery:
   the waiting queue head is put in front of the player. */
{
  const S = frozen();
  S.career.market.offer = null;
  S.sceneQueue = [card('waiting_one', 'Hossam asks how you are')];
  S.activeScene = null;
  const r = guardAdvanceResult(S, { stepsRun: 0, pausedForScene: false, stopReason: 'cap', stopTitle: null });
  assert.equal(r.fault, true, 'zero-step no-scene advance is a fault');
  assert.equal(r.recovery, 'queue');
  assert.equal(S.activeScene?.title, 'Hossam asks how you are', 'way out is presented');
  assert.ok(S.journal.some(j => /Time did not move when you pressed advance/.test(j.text)), 'fault is journalled, not silent');
}

/* Queue behind an empty slot self-heals; an expired-by-calendar offer
   clears instead of blocking forever. */
{
  const S = frozen();
  S.career.market.offer.expiresMonthIndex = 2035 * 12 + 8; /* August: window closed */
  healWaitingScenes(S);
  assert.equal(S.career.market.offer, null, 'calendar-expired offer cleared');
  assert.ok(S.activeScene, 'waiting head opened by heal');
  assert.ok(!/Promotion interview/.test(S.activeScene.title), 'stale head never opens');
}

/* STOP fixture 2: life 8, Fahmy Soliman, turn 289, April 2039, nine
   cards queued behind an empty active slot, open Microsoft Egypt offer
   expiresTurn 292. Live, Advance did nothing; with the offer record
   removed, one press ran turn 289 -> 297 (April -> December), drained
   all nine and opened "Walid Asks for Financial Backing". The backlog
   held a 2026 commute card and a 2031 new-baby card in a 2039 save:
   stale cards close at heal, they do not sit for years. */
{
  const S = createNewLifeState({ country: 'egy', wealthClass: 'middle', birthYear: 1998, seed: 808 });
  ensureExtendedState(S);
  S.player.firstName = 'Fahmy'; S.player.lastName = 'Soliman';
  S.player.age = 41; S.year = 2039; S.month = 4; S.turn = 289; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { title: 'Design Director', employer: 'Current Firm', track: 'design', level: 6, monthlyGross: 240000, performance: 85, monthsInRole: 60, commute: { mode: 'bus', minutesEach: 35, since: 2030 } };
  S.career.market = S.career.market || {};
  S.career.market.offer = {
    recruiterName: 'Microsoft Egypt recruiter', employer: 'Microsoft Egypt', title: 'Design Director',
    track: 'design', level: 6, monthlyGross: 320000, city: S.city, tradeoffs: [],
    offeredYear: 2039, offeredMonth: 4, fromEmployer: 'Current Firm', fromTrack: 'design',
    expiresTurn: 292, expiresMonthIndex: 2039 * 12 + 7, status: 'open',
  };
  S.activeScene = null;
  S.sceneQueue = [
    card('commute_choice', 'Getting to Work', { baseId: 'commute_choice', createdTurn: 140, createdYear: 2026 }),
    card('npc_birth_p_sister_2031', 'A New Baby in the Family', { baseId: 'npc_birth', createdTurn: 200, createdYear: 2031, birthSnapshot: { parentId: 'p_sister', babyId: 'p_baby', year: 2031 } }),
    card('promotion_Design Director_2035', 'Promotion interview, Design Director', { baseId: 'promotion_interview', createdTurn: 240, createdYear: 2035 }),
    card('review_2036', 'Your annual review with Mostafa', { baseId: 'annual_review', createdTurn: 250, createdYear: 2036, careerReviewSnapshot: { year: 2036 } }),
    card('npc_wedding_p_ibrahim_2037', 'Ibrahim Is Getting Married', { createdTurn: 265, createdYear: 2037, weddingInvite: { personId: 'p_ibrahim', year: 2037 } }),
    card('jobloss_2038', 'Losing the job', { createdTurn: 275, createdYear: 2038 }),
    card('marital_crisis_2038', 'A hard talk at home', { createdTurn: 278, createdYear: 2038 }),
    card('divorce_plan_2038', 'Planning the split', { createdTurn: 280, createdYear: 2038, divorcePlan: { spouseId: 'p_gone' } }),
    card('npc_ask_walid', 'Walid Asks for Financial Backing', { createdTurn: 288, createdYear: 2039 }),
  ];
  assert.equal(S.sceneQueue.length, 9, 'nine-card backlog');

  const r1 = advanceQuietMonths(S);
  assert.equal(r1.stepsRun, 0, 'offer stops the clock before time moves');
  assert.equal(S.activeScene?.key, 'recruiter_offer', 'blocker presented on the Timeline, not silent');
  assert.match(S.activeScene.text, /Microsoft Egypt/);
  assert.match(S.activeScene.text, /Design Director/);
  const queuedTitles = S.sceneQueue.map(q => q.title);
  assert.ok(!queuedTitles.includes('Getting to Work'), '2026 commute card closed at heal, not held to 2039');
  assert.ok(!queuedTitles.includes('A New Baby in the Family'), '2031 baby card closed at heal, not held to 2039');
  assert.ok(S.journal.some(j => /"Getting to Work" was closed: that situation no longer exists/.test(j.text)), 'commute drop journalled');
  assert.ok(S.journal.some(j => /"A New Baby in the Family" was closed: that situation no longer exists/.test(j.text)), 'baby drop journalled');

  const decline = S.activeScene.choices.findIndex(c => /^Refuse/.test(c.label));
  assert.equal(resolveActiveSceneChoice(S, decline).ok, true, 'decline resolves');
  assert.equal(S.career.market.offer, null, 'offer cleared');

  /* ONE press: eight quiet months, backlog gone, Walid in front. */
  const r2 = advanceQuietMonths(S);
  assert.equal(r2.stepsRun, 8, 'one press runs the eight quiet months');
  assert.equal(S.turn, 297, 'turn 289 -> 297 in one press');
  assert.equal(S.year, 2039); assert.equal(S.month, 12, 'April -> December 2039');
  assert.equal(S.activeScene?.title, 'Walid Asks for Financial Backing', 'live card presented, not buried');
  /* The nine-card backlog is gone in one press. Cards generated during
     the eight months themselves may wait behind Walid (bundle rules);
     none of the original nine may still be queued. */
  const backlogTitles = ['Getting to Work', 'A New Baby in the Family', 'Promotion interview, Design Director',
    'Your annual review with Mostafa', 'Ibrahim Is Getting Married', 'Losing the job',
    'A hard talk at home', 'Planning the split', 'Walid Asks for Financial Backing'];
  assert.ok(!S.sceneQueue.some(q => backlogTitles.includes(q.title)),
    'nine-card backlog drained in one press, left queued: ' + S.sceneQueue.map(q => q.title).join(' | '));
}

/* Generator invariant: all three frozen saves sat exactly three turns
   from expiry (246/249, 289/292, 341/344) because the generator's own
   window is three months. So this is every save where an offer lands
   and the player never opens the Career tab. An offer must therefore
   be presented on the Timeline the turn it is created, whatever tab
   the player is on, with calendar+turn expiry, never a silent block. */
{
  const S = frozen();
  S.career.market.offer = null; S.activeScene = null; S.sceneQueue = [];
  S.career.job = { title: 'Accountant', employer: 'Current Firm', track: 'finance', level: 3, monthlyGross: 60000, performance: 85, monthsInRole: 40 };
  S.education.degrees = ['business']; /* weak18-B: headhunter offer runs the hire gate; an accountant holds the degree */
  S.career.trackExperience = { finance: 10 }; S.career.yearsExperience = 10;
  const r = maybeHeadhunterApproach(S, { force: true, ignorePerformance: true });
  assert.equal(r.ok, true, 'offer generated: ' + (r.msg || ''));
  assert.equal(S.career.market.offer.expiresTurn - S.turn, 3, 'generator window is three turns');
  assert.equal(S.career.market.offer.expiresMonthIndex - (S.year * 12 + S.month), 3, 'calendar window is three months');
  assert.equal(S.activeScene?.key, 'recruiter_offer', 'offer presented on Timeline the turn it is created, no Career tab visit needed');
  assert.match(S.activeScene.text, /Time does not move until you answer this/);
}

/* STOP fixture 3: life 9, turn 341, September 2043, age 44, seven
   queued, active empty, Bosta offer expiresTurn 344. The school line
   had repeated for years in this life; it is context, not cause: with
   the offer answered, one press drains the queue and Wael opens. */
{
  const S = createNewLifeState({ country: 'egy', wealthClass: 'middle', birthYear: 1999, seed: 909 });
  ensureExtendedState(S);
  S.player.age = 44; S.year = 2043; S.month = 9; S.turn = 341; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { title: 'VP Design / CDO', employer: 'Current Firm', track: 'design', level: 6, monthlyGross: 280000, performance: 85, monthsInRole: 70, commute: { mode: 'bus', minutesEach: 30, since: 2035 } };
  S.career.market = S.career.market || {};
  S.career.market.offer = {
    recruiterName: 'Bosta recruiter', employer: 'Bosta', title: 'VP Design / CDO',
    track: 'design', level: 6, monthlyGross: 360000, city: S.city, tradeoffs: [],
    offeredYear: 2043, offeredMonth: 9, fromEmployer: 'Current Firm', fromTrack: 'design',
    expiresTurn: 344, expiresMonthIndex: 2043 * 12 + 12, status: 'open',
  };
  /* The repeated school line, years of it, in journal and queue. */
  for (const y of [2038, 2039, 2040, 2041, 2042, 2043]) {
    S.journal.push({ year: y, month: 6, text: 'The school year ended and the report came home.', category: 'school' });
  }
  S.activeScene = null;
  /* Weak18-D queue now-sense: a wedding invite whose people are not on
     the record is stale; Wael and his partner are real records here. */
  const wael = createPerson(S, { firstName: 'Wael', gender: 'm', role: 'sibling', birthYear: 2005 });
  const waelPartner = createPerson(S, { firstName: 'Dina', gender: 'f', role: 'in_law', birthYear: 2007 });
  wael.maritalStatus = 'married'; wael.spouseIds = ['p_wael_partner'];
  waelPartner.maritalStatus = 'married'; waelPartner.spouseIds = ['p_wael'];
  S.people.p_wael = { ...wael, id: 'p_wael' };
  S.people.p_wael_partner = { ...waelPartner, id: 'p_wael_partner' };
  S.sceneQueue = [
    card('divorce_plan_2040', 'Planning the split', { createdTurn: 300, createdYear: 2040, divorcePlan: { spouseId: 'p_gone' } }),
    card('commute_choice', 'Getting to Work', { baseId: 'commute_choice', createdTurn: 290, createdYear: 2039 }),
    card('promotion_VP Design / CDO_2038', 'Promotion interview, VP Design / CDO', { baseId: 'promotion_interview', createdTurn: 280, createdYear: 2038 }),
    card('review_2041', 'Your annual review with Mostafa', { baseId: 'annual_review', createdTurn: 315, createdYear: 2041, careerReviewSnapshot: { year: 2041 } }),
    card('npc_birth_p_sister_2039', 'A New Baby in the Family', { baseId: 'npc_birth', createdTurn: 290, createdYear: 2039, birthSnapshot: { parentId: 'p_sister', babyId: 'p_baby', year: 2039 } }),
    card('npc_wedding_p_wael_2044', 'Wael Is Getting Married', { createdTurn: 340, createdYear: 2043, weddingInvite: { personId: 'p_wael', partnerId: 'p_wael_partner', year: 2044, month: 6 } }),
    card('npc_ask_hossam', 'Hossam asks how you are', { createdTurn: 340, createdYear: 2043 }),
  ];
  assert.equal(S.sceneQueue.length, 7, 'seven-card backlog');
  assert.equal(S.career.market.offer.expiresTurn - S.turn, 3, 'three turns from an expiry that could never arrive');

  const r1 = advanceQuietMonths(S);
  assert.equal(r1.stepsRun, 0, 'offer stops the clock before time moves');
  assert.equal(r1.pausedForScene, true, 'blocker shown where pressed, never silent');
  assert.equal(S.activeScene?.key, 'recruiter_offer', 'Bosta offer on the Timeline');
  assert.match(S.activeScene.text, /Bosta/);
  assert.ok(S.journal.filter(j => /school year ended/.test(j.text)).length >= 6, 'repeated school line present as context');

  const decline = S.activeScene.choices.findIndex(c => /^Refuse/.test(c.label));
  assert.equal(resolveActiveSceneChoice(S, decline).ok, true, 'decline resolves');
  assert.equal(S.career.market.offer, null, 'offer cleared');

  /* ONE press after decline: clock moves Sep 2043 -> Apr 2044 or past,
     backlog drains, Wael in front. School line never blocked it. */
  const r2 = advanceQuietMonths(S);
  assert.ok(r2.stepsRun >= 7, 'one press runs at least seven months, ran ' + r2.stepsRun);
  assert.ok(S.turn >= 348, 'turn 341 -> 348 or past in one press, at ' + S.turn);
  assert.ok(S.year > 2043 || S.month >= 4, 'September 2043 -> April 2044 or past');
  assert.equal(S.activeScene?.title, 'Wael Is Getting Married', 'Wael opens, as in the save');
  const backlogTitles = ['Getting to Work', 'Promotion interview, VP Design / CDO',
    'Your annual review with Mostafa', 'A New Baby in the Family', 'Wael Is Getting Married'];
  assert.ok(!S.sceneQueue.some(q => backlogTitles.includes(q.title)),
    'backlog drained in one press, left queued: ' + S.sceneQueue.map(q => q.title).join(' | '));
}

/* STOP acceptance loop: it recurs on EVERY offer, not once per save.
   Life 9 unfroze at turn 348, took the VP Design job at Cisco Egypt,
   and at turn 348 a new offer was already open, expiresTurn 351, clock
   stopped again at April 2044. Acceptance is therefore a life that
   keeps receiving offers and keeps moving: three offers in a row
   (Bosta declined -> next offer accepted -> a further offer answered
   by asking the job to match it), each presented on the Timeline the
   turn it lands, clock advancing between each, never a silent
   zero-step, queue draining. Offers two and three come from the real
   generator, forced, not hand-placed. */
{
  const S = createNewLifeState({ country: 'egy', wealthClass: 'middle', birthYear: 1999, seed: 348 });
  ensureExtendedState(S);
  S.player.age = 44; S.year = 2043; S.month = 9; S.turn = 341; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { title: 'VP Design / CDO', employer: 'Current Firm', track: 'product_design', level: 6, monthlyGross: 280000, performance: 85, monthsInRole: 70, commute: { mode: 'bus', minutesEach: 30, since: 2035 } };
  S.education.degrees = ['architecture']; /* weak18-B hire gate on headhunter offers */
  S.career.trackExperience = { product_design: 20 }; S.career.yearsExperience = 20;
  S.career.market = S.career.market || {};
  S.career.market.offer = {
    recruiterName: 'Bosta recruiter', employer: 'Bosta', title: 'VP Design / CDO',
    track: 'product_design', level: 6, monthlyGross: 360000, city: S.city, tradeoffs: [],
    offeredYear: 2043, offeredMonth: 9, fromEmployer: 'Current Firm', fromTrack: 'product_design',
    expiresTurn: 344, expiresMonthIndex: 2043 * 12 + 12, status: 'open',
  };
  S.activeScene = null;
  S.sceneQueue = [
    card('commute_choice', 'Getting to Work', { baseId: 'commute_choice', createdTurn: 290, createdYear: 2039 }),
    card('npc_wedding_p_wael_2044', 'Wael Is Getting Married', { createdTurn: 340, createdYear: 2043, weddingInvite: { personId: 'p_wael', year: 2044 } }),
    card('npc_ask_hossam', 'Hossam asks how you are', { createdTurn: 340, createdYear: 2043 }),
  ];

  let offersSeen = 0;
  const assertNeverSilent = (r, where) => assert.ok(
    r.stepsRun > 0 || r.pausedForScene || S.activeScene || (r.stopReason === 'deadline' && r.stopTitle), /* weak18-D deadline stop names its blocker */
    where + ': advance is never a silent zero-step (steps ' + r.stepsRun + ', stop ' + r.stopReason + ')');
  const answerOffer = (labelRe, where) => {
    assert.equal(S.activeScene?.key, 'recruiter_offer', where + ': offer presented on the Timeline where pressed');
    offersSeen += 1;
    const idx = S.activeScene.choices.findIndex(c => labelRe.test(c.label));
    assert.ok(idx >= 0, where + ': choice ' + labelRe + ' exists among ' + S.activeScene.choices.map(c => c.label).join(' | '));
    assert.equal(resolveActiveSceneChoice(S, idx).ok, true, where + ': answer resolves');
    assert.equal(S.career.market.offer, null, where + ': offer record cleared by answering');
  };
  /* Advance (answering ordinary cards) until turn target or a fresh
     offer stands on the Timeline. Every press is checked silent-free. */
  const advanceUntil = (targetTurn, where) => {
    for (let i = 0; S.turn < targetTurn; i++) {
      if (i > 10000) throw new Error(where + ': advanceUntil stuck at turn ' + S.turn + ', target ' + targetTurn);
      if (S.activeScene?.key === 'recruiter_offer') return 'offer';
      if (S.activeScene) {
        const waitingTitle = S.activeScene.title;
        let done = false;
        for (let c = 0; c < (S.activeScene?.choices || []).length && !done; c++) {
          done = resolveActiveSceneChoice(S, c).ok === true;
        }
        assert.ok(done || !S.activeScene, where + ': waiting card is answerable: ' + waitingTitle);
        continue;
      }
      const r = advanceQuietMonths(S);
      assertNeverSilent(r, where);
    }
    return S.activeScene?.key === 'recruiter_offer' ? 'offer' : 'turn';
  };

  /* Offer 1: Bosta, declined where pressed. */
  const r1 = advanceQuietMonths(S);
  assertNeverSilent(r1, 'offer 1');
  assert.match(S.activeScene.text, /Bosta/);
  answerOffer(/^Refuse/, 'offer 1 (Bosta decline)');

  /* Clock moves to turn 348, April 2044, backlog drains. */
  advanceUntil(348, 'after Bosta');
  assert.ok(S.turn >= 348, 'clock advanced past the first offer, turn ' + S.turn);
  assert.ok(!S.sceneQueue.some(q => q.title === 'Getting to Work'), 'stale backlog drained between offers');

  /* Offer 2: real generator, forced. Presented the turn it lands,
     three-turn and three-calendar-month windows, accepted. */
  if (S.activeScene?.key !== 'recruiter_offer') {
    while (S.activeScene) resolveActiveSceneChoice(S, 0);
    S.career.job.performance = 85;
    S.career.job.monthsInRole = Math.max(S.career.job.monthsInRole || 0, 12);
    const gen = maybeHeadhunterApproach(S, { force: true, ignorePerformance: true });
    assert.equal(gen.ok, true, 'offer 2 generated: ' + (gen.msg || ''));
  }
  const offer2 = S.career.market.offer;
  assert.equal(offer2.expiresTurn - S.turn, 3, 'offer 2 sits three turns from expiry, as in every frozen save');
  assert.equal(offer2.expiresMonthIndex - (S.year * 12 + S.month), 3, 'offer 2 calendar window is three months');
  assert.match(S.activeScene.text, new RegExp(offer2.employer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'offer 2 named on the Timeline, not buried in Career');
  const employer2 = offer2.employer;
  answerOffer(/^Accept/, 'offer 2 (accept)');
  assert.equal(S.career.job.employer, employer2, 'accept path actually moved the job to ' + employer2);
  const acceptTurn = S.turn;

  /* Life keeps moving in the new job; a third offer lands (naturally
     during the advance, or forced from the generator once eligible)
     and is presented the same way, then answered by match/negotiate. */
  const landed = advanceUntil(acceptTurn + 8, 'after accept');
  assert.ok(S.turn > acceptTurn, 'clock kept advancing after accepting, turn ' + acceptTurn + ' -> ' + S.turn);
  if (landed !== 'offer') {
    while (S.activeScene) resolveActiveSceneChoice(S, 0);
    S.career.job.performance = 85;
    S.career.job.monthsInRole = Math.max(S.career.job.monthsInRole || 0, 12);
    const gen3 = maybeHeadhunterApproach(S, { force: true, ignorePerformance: true });
    assert.equal(gen3.ok, true, 'offer 3 generated: ' + (gen3.msg || ''));
  }
  const offer3 = S.career.market.offer;
  assert.ok(offer3, 'a third offer is open');
  assert.equal(offer3.expiresTurn - S.turn, 3, 'offer 3 again three turns from expiry');
  assert.equal(offer3.expiresMonthIndex - (S.year * 12 + S.month), 3, 'offer 3 calendar window is three months');
  answerOffer(/match it/, 'offer 3 (match/negotiate)');

  /* And the clock still moves after the third. */
  const turnAfterThird = S.turn;
  advanceUntil(turnAfterThird + 4, 'after offer 3');
  assert.ok(S.turn > turnAfterThird, 'clock advances after the third offer too, turn ' + turnAfterThird + ' -> ' + S.turn);
  assert.equal(offersSeen, 3, 'three offers in a row, each presented and answered, life kept moving');
}

/* Recurrence gap: answering on the Career tab must not leave the
   Timeline scene standing for an offer that no longer exists, and a
   later offer must never reuse the previous offer's scene (labels for
   employer A acting on employer B). The thing shown where the player
   pressed is always the thing that stops the clock. */
{
  const S = frozen();
  advanceQuietMonths(S);
  assert.equal(S.activeScene?.key, 'recruiter_offer', 'offer presented');
  assert.match(S.activeScene.text, /Orange Egypt/);
  const r = declineHeadhunterOffer(S); /* the Career > Jobs button */
  assert.equal(r.ok, true, 'Career-tab decline works');
  assert.equal(S.career.market.offer, null, 'offer cleared');
  assert.notEqual(S.activeScene?.key, 'recruiter_offer', 'no standing Timeline scene for a dead offer');
  const turn0 = S.turn;
  advanceQuietMonths(S);
  assert.ok(S.turn > turn0 || S.activeScene, 'clock moves or a real card stands after Career-tab answer');

  /* A new offer after that presents its own scene, never the old one. */
  while (S.activeScene) resolveActiveSceneChoice(S, 0);
  S.career.job.track = 'product_design'; /* the real design track, with a live employer pool */
  S.education.degrees = ['architecture']; S.career.trackExperience = { product_design: 20 }; S.career.yearsExperience = 20; /* weak18-B hire gate */
  S.career.job.performance = 85;
  S.career.job.monthsInRole = Math.max(S.career.job.monthsInRole || 0, 12);
  const gen = maybeHeadhunterApproach(S, { force: true, ignorePerformance: true });
  assert.equal(gen.ok, true, 'next offer generated: ' + (gen.msg || ''));
  assert.equal(S.activeScene?.key, 'recruiter_offer', 'next offer presented');
  assert.ok(S.activeScene.text.includes(S.career.market.offer.employer), 'scene names the live offer employer');
  assert.ok(!S.activeScene.text.includes('Orange Egypt'), 'scene is not the previous offer reused');

  /* Even if the record is replaced under a standing scene, presenting
     rebuilds the scene for the live record. */
  S.career.market.offer = { ...S.career.market.offer, employer: 'Cisco Egypt', recruiterName: 'Cisco recruiter' };
  presentRecruiterOffer(S);
  assert.ok(S.activeScene.text.includes('Cisco Egypt'), 're-presented scene names the live employer');
  assert.ok(S.activeScene.choices.some(c => c.label.includes('Cisco Egypt')), 'choice labels name the live employer');
}

console.log('audit-stop advance fault - OK');
