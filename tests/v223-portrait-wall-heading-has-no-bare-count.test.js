import { readHisSave } from './helpers/hisSave.mjs';
/* The Portrait Wall heading was followed by a bare number on its own ("10") that the next heading already counts. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = readHisSave(process.env.WL_SAVE || '/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map([['world_life_2_save_v1', raw.world_life_2_save_v1]]);
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const html = renderPeopleTabHtml(S, { peopleSub: 'circle' });
/* v223 re-derivation: the wall heading is gone entirely (ruling: the tab list heading owns the name and
   the count), so there is nothing under which a bare number could print. The list heading keeps the count. */
const wallCard = html.slice(html.indexOf('pw-wall'), html.indexOf('pw-grid'));
assert.ok(!/<h3>/.test(wallCard), 'the wall prints no heading of its own');
assert.ok(!/People in your life/.test(wallCard), 'the old wall heading is gone');
assert.match(html, /People in Your Life \(\d+\)/, 'the list heading still carries the count');
console.log('v223 S9: the wall has no heading of its own - OK');
