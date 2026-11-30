// v393: moving to another country asks where to live; the choice is stored and clears the saved commute.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buildSettleScene } from '../src/systems/commute.js';
const S = createNewLifeState({ seed: 5, country: 'gbr', birthYear: 1990, gender: 'm' }); ensureExtendedState(S);
S.career.job = { employer: 'X', commute: { mode: 'bus', minutesEach: 30, since: 2000 } };
const sc = buildSettleScene(S);
assert.equal(sc.choices.length, 4);
sc.choices[3].effect(S);
assert.equal(S.housing.settlement, 'village');
assert.equal(S.career.job.commute, null);
assert.ok(S.journal.some(j => /live in a village/.test(j.text)));
console.log('w400 ok');
