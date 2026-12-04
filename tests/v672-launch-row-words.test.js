import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launchRowWords } from '../src/systems/businessMonthly.js';
test('v672: a launch row says its figure is the first month, and the steady figure says steady', () => {
  assert.equal(launchRowWords('full_time').figure, 'first month');
  assert.equal(launchRowWords('part_time').steady, 'a steady month');
  assert.ok(!/45%|full-time bill/.test(launchRowWords('part_time').partTime), 'no stale wage-bill ratio');
  assert.equal(launchRowWords('full_time').partTime, '');
});
