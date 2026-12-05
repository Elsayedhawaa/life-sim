import { readHisSave } from './helpers/hisSave.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = readHisSave('/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map(Object.entries(raw));
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const V = await import('../src/ui/views.js');
const S = loadGameFromStorage();
/* v676t: his save carries two standing lease renewals, which now hold the month like any decision; this test is not about them. */
S.activeScene = null; S.sceneQueue = [];
const T = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
/* v223 - Timeline: "X is an estimate; the drivers listed are the ones it is built from." four times, one sentence now; the milestones' dating note; and "Your ambition: Establish Legal Residency..." printed above the same goal's own card. */
const t = T(V.renderLifeTabHtml(S, {}));
assert.equal((t.match(/is an estimate; the drivers/g) || []).length, 0, 'not once per vital');
assert.equal((t.match(/estimates, built from the drivers/g) || []).length, 1, 'said once');
assert.ok(!/Dates are when each milestone/.test(t), 'no dating note');
const label = 'Establish Legal Residency or Second Passport Abroad';
const goals = t.split('Life Goals (')[1].split('Why your Legacy Score')[0];
assert.equal((goals.match(new RegExp(label, 'g')) || []).length, 1, 'the goal is named once in Life Goals');
assert.ok(!/Your ambition:/.test(t), 'no ambition card duplicating the goal');
console.log('v223 timeline repeats cut - OK');
