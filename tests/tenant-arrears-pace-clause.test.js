// a2 - THE CARD DOES NOT PROMISE A PAYMENT THAT DID NOT HAPPEN. The tenant card and the Rent Owed row used to say "paying
// 4,070 EGP a month off it while they work" whenever the tenant held a job, so a tenancy whose rent had not come in for
// months still read as if money was moving. The clause now reads the fact the tick reads: the rent came in last month.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const money = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function scene({ jobLost = false, paidLast = false, reliability = 100 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 7 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.city = 'Cairo'; S.player.age = 28;
  const v = 8871112;
  const p = { id: 'prop_a', name: 'Katameya Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v,
    valueYear: 1998, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = L.normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 1000000, monthlyIncomeNative: 1000000,
    reliability, relationship: 60, monthsHere: 20, lateMonths: 0, arrearsLocal: 536702, arrearsNoted: true,
    jobLost, graceMonthsLeft: 0, eviction: null, paymentPlan: false, paidOnTimeLastMonth: paidLast };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 1000000 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  S.money.personalReceivables = [];
  L.adoptTenancyArrears(S, p, st.tenant);
  return { S, p, t: st.tenant, inst: L.tenancyArrearsInstalmentLocal(S, p) };
}

/* 1. They paid last month: the card and the row say the instalment, with the figure the month books. */
{
  const { S, t, inst } = scene({ paidLast: true });
  const card = plain(renderLandlordSectionHtml(S));
  assert.ok(/paying [0-9,]+ EGP a month off it while they work/.test(card), `the card states the instalment it collected: ${card.slice(0, 400)}`);
  assert.ok(card.includes(money(inst)), `with the figure the month books: ${card.slice(0, 400)}`);
  const fin = plain(renderFinanceTabHtml(S));
  assert.ok(/Pays [0-9,]+ EGP a month off it while they work\./.test(fin), `the row states it too: ${fin.slice(0, 400)}`);
  assert.ok(fin.includes(money(inst)), `with the same figure: ${fin.slice(0, 400)}`);
}

/* 2. They did not pay last month: nothing was paid off, so the card says the balance is waiting and does not claim a payment. */
{
  const { S, inst } = scene({ paidLast: false });
  const card = plain(renderLandlordSectionHtml(S));
  assert.ok(!card.includes('a month off it while they work'), `no payment is claimed in a month nothing was paid: ${card.slice(0, 400)}`);
  assert.ok(!card.includes(money(inst)), `and the instalment figure is not printed: ${card.slice(0, 400)}`);
  assert.ok(card.includes('the balance waits until the rent comes in'), `the card says what it waits on: ${card.slice(0, 400)}`);
  const fin = plain(renderFinanceTabHtml(S));
  assert.ok(!fin.includes('a month off it while they work'), `the row does not claim it either: ${fin.slice(0, 400)}`);
  assert.ok(fin.includes('The balance waits until the rent comes in.'), `the row says what it waits on: ${fin.slice(0, 400)}`);
}

/* 3. Out of work: the balance waits on the job, not on a rent that cannot come out of a wage that is gone. */
{
  const { S } = scene({ jobLost: true, paidLast: true });
  const card = plain(renderLandlordSectionHtml(S));
  assert.ok(!card.includes('a month off it while they work'), `a tenant with no pay does not promise an instalment: ${card.slice(0, 400)}`);
  assert.ok(card.includes('the balance waits until they work again'), `the card names the job as the reason: ${card.slice(0, 400)}`);
  const fin = plain(renderFinanceTabHtml(S));
  assert.ok(fin.includes('The balance waits until they work again.'), `the row names it too: ${fin.slice(0, 400)}`);
}

/* 4. The wording follows the engine, not a hand-set flag: a month that is actually paid flips the card to the instalment,
   and a month that is missed flips it back. */
{
  const { S, p, t, inst } = scene({ paidLast: false, reliability: 100 });
  L.landlordRentForMonth(S, p);
  assert.equal(t.paidOnTimeLastMonth, true, 'the month was paid');
  let card = plain(renderLandlordSectionHtml(S));
  assert.ok(/paying [0-9,]+ EGP a month off it while they work/.test(card), `after a paid month the card states the instalment: ${card.slice(0, 400)}`);
  const before = L.tenantArrearsLocal(S, p, t);
  t.reliability = 0; /* the next months miss, sooner or later */
  let missed = false;
  for (let i = 0; i < 24 && !missed; i++) { L.landlordRentForMonth(S, p); missed = t.paidOnTimeLastMonth === false; }
  assert.ok(missed, 'a month was missed inside two years at reliability 0');
  card = plain(renderLandlordSectionHtml(S));
  assert.ok(!card.includes('a month off it while they work'), `after a missed month the card stops claiming it: ${card.slice(0, 400)}`);
  assert.ok(t.lateMonths > 0, `the miss is on the record: ${t.lateMonths} late`);
  assert.ok(L.tenantArrearsLocal(S, p, t) > 0, 'and the balance is still owed, so the card is still about it');
}
console.log('tenant arrears pace clause: all cases passed');
