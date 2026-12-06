/* v676df: THE MONEY ON THE CARD IS THE PLAYER'S TO DEAL WITH IN EVERY MONTH. Finance listed a tenancy's rent debt and offered
   "Write it off" only when a receivable record already existed, and a tenancy's arrears become one only when a settled month
   adopts them. During an eviction - when nothing collects the balance, and the record may not exist yet - the row printed the
   money with no control over it at all, which is the state the play tester called the loss of the only control he had over it.
   The button now names the property for a live tenancy and the record is made at the press. Fixture: his May 1998 save. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const R = await import('../src/systems/personalReceivables.js');
const V = await import('../src/ui/views.js');
const C = await import('../src/core/schema.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const S = openSave();
const prop = S.housing.properties.find(p => p.id === 'prop_84');
const t = prop.landlord.tenant;
const owed = P.tenantArrearsLocal(S, prop, t);
assert.ok(owed > 0, 'his tenant owes rent: ' + owed);
assert.equal(P.tenancyArrearsReceivable(S, prop, t), null, 'and no receivable record exists for it yet');

const started = P.startEviction(S, prop.id);
assert.ok(!started || started.ok !== false, 'the eviction starts: ' + JSON.stringify(started));
const fin = String(V.renderFinanceTabHtml(S, {}));
const card = fin.slice(fin.indexOf('Rent Owed to You'));
const row = card.slice(0, card.indexOf('</div></div>') + 12);
assert.ok(row.includes('Owed ' + owed.toLocaleString('en-US') + ' EGP in rent'), 'the row prints the balance: ' + flat(row));
assert.match(row, /data-action="write-off-rent-debt" data-prop="prop_84"/, 'and the row carries Write it off for a live tenancy: ' + row);
assert.match(flat(row), /Write it off/, 'the button reads Write it off');

const netWorthBefore = C.computeNetWorthLocal(S);
/* the press, through the same two calls main.js makes */
const rec = P.ensureTenancyReceivable(S, prop, t, owed);
const wrote = R.writeOffTenantDebt(S, rec.id);
assert.equal(wrote.ok, true, 'the write-off lands: ' + JSON.stringify(wrote));
assert.equal(wrote.amount, owed, 'for the whole balance');
assert.equal(P.tenantArrearsLocal(S, prop, t), 0, 'and the tenancy owes nothing after it');
const after = String(V.renderFinanceTabHtml(S, {}));
const cardAfter = after.slice(after.indexOf('Rent Owed to You'));
assert.ok(!cardAfter.slice(0, 600).includes('Owed ' + owed.toLocaleString('en-US')), 'the row leaves the card with the debt');
const line = (S.journal || []).map(e => String(e.text || '')).filter(x => /wrote off/.test(x)).pop() || '';
assert.match(line, new RegExp('You wrote off the ' + owed.toLocaleString('en-US') + ' EGP'), 'the diary says what was written off: ' + line);
assert.match(line, /Sophie/, 'and names her');
assert.equal(C.computeNetWorthLocal(S), netWorthBefore, 'and net worth does not move: it never counted a running tenancy');
assert.match(line, /The tenancy is still running, so the balance was not in your net worth: your net worth does not move\./, 'and it does not claim a fall in net worth that did not happen: ' + line);

/* a debt that already has a record keeps the record's own button, unchanged */
const S2 = openSave();
const prop2 = S2.housing.properties.find(p => p.id === 'prop_84');
const t2 = prop2.landlord.tenant;
const rec2 = P.ensureTenancyReceivable(S2, prop2, t2, P.tenantArrearsLocal(S2, prop2, t2));
const fin2 = String(V.renderFinanceTabHtml(S2, {}));
assert.match(fin2, new RegExp('data-action="write-off-tenant-debt" data-id="' + rec2.id + '"'), 'a recorded debt still writes off by its record');
console.log('PASS v676df-a-live-tenants-debt-can-be-written-off');
