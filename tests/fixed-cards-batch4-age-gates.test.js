import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { getRandomLifeEventById, resolveEventCtx, eventGatePasses } from '../src/systems/eventEngine.js';

/* ITEM 6, FIXED CARDS: a card whose words are fixed while the record moves underneath it.
   ev_child_first_word said "your youngest has been babbling for weeks... out comes a real word", and its gate asked
   for the "youngChild" role, which reaches to eight. So a five-year-old who has been talking for years could be
   handed a first word. The gate now reads the child's own age, the shape ev_money_baby_costs already uses. */

function withChild(age) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1986, seed: 7 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 40; S.money.cash = 50000; S.money.savings = 20000;
  S.career.employed = true;
  S.career.job = { employer: 'Delta Bank', title: 'Clerk', weeklyHours: 40, monthsAtFirm: 60, performance: 70, workMode: 'normal' };
  const k = createPerson(S, { role: 'child', age, firstName: 'Omar' });
  k.residenceCountry = 'egy'; S.people[k.id] = k; S.relations.childIds = [k.id];
  return S;
}
const ev = getRandomLifeEventById('ev_child_first_word');
const passes = (age) => eventGatePasses(ev, withChild(age), { ignoreHistory: true });

assert.equal(passes(0), true, 'a baby of 0 can say a first word');
assert.equal(passes(1), true, 'and so can a one-year-old');
assert.equal(passes(2), true, 'and a two-year-old');
assert.equal(passes(5), false, 'a five-year-old has been talking for years: no first word card');
assert.equal(passes(9), false, 'nor for a nine-year-old');
assert.equal(passes(19), false, 'nor for a grown child');

/* The card still builds where it is allowed, so the gate narrows it rather than cutting it. */
const S1 = withChild(1);
const sc = ev.build(S1, resolveEventCtx(S1, ev));
assert.ok(sc && sc.text, 'the card still builds for a baby');
assert.match(sc.text, /babbling/, 'and still says what it always said');

/* THE WASHING-MACHINE CARD IS CUT BY NAME (main's call, 12 Dec 2026). It asserted a possession the record does not
   hold. This assertion is here so a later slice cannot quietly put it back without a gate on owning one. */
assert.ok(!getRandomLifeEventById('ev_money_washing_machine'), 'the washing-machine card is cut, not gated on tone');

/* THE EID CARD ALREADY ASKS THE RIGHT QUESTION. It names the family home, the mother cooking and the elders handing
   out money, and it carries the religion check the other Ramadan and Eid cards carry - a Christian player in Cairo
   does not get an Eid card. Its requiredPeople rule already refuses when the parents are gone. */
{
  const { eidMonth } = await import('../src/data/ramadanDates.js');
  const eid = getRandomLifeEventById('ev_family_eid_gathering');
  const S = withChild(1);
  S.player.religion = 'christian';
  S.pacing = 'yearly';
  assert.equal(eid.build(S, resolveEventCtx(S, eid)), null, 'a non-Muslim player gets no Eid card');
  S.player.religion = 'muslim';
  S.month = eidMonth(S.year) || S.month;
  const card = eid.build(S, resolveEventCtx(S, eid));
  assert.ok(card && card.text, 'a Muslim player with living parents still gets it');
}

console.log('Fixed cards: the first-word card is gated on the child being 0 to 2, still builds for a baby, and no longer fires for a five-year-old');
