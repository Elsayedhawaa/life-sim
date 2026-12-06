// A tenancy already over its arrears ceiling is told so on the first settled month, whether or not the tenant misses
// that month. The settle says it, once per tenancy; opening the save says nothing.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const money = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');

function scene() {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.city = 'Cairo'; S.player.age = 28;
  const v = 8871112;
  const p = { id: 'prop_a', name: 'Katameya Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v,
    valueYear: 1998, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = L.normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 1000000, monthlyIncomeNative: 1000000,
    reliability: 100, relationship: 60, monthsHere: 20, lateMonths: 0, arrearsLocal: 536702, arrearsNoted: true,
    jobLost: false, graceMonthsLeft: 0, eviction: null, paymentPlan: false };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  /* a3 - the rent these arrears were booked at, so the cap is six months of it. */
  st.tenant.arrearsBookedRentLocal = L.rentNetOfManagement(S, p).gross;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 1000000 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}

/* 1. An on-time tenant already over the ceiling is told on the first settled month, once. */
{
  const { S, p, t } = scene();
  const ceiling = L.arrearsCeilingLocal(S, p);
  assert.ok(t.arrearsLocal > ceiling, `the fixture stands over the ceiling (${t.arrearsLocal} > ${ceiling})`);
  L.landlordRentForMonth(S, p);
  assert.equal(t.lateMonths, 0, 'he paid the month, no miss is what this case is about');
  const line = S.journal.filter(e => /at or above six months of the rent this home was charged then/.test(e.text));
  assert.equal(line.length, 1, `the ceiling line is written on the first settled month even though he paid: ${S.journal.map(e => e.text).join(' | ')}`);
  assert.ok(line[0].text.includes('536,702'), `it names the figure that stops: ${line[0].text}`);
  assert.ok(/six months of the rent this home was charged then/.test(line[0].text), `the line names no rent: ${line[0].text}`);
  assert.ok(!/[\d,]+ EGP rent/.test(line[0].text), `and no rent figure: ${line[0].text}`);
  L.landlordRentForMonth(S, p);
  L.landlordRentForMonth(S, p);
  assert.equal(S.journal.filter(e => /at or above six months of the rent this home was charged then/.test(e.text)).length, 1, 'once per tenancy, not every month');
}

/* 2. Opening the save writes nothing: the line belongs to the first settled month, not to load. */
{
  const { S } = scene();
  const { SAVE_KEY, writeSave } = await import('../src/core/saveSafety.js');
  const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
  writeSave(localStorage, S);
  const loaded = loadGameFromStorage();
  assert.ok(loaded, 'the save opens');
  assert.equal((loaded.journal || []).filter(e => /at or above six months of the rent this home was charged then/.test(e.text)).length, 0, 'opening the save writes no ceiling line');
}
console.log('tenant arrears ceiling, first settle: ok');
