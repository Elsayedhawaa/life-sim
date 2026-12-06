/* v676dk: ONE FACT A LINE. The rent-owed row ran three separate facts together with middle dots - what is owed, where the deposit
   went, what net worth counts - which reads as slop: a player cannot tell which figure answers which question. Each fact now has
   its own line, and the figures keep the words they had. Fixture: his May 1998 save, Sophie's tenancy ended at the lease end. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const V = await import('../src/ui/views.js');

const S = openSave();
const prop = S.housing.properties.find(p => p.id === 'prop_84');
P.endTenancy(S, prop, P.leaseOverReason(S, prop, prop.landlord.tenant));
const html = String(V.renderFinanceTabHtml(S, {}));
const card = html.slice(html.indexOf('Rent Owed to You'));
const row = card.slice(card.indexOf('Sophie'), card.indexOf('Money History') > 0 ? card.indexOf('Money History') : card.length);
const lines = (row.match(/<span style="display:block">/g) || []).length;
assert.ok(lines >= 3, 'the row prints its facts on separate lines, found ' + lines + ': ' + row.slice(0, 400));
assert.ok(row.includes('<span style="display:block">Owed 532,394 EGP in rent</span>'), 'what she owes has its own line: ' + row);
assert.ok(/<span style="display:block">The 4,308 EGP deposit you held \(a month's rent when the tenancy was signed, not topped up since\) came off it, from 536,702 EGP\.<\/span>/.test(row), 'where the deposit went has its own line: ' + row);
assert.ok(row.includes('<span style="display:block">Counted in your net worth: 532,394 EGP</span>'), 'what net worth counts has its own line: ' + row);
assert.ok(!/in rent · /.test(row), 'and no middle-dot chain carries the facts any more: ' + row);
/* the controls sit in their own cell, one per action, each naming its own debt */
assert.ok(/<button class="btn btn-sm" data-action="collect-personal-loan" data-id="receivable_prop_84">Request repayment<\/button>/.test(row), 'Request repayment names her record: ' + row);
assert.ok(/<button class="btn btn-sm" data-action="write-off-tenant-debt" data-id="receivable_prop_84">Write it off<\/button>/.test(row), 'and Write it off names the same one: ' + row);
console.log('PASS v676dk-one-fact-a-line-on-the-rent-owed-row');
