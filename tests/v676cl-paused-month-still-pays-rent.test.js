// v676cl - A MONTH PAUSED BY A PENDING RENEWAL STILL ACCOUNTS THE RENT.
// Main's ruling (7 Dec, 11:42 AM): "the arrears wait while the rent is being re-decided, the rent coming in does not."
// v676bd returned before any of the month ran, so a tenancy whose renewal card was up landed no rent at all, even from a
// tenant who paid every month: the player lost income for a decision that was his to make. This test pins the new shape on a
// tenant who WOULD have paid: the rent lands, nothing is added to the arrears, no arrears decision is offered, and a miss
// while the renewal waits says the shortfall is waiting rather than adding it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, landlordRentForMonth, tenantArrearsLocal, rentNetOfManagement } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

/* A flat at 1,500 EGP gross (1,320 net), a tenant on 3,000 EGP: the rent takes 50% of their pay, over the 40% line, so the
   month is paused - and at reliability 95 they pay it anyway. */
function scene({ reliability = 95, rng = 7919 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 21, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28;
  const v = 900000;
  const p = { id: 'prop_p', name: 'Paused Flat', shape: 'apartment', country: 'egy', city: 'Cairo', valueLocal: v, nativeValue: v, valueYear: 1998,
    conditionPct: 80, rentedOut: true, tenantMode: 'long_term', areaM2: 90, rooms: 3, footprintM2: 90 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Hana Fathy', jobTitle: 'Clerk', employer: 'Firm', monthlyIncomeNative: 3000, reliability,
    relationship: 60, monthsHere: 24, lateMonths: 0, arrearsLocal: 0, arrearsNoted: true, jobLost: false, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 0, count: 1, renewalOffered: true, rentNative: 1500, signedYear: 1997, legacyRentFrozen: { year: 1998, month: 5 } };
  p.nativeMonthlyRent = 1500;
  S.people = { tp: { id: 'tp', firstName: 'Hana', fullName: 'Hana Fathy', alive: true, age: 34, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Clerk', employer: 'Firm', wageModel: 1, monthlyIncomeNative: 3000, monthlyIncomeLocal: 3000 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  /* a fixed stream, so the month's roll is the same one every run: 7919 draws a paid month here */
  S.rngState = rng;
  return { S, p, t: st.tenant };
}

/* (1) A TENANT WHO PAYS, IN A PAUSED MONTH: the rent lands, the arrears do not move, and the month still says it is paused. */
{
  const { S, p, t } = scene();
  const net = rentNetOfManagement(S, p);
  assert.equal(net.gross, 1500);
  const r = landlordRentForMonth(S, p);
  assert.equal(r.leaseRenewalPending, true, 'the month knows the renewal is still waiting');
  assert.equal(r.amount, net.net, 'and the rent that comes in still comes in');
  assert.equal(r.arrearsPaid, 0);
  assert.equal(tenantArrearsLocal(S, p, t), 0, 'nothing is owed and nothing is added');
  assert.equal(t.paidOnTimeLastMonth, true, 'the payment is recorded as what it was');
  assert.ok(/paid by Hana Fathy/.test(String(r.label)), 'the rent line names the payment');
}

/* (2) A MISS IN A PAUSED MONTH: the shortfall waits for the answer instead of being added, and the line says so.
   The month's roll is a draw, so the test takes the first stream that misses rather than pretending one seed is every seed. */
{
  let checked = 0;
  for (let rng = 1; rng <= 60 && !checked; rng++) {
    const { S, p, t } = scene({ reliability: 0, rng });
    const r = landlordRentForMonth(S, p);
    if (r.amount !== 0) continue; /* that stream drew a payment; the miss case is the next one */
    checked = 1;
    assert.equal(r.leaseRenewalPending, true);
    assert.equal(tenantArrearsLocal(S, p, t), 0, 'nothing was added to the balance while the renewal waits');
    assert.equal(t.lateMonths, 1, 'the miss is still counted, because it happened');
    const line = S.journal[0].text;
    assert.ok(/renewal is still waiting on your answer/.test(line), 'the line says why the balance did not move');
    assert.ok(!/is now owed/.test(line), 'and does not claim a balance that did not grow');
    assert.equal(S.sceneQueue.filter(x => x && /arrears/i.test(String(x.key || ''))).length, 0, 'the arrears decision is held, not offered');
  }
  assert.equal(checked, 1, 'a missing month was found among the streams tried');
}
console.log('v676cl paused-month-still-pays-rent: ok');
