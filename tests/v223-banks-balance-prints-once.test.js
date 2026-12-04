// v223: on Banks, the savings balance prints on the savings card only and the loan balance under Loans only; the passbook keeps movements.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1968, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 30; S.money.cash = 2000000; S.money.savings = 3228;
S.money.savingsDepositsTotal = 1000; S.money.savingsInterestTotal = 643;
const t = renderFinanceTabHtml(S, { finSub: 'banks' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const balanceBlock = t.match(/BALANCE\s+3,228 EGP/gi) || [];
assert.equal(balanceBlock.length, 1, 'the savings card prints the balance');
assert.ok(!/Savings account 3,228 EGP/.test(t), 'the passbook does not repeat it');
assert.ok(!/Loans outstanding/.test(t), 'the passbook does not repeat the loan figure');
assert.ok(/Interest earned \+643 EGP/.test(t), 'the passbook keeps its movements');
console.log('v223 banks balance prints once - OK');
