// The social-insurance note prints the share actually taken, and the pension inside it, never the nominal rate.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { computePayslip } = await import('../src/data/economy.js');
const { readFileSync } = await import('node:fs');
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(!src.includes('slip.socialPct * 100'), 'the nominal rate is no longer printed');
assert.ok(src.includes('slip.socialSecurity / slip.gross * 100'), 'the label is the taken amount over gross');
for (const g of [20, 35]) { const s = computePayslip(g, 'egy', 1997, true); assert.ok(s.pensionContribution <= s.socialSecurity); console.log(g, s.socialSecurity, s.pensionContribution, (s.socialSecurity / s.gross * 100).toFixed(1) + '%'); }
console.log('ok');
