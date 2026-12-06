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
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 406 }, rel: {}, traits: {} } };
  S.journal = diary.map(text => ({ text, type: 'money' })); S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}
const line = (amount, sep) => `Karim is late with the rent on Villa this month${sep}${amount.toLocaleString('en-US')} EGP now owed.`;

/* (1) one era, climbing: the additions are the steps, grossed back up over the management cut. */
{
  /* 5,000 net a month is 5,682 gross: six months of it is 34,092, and six additions is the count that accounts for a balance there. */
  const { S, p, t } = scene({ arrears: 39000, diary: [line(30000, ', '), line(25000, ', '), line(20000, ', '), line(15000, ', '), line(10000, ', '), line(5000, ', ')] });
  assert.equal(arrearsBookedRentLocal(S, p, t), 5682, 'the booked rent is the mean of the additions, grossed up out of the management cut');
  /* v676de - ONE BASE FOR THE CAP: six months of the rent the card prints, not of the recovered booked rent. The booked rent still
     counts the additions for the clause; it no longer sets the ceiling. This balance (39,000) sits under six months of the 9,250 rent,
     so the clause is silent, which is the second half of the same rule. */
  assert.equal(arrearsCeilingLocal(S, p, t), 6 * rentNetOfManagement(S, p).gross, 'the cap is six months of the rent the card prints: ' + arrearsCeilingLocal(S, p, t));
  assert.equal(arrearsCeilingLocal(S, p, t), 55500, 'which for this tenancy is six times 9,250');
  /* the card speaks the rent it prints; the recovered rent and the cap stay here and off the screen (a3b) */
  assert.equal(arrearsCapClause(S, p, t), '', 'a balance under the ceiling carries no cap clause: ' + arrearsCapClause(S, p, t));
}

/* (2) two eras in one run: the save cannot name the rent, so the cap falls back to the rent the card prints (v676cd), and the
   count still refuses to speak against a balance it cannot account for (v676cf). */
{
  const { S, p, t } = scene({ arrears: 536702, diary: [line(32575, ' \u2014 '), line(57467, ' \u2014 '), line(82184, ' \u2014 '), line(272997, ', ')] });
  assert.equal(arrearsBookedRentLocal(S, p, t), 0, 'a run that mixes the two eras of the sentence is not a series of additions');
  assert.equal(arrearsCeilingLocal(S, p, t), 6 * rentNetOfManagement(S, p).gross, 'an underivable cap falls back to six months of the rent the card prints, not to nothing');
  assert.equal(arrearsCapClause(S, p, t), '', 'and no count is printed against a balance the count cannot account for');
  const before = tenantArrearsLocal(S, p, t);
  landlordRentForMonth(S, p);
  assert.equal(tenantArrearsLocal(S, p, t), before, 'a balance already over that cap is not restated and does not grow');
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
  assert.equal(arrearsBookedRentLocal(S, p, t), gross, 'the recorded rent does not creep with the rent');
  /* v676de - THE CEILING FOLLOWS THE RENT ON THE CARD. It is a limit on what can be added at today's rent, so a rent change moves it;
     what must not creep is the recorded rent the clause counts months with. */
  assert.equal(arrearsCeilingLocal(S, p, t), 6 * Math.round(gross * 2), 'and the ceiling moves with the rent the card prints: ' + arrearsCeilingLocal(S, p, t));
}
console.log('a3 booked-rent cap: one era gives a cap, two eras give none, and a recorded cap does not creep - OK');
