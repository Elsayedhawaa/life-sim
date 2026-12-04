// v223: gamiyaQuote is the one owner of a circle's monthly share, pot and payout month; joining charges and records exactly it.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { gamiyaQuote, joinGamiyaCircle } = await import('../src/systems/completeLifeSystems.js');
for (const country of ['egy', 'gbr', 'usa']) for (const tier of ['standard', 'wedding', 'property']) for (const slot of ['early', 'late']) {
  const S = createNewLifeState({ seed: 4, country, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2005; S.month = 3; S.player.age = 35; S.money.cash = 100000000;
  const q = gamiyaQuote(S, tier, slot);
  const before = S.money.cash;
  assert.ok(joinGamiyaCircle(S, tier, slot).ok, `${country} ${tier} ${slot} joins`);
  assert.equal(before - S.money.cash, q.monthly, `${country} ${tier} ${slot}: first share charged equals the quote`);
  assert.equal(S.gamiya.monthlyContribution, q.monthly);
  assert.equal(S.gamiya.potTotal, q.pot, `${country} ${tier} ${slot}: pot equals the quote`);
  assert.equal(S.gamiya.slotMonth, q.slotMonth, `${country} ${tier} ${slot}: payout month equals the quote`);
  assert.equal(q.pot, q.monthly * 10);
}
console.log('v223 gamiya quote equals join - OK');
