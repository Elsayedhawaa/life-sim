/* review-safe v9-v12 slice: a child is never billed for treatment.
   mortalityModel.treatmentCostLocal returns 0 while the player is under 18
   (parents/guardians and the public system carry a minor's treatment), for
   both care routes; the same condition bills an adult in full. On main
   (69ac9885) the child was charged the adult bill, so this fails there. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { treatmentCostLocal } from '../src/systems/mortalityModel.js';
import { boardRungFor } from '../src/systems/personIncome.js';
import { shopDemand } from '../src/systems/shopDemand.js';

const s = createNewLifeState({ country: 'egy', seed: 7 });
ensureExtendedState(s);
const cond = { id: 'heart_disease', treatmentUsd2026: 9000 };

s.player.age = 10;
assert.equal(treatmentCostLocal(s, cond, 'private'), 0, 'a 10-year-old is not billed for private treatment');
assert.equal(treatmentCostLocal(s, cond, 'public'), 0, 'a 10-year-old is not billed for public treatment');

s.player.age = 17;
assert.equal(treatmentCostLocal(s, cond, 'private'), 0, 'a 17-year-old is still not billed');

s.player.age = 18;
assert.ok(treatmentCostLocal(s, cond, 'private') > 0, 'an 18-year-old is billed for private treatment');

s.player.age = 30;
const adultBill = treatmentCostLocal(s, cond, 'private');
assert.ok(adultBill > 0, 'an adult with no cover is billed in full');

/* The same slice teaches the pay board the Lead titles above Senior. */
assert.deepEqual(boardRungFor('Lead Banker', s.year), { trackId: 'finance', level: 4, title: null, alias: true });
assert.deepEqual(boardRungFor('Lead Consultant', s.year), { trackId: 'consulting', level: 3, title: null, alias: true });

/* And the shop district refusal says the whole plain sentence. */
assert.equal(
  shopDemand({ typeId: 'cafe', country: 'usa', year: 2026 }).refusal,
  'The district figures are for Egypt only, so there is no district figure for this country.'
);
assert.equal(
  shopDemand({ typeId: 'cafe', country: 'egy', year: 2026 }).refusal,
  'No district chosen for this shop yet.'
);

console.log('review-safe v9v12: child never billed, adult billed, Lead titles on the board, plain shop refusal pass');
