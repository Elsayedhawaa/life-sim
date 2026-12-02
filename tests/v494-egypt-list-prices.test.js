// v494: in Egypt the distributor's own price is the price; the unsourced class-based customs multiplier is gone; a row with no
// Egyptian price is shown as a converted figure and says so.
import assert from 'node:assert/strict';
import { EGY_CAR_LIST_PRICES, egyListPriceFor, egyModelLabel, EGY_CAR_LIST_PRICE_SOURCE } from '../src/data/egyCarListPrices.js';

// 1) the four Audi rows carry the distributor's EGP figures from 16 April 2026
assert.equal(egyListPriceFor('Audi', 'A6').egp, 4749000);
assert.equal(egyListPriceFor('Audi', 'Q7').egp, 5750000);
assert.equal(egyListPriceFor('Audi', 'A6 Executive').egp, 5249000);
assert.equal(egyListPriceFor('Audi', 'Q7 S-Line').egp, 5750000);
for (const row of Object.values(EGY_CAR_LIST_PRICES)) assert.equal(row.source, EGY_CAR_LIST_PRICE_SOURCE);

// 2) the Egyptian trim label replaces the catalogue's non-Egyptian wording
assert.equal(egyModelLabel('Audi', 'A6 Executive'), 'A6 S-Line Plus');
assert.equal(egyModelLabel('Audi', 'Q7 S-Line'), 'Q7 S-Line 2.0L');
assert.equal(egyModelLabel('Audi', 'A6'), 'A6');

// 3) a model with no Egyptian price says so instead of inventing one
assert.equal(egyListPriceFor('Toyota', 'Corolla'), null);
assert.equal(egyModelLabel('Toyota', 'Corolla'), 'Corolla');

console.log('v494-egypt-list-prices ok');
