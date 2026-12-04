// v531: every disabled money choice on the family scenes names the shortfall with its amount, and mentions savings only when they cover it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buildFamilyBackingScene, buildParentCareSupportScene, buildGrownChildGiftScene, buildNpcFamilyTransitionScene } from '../src/systems/soulEngine.js';
const mk = (cash, savings) => { const S = createNewLifeState({ country: 'usa', seed: 2 }); ensureExtendedState(S); S.money.cash = cash; S.money.savings = savings; return S; };
const mom = S => S.people[S.relations.motherId];
const scenes = {
  backing: S => buildFamilyBackingScene(S, { personId: mom(S).id, amount: 800, country: 'usa', year: S.year, purpose: 'a deposit' }),
  care: S => buildParentCareSupportScene(S, { key: 'care_f', personId: mom(S).id, amount: 800, country: 'usa', year: S.year }),
  transition: S => buildNpcFamilyTransitionScene(S, { kind: 'leavehome', personId: mom(S).id, amount: 800, country: 'usa', year: S.year, dest: 'Fixture', reason: 'work' })
};
for (const [name, build] of Object.entries(scenes)) {
  let S = mk(300, 5000), ch = build(S).choices[0];
  assert.equal(ch.available(S), false, name);
  let why = ch.lockReason(S);
  assert.match(why, /300 USD in cash/, name); assert.match(why, /800 USD/, name); assert.match(why, /500 USD short/, name); assert.match(why, /savings cover it/i, name);
  S = mk(300, 100); ch = build(S).choices[0]; why = ch.lockReason(S);
  assert.match(why, /500 USD short/, name); assert.doesNotMatch(why, /savings/i, name + ': savings that do not cover it are not offered');
  S = mk(900, 0); assert.equal(build(S).choices[0].available(S), true, name);
}
{ /* the half gift names its own (smaller) shortfall */
  const S = mk(300, 5000), ch = scenes.backing(S).choices[1];
  assert.equal(ch.available(S), false); assert.match(ch.lockReason(S), /400 USD in cash|300 USD in cash/); assert.match(ch.lockReason(S), /400 USD/); assert.match(ch.lockReason(S), /100 USD short/);
}
{ /* a grown child's gift is disabled when the child no longer has it */
  const S = mk(1000, 0), p = mom(S); S.relations.childIds.push(p.id); p.role = 'child'; p.relationLabel = 'Daughter'; p.age = 24; S.player.age = 56; p.career.savingsLocal = 10;
  const sc = buildGrownChildGiftScene(S, { key: 'gift_f', personId: p.id, amount: 300, country: 'usa', year: S.year });
  assert.equal(sc.choices[0].available(S), false);
  assert.match(sc.choices[0].lockReason(S), /no longer has 300 USD in savings to give/);
}
console.log('v531 ok');
