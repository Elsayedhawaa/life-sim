// a6 - THE MONTH CHARGES THE RENT THE LEASE CARRIES, AND 8,140 IS NOT A THIRD RENT. The screens builder found the villa charging
// 8,140 EGP for a month against a market rent of 9,250. 8,140 is 9,250 less the 12% management fee (1,110): the same rent, after
// the agent's cut, which is what lands in his money and what the card prints as "you receive". This test pins the two apart so no
// path can charge the net and no reader can mistake it for the rent: the charge, the arrears and the miss line read the gross the
// lease stands at; only the money that lands is net.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, landlordRentForMonth, rentNetOfManagement, tenantArrearsLocal, arrearsBookedRentLocal } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function scene({ jobLost = false } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28;
  const v = 3698049;
  const p = { id: 'prop_v', name: 'Villa', shape: 'villa', country: 'egy', city: 'Cairo', valueLocal: v, nativeValue: v, valueYear: 1998,
    conditionPct: 85, rentedOut: true, tenantMode: 'long_term', areaM2: 390, rooms: 8, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: jobLost ? 0 : 100000,
    monthlyIncomeNative: jobLost ? 0 : 100000, reliability: jobLost ? 40 : 100, relationship: 46, monthsHere: 17, lateMonths: 0,
    arrearsLocal: 0, arrearsNoted: false, jobLost, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 9250, signedYear: 1997, legacyRentFrozen: { year: 1998, month: 5 } };
  p.nativeMonthlyRent = 9250;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: jobLost ? 0 : 100000 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}

/* the three figures: the lease rent, the fee, what lands */
{
  const { S, p } = scene();
  const n = rentNetOfManagement(S, p);
  assert.equal(n.gross, 9250, 'the charge is the rent the lease carries');
  assert.equal(n.fee, 1110, 'the management cut is 12% of it');
  assert.equal(n.net, 8140, 'and what lands is 8,140: the same rent, not another one');
  assert.equal(n.gross, n.fee + n.net, 'the card adds up');
}

/* a month that pays: the rent line is the net, and nothing charges 8,140 as rent */
{
  const { S, p } = scene();
  const r = landlordRentForMonth(S, p);
  assert.equal(r.amount, 8140, 'the money that lands is the net');
  assert.equal(r.partial, false, 'the month is paid');
  assert.ok(/^Rent from Villa/.test(r.label), 'the line is rent: ' + r.label);
}

/* a month that misses: the rent charged and the arrears booked are the lease rent, not the net */
{
  const { S, p, t } = scene({ jobLost: true });
  landlordRentForMonth(S, p);
  assert.equal(tenantArrearsLocal(S, p, t), 9250, 'the arrears are booked at the 9,250 rent the lease carries');
  assert.equal(arrearsBookedRentLocal(S, p, t), 9250, 'and that is the rent the cap will be six months of');
  const said = S.journal.find(e => /now owes .* in unpaid rent on Villa/.test(String(e.text)));
  assert.ok(said, 'the miss is said: ' + S.journal.map(e => e.text).join(' | '));
  assert.match(String(said.text), /now owes 9,250 EGP in unpaid rent/, 'and it names 9,250 as the rent owed, never 8,140: ' + said.text);
  assert.ok(!/8,140/.test(String(said.text)), 'the net never appears where the rent is named');
}
console.log('a6 month charge: the lease rent is charged, the net is what lands - OK');
