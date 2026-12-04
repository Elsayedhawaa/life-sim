// One scale for the credit score: no writer clamps it by hand, and none can lift it past the ceiling the next payment enforces.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const { adjustCreditScore, CREDIT_SCORE_MIN, CREDIT_SCORE_MAX } = await import('../src/systems/creditScoreScale.js');

assert.equal(CREDIT_SCORE_MAX, 850);
const S = { money: { creditScore: 845 } };
assert.equal(adjustCreditScore(S, +6), 850, 'a good event cannot lift past the ceiling');
assert.equal(adjustCreditScore(S, -12), 838, 'so the next payment costs exactly what it says, not 12 plus the overshoot');
S.money.creditScore = 310; assert.equal(adjustCreditScore(S, -30), CREDIT_SCORE_MIN);
S.money.creditScore = undefined; assert.equal(adjustCreditScore(S, 5), 605, 'a missing score starts from 600, never NaN');
S.money.creditScore = 880; assert.equal(adjustCreditScore(S, 0), 850, 'a stored score above the scale comes back onto it on its next move');

/* No file writes the score with its own clamp any more. */
const hits = [];
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.js') && !p.endsWith('creditScoreScale.js')) { const t = fs.readFileSync(p, 'utf8'); if (/creditScore\s*=\s*clamp\(/.test(t) || /creditScore[^;\n]*300,\s*900/.test(t)) hits.push(p); } } };
walk('src');
assert.deepEqual(hits, [], 'hand-clamped credit score writers remain: ' + hits.join(', '));
console.log('ok credit score one scale');
