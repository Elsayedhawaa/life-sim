import assert from 'node:assert/strict';
/* v223 - "BUSINESSES LAST MONTH" PRINTS THE HOUSEHOLD'S MONEY. The strip printed each business's lastPL net, which is in the business's own
   book currency, under the household's label: a Manchester shop that lost 775 GBP read "Manchester net -775 EGP" where the ledger books
   -4,113 EGP. The strip now prints the household figure converted at the year's rate and the book figure and the rate beside it when the
   two differ: "-4,113 EGP (-775 GBP at 5.3071)". An Egyptian business on an Egyptian household prints as before. Asserts the rendered Timeline and Finance strips. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLifeTabHtml, renderFinanceTabHtml } = await import('../src/ui/views.js');
const { convertCurrency } = await import('../src/data/economy.js');
const { businessesLastMonthNet } = await import('../src/systems/moneyTruth.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 36;
const mk = (id, name, country, city, net) => ({
  id, typeId: 'cafe', name, country, city, level: 1, maxLevel: Infinity, volatility: 0.05, monthlyRev: 30000, monthlyCost: 8000, capitalInvested: 50000, totalCapitalIn: 50000, brandValue: 100,
  retainedEarnings: 0, repeatRate: 0.5, mode: 'full_time', staff: [], premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small Shop', monthlyRentLocal: 800, conditionPct: 90 },
  loanId: null, misses: 0, debtLocal: 0, monthsLosing: 0, buffs: { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 }, lastOpUsed: { rd: -9999, bonus: -9999, pricing: -9999 }, history: [], heirId: null,
  remote: false, foundedYear: 2024, foundedMonth: 1, manager: null, ownerManaged: true, ownerHoursPerWeek: 40, dead: false, deathCause: null, group: null, brokeOut: false, distressStage: 0, marketSlumpMonths: 0,
  lastPL: { year: 2026, month: 5, name, typeId: 'cafe', revenue: Math.max(0, net) + 5000, costs: 5000, wages: 0, rent: 0, other: 0, remote: 0, manager: 0, profit: net, tax: 0, net }
});
S.career.businesses = [mk('b1', 'Manchester', 'gbr', 'Manchester', -775), mk('b2', 'Edinburgh', 'gbr', 'Edinburgh', -951), mk('b3', 'Alexandria', 'egy', 'Alexandria', 442)];
S.career.business = S.career.businesses[0];
const rate = convertCurrency(1, 'gbr', 'egy', 2026).toFixed(4);
const egp = (gbp) => Math.abs(Math.round(convertCurrency(gbp, 'gbr', 'egy', 2026))).toLocaleString('en-US');
const strip = (html) => (plain(html).match(/Businesses last month:.*?(?=Salary|Saved|Monthly|$)/) || [''])[0];
for (const [where, html] of [['Timeline', renderLifeTabHtml(S, {})], ['Finance', renderFinanceTabHtml(S, { finSub: 'cashflow' })]]) {
  const t = strip(html);
  assert.ok(t, where + ' prints the strip');
  assert.ok(new RegExp(`Manchester net \u2212${egp(775)} EGP \\(\u2212775 GBP at ${rate}\\)`).test(t), `${where}: Manchester prints household money and its own: ${t}`);
  assert.ok(new RegExp(`Edinburgh net \u2212${egp(951)} EGP \\(\u2212951 GBP at ${rate}\\)`).test(t), `${where}: Edinburgh too: ${t}`);
  assert.ok(/Alexandria net 442 EGP(?! \()/.test(t), `${where}: an Egyptian business on an Egyptian household prints plain: ${t}`);
  assert.ok(!/[\u2212-](775|951) EGP/.test(t), `${where}: no GBP figure under an EGP label`);
}
const tot = businessesLastMonthNet(S);
assert.equal(tot.totalNet, Math.round(convertCurrency(-775, 'gbr', 'egy', 2026)) + Math.round(convertCurrency(-951, 'gbr', 'egy', 2026)) + 442, 'the portfolio total is household money');
console.log('Passed v223 business strip names its currency');
