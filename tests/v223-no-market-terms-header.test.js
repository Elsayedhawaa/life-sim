// v223: no country-terms header above the job market. The figures vary by job (pension follows
// salary, leave rises with years on the track), so one line above the market read as a false
// summary; each card's BENEFITS chips carry the real numbers.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 27;
const html = renderWorkTabHtml(S, { workSub: 'jobs' });
assert.ok(!/Annual leave: \d+ days · Sick leave/.test(html), 'the market-wide terms header is gone');
assert.ok(html.includes('ANNUAL LEAVE'), 'the per-card leave chips still print');
assert.ok(html.includes('SICK LEAVE'), 'the per-card sick-leave chips still print');
console.log('v223 no market terms header - OK');
