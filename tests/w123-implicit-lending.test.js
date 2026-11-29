// W123: chains must not assert a choice the player never made, and a
// narrated loan must be a recorded cash outflow the sequels read back.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx, eventGatePasses } from '../src/systems/eventEngine.js';

const ev = (id) => ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === id);
const evAsk = ev('ev_friend_borrows_disappears');
const evVanish = ev('ev_friend_borrows_disappears_l1');
const evResurface = ev('ev_friend_disappears_resurface');
const evResurfaceL2 = ev('ev_friend_disappears_resurface_l2');
const evBorrowCar = ev('ev_friend_borrow_car');
const evCrash = ev('ev_friend_crashes_car');
const evCrashL2 = ev('ev_friend_crashes_car_l2');
assert.ok(evAsk && evVanish && evResurface && evResurfaceL2 && evBorrowCar && evCrash && evCrashL2);

function life(seed) {
  const s = createNewLifeState({ country: 'gbr', seed });
  ensureExtendedState(s);
  s.player.age = 35;
  s.money.cash = 1e7;
  s.cars = [{ name: 'Car' }];
  const f = createPerson(s, { firstName: 'Loanpal', role: 'friend', age: 34, nationality: 'gbr', residenceCountry: 'gbr' });
  s.people[f.id] = f; s.relations.friendIds.push(f.id);
  return { s, f };
}
const lendOutcome = (s, f, amount, monthsBack) => {
  const m0 = s.year * 12 + (s.month - 1) - monthsBack;
  return {
    eventId: 'ev_friend_borrows_disappears', year: Math.floor(m0 / 12), month: (m0 % 12) + 1,
    turn: 0, choiceIndex: 0, choiceLabel: 'Lend', participants: { friend: f.id }, cashDelta: -amount,
  };
};

/* 1. The ask scene: lending moves real money; refusing moves none. */
{
  const { s } = life(11);
  const sc = evAsk.build(s, resolveEventCtx(s, evAsk));
  const before = s.money.cash;
  sc.choices[0].effect(s);
  assert.ok(before - s.money.cash > 0, 'lending costs real cash');
  const { s: s2 } = life(11);
  const sc2 = evAsk.build(s2, resolveEventCtx(s2, evAsk));
  const before2 = s2.money.cash;
  sc2.choices[1].effect(s2);
  assert.equal(s2.money.cash, before2, 'refusing moves no money');
}

/* 2. The disappearance only follows a recorded, outstanding loan. */
{
  const { s, f } = life(3);
  assert.equal(eventGatePasses(evVanish, s), false, 'no outcome, no disappearance');
  s.eventOutcomes = { ev_friend_borrows_disappears: { ...lendOutcome(s, f, 0, 3), cashDelta: 0 } };
  assert.equal(eventGatePasses(evVanish, s), false, 'a zero-cashDelta (old save) grows no disappearance');
  s.eventOutcomes = { ev_friend_borrows_disappears: lendOutcome(s, f, 4321, 0) };
  assert.equal(eventGatePasses(evVanish, s), false, 'the promise month has not passed yet');
  s.eventOutcomes = { ev_friend_borrows_disappears: lendOutcome(s, f, 4321, 3) };
  assert.equal(eventGatePasses(evVanish, s), true, 'recorded outstanding loan opens the disappearance');
  s.eventOutcomes.ev_friend_borrows_disappears.choiceIndex = 1;
  assert.equal(eventGatePasses(evVanish, s), false, 'a refusal grows no disappearance');
}

/* 3. Write-off settles and blocks the resurface; keeping the debt leaves it open. */
{
  const { s, f } = life(5);
  s.eventOutcomes = { ev_friend_borrows_disappears: lendOutcome(s, f, 4321, 3) };
  const sc = evVanish.build(s, resolveEventCtx(s, evVanish));
  assert.ok(sc.text.includes('4,321'), 'the disappearance names the RECORDED amount');
  sc.choices[0].effect(s);
  assert.equal(s.loanSettlements?.ev_friend_borrows_disappears?.how, 'written_off');
  s.eventOutcomes.ev_friend_borrows_disappears_l1 = { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 0, choiceLabel: 'x', participants: { friend: f.id }, cashDelta: 0 };
  assert.equal(eventGatePasses(evResurface, s), false, 'a written-off debt never resurfaces');
}
{
  const { s, f } = life(5);
  s.eventOutcomes = { ev_friend_borrows_disappears: lendOutcome(s, f, 4321, 9) };
  const sc = evVanish.build(s, resolveEventCtx(s, evVanish));
  sc.choices[1].effect(s);
  assert.equal(s.loanSettlements, undefined, 'keeping the debt does not settle');
  s.eventOutcomes.ev_friend_borrows_disappears_l1 = { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 1, choiceLabel: 'x', participants: { friend: f.id }, cashDelta: 0 };
  assert.equal(eventGatePasses(evResurface, s), true, 'an outstanding debt can resurface');
}

/* 4. The resurface repays the RECORDED amount and settles on every choice. */
{
  const { s, f } = life(7);
  s.eventOutcomes = {
    ev_friend_borrows_disappears: lendOutcome(s, f, 4321, 9),
    ev_friend_borrows_disappears_l1: { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 1, choiceLabel: 'x', participants: { friend: f.id }, cashDelta: 0 },
  };
  const sc = evResurface.build(s, resolveEventCtx(s, evResurface));
  assert.ok(sc.text.includes('4,321'), 'the resurface names the RECORDED amount');
  const markers = ['repaid', 'forgiven', 'repaid_too_late'];
  for (let i = 0; i < 3; i++) {
    const { s: t, f: tf } = life(7 + i);
    t.eventOutcomes = {
      ev_friend_borrows_disappears: lendOutcome(t, tf, 4321, 9),
      ev_friend_borrows_disappears_l1: { year: t.year - 1, month: t.month, turn: 0, choiceIndex: 1, choiceLabel: 'x', participants: { friend: tf.id }, cashDelta: 0 },
    };
    const scT = evResurface.build(t, resolveEventCtx(t, evResurface));
    const before = t.money.cash;
    scT.choices[i].effect(t);
    if (i === 1) assert.equal(t.money.cash, before, 'refusing the repayment moves no money');
    else assert.equal(t.money.cash - before, 4321, `choice ${i} repays the recorded amount`);
    assert.equal(t.loanSettlements?.ev_friend_borrows_disappears?.how, markers[i]);
  }
}

/* 5. resurface_l2 only follows reconciliation, never "friendship is over". */
{
  const { s, f } = life(9);
  s.eventOutcomes = { ev_friend_disappears_resurface: { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 2, choiceLabel: 'too late', participants: { friend: f.id }, cashDelta: 4321 } };
  assert.equal(eventGatePasses(evResurfaceL2, s), false, 'friendship-over grows no needs-work follow-up');
  s.eventOutcomes.ev_friend_disappears_resurface.choiceIndex = 0;
  assert.equal(eventGatePasses(evResurfaceL2, s), true, 'forgiveness can grow the needs-work follow-up');
}

/* 6. The car chain: no crash after "I drove them myself"; no bill after "they paid". */
{
  const { s, f } = life(13);
  s.eventOutcomes = { ev_friend_borrow_car: { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 1, choiceLabel: 'drive them', participants: { friend: f.id }, cashDelta: 0 } };
  assert.equal(eventGatePasses(evCrash, s), false, 'driving them yourself grows no scratch');
  s.eventOutcomes.ev_friend_borrow_car.choiceIndex = 0;
  assert.equal(eventGatePasses(evCrash, s), true, 'lending the car can grow the scratch');
  s.eventOutcomes.ev_friend_crashes_car = { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 1, choiceLabel: 'they paid', participants: { friend: f.id }, cashDelta: 800 };
  assert.equal(eventGatePasses(evCrashL2, s), false, 'a paid repair grows no second bill');
  s.eventOutcomes.ev_friend_crashes_car.choiceIndex = 0;
  assert.equal(eventGatePasses(evCrashL2, s), true, 'a forgiven scratch can grow the bill');
}

console.log('PASS w123-implicit-lending');
