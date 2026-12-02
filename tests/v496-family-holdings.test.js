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
  const mine = computeNetWorthLocal(S);
  const held = parentsHoldLocal(S);
  assert.ok(html.includes(formatMoney(Math.round(mine), S.country, true)), `${year}: the card does not show his own net worth ${mine}`);
  assert.ok(html.includes(formatMoney(Math.round(f.netWorthLocal) + held, S.country, true)), `${year}: the family line does not include the parents`);
  assert.ok(html.includes(formatMoney(held, S.country, true)), `${year}: the card does not show what the parents hold`);
  assert.ok(!/>Family net worth</.test(html), `${year}: the old family line that left the parents out is still there`);
}
console.log('v496 family holdings ok');
