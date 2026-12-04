// v223: a degree prints once on the Education tab (the "Your degree" card + history), not
// again as a "Degrees Earned" row; postgraduate tuition prose says who pays and what finishing gives.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1975, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2000; S.month = 5; S.player.age = 25;
S.education.stage = 'completed';
S.education.degrees = ['business_finance'];
const html = renderEducationTabHtml(S, {});
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(!/Degrees Earned/.test(text), 'no Degrees Earned line, the credentials wall carries the degree');
assert.ok(!/Save the fee shown/.test(text), 'no second fee instruction');
assert.ok(/Tuition is paid once, by you or your parents\. Completing gives a pay bonus\./.test(text), 'tuition prose is who pays and what finishing gives');
console.log('v223 education degree once - OK');
