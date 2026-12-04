// v223: a job card prints its tax and social-insurance figures once, in the net line. The nested
// "Tax and social insurance" details block repeated them (and printed "Income tax 0 EGP" zeros);
// it is cut. The net line and its v713 zero-case sentence stay.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 27;
const html = renderWorkTabHtml(S, { workSub: 'jobs' });
assert.ok(html.includes('Net is what is left after'), 'the net line still explains the gross/net gap');
assert.ok(!html.includes('Tax and social insurance'), 'the duplicate details block is gone');
assert.ok(!/Income tax 0 EGP/.test(html), 'no zero-tax figure prints');
console.log('v223 job tax figures once - OK');
