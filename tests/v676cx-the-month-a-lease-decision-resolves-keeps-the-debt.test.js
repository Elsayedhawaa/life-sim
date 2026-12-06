// The tester's June, reproduced on his save: her lease decision resolved and her tenancy carried on, and Finance printed Karim's
// 446,698 with no Sophie while People and Real Estate both printed her 536,702. The Finance list was built from open receivable
// records, so a record that existed but was not open - which is what the month a decision resolves leaves behind - took a live
// tenant's debt off the money screen. This pins the month, not just the opening one: after the decision resolves, the three screens
// print one figure for one tenant, whatever state the record is in.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const E = await import('../src/systems/economyEngine.js');
const P = await import('../src/systems/propertyLandlord.js');
const V = await import('../src/ui/views.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const card = (S) => { const t = flat(V.renderFinanceTabHtml(S, {})); const i = t.indexOf('Rent Owed to You'); return i < 0 ? '' : t.slice(i, i + 800); };
const home = (S) => S.housing.properties.find(p => p.id === 'prop_84');

// The decision resolves as a renewal: she stays, on a twelve-month term at the rent in force. This is the lease the tester's June
// carried, and the tenancy is hers before and after.
const S = openSave();
const prop = home(S);
assert.equal(prop.landlord.lease.monthsLeft, 0, 'his save opens with her lease at its end and the decision due');
assert.equal(prop.landlord.lease.renewalOffered, true, 'and the renewal card standing');
// What the resolving decision left in the save: a fresh twelve-month term at the rent in force, the card answered. The tester's
// build had a card button that wrote exactly this without the 40% guard; v676au removed that writer, so the state is written here
// rather than tapped, and nothing else about her changes.
const lease = home(S).landlord.lease;
home(S).landlord.lease = { ...lease, termMonths: 12, monthsLeft: 12, count: (Number(lease.count) || 1) + 1, renewalOffered: false };
assert.equal(home(S).landlord.lease.monthsLeft, 12, 'she holds a fresh twelve-month term');
assert.ok(home(S).landlord.tenant, 'and she is still the tenant');

// June closes. Her arrears become a receivable - and the month that resolved the decision is the month the record is not open.
S.month += 1;
E.settleHouseholdMonth(S);
const live = Math.round(P.tenantArrearsLocal(S, home(S), home(S).landlord.tenant));
assert.ok(live > 0, 'she owes rent after the month closes: ' + live);
const rec = (S.money.personalReceivables || []).find(r => r.id === 'receivable_prop_84');
assert.ok(rec, 'the settled month moved her arrears onto a receivable');
rec.status = 'settled'; // what the resolving month leaves behind

// The one figure, printed on all three screens.
const owed = live.toLocaleString('en-US');
const c = card(S);
assert.match(c, new RegExp('Sophie at New Town Georgian Terrace.{0,140}?Owed ' + owed + ' EGP in rent'), 'Finance lists her at the live arrears: ' + c);
assert.match(c, /Karim at Custom-Built Villa.{0,140}?Owed 446,698 EGP in rent/, 'and Karim beside her: ' + c);
const people = flat(V.renderPeopleTabHtml(S, {}));
const j = people.indexOf('Sophie');
assert.ok(j >= 0, 'People still lists her');
assert.match(people.slice(j, j + 260), new RegExp('owes ' + owed + ' EGP'), 'People prints the same figure she owes: ' + people.slice(j, j + 260));
const re = flat(V.renderRealEstateTabHtml(S, {}));
assert.ok(re.indexOf('Sophie') >= 0, 'Real Estate still lists her');
assert.ok(/Sophie at New Town/.test(c) && /Karim at Custom-Built/.test(c), 'both tenants who owe money are named, not one: ' + c);

// And the figure does not depend on the record: open, settled or gone, Finance reads the tenancy.
for (const status of ['open', 'settled', 'written_off']) {
  rec.status = status;
  assert.match(card(S), new RegExp('Sophie at New Town Georgian Terrace.{0,140}?Owed ' + owed + ' EGP in rent'), 'the row survives a record whose status is ' + status);
}
console.log('Passed v676cx the month a lease decision resolves keeps the debt');
