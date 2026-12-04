/* v651 - a business fate card whose valid() fails is dropped, never shown with every choice locked. Builds the failing
   valid(): the spouse card is written, then the spouse's affection moves, which is one of the things valid() compares.
   Red before: the card stays active, every choice reports unavailable, Next Month does nothing. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, fateCardHasNoWayForward } from '../src/core/gameLoop.js';
import { buildSpouseReactionScene } from '../src/systems/businessFate.js';

const S = createNewLifeState({ country: 'egy', seed: 90210, birthYear: 1990 });
ensureExtendedState(S);
S.pacing = 'monthly'; S.player.age = 30; S.player.birthYear = S.year - 30; S.activeScene = null; S.sceneQueue = [];
S.people.p_901 = { id: 'p_901', firstName: 'Hoda', familyName: 'Fahmy', fullName: 'Hoda Fahmy', gender: 'f', age: 30, birthYear: S.year - 30, birthMonth: 3, alive: true, role: 'spouse', relationLabel: 'Wife', nationality: 'egy', citizenships: ['egy'], residenceCountry: 'egy', city: 'Alexandria' };
S.relations.spouseIds = ['p_901'];
ensureExtendedState(S);
S.career.businesses = [{ id: 'b_1', name: 'Hawaa Tech', country: 'egy', figuresCurrency: 'egy', monthlyRev: 1000, monthlyCost: 2000, debtLocal: 0, monthsLosing: 3, capitalInvested: 5000, misses: 0, dead: false }];

const card = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
assert.ok(card.choices.every(c => c.available(S)), 'fresh card: every choice pressable');
assert.equal(fateCardHasNoWayForward(S, card), false);

S.people.p_901.rel.affection = (S.people.p_901.rel.affection + 7) % 100; /* valid() now fails */
assert.ok(card.choices.every(c => !c.available(S)), 'the failing valid() locks every choice');
assert.equal(fateCardHasNoWayForward(S, card), true);

/* a stale card is rebuilt (v652), so it never stays locked */
S.activeScene = card;
advanceSingleTurn(S);
assert.ok(S.activeScene && S.activeScene !== card, 'the stale card is rebuilt');
assert.ok(S.activeScene.choices.every(c => c.available(S)), 'the rebuilt card is pressable');

/* backstop: a fate card whose every choice is gated shut while its snapshot still matches is dropped, never shown */
const dead = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
dead.choices = dead.choices.map(c => ({ ...c, available: () => false }));
S.activeScene = dead;
advanceSingleTurn(S);
assert.ok(S.activeScene !== dead, 'the all-locked card is dropped');
assert.ok(S.journal.some(j => /Circumstances changed/.test(j.text || j.msg || JSON.stringify(j))), 'the journal says why');
console.log('A fate card is rebuilt when stale and dropped when every choice is locked, so no card shows every choice locked.');
