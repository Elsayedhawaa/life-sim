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
/* v223 - one property, one name: the Timeline's journal printed the villa as "(Katameya / Eastern Egypt)" because the city-to-country rewrite ran inside the name; Real Estate printed "Eastern Cairo". */
const life = T(V.renderLifeTabHtml(S, {}));
const re = T(V.renderRealEstateTabHtml(S, {}));
const villa = S.housing.properties.find(p => /Katameya/.test(p.name));
assert.ok(villa && re.includes(villa.name), 'Real Estate prints the stored name');
assert.ok(life.includes(villa.name), 'the Timeline journal prints the same name');
assert.ok(!/Eastern Egypt/.test(life), 'never "Eastern Egypt"');
console.log('v223 property name one everywhere - OK');
