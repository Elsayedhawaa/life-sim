// The revaluation notice is written after the load's repairs, so its figure is the header's figure on the same screen.
// v676b: a load's notice about its own bookkeeping is kept in the repair log, not the month feed. Updated for that rule, not a
// fault fixed: the same facts are asserted, once, with the header's figure, and never twice.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, computeNetWorthLocal } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { SAVE_KEY } = await import('../src/core/saveSafety.js');
const { formatMoney } = await import('../src/data/countries.js');

const S = createNewLifeState({ country: 'egy', seed: 782, birthYear: 1960 });
ensureExtendedState(S);
S.player.age = 40; S.year = 1997; S.money.cash = 5_000_000;
const biz = createBusiness(S, 'cafe', 'Corner', { mode: 'full_time' }).biz;
/* a shop abroad whose books were kept in the household's money: the load moves it onto its own country's money */
biz.country = 'gbr'; biz.figuresCurrency = S.country;
/* the stale home goes in last: opening a business already runs the revaluation, which would announce and set the flag */
S.housing.properties = [{ id: 'p1', name: 'Flat', country: 'egy', nativeValue: 1000000, valueYear: 1995, valueLocal: 1, furnishedRooms: {}, upgrades: [] }];
S.migrations = { ...(S.migrations || {}) }; delete S.migrations.propertyValueOwnerAnnounced; S.journal = (S.journal || []).filter(e => !String(e.text || '').includes('house-price history'));
const raw = JSON.stringify(S);
store.set(SAVE_KEY, raw);

/* precondition: the load's business repair really moves his net worth, or this test proves nothing */
const probe = JSON.parse(raw);
ensureExtendedState(probe);
const beforeRepair = computeNetWorthLocal(probe);

const L = loadGameFromStorage();
const header = computeNetWorthLocal(L);
assert.notEqual(header, beforeRepair, 'the repair moves net worth, so the order matters: ' + beforeRepair + ' vs ' + header);

const lines = [...(L.repairLog || []), ...(L.journal || [])].filter(e => String(e.text || '').includes('house-price history'));
assert.equal((L.journal || []).filter(e => String(e.text || '').includes('house-price history')).length, 0, 'the month feed holds no revaluation notice');
assert.equal(lines.length, 1, 'the revaluation is announced once');
assert.ok(lines[0].text.includes(`to ${formatMoney(header, L.country)}.`), 'the line prints the figure the header prints: ' + lines[0].text + ' / header ' + header);

/* the repaired save carries the line, and a second load says nothing more */
const again = loadGameFromStorage();
assert.equal([...(again.repairLog || []), ...(again.journal || [])].filter(e => String(e.text || '').includes('house-price history')).length, 1, 'never twice');
console.log('ok property notice after repairs');
