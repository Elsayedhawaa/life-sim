import { readHisSave } from './helpers/hisSave.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = readHisSave('/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map(Object.entries(raw));
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const V = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const T = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
/* v223 - his wife read "Seeking Work" while his own chip reads "No work right now": one wording for no work. The stored title is untouched (logic keys on it). */
const sp = S.people[S.relations.spouseIds[0]];
assert.equal(sp.career.title, 'Seeking Work', 'the stored title is unchanged');
const t = T(V.renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
assert.match(t, /Your spouse · Age \d+ · No work right now/);
assert.ok(!/Seeking Work/.test(t), 'not on the marriage page');
assert.equal(V.workTitleWord('Teacher'), 'Teacher');
console.log('v223 spouse no-work wording - OK');
