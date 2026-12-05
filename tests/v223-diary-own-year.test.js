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
/* v223 - the diary printed "1998: Archie Clarke at ..." under the "1998 · Age 27" tab and beside the entry's own date. The row says the year; the line does not repeat it. Stored text is untouched. */
const t = T(V.renderLifeTabHtml(S, {}));
assert.ok(S.journal.some(j => j.text.startsWith(j.year + ': ')), 'his save does hold such lines');
assert.ok(!/(^|\s)1998: Archie Clarke/.test(t) && !/(^|\s)1998: Alice Bennett/.test(t), 'no repeated year in front of the line');
assert.match(t, /Archie Clarke at Hawaa Specialty/, 'the line is still there');
assert.equal(V.ownYearOff({ year: 1998, text: '1998: x' }), 'x');
assert.equal(V.ownYearOff({ year: 1998, text: '1997: x' }), '1997: x', 'another year in the text stays');
console.log('v223 own year off the diary line - OK');
