/* A critic verdict and a competition result written in May 1997 said "this month" on the May 1998 screen. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderDecisionsHtml } = await import('../src/systems/businessDecisions.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5;
const biz = { id: 'b1', typeId: 'cafe', name: 'Cafe', country: 'egy', figuresCurrency: 'egy', level: 1, brandValue: 1000, repeatRate: 0.5, monthlyRev: 30000, monthlyCost: 20000, staff: [], history: [],
  lastCriticVerdict: { outcome: 'pan', year: 1997, month: 5, text: 'Pan. "Stale." 6 fewer customers a day this month, repeat customers -8%.' },
  lastCompetitionResult: { outcome: 'place', year: 1997, month: 5, text: 'Placed. one more person in every 100 comes in this month, repeat customers +5%.' } };
S.career.businesses = [biz];
const text = renderDecisionsHtml(S, biz).replace(/<[^>]+>/g, ' ');
assert.ok(text.includes('5/1997'), 'the verdicts are on screen: ' + text.slice(0, 300));
assert.ok(!/this month/.test(text), 'a verdict from a year ago does not say "this month"');
assert.ok(text.includes('that month'));
biz.lastCriticVerdict.year = 1998; biz.lastCriticVerdict.month = 5;
assert.ok(/6 fewer customers a day this month/.test(renderDecisionsHtml(S, biz).replace(/<[^>]+>/g, ' ')), 'the same month still says this month');
assert.ok(/this month/.test(biz.lastCompetitionResult.text), 'the stored text is not rewritten');
console.log('v223 T7: old verdicts say that month - OK');
