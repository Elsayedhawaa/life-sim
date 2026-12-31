/* Weak2-B: choice depth and text (2026-12-20).
   141 everyday/family scenes and 12 story-library scenes lifted from
   binary to three real tradeoffs (audit: 362 of 767 labelled blocks
   at most 2 choices, avg 2.55 -> 213, avg 2.75; four everyday lifts
   were nested-label false positives the audit already counted as
   three). NPC voice from traits and relationship history, opening
   repetition cap, journal fallback rotation. Whole-sentence and
   exact-count assertions, per house rule. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  getRandomLifeEventById as G, eventGatePasses as P,
  restoreRandomLifeScene as R,
} from '../src/systems/eventEngine.js';
import {
  npcVoiceForScene, textOpeningBlock, sceneTextSignature,
  fallbackJournalLine, SCENE_VOICE_PATTERN_COUNT,
  TEXT_OPENING_WINDOW,
} from '../src/systems/choiceDepth.js';
import { EVENTS_EVERYDAY_FAMILY } from '../src/data/eventsEverydayFamily.js';
import { collectExtendedLifeScenes } from '../src/systems/storyLibrary.js';

function setup(country = 'gbr') {
  const s = createNewLifeState({ country, seed: 1912 });
  ensureExtendedState(s);
  s.player.age = 40; s.year = 2040; s.month = 6; s.turn = 240;
  s.pacing = 'monthly';
  s.money.cash = 500000; s.money.savings = 100000;
  s.career.employed = true;
  s.career.job = { employer: 'Acme', title: 'Senior', track: 't', level: 2, performance: 50 };
  s.housing.mode = 'rent'; s.housing.monthlyRent = 900; s.housing.currentHomeName = 'Flat 9';
  return s;
}
const add = (s, role, age, list, traits) => {
  const p = createPerson(s, {
    role, age, nationality: s.country, residenceCountry: s.country,
    ...(traits ? { traits } : {}),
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

/* ---- the lift, counted by building every everyday scene ---- */
{
  const dist = {};
  let built = 0;
  for (const ev of EVENTS_EVERYDAY_FAMILY) {
    const s = setup();
    const ctx = fullCast(s);
    const sc = ev.build(s, ctx);
    if (!sc) { dist.null = (dist.null || 0) + 1; continue; }
    built++;
    dist[sc.choices.length] = (dist[sc.choices.length] || 0) + 1;
    /* Every scene's last choice runs without error on a fresh life. */
    const s2 = setup();
    const sc2 = ev.build(s2, fullCast(s2));
    sc2.choices[sc2.choices.length - 1].effect(s2);
  }
  assert.equal(EVENTS_EVERYDAY_FAMILY.length, 283);
  assert.equal(built, 281);
  assert.equal(dist[3], 281, /* weak3 repin (Elsayed 2026-12-20): everyday binary 95->0 */ `three-choice everyday scenes: ${JSON.stringify(dist)}`);
  assert.equal(dist[2] || 0, 0, `two-choice everyday scenes left: ${JSON.stringify(dist)}`);
  assert.equal(dist[1] || 0, 0, `one-choice everyday scenes left: ${JSON.stringify(dist)}`);
  console.log(`everyday scenes built: ${built}, choices distribution ${JSON.stringify(dist)}`);
}

/* ---- a lifted scene: the middle option moves cash, memory, journal ---- */
{
  const s = setup();
  const friend = add(s, 'friend', 39, s.relations.friendIds,
    { warmth: 55, pride: 52, materialism: 50, traditionalism: 50, ambition: 50, reliability: 54 });
  const sc = R(s, { eventId: 'ev_friend_asks_loan', eventBuildRngState: s.rngState });
  assert(sc, 'friend loan scene restores');
  assert.equal(sc.choices.length, 3);
  assert.equal(sc.choices[2].label, 'Lend half now and help them ask the landlord for time');
  const cashBefore = s.money.cash;
  const s2 = setup();
  add(s2, 'friend', 39, s2.relations.friendIds);
  const sc2 = R(s2, { eventId: 'ev_friend_asks_loan', eventBuildRngState: s2.rngState });
  const before2 = s2.money.cash;
  sc2.choices[0].effect(s2);
  const fullAsk = before2 - s2.money.cash;
  sc.choices[2].effect(s);
  assert.equal(cashBefore - s.money.cash, Math.round(fullAsk / 2),
    'lending half moves exactly half the full ask');
  assert(friend.rel.memories.some((m) => m.kind === 'helped_money'
    && m.summary === 'Lent half the rent money and helped ask the landlord for time.'),
    'the half loan is remembered in those words');
  assert.equal(s.journal[0].text,
    `${friend.firstName} asked to borrow money for rent; you lent half and helped him ask the landlord for time.`);
  const rec = s.eventHistory[s.eventHistory.length - 1];
  assert.equal(rec.choiceIndex, 2);
  assert.equal(rec.choiceLabel, 'Lend half now and help them ask the landlord for time');
  /* A half loan is still a loan: the repayment follow-up accepts it. */
  const repaid = G('ev_friend_loan_repaid');
  assert.deepEqual(repaid.gates.afterChoices, [0, 2]);
  const sibFollow = G('ev_family_sib_money_never_back');
  assert.deepEqual(sibFollow.gates.afterChoices, [0, 2]);
  console.log('half loan: cash, memory, journal and follow-up all carry the middle choice');
}

/* ---- the party follow-up only follows a party that happened ---- */
{
  const s = setup();
  fullCast(s);
  const follow = G('ev_child_teen_party_followup');
  assert.deepEqual(follow.gates.afterChoices, [0, 2]);
  const at = s.year * 12 + s.month - 4;
  const outcome = (choiceIndex) => {
    s.eventOutcomes = {
      ev_child_teen_party: {
        eventId: 'ev_child_teen_party', choiceIndex,
        year: Math.floor((at - 1) / 12), month: ((at - 1) % 12) + 1, participants: {},
      },
    };
    s.eventFiredTurns = {
      ev_child_teen_party: { turn: s.turn - 4, year: Math.floor((at - 1) / 12), month: ((at - 1) % 12) + 1 },
    };
  };
  outcome(1);
  assert(!P(follow, s), 'saying no to the party brings no morning-after scene');
  outcome(2);
  assert(P(follow, s), 'collecting them at eleven still brings the morning-after scene');
  console.log('teen party follow-up: gated to the choices where the party happened');
}

/* ---- story-library lifts build with three choices ---- */
{
  const s = setup();
  s.player.age = 7;
  s.education.stage = 'primary';
  fullCast(s);
  const scenes = {};
  collectExtendedLifeScenes(s, (key, build) => { scenes[key] = build; });
  const gate = scenes.st_first_school_gate();
  assert.equal(gate.choices.length, 3);
  assert.equal(gate.choices[2].label, 'Find one child who looks as nervous as you (+Charisma)');
  gate.choices[2].effect(s);
  assert.equal(s.journal[0].text,
    'On your first morning at school you found one child who looked as nervous as you, and neither of you faced the courtyard alone.');
  const wallet = scenes.st_lost_wallet_bakery();
  assert.equal(wallet.choices.length, 3);
  assert.equal(wallet.choices[2].label, 'Hand it to the baker and ask him to pass it on (+Integrity)');
  console.log('story library: lifted childhood scenes build and run with three choices');
}

/* ---- NPC voice: traits speak, history colours, plain stays silent ---- */
{
  const loanScene = (traits, rel = {}) => {
    const s = setup();
    const friend = add(s, 'friend', 39, s.relations.friendIds, traits);
    Object.assign(friend.rel, rel);
    const sc = R(s, { eventId: 'ev_friend_asks_loan', eventBuildRngState: s.rngState });
    return { s, friend, sc };
  };
  const proud = { warmth: 50, pride: 90, materialism: 50, traditionalism: 50, ambition: 50, reliability: 50 };

  const neutral = loanScene(proud);
  assert(neutral.sc.text.endsWith(
    `${neutral.friend.firstName} adds, "I would rather manage alone than be pitied."`),
    `proud voice, neutral stance: ${neutral.sc.text}`);
  assert.equal(neutral.sc.voiceKey, 'proud:1');

  const guarded = loanScene(proud, { resentment: 50, trust: 30 });
  /* weak33b journal-ID decoupling repin 2026-12-31: journal entries
     no longer consume shared S.seq, seeded person ids/choices move;
     the guarded proud voice variant for this seeded friend is now
     the measured line below (was "I am saying this once, plainly.
     Do not make me beg for an answer."). */
  assert(guarded.sc.text.endsWith(
    `${guarded.friend.firstName} chooses each word, as if expecting to be let down: "Do not make me regret saying it out loud."`),
    `proud voice, guarded stance: ${guarded.sc.text}`);

  const warm = loanScene(
    { warmth: 92, pride: 40, materialism: 40, traditionalism: 50, ambition: 40, reliability: 50 },
    { affection: 85, trust: 80, resentment: 0 });
  /* weak33b journal-ID decoupling repin 2026-12-31: journal entries
     no longer consume shared S.seq, seeded person ids/choices move;
     the warm close voice variant for this seeded friend is now the
     measured line below (was "We can sort this out if we say it
     plainly."). */
  assert(warm.sc.text.endsWith(
    `${warm.friend.firstName} does not dress it up with you: "Just be honest with me. That is enough."`),
    `warm voice, close stance: ${warm.sc.text}`);

  const plain = loanScene(
    { warmth: 55, pride: 52, materialism: 50, traditionalism: 50, ambition: 50, reliability: 54 });
  assert(!plain.sc.voiceKey, 'a person near the middle on every trait gets no appended line');
  assert(!plain.sc.text.includes('adds,'), 'plain scene text is left exactly as authored');

  /* Caps: the same person, the same clause, and voice density. */
  const ev = G('ev_friend_asks_loan');
  const cast = [{ role: 'friend', person: neutral.friend }];
  const raw = ev.build(neutral.s, { friend: neutral.friend });
  neutral.s.eventHistory = [{ voiceKey: 'warm:0', voicePersonId: 'someone_else' }];
  assert(!npcVoiceForScene(neutral.s, ev, raw, cast),
    'no voice line while one is still in the last resolved scenes');
  neutral.s.eventHistory = [
    { voiceKey: 'warm:0', voicePersonId: 'someone_else' },
    { category: 'life' }, { category: 'money' }, { category: 'life' },
  ];
  assert(npcVoiceForScene(neutral.s, ev, raw, cast),
    'voice returns once the density window has passed');
  neutral.s.eventHistory = [
    { voiceKey: 'proud:0', voicePersonId: neutral.friend.id },
    { category: 'life' }, { category: 'money' }, { category: 'life' },
  ];
  assert(!npcVoiceForScene(neutral.s, ev, raw, cast),
    'the same person does not speak in appended lines scene after scene');

  /* A scene that already quotes dialogue, and an emergency, stay clean. */
  const quoted = { ...raw, text: `${raw.text} "Please," ${neutral.friend.firstName} says.` };
  neutral.s.eventHistory = [];
  assert(!npcVoiceForScene(neutral.s, ev, quoted, cast),
    'a scene with quoted dialogue gets no second voice');
  const emergency = {
    ...raw,
    text: `${neutral.friend.firstName} calls you from the hospital and asks for help with money.`,
  };
  assert(!npcVoiceForScene(neutral.s, ev, emergency, cast),
    'an emergency scene gets no trait line');
  assert.equal(SCENE_VOICE_PATTERN_COUNT, 30);
  console.log('npc voice: trait, stance, silence for plain, density/person/clause caps');
}

/* ---- opening repetition cap ---- */
{
  const s = setup();
  const scene = { text: 'Your mother calls you on a quiet evening and asks about Sunday.' };
  assert.equal(sceneTextSignature(scene), 'your mother calls you on a quiet evening');
  const ev = { id: 'ev_test_opening', category: 'family', gates: {} };
  assert(!textOpeningBlock(s, ev, scene), 'a fresh opening is not blocked');
  s.eventHistory = [{ textSig: 'your mother calls you on a quiet evening' }];
  assert(textOpeningBlock(s, ev, scene)?.startsWith('text opening repeat:'),
    'the same opening inside the window sits out');
  const causal = { id: 'ev_test_chain', category: 'family', gates: { afterEvent: 'ev_test_opening' } };
  assert(!textOpeningBlock(s, causal, scene),
    'a recorded consequence is never opening-blocked');
  s.eventHistory = [
    { textSig: 'your mother calls you on a quiet evening' },
    ...Array.from({ length: TEXT_OPENING_WINDOW }, () => ({ category: 'life' })),
  ];
  assert(!textOpeningBlock(s, ev, scene), 'the opening returns after the window');
  console.log(`text opening cap: window ${TEXT_OPENING_WINDOW}, causal exempt`);
}

/* ---- journal fallback rotation ---- */
{
  const s = setup();
  const scene = { title: 'A Talk', eventId: 'ev_test_talk' };
  const first = fallbackJournalLine(s, scene, 'Listen properly', 'Amira');
  const shapes = [
    'Amira asked, and you decided: Listen properly.',
    'You chose: Listen properly. Amira heard the answer from you directly.',
    'A Talk came to a decision: Listen properly.',
    'When Amira put it to you, your answer was clear: Listen properly.',
  ];
  assert.equal(first.line, shapes[first.shape]);
  s.eventHistory = [{ journalShape: first.shape }];
  const second = fallbackJournalLine(s, scene, 'Listen properly', 'Amira');
  assert.notEqual(second.shape, first.shape, 'the fallback shape does not repeat back to back');
  assert.equal(second.line, shapes[second.shape]);
  const noWho = fallbackJournalLine(s, scene, 'Walk away.', null);
  assert(!noWho.line.endsWith('..'), 'a label with its own full stop is not doubled');
  console.log('journal fallback: four whole-sentence shapes, no immediate repeat');
}

console.log('weak2-b choice/text pass');
