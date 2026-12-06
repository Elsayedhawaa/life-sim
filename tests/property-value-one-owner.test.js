// One owner for what a home is worth: the card, net worth and the estate split read the same number, and
// an improvement adds to the home instead of re-valuing it and throwing away the market move.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, computeNetWorthLocal } = await import('../src/core/schema.js');
const { convertCurrency, housePriceFactor } = await import('../src/data/economy.js');

const S = createNewLifeState({ country: 'egy', seed: 771, birthYear: 1960 });
ensureExtendedState(S);
S.player.age = 50; S.year = 2010;
const prop = { id: 'p1', name: 'Flat', country: 'egy', nativeValue: 1000000, valueYear: 1995, furnishedRooms: {}, upgrades: [] };
S.housing.properties = [prop]; S.housing.mode = 'owned';

const grown = Math.round(1000000 * ((housePriceFactor('egy', 2010) || 1) / (housePriceFactor('egy', 1995) || 1)));
assert.notEqual(grown, 1000000, 'the fixture spans a real move in the price curve');

const { propertyValueLocal, addPropertyImprovementNative } = await import('../src/systems/propertyValue.js');
prop.valueInPlayerMoney = propertyValueLocal(S, prop);
const onCard = prop.valueInPlayerMoney;
assert.equal(onCard, Math.round(convertCurrency(grown, 'egy', S.country, S.year)), 'the card shows the market value at this year');

addPropertyImprovementNative(S, prop, 200000);
const afterImprovement = prop.valueInPlayerMoney;
assert.ok(afterImprovement > onCard, 'the improvement adds value');
assert.equal(afterImprovement, Math.round(convertCurrency(grown + 200000, 'egy', S.country, S.year)), 'the improvement is added to the market value, not substituted for it');
console.log('ok property value one owner');
