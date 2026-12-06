/* v753 - THE AMERICAN VOLUME RATE IS SOURCED. CoStar's retail benchmark (Q3 2023 to Q2 2024) puts a dollar store and a home goods
   store at 300 dollars of sales per square foot a year, and Dollar General's own annual report agrees from the other direction:
   about 40.6 billion of sales over roughly 20,000 stores of 7,500 square feet is 271 a square foot a year. The row now carries
   that figure instead of the Egyptian anchor, and it says where it came from. Britain's row is still unsourced and still says so. */
import assert from 'node:assert/strict';
import test from 'node:test';
const { ITEMS_PER_SQM_PER_DAY, itemsPerSqmPerDayFor, shopItemsPerMonth } = await import('../src/data/shopVolume.js');

test('the American row is the sourced one', () => {
  const row = itemsPerSqmPerDayFor('usa');
  assert.equal(row.sourced, true, 'the row says it is sourced');
  assert.equal(Math.round(row.rate * 1000) / 1000, 10.939, '300 dollars a square foot a year, through the catalogue\'s 82-cent item');
  assert.ok(/CoStar/.test(row.basis), 'and it names the source in its own words');
});

test('it is bigger than the Egyptian anchor, and not wildly', () => {
  const usa = itemsPerSqmPerDayFor('usa'), egy = itemsPerSqmPerDayFor('egy');
  assert.ok(usa.rate > egy.rate, 'an American shop sells more per square metre than an Egyptian one');
  assert.ok(usa.rate / egy.rate > 1.2 && usa.rate / egy.rate < 2, 'and by a factor the two sources support, not by ten: ' + (usa.rate / egy.rate).toFixed(2));
});

test('a 250 square metre American shop', () => {
  assert.equal(shopItemsPerMonth(250, 'usa'), 82042, 'sells 82,042 items a month');
});

test('Britain is modelled, not sourced, and says which', () => {
  const gbr = itemsPerSqmPerDayFor('gbr');
  assert.equal(gbr.sourced, false, 'it is not a measured British rate');
  assert.equal(gbr.kind, 'estimated', 'it is an estimate, and that is its own word');
  assert.ok(/^An estimate/.test(gbr.basis), 'and the row says so in its first words');
});

test('a country with no row at all is unsourced too', () => {
  assert.equal(itemsPerSqmPerDayFor('zzz').sourced, false, 'an unknown country carries the anchor and says so');
  assert.equal(itemsPerSqmPerDayFor('zzz').kind, 'unsourced', 'and is unsourced, not modelled');
});
