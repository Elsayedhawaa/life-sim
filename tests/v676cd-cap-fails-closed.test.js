// v676cd - A CAP THAT CANNOT BE DERIVED FAILS CLOSED, NOT OPEN.
// The cap is six months of the rent the arrears were booked at. When that rent cannot be named the ceiling came out at 0, and
// addArrears read 0 as "no cap", so the month went on whole and the balance grew for ever: that is how the terrace reached
// 536,702 against a ceiling of nothing. The fallback is the rent the card prints, which is the figure the month is booked from.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');

function scene({ arrears = 100000 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.city = 'Cairo'; S.player.age = 28;
  const v = 8871112;
  const p = { id: 'prop_a', name: 'Katameya Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v,
    valueYear: 1998, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = L.normalizeLandlordState(S, p);
  /* No arrearsBookedRentLocal and an empty diary: the rent the balance was booked at cannot be named. */
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 0, monthlyIncomeNative: 0,
    reliability: 40, relationship: 60, monthsHere: 20, lateMonths: 0, arrearsLocal: arrears, arrearsNoted: true,
    jobLost: true, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeLocal: 0 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}

{
  const { S, p, t } = scene();
  const gross = L.rentNetOfManagement(S, p).gross;
  assert.ok(gross > 0, 'the card prints a rent, so there is something to fall back to');
  assert.equal(L.arrearsBookedRentLocal(S, p, t), 0, 'and the rent the balance was booked at cannot be named');
  assert.equal(L.arrearsCeilingLocal(S, p, t), Math.round(gross * 6),
    'the cap falls back to six months of the rent the card prints, not to nothing');
  for (let i = 0; i < 20; i++) L.landlordRentForMonth(S, p);
  assert.equal(L.tenantArrearsLocal(S, p, t), Math.round(gross * 6), 'and the balance stops there instead of growing for ever');
}

{
  /* A home with no priceable rent does not grow a debt either: it stops, and says why once. */
  const { S, p, t } = scene();
  p.valueLocal = 0; p.nativeValue = 0; p.nativeMonthlyRent = 0; p.conditionPct = 0;
  if (L.arrearsCeilingLocal(S, p, t) === 0) {
    const before = L.tenantArrearsLocal(S, p, t);
    L.landlordRentForMonth(S, p);
    assert.equal(L.tenantArrearsLocal(S, p, t), before, 'nothing is added when there is no cap to add up to');
    assert.equal(S.journal.filter(e => /no rent the game can price/.test(e.text)).length, 1, 'and one line says why');
  }
}

console.log('v676cd: an underivable cap falls back to the rent the card prints, then stops the accrual.');
