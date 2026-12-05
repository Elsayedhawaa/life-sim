/* era-c1 0057: one series per country, used everywhere.
   A home's value grew on consumer prices in a country with no house-price series, while the market line beside it read the
   market cycle. One screen, two stories about the same house: a 12.15% gain on the card and "house prices strong" on the
   line. The value now grows on the same series the country's market line reads, and a save that grew on the old one is
   moved onto the new one once.
   The guarantee: no screen can disagree with another about which way this country's house prices went, and a country with
   a real house-price series is untouched. */
import assert from 'node:assert/strict';
import { housePriceGrowth } from '../src/systems/economyEngine.js';
import { housePriceFactor, hasHousePriceSeries } from '../src/data/economy.js';
import { computeMarketState } from '../src/systems/propertyLandlord.js';
import { migrateEgyptMarketSeries } from '../src/core/gameLoop.js';

/* 1. Egypt has no series of its own, and the United States does */
assert.equal(hasHousePriceSeries('egy'), false, 'Egypt has no public house-price series');
assert.equal(hasHousePriceSeries('usa'), true, 'the United States does');

/* 2. Egypt grows on the market cycle, which is the series its market line reads */
for (const y of [1997, 1998, 1999, 2005, 2012, 2026]) {
  const want = computeMarketState({ year: y }, 'egy').priceIndex / computeMarketState({ year: y - 1 }, 'egy').priceIndex - 1;
  assert.ok(Math.abs(housePriceGrowth('egy', y) - want) < 1e-9, `Egypt ${y} grows on the market cycle (${(want * 100).toFixed(2)}%)`);
}

/* 3. and it no longer grows on consumer prices, which is the bug: the two disagreed in direction */
const cpi = (y) => (housePriceFactor('egy', y) / housePriceFactor('egy', y - 1)) - 1;
let differed = 0;
for (let y = 1990; y <= 2026; y++) if (Math.abs(housePriceGrowth('egy', y) - cpi(y)) > 1e-9) differed++;
assert.ok(differed > 20, 'the value path and the consumer path are different series now: ' + differed + ' of 37 years differ');

/* 4. a country with a real series is unchanged by this */
for (const y of [1999, 2008, 2020]) {
  const want = housePriceFactor('usa', y) / housePriceFactor('usa', y - 1) - 1;
  assert.ok(Math.abs(housePriceGrowth('usa', y) - want) < 1e-9, 'the United States still grows on its own house-price series in ' + y);
}

/* 5. the migration moves a home that grew on the old path onto the new one, once, and says so */
const prop = { country: 'egy', name: 'Katameya Heights, Private-Pool Villa', nativeValue: 13056469, valueYear: 1998, valueLocal: 0 };
const S = { country: 'egy', year: 2006, month: 1, housing: { properties: [prop] }, journal: [], migrations: {} };
const oldRatio = housePriceFactor('egy', 2006) / housePriceFactor('egy', 1998);
const newRatio = computeMarketState({ year: 2006 }, 'egy').priceIndex / computeMarketState({ year: 1998 }, 'egy').priceIndex;
migrateEgyptMarketSeries(S);
assert.equal(prop.nativeValue, Math.round(13056469 * (newRatio / oldRatio)), 'the home lands on the market series');
const line = String((S.journal[0] || {}).text || '');
assert.ok(/consumer prices instead of the series this country's house prices use/.test(line), 'the journal says why: ' + line);
assert.ok(/Katameya Heights/.test(line), 'and names the home');
assert.ok(!/net worth/i.test(line), 'and never recites his net worth');
const after = prop.nativeValue;
migrateEgyptMarketSeries(S);
assert.equal(prop.nativeValue, after, 'the move happens once per save');
/* a country with a real series is left alone */
const us = { country: 'usa', year: 2006, month: 1, housing: { properties: [{ country: 'usa', nativeValue: 300000, valueYear: 1998 }] }, journal: [], migrations: {} };
migrateEgyptMarketSeries(us);
assert.equal(us.housing.properties[0].nativeValue, 300000, 'a home in a country with a real series is untouched');

console.log('era-c1 0057 pass: Egypt grows on the market cycle, the US on its own series, and the villa moves once onto the one series');
