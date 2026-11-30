// v388: after the em-dash sweep, no full clause is joined to the one before it by a comma.
// Looks for ", <subject> <word>" after a 5+ word run. Allow-list: leading adverbial phrases
// ("At the school sports day, <name> wins"), which are correct English.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const RE = /[a-z0-9)%], (He|She|They|It|We|There|This|That|Your|The|No|Nothing|\$\{[\w.?]*[Nn]ame\}|\$\{(boss|biz|employer|person)[\w.]*\}) [a-z]/g;
const ALLOW = /out of nowhere|At the school sports day|A year into married life|birthday passed without|Six months after the sofa|HEAD_OFFICE_STAFF/;
const root = new URL('../src', import.meta.url).pathname;
const hits = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && f !== 'megaCareerEduMedical.js') {
      let b = false;
      fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
        const t = l.trim();
        if (b) { if (t.includes('*/')) b = false; return; }
        if (t.startsWith('/*')) { if (!t.includes('*/')) b = true; return; }
        if (t.startsWith('//') || t.startsWith('*') || ALLOW.test(l)) return;
        for (const m of l.matchAll(RE)) {
          const seg = l.slice(Math.max(0, m.index - 60), m.index + 1).split(/[.!?`'"|>:;]/).pop();
          if (seg.trim().split(/\s+/).length >= 5) hits.push(`${path.relative(root, p)}:${i + 1}: ${l.slice(Math.max(0, m.index - 40), m.index + 50).trim()}`);
        }
      });
    }
  }
})(root);
assert.equal(hits.length, 0, 'comma splice:\n' + hits.join('\n'));
console.log('w391 ok');
