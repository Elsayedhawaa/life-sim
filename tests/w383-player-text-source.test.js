// v383: player-facing source strings carry no dev voice. Comment lines are skipped
// (design-call comments stay in code). Fails with file:line.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const BAD = /GAME DESIGN|game anchor|\bGame (cash|limit|rule|end-service)\b|(?<![.'"])\bmodell?ed\b(?![:'"])|\bgame (number|numbers|tax|month|months|tuition|pathway|model|rule|rules|policy|budget|budgets|route|care|split)\b|game&#39;s|\bsimplified game\b|first noticed|\b[Gg]ame (relief|effects|rent|price|membership|course|residency|prescription|graduate)\b|\bthis game\b|\bgame models\b/;
const root = new URL('../src', import.meta.url).pathname;
const skip = new Set(['megaCareerEduMedical.js']);
const hits = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && !skip.has(f)) {
      let inBlock = false;
      fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        const t = line.trim();
        if (inBlock) { if (t.includes('*/')) inBlock = false; return; }
        if (t.startsWith('/*')) { if (!t.includes('*/')) inBlock = true; return; }
        if (t.startsWith('//') || t.startsWith('*')) return;
        if (BAD.test(line.replace(/\/\*.*?\*\//g, ''))) hits.push(`${path.relative(root, p)}:${i + 1}: ${line.trim().slice(0, 110)}`);
      });
    }
  }
})(root);
assert.equal(hits.length, 0, 'dev voice in source strings:\n' + hits.join('\n'));
console.log('w383 ok');
