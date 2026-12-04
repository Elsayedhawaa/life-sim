/* "Next milestone: First Car (+100 XP), Got your first car." Label and its past-tense description said the same thing twice. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLifeTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2000; S.month = 5; S.player.age = 30;
const html = renderLifeTabHtml(S, {});
const m = html.match(/Next milestone: ([^<]*)<\/strong>([^<]*)</);
assert.ok(m, 'the Progress panel names a next milestone');
const label = m[1].replace(/&amp;/g, '&');
const desc = m[2].trim().replace(/^\(\+\d+ XP\),?\s*/, '');
const stem = w => w.toLowerCase().slice(0, 5);
const dw = (desc.match(/[A-Za-z]+/g) || []).map(stem);
assert.ok(!desc || !label.match(/[A-Za-z]+/g).every(w => dw.includes(stem(w))), 'the description is not the label again: "' + label + '" / "' + desc + '"');
/* the rule itself */
const v = await import('../src/ui/views.js');
if (v.milestoneDescRestatesLabel) {
  assert.equal(v.milestoneDescRestatesLabel('First Car', 'Got your first car.'), true);
  assert.equal(v.milestoneDescRestatesLabel('First Promotion', 'Promoted for the first time.'), true);
  assert.equal(v.milestoneDescRestatesLabel('First Million', 'Saved 1,000,000 EGP.'), false);
}
console.log('v223 S7: next milestone prints label and XP once - OK');
