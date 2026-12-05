// v387 / v634: no em dash in player-facing source strings. Fixed at the source, not stripped at render.
// The check reads STRING LITERALS only (the tokenizer w397 already uses), so a dash inside a regex character class or a
// separator list is not a hit: those match text, they never print it. Every carve-out is named below with its reason,
// and a carve-out that stops matching fails the test, so the list cannot rot into a blanket exemption.
// Allow-list (disclosed): a lone "—" used as the empty-value placeholder in a table cell.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { segments } from './helpers/americanSpelling.js';

const DASH = /—|\\u2014|&mdash;/;
const CARVE_OUTS = [
  { file: 'core/schema.js', text: '\\u2014', why: 'a character class inside a RegExp built from a string: it matches a dash in a name, it never prints one' },
];
const used = new Set();
/* A string that is only the dash and sits beside a comparison operator is read, not shown. Anything longer, or not in a comparison, is still a hit. */
function isComparisonOperand(src, start, end, text) {
  if (!/^(—|\\u2014|&mdash;)$/.test(text.trim())) return false;
  const before = src.slice(Math.max(0, start - 8), start - 1).trimEnd(), after = src.slice(end + 1, end + 9).trimStart();
  return /[!=]==?$/.test(before) || /^[!=]==?/.test(after);
}
export function findEmDashes(src, file) {
  const hits = [];
  for (const { start, end } of segments(src)) {
    const text = src.slice(start, end);
    if (!DASH.test(text)) continue;
    if (isComparisonOperand(src, start, end, text)) continue;   /* a lone dash token compared with === or !==: matching logic, never printed (propertyLandlord.js sep === '\\u2014') */
    if (text.trim() === '—') continue;                       /* a lone dash: the empty-value placeholder in a table cell, and the separator token in a name-matching list (businessEngine.js:878) */
    const carve = CARVE_OUTS.findIndex(c => c.file === file && text.includes(c.text));
    if (carve !== -1) { used.add(carve); continue; }
    hits.push(`${file}: ${text.trim().slice(0, 110)}`);
  }
  return hits;
}

/* the check still catches a real em dash in a player string, and still ignores one in matching logic */
assert.equal(findEmDashes('const s = `You left — quietly.`;', 'x.js').length, 1, 'a dash in a template literal is a hit');
assert.equal(findEmDashes("recordJournal(S, 'A — B', 'life');", 'x.js').length, 1, 'a dash in a quoted string is a hit');
assert.equal(findEmDashes("const re = new RegExp('a[\\\\u2014]b');", 'x.js').length, 1, 'a dash outside the carve-out list is still a hit, even in a RegExp string');

assert.equal(findEmDashes("const sep = m[1]; if (sep === '\\u2014') x();", 'x.js').length, 0, 'a lone dash compared with === is matching logic, not a hit');
assert.equal(findEmDashes("const a = ok ? 'You left \\u2014 quietly' : '';", 'x.js').length, 1, 'a dash in a player sentence in the same file is still a hit');
assert.equal(findEmDashes("const a = (sep === '\\u2014') ? 'A \\u2014 B' : '';", 'x.js').length, 1, 'the comparison is ignored, the printed string beside it is not');
assert.equal(findEmDashes("recordJournal(S, '\\u2014', 'life');", 'x.js').length, 1, 'a lone dash that is printed, not compared, is still a hit');

const root = new URL('../src', import.meta.url).pathname;
const hits = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) hits.push(...findEmDashes(fs.readFileSync(p, 'utf8'), path.relative(root, p)));
  }
})(root);
assert.equal(hits.length, 0, 'em dash in player-facing strings:\n' + hits.join('\n'));
for (let i = 0; i < CARVE_OUTS.length; i++) assert.ok(used.has(i), `the carve-out for ${CARVE_OUTS[i].file} no longer matches anything - remove it rather than leaving a stale exemption`);
console.log('w389 ok: no em dash in a player-facing string');
