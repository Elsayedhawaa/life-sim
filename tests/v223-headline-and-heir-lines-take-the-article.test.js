/* "1998 in United Kingdom: ..." in the journal. The year-headline line names the country with its article. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { getCountry } = await import('../src/data/countries.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
const c = getCountry('gbr'); const year = Object.keys(c.historicalHeadlines || {}).map(Number).find(y => y > 1960);
assert.ok(year, 'gbr has a headline year');
const S = createNewLifeState({ country: 'gbr', seed: 9, birthYear: year - 31, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = year - 1; S.month = 12; S.player.age = 30; S.cooldowns = S.cooldowns || {};
advanceSingleTurn(S);
const line = (S.journal || []).map(j => j.text).find(t => t.startsWith(year + ' in '));
assert.ok(line, 'the headline line is journalled');
assert.ok(line.startsWith(year + ' in the United Kingdom: '), line);
console.log('v223 S5b: headline line reads "in the United Kingdom" - OK');
