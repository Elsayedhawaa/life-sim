// v676cg - A BALANCE THE RECORD CANNOT ACCOUNT FOR SAYS SO.
// His terrace owed 536,702 with four misses in the diary. The count is held back because it cannot account for the figure, so the
// card was left saying only that it owed a number and that the balance had stopped growing, with nothing about why it is that
// large. Where the count cannot account for the balance, one plain sentence says the record is short of it: no count is invented
// and the balance is not restated.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function scene({ arrears, lateMonths }) {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.city = 'Cairo'; S.player.age = 28;
  const v = 8871112;
  const p = { id: 'prop_a', name: 'Katameya Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v,
    valueYear: 1998, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = L.normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 0, monthlyIncomeNative: 0,
    reliability: 40, relationship: 60, monthsHere: 20, lateMonths, arrearsLocal: arrears, arrearsNoted: true,
    jobLost: true, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  st.tenant.arrearsBookedRentLocal = L.rentNetOfManagement(S, p).gross;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 0 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}
const SENTENCE = 'part of this was booked in months the record has no line for';

/* 1. The terrace's shape: the count cannot account for the balance, so the card says the record is short of it. */
{
  const probe = scene({ arrears: 0, lateMonths: 4 });
  const gross = L.rentNetOfManagement(probe.S, probe.p).gross;
  const balance = Math.round(gross * 40);
  const { S, p, t } = scene({ arrears: balance, lateMonths: 4 });
  assert.equal(L.arrearsCapClause(S, p, t), '', 'no count is printed');
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(card.includes(SENTENCE), `the card says why the figure is that large: ${card.slice(0, 900)}`);
  assert.ok(card.includes(balance.toLocaleString('en-US')), 'and the balance it is about is still there, unrestated');
  assert.equal(L.tenantArrearsLocal(S, p, t), balance, 'nothing moved it');
}

/* 2. The villa's shape: the count accounts for the balance, so the count speaks and the sentence does not. */
{
  const probe = scene({ arrears: 0, lateMonths: 8 });
  const gross = L.rentNetOfManagement(probe.S, probe.p).gross;
  const { S, p, t } = scene({ arrears: Math.round(gross * 8 * 0.88), lateMonths: 8 });
  assert.ok(/8 missed months/.test(L.arrearsCapClause(S, p, t)), 'the count speaks');
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(!card.includes(SENTENCE), `and the card does not claim a missing record it has: ${card.slice(0, 900)}`);
}

/* 3. A balance under the cap is a live balance, not a record that fell short: the sentence stays off. */
{
  const probe = scene({ arrears: 0, lateMonths: 2 });
  const gross = L.rentNetOfManagement(probe.S, probe.p).gross;
  const { S, p } = scene({ arrears: Math.round(gross * 3), lateMonths: 2 });
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(!card.includes(SENTENCE), `an under-cap balance makes no claim about the record: ${card.slice(0, 900)}`);
}

console.log('v676cg: a balance the record cannot account for says so, once, in plain words.');
