// v387: no em dash in player-facing source strings. Fixed at the source, not stripped at render.
// Allow-list (disclosed): a lone "—" used as the empty-value placeholder in a table cell.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = new URL('../src', import.meta.url).pathname;
const hits = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) {
      let inBlock = false;
      fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        const t = line.trim();
        if (inBlock) { if (t.includes('*/')) inBlock = false; return; }
        if (t.startsWith('/*')) { if (!t.includes('*/')) inBlock = true; return; }
        if (t.startsWith('//') || t.startsWith('*')) return;
        let code = line.replace(/\/\*.*?(\*\/|$)/g, '').replace(/\s\/\/\s.*$/, '').replace(/['"`]—['"`]/g, '');
        if (/sentenceStart/.test(code)) return; /* render-time sentence-start detector (a regex, not text) */
        if (/—|\\u2014|&mdash;/.test(code)) hits.push(`${path.relative(root, p)}:${i + 1}: ${code.trim().slice(0, 110)}`);
      });
    }
  }
})(root);
assert.equal(hits.length, 0, 'em dash in source strings:\n' + hits.join('\n'));
console.log('w389 ok');
