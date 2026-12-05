// a3 - THE CAP IS SIX MONTHS OF THE RENT THE ARREARS WERE ACTUALLY BOOKED AT, READ FROM THE CHARGE HISTORY.
// Main's rule (5 Dec, 6:40 PM): "cap = six times the gross rent the arrears were actually booked at, read from charge history".
// Three consequences this test pins:
//  (1) a legacy balance whose diary runs in one era and climbs gives a cap six times the grossed-up mean of its additions;
//  (2) a diary that mixes the two eras of the sentence is not a series at all, so the save does not know the rent and there is no
//      cap and no cap clause until the first month that books arrears under the record (his terrace);
//  (3) a tenancy that books arrears under the record writes the month's charge once and never reweights it, so a cap cannot creep.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, landlordRentForMonth, arrearsCeilingLocal, arrearsCapClause, arrearsBookedRentLocal, rentNetOfManagement, tenantArrearsLocal } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function scene({ arrears = 0, diary = [], jobLost = false } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28;
  const v = 3698049;
  const p = { id: 'prop_v', name: 'Villa', shape: 'villa', country: 'egy', city: 'Cairo', valueLocal: v, nativeValue: v, valueYear: 1998,
    conditionPct: 85, rentedOut: true, tenantMode: 'long_term', areaM2: 390, rooms: 8, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 406, reliability: 40,
    relationship: 46, monthsHere: 17, lateMonths: 8, arrearsLocal: arrears, arrearsNoted: true, jobLost, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 9250, signedYear: 1997, legacyRentFrozen: { year: 1998, month: 5 } };
  p.nativeMonthlyRent = 9250;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeLocal: 406 }, rel: {}, traits: {} } };
  S.journal = diary.map(text => ({ text, type: 'money' })); S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}
const line = (amount, sep) => `Karim is late with the rent on Villa this month${sep}${amount.toLocaleString('en-US')} EGP now owed.`;

/* (1) one era, climbing: the additions are the steps, grossed back up over the management cut. */
{
  /* 5,000 net a month is 5,682 gross: six months of it is 34,092. */
  const { S, p, t } = scene({ arrears: 40000, diary: [line(15000, ', '), line(10000, ', '), line(5000, ', ')] });
  assert.equal(arrearsBookedRentLocal(S, p, t), 5682, 'the booked rent is the mean of the additions, grossed up out of the management cut');
  assert.equal(arrearsCeilingLocal(S, p, t), 34092, 'and the cap is six months of it');
  /* the card speaks the rent it prints; the recovered rent and the cap stay here and off the screen (a3b) */
  assert.match(arrearsCapClause(S, p, t), /^3 missed months at the rent this home was charged then, so no more rent is being added until the balance comes down$/, 'the card counts the months and names no second rent: ' + arrearsCapClause(S, p, t));
}

/* (2) two eras in one run: the save does not know the rent, so there is no cap and no clause. */
{
  const { S, p, t } = scene({ arrears: 536702, diary: [line(32575, ' \u2014 '), line(57467, ' \u2014 '), line(82184, ' \u2014 '), line(272997, ', ')] });
  assert.equal(arrearsBookedRentLocal(S, p, t), 0, 'a run that mixes the two eras of the sentence is not a series of additions');
  assert.equal(arrearsCeilingLocal(S, p, t), 0, 'no cap until a month books arrears under the record');
  assert.equal(arrearsCapClause(S, p, t), '', 'and no cap clause on the card');
  /* the balance still stands, and it still grows: the cap is a floor on new rent, not a restatement of the balance */
  const before = tenantArrearsLocal(S, p, t);
  landlordRentForMonth(S, p);
  assert.ok(tenantArrearsLocal(S, p, t) > before, 'the balance is not restated and not frozen');
  assert.ok(arrearsBookedRentLocal(S, p, t) > 0, 'the first month that books arrears under the record writes the rent it charged');
  assert.equal(arrearsCeilingLocal(S, p, t), 6 * rentNetOfManagement(S, p).gross, 'and the cap exists from that month, six times that rent');
  assert.ok(/missed months? at the rent this home was charged then/.test(arrearsCapClause(S, p, t) || 'x'), 'the clause can speak from then on');
}

/* (3) the recorded rent is written once and never reweighted. */
{
  const { S, p, t } = scene({ arrears: 0 });
  const gross = rentNetOfManagement(S, p).gross;
  landlordRentForMonth(S, p);
  assert.equal(arrearsBookedRentLocal(S, p, t), gross, 'the first arrears month writes the rent the month was charged at');
  /* a rent change mid-tenancy does not move the cap of a balance that was booked at the old rent */
  normalizeLandlordState(S, p).lease.rentNative = Math.round(gross * 2);
  p.nativeMonthlyRent = Math.round(gross * 2);
  landlordRentForMonth(S, p);
  assert.equal(arrearsBookedRentLocal(S, p, t), gross, 'the cap does not creep with the rent');
  assert.equal(arrearsCeilingLocal(S, p, t), 6 * gross, 'and the cap stays where it was set');
}
console.log('a3 booked-rent cap: one era gives a cap, two eras give none, and a recorded cap does not creep - OK');
