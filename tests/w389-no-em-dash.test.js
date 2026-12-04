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
export function findEmDashes(src, file) {
  const hits = [];
  for (const { start, end } of segments(src)) {
    const text = src.slice(start, end);
    if (!DASH.test(text)) continue;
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
