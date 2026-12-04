/* James Turner's card: "Not seen since 2026" on the wall and "about 22 years" in the body, in 2049. One arithmetic. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { relationshipCauseRows } = await import('../src/systems/causeChains.js');
const { portraitWallTouchLabel } = await import('../src/ui/views.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 2010, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2049; S.month = 5; S.player.age = 39; S.player.birthYear = 2010; S.housing.mode = 'rent';
const p = { id: 'p_j', firstName: 'James', fullName: 'James Turner', role: 'friend', alive: true, rel: { affection: 60, trust: 60, respect: 60, chemistry: 60, lastContactYear: 2026, lastContactMonth: 10, lastContactTurn: 1, resentment: 0 } };
const wall = portraitWallTouchLabel(S, p);
assert.equal(wall, 'Not seen since 2026');
const row = relationshipCauseRows(S, p).find(r => r.label === 'Time apart');
assert.ok(row, 'there is a Time apart row');
const years = Number((row.detail.match(/about (\d+) years/) || [])[1]);
assert.equal(years, 2049 - 2026, 'the body counts the same years the wall does: ' + row.detail);
/* a short silence still reads in months */
p.rel.lastContactYear = 2048; p.rel.lastContactMonth = 9;
const near = relationshipCauseRows(S, p).find(r => r.label === 'Time apart');
assert.ok(near && /8 months/.test(near.detail), 'short gaps are unchanged: ' + (near && near.detail));
console.log('v223 S1: the body and the wall count the same years - OK');
