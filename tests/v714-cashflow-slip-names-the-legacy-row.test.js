// v714: a statement booked before the shops' books were converted says so, under the row it describes, and changes no figure.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderMonthlyCashflowSlipHtml } = await import('../src/ui/documents.js');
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
const abroad = renderMonthlyCashflowSlipHtml(withShop('egy'));
assert.ok(abroad.includes('doc-slip-note'), 'a legacy month with a shop abroad is named');
assert.ok(abroad.includes('the figures for the shops abroad on this row are in their own currency, and the row carries running costs and tax together.'), 'in those words');
assert.equal(abroad.split('doc-slip-note').length - 1, 1, 'once');
const note = (abroad.match(/<div class="doc-slip-note">([\s\S]*?)<\/div>/) || [])[1] || '';
assert.doesNotMatch(note, /\d/, 'the note states no figure of its own');
assert.ok(!renderMonthlyCashflowSlipHtml(withShop('usa')).includes('doc-slip-note'), 'a home shop needs no note');
{
  const S = withShop('egy');
  S.money.lastMonthSummary = { ...legacy, bizHomeMoney: true };
  assert.ok(!renderMonthlyCashflowSlipHtml(S).includes('doc-slip-note'), 'a converted month needs no note');
}
console.log('v714 cashflow slip names the legacy row: ok');
