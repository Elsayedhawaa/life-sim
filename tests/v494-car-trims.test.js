// v494: a trim row is not a separate car. The map pairs each trim with its base model, keeps the trim's own label, and lets a
// collapsed id still resolve so a saved garage and a sold car keep working. Nothing is paired on a guess.
import assert from 'node:assert/strict';
import { CAR_TRIM_OF, CAR_TRIM_LABEL, CAR_TRIM_UNMATCHED, resolveCarId } from '../src/data/carTrims.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

const ids = new Set(CARS_MEGA_CATALOG.map(c => c.id));

// 1) fifty of the check's fifty-three trims pair with a base row that exists; three are reported, not guessed
assert.equal(Object.keys(CAR_TRIM_OF).length, 50);
assert.equal(CAR_TRIM_UNMATCHED.length, 3);
assert.equal(Object.keys(CAR_TRIM_OF).length + CAR_TRIM_UNMATCHED.length, 53, 'every trim the check named is accounted for');

// 2) both ends of every pair are real catalogue rows, and a trim never points at itself
for (const [trimId, baseId] of Object.entries(CAR_TRIM_OF)) {
  assert.ok(ids.has(trimId), trimId + ' is a catalogue row');
  assert.ok(ids.has(baseId), baseId + ' is a catalogue row');
  assert.notEqual(trimId, baseId, trimId + ' does not point at itself');
}

// 3) every trim keeps its own label
for (const trimId of Object.keys(CAR_TRIM_OF)) assert.ok(CAR_TRIM_LABEL[trimId], trimId + ' keeps a variant label');

// 4) an old id resolves to the row that carries it now, and an untouched id resolves to itself
assert.equal(resolveCarId('car_839'), 'car_433');
assert.equal(resolveCarId('car_0'), 'car_0');
assert.equal(resolveCarId('car_does_not_exist'), 'car_does_not_exist');

console.log('v494-car-trims ok');
