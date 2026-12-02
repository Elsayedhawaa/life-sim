// v494: Egyptian prices come from the Egyptian price file. An official price is charged as-is, an estimate at its midpoint and
// labelled an estimate, and a row with no Egyptian figure is a converted number that says so.
import assert from 'node:assert/strict';
import { EGY_PRICE_ROWS, EGY_PRICE_SOURCE, egyPriceFor, egyPriceEgp, egyPriceLabel } from '../src/data/egyCarListPrices.js';

const official = Object.values(EGY_PRICE_ROWS).filter(r => r.kind === 'official');
const estimates = Object.values(EGY_PRICE_ROWS).filter(r => r.kind === 'estimate');
assert.equal(official.length, 202, 'rows with an official Egyptian price');
assert.equal(estimates.length, 13, 'rows with only a market estimate');

const sunny = egyPriceFor('car_68');
assert.equal(sunny.kind, 'official');
assert.equal(egyPriceEgp(sunny), 665000);
assert.ok(sunny.trim && sunny.effective, 'the trim and the effective date travel with the price');
assert.match(egyPriceLabel(sunny), /^Egyptian list price/);

const corsa = egyPriceFor('car_541');
assert.equal(corsa.kind, 'estimate');
assert.equal(egyPriceEgp(corsa), Math.round((corsa.low + corsa.high) / 2));
assert.match(egyPriceLabel(corsa), /market estimate, not a list price/);

assert.equal(egyPriceFor('car_does_not_exist'), null);
assert.equal(egyPriceEgp(null), null);
assert.match(egyPriceLabel(null), /converted price, not an Egyptian list price/);

for (const [id, row] of Object.entries(EGY_PRICE_ROWS)) {
  assert.ok(row.source, id + ' has a source');
  assert.equal(typeof row.trimMatched, 'boolean');
  assert.equal(typeof row.baseTrimPriced, 'boolean');
}
assert.equal(EGY_PRICE_SOURCE.length > 10, true);

console.log('v494-egypt-list-prices ok');
