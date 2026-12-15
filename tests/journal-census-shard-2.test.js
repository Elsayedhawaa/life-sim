/* JOURNAL CENSUS SHARD 2 of 3. This shard owns every third life of the
   twenty-four-life corpus (pair position modulo 3, see SHARDS in
   tests/helpers/journal-corpus.mjs) and asserts BOTH old verdicts on its
   own lives: the census verdict from tests/journal-line-census.test.js (no
   line outside the ledger above three in a life, worst offenders printed
   whether they fail or not) and the w392 verdict from
   tests/w392-corpus-repeat-cap.test.js (the flat list of lines fired more
   than three times in a life). A shard prints its own worst table, because
   it cannot see the other shards' lives; pass or fail is unaffected, since
   any offender in any life fails the shard that owns that life. */
import assert from 'node:assert/strict';
import { CAP, LEDGER, SHARDS, runPairs, censusVerdict, repeatVerdict } from './helpers/journal-corpus.mjs';

const pairs = SHARDS[1];
const { counts } = runPairs(pairs);
const { offenders, near, worst } = censusVerdict(counts);
const bad = repeatVerdict(counts);

console.log(`journal census shard 2: ${counts.length} lives, ${worst.size} distinct lines, ${offenders.length} over the cap, ${near} at the cap`);
console.log('worst offenders:');
for (const [k, w] of [...worst.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 15)) {
  console.log(`  x${w.n} ${LEDGER.test(k) ? '(ledger) ' : ''}${w.where}: ${k}`);
}
assert.equal(offenders.length, 0, `journal lines that can pass ${CAP} in one life:\n` + offenders.map(([k, w]) => `x${w.n} ${w.where}: ${k}`).join('\n'));
assert.equal(bad.length, 0, 'journal lines fired more than 3 times in a life:\n' + bad.join('\n'));
console.log('journal census shard 2 ok: no line outside the ledger can pass three in a life');
