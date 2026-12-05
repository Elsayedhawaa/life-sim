// A revaluation that moves his wealth says so once, in his terms, and never twice.
// v676b: the notice is a load's own bookkeeping, so it is kept in the repair log rather than the month feed. Updated for that
// rule, not a fault fixed: the same three things are asserted, once, with both figures, and never again.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');

const count = (S) => [...(S.repairLog || []), ...(S.journal || [])].filter(e => String(e.text || '').includes('house-price history')).length;

const S = createNewLifeState({ country: 'egy', seed: 780, birthYear: 1960 });
S.player.age = 50; S.year = 2010;
S.housing.properties = [{ id: 'p1', name: 'Flat', country: 'egy', nativeValue: 1000000, valueYear: 1995, valueLocal: 1, furnishedRooms: {}, upgrades: [] }];
ensureExtendedState(S);
assert.equal(count(S), 1, 'the move is announced once');
assert.equal((S.journal || []).filter(e => String(e.text || '').includes('house-price history')).length, 0, 'the month feed holds no revaluation notice');
const line = [...(S.repairLog || []), ...(S.journal || [])].find(e => String(e.text || '').includes('house-price history')).text;
assert.match(line, /net worth (up|down) from [\d,]+ EGP to [\d,]+ EGP/, 'the line names the figure it replaced and the new one: ' + line);
for (let i = 0; i < 4; i++) ensureExtendedState(S);
assert.equal(count(S), 1, 'and never again on later loads');

const Q = createNewLifeState({ country: 'egy', seed: 781, birthYear: 1960 });
Q.player.age = 50; Q.year = 2010;
ensureExtendedState(Q);
assert.equal(count(Q), 0, 'nothing moved, nothing said');
console.log('ok property value load notice');
