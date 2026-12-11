/* THE JOURNAL CENSUS. w392 stops the gate on the first line that passes three times in a life; this walks the same
   corpus and counts every line in every life, so the worst offenders are printed whether they fail or not, and the
   test fails if any line outside the ledger exemptions can reach a fourth saying.

   Why it is a gate and not a report: a branch that changes which scenes fire changes how often every other line is
   reached, and the last two reds in this area arrived exactly that way - the deportation sentence surfaced under the
   adult-child work, the kin job line and the mother's car under the placeholder-kin work. A branch that can push a
   line to a fourth saying should go red in the same run that caused it, which is what this file is in the gate list
   for.

   The exemptions are w392's own, deliberately the same pattern: a yearly record that prints that year's real figures
   (the pay review, the rent review, tuition) repeats by design, and its identity carries the year. Keep this pattern
   in step with tests/w392-corpus-repeat-cap.test.js; if one moves, both move. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';

const LEDGER = /^(Annual pay review at|Rent is reviewed yearly|Your parents paid another year of tuition|You and .* are drifting apart|.{1,30} has gone quiet|You called .* after about|You rang .* after about|After about # years|It has been about|Your landlord .{1,40} raised the rent on)/;
const C = ['egy', 'usa', 'gbr', 'deu', 'ind', 'bra', 'jpn', 'fra', 'can', 'aus', 'tur', 'uae'];
const CAP = 3;
let rs = 12345; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
const keyOf = (t) => {
  const s = String(t || '');
  const year = (s.match(/\(school year (\d{4})\)/) || [])[1] || '';
  const body = s.replace(/[\d,.]+/g, '#').slice(0, 80);
  return year ? `${body} @${year}` : body;
};

/* worst case per line, and the life that produced it */
const worst = new Map();
let lives = 0;
for (const POL of ['fix', 'rnd']) C.forEach((c, i) => {
  const S = createNewLifeState({ seed: (POL === 'rnd' ? 9500 : 9000) + i, country: c, birthYear: 1990, gender: i % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'monthly';
  const per = new Map(); let lastId = null;
  const drain = () => {
    const out = [];
    for (const e of S.journal) { if (e.id === lastId) break; out.push(e); }
    if (S.journal[0]) lastId = S.journal[0].id;
    for (const e of out) { const k = keyOf(e.text); per.set(k, (per.get(k) || 0) + 1); }
  };
  for (let g = 0; g < 900 && S.player.age < 70 && !S.gameOver; g++) {
    if (S.activeScene) { try { resolveActiveSceneChoice(S, POL === 'rnd' ? Math.floor(rnd() * (S.activeScene.choices?.length || 1)) : (i % 3 ? 0 : (g % 2))); } catch (e) { S.activeScene = null; } }
    else advanceSingleTurn(S);
    drain();
  }
  lives++;
  for (const [k, n] of per) {
    const w = worst.get(k);
    if (!w || n > w.n) worst.set(k, { n, where: `${POL} ${c}` });
  }
});

const offenders = [...worst.entries()].filter(([k, w]) => w.n > CAP && !LEDGER.test(k)).sort((a, b) => b[1].n - a[1].n);
const near = [...worst.entries()].filter(([k, w]) => w.n === CAP && !LEDGER.test(k)).length;
console.log(`journal census: ${lives} lives, ${worst.size} distinct lines, ${offenders.length} over the cap, ${near} at the cap`);
console.log('worst offenders:');
for (const [k, w] of [...worst.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 15)) {
  console.log(`  x${w.n} ${LEDGER.test(k) ? '(ledger) ' : ''}${w.where}: ${k}`);
}
assert.equal(offenders.length, 0, `journal lines that can pass ${CAP} in one life:\n` + offenders.map(([k, w]) => `x${w.n} ${w.where}: ${k}`).join('\n'));
console.log('journal census ok: no line outside the ledger can pass three in a life');
