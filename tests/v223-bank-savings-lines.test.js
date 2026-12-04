// v223: the savings card says the plain fact once (it is used first if a bill would leave cash short)
// and the "Where it came from" line drops zero legs and prints only when it combines two non-zero
// facts. Fixture only.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
const mk = () => { const S = createNewLifeState({ seed: 223, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 27; S.money.cash = 100000; S.money.savings = 3228; return S; };
const S = mk();
S.money.savingsInterestTotal = 643; S.money.savingsDepositsTotal = 0; S.money.savingsWithdrawalsTotal = 0;
let html = renderFinanceTabHtml(S, { finSub: 'banks' });
assert.ok(!html.includes('auto-protects against overdrafts'), 'the jargon is gone');
assert.ok(html.includes('used first if a bill would leave your cash short'), 'the plain fact prints');
assert.equal((html.match(/used first if a bill would leave your cash short/g) || []).length, 1, 'said once');
assert.ok(!html.includes('Where it came from:'), 'interest-only history prints no line');
assert.ok(!/0 EGP you moved here/.test(html), 'no zero leg');
const T = mk();
T.money.savingsDepositsTotal = 1000; T.money.savingsInterestTotal = 50; T.money.savingsWithdrawalsTotal = 0;
html = renderFinanceTabHtml(T, { finSub: 'banks' });
assert.ok(/Where it came from: 1,000 EGP you moved here[\s\S]*\+ 50 EGP interest earned/.test(html), 'two non-zero facts print');
console.log('v223 bank savings lines - OK');
