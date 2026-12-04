/* The Portrait Wall heading was followed by a bare number on its own ("10") that the next heading already counts. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = JSON.parse(fs.readFileSync(process.env.WL_SAVE || '/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json', 'utf8'));
const store = new Map([['world_life_2_save_v1', raw.world_life_2_save_v1]]);
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const html = renderPeopleTabHtml(S, { peopleSub: 'circle' });
const wall = html.slice(html.indexOf('pw-wall'), html.indexOf('pw-grid'));
assert.ok(/People in your life/.test(wall), 'the wall has its heading');
const lines = wall.replace(/<[^>]+>/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
assert.ok(!lines.some(l => /^\d+$/.test(l)), 'no bare number under the wall heading: ' + JSON.stringify(lines));
assert.match(html, /People in Your Life \(\d+\)/, 'the list heading still carries the count');
console.log('v223 S9: the wall heading has no bare count - OK');
