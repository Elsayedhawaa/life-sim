/* The Work tab says what the freeze is (no raises) and the pay cut separately (pay at N%), the same two facts the crisis card gives.
   It no longer says "Pay frozen." beside a payslip that is cut, which read as opposites. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const { checkCareerConsequences } = await import('../src/systems/careerConsequences.js');
const { payPercentFor } = await import('../src/systems/worldEvents.js');
const { payFreezeSentence } = await import('../src/systems/moneyTruth.js');
const S = createNewLifeState({ seed: 777, country: 'egy', birthYear: 1974, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' });
ensureExtendedState(S); S.year = 2009; S.month = 6; S.player.age = 35;
S.career.employed = true; S.career.job = { employer: 'Test Bank', title: 'Clerk', track: 'finance', level: 1, monthlyGross: 20000, monthsInRole: 12, performance: 80, workMode: 'standard' };
checkCareerConsequences(S);
assert.ok(S.career.job.payFrozenUntilYear >= 2009, 'the warning set the raise freeze');
const html = renderWorkTabHtml(S).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
assert.ok(!/Pay frozen\./.test(html), 'the tab does not say Pay frozen.');
assert.ok(/No raises\./.test(html), 'the tab says No raises.');
const pct = payPercentFor(S, S.career.job);
assert.ok(pct !== 100 && html.includes('Pay is at ' + pct + '%'), 'the tab prints the same percentage as the function: ' + pct);
assert.equal(payFreezeSentence({ payFrozenUntilYear: 2010, payFreezeReason: 'The War in Ukraine' }), 'There are no raises through 2010. The War in Ukraine is the cause. Your gross does not rise while the freeze lasts.');
console.log('work tab no raises ok');
