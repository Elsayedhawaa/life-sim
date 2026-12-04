import assert from 'node:assert/strict';
/* v223 - THE COMPANY'S UNPAID BILLS PRINT AS WHAT IT STILL OWES. The statement's "Unpaid" line read the last month's shortfall, so
   after two short months it named the second month's figure only, and after one good month it vanished while the debt stood
   (the startup's money screen had the same fault, tech-arrears-line). The line now prints the treasury's standing arrears, the figure the
   Cash row and moveIntoCompany pay down, and prints nothing when nothing is owed. Asserts the render. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const { ensureConstruction, tickCompanyMonth, finalizeCompanyMonth, moveIntoCompany } = await import('../src/systems/companyConstruction.js');
const { renderSiteTabHtml } = await import('../src/ui/companyConstructionView.js');
const { formatMoney } = await import('../src/data/countries.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const S = createNewLifeState({ country: 'egy', seed: 223 });
ensureExtendedState(S);
S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 1e9;
const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
companyAction(S, b, 'niche', '0');
b.enterprise.stage = 'trading';
ensureConstruction(S, b);
b.staff = [];
const t = ensureConstruction(S, b).treasury;
const owed = () => Math.round(Number(t.arrears) || 0);
const unpaid = () => (plain(renderSiteTabHtml(S, b)).match(/Unpaid: ([\d,]+) EGP/) || [])[1];
const fmt = (v) => formatMoney(v, 'egp').replace(/\s*EGP$/, '');

const month = (net) => { S.month += 1; tickCompanyMonth(S, b, { revenue: Math.max(0, net), costs: Math.max(0, -net), wages: 0, rent: 0, other: 0, tax: 0, net }); finalizeCompanyMonth(S, b); };
month(-30000);
const first = owed();
assert.ok(first > 0, 'the first short month leaves arrears');
assert.equal(unpaid(), fmt(first), 'one short month: the line names what is owed');
month(-20000);
assert.ok(owed() > first, 'a second short month adds to what is owed');
assert.equal(unpaid(), fmt(owed()), `two short months: the line names the total owed (${owed()}), not the last month's shortfall`);
month(5000);
assert.ok(owed() > 0, 'a month that trades well does not clear the debt');
assert.equal(unpaid(), fmt(owed()), 'after a good month the debt is still printed');
assert.ok(moveIntoCompany(S, b, owed()).ok, 'the player pays it in');
assert.equal(owed(), 0, 'the arrears are cleared');
assert.equal(unpaid(), undefined, 'nothing owed prints no line');
console.log('Passed v223 construction arrears standing');
