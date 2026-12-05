/* The rent cycle is said in words with its effect. A player reads "Rents falling: 12% below the baseline", never
   "Rents Falling (×0.88)", and the chart's own labels read as percentages, because a multiplier is how the engine
   holds a factor and not something anyone can act on. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderMarketCardHtml, renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const strip = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const mk = (state, rentIndex) => {
  const S = createNewLifeState({ country: 'egy', seed: 3, birthYear: 1972 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5;
  const prop = { id: 'p', name: 'Flat', country: 'gbr', nativeValue: 400000, valueYear: 1995, valueLocal: 3000000, rentedOut: true, tenantMode: 'long_term', conditionPct: 100, areaM2: 120 };
  S.housing.properties = [prop];
  S.housing.currentHomeId = 'elsewhere';
  S.propertyMarket = { gbr: { state, label: state[0].toUpperCase() + state.slice(1), rentIndex, priceIndex: 1, history: [{ year: 1996, month: 1, rentIndex: 1, state: 'stable' }, { year: 1998, month: 5, rentIndex, state }] } };
  return { S, prop };
};

const falling = mk('falling', 0.88);
const ftext = strip(renderLandlordSectionHtml(falling.S, falling.prop));
assert.match(ftext, /Rents falling: 12% below the baseline/, 'the cycle is said in words with its effect: ' + ftext.slice(0, 500));
assert.ok(!/×\s*\d/.test(strip(renderMarketCardHtml(falling.S)) + ftext), 'no bare multiplier on the card or the chart');

const rising = mk('rising', 1.11);
const rtext = strip(renderLandlordSectionHtml(rising.S, rising.prop));
assert.match(rtext, /Rents rising: 11% above the baseline/, 'a rise says its size: ' + rtext.slice(0, 500));

const stable = mk('stable', 1);
const stext = strip(renderLandlordSectionHtml(stable.S, stable.prop));
assert.match(stext, /Rents steady/, 'a cycle that has not moved says so in words');
assert.ok(!/×\s*1\b/.test(stext), 'and never prints "(×1)"');

/* The chart says the same thing: percentages, and a note a player can read. */
const chart = renderMarketCardHtml(falling.S);
assert.match(chart, /0% means rents have not moved/, 'the chart explains its own baseline in words');
assert.match(chart, /1998: −12%/, 'the point is labelled as a percentage');
console.log('PASS v676aq-rent-cycle-said-as-words-not-a-multiplier');
