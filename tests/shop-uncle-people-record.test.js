// The shop uncle is a person in the People tab, with memory and stake history.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx, sceneContradictions } from '../src/systems/eventEngine.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const byId = (id) => ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === id);
function life() {
  const S = createNewLifeState({ country: 'egy', seed: 7 });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2026; S.month = 3; S.money.cash = 1e7;
  return S;
}
const uncles = (S) => Object.values(S.people).filter((p) => p.role === 'uncle');

// Pitch -> he stands in People with name, age, relationship; invest is remembered.
{
  const S = life();
  const ev = byId('ev_family_uncle_investment');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  assert.equal(uncles(S).length, 1, 'one uncle record');
  const uncle = uncles(S)[0];
  assert.ok(sc.text.includes(`Your uncle ${uncle.firstName}`), 'scene names the record');
  assert.deepEqual(S.relations.extendedKinIds, [uncle.id], 'uncle listed once in extended kin');
  let html = renderPeopleTabHtml(S);
  assert.ok(html.includes(uncle.fullName), 'uncle visible in People tab');
  assert.ok(html.includes(`Age ${uncle.age}`), 'age shown');
  assert.ok(html.includes('Uncle · Egypt'), 'relationship shown');
  assert.equal(html.split(`id="person-${uncle.id}"`).length - 1, 1, 'exactly one card for him');

  const cashBefore = S.money.cash;
  sc.choices[0].effect(S);
  assert.ok(S.money.cash < cashBefore, 'stake left the wallet');
  assert.equal(S.extendedKin.shopUncle.personId, uncle.id, 'stake names him');
  assert.ok(S.extendedKin.shopUncle.amount > 0, 'stake amount recorded');
  assert.ok(uncle.rel.memories.some((m) => m.kind === 'helped_money' && /into his shop/.test(m.summary)), 'he remembers the investment');
  html = renderPeopleTabHtml(S);
  assert.ok(html.includes('into his shop in 2026'), 'stake line on his card');
  assert.ok(html.includes('still in the shop'), 'open stake said plainly');
  assert.ok(html.includes(`What ${uncle.firstName} remembers`), 'memory list on his card');

  // Rebuild + save/load round trip: same man, no duplicate, still listed.
  const sc2 = ev.build(S, resolveEventCtx(S, ev));
  assert.ok(sc2.text.includes(uncle.firstName), 'rebuild names the same uncle');
  const loaded = JSON.parse(JSON.stringify(S));
  ensureExtendedState(loaded);
  assert.equal(uncles(loaded).length, 1, 'load spawns no second uncle');
  assert.deepEqual(loaded.relations.extendedKinIds, [uncle.id], 'still listed after load');
  assert.ok(renderPeopleTabHtml(loaded).includes(uncle.fullName), 'visible after load');
}

// Refusal is remembered and read back in a later pitch.
{
  const S = life();
  const ev = byId('ev_family_uncle_investment');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  sc.choices[2].effect(S);
  const uncle = uncles(S)[0];
  assert.ok(uncle.rel.memories.some((m) => m.kind === 'refused_help' && /said no to his shop/.test(m.summary)), 'he remembers the no');
  assert.ok(renderPeopleTabHtml(S).includes(uncle.fullName), 'refused uncle still in People');
  const again = ev.build(S, resolveEventCtx(S, ev));
  assert.ok(again.text.includes('has not forgotten that you turned him down'), 'later pitch reads his memory');
  assert.equal(uncles(S).length, 1, 'still one uncle');
}

// Follow-up settles the stake on his record and in his memory.
{
  const S = life();
  const ev = byId('ev_family_uncle_investment');
  ev.build(S, resolveEventCtx(S, ev)).choices[0].effect(S);
  const uncle = uncles(S)[0];
  const amount = S.extendedKin.shopUncle.amount;
  S.eventOutcomes = { ev_family_uncle_investment: { cashDelta: -amount } };
  const l2 = byId('ev_family_uncle_investment_l2');
  const sc = l2.build(S, resolveEventCtx(S, l2));
  assert.ok(sc.text.includes(uncle.firstName), 'follow-up names the same man');
  sc.choices[sc.choices.length - 1].effect(S); // ride, or stand by him
  assert.ok(uncle.rel.memories.length >= 2, 'follow-up choice remembered');
  if (S.extendedKin.shopUncle.outcome) {
    assert.ok(renderPeopleTabHtml(S).includes(S.extendedKin.shopUncle.outcome), 'outcome on his card');
  }
}

// Old save: uncle in people + stake, no extendedKinIds field -> listed, not duplicated.
{
  const S = life();
  const uncle = createPerson(S, { firstName: 'Oldsave', age: 58, role: 'uncle', relationLabel: 'Your uncle' });
  S.people[uncle.id] = uncle;
  S.extendedKin = { shopUncle: { firstName: 'Oldsave', personId: uncle.id, amount: 5000, country: 'egy', investedYear: 2025, investedMonth: 1 } };
  delete S.relations.extendedKinIds;
  ensureExtendedState(S);
  assert.deepEqual(S.relations.extendedKinIds, [uncle.id], 'old-save uncle listed on load');
  assert.equal(uncles(S).length, 1, 'no duplicate from migration');
  assert.ok(renderPeopleTabHtml(S).includes('Oldsave'), 'old-save uncle visible');
}

// Pre-record stake (name only): the created man carries the recorded name.
{
  const S = life();
  S.extendedKin = { shopUncle: { firstName: 'Testuncle', investedYear: 2025, investedMonth: 1 } };
  const ev = byId('ev_family_uncle_investment');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  assert.ok(sc.text.includes('Your uncle Testuncle'), 'recorded name kept, not regenerated');
  assert.equal(uncles(S)[0].firstName, 'Testuncle', 'record carries the name');
}

// Guard: "your uncle" with no uncle, and with a dead uncle, is refused; dead uncle never respawns.
{
  const S = life();
  assert.ok(sceneContradictions(S, { title: 'x', text: 'Your uncle calls you.', choices: [] }).length, 'guard: uncle named, none in state');
  const ev = byId('ev_family_uncle_investment');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  assert.deepEqual(sceneContradictions(S, sc, ev), [], 'pitch clean with uncle on record');
  const uncle = uncles(S)[0];
  uncle.alive = false;
  assert.ok(sceneContradictions(S, { title: 'x', text: `Your uncle ${uncle.firstName} calls you.`, choices: [] }).length, 'guard: dead uncle named as living');
  ev.build(S, resolveEventCtx(S, ev));
  assert.equal(uncles(S).length, 1, 'dead uncle does not respawn a replacement');
}

console.log('PASS shop-uncle-people-record');
