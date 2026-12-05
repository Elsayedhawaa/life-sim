// v224: a shop category has one label. The filter select printed "TV" while the chips and the product line read "Tv" (the raw id
// capitalised by CSS). Inline fixture; the rendered shop is read.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const V = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35;
const html = V.renderLifestyleTabHtml(S, { lifeSub: 'shop' });
const chips = [...html.matchAll(/class="shop-category[^"]*"[^>]*>[\s\S]*?<span>([^<]*)<\/span>/g)].map(m => m[1]);
const opts = [...html.matchAll(/data-filter="shopCat"[\s\S]*?<\/select>/g)].map(m => [...m[0].matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(x => x[1]))[0] || [];
assert.ok(chips.length >= 3 && chips.includes('TV'), 'the shop has a TV chip: ' + chips);
assert.deepEqual(opts, chips, 'the select and the chips print the same words');
assert.ok(!chips.some(c => c === c.toLowerCase() && c.length > 0), 'no raw lower-case id on a chip');
assert.ok(!/·\s*tv</.test(html) && !/·\s*phone</.test(html), 'the product line does not print the raw id');
console.log('v224 shop category one label - OK');
