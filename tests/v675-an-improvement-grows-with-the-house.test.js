// v675 - AN IMPROVEMENT GROWS WITH THE HOUSE IT IS IN. A finishing upgrade and a
// furnished room used to add into improvementNative, which the owner adds AFTER
// the house-price index, so a spend sat at its nominal cost for ever; a pool added
// into nativeValue, which the index moves. The same money in the same house gave
// two different answers, and the gap was the country's index. All three now go
// through addPropertyGrowthNative, so all three grow, and they grow by the
// country's index rather than by nothing.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { propertyValueLocal } = await import('../src/systems/propertyValue.js');
const { upgradePropertyFinishing, furnishPropertyRoom, installPropertyUpgrade } = await import('../src/systems/completeLifeSystems.js');
const { housePriceFactor } = await import('../src/data/economy.js');

function state(country) {
  const S = createNewLifeState({ seed: 41, country, birthYear: 1970, familyTier: 'rich', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 6;
  S.money.cash = 50000000;
  return S;
}
function house(country, nativeValue) {
  return { id: 'h1', catalogId: null, name: 'A family house', country, city: country === 'gbr' ? 'Manchester' : 'Cairo',
    areaM2: 140, shape: 'house', rooms: 4, conditionPct: 100, valueYear: 1995, nativeValue,
    improvementNative: 0, finishing: 'core_shell', gardenM2: 60, furnishedRooms: {}, upgrades: [], monthsLeft: 0 };
}

const acts = [
  ['finishing upgrade', (S, p) => upgradePropertyFinishing(S, p.id, 'standard')],
  ['furnished room', (S, p) => furnishPropertyRoom(S, p.id, 'living', 'modern')],
  ['pool', (S, p) => installPropertyUpgrade(S, p.id, 'pool')],
];

const seen = {};
for (const [country, value] of [['gbr', 200000], ['egy', 900000]]) {
  const index = housePriceFactor(country, 1998) / housePriceFactor(country, 1995);
  seen[country] = index;
  for (const [label, act] of acts) {
    const S = state(country);
    const prop = house(country, value);
    S.housing.properties = [prop];
    prop.valueInPlayerMoney = propertyValueLocal(S, prop); /* what the load path leaves, so the screens have a number */
    const valueBefore = prop.valueInPlayerMoney;
    const nativeBefore = prop.nativeValue;

    const res = act(S, prop);
    assert.ok(res && res.ok !== false, `${label} in ${country} went through: ${res && res.msg}`);

    const deltaNative = prop.nativeValue - nativeBefore;
    assert.ok(deltaNative > 0, `${label} in ${country} adds to the stored price: +${deltaNative}`);
    assert.equal(prop.improvementNative, 0, `${label} in ${country} no longer parks the spend outside the index`);
    const grew = propertyValueLocal(S, prop) - valueBefore;
    const expected = Math.round(deltaNative * index);
    assert.ok(Math.abs(grew - expected) <= 2, `${label} in ${country} grew by the country index: ${grew} vs ${expected}`);
  }
}
// The two countries must not give the same answer for the same money any more,
// and each must use its own index rather than 1.
assert.ok(seen.gbr > 1.25 && seen.gbr < 1.27, 'gbr index over these years: ' + seen.gbr.toFixed(4));
assert.ok(seen.egy > 1.29 && seen.egy < 1.31, 'egy index over these years: ' + seen.egy.toFixed(4));
assert.notEqual(seen.gbr, seen.egy, 'the two countries have different indices');
console.log('v675 improvements: finishing, furnishing and pool all grow, by the country index');
