// w437 - v422: a statement where nothing came in and nothing was charged says
// "No income yet" once, instead of three zero lines. Any real figure keeps the rows.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';
const mk = (age, sum) => { const S = createNewLifeState({ seed: 4, country: 'usa', birthYear: 1960, gender: 'm' }); ensureExtendedState(S); S.year = 1978; S.month = 9; S.player.age = age; S.money.lastMonthSummary = sum; return S; };
const zero = { income: 0, tax: 0, housing: 0, living: 0, debt: 0, support: 0, net: 0 };
const none = renderMonthlyCashflowSlipHtml(mk(18, zero));
assert.ok(/No income yet/.test(none), 'says no income yet');
assert.ok(!/Left over this month|Housing \(|Living Basket/.test(none), 'no zero rows');
assert.ok(!/\+0 USD|[^\d]0 USD/.test(none), 'no zero amounts');
assert.equal((none.match(/<div/g) || []).length, (none.match(/<\/div>/g) || []).length, 'balanced');
for (const [label, sum] of [['income', { ...zero, income: 900, net: 900 }], ['housing', { ...zero, housing: 300, net: -300 }], ['living', { ...zero, living: 200, net: -200 }], ['debt', { ...zero, debt: 50, net: -50 }], ['support', { ...zero, support: 40, net: -40 }]]) {
  const h = renderMonthlyCashflowSlipHtml(mk(30, sum));
  assert.ok(!/No income yet/.test(h), label + ': real figure keeps the normal statement');
  assert.ok(/Left over this month/.test(h), label + ': net row kept');
}
for (const [label, sum] of [['businessTax', { ...zero, businessTax: 70 }], ['payrollDeductions', { ...zero, payrollDeductions: 60 }], ['net only negative', { ...zero, net: -120 }], ['net only positive', { ...zero, net: 80 }], ['tax only', { ...zero, tax: 50 }]]) {
  const h = renderMonthlyCashflowSlipHtml(mk(30, sum));
  assert.ok(!/No income yet/.test(h), label + ': real figure keeps the normal statement');
}
assert.ok(/Nothing has been settled yet/.test(none) && !/last month/.test(none), 'wording');
/* a minor is unchanged (their own statement path) */
for (let a = 0; a < 18; a++) assert.ok(!/No income yet/.test(renderMonthlyCashflowSlipHtml(mk(a, zero))), 'minors keep their own statement at age ' + a);
/* zero income but a real bill is a normal statement */
console.log('w437 ok');
