/* The Legacy breakdown tagged every line "(still open)", counted ones included. Only a line worth 0 is still open. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLifeTabHtml } = await import('../src/ui/views.js');
const { legacyScoreReasons } = await import('../src/systems/healthDirectorEngine.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2020; S.month = 5; S.player.age = 50;
const reasons = legacyScoreReasons(S);
const html = renderLifeTabHtml(S, {});
const lines = [...html.matchAll(/<div style="font-size:0\.82rem;padding:1px 0">([^<]*)<\/div>/g)].map(m => m[1]);
assert.ok(lines.length >= 4, 'the breakdown renders: ' + lines.length);
const counted = reasons.filter(r => r.points > 0 && r.open);
assert.ok(counted.length >= 1, 'fixture has a counted line that has room to grow');
for (const r of reasons) {
  const line = lines.find(l => l.includes(r.text.replace(/&/g, '&amp;')));
  assert.ok(line, 'line rendered: ' + r.text);
  assert.equal(/still open/.test(line), !(r.points > 0) && !!r.open, `"${line}" (points ${r.points}, open ${r.open})`);
}
console.log('v223 legacy: "(still open)" only on lines worth 0 - OK');
