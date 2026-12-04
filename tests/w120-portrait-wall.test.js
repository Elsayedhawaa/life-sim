import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPortraitWallHtml, portraitWallCloseness, portraitWallBondLabel } from '../src/ui/views.js';

/* W120 — the portrait wall: living people as framed portraits, recorded words only. */

const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2010; S.player.age = 20;

const living = Object.values(S.people).filter(p => p && p.alive);
assert.ok(living.length > 0, 'a new life has living people');

const wall = renderPortraitWallHtml(S, living);
/* v223 re-derivation: the wall carries no heading of its own. The People tab list below it owns the
   "People in Your Life (N)" heading with the count; a second heading printed the same fact twice.
   "Portrait Wall" stays the code's name, never a title on screen. */
assert.ok(!/<h3>/.test(wall), 'the wall prints no heading of its own');
assert.ok(!wall.includes('People in your life'), 'the old wall heading is gone');
assert.ok(!wall.includes('The Portrait Wall'), 'the code name is not printed');
assert.ok(wall.includes('pw-frame'), 'frames render');
for (const p of living) {
  assert.ok(wall.includes(p.fullName), `frame for ${p.fullName}`);
  assert.ok(wall.includes(p.relationLabel), `relation label for ${p.fullName}`);
}
assert.ok(wall.includes('Bond:'), 'bond line present');
assert.ok(!wall.includes('undefined') && !wall.includes('NaN'), 'no undefined/NaN');

/* Departed people never get a frame. */
const some = living[0];
some.alive = false; some.deathYear = 2009;
const living2 = Object.values(S.people).filter(p => p && p.alive);
const wall2 = renderPortraitWallHtml(S, living2);
assert.ok(!wall2.includes(some.fullName), 'departed excluded');

/* Bond bands: flat wording, thresholds as disclosed. */
assert.equal(portraitWallBondLabel(80), 'very close');
assert.equal(portraitWallBondLabel(75), 'very close');
assert.equal(portraitWallBondLabel(60), 'close');
assert.equal(portraitWallBondLabel(55), 'close');
assert.equal(portraitWallBondLabel(40), 'cordial');
assert.equal(portraitWallBondLabel(35), 'cordial');
assert.equal(portraitWallBondLabel(20), 'distant');

/* Closeness is the plain average of the four recorded channels. */
const p2 = { rel: { affection: 100, trust: 0, respect: 50, chemistry: 50 } };
assert.equal(portraitWallCloseness(p2), 50);

/* Ordering: closest first. */
/* a parent who shares the player's home reads "Lives with you" (portraitWallTouchLabel), so the contact-year cases use friends */
const friend = { ...living2[0], role: 'friend' };
const close = { ...friend, fullName: 'Close One', rel: { affection: 99, trust: 99, respect: 99, chemistry: 99, lastContactYear: 2010 } };
const far = { ...friend, fullName: 'Far One', rel: { affection: 5, trust: 5, respect: 5, chemistry: 5, lastContactYear: 2004 } };
const wall3 = renderPortraitWallHtml(S, [far, close]);
assert.ok(wall3.indexOf('Close One') < wall3.indexOf('Far One'), 'closest leads the wall');
assert.ok(wall3.includes('Not seen since 2004'), 'recorded last-contact year');
assert.ok(wall3.includes('In touch this year'), 'current-year contact');

/* v341: birth-year or missing last-contact is not a real recorded contact —
   the "Not seen since" part is omitted, never shown. */
const atBirth = { ...friend, fullName: 'Birth Year Person', rel: { affection: 60, trust: 60, respect: 60, chemistry: 60, lastContactYear: 1990 } };
const noRecord = { ...friend, fullName: 'No Record Person', rel: { affection: 60, trust: 60, respect: 60, chemistry: 60 } };
const wall4 = renderPortraitWallHtml(S, [atBirth, noRecord]);
assert.ok(!wall4.includes('Not seen since'), 'birth-year contact omitted');
assert.ok(wall4.includes('Birth Year Person') && wall4.includes('No Record Person'), 'frames still render');
assert.ok((wall4.match(/Bond: close/g) || []).length === 2, 'bond band still shown without touch line');

/* Empty wall renders nothing. */
assert.equal(renderPortraitWallHtml(S, []), '');

console.log('w120 portrait wall tests passed');
