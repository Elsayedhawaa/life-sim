/* "moved to another city in United Kingdom", "You called X in United Kingdom". A country that takes "the" gets it, in every person line. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const soul = await import('../src/systems/soulEngine.js');
const { callPerson } = soul;
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2000; S.month = 5; S.player.age = 30; S.player.vitals.energy = 100;
const p = Object.values(S.people).find(x => x.id !== 'player' && x.alive && x.age >= 18);
p.residenceCountry = 'gbr';
callPerson(S, p.id);
const line = (S.journal || []).map(j => j.text).find(t => /^You called/.test(t));
assert.ok(line, 'the call is journalled');
assert.ok(/ in the United Kingdom\b/.test(line) && !/(in|from|to) United Kingdom/.test(line), line);
assert.deepEqual(['gbr', 'usa', 'uae', 'nld', 'egy', 'deu'].map(soul.countryInSentence), ['the United Kingdom', 'the United States', 'the United Arab Emirates', 'the Netherlands', 'Egypt', 'Germany']);
console.log('v223 S5: countries read with their article - OK');
