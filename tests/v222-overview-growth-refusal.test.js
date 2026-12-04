import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness, expandBusiness } = await import('../src/systems/businessEngine.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
/* v656: STALE FOR THE v656 CHANGE, not adjusted. The Egyptian cafe launched now settles below its costs (anchored door against Egyptian rent, finding 3), so it never reaches the profitable months the level-cap refusal needs. Named red, waiting on the Egypt rent and method rulings. */
/* v222: a player whose business cannot grow is told why on the Overview, in the engine's own sentence (pass-through, no copy here).
   The cafe is grown through expandBusiness itself until the engine refuses at its premises' level cap. The sentence for a home
   business or a tech founder in a Home studio is expected to change (company builder's v641): this test reads the engine's message. */
const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1990 }); ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.month = 3; S.money.cash = 5e8;
const biz = createBusiness(S, 'cafe', 'Corner', { mode: 'full_time' }).biz;
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const overview = () => text(renderBusinessWorkspace(S, biz, 'overview'));
assert.ok(!/not ready to grow|cannot grow past|no shopfront/.test(overview()), 'a business that has not settled a month prints no growth note (its open note speaks)');
let last = null, grew = 0;
for (let i = 0; i < 120 && !S.gameOver; i++) {
  if (S.activeScene) S.activeScene = null;
  const r = expandBusiness(S, biz.id);
  if (r.ok) { grew++; last = r; continue; }
  if (/skill is|cannot grow past/.test(r.msg) && i > 100) { last = r; break; }
  advanceSingleTurn(S); S.activeScene = null;
}
assert.ok(last && !last.ok, `the engine reached its cap refusal after ${grew} expansions; last message: ${last && last.msg}`);
assert.ok(overview().includes(last.msg), 'the Overview prints the engine\'s refusal verbatim: ' + last.msg);
console.log('Passed v222 overview growth refusal checks, grew ' + grew + ' times, level ' + biz.level);
