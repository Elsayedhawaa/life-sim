// The landlord panel states the rent cycle as rents. It prints no price figure and no price claim next to homes whose values it does not control.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderMarketCardHtml } = await import('../src/ui/propertyLandlord.js');
const S = createNewLifeState({ country: 'egy', seed: 3, birthYear: 1972 }); ensureExtendedState(S);
S.housing.properties = [{ id: 'p', name: 'Flat', country: 'gbr', nativeValue: 400000, valueYear: 1995, valueLocal: 3000000 }];
S.propertyMarket = { gbr: { state: 'falling', label: 'Falling', line: 'Prices and rents are falling, buyers get a bargain, landlords earn less.', rentIndex: 0.9, priceIndex: 0.88, history: [] } };
const html = renderMarketCardHtml(S);
assert.ok(html.includes('rental market: Falling'), 'named as the rental market');
assert.ok(!/Prices ×|Prices and|0\.88/.test(html), 'no price figure or price claim');
/* v223: the player reads the state in words; "Rent index" is the engine's name for the figure */
assert.ok(!/Rent index/.test(html), 'no rent index jargon');
assert.ok(/rents are falling/i.test(html), 'the state is said in words');
console.log('landlord panel says rents: ok');
