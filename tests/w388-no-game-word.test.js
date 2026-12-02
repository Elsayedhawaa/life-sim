// v386: the word "game" does not appear in player-facing source strings, except a short allow-list
// of real uses (a child's game, a business exit, product names, "mid-game", error messages, internal ids).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const ALLOW = /Make it a game|into a game|stays? in the game|mid-game|Game Boy|Dedicated Game Room|Base game|strategy game|Game rental|new Error|games|Co-op|gameOver|gameLoop|game_|gamepigeon|\.game\b|\bgame[:(=]/i;
const root = new URL('../src', import.meta.url).pathname;
const hits = [];
const modelledHits = [];
/* v524: "Modelled" in any case is developer vocabulary. "Modelled" with a capital fails anywhere in code; lower-case it fails when it opens a string or sentence or reads as prose ("a modelled decade factor"). 'modelled' as a bare data value ('modelled' in quotes) is a code flag, not text, and is left alone. */
const MODELLED = /(\bModelled\b|["'`>]\s*modelled\b(?!["'`])|[.!?]\s+modelled\b|[a-z,;)] modelled [a-z]|\bmodelled (?:from|on|at|by|as|range|ranges|estimate|decade|figure|value)\b)/;
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) {
      const skipGame = f === 'megaCareerEduMedical.js';
      let inBlock = false;
      fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        const t = line.trim();
        if (inBlock) { if (t.includes('*/')) inBlock = false; return; }
        if (t.startsWith('/*')) { if (!t.includes('*/')) inBlock = true; return; }
        if (t.startsWith('//') || t.startsWith('*')) return;
        if (/\$\{\/\*/.test(line)) return;
        const code = line.replace(/\/\*.*?\*\//g, '').replace(/\s\/\/\s.*$/, '');
        if (MODELLED.test(code)) modelledHits.push(`${path.relative(root, p)}:${i + 1}: ${code.trim().slice(0, 110)}`);
        if (!skipGame && /\bgames?\b/i.test(code) && !ALLOW.test(code)) hits.push(`${path.relative(root, p)}:${i + 1}: ${code.trim().slice(0, 110)}`);
      });
    }
  }
})(root);
assert.equal(hits.length, 0, 'the word "game" in player text:\n' + hits.join('\n'));
assert.equal(modelledHits.length, 0, 'the word "Modelled" in player text, say "an estimate":\n' + modelledHits.join('\n'));
console.log('w388 ok');
