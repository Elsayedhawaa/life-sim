/* v676di: A CONTROL THAT WRITES OFF MONEY MUST NAME THE DEBT IT WRITES OFF. The play tester found one write-off control on the
   whole Finance tab, sitting in Karim's row, while Sophie's row had none: a player aiming at Sophie's debt would have taken
   Karim's 446,698 instead. The card builds one control per row now (v676df for a tenancy whose arrears have not been adopted yet),
   and this pin holds the shape in every state a save can be in: the opening month, after a settled month, mid-eviction, and after
   the tenant has left. It also holds the wider rule for the tab: a button that acts on a record carries the record it acts on.
   Fixture: his May 1998 save. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const R = await import('../src/systems/personalReceivables.js');
const E = await import('../src/systems/economyEngine.js');
const V = await import('../src/ui/views.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

/* every row of the rent-owed card: the debtor's name, the balance it prints, and the control it carries */
const debtRows = (S) => {
  const html = String(V.renderFinanceTabHtml(S, {}));
  const start = html.indexOf('Rent Owed to You');
  assert.ok(start > 0, 'the rent-owed card renders');
  const card = html.slice(start);
  return card.split('<div class="item-row">').slice(1).map(chunk => {
    const row = chunk.slice(0, chunk.indexOf('</div></div>') > 0 ? chunk.indexOf('</div></div>') : 600);
    const text = flat(row);
    const name = (text.match(/^\s*([A-Z][a-z]+)/) || [])[1];
    const owed = (/Owed ([\d,]+)/.exec(text) || [])[1];
    const btn = (row.match(/<button[^>]*data-action="write-off-[a-z-]+"[^>]*>/) || [])[0] || '';
    return { name, owed, btn, propId: (btn.match(/data-prop="([^"]+)"/) || [])[1], recId: (btn.match(/data-id="([^"]+)"/) || [])[1] };
  }).filter(r => r.owed);
};

/* the debtor a control points at, resolved through the save */
const targetOf = (S, row) => {
  if (row.propId) { const p = S.housing.properties.find(x => x.id === row.propId); return p && p.landlord && p.landlord.tenant ? p.landlord.tenant.personId : null; }
  if (row.recId) { const r = (S.money.personalReceivables || []).find(x => x.id === row.recId); return r ? r.personId : null; }
  return null;
};

const check = (label, S) => {
  const rows = debtRows(S);
  assert.ok(rows.length >= 2, label + ': both debtors are on the card');
  for (const row of rows) {
    assert.ok(row.btn, label + ': ' + row.name + "'s row carries its own write-off control");
    const target = targetOf(S, row);
    assert.ok(target, label + ': ' + row.name + "'s control resolves to a debtor");
    const person = S.people[target] || {};
    assert.equal(person.firstName, row.name, label + ': ' + row.name + "'s control acts on " + row.name + ', not on ' + person.firstName);
  }
  const names = rows.map(r => r.name).sort().join(',');
  assert.equal(names, 'Karim,Sophie', label + ': the card lists exactly his two debtors');
  return rows;
};

const opening = openSave();
const rowsA = check('opening month', opening);
const afterMonth = openSave();
E.settleHouseholdMonth(afterMonth);
check('after a settled month', afterMonth);
const inCase = openSave();
P.startEviction(inCase, 'prop_84');
check('mid-eviction', inCase);
const gone = openSave();
{ const prop = gone.housing.properties.find(p => p.id === 'prop_84'); P.endTenancy(gone, prop, P.leaseOverReason(gone, prop, prop.landlord.tenant)); }
check('after the tenant left', gone);

/* the press: Sophie's control writes off Sophie's debt and leaves Karim's alone */
const sophieRow = rowsA.find(r => r.name === 'Sophie');
const karimBefore = P.tenantArrearsLocal(opening, opening.housing.properties.find(p => p.id === 'prop_1751'), opening.housing.properties.find(p => p.id === 'prop_1751').landlord.tenant);
const propS = opening.housing.properties.find(p => p.id === sophieRow.propId);
const recS = P.ensureTenancyReceivable(opening, propS, propS.landlord.tenant, P.tenantArrearsLocal(opening, propS, propS.landlord.tenant));
const wrote = R.writeOffTenantDebt(opening, recS.id);
assert.equal(wrote.ok, true, 'Sophie\'s write-off lands');
assert.equal(wrote.amount, 536702, 'for her balance');
const karimAfter = P.tenantArrearsLocal(opening, opening.housing.properties.find(p => p.id === 'prop_1751'), opening.housing.properties.find(p => p.id === 'prop_1751').landlord.tenant);
assert.equal(karimAfter, karimBefore, 'and Karim still owes every pound of his 446,698: ' + karimAfter);
assert.equal(P.tenantArrearsLocal(opening, propS, propS.landlord.tenant), 0, 'while Sophie owes nothing');

/* the wider rule: every control on the tab that acts on a record names the record */
const tab = String(V.renderFinanceTabHtml(openSave(), {}));
const btns = tab.match(/<button[^>]*data-action="[^"]+"[^>]*>/g) || [];
assert.ok(btns.length > 20, 'the tab has its controls: ' + btns.length);
for (const b of btns) {
  const action = (b.match(/data-action="([^"]+)"/) || [])[1];
  if (action === 'pay-zakat') continue; /* one button, one pot, nothing to name */
  const named = (b.match(/data-(id|prop|key|person|tab|sub|mode|filter|pct|tier|slot|amt)="/) || [])[1];
  assert.ok(named, 'the ' + action + ' control names what it acts on: ' + b);
}
console.log('PASS v676di-each-debt-gets-its-own-control');
