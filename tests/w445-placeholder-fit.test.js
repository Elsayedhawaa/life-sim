// w445: search placeholders must fit the input at 390px. The Job Market, Enterprises, Cars,
// Travel and Real Estate placeholders used to run 330-400px of text into 254px (or 141px for
// Cars) of room and were cut mid-word. Measured in a real browser at 390px; this guard keeps
// the source short. Limit 32 characters with any ${...} counted as 3 characters: tuning, set
// from the measured room (Cars 141px fits "Search car or brand", 19 chars; jobs 254px fits 30).
import fs from 'node:fs';
import assert from 'node:assert';
const src = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const LIMIT = { carQuery: 22, shopQuery: 16, jobQuery: 18 }; // narrow inputs: car 141px, shop 122px, jobs 119px of text room when the Qualified Only button shares the row (min input width 160px)
const re = /<input type="search" class="filter-input" data-filter="(\w+)" placeholder="([^"]*)"/g;
let m, n = 0;
while ((m = re.exec(src))) {
  const text = m[2].replace(/\$\{[^}]*\}/g, '000');
  assert.ok(text.length <= (LIMIT[m[1]] || 32), `filter placeholder too long (${text.length}): ${text}`);
  n++;
}
assert.ok(n >= 6, `expected the filter inputs, found ${n}`);
console.log(`w445 placeholder fit: ok (${n} filter inputs)`);
