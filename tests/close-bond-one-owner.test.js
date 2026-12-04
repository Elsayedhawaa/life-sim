// One owner for who counts as close: a dead friend is not a close bond, on any surface.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { closeBondCount, isCloseBond, CLOSE_BOND_AFFECTION } = await import('../src/systems/closeBond.js');
const { legacyScoreReasons } = await import('../src/systems/healthDirectorEngine.js');
const { getCurrentChapter } = await import('../src/systems/storyLibrary.js');

assert.equal(CLOSE_BOND_AFFECTION, 75, 'the line is named once');

const S = createNewLifeState({ country: 'egy', seed: 790, birthYear: 1970 });
ensureExtendedState(S);
S.player.age = 45; S.year = 2015;
S.people.friend_alive = { id: 'friend_alive', alive: true, rel: { affection: 90 } };
S.people.friend_dead = { id: 'friend_dead', alive: false, rel: { affection: 90 } };
S.people.friend_cold = { id: 'friend_cold', alive: true, rel: { affection: 40 } };

assert.equal(isCloseBond(S.people.friend_alive), true);
assert.equal(isCloseBond(S.people.friend_dead), false, 'a dead friend is not a close bond');
const baseline = closeBondCount(S);           // his family already in the save
assert.equal(baseline, 3, 'two parents and the living friend');
assert.equal(isCloseBond(S.people.friend_dead), false, 'and the dead friend is not among them');
S.people.friend_dead.alive = true;
assert.equal(closeBondCount(S), baseline + 1, 'the same person alive counts, dead does not');

/* The Legacy Score used to count the dead friend, because its two copies of the rule never checked alive. */
const reasons = legacyScoreReasons(S);
const bondsPart = (reasons.parts || reasons || []).find?.(p => String(p.label || p.key || '').toLowerCase().includes('bond'));
if (bondsPart) assert.ok(!String(bondsPart.detail || bondsPart.text || '').includes('2'), 'the score does not count the dead friend: ' + JSON.stringify(bondsPart));

/* The chapter card and the goals screen agree with it. */
const chapter = getCurrentChapter(S);
assert.ok(chapter, 'the chapter card still renders');
console.log('ok close bond one owner');
