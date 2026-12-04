// v223: the statement's household block never prints the same label on two rows. A shaped month
// prints "Your household" as the total with the base line and its causes indented under it (they
// still add up to the unit); a flat month keeps the full label on the single row and never prints
// the same figure twice. Fixture only - a synthesized settled month, no external save file.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';
const mk = () => {
  const S = createNewLifeState({ seed: 223, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 27; S.money.cash = 100000;
  S.money.lastMonthSummary = { income: 5000, tax: 100, housing: 200, living: 1000, livingBusiness: 0, debt: 0, support: 0, net: 3700, seasonLines: [{ label: 'Outside the season', amount: -60 }] };
  return S;
};
const slip = renderMonthlyCashflowSlipHtml(mk());
assert.ok(!slip.includes('Your household: living basket'), 'a shaped month totals under the short label');
assert.ok(slip.includes('Your household'), 'the total row still prints');
const baseCount = (slip.match(/Living basket, tuition, insurance/g) || []).length;
assert.equal(baseCount, 1, 'the base line prints once: ' + baseCount);
assert.ok(slip.includes('Outside the season'), 'the cause line prints');
const flat = mk();
delete flat.money.lastMonthSummary.seasonLines;
const flatSlip = renderMonthlyCashflowSlipHtml(flat);
assert.ok(flatSlip.includes('Your household: living basket, tuition, insurance'), 'a flat month keeps the full label');
const fig = (flatSlip.match(/Your household[^<]*<\/span><strong class="figs">(−?[\d,]+ EGP)/) || [])[1];
assert.ok(fig, 'the flat total carries a figure');
assert.equal(flatSlip.split(fig).length - 1, 1, 'the household figure prints once on a flat month: ' + fig);
console.log('v223 household total label - OK');
