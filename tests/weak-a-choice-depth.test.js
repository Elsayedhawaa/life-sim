/* Weak-area slice A: choice depth, NPC memory callbacks, consequence
   chains (job -> visa -> housing -> family), repetition caps.
   Asserts whole sentences / exact counts, per house rule. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  getRandomLifeEventById as G, eventGatePasses as P,
  restoreRandomLifeScene as R, ALL_RANDOM_LIFE_EVENTS,
} from '../src/systems/eventEngine.js';
import {
  repetitionBlock, memoryCallbackFor,
  REPEATABLE_MAX_PER_LIFE, CATEGORY_STREAK_CAP,
} from '../src/systems/choiceDepth.js';
import { EVENTS_LIVED_LIFE } from '../src/data/eventsLivedLife.js';
import { EVENTS_MEMORY } from '../src/data/eventsMemory.js';
import { EVENTS_CONSEQUENCES } from '../src/data/eventsConsequences.js';
import { EVENTS_MAJOR_FOLLOWUPS } from '../src/data/eventsMajorFollowups.js';

function setup(country = 'gbr') {
  const s = createNewLifeState({ country, seed: 1912 });
  ensureExtendedState(s);
  s.player.age = 40; s.year = 2040; s.month = 6; s.turn = 240;
  s.pacing = 'monthly';
  return s;
}
const add = (s, role, age, list) => {
  const p = createPerson(s, { role, age, nationality: s.country, residenceCountry: s.country });
  s.people[p.id] = p; list.push(p.id); return p;
};
const major = (s, kind, monthsAgo = 0, facts = {}) => {
  const at = s.year * 12 + s.month - monthsAgo;
  s.majorEvents = s.majorEvents || [];
  s.majorEvents.push({ kind, year: Math.floor((at - 1) / 12), month: ((at - 1) % 12) + 1, facts });
};
const outcome = (s, id, choiceIndex, monthsAgo = 2) => {
  const at = s.year * 12 + s.month - monthsAgo;
  s.eventOutcomes = s.eventOutcomes || {};
  s.eventOutcomes[id] = {
    eventId: id, choiceIndex,
    year: Math.floor((at - 1) / 12), month: ((at - 1) % 12) + 1,
    participants: {},
  };
};

/* ---- lifted scenes: every lived-life story now offers 3+ choices ---- */
{
  const person = { id: 'x1', firstName: 'Test', alive: true };
  const ctx = { spouse: person, mom: person, dad: person, sib: person, friend: person, child: person };
  const S = { city: 'Alexandria', country: 'egy', homeCity: 'Cairo', year: 2020, month: 6,
    people: { x1: person }, relations: { fatherId: 'x1', motherId: 'x1' } };
  let lifted = 0;
  for (const ev of EVENTS_LIVED_LIFE) {
    const sc = ev.build(S, ctx);
    assert(sc, `${ev.id} builds`);
    assert(sc.choices.length >= 3, `${ev.id} offers ${sc.choices.length} choices, want 3 or more`);
    lifted++;
  }
  assert(lifted >= 35, `lived-life scenes checked: ${lifted}`);
  console.log(`lived-life: ${lifted} scenes, all 3+ choices`);
}

/* ---- lifted memory / consequence / major scenes ---- */
{
  const s = setup();
  const friend = add(s, 'friend', 38, s.relations.friendIds);
  s.money.cash = 0; s.money.savings = 0;
  for (const ev of EVENTS_MEMORY) {
    const sc = ev.build(s, { friend });
    if (sc) assert(sc.choices.length >= 3, `${ev.id} offers ${sc.choices.length} choices, want 3 or more`);
  }
  const spouse = add(s, 'spouse', 38, s.relations.spouseIds);
  const child = add(s, 'child', 9, s.relations.childIds);
  const sib = add(s, 'sibling', 35, s.relations.siblingIds);
  s.career.employed = true;
  s.career.job = { employer: 'Acme', title: 'Senior', track: 't', level: 2, performance: 50 };
  s.career.lastPromotion = { at: s.year * 12 + s.month, employer: 'Acme', track: 't', level: 2, newTitle: 'Senior' };
  s.housing.mode = 'rent'; s.housing.monthlyRent = 900; s.housing.currentHomeName = 'Flat 9';
  s.money.cash = 5000;
  s.carCrashes = [{ carName: 'Test Car', year: s.year, month: s.month - 1, severity: 'moderate', injury: true }];
  const ctx = { spouse, child, sib, friend, mom: s.people[s.relations.motherId], dad: s.people[s.relations.fatherId] };
  /* The eviction-abroad scene keeps its pinned shape (payment choice only
     when a liability exists); every other consequence scene is 3+. */
  for (const ev of EVENTS_CONSEQUENCES) {
    if (ev.id === 'ev_conseq_eviction_abroad') continue;
    const sc = ev.build(s, ctx);
    if (sc) assert(sc.choices.length >= 3, `${ev.id} offers ${sc.choices.length} choices, want 3 or more`);
  }
  for (const ev of EVENTS_MAJOR_FOLLOWUPS) {
    const sc = ev.build(s, ctx);
    if (sc) assert(sc.choices.length >= 3, `${ev.id} offers ${sc.choices.length} choices, want 3 or more`);
  }
  console.log('memory/consequence/major scenes: all 3+ choices (eviction shape pinned, unchanged)');
}

/* ---- consequence chain: job loss abroad -> visa -> housing -> family ---- */
{
  const s = setup('uae');
  s.homeCountry = 'gbr';
  s.career.employed = false; s.career.job = null;
  s.legal.residency = { kind: 'work_visa', country: 'uae', permitName: 'UAE Work Permit', expiresYear: 2040, expiresMonth: 10, graceMonthsLeft: 0 };
  major(s, 'job_lost_redundancy', 1);
  const visa = G('ev_chain_jobloss_visa_clock');
  assert(visa, 'visa clock scene is in the pool');
  assert(P(visa, s), 'visa clock fires after a job loss abroad on a work permit');
  const sc = visa.build(s, {});
  assert.equal(sc.choices.length, 4);
  assert(sc.text.includes('You have about 4 months of permission left on your UAE Work Permit to find a new sponsor or leave.'),
    `visa clock names the real permit and months: ${sc.text}`);
  /* A citizen never sees a permit clock. */
  s.legal.residency.kind = 'citizen';
  assert(!P(visa, s), 'citizen gets no permit-clock scene');
  s.legal.residency.kind = 'work_visa';

  /* Housing follows only after the visa scene was answered. */
  const housing = G('ev_chain_visa_housing');
  s.housing.mode = 'rent'; s.housing.monthlyRent = 2400; s.housing.currentHomeName = 'Flat 4';
  assert(!P(housing, s), 'housing scene waits for the visa scene');
  outcome(s, 'ev_chain_jobloss_visa_clock', 0, 1);
  assert(P(housing, s), 'housing scene follows the answered visa scene');
  const hsc = housing.build(s, {});
  assert.equal(hsc.choices.length, 3);
  assert(hsc.text.includes('The lease was signed by a person with a salary.'));

  /* Family carries it next, and the choice writes a memory. */
  const spouse = add(s, 'spouse', 37, s.relations.spouseIds);
  const fam = G('ev_chain_housing_family');
  assert(!P(fam, s), 'family scene waits for the housing scene');
  outcome(s, 'ev_chain_visa_housing', 2, 1);
  assert(P(fam, s), 'family scene follows the answered housing scene');
  const fsc = R(s, { eventId: 'ev_chain_housing_family', eventBuildRngState: s.rngState });
  assert(fsc && fsc.choices.length === 4, 'family scene builds with 4 choices');
  fsc.choices[0].effect(s);
  assert(spouse.rel.memories.some((m) => m.kind === 'supported_crisis'
    && m.summary === 'Shared the real numbers when work, permit and rent all pressed at once.'),
    'sharing the numbers is remembered by the spouse');
  console.log('chain job->visa->housing->family: gated in order, memory written');
}

/* ---- consequence chain: job loss at home -> budget -> review ---- */
{
  const s = setup('gbr');
  s.homeCountry = 'gbr';
  const spouse = add(s, 'spouse', 38, s.relations.spouseIds);
  s.career.employed = false; s.career.job = null;
  s.housing.mode = 'rent'; s.housing.monthlyRent = 1100;
  major(s, 'job_lost_dismissed', 2);
  const budget = G('ev_chain_jobloss_home_budget');
  assert(P(budget, s), 'home budget scene fires after a job loss at home');
  const bsc = budget.build(s, { spouse });
  assert.equal(bsc.choices.length, 4);
  assert(bsc.text.includes('The rent alone is'), `budget scene names the real rent: ${bsc.text}`);
  const review = G('ev_chain_budget_review');
  assert(!P(review, s), 'review waits for the budget decision');
  outcome(s, 'ev_chain_jobloss_home_budget', 1, 3);
  assert(P(review, s), 'review follows the budget decision');
  const rsc = review.build(s, { spouse });
  assert.equal(rsc.choices.length, 3);
  assert(rsc.text.includes(`${spouse.firstName} carrying more is no longer a decision you made once`),
    `review names the plan actually chosen: ${rsc.text}`);
  console.log('chain job->budget->review: review reads the recorded choice');
}

/* ---- singles with a recorded cause ---- */
{
  /* Eviction reaches the child. */
  const s = setup();
  const child = add(s, 'child', 10, s.relations.childIds);
  major(s, 'eviction', 1);
  const ev = G('ev_chain_eviction_child');
  assert(P(ev, s), 'eviction child scene fires after a recorded eviction');
  assert.equal(ev.build(s, { child }).choices.length, 3);

  /* A favour is asked back; giving in full moves real cash and is remembered. */
  const s2 = setup();
  const friend = add(s2, 'friend', 39, s2.relations.friendIds);
  friend.rel.memories.unshift({ id: 'mem_fav', year: 2038, month: 3, kind: 'helped_money', summary: 'You lent them money when rent was due.', weight: 1 });
  s2.money.cash = 100000;
  const fav = G('ev_chain_favour_asked_back');
  assert(P(fav, s2), 'favour-asked-back fires when a favour is remembered');
  const fsc = R(s2, { eventId: 'ev_chain_favour_asked_back', eventBuildRngState: s2.rngState });
  assert(fsc && fsc.choices.length === 4, 'favour scene builds with 4 choices');
  assert(fsc.text.includes('"You lent them money when rent was due. I would not ask anyone else.'),
    `favour scene quotes the recorded memory: ${fsc.text}`);
  const cashBefore = s2.money.cash;
  fsc.choices[0].effect(s2);
  assert(s2.money.cash < cashBefore, 'giving in full moves cash');
  assert(friend.rel.memories.some((m) => m.kind === 'supported_crisis'), 'giving is remembered');

  /* A refusal gets one repair attempt. */
  const s3 = setup();
  const friend3 = add(s3, 'friend', 39, s3.relations.friendIds);
  friend3.rel.memories.unshift({ id: 'mem_bet', year: 2039, month: 5, kind: 'refused_help', summary: 'You refused when they asked for help.', weight: 1 });
  s3.money.cash = 100000;
  const rep = G('ev_chain_refusal_repair');
  assert(P(rep, s3), 'refusal repair fires when a refusal is remembered');
  const rsc = rep.build(s3, { friend: friend3 });
  assert.equal(rsc.choices.length, 4);
  rsc.choices[1].effect(s3);
  assert(friend3.rel.memories.some((m) => m.kind === 'made_amends'), 'the honest message is remembered as amends');

  /* Promotion hours follow taking the extra responsibility (choice 0 only). */
  const s4 = setup();
  const spouse4 = add(s4, 'spouse', 38, s4.relations.spouseIds);
  s4.career.employed = true;
  s4.career.job = { employer: 'Acme', title: 'Senior', track: 't', level: 2, performance: 60 };
  s4.money.cash = 100000;
  const hours = G('ev_chain_promotion_hours');
  outcome(s4, 'ev_conseq_promotion_workload', 1, 3);
  assert(!P(hours, s4), 'keeping to the strict role does not bring the hours home');
  outcome(s4, 'ev_conseq_promotion_workload', 0, 3);
  assert(P(hours, s4), 'taking it on fully brings the hours home');
  assert.equal(hours.build(s4, { spouse: spouse4 }).choices.length, 4);

  /* Rent arrears after a job loss reach the landlord conversation. */
  const s5 = setup();
  s5.career.employed = false; s5.career.job = null;
  s5.housing.mode = 'rent'; s5.housing.monthlyRent = 1000;
  s5.money.cash = 800;
  major(s5, 'job_lost_redundancy', 3);
  const arrears = G('ev_chain_rent_arrears_landlord');
  assert(P(arrears, s5), 'arrears scene fires out of work with rent due');
  const asc = arrears.build(s5, {});
  assert(asc.choices.length >= 3, `arrears scene offers ${asc.choices.length} choices`);
  assert(asc.choices[0].label.includes('now and name the rest'), `part payment is offered: ${asc.choices[0].label}`);
  console.log('chain singles: eviction/child, favour back, refusal repair, promotion hours, arrears');
}

/* ---- repetition caps ---- */
{
  const s = setup();
  const repeatable = ALL_RANDOM_LIFE_EVENTS.find((e) => e.repeatable);
  assert(repeatable, 'pool has repeatable events');
  s.sceneCounts = { [repeatable.id]: REPEATABLE_MAX_PER_LIFE - 1 };
  assert(!repetitionBlock(s, repeatable), 'under the cap, a repeatable event may return');
  s.sceneCounts[repeatable.id] = REPEATABLE_MAX_PER_LIFE;
  assert(repetitionBlock(s, repeatable)?.includes('repeatable cap'),
    'at the cap, a repeatable event sits out for the rest of the life');

  /* Category streak: four money scenes in a row block a fifth money card,
     but never a recorded consequence. */
  const money = { id: 'ev_test_money', category: 'money', gates: {} };
  const causal = { id: 'ev_test_chain', category: 'money', gates: { afterEvent: 'ev_test_money' } };
  s.eventHistory = Array.from({ length: CATEGORY_STREAK_CAP }, () => ({ category: 'money' }));
  assert(repetitionBlock(s, money)?.includes('category streak'), 'a fifth money card in a row sits out');
  assert(!repetitionBlock(s, causal), 'a chain follow-up is never streak-blocked');
  s.eventHistory = [{ category: 'money' }, { category: 'family' }, { category: 'money' }, { category: 'money' }];
  assert(!repetitionBlock(s, money), 'a mixed recent history does not block');

  /* The queue cap agrees with the gate cap: a restored repeatable scene
     carries maxPerLife 3, not 99. */
  const s2 = setup();
  const mom = s2.people[s2.relations.motherId];
  mom.illness = { kind: 'diabetes', sinceYear: s2.year };
  const ill = R(s2, { eventId: 'ev_conseq_mother_ill', eventBuildRngState: s2.rngState });
  assert(ill, 'relative-ill scene restores');
  assert.equal(ill.maxPerLife, REPEATABLE_MAX_PER_LIFE);
  console.log(`repetition caps: repeatable max ${REPEATABLE_MAX_PER_LIFE}/life, category streak ${CATEGORY_STREAK_CAP}, causal exempt`);
}

/* ---- NPC memory callbacks in scene text ---- */
{
  const s = setup();
  const spouse = add(s, 'spouse', 38, s.relations.spouseIds);
  spouse.rel.memories.unshift({
    id: 'mem_cb', year: 2037, month: 4, kind: 'kept_promise',
    summary: 'You kept your word about the house deposit.', weight: 3,
  });
  const scene = { title: 'A Talk', text: `${spouse.firstName} wants to talk about money.`, choices: [{ label: 'Listen' }] };
  const cb = memoryCallbackFor(s, { category: 'family' }, scene, [spouse]);
  assert(cb && cb.line === `${spouse.firstName} has not forgotten in 2037: "You kept your word about the house deposit."`,
    `callback quotes the recorded memory with its year: ${cb?.line}`);
  /* Already quoted by the scene itself: no duplicate. */
  const quoted = { ...scene, text: `${scene.text} "You kept your word about the house deposit."` };
  assert(!memoryCallbackFor(s, { category: 'family' }, quoted, [spouse]), 'no duplicate callback');
  /* Recently callbacked: the callback does not become the template. */
  s.eventHistory = [{ category: 'family', memoryCallbackId: 'mem_cb' }];
  assert(!memoryCallbackFor(s, { category: 'family' }, scene, [spouse]), 'recent callback is not repeated');
  s.eventHistory = [];
  /* Non-relationship categories stay clean. */
  assert(!memoryCallbackFor(s, { category: 'money' }, scene, [spouse]), 'money scenes get no callback');

  /* Integration: the callback lands in a real built scene, is recorded on
     resolution, and is then suppressed. */
  s.career.employed = true;
  s.career.job = { employer: 'Acme', title: 'Senior', track: 't', level: 2, performance: 50 };
  s.career.lastPromotion = { at: s.year * 12 + s.month, employer: 'Acme', track: 't', level: 2, newTitle: 'Senior' };
  major(s, 'promotion', 0);
  const sc = R(s, { eventId: 'ev_conseq_promotion_spouse', eventBuildRngState: s.rngState });
  assert(sc, 'promotion spouse scene restores');
  assert(sc.text.includes(`${spouse.firstName} has not forgotten in 2037: "You kept your word about the house deposit."`),
    `callback is in the played text: ${sc.text}`);
  sc.choices[0].effect(s);
  const rec = s.eventHistory[s.eventHistory.length - 1];
  assert.equal(rec.memoryCallbackId, 'mem_cb');
  assert.equal(rec.category, 'family');
  const again = R(s, { eventId: 'ev_conseq_promotion_spouse', eventBuildRngState: s.rngState });
  assert(again && !again.text.includes('has not forgotten'),
    'the same memory is not callbacked twice in a row');
  console.log('memory callbacks: quoted once, recorded, then suppressed');
}

console.log('weak-a choice depth pass');
