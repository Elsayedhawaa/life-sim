// P4 item 4 follow-up, found proving the number on his May 1998 save. The net worth line for held deposits converted each deposit
// from the property's country into the player's currency, but a stored deposit is ALREADY in the player's currency (findTenant
// converts it at signing). His two UK deposits were counted at the pound rate twice: the load drop read 658,393 where the deposits
// held come to 238,109. And a headline that falls on load now says why in the diary, once, on the first load after the update.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, netWorthLines } from '../src/core/schema.js';

function put(save) { const st = new Map([['world_life_2_save_v1', JSON.stringify(save)]]); globalThis.localStorage = { getItem: k => st.get(k) ?? null, setItem: (k, v) => st.set(k, v), removeItem: k => st.delete(k), _st: st }; }
const mk = (id, name, country, amount) => ({ id, name, shape: 'flat', country, valueLocal: 1000000, nativeValue: 100000, valueBaseLocal: 1000000, conditionPct: 85, rentedOut: true, tenantMode: 'long_term', landlord: { tenant: null, deposit: { months: 1, amountLocal: amount, held: true, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 12, count: 1, renewalOffered: false }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceModified: 2 } });
const S = createNewLifeState({ country: 'egy', seed: 31, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5;
S.housing.properties = [mk('p1', 'Terrace', 'gbr', 4308), mk('p2', 'Notting Hill', 'gbr', 93715), mk('p3', 'Villa', 'egy', 140086)];
delete S.housing.depositLiabilityNoted;

/* 1. Face value: the liability is the sum of what is held, in the player's currency, whatever country the home is in. */
assert.equal(netWorthLines(S).find(l => l.id === 'tenantDeposits').value, -(4308 + 93715 + 140086), 'every held deposit counts at face, a UK one is not converted again');

/* v676b (parent ruling, 5 Dec 2026): the load's own words are repairs, so they are kept in the repair log rather than the
   month feed. The guarantee each check below was written for is unchanged and is asserted against that log. Updated for that
   rule, not a fault fixed. */
/* 2. The load path says it once. */
const save = JSON.parse(JSON.stringify(S)); delete save.world;
put(save);
globalThis.__load = (await import('../src/core/gameLoop.js')).loadGameFromStorage;
const first = globalThis.__load();
const say = g => (g.repairLog || []).filter(j => /were being counted as yours/.test(j.text));
assert.equal(say(first).length, 1, 'the first load after the update says why the headline fell');
const t = say(first)[0].text;
assert.ok(t.includes('238,109'), 'it names the whole drop: ' + t);
for (const part of ['4,308', '93,715', '140,086', 'Terrace', 'Notting Hill', 'Villa']) assert.ok(t.includes(part), 'and each lease: ' + part);
assert.match(t, /cash has not moved/, 'and says cash is untouched');

/* 3. It cannot print again: the written-back save carries the flag. */
const again = JSON.parse(localStorage._st.get('world_life_2_save_v1'));
assert.equal(again.housing.depositLiabilityNoted, true, 'the save is written back with the line marked as said');
const second = loadGameFromStorage2(again);
assert.equal(say(second).length, 1, 'a second and third load add no second line');
const third = loadGameFromStorage2(JSON.parse(localStorage._st.get('world_life_2_save_v1')));
assert.equal(say(third).length, 1);
function loadGameFromStorage2(s) { put(s); return globalThis.__load(); }
console.log('P4 deposit: held deposits count at face value and the load says the drop once - OK');
