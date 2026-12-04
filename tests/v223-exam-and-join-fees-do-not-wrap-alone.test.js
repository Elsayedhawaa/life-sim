// v223: the fee on the Join and Sit buttons sits in one no-wrap span, so "EGP" cannot wrap alone onto a second line at 390 wide.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S); S.year = 2010; S.month = 5; S.player.age = 40; S.money.cash = 50000000; S.education.degrees = ['business'];
const html = renderEducationTabHtml(S, {});
assert.ok(/Join professional association <span style="white-space:nowrap">· [\d,]+ EGP<\/span>/.test(html), 'Join fee is one no-wrap run');
const sits = [...html.matchAll(/data-action="sit-exam"[^>]*>([\s\S]*?)<\/button>/g)].map(m => m[1]);
assert.ok(sits.length >= 5);
for (const b of sits) assert.ok(/<span style="white-space:nowrap">· [\d,]+ EGP<\/span>$/.test(b.trim()), 'Sit fee is one no-wrap run: ' + b);
console.log('v223 fees do not wrap alone - OK');
