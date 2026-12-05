/* v676co: a former tenant vanished from People in the month her debt became a receivable. The play tester, on f13ed6be, saw Karim's
   row carrying "owes 446,698 EGP, 9 late payments" and Sophie's row carrying nothing in the same list on the same screen, in the
   month the court evicted her - and the diary said the 532,394 stayed on his books. The person left the screen because the accounting
   moved. Former tenants now keep their own block under the current ones, with the tenancy_arrears record, what they actually hold, and
   the same two controls the Finance card gives.
   Second fault, same screen: People printed "owes 536,702 EGP" while Finance printed "Owed 532,394 in rent", and the 4,308 difference
   is the deposit the landlord already holds. The row that shows the larger total names the deposit; the row that shows the smaller one
   does not need to, because the difference has already been taken off it.
   This fixture is his May 1998 save, not a saved game from the publisher. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const V = await import('../src/ui/views.js');
const tick = (S, prop) => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } P.tickLandlordMonth(S, prop, P.effectiveMonthlyRentNative(S, prop)); };
const people = (S) => String(V.renderPeopleTabHtml(S, {})).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const finance = (S) => String(V.renderFinanceTabHtml(S, {})).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const block = (txt) => { const i = txt.indexOf('Former tenants who still owe you'); return i < 0 ? '' : txt.slice(i, i + 300); };

/* 1. the month she is evicted, and the month after, she is still a person on the People tab, with the debt and both controls */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const t = P.normalizeLandlordState(S, prop).tenant;
  P.startEviction(S, 'prop_84');
  let n = 0;
  while (P.normalizeLandlordState(S, prop).tenant && n < 10) { tick(S, prop); n++; }
  assert.equal(P.normalizeLandlordState(S, prop).tenant, null, 'the court evicts her');

  const evictionMonth = people(S);
  assert.match(evictionMonth, /Sophie Turner/, 'she is still on People in the month of the eviction, not deleted for accounting reasons');
  const b = block(evictionMonth);
  assert.ok(b, 'former tenants have their own block: ' + evictionMonth.slice(0, 120));
  assert.match(b, /Owed 532,394 EGP in rent/, 'carrying the receivable: ' + b);
  assert.match(b, /Request repayment/, 'with the request control');
  assert.match(b, /Write it off/, 'and the write-off');
  assert.match(evictionMonth, /Your tenants 2/, 'and the current-tenant count counts current tenants only: ' + evictionMonth.slice(evictionMonth.indexOf('Your tenants'), evictionMonth.indexOf('Your tenants') + 20));

  /* the same figure on both screens, and the Finance card still has her */
  const fin = finance(S);
  /* v676cw batch - the row names the home as well as the person now, so the pin is the figure both screens print for her, not the
     sentence around it. */
  const finCard = fin.slice(fin.indexOf('Rent Owed to You'));
  const finRow = finCard.match(/Sophie[^·]{0,90}· Owed ([\d,]+) EGP in rent/);
  assert.ok(finRow, 'Finance has her row: ' + finCard.slice(0, 200));
  const peopleFigure = (b.match(/Owed ([\d,]+) EGP in rent/) || [])[1];
  assert.equal(finRow[1], peopleFigure, 'and Finance prints the same figure People does: ' + finRow[1] + ' vs ' + peopleFigure);
  assert.match(b, /Owed 532,394 EGP/, 'People prints the same figure');

  /* and the month after */
  tick(S, prop);
  const later = people(S);
  assert.match(later, /Sophie Turner/, 'she is still there the month after: ' + later.slice(0, 120));
  assert.match(block(later), /Owed 532,394 EGP in rent/, 'with the same debt');
}

/* 2. the row with the larger total names the deposit inside it; the smaller one does not need to */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const t = P.normalizeLandlordState(S, prop).tenant;
  const gross = P.tenantArrearsLocal(S, prop, t);
  const held = Math.round(Number(prop.landlord.deposit.amountLocal) || 0);
  assert.ok(gross > held && held > 0, 'the fixture has arrears larger than the deposit: ' + gross + ' vs ' + held);
  const row = people(S);
  assert.ok(row.includes(`owes ${new Intl.NumberFormat('en-US').format(gross)} EGP`), 'People prints the gross: ' + row.slice(row.indexOf('Sophie'), row.indexOf('Sophie') + 200));
  assert.match(row, new RegExp(`, with the ${new Intl.NumberFormat('en-US').format(held)} EGP deposit you hold against it`), 'and names the deposit share: ' + row.slice(row.indexOf('Sophie'), row.indexOf('Sophie') + 260));
}
console.log('ok v676co a former tenant is not deleted for accounting reasons');
