/* v654 - a saved fate card whose snapshot has drifted comes back rebuilt, from the life as it is, in the same month and
   pressable; a card whose business is gone is dropped with its named line, not the generic one. Red before: the loader dropped
   both with "A choice you had put off no longer fitted your life". */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { loadGameFromStorage, saveGameToStorage } = await import('../src/core/gameLoop.js');
const { buildSpouseReactionScene } = await import('../src/systems/businessFate.js');
function life() {
  const S = createNewLifeState({ country: 'egy', seed: 90210, birthYear: 1990 });
  ensureExtendedState(S);
  S.pacing = 'monthly'; S.player.age = 30; S.player.birthYear = S.year - 30; S.activeScene = null; S.sceneQueue = [];
  S.people.p_901 = { id: 'p_901', firstName: 'Hoda', familyName: 'Fahmy', fullName: 'Hoda Fahmy', gender: 'f', age: 30, birthYear: S.year - 30, birthMonth: 3, alive: true, role: 'spouse', relationLabel: 'Wife', nationality: 'egy', citizenships: ['egy'], residenceCountry: 'egy', city: 'Alexandria' };
  S.relations.spouseIds = ['p_901'];
  ensureExtendedState(S);
  S.people.p_901.rel.affection = 70;
  S.career.businesses = [{ id: 'b_1', name: 'Hawaa Tech', country: 'egy', figuresCurrency: 'egy', monthlyRev: 1000, monthlyCost: 2000, debtLocal: 0, monthsLosing: 3, capitalInvested: 5000, misses: 0, dead: false }];
  return S;
}
const text = S => (S.journal || []).map(j => j.text || j.msg || JSON.stringify(j)).join('\n');
/* drifted: the card is written, then the numbers and her affection move before the save is read back */
{
  const S = life();
  S.activeScene = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
  S.career.businesses[0].monthlyRev = 1500; S.people.p_901.rel.affection = 30;
  const month = S.year * 12 + S.month;
  saveGameToStorage(S);
  const L = loadGameFromStorage();
  assert.ok(L.activeScene, 'the card comes back');
  assert.equal(L.year * 12 + L.month, month, 'same month');
  assert.match(L.activeScene.title, /A Row About Hawaa Tech/, 'rebuilt from her affection now');
  assert.equal(L.activeScene.businessFateSnapshot.affection, 30);
  assert.ok(L.activeScene.choices.every(c => c.available(L)), 'every choice pressable');
  assert.doesNotMatch(text(L), /put off no longer fitted/);
}
/* gone: named line, and no second generic line */
{
  const S = life();
  S.activeScene = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
  S.career.businesses = [];
  saveGameToStorage(S);
  const L = loadGameFromStorage();
  assert.ok(!L.activeScene, 'dropped');
  assert.match(text(L), /Hoda's worry about Hawaa Tech no longer applies: the business is gone\./);
  assert.doesNotMatch(text(L), /put off no longer fitted/, 'no generic line on top');
  assert.equal(L.fateNamedDrop, undefined, 'the flag does not stay in the save');
}
console.log('A saved fate card is rebuilt on reload, or dropped with its named line.');
