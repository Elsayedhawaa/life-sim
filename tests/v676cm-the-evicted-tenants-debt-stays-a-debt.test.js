/* v676cm: the court evicted Sophie and the diary said the 532,394 EGP she owed "stays on your books as money Sophie Turner owes
   you", and it did not: the tenancy was dropped and the balance went with it, so the Finance card lost her row, the Request
   repayment button and the Write it off button, and net worth stopped counting a debt the game had just promised. Two text faults
   in the same area are fixed here too: a tenant with no pay had the share printed as 0% and then called "over the 40% line", and a
   balance of 370 EGP was shown being paid off at 1,359 EGP a month.
   This fixture is his May 1998 save, not a saved game from the publisher. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const C = await import('../src/core/schema.js');
const V = await import('../src/ui/views.js');

const tick = (S, prop) => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } P.tickLandlordMonth(S, prop, P.effectiveMonthlyRentNative(S, prop)); };

/* 1. the evicted tenant's debt survives the eviction, and stays actionable */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const t = P.normalizeLandlordState(S, prop).tenant;
  const owed = P.tenantArrearsLocal(S, prop, t);
  const deposit = Number(prop.landlord.deposit && prop.landlord.deposit.amountLocal) || 0;
  assert.ok(owed > 0, 'the fixture tenant owes rent before the eviction: ' + owed);
  assert.ok(P.startEviction(S, 'prop_84').ok, 'the eviction starts');
  for (let i = 0; i < 8 && P.normalizeLandlordState(S, prop).tenant; i++) tick(S, prop);
  assert.equal(P.normalizeLandlordState(S, prop).tenant, null, 'the court evicts her');

  const rec = (S.money.personalReceivables || []).find(r => r && r.kind === 'tenancy_arrears' && r.personId === t.personId);
  assert.ok(rec, 'the debt she still owes is on the books after the eviction, where the diary says it is');
  assert.equal(rec.status, 'open', 'and it is open, not settled or written off');
  const expect = Math.max(0, owed - Math.min(owed, deposit));
  assert.equal(Math.round(rec.balance), expect, 'for what the deposit did not cover: ' + rec.balance + ' vs ' + expect);

  /* the Finance card lists it, with both buttons, and counts what can be collected */
  const fin = String(V.renderFinanceTabHtml(S, {})).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(fin, /Rent Owed to You/, 'the card is there');
  /* v676cw batch - PINNED TO THE RELATIONSHIP, NOT THE SENTENCE. The row now names the home as well as the person ("Sophie at New
     Town Georgian Terrace ... Owed"), so the pin asks that the row names her and that its figure is the debt on her record. The row is one
     fact a line since v676dk, so the name and the figure are found in that order rather than across a middle dot. */
  const finCard = fin.slice(fin.indexOf('Rent Owed to You'));
  const herRow = finCard.match(new RegExp(t.name.split(' ')[0] + '.{0,140}?Owed ([\\d,]+) EGP in rent'));
  assert.ok(herRow, 'her row is there, naming her: ' + finCard.slice(0, 260));
  assert.equal(Number(herRow[1].replace(/,/g, '')), Math.round(rec.balance), 'and its figure is the debt on her record: ' + herRow[1] + ' vs ' + rec.balance);
  assert.match(fin, /Request repayment/, 'with the request button a former tenant keeps');
  assert.match(fin, /Write it off/, 'and the write-off');
  assert.match(fin, /Counted in your net worth/, 'and it says what it is counted at');
}

/* 2. zero pay is not "over the 40% line" */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const t = P.normalizeLandlordState(S, prop).tenant;
  S.people[t.personId].career.monthlyIncomeNative = 0;
  const why = P.leaseOverReason(S, prop, t);
  assert.ok(!/0%/.test(why), 'the share is not printed as 0%: ' + why);
  assert.ok(!/over the 40% line/.test(why), 'and 0% is not called over the line: ' + why);
  assert.match(why, /no pay coming in/, 'it says what is true: ' + why);
}

/* 3. the payment off a balance is never bigger than the balance */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const L = P.normalizeLandlordState(S, prop);
  const t = L.tenant;
  /* the tester's Luke case: a small balance, a working tenant, half a month's rent as the slice */
  P.ensureTenancyReceivable(S, prop, t, 370);
  const rec = P.tenancyArrearsReceivable(S, prop, t);
  rec.balance = 370;
  t.jobLost = false; t.paidOnTimeLastMonth = true;
  const pace = P.tenancyArrearsPaceLocal(S, prop, t);
  assert.ok(pace && pace.payingLocal > 0, 'a working tenant pays something off it');
  assert.ok(pace.payingLocal <= 370, 'and never more than the 370 he owes: ' + pace.payingLocal);
}
console.log('ok v676cm the evicted tenant\'s debt stays a debt');
