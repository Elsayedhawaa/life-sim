// v2.45.x — his bug: "Changing everything between life standard dont change
// living basket and why there is a standing parent support while i am rich".
// The engine always scaled the basket by standard; the Finance card only
// showed the last SETTLED month, so clicks looked dead. Now a live preview
// line prices the standard immediately, and the Standing Parent Support row
// hides for wealthy/very_wealthy families (unless a transfer is running).
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v)=>store.set(k,String(v)), removeItem: k=>store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { livingBasketPreview } = await import('../src/systems/economyEngine.js');
const views = await import('../src/ui/views.js');
const renderFinance = views.renderFinanceTabHtml;

function life(tier, country = 'gbr', birthYear = 1965, seed = 5) {
  const S = createNewLifeState({ seed, country, birthYear, familyTier: tier, gender: 'm' });
  ensureExtendedState(S);
  S.year = 1989; S.month = 10; S.player.age = 24;
  return S;
}

// 1. The preview scales with the standard, in the right order, era-correct.
{
  const S = life('middle');
  const f = livingBasketPreview(S, 'frugal'), c = livingBasketPreview(S, 'comfortable'),
        g = livingBasketPreview(S, 'generous'), l = livingBasketPreview(S, 'lavish');
  assert.ok(f < c && c < g && g < l, `ordering ${f}/${c}/${g}/${l}`);
  assert.ok(Math.abs(l / f - 2.25 / 0.74) < 0.05, 'lavish/frugal ratio follows LIFESTYLE_MULTS');
  assert.ok(c > 100 && c < 500, `1989 UK comfortable basket plausible, got ${c}`);
}

// 2. The Finance card shows the live preview and it changes with the mode.
{
  const S = life('middle');
  const htmlC = renderFinance(S, {});
  assert.ok(/the living basket runs about/.test(htmlC), 'preview line renders');
  assert.ok(htmlC.includes(String(livingBasketPreview(S, 'comfortable'))), 'preview matches the mode');
  S.money.lifestyleMode = 'lavish';
  const htmlL = renderFinance(S, {});
  assert.ok(htmlL.includes(String(livingBasketPreview(S, 'lavish'))), 'preview follows the clicked standard');
}

// 3. Standing Parent Support: hidden for rich families, visible otherwise and
//    always visible while a transfer runs (so it can be cancelled).
{
  const rich = life('very_wealthy');
  assert.ok(!/support you send your parents/.test(renderFinance(rich, {})), 'hidden on a wealthy life');
  rich.money.remittanceMonthlyLocal = 142;
  assert.ok(/support you send your parents/.test(renderFinance(rich, {})), 'visible while a transfer runs');
  const mid = life('middle');
  assert.ok(/support you send your parents/.test(renderFinance(mid, {})), 'visible for ordinary families');
  const upper = life('upper_middle');
  assert.ok(/support you send your parents/.test(renderFinance(upper, {})), 'visible for upper-middle families');
}

console.log('ok v246 lifestyle preview');
