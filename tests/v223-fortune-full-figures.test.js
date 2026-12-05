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
/* v223 - Family fortune: "24.6M / 47.5M / 6.58M / 200.2M EGP" beside full figures everywhere else, and a trust fund line that said "0 EGP still set aside ... 18: paid · 21: paid · 25: paid". */
const t = T(V.renderFamilyLedgerCardHtml(S));
assert.ok(!/\d\.\d+M EGP/.test(t) && !/\d+M EGP/.test(t), 'no compact M figures: ' + (t.match(/\S+M EGP/g) || []));
assert.match(t, /Your net worth \(as in the header\) [\d,]{9,} EGP/);
assert.ok(!/Your trust fund/.test(t), 'a settled, empty trust fund prints nothing');
console.log('v223 family fortune full figures - OK');
