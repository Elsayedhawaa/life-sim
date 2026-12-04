// v223: "is he married" has one owner, isMarried(S): a married couple record OR a spouse on the relations list. The Married
// achievement, the goals, the event engine's marital state and the courtship status all read it. Nothing is written to the save.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, isMarried } = await import('../src/core/schema.js');
const { evaluateProgress, achievementConditionMet } = await import('../src/systems/progressEngine.js');
const mk = () => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 28; return S; };
{ const S = mk(); assert.equal(isMarried(S), false, 'single'); assert.equal(achievementConditionMet(S, 'married'), false); }
{ const S = mk(); S.relations.spouseIds = ['p_901'];
  assert.equal(isMarried(S), true, 'a spouse on the relations list is married');
  assert.equal(achievementConditionMet(S, 'married'), true, 'the achievement agrees (it read only couple records)');
  const before = JSON.stringify(S.marriage); evaluateProgress(S);
  assert.equal(JSON.stringify(S.marriage), before, 'the marriage record was not written'); }
{ const S = mk(); S.marriage = { couples: [{ id: 'c', stage: 'married', partners: ['player', 'p_x'] }] };
  assert.equal(isMarried(S), true, 'a married couple record is married'); assert.equal(achievementConditionMet(S, 'married'), true); }
{ const S = mk(); S.marriage = { couples: [{ id: 'c', stage: 'engaged', partners: ['player', 'p_x'] }] };
  assert.equal(isMarried(S), false, 'engaged is not married'); }
console.log('v223 is-married one helper - OK');
