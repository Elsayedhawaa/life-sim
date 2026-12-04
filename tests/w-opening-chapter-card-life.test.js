/* Play-test defect A: the Chapter One card came back mid-life and blocked a
   decision, labelled with a chapter the life had already passed. The flag lives
   in UI state and the card's words come from the current life, so a flag from
   another life draws this life's birth line under this life's current chapter.

   These assertions pin the invariant rather than the one reproduction: the card
   only draws for the life it was opened for, and dismissing it clears both the
   flag and the life it was tied to. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chapterCardLifeId, shouldShowChapterCard } from '../src/ui/chapterCard.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';

const lifeA = createNewLifeState({ seed: 111, country: 'egy', birthYear: 1997 }); ensureExtendedState(lifeA);
const lifeB = createNewLifeState({ seed: 222, country: 'egy', birthYear: 1997 }); ensureExtendedState(lifeB);
assert.notEqual(chapterCardLifeId(lifeA), chapterCardLifeId(lifeB), 'two lives are told apart');

/* Opened for life A: draws for A, never for B — the "over an age-7 decision of
   another life" case. */
const openedForA = { chapterOne: true, chapterOneLife: chapterCardLifeId(lifeA) };
assert.equal(shouldShowChapterCard(openedForA, lifeA), true, 'the card draws for the life it was opened for');
assert.equal(shouldShowChapterCard(openedForA, lifeB), false, 'the card must not draw over another life');

/* Dismissed: never draws again, whatever the life. */
const dismissed = { chapterOne: false, chapterOneLife: null };
assert.equal(shouldShowChapterCard(dismissed, lifeA), false, 'a dismissed card stays dismissed');
assert.equal(shouldShowChapterCard({}, lifeA), false, 'no flag, no card');

/* A card opened before the field existed keeps the old behaviour. */
assert.equal(shouldShowChapterCard({ chapterOne: true }, lifeA), true, 'a legacy flag still draws');

/* The wiring: main.js asks the helper, ties the flag to the life, and clears both. */
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.match(main, /shouldShowChapterCard\(uiState, S\) \? renderChapterOneHtml\(S\)/, 'the card render goes through the helper');
assert.match(main, /uiState\.chapterOneLife = chapterCardLifeId\(S\);/, 'the flag is tied to the life it was opened for');
assert.match(main, /uiState\.chapterOne = false;\s*\n\s*uiState\.chapterOneLife = null;/, 'dismissing clears the life it was tied to');

console.log('w-opening chapter card ok');
