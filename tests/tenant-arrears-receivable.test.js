// A tenant's unpaid rent is one balance on one receivable: the settle adopts the stored figure once, the tenancy keeps no
// copy, and every month the tenant works a slice comes off it. No job, no instalment.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const money = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');

function scene({ arrears = 536702, jobLost = false, reliability = 100 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 7 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.city = 'Cairo'; S.player.age = 28;
  const v = 8871112;
  const p = { id: 'prop_a', name: 'Katameya Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v,
    valueYear: 1998, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = L.normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 1000000, monthlyIncomeNative: 1000000,
    reliability, relationship: 60, monthsHere: 20, lateMonths: 0, arrearsLocal: arrears, arrearsNoted: true,
    jobLost, graceMonthsLeft: 0, eviction: null, paymentPlan: false };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 1000000 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  S.money.personalReceivables = [];
  return { S, p, t: st.tenant };
}

/* 1. The first settle moves the stored figure onto one receivable, once, and the tenancy keeps no copy. */
{
  const { S, p, t } = scene();
  L.adoptTenancyArrears(S, p, t);
  const recs = S.money.personalReceivables.filter(r => r.kind === 'tenancy_arrears');
  assert.equal(recs.length, 1, `one receivable, not two: ${JSON.stringify(S.money.personalReceivables)}`);
  assert.equal(recs[0].balance, 536702, 'the stored figure is carried, not restated');
  assert.equal(t.arrearsLocal, 0, 'the tenancy keeps no second copy of the balance');
  assert.equal(L.tenantArrearsLocal(S, p, t), 536702, 'the reader is the balance');
  L.adoptTenancyArrears(S, p, t);
  L.landlordRentForMonth(S, p);
  L.landlordRentForMonth(S, p);
  assert.equal(S.money.personalReceivables.filter(r => r.kind === 'tenancy_arrears').length, 1, 'no later month opens a second record');
}

/* 2. A working tenant pays a slice off it every month, and the line names both sides. */
{
  const { S, p, t } = scene();
  const net = L.rentNetOfManagement(S, p).net;
  const instalment = Math.round(net * L.ARREARS_REPAY_SHARE);
  const r = L.landlordRentForMonth(S, p);
  assert.equal(r.arrearsPaid, instalment, `the month collects half a month of rent: ${r.arrearsPaid} vs ${instalment}`);
  assert.equal(L.tenantArrearsLocal(S, p, t), 536702 - instalment, 'the balance fell by exactly that');
  const line = S.journal.filter(e => /off the .* they owe you/.test(e.text));
  assert.equal(line.length, 1, `one line for the payment: ${S.journal.map(e => e.text).join(' | ')}`);
  assert.ok(line[0].text.includes(money(instalment)), `it names what was paid: ${line[0].text}`);
  assert.ok(line[0].text.includes(money(536702)), `and what was owed: ${line[0].text}`);
  assert.ok(line[0].text.includes(money(536702 - instalment)), `and what is still outstanding: ${line[0].text}`);
}

/* 3. No job, no instalment: the balance waits. */
{
  const { S, p, t } = scene({ jobLost: true });
  const before = L.tenantArrearsLocal(S, p, t);
  const r = L.landlordRentForMonth(S, p);
  assert.equal(r.arrearsPaid, 0, 'an out-of-work tenant pays nothing off the debt');
  assert.ok(L.tenantArrearsLocal(S, p, t) >= before, 'and the balance does not fall');
  assert.equal(S.journal.filter(e => /off the .* they owe you/.test(e.text)).length, 0, 'no payment line while there is no pay');
}

/* 4. One balance: a stale copy on the tenancy is never read. */
{
  const { S, p, t } = scene();
  L.landlordRentForMonth(S, p);
  const real = L.tenantArrearsLocal(S, p, t);
  t.arrearsLocal = 999;
  assert.equal(L.tenantArrearsLocal(S, p, t), real, 'the receivable is the number, not the tenancy copy');
  assert.equal(L.arrearsCapState(S, p, t).balance, real, 'the cap state reads the same balance');
}

/* 5. A tenancy that owes nothing opens no record: a save that never touches this plays as it did. */
{
  const { S, p } = scene({ arrears: 0 });
  L.landlordRentForMonth(S, p);
  assert.equal(S.money.personalReceivables.filter(r => r.kind === 'tenancy_arrears').length, 0, 'nothing owed, nothing on the books');
}

/* 6. A write-off closes the balance and keeps the record. */
{
  const { S, p, t } = scene();
  L.landlordRentForMonth(S, p);
  const r = L.writeOffArrears(S, p.id);
  assert.ok(r.ok, r.msg);
  assert.equal(L.tenantArrearsLocal(S, p, t), 0, 'the balance is cleared');
  const rec = S.money.personalReceivables.find(x => x.kind === 'tenancy_arrears');
  assert.equal(rec.status, 'written_off', 'the record stays, marked written off');
  assert.ok(rec.writtenOff > 0, 'and it remembers what was lost');
}
console.log('tenant-arrears-receivable: all cases passed');
