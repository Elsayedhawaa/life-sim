import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal, netWorthLines, businessLineLabel } from '../src/core/schema.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
/* v505 - NET WORTH HAS ONE OWNER: netWorthLines. The header number is the sum of the named lines, and the game loop records
   those lines once before each monthly turn. Labelled fixture: a new UK life with 12,000 cash. */
const S = createNewLifeState({ country: 'gbr', seed: 505, birthYear: 1990 });
ensureExtendedState(S); S.money.cash = 12000; S.money.savings = 30000;
S.year = 2020; S.month = 3; S.player.age = 30; S.activeScene = null; S.sceneQueue = [];
const lines = netWorthLines(S);
assert.ok(lines.length > 0 && lines.every(l => l.id && l.label && Number.isFinite(l.value)), 'every line is named and numeric');
assert.equal(computeNetWorthLocal(S), lines.reduce((n, l) => n + l.value, 0), 'the header number is the sum of the lines');
assert.equal(typeof businessLineLabel, 'function', 'businessLineLabel loads from core/schema.js');
assert.equal(typeof businessLineLabel({ name: 'Test Roastery' }), 'string');
delete S.netWorthLastMonth;
const before = netWorthLines(S);
advanceSingleTurn(S);
const rec = S.netWorthLastMonth;
assert.ok(rec && rec.lines, 'a played month records the lines');
assert.equal(rec.year, 2020); assert.equal(rec.month, 3);
for (const l of before) assert.ok(l.id in rec.lines, `recorded line ${l.id}`);
console.log('v505 ok: one owner, lines sum to the header, month records them');
