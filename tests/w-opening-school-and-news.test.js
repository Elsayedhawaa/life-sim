/* Play-test defects B, C and D from the first ten minutes of a new life.
   Each cause gets its own assertion, because these are the ones that come back:
   a duplicate school at two prices, the year printed twice on a world line, the
   meaning of an event never reaching a child, a world entry with no month, and
   a choice that talks about money without saying what it costs. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { buildFirstSchoolScene, restoreChildhoodScene } from '../src/systems/childhoodScenes.js';
import { WORLD_EVENTS } from '../src/data/worldEvents.js';

/* B: one name, one row. */
for (const c of ['egy', 'usa', 'gbr', 'deu']) {
  const S = createNewLifeState({ seed: 11, country: c, birthYear: 1997, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.player.age = 5; S.year = 2002;
  const sc = buildFirstSchoolScene(S);
  assert.ok(sc && sc.choices.length >= 2, `${c}: the school card has options`);
  const names = sc.choices.map(x => x.label.split('.')[0].trim().toLowerCase());
  assert.equal(names.length, new Set(names).size, `${c}: two rows share one school name: ${names.join(' | ')}`);
}

/* C: the Cairo earthquake, end to end, on a child's turn. */
const S = createNewLifeState({ seed: 991, country: 'egy', birthYear: 1987, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
for (let i = 0; i < 8; i++) { if (S.activeScene) S.activeScene = null; advanceSingleTurn(S); }
const quake = (S.journal || []).find(j => /Cairo Earthquake/.test(j.text));
assert.ok(quake, 'the earthquake reached the journal');
/* cause 1: the year is printed once */
assert.ok(!/\(199\d\)/.test(quake.text), `the event name carries its year again: ${quake.text.slice(0, 60)}`);
assert.equal((quake.text.match(/1992/g) || []).length, 1, `the year is printed more than once: ${quake.text.slice(0, 60)}`);
/* cause 2: the meaning reaches the player, not just the headline */
const ev = WORLD_EVENTS.find(e => e.id === 'cairo_earthquake_1992');
assert.ok(quake.text.includes(String(ev.whatItMeans).slice(0, 40)), 'the meaning of the event is missing from the line a child reads');
/* cause 3: the entry carries the month the event happened */
assert.equal(quake.month, ev.startMonth, `the world entry has month ${quake.month}, the event starts in ${ev.startMonth}`);

/* D: a card that talks about money says what it costs. */
const S2 = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1997, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S2);
assert.match(restoreChildhoodScene(S2, { key: 'childhood_summer' }).text, /none of these costs the household anything/, 'the summer card does not say what its choices cost');
assert.match(restoreChildhoodScene(S2, { key: 'childhood_game_shop' }).text, /nothing on this card comes out of the household money/, 'the arcade card does not say what its choices cost');

console.log('w-opening school and news ok');
