/* v652 - a stale business fate card is rebuilt from the life as it is now, or dropped with a line that names why.
   Red before: the affection case drops the card with the generic line (or leaves it locked); the removed-business case
   gives the generic line. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { buildSpouseReactionScene } from '../src/systems/businessFate.js';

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
const journalText = S => (S.journal || []).map(j => j.text || j.msg || JSON.stringify(j)).join('\n');

/* 1. affection moves after the card is written: rebuilt, new figures, pressable, same month, still one firing */
{
  const S = life();
  const card = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
  assert.match(card.text, /Let us go through the costs together/, 'written at affection 70: the supportive card');
  S.activeScene = card;
  S.people.p_901.rel.affection = 30; /* her patience ran out: the card that fits is the row */
  const m = S.year * 12 + S.month;
  advanceSingleTurn(S);
  assert.ok(S.activeScene && S.activeScene !== card, 'the card is replaced, not dropped');
  assert.equal(S.year * 12 + S.month, m, 'same month, the calendar did not move');
  assert.match(S.activeScene.title, /A Row About Hawaa Tech/, 'rebuilt from affection 30');
  assert.equal(S.activeScene.businessFateSnapshot.affection, 30, 'the new snapshot holds the true figure');
  assert.ok(S.activeScene.choices.every(c => c.available(S)), 'rebuilt card is pressable');
  assert.doesNotMatch(journalText(S), /Circumstances changed/, 'no generic line');
  S.activeScene.choices[0].effect(S);
  assert.equal(S.career.businessFateReplies.SpouseReaction_b_1, true, 'answering it uses the one firing');
}

/* 2. the business is gone: dropped, with a line that names the situation */
{
  const S = life();
  S.activeScene = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
  S.career.businesses = [];
  advanceSingleTurn(S);
  assert.ok(!S.activeScene || !S.activeScene.businessFateSnapshot, 'the card is gone');
  assert.match(journalText(S), /Hoda's worry about Hawaa Tech no longer applies: the business is gone\./);
}

/* 3. the player moved country; and the person died: each named */
{
  const S = life();
  S.activeScene = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
  S.country = 'gbr';
  advanceSingleTurn(S);
  assert.match(journalText(S), /no longer applies: you moved country\./);
  const T = life();
  T.activeScene = buildSpouseReactionScene(T, T.career.businesses[0], T.people.p_901);
  T.people.p_901.alive = false;
  advanceSingleTurn(T);
  assert.match(journalText(T), /Hoda has died\./);
}
console.log('A stale fate card is rebuilt with true figures when the situation holds, and dropped with a named line when it does not.');
