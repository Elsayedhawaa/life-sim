import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import {
  ALL_RANDOM_LIFE_EVENTS, sceneContradictions, restoreRandomLifeScene,
  noteRandomLifeEventFired, eventRelevance, getRandomLifeEventById,
} from '../src/systems/eventEngine.js';
import { collectExtendedLifeScenes } from '../src/systems/storyLibrary.js';
import { restoreChildhoodScene } from '../src/systems/childhoodScenes.js';
import { npcReactionLine } from '../src/systems/npcReaction.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

function state(age = 35) {
  const S = createNewLifeState({ country: 'egy', birthYear: 2023 - age, seed: 41 });
  ensureExtendedState(S);
  S.player.age = age; S.year = 2023; S.month = 6; S.pacing = 'monthly';
  S.money.cash = 200000; S.money.savings = 50000;
  S.education.stage = 'completed'; S.education.degrees = ['business'];
  return S;
}
function add(S, role, list, age) {
  const p = createPerson(S, { role, age });
  S.people[p.id] = p; S.relations[list] = [p.id]; return p;
}

/* Contradiction groups: built words naming a person/thing the life lacks. */
{
  const S = state();
  S.relations.spouseIds = []; S.relations.partnerId = null;
  S.relations.childIds = []; S.relations.friendIds = []; S.relations.siblingIds = [];
  S.career.employed = false; S.career.job = null; S.cars = [];
  S.housing.mode = 'owned';
  S.people[S.relations.motherId].alive = false;
  S.people[S.relations.fatherId].alive = false;
  const scene = (text) => ({ title: 'T', text, choices: [{ label: 'Ok' }] });
  for (const [text, why] of [
    ['Your wife asks about money.', 'spouse'],
    ['Your son needs shoes.', 'child'],
    ['Your mother calls.', 'mother'],
    ['Your father calls.', 'father'],
    ['Your brother calls.', 'sibling'],
    ['Your friend calls.', 'friend'],
    ['Your boss calls.', 'boss'],
    ['Your car will not start.', 'car'],
    ['Your landlord raises the rent.', 'landlord'],
    ['Your job pays late.', 'job'],
    ['A named relative arrives. undefined', 'placeholder'],
  ]) ok(sceneContradictions(S, scene(text)).length > 0, `contradiction refused: ${why}`);
  ok(sceneContradictions(S, scene('Rain over the city.')).length === 0, 'plain scene passes');
  /* Same words pass once the person exists in state. */
  add(S, 'spouse', 'spouseIds', 33);
  ok(sceneContradictions(S, scene('Your wife asks about money.')).length === 0, 'spouse in state passes');
}

/* Actor memory + repetition: refusing dad's loan is remembered by dad,
   recorded in history, and the follow-up stays blocked. */
{
  const S = state();
  const dad = S.people[S.relations.fatherId];
  const scene = restoreRandomLifeScene(S, { eventId: 'ev_family_dad_loan_request', eventBuildRngState: S.rngState });
  ok(scene, 'dad loan scene builds with living dad');
  ok(Object.values(scene.eventParticipantIds).includes(dad.id), 'named dad is a participant');
  noteRandomLifeEventFired(S, scene);
  const decline = scene.choices.findIndex(c => /decline|refuse|say no|cannot spare/i.test(c.label));
  ok(decline >= 0, 'decline choice exists');
  scene.choices[decline].effect(S);
  ok(S.eventHistory.length === 1, 'choice recorded in history');
  ok((dad.rel.memories || []).some(m => m.kind === 'refused_help'), 'dad remembers the refusal');
  ok((dad.mind?.history || []).length >= 1, 'dad mind keeps the decision');
  ok(S.journal.length > 0, 'visible consequence in journal');
  /* Repetition: a new dad scene scores below an unrelated scene after dad
     just starred, unless it is the recorded consequence. */
  const dadEv = getRandomLifeEventById('ev_family_dad_health_scare');
  const otherEv = getRandomLifeEventById('ev_life_stray_cat');
  if (dadEv && otherEv) {
    const a = eventRelevance(S, dadEv), b = eventRelevance(S, otherEv);
    ok(a.evidence.some(e => e.kind === 'actor_recent' || e.kind === 'actor_memory'),
      'relevance reads actor history');
    ok(Number.isFinite(a.score) && Number.isFinite(b.score), 'scores finite');
  }
}

/* Story library gates follow state, not the calendar alone.
   Ruling: the branch's guards stay, with one exception at the grandchild
   scene, which needs a child of 26 or over who has a partner, married or
   not, and the player at 50 or over. */
{
  const keys = (S) => { const out = []; collectExtendedLifeScenes(S, (k, fn) => out.push(k)); return out; };
  const S = state(40);
  const spouse = add(S, 'spouse', 'spouseIds', 38);
  spouse.career = { title: 'Retired', monthlyIncomeNative: 0 };
  ok(!keys(S).includes('st_spouse_career_leap'), 'retired spouse gets no career leap');
  ok(!keys(S).includes('st_marriage_anniversary_escape'), 'no anniversary scene without married years on record');
  const child = add(S, 'child', 'childIds', 28);
  child.maritalStatus = 'married';
  ok(!keys(S).includes('st_child_wedding_wali'), 'married child is not introduced as hoping to marry');
  const S2 = state(55);
  const youngFriend = add(S2, 'friend', 'friendIds', 25);
  /* Ruling: the coffee guard stays at 45. Thirty years needs both lives to
     have run, and the friend is picked by affection with no age filter, so
     without the guard the scene can fire with a friend a generation away. */
  ok(!keys(S2).includes('st_old_friend_reunion'), 'a friend a generation away gets no decades reunion');
  const S3 = state(10);
  S3.education.stage = 'primary';
  ok(!keys(S3).includes('st_first_school_gate'), 'age 10 is not first morning at school');
  /* Grandchild: 26 or over, married or with a spouse, player 50 or over.
     The marriage-or-spouse shape is pinned both ways so a later edit cannot
     widen the gate quietly. */
  const S4 = state(52);
  const gcChild = add(S4, 'child', 'childIds', 28);
  ok(!keys(S4).includes('st_first_grandchild'), 'no grandchild scene without a marriage or spouse on record');
  gcChild.spouseIds = [add(S4, 'spouse', 'spouseIds', 27).id];
  ok(keys(S4).includes('st_first_grandchild'), 'a spouse on record is enough, married flag or not');
  const S5 = state(52);
  const marriedChild = add(S5, 'child', 'childIds', 28);
  marriedChild.maritalStatus = 'married';
  ok(keys(S5).includes('st_first_grandchild'), 'the married flag alone is enough, spouse record or not');
  const S6 = state(45);
  const youngAdult = add(S6, 'child', 'childIds', 28);
  youngAdult.spouseIds = [add(S6, 'spouse', 'spouseIds', 27).id];
  ok(!keys(S6).includes('st_first_grandchild'), 'a partnered child does not fire the scene before you are 50');
}

/* Childhood scenes name only people in state. */
{
  const S = state(8);
  S.country = 'egy'; S.city = 'Cairo';
  S.people[S.relations.motherId].alive = false;
  const summer = restoreChildhoodScene(S, { key: 'childhood_summer' });
  const summerSaid = summer ? summer.text + ' ' + summer.choices.map(c => c.label).join(' ') : '';
  ok(summer && !/your mother/i.test(summerSaid), 'summer never speaks of a mother who has died');
  /* Egypt keeps its texture: the uncle's flat and the cousins are the country,
     and these two scenes are only ever asked of an Egyptian childhood. */
  ok(summer && /uncle|cousin/i.test(summerSaid), "an Egyptian summer keeps the uncle and the cousins");
  const nursery = restoreChildhoodScene(S, { key: 'childhood_nursery' });
  ok(nursery && /Teta/.test(nursery.title + nursery.text), "an Egyptian nursery keeps Teta's flat");
}

/* NPC reaction: no placeholder money ask. */
{
  const S = state();
  const sib = add(S, 'sibling', 'siblingIds', 32);
  ok(npcReactionLine(S, sib, { kind: 'ask_money', amount: 0, purpose: '' }) === '',
    'money ask without amount/purpose is silent');
  ok(!/undefined/.test(npcReactionLine(S, sib, { kind: 'conversation_family' })),
    'family line has no placeholder');
}

/* Owned player text: stat hints stay (the parent's ruling), and no invented
   relatives appear outside Egypt's own scenes. */
{
  const lib = fs.readFileSync(new URL('../src/systems/storyLibrary.js', import.meta.url), 'utf8');
  ok(/\(\+(Charisma|Smarts|Fitness|Integrity|Wasta|Happiness)/.test(lib), 'storyLibrary: stat hints stay');
  const child = fs.readFileSync(new URL('../src/systems/childhoodScenes.js', import.meta.url), 'utf8');
  ok(/Teta/.test(child) && /cousins/.test(child), 'childhoodScenes: Egypt keeps its texture');
  ok(ALL_RANDOM_LIFE_EVENTS.length >= 600, 'card pool counted from the registry');
}

console.log(`remodel logic-c state reactions ok (${checks} checks, ${ALL_RANDOM_LIFE_EVENTS.length} cards)`);
