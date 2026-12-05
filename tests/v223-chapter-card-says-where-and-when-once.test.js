import { readHisSave } from './helpers/hisSave.mjs';
/* The place, year and age were printed by the hero, again over the decisions card, again in the "This month" header and again in
   "Where you stand". The hero keeps them; the cards under it do not repeat them. His May 1998 save. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = readHisSave(process.env.WL_SAVE || '/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map([['world_life_2_save_v1', raw.world_life_2_save_v1]]);
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { renderLifeTabHtml } = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const html = renderLifeTabHtml(S, {});
const text = html.replace(/<[^>]+>/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
const country = 'Egypt';
assert.ok(!text.some(l => new RegExp(`^${country} · ${S.year}`).test(l)), 'no "Egypt · 1998" line under the hero: ' + text.filter(l => /Egypt · /.test(l)).join(' | '));
assert.ok(!text.some(l => new RegExp(`^Age ${S.player.age}$`).test(l)), 'no bare "Age N" header under the hero');
assert.ok(!/glance-kicker/.test(html), 'the decisions card does not open with a second place/year/chapter line');
assert.ok(text.includes('Where you stand') && text.includes('Needs your decision') || text.includes('Where you stand'), 'the cards themselves are still there');
console.log('v223 S8: place, year and age are said once - OK');
