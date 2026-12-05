/* v486 - THE DOOR LIMIT ALWAYS HAS A SENTENCE. 'staff' is the word a shop with a short post writes, and it had no wording, so the
   busiest shortage a shop can have printed nothing at all; a month with any other word (a shop that moved premises writes 'moved')
   printed nothing either. Every limit now reads, and an unrecognised one says so rather than saying nothing. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doorLimitLine } from '../src/systems/businessEngine.js';

test('v486: every limit word a month can write has a sentence', () => {
  for (const limit of ['people', 'service', 'stock', 'staff', 'moved', 'not recorded', '', null, undefined]) {
    const line = doorLimitLine({ limit });
    assert.ok(String(line.sentence || '').trim().length > 0, `no sentence for limit ${JSON.stringify(limit)}`);
  }
});

test('v486: the staff limit names the team and the Team tab', () => {
  const line = doorLimitLine({ limit: 'staff' });
  assert.equal(line.limit, 'staff');
  assert.match(line.sentence, /team/i);
  assert.match(line.sentence, /Team tab/);
});

test('v486: an unknown limit still says something true rather than nothing', () => {
  const line = doorLimitLine({ limit: 'weather' });
  assert.equal(line.limit, 'weather');
  assert.match(line.sentence, /did not record/);
});
