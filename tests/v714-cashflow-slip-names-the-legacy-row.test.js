// v714, updated by v676h (parent ruling, 5 Dec 2026): the legacy business row is converted to household money, so the slip no
// longer prints a note claiming it is in the shops' own currency. This is a test updated for the ruling, not a fault fixed.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderMonthlyCashflowSlipHtml } = await import('../src/ui/documents.js');
const { convertCurrency } = await import('../src/data/economy.js');
const { formatMoney } = await import('../src/data/countries.js');
const mk = () => { const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e9; return S; };
const legacy = { income: 40000, tax: 0, housing: 0, living: 0, debt: 0, support: 0, net: 28000, livingBusiness: 8000, incomeParts: [{ label: 'Salary', amount: 40000 }] };
const withShop = (country) => {
  const S = mk();
  const shop = createBusiness(S, 'cafe', 'Nile Roast', { mode: 'part_time' }).biz;
  shop.country = country; shop.figuresCurrency = country;
  shop.lastPL = { year: 2025, month: 2, revenue: 9000, costs: 7000, tax: 500, net: 1500, items: [], capacity: [] };
  S.career.businesses = [shop];
  S.money.lastMonthSummary = { ...legacy };
  return S;
};
/* the note that said "in their own currency" is gone: every figure on that row is converted before it prints */
const abroad = renderMonthlyCashflowSlipHtml(withShop('egy'));
assert.ok(!abroad.includes('doc-slip-note'), 'no note claims a converted row is in a foreign currency');
const expectedCosts = Math.round(convertCurrency(7500, 'egy', 'usa', 2025));
assert.ok(abroad.includes(`−${formatMoney(expectedCosts, 'usa')}`), 'the shop abroad prints its costs in household money');

/* v676h - ONE ROW, ONE UNIT. A revenue row booked at the shop's own figure prints converted, with the rate beside it, and the
   month's total income carries the same conversion; nothing stored is rewritten. */
{
  const S = withShop('egy');
  const shop = S.career.businesses[0];
  S.money.lastMonthSummary = { ...legacy, income: 9000, net: 28000, incomeParts: [{ label: `Business revenue: ${shop.name}`, amount: 9000 }] };
  const html = renderMonthlyCashflowSlipHtml(S);
  const home = Math.round(convertCurrency(9000, 'egy', 'usa', 2025));
  const rate = convertCurrency(1, 'egy', 'usa', 2025);
  assert.ok(html.includes(`+${formatMoney(home, 'usa')}`), 'the revenue row prints the household figure');
  assert.ok(html.includes(`${formatMoney(9000, 'egy')} at ${rate.toFixed(4)}`), 'and names the shop figure and the rate');
  assert.ok(html.includes(`+${formatMoney(home, 'usa')}`), 'the total income carries the conversion');
  /* a row that already names its rate was written converted and is left alone */
  const S2 = withShop('egy');
  S2.money.lastMonthSummary = { ...legacy, income: 9500, net: 28000, incomeParts: [{ label: `Business revenue: ${S2.career.businesses[0].name} (9,000 EGP at 5.0000)`, amount: 9500 }] };
  const h2 = renderMonthlyCashflowSlipHtml(S2);
  assert.ok(h2.includes(`+${formatMoney(9500, 'usa')}`), 'a converted row keeps its own figure');
  assert.equal((h2.match(/ at 5\.0000\)/g) || []).length, 1, 'and its label is not rewritten twice');
}
console.log('v714 cashflow slip names the legacy row (updated for v676h): ok');
