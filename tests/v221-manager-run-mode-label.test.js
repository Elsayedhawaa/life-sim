// A manager-run business names who runs it and states no owner hours or owner scale; a self-run one names "You" and its hours.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const mk = (opts) => { const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e9;
  const r = createBusiness(S, 'cafe', 'Corner Cafe', opts); assert.ok(r.ok, r.msg); const text = renderBusinessWorkspace(S, r.biz, 'overview').replace(/<[^>]+>/g, '|').replace(/&#39;/g, "'").replace(/\|+/g, '|'); return text; };
const managed = mk({ runBy: 'manager', mode: 'full_time', manager: { name: 'Mona Fahmy', skill: 60 } });
assert.match(managed, /Run by\|Mona Fahmy\|/, 'the manager is named');
assert.ok(!/Hours a week|part-time scale|revenue ×0\.6|owner/i.test(managed), 'no owner hours or owner scale on a manager-run overview');
const self = mk({ mode: 'part_time' });
assert.match(self, /Run by\|You\|/);
assert.match(self, /Hours a week\|18\|/, 'a self-run business prints its hours');
console.log('PASS v221-manager-run-mode-label');
