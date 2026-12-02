/* Runs every tests/*.test.js file on its own and prints one line per file, then the counts. A red file never stops the
   run, so a standing red cannot hide a new one. Usage: node scripts/test-all.mjs [filter] [from:to]  (exit 1 if any file fails; from:to takes a slice of the sorted list) */
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
const filter = process.argv[2] || '';
let files = readdirSync('tests').filter(f => f.endsWith('.test.js') && f.includes(filter)).sort();
if (process.argv[3]) { const [a, b] = process.argv[3].split(':').map(Number); files = files.slice(a, b); }
let tests = 0, pass = 0, fail = 0; const red = [];
for (const f of files) {
  const r = spawnSync('node', ['--test', '--test-reporter=tap', 'tests/' + f], { encoding: 'utf8', timeout: 180000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const n = k => Number((out.match(new RegExp('^# ' + k + ' (\\d+)', 'm')) || [])[1] || 0);
  const t = n('tests'), p = n('pass'), x = n('fail');
  tests += t; pass += p; fail += x;
  if (x > 0 || r.status !== 0) { red.push(f); console.log('RED  ' + f + ' (' + x + ' failed)'); }
}
console.log(`files ${files.length}  tests ${tests}  pass ${pass}  fail ${fail}  red files ${red.length}${red.length ? ': ' + red.join(', ') : ''}`);
process.exit(red.length ? 1 : 0);
