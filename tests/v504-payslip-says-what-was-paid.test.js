// The payslip prints no minus before a zero, a net note that matches the real split, and no benchmark paragraph.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { hireIntoJob } = await import('../src/systems/careerEducationEngine.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const mk = (gross) => { const S = createNewLifeState({ seed: 4, country: 'egy', birthYear: 1970, gender: 'm' }); ensureExtendedState(S); S.year = 1997; S.month = 4; S.player.age = 26;
  hireIntoJob(S, { id: 'x', employer: 'Test Co', title: 'Clerk', track: 'business', level: 0, monthlyGross: gross, reqDegrees: [], qualifiedByDegree: true }, { partTimeOnly: false }, { exactGross: gross }); S.career.job.monthlyGross = gross; return S; };
const text = (h) => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const low = text(renderWorkTabHtml(mk(35), {}));
assert.ok(!/-\s*0 EGP/.test(low), 'no minus before zero');
assert.ok(!/goes on tax and social insurance/.test(low), 'no tax-and-social sentence when no tax was due');
assert.ok(!/Benchmark for a mid-career/.test(low) && !/not an official statistic/.test(low), 'no benchmark paragraph');
const high = text(renderWorkTabHtml(mk(20000), {}));
/* v602 — the ratio printed once. The card used to say 16.5% of the gross paid on the total-deducted row and 17% of
   gross goes on tax and social insurance on the net take-home row: one slip.effectiveRate read at two precisions. */
assert.ok(!/goes on tax and social insurance/.test(high), 'the rate is not printed a second time on the net row');
assert.equal((high.match(/% of the gross paid/g) || []).length, 1, 'one rate on the card, on the total-deducted row');
assert.ok(/\d+(\.\d)?% of the gross paid/.test(high), 'and it is the computed rate, to one decimal');
/* v603 — the gap clause is exact only when these two rows are the whole gap, which is the same guard the Other
   deductions row uses. A card that prints that row must not also call the total the gap between gross and net. */
assert.ok(!(/Other deductions/.test(high) && /the gap between gross and net/.test(high)), 'the gap clause and the Other deductions row never print together');
assert.ok(/the gap between gross and net/.test(high), 'with no other deductions the total is the gap, and it says so');
assert.ok(!/Benchmark for a mid-career/.test(high));
console.log('ok');
{
  assert.ok(/No income tax was due this month\./.test(low), 'one clause when no tax was due');
  assert.ok(!/taxes income progressively|EGP40,000|0, no income tax/.test(low), 'the fiscal code is not taught on a payslip');
  console.log('ok2');
}
