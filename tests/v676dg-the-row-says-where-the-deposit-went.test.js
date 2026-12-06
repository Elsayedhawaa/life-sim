/* v676dg: THE ROW SAYS WHERE THE DEPOSIT WENT. A tenant's deposit pays the rent owed first, so the debt that outlives the tenancy
   is what was left after it. On his save Sophie owed 536,702 EGP, the 4,308 EGP deposit came off it, and the row read
   532,394 with no word about the 4,308: letting her go raised his net worth by 536,702 (the debt in, the deposit liability out)
   while writing the debt off took out 532,394, so a player adding up the screen found two figures for one debt. The accounting
   does not change here; the row names both figures and the deposit. Fixture: his May 1998 save, tenancy ended at the lease end. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const V = await import('../src/ui/views.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ');

const S = openSave();
const prop = S.housing.properties.find(p => p.id === 'prop_84');
const t = prop.landlord.tenant;
const owedBefore = P.tenantArrearsLocal(S, prop, t);
assert.equal(owedBefore, 536702, 'she owes 536,702 before the tenancy ends');
const depositHeld = prop.landlord.deposit.amountLocal;
assert.equal(depositHeld, 4308, 'against a 4,308 deposit');
const ended = P.endTenancy(S, prop, P.leaseOverReason(S, prop, t));
assert.equal(ended.ok, true, 'the tenancy ends: ' + JSON.stringify(ended));
const rec = P.tenancyArrearsReceivable(S, prop, t);
assert.ok(rec, 'the debt outlives the tenancy');
assert.equal(rec.balance, 532394, 'and the deposit came off it: ' + rec.balance);

/* Finance */
const fin = flat(V.renderFinanceTabHtml(S, {}));
const at = fin.indexOf('Sophie');
const row = fin.slice(at, at + 300);
assert.match(row, /Owed 532,394 EGP in rent/, 'the row prints the debt: ' + row);
assert.match(row, /The 4,308 EGP deposit you held \(a month's rent when the tenancy was signed, not topped up since\) came off it, from 536,702 EGP\./, 'and names the deposit, how it was set, and the figure it came off: ' + row);
assert.ok(!/11,643/.test(row), 'the rent now is not offered as the deposit: ' + row);
assert.match(row, /Counted in your net worth: 532,394 EGP/, 'with what net worth counts: ' + row);
assert.ok(row.indexOf('4,308') < row.indexOf('Counted in your net worth'), 'the deposit is said before the net-worth figure, in reading order');

/* People, the same debt and the same words */
const people = flat(V.renderPeopleTabHtml(S));
const pAt = people.indexOf('Sophie');
const pRow = people.slice(pAt, pAt + 300);
assert.match(pRow, /the 4,308 EGP deposit you held \(a month's rent when the tenancy was signed, not topped up since\) came off it, from 536,702 EGP/, 'the People row says the same: ' + pRow);
assert.match(row, /Sophie at New Town Georgian Terrace, Victorian Bay-Window Terrace/, 'and the property name carries a comma, not a dash: ' + row);

/* a tenancy whose deposit covered nothing says nothing about one */
const S2 = openSave();
const prop2 = S2.housing.properties.find(p => p.id === 'prop_275');
const t2 = prop2.landlord.tenant;
const owed2 = P.tenantArrearsLocal(S2, prop2, t2);
if (owed2 > (prop2.landlord.deposit.amountLocal || 0)) {
  P.endTenancy(S2, prop2, P.leaseOverReason(S2, prop2, t2));
  const fin2 = flat(V.renderFinanceTabHtml(S2, {}));
  const at2 = fin2.indexOf('Luke');
  const row2 = fin2.slice(at2, at2 + 300);
  assert.ok(!/deposit you held came off it/.test(row2), 'a row with no deposit applied says nothing about one: ' + row2);
}
console.log('PASS v676dg-the-row-says-where-the-deposit-went');
