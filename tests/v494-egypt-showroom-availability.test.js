// v494: the Egyptian showroom evidence, row by row. Every checked row carries a status and its evidence; a trim row names
// the base model it belongs to; nothing is claimed for a row the check could not settle.
import assert from 'node:assert/strict';
import {
  EGY_SOLD_NEW, EGY_SOLD_WEAK, EGY_CANNOT_ESTABLISH, EGY_NOT_SOLD, EGY_TRIM_OF, egyAvailabilityFor
} from '../src/data/egyptShowroomAvailability.js';

// 1) the counts the reviewer's file reports
assert.equal(Object.keys(EGY_SOLD_NEW).length, 110, 'sold new in Egypt');
assert.equal(Object.keys(EGY_SOLD_WEAK).length, 9, 'sold here but not in the distributor price list');
assert.equal(Object.keys(EGY_CANNOT_ESTABLISH).length, 117, 'cannot establish either way');
assert.equal(Object.keys(EGY_NOT_SOLD).length, 200, 'not sold in Egypt, unique rows');
assert.equal(Object.keys(EGY_TRIM_OF).length, 53, 'trim rows that are not separate cars');

// 2) every status carries the evidence it rests on
for (const set of [EGY_SOLD_NEW, EGY_SOLD_WEAK, EGY_CANNOT_ESTABLISH, EGY_NOT_SOLD]) {
  for (const [key, evidence] of Object.entries(set)) assert.ok(String(evidence).trim().length > 10, key + ': has evidence');
}

// 3) a trim names a base model, and never itself
for (const [key, base] of Object.entries(EGY_TRIM_OF)) {
  assert.ok(base && base.trim().length > 0, key + ': names a base model');
  assert.notEqual(key.split('|')[1], base, key + ': the base is not the trim itself');
}

// 4) the lookup answers each status, and answers nothing for a row nobody checked
assert.equal(egyAvailabilityFor('Audi', 'A6 Executive').status, 'trim');
assert.equal(egyAvailabilityFor('Audi', 'A6 Executive').base, 'A6');
assert.equal(egyAvailabilityFor('Aston Martin', 'DB11').status, 'not_sold');
assert.equal(egyAvailabilityFor('Audi', 'A4').status, 'sold_weak');
assert.equal(egyAvailabilityFor('Alpine', 'A110').status, 'cannot');
assert.equal(egyAvailabilityFor('Nonexistent', 'Car'), null);

// 5) no row is in two lists at once
const seen = new Map();
for (const [set, name] of [[EGY_SOLD_NEW, 'sold'], [EGY_SOLD_WEAK, 'weak'], [EGY_CANNOT_ESTABLISH, 'cannot'], [EGY_NOT_SOLD, 'not_sold'], [EGY_TRIM_OF, 'trim']]) {
  for (const key of Object.keys(set)) {
    assert.ok(!seen.has(key), key + ' appears in both ' + seen.get(key) + ' and ' + name);
    seen.set(key, name);
  }
}

console.log('v494-egypt-showroom-availability ok');
