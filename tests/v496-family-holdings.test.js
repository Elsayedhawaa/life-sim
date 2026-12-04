import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal } from '../src/core/schema.js';
import { ensureFamilyFortune, syncParentHoldings, parentsHoldLocal } from '../src/systems/familyFortune.js';
import { renderFamilyLedgerCardHtml } from '../src/ui/views.js';
import { formatMoney } from '../src/data/countries.js';

function life(year) {
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 30;
  S.money.cash = 200000; S.money.savings = 0;
  S.familyTier = 'wealthy';
  ensureFamilyFortune(S);
  const f = S.familyFortune;
  assert.ok(f, 'no family fortune to test');
  syncParentHoldings(S, f);
  return { S, f };
}

/* the holdings follow the fund down, not only up */
{
  const { S, f } = life(2026);
  const before = parentsHoldLocal(S);
  assert.ok(before > 0, 'the parents hold nothing to start with');
  f.fundLocal = Math.round(f.fundLocal * 0.1);
  syncParentHoldings(S, f);
  const after = parentsHoldLocal(S);
  assert.ok(after < before, `holdings did not fall with the fund: ${before} then ${after}`);
  assert.ok(after >= 0);
}

/* a rich family still holds more than he does: the ordering rule survives the fall */
{
  const { S, f } = life(2026);
  f.fundLocal = 0;
  syncParentHoldings(S, f);
  const mine = Math.max(0, S.money.cash) + Math.max(0, S.money.savings);
  assert.ok(parentsHoldLocal(S) >= mine * 3, 'the parents fell below three times his own money');
}

/* the card's own net worth line is the header figure, and the family line carries the parents */
for (const year of [1987, 2026]) {
  const { S, f } = life(year);
  const html = renderFamilyLedgerCardHtml(S);
  assert.ok(html, 'no family card');
  /* v223 - THE CARD PRINTS FULL FIGURES NOW. The compact expectation ("1.45M EGP") was a test of the old
     render; the card drops compact so the player reads the exact figure. */

  const mine = computeNetWorthLocal(S);
  const held = parentsHoldLocal(S);
  assert.ok(html.includes(formatMoney(Math.round(mine), S.country)), `${year}: the card does not show his own net worth ${mine}`);
  /* v629 - THE FAMILY LINE IS THE TOTAL, THE PARENTS' LINE IS ITS BREAKDOWN.
     This used to expect the family line to read the fund PLUS the parents' holdings, which double counts:
     familyFortune.js:110 builds netWorthLocal = company + fund + other, and syncParentHoldings fills the parents'
     savingsLocal out of that same fund, so parentsHoldLocal is a subset of the family line, not an addition to it.
     The expectation changed; the card did not. */
  /* v629 - THE FAMILY LINE INCLUDES THE PARENTS WITHOUT COUNTING THE FUND TWICE.
     The old expectation was netWorthLocal + held, which double counts: familyFortune.js:110 builds
     netWorthLocal = company + fund + other, and syncParentHoldings fills the parents' savingsLocal out of that same
     fund. The card's rule is the fund's net worth plus whatever the parents hold BEYOND the recorded fund, which is
     the only part that is not already inside it. The expectation changed; the card did not. */
  const familyLine = Math.round(f.netWorthLocal) + Math.max(0, held - (Number(f.fundLocal) || 0));
  assert.ok(html.includes(formatMoney(familyLine, S.country)), `${year}: the family line is the fund plus what the parents hold beyond it (${familyLine})`);
  assert.ok(html.includes(formatMoney(held, S.country)), `${year}: the card does not show what the parents hold`);
  assert.ok(!/>Family net worth</.test(html), `${year}: the old family line that left the parents out is still there`);
}
console.log('v496 family holdings ok');
