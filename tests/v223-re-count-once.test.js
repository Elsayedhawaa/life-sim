import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = JSON.parse(fs.readFileSync('/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json', 'utf8'));
const store = new Map(Object.entries(raw));
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const V = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const T = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
/* v223 - Real Estate said "3 properties" four times: Deed Box line, "3 properties owned", the portfolio heading, the landlord heading. One count: the portfolio's. */
const t = T(V.renderRealEstateTabHtml(S, {}));
assert.ok(!/properties held|properties owned/.test(t), 'no prose count');
assert.ok(!/Being a Landlord \(\d+\)/.test(t), 'no count on the landlord heading');
assert.equal((t.match(/\b3 propert/g) || []).length, 0);
assert.match(t, /Owned Real Estate Portfolio \(3\)/, 'the portfolio heading keeps the one count');
console.log('v223 real-estate count once - OK');
