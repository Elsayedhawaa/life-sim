/* v650 — HAND-BUILT OR OLDER SAVES: a person record the loops can read.
   Audit (his save): p_900 Yara Hawaa (child, 8) and p_901 Hoda Fahmy (wife, 30) arrived with no career, no rel and no
   relationshipProgress. The yearly NPC tick (soulEngine tickNpcAutonomyYearly) reads person.career.monthlyIncomeNative,
   person.rel.lastContactTurn and iterates person.rel.promises with no guard, so Next Month threw and the month died
   with nothing on screen. Red before v650: the 24-month loop throws. Green after: the loader fills the engine's own
   default for the three records once, and the spouse fate card built from the same life has pressable choices. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { buildSpouseReactionScene } from '../src/systems/businessFate.js';

const S = createNewLifeState({ country: 'egy', seed: 90210, birthYear: 1990 });
ensureExtendedState(S);
S.pacing = 'monthly';
S.player.age = 30;
S.player.birthYear = S.year - 30;
S.activeScene = null;
S.sceneQueue = [];

/* His shape exactly: the three records are absent, everything else present. */
const bare = (id, first, family, age, role, label) => ({
  id, firstName: first, familyName: family, fullName: `${first} ${family}`, gender: 'f', age,
  birthYear: S.year - age, birthMonth: 3, alive: true, role, relationLabel: label,
  nationality: 'egy', citizenships: ['egy'], residenceCountry: 'egy', city: 'Alexandria',


  vitals: { health: 90, happiness: 70, stress: 20, smarts: 70, looks: 60 },
  education: { degree: null, universityName: null },
});
S.people.p_900 = bare('p_900', 'Yara', 'Hawaa', 8, 'child', 'Daughter');
S.people.p_901 = bare('p_901', 'Hoda', 'Fahmy', 30, 'spouse', 'Wife');
S.relations.childIds = [...new Set([...(S.relations.childIds || []), 'p_900'])];
S.relations.spouseIds = [...new Set([...(S.relations.spouseIds || []), 'p_901'])];
if (!S.marriage) S.marriage = { status: 'married', couples: [] };
S.money.cash = 200000; /* solvent: business carried, spouse choices pressable */
S.career.businesses = [{
  id: 'b_1', name: 'Hawaa Tech', country: 'egy', figuresCurrency: 'egy',
  monthlyRev: 1000, monthlyCost: 2000, debtLocal: 0, monthsLosing: 3, capitalInvested: 5000, misses: 0, dead: false,
}];

/* 1. Next Month, 24 times, with the card that opens each month cleared so the clock keeps moving. */
let throws = 0;
let firstError = '';
for (let i = 0; i < 24; i += 1) {
  try { advanceSingleTurn(S); } catch (e) { throws += 1; if (!firstError) firstError = String(e && e.message || e); }
  S.activeScene = null;
  S.sceneQueue = [];
}
assert.equal(throws, 0, `${throws} of 24 months threw (first: ${firstError})`);

/* 2. The records the loader filled are the engine's own defaults. */
assert.equal(S.people.p_900.career.title, 'Primary School Pupil', 'a child of 8 is at primary school');
assert.equal(S.people.p_901.career.title, 'Seeking Work', 'an adult with no job seeks work');
assert.equal(S.people.p_900.career.monthlyIncomeNative, 0);
assert.equal(S.people.p_901.career.savingsLocal, 0);
assert.ok(S.people.p_901.rel.affection >= 65, 'loader default 65, drifted up over solvent months: ' + S.people.p_901.rel.affection);
assert.ok(Array.isArray(S.people.p_901.rel.promises), 'the promise loop has an array to walk');
assert.ok(Array.isArray(S.people.p_900.rel.memories));
assert.equal(S.people.p_901.relationshipProgress.stage, 'together');

/* 3. The spouse card the audit saw, built from the same life: every choice pressable. */
const card = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
assert.ok(card, 'the spouse fate card builds');
assert.ok(card.choices.length >= 2);
const locked = card.choices.filter(c => !c.available(S));
assert.equal(locked.length, 0, 'every choice on the spouse card is pressable');

console.log('A hand-built person with no career, rel or relationshipProgress no longer throws on Next Month, and the spouse card stays pressable.');
