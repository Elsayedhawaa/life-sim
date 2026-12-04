import assert from 'node:assert/strict';
/* v223 (skip item 1) - THE SKIP ANSWERS ONLY A CARD WITH EXACTLY ONE CHOICE. Before each skipped month the fast-forward
   answered any world-category card itself, taking choice 0: over 28 skipped months the March 2020 Covid card was
   answered unseen, "Carry on: I will ride this out", while its second choice ("Tighten the belt", which costs
   happiness) was never offered. The button's title promises it "stops at the first event that needs you". Now the
   skip answers a card only when it has exactly one choice and that choice is a carry-on label; a card with two or
   more choices stops the skip with nothing taken. The cards below arrive the way real ones do: on the scene queue,
   opened by the month the skip runs. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { fastForwardTurns } = await import('../src/core/gameLoop.js');
const fresh = () => {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 36; S.people.player.age = 36; S.money.cash = 500000; S.money.savings = 0;
  return S;
};
const card = (choices, category = 'world') => ({ key: 'k1', baseId: 'b1', category, title: 'T', text: 'x', choices });
let taken = [];
const choice = (label, mark) => ({ label, effect: () => { taken.push(mark); } });

{ // a single-choice carry-on card is still answered for him, world or not
  for (const [category, label] of [['world', 'Carry on: I will ride this out'], ['life', 'Understood'], ['money', 'Got it']]) {
    const S = fresh(); taken = [];
    const c = card([choice(label, `${category}:${label}`)], category);
    S.sceneQueue.push(c);
    const r = fastForwardTurns(S, 3);
    assert.ok(S.activeScene !== c && r.stepsRun >= 1, `${category} "${label}" was acknowledged and the months ran`);
    assert.deepEqual(taken, [`${category}:${label}`], 'choice 0 ran for the acknowledgement card');
  }
}
{ // a world card with two choices stops the skip, nothing taken - the Covid card's shape
  const S = fresh(); taken = [];
  const covid = card([choice('Carry on: I will ride this out', 'ride'), choice('Tighten the belt while this lasts', 'tighten')]);
  S.sceneQueue.push(covid);
  const r = fastForwardTurns(S, 12);
  assert.ok(S.activeScene === covid && r.pausedForScene, 'the skip stopped at the card and left it up');
  assert.deepEqual(taken, [], 'no choice was taken for him');
}
{ // three choices, the first a carry-on label: still stops
  const S = fresh(); taken = [];
  const c3 = card([choice('Carry on', 'a'), choice('B', 'b'), choice('C', 'c')]);
  S.sceneQueue.push(c3);
  fastForwardTurns(S, 12);
  assert.ok(S.activeScene === c3, 'the card is still up');
  assert.deepEqual(taken, []);
}
{ // a single choice that is not an acknowledgement stops too
  const S = fresh(); taken = [];
  const c1 = card([choice('Sign the paper', 'sign')], 'money');
  S.sceneQueue.push(c1);
  fastForwardTurns(S, 12);
  assert.ok(S.activeScene === c1, 'the card is still up');
  assert.deepEqual(taken, []);
}
console.log('Passed v223 skip answers only single-choice cards');
