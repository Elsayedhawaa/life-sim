// The Finance tab's "Rent Owed to You" card listed receivable records, and a tenancy's arrears only become one when a settled month
// moves them there. So in the opening month - and in any month where the record was not open - Finance printed no card at all while
// People and Real Estate both showed the debt. The list is built from the one reader now, so no month can hide money the player is owed.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const V = await import('../src/ui/views.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const card = (S) => { const t = flat(V.renderFinanceTabHtml(S, {})); const i = t.indexOf('Rent Owed to You'); return i < 0 ? '' : t.slice(i, i + 600); };
const villa = (S) => S.housing.properties.find(p => p.landlord && p.landlord.tenant && (S.people[p.landlord.tenant.personId] || {}).firstName === 'Karim');

// 1. No receivable records at all - his save's opening state - and both debts are on Finance.
{
  const S = openSave();
  assert.deepEqual(S.money.personalReceivables || [], [], 'the fixture holds no receivable records');
  const c = card(S);
  assert.ok(c, 'Finance prints the card with no receivable on file: ' + flat(V.renderFinanceTabHtml(S, {})).slice(0, 200));
  assert.match(c, /Sophie at New Town Georgian Terrace.{0,140}?Owed 536,702 EGP in rent/, 'Sophie\'s 536,702 is listed');
  assert.match(c, /Karim at Custom-Built Villa.{0,140}?Owed 446,698 EGP in rent/, 'and Karim\'s 446,698');
}

// 2. The month a receivable is not open - what the lease decision leaves behind - the debt still lists.
{
  const S = openSave();
  const prop = villa(S);
  const t = prop.landlord.tenant;
  const rec = P.adoptTenancyArrears(S, prop, t);
  assert.ok(rec && Math.round(rec.balance) === 446698, 'the arrears adopt onto a receivable at the same balance');
  rec.status = 'settled'; // the month the lease decision resolved
  const c = card(S);
  assert.match(c, /Karim.{0,140}?Owed 446,698 EGP in rent/, 'a receivable that is not open does not hide a live tenant\'s debt: ' + c);
  rec.status = 'open';
  assert.match(card(S), /Karim.{0,140}?Owed 446,698 EGP in rent/, 'and it is the same figure when the record is open');
}

// 3. A debt that outlived the tenancy keeps its own row and its controls.
{
  const S = openSave();
  const prop = villa(S);
  const t = prop.landlord.tenant;
  P.adoptTenancyArrears(S, prop, t);
  prop.landlord.tenant = null;
  const c = card(S);
  assert.match(c, /Karim at Custom-Built Villa.{0,140}?Owed 446,698 EGP in rent/, 'the former tenant\'s row is there: ' + c);
  assert.match(c, /Request repayment/, 'with the request button');
  assert.match(c, /Write it off/, 'and the write-off button');
  assert.equal((c.match(/Sophie at /g) || []).length, 1, 'a live tenant is listed once, not once per record');
  assert.equal((c.match(/Karim/g) || []).length, 1, 'and the former tenant once');
}
console.log('PASS v676cv-the-money-owed-is-on-finance-every-month');
