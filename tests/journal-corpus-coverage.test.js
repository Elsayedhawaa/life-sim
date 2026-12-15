/* JOURNAL CORPUS COVERAGE. The corpus gate is three shards over one shared
   module (tests/helpers/journal-corpus.mjs); this file is what stops a shard
   quietly dropping out. It asserts the corpus is still exactly twenty-four
   pairs, that the three shards' pair lists are disjoint and together are
   those twenty-four once each, and that all three shard files and this
   coverage file are named in scripts/release-gate-files.txt. Drop a shard
   from the gate list, or a pair from a shard, and this goes red. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAIRS, SHARDS } from './helpers/journal-corpus.mjs';

const key = ({ policy, country, index }) => `${policy} ${country} ${index}`;

assert.equal(PAIRS.length, 24, `journal corpus is twenty-four pairs, not ${PAIRS.length}`);
assert.equal(SHARDS.length, 3, `journal corpus has three shards, not ${SHARDS.length}`);

const seen = new Map();
SHARDS.forEach((pairs, shard) => {
  for (const pair of pairs) {
    assert.ok(!seen.has(key(pair)), `pair ${key(pair)} is in both shard ${seen.get(key(pair)) + 1} and shard ${shard + 1}`);
    seen.set(key(pair), shard);
  }
});
assert.equal(seen.size, 24, `the three shards together hold ${seen.size} pairs, not twenty-four`);
for (const pair of PAIRS) {
  assert.ok(seen.has(key(pair)), `pair ${key(pair)} is in no shard`);
}

const gateList = readFileSync(new URL('../scripts/release-gate-files.txt', import.meta.url), 'utf8')
  .split('\n').map((line) => line.trim()).filter(Boolean);
for (const file of [
  'journal-census-shard-1.test.js',
  'journal-census-shard-2.test.js',
  'journal-census-shard-3.test.js',
  'journal-corpus-coverage.test.js',
]) {
  assert.ok(gateList.includes(file), `${file} is not named in scripts/release-gate-files.txt`);
}

console.log('journal corpus coverage ok: twenty-four pairs, three disjoint shards, all four files in the gate list');
