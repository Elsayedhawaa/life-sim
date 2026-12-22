/* Weak3-A: choice depth and text (2026-12-20).
   Audit before: 213 of 767 labelled choice blocks at most 2 choices,
   avg 2.75. This slice lifts 131 blocks to three real tradeoffs
   (102 everyday/family incl. both branches of the uncle/friend
   investment chains, 12 story-library, 17 curated health-director)
   plus ev_friend_loan_repaid, whose built scene was binary while
   nested moneyEvent label fields hid it from the audit. Audit
   after: 83 binary, avg 2.92; the rest are confirm/info/offer
   cards where a third option would be fake. Thirds are appended
   last so existing indices keep their meaning; the two
   chain-continuing thirds (half stake, half loan) extend their
   follow-up gate to [0, 2] and the recorded cashDelta is the half
   amount the sequel resolves. Contextual opening/closing frames
   read recorded state only (abroad, era, season, age, money
   against the rent, a named person's stance), at most one
   appended line per scene, with density and kind repetition caps.
   Whole-sentence and exact-count assertions, per house rule. */
import assert from 'node:assert/strict';
import {
  createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord,
} from '../src/core/schema.js';
import {
  getRandomLifeEventById as G, restoreRandomLifeScene as R,
} from '../src/systems/eventEngine.js';
import {
  contextualFrameForScene, FRAME_DENSITY_WINDOW, FRAME_KIND_WINDOW,
  FRAME_KIND_COUNT,
} from '../src/systems/choiceDepth.js';
import { EVENTS_EVERYDAY_FAMILY } from '../src/data/eventsEverydayFamily.js';
import { collectExtendedLifeScenes } from '../src/systems/storyLibrary.js';
import { pickCuratedLifeScene } from '../src/systems/healthDirectorEngine.js';

function setup(country = 'gbr', age = 40) {
  const s = createNewLifeState({ country, seed: 1912 });
  ensureExtendedState(s);
  s.player.age = age; s.year = 2040; s.month = 6; s.turn = 240;
  s.pacing = 'monthly';
  s.money.cash = 500000; s.money.savings = 100000;
  s.career.employed = true;
  s.career.job = {
    employer: 'Acme', title: 'Senior', track: 't', level: 2,
    performance: 80, monthlyGross: 4000,
  };
  s.housing.mode = 'rent'; s.housing.monthlyRent = 900;
  s.housing.currentHomeName = 'Flat 9';
  return s;
}
const add = (s, role, age, list) => {
  const p = createPerson(s, {
    role, age, nationality: s.country, residenceCountry: s.country,
  });
  s.people[p.id] = p; list.push(p.id); return p;
};
function fullCast(s) {
  const spouse = add(s, 'spouse', 38, s.relations.spouseIds);
  const friend = add(s, 'friend', 39, s.relations.friendIds);
  const sib = add(s, 'sibling', 35, s.relations.siblingIds);
  const child = add(s, 'child', 10, s.relations.childIds);
  const youngChild = add(s, 'child', 5, s.relations.childIds);
  const teen = add(s, 'child', 16, s.relations.childIds);
  const adultChild = add(s, 'child', 24, s.relations.childIds);
  s.relations.inLawIds = s.relations.inLawIds || [];
  const inLaw = add(s, 'in_law', 65, s.relations.inLawIds);
  return {
    spouse, friend, sib, child, youngChild, teen, adultChild, inLaw,
    mom: s.people[s.relations.motherId], dad: s.people[s.relations.fatherId],
  };
}

/* ---- the everyday lift, counted by building every scene ---- */
{
  const dist = {};
  let built = 0;
  for (const ev of EVENTS_EVERYDAY_FAMILY) {
    const s = setup();
    const sc = ev.build(s, fullCast(s));
    if (!sc) { dist.null = (dist.null || 0) + 1; continue; }
    built++;
    dist[sc.choices.length] = (dist[sc.choices.length] || 0) + 1;
    /* The appended third choice runs on a fresh life and journals a
       whole sentence. */
    const s2 = setup();
    const sc2 = ev.build(s2, fullCast(s2));
    sc2.choices[sc2.choices.length - 1].effect(s2);
    assert(s2.journal[0]?.text?.endsWith('.'),
      `${ev.id} third choice journals a whole sentence: ${s2.journal[0]?.text}`);
  }
  assert.equal(EVENTS_EVERYDAY_FAMILY.length, 283);
  assert.equal(built, 281);
  assert.deepEqual(dist, { 3: 281, null: 2 },
    `every built everyday scene now has three choices: ${JSON.stringify(dist)}`);
  console.log('everyday scenes built: 281, all with exactly three choices, every third runs');
}

/* ---- conditional investment branches: both sides of each chain ---- */
{
  const branchScenes = (id, outcomeId) => {
    const ev = G(id);
    const seen = new Map();
    for (let seed = 1; seed <= 60 && seen.size < 2; seed++) {
      const s = setup();
      s.seed = seed; s.rngState = seed * 7919;
      fullCast(s);
      s.eventOutcomes = { [outcomeId]: { eventId: outcomeId, choiceIndex: 0, cashDelta: -10000 } };
      const sc = ev.build(s, fullCast(s));
      if (sc && !seen.has(sc.title)) seen.set(sc.title, { s, sc });
    }
    return [...seen.values()];
  };
  for (const [id, outcomeId, titles] of [
    ['ev_family_uncle_investment_l2', 'ev_family_uncle_investment', 2],
    ['ev_family_uncle_investment_l3', 'ev_family_uncle_investment', 2],
    ['ev_friend_business_invest_l2', 'ev_friend_business_invest', 2],
    ['ev_friend_business_invest_l3', 'ev_friend_business_invest', 2],
  ]) {
    const branches = branchScenes(id, outcomeId);
    assert.equal(branches.length, titles, `${id} builds both branches`);
    for (const { s, sc } of branches) {
      assert.equal(sc.choices.length, 3, `${id} "${sc.title}" has three choices`);
      sc.choices[2].effect(s);
      assert(s.journal[0]?.text?.endsWith('.'),
        `${id} "${sc.title}" third choice journals a whole sentence.`);
    }
  }
  console.log('investment chains: both branches of uncle/friend l2 and l3 build with three choices');
}

/* ---- chain-continuing thirds: half stake and half loan ---- */
{
  const invest = (choiceIndex) => {
    const s = setup();
    const friend = add(s, 'friend', 39, s.relations.friendIds);
    friend.career = { title: 'Shopkeeper', employer: 'Self', track: null, monthlyIncomeNative: 2000, savingsLocal: 0 };
    const sc = R(s, { eventId: 'ev_friend_business_invest', eventBuildRngState: s.rngState });
    assert(sc, 'friend business invest scene restores');
    assert.equal(sc.choices.length, 3);
    const before = s.money.cash;
    sc.choices[choiceIndex].effect(s);
    return { s, friend, moved: before - s.money.cash };
  };
  const full = invest(0);
  const half = invest(2);
  assert.equal(half.moved, Math.round(full.moved / 2),
    'investing half moves exactly half the full stake');
  assert.equal(half.s.journal[0].text,
    'Your friend started a business; you invested half the gap and helped them find the rest, so the risk was shared.');
  assert.deepEqual(G('ev_friend_business_invest_l2').gates.afterChoices, [0, 2],
    'the half stake still routes to the business sequel, which resolves the recorded half amount');

  const loan = (choiceIndex) => {
    const s = setup();
    add(s, 'friend', 39, s.relations.friendIds);
    const sc = R(s, { eventId: 'ev_friend_borrows_disappears', eventBuildRngState: s.rngState });
    assert(sc, 'friend borrows scene restores');
    assert.equal(sc.choices.length, 3);
    const before = s.money.cash;
    sc.choices[choiceIndex].effect(s);
    return { s, moved: before - s.money.cash };
  };
  const fullLoan = loan(0);
  const halfLoan = loan(2);
  assert.equal(halfLoan.moved, Math.round(fullLoan.moved / 2),
    'lending half moves exactly half the full loan');
  assert.equal(halfLoan.s.journal[0].text,
    'Your friend needed to borrow money in an emergency; you lent half and helped them find the rest, so one friendship did not carry the whole risk.');
  assert.deepEqual(G('ev_friend_borrows_disappears_l1').gates.afterChoices, [0, 2],
    'the half loan still routes to the disappearance sequel, which reads the recorded half amount');
  console.log('half stake and half loan: exact halves, journals, sequel gates extended');
}

/* ---- story-library lifts build and run with three choices ---- */
{
  const rich = (mutate) => {
    const s = setup();
    add(s, 'spouse', 38, s.relations.spouseIds);
    add(s, 'friend', 39, s.relations.friendIds);
    add(s, 'sibling', 35, s.relations.siblingIds);
    add(s, 'child', 3, s.relations.childIds);
    add(s, 'child', 15, s.relations.childIds);
    add(s, 'child', 26, s.relations.childIds);
    const mom = s.people[s.relations.motherId];
    const dad = s.people[s.relations.fatherId];
    if (mom) mom.age = 68;
    if (dad) dad.age = 70;
    const couple = newCoupleRecord(s, 'player', s.relations.spouseIds[0], { stage: 'married' });
    couple.year = 2030; couple.stageSince = { year: 2030 };
    s.marriage.couples.push(couple);
    if (mutate) mutate(s);
    const scenes = {};
    collectExtendedLifeScenes(s, (key, build) => { scenes[key] = build; });
    return { s, scenes };
  };
  const check = ({ s, scenes }, key, labelPattern) => {
    assert(scenes[key], `${key} is collected`);
    const sc = scenes[key]();
    assert(sc, `${key} builds`);
    assert.equal(sc.choices.length, 3, `${key} has three choices`);
    assert.match(sc.choices[2].label, labelPattern, `${key} third label`);
    sc.choices[2].effect(s);
    assert(s.journal[0]?.text?.endsWith('.'),
      `${key} third choice journals a whole sentence: ${s.journal[0]?.text}`);
  };
  const a = rich((s) => {
    s.cars = [{ id: 'c1', name: 'Test Car', condition: 85, valueLocal: 10000, moveDecision: 'keep' }];
  });
  check(a, 'st_layoff_restructuring', /^Quietly update your CV and look outside while doing your job well$/);
  check(a, 'st_international_summit', /^Send a junior colleague in your place and mentor them through it$/);
  check(a, 'st_traffic_fender_bender', /^Repair it at a small local workshop \(.+\)$/);
  check(a, 'st_western_tax_rebate', /^Pay an accountant to file it \(.+\)$/);
  check(a, 'st_marriage_anniversary_escape', /^Cook the meal from your early years together \(.+\)$/);
  check(a, 'st_toddler_3am_fever', /^Call the night nurse line and follow their checks until morning$/);
  check(a, 'st_teen_child_crossroads', /^Agree a trial term: their choice, grades reviewed together$/);
  check(a, 'st_aging_parent_dignity', /^Ask what help they would accept, arrange only that \(.+\)$/);
  check(a, 'st_child_wedding_wali', /^Bless them, with a smaller gift now and more when they set a date \(.+\)$/);

  const gulf = (() => {
    const s = setup('sau');
    s.homeCountry = 'egy';
    s.legal.citizenships = ['egy'];
    const scenes = {};
    collectExtendedLifeScenes(s, (key, build) => { scenes[key] = build; });
    return { s, scenes };
  })();
  check(gulf, 'st_gulf_nationalization_wave', /^Ask HR plainly where your role stands, in writing$/);

  const older = rich((s) => {
    s.player.age = 55;
    const child = Object.values(s.people).find((p) => p.role === 'child' && p.age === 26);
    child.age = 28; child.maritalStatus = 'married';
  });
  check(older, 'st_first_grandchild', /^Take one night shift a week so the parents can sleep$/);

  const estate = rich((s) => { s.player.age = 62; });
  check(estate, 'st_sixty_estate_reflection',
    /^Draft the will with a lawyer and name an executor the family trusts$/);
  assert.equal(estate.s.willPlan.draftedYear, 2040,
    'the lawyer choice drafts the will on the record');
  console.log('story library: 12 lifted scenes build and run with three choices');
}

/* ---- curated health-director lifts build and run ---- */
{
  const kid = () => { const s = setup('gbr', 15); fullCast(s); return s; };
  const uni = (majorId, yearInProgram, totalYears) => () => {
    const s = setup('gbr', 22); fullCast(s);
    s.education.university = {
      name: 'Test University', majorLabel: 'Engineering', majorId, yearInProgram, totalYears,
    };
    return s;
  };
  const adult = () => { const s = setup(); fullCast(s); return s; };
  const cases = [
    ['ch_cheat', kid], ['ch_stand_up_bully', kid], ['ch_holiday_gift', kid],
    ['ch_window', kid], ['ch_kitchen_talk', kid],
    ['uni_capstone', uni('engineering', 4, 4)],
    ['uni_clinical_imtiyaz', uni('medicine', 5, 6)],
    ['ad_kickback', adult], ['ad_headhunter_poach', adult], ['ad_landlord', adult],
    ['ad_expat_ramadan_holiday', () => { const s = setup('sau'); s.homeCountry = 'egy'; fullCast(s); return s; }],
    ['ad_inlaw_meddling', adult], ['ad_child_talent', adult], ['ad_side_venture', adult],
    ['ad_offplan_delay', () => {
      const s = adult();
      s.housing.properties = [{
        id: 'p1', name: 'Off Plan Flat', valueInPlayerMoney: 200000,
        bankLoan: { kind: 'developer' }, monthsLeft: 24,
      }];
      return s;
    }],
    ['ad_bnpl_stack', () => { const s = adult(); s.bnplPlans = [{}, {}, {}]; return s; }],
    ['ad_midlife_perspective', adult],
  ];
  assert.equal(cases.length, 17);
  for (const [id, make] of cases) {
    const s = make();
    const sc = pickCuratedLifeScene(s, id);
    assert(sc, `${id} builds`);
    assert.equal(sc.choices.length, 3, `${id} has three choices`);
    sc.choices[2].effect(s);
    assert(s.journal[0]?.text?.endsWith('.'),
      `${id} third choice journals a whole sentence: ${s.journal[0]?.text}`);
  }
  /* The landlord middle option is a real rent on the record. */
  const s = adult();
  const sc = pickCuratedLifeScene(s, 'ad_landlord');
  sc.choices[2].effect(s);
  assert.equal(s.housing.monthlyRent, Math.round(900 * 1.12));
  assert.equal(s.journal[0].text,
    'You offered a longer lease at 1,008 GBP/month; the landlord got certainty, and so did you.');
  console.log('curated scenes: 17 lifted scenes build and run with three choices');
}

/* ---- contextual frames: truthful kinds, caps, exemptions ---- */
{
  const ev = { id: 'ev_test_frame', category: 'family', gates: {} };
  const scene = {
    text: 'Your mother calls you on a quiet evening and asks about Sunday.',
    choices: [{ label: 'Go' }, { label: 'Stay' }],
  };
  assert.equal(FRAME_KIND_COUNT, 18); /* weak10 repin: jobless-record + credit-record frames */

  /* Abroad closes the scene and names the recorded home country. */
  const abroad = setup('sau');
  abroad.homeCountry = 'egy';
  const f1 = contextualFrameForScene(abroad, ev, scene, []);
  assert(f1 && f1.kind === 'abroad' && f1.position === 'closing');
  assert([
    'Home is still Egypt, and moments like this are the ones that make the distance feel real.',
    'Whatever you decide, it will be decided far from Egypt, where this would once have been settled around a table.',
  ].includes(f1.line), `abroad frame is a whole true sentence: ${f1.line}`);

  /* Era opens the scene in a year with no quick messages. */
  const old = setup();
  old.year = 1975;
  const f2 = contextualFrameForScene(old, ev, scene, []);
  assert(f2 && f2.kind === 'era' && f2.position === 'opening');
  assert([
    'There is no quick message to send in 1975; news like this travels by letter, landline, or in person.',
    'In 1975, word travels slowly, so when it reaches you, it matters.',
  ].includes(f2.line), `era frame is a whole true sentence: ${f2.line}`);

  /* Winter opens a northern scene, but not one already about winter. */
  const winter = setup();
  winter.month = 1;
  const f3 = contextualFrameForScene(winter, ev, scene, []);
  assert(f3 && f3.kind === 'winter' && f3.position === 'opening');
  assert(!contextualFrameForScene(winter, ev,
    { ...scene, text: 'Snow has closed the road and the cold is in every room.' }, []),
  'a scene already about winter gets no winter frame');

  /* Money tight against the rent, on a scene with a price in it. */
  const tight = setup();
  tight.money.cash = 500; tight.money.savings = 0;
  const priced = { ...scene, choices: [{ label: 'Pay 200 GBP' }, { label: 'Refuse' }] };
  const f4 = contextualFrameForScene(tight, ev, priced, []);
  assert(f4 && f4.kind === 'money-tight' && f4.position === 'closing');
  assert([
    'Money is tight enough right now that even a small amount is a real decision.',
    'With the rent what it is and savings what they are, there is no such thing as a small amount right now.',
  ].includes(f4.line), `money frame is a whole true sentence: ${f4.line}`);

  /* Age closes the scene at 70, and youth at 15. */
  const seventy = setup('gbr', 70);
  const f5 = contextualFrameForScene(seventy, ev, scene, []);
  assert(f5 && f5.kind === 'age-old');
  assert(f5.line.includes('70'), `age frame names the recorded age: ${f5.line}`);
  const fifteen = setup('gbr', 15);
  const f6 = contextualFrameForScene(fifteen, ev, scene, []);
  assert(f6 && f6.kind === 'age-young');
  assert(f6.line.includes('15'), `youth frame names the recorded age: ${f6.line}`);

  /* Caps: density first, then the same kind inside its window. */
  abroad.eventHistory = [{ frameKey: 'winter:0' }];
  assert(!contextualFrameForScene(abroad, ev, scene, []),
    'no frame while one is still in the last resolved scenes');
  abroad.eventHistory = [
    { frameKey: 'abroad:0' },
    ...Array.from({ length: FRAME_DENSITY_WINDOW }, () => ({ category: 'life' })),
  ];
  const substituted = contextualFrameForScene(abroad, ev, scene, []);
  assert(substituted && substituted.kind === 'heat',
    'the same kind of frame does not return inside its window; the next true kind frames instead');
  abroad.eventHistory = [
    { frameKey: 'abroad:0' },
    ...Array.from({ length: FRAME_KIND_WINDOW }, () => ({ category: 'life' })),
  ];
  assert(contextualFrameForScene(abroad, ev, scene, []),
    'the frame returns after its window');

  /* Causal chains and emergencies are never framed. */
  const causal = { id: 'ev_test_chain', category: 'family', gates: { afterEvent: 'ev_test_frame' } };
  abroad.eventHistory = [];
  assert(!contextualFrameForScene(abroad, causal, scene, []),
    'a recorded consequence is never framed');
  assert(!contextualFrameForScene(abroad, ev,
    { ...scene, text: 'Your mother calls from the hospital and asks you to come.' }, []),
  'an emergency scene gets no frame');
  console.log(`contextual frames: abroad/era/winter/money/age kinds, density ${FRAME_DENSITY_WINDOW}, kind window ${FRAME_KIND_WINDOW}, causal and emergency exempt`);
}

/* ---- frame through the engine: appended once, recorded on resolve ---- */
{
  const s = setup('sau');
  s.homeCountry = 'egy';
  const friend = add(s, 'friend', 39, s.relations.friendIds);
  friend.traits = {
    warmth: 55, pride: 52, materialism: 50,
    traditionalism: 50, ambition: 50, reliability: 54,
  };
  const sc = R(s, { eventId: 'ev_friend_asks_loan', eventBuildRngState: s.rngState });
  assert(sc, 'friend loan scene restores abroad');
  assert(sc.frameKey && sc.frameKey.startsWith('abroad:'),
    `the abroad frame is stamped on the scene: ${sc.frameKey}`);
  assert(sc.text.endsWith('make the distance feel real.')
    || sc.text.endsWith('settled around a table.'),
  `the frame closes the scene text: ${sc.text}`);
  sc.choices[1].effect(s);
  const rec = s.eventHistory[s.eventHistory.length - 1];
  assert.equal(rec.frameKey, sc.frameKey,
    'the resolution record carries the frame key the caps read');
  console.log('engine frame: appended once, stamped, recorded on resolution');
}

console.log('weak3-a choice/text pass');
