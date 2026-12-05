// c32: no raw ids, brackets or the "(1 months' rent ·)" fragment on the land, My Home and start screens.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const v = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const l = fs.readFileSync(new URL('../src/ui/propertyLandlord.js', import.meta.url), 'utf8');
assert.ok(!v.includes("Zoning: ${esc(pl.zoning || 'residential')}"), 'raw zoning id printed');
assert.ok(!v.includes("Long-Term Tenant'}]"), 'bracketed tenant tag');
assert.ok(!v.includes("(pr.finishing || 'standard').replace(/_/g"), 'finish id printed with underscores swapped');
assert.ok(v.includes('finishWord(pr.finishing)'), 'the finish line goes through finishWord');
assert.ok(!v.includes('nl-cc-deep">Deep'), 'DEEP badge on the start screen');
assert.ok(!l.includes("months' rent ·)"), 'deposit fragment');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, x) => store.set(k, String(x)), removeItem: k => store.delete(k) };
const vv = await import('../src/ui/views.js');
const s = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(s); s.player.age = 30; s.year = 1997;
const html = vv.renderRealEstateTabHtml ? vv.renderRealEstateTabHtml(s, { realEstateSub: 'lands' }) : '';
assert.ok(!/residential_villas|resort_chalet|mixed_use/.test(html), 'raw zoning in land list');
console.log('c32 ok');
