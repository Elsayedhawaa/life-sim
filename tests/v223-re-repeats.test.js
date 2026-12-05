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
/* v223 - Real Estate: the villa read "(Egypt)" after a name already in Egypt and each UK flat "(United Kingdom)" under the Deed Box line that names its city and country; "Listed under People, Your tenants." three times; "Rent index ×0.88" beside "Falling". */
const t = T(V.renderRealEstateTabHtml(S, {}));
assert.ok(!/\(Egypt\)/.test(t), 'no (Egypt) after an Egyptian property in an Egyptian life');
const portfolio = t.split('Owned Real Estate Portfolio')[1].split('Being a Landlord')[0];
assert.ok(!/\(United Kingdom\)/.test(portfolio), 'portfolio rows do not repeat the country the Deed Box gave');
assert.ok(!/Listed under People/.test(t), 'no pointer line');
assert.ok(!/Rent index/.test(t), 'no rent index jargon');
assert.match(t, /Egypt rental market: Falling/, 'the state still reads');
console.log('v223 real-estate repeats cut - OK');
