import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ensureExtendedState } from '../src/core/schema.js';
import { evaluateBusinessLaunch, findVentureRow } from '../src/systems/businessEngine.js';
import { startRowFacts } from '../src/ui/businessScreens.js';
import { licenceNumberFor } from '../src/ui/carDocuments.js';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/* Integration playtest regression: the seeded life's week is full (16h free),
   so neither self-run way is open and the launch card opens manager-run.
   The Start row must price that same manager-run month, not part-time. */
const S = JSON.parse(fs.readFileSync(new URL('../scripts/preview-seed.json', import.meta.url), 'utf8'));
ensureExtendedState(S);
const bp = findVentureRow(S, 'cafe');
const ev = evaluateBusinessLaunch(S, bp);
assert.equal(ev.selfRunFullTimeOk, false, 'seeded week has no full-time room');
assert.equal(ev.selfRunPartTimeOk, false, 'seeded week has no part-time room');
const facts = startRowFacts(S, bp, ev, null);
assert.equal(facts.way.runBy, 'manager', 'Start row prices the manager-run way the card opens');
assert.ok(facts.first && Number.isFinite(facts.first.net), 'Start row prices a month');

/* Phase 5 moved plate issuing to core; licence numbers still hash. */
assert.match(licenceNumberFor(S), /^\d{8}$/, 'licence number is eight digits');
console.log('PASS remodel-integration-playtest');
