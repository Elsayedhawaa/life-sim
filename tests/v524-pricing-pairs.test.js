import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordinarySaleFor, marginForDistrict, apartmentsAllowed, bestLandRow, landPriceOf, pairableLandRow } from '../src/data/egyptDevelopmentCosts.js';
import { getMarket } from '../src/data/propertyMarket.js';

test('v524: Cairo reads the one Fifth Settlement basis its market record carries, same as New Cairo', () => {
  const rec = getMarket('egy', 2026, 'cairo');
  const sale = ordinarySaleFor('Cairo');
  assert.equal(sale.perSqm, 35100);
  assert.equal(sale.perSqm, rec.newBuildPricePerSqm);
  assert.equal(landPriceOf(bestLandRow('Cairo')), rec.landPricePerSqm);
  for (const f of [5, 8]) assert.equal(marginForDistrict('Cairo', f).marginPct, marginForDistrict('Fifth Settlement', f).marginPct);
  assert.equal(marginForDistrict('Cairo', 5).marginPct, 24.8);
  assert.equal(marginForDistrict('Cairo', 8).marginPct, 32.9);
});

test('v524: the market strings no longer cite the old 67,600 compound average', () => {
  for (const c of ['cairo', 'new_cairo']) assert.doesNotMatch(String(getMarket('egy', 2026, c).source), /67,600/);
});

test('v524: Smouha is refused by name, with no margin, because its land rows are disowned', () => {
  assert.equal(pairableLandRow('Smouha'), null);
  assert.equal(marginForDistrict('Smouha', 5), null);
  assert.equal(marginForDistrict('Smouha', 8), null);
  const a = apartmentsAllowed('Smouha');
  assert.equal(a.allowed, false);
  assert.match(a.reason, /no ordinary street land listing/);
});

test('v524: a district with an ordinary land row is still priced', () => {
  assert.equal(apartmentsAllowed('Fifth Settlement').allowed, true);
  assert.ok(marginForDistrict('Heliopolis', 8) != null);
});

test('v524: Miami is refused by name: its Jadida row sits with the villa street and the other is a single large block', () => {
  assert.equal(pairableLandRow('Miami'), null);
  assert.equal(marginForDistrict('Miami', 5), null);
  assert.equal(apartmentsAllowed('Miami').allowed, false);
  assert.match(apartmentsAllowed('Miami').reason, /no ordinary street land listing/);
});
