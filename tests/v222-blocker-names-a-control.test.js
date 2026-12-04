// Each reason a company will not open names a control the player can reach on the business screen.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { companyAction, companyOpenBlocker } = await import('../src/systems/companyLifecycle.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const s = createNewLifeState({ country: 'usa', seed: 5 }); ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e8; s.education.degrees = ['pharmacy'];
const b = createBusiness(s, 'enterprise_pharmacy', 'P', { mode: 'full_time' }).biz; companyAction(s, b, 'niche', 0); b.enterprise.progress = 100; b.enterprise.stage = 'ready';
const plain = h => h.replace(/<[^>]+>/g, '|').replace(/&amp;/g, '&').replace(/\|+/g, '|');
const tabs = plain(renderBusinessWorkspace(s, b, 'overview'));
const more = plain(renderBusinessWorkspace(s, b, 'more'));
const seen = [];
for (let i = 0; i < 3; i++) {
  const blk = companyOpenBlocker(b); if (!blk) break; seen.push(blk);
  const named = /\(([^)]+)\)$/.exec(blk); assert.ok(named, 'a blocker names where to go: ' + blk);
  const path = named[1].split(', ');
  if (path[0] === 'More') assert.ok(more.includes('|' + path[1] + '|'), `"${path[1]}" is a row on the More screen: ${blk}`);
  else assert.ok(tabs.includes('|' + path[0] + '|'), `"${path[0]}" is a tab on the business screen: ${blk}`);
  assert.ok(!/Operations tab/.test(blk));
  if (/premises/.test(blk)) companyAction(s, b, 'premises'); else b.staff = [...(b.staff || []), { id: 'x', name: 'A Pharmacist', role: 'pharmacist', wageLocal: 1 }];
}
assert.equal(seen.length, 2, 'both blockers were seen: ' + seen.join(' / '));
assert.equal(companyOpenBlocker(b), null);
console.log('PASS v222-blocker-names-a-control');
