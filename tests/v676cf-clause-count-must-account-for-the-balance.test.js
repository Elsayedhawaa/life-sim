// v676cf - THE MISSED-MONTHS CLAUSE PRINTS ONLY WHEN THE COUNT ACCOUNTS FOR THE BALANCE.
// His rule: no card shows a count that contradicts the figure beside it. The villa passes (8 x 63,203 against 446,698, inside
// one month's rent); the terrace, at 536,702 with four misses in the diary, fails by a mile and says nothing until its balance
// is reconciled.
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
    jobLost: false, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  st.tenant.arrearsBookedRentLocal = L.rentNetOfManagement(S, p).gross;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 1000000 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}

/* 1. The villa's shape: the count times the booked rent lands within one month of the balance, so the clause speaks. */
{
  const probe = scene({ arrears: 0, lateMonths: 8 });
  const gross = L.rentNetOfManagement(probe.S, probe.p).gross;
  const { S, p, t } = scene({ arrears: Math.round(gross * 8 * 0.88), lateMonths: 8 });
  const clause = L.arrearsCapClause(S, p, t);
  assert.ok(/8 missed months at the rent this home was charged then/.test(clause), `the villa's shape speaks: ${clause}`);
  assert.ok(/no more rent is being added/.test(clause), 'and says what the cap does');
}

/* 2. The terrace's shape: the balance is far more than the count accounts for, so the clause says nothing at all. */
{
  const probe = scene({ arrears: 0, lateMonths: 4 });
  const gross = L.rentNetOfManagement(probe.S, probe.p).gross;
  const { S, p, t } = scene({ arrears: Math.round(gross * 40), lateMonths: 4 });
  assert.equal(L.arrearsCapClause(S, p, t), '', 'no count is printed against a balance it cannot account for');
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(!/missed month/.test(card), `and the card shows no count: ${card.slice(0, 900)}`);
  assert.ok(card.includes(Math.round(gross * 40).toLocaleString('en-US')), 'while the balance it does owe is still there');
}

/* 3. A balance just outside one month's rent of the count is refused too: the rule is one month, not a wide tolerance. */
{
  const probe = scene({ arrears: 0, lateMonths: 8 });
  const gross = L.rentNetOfManagement(probe.S, probe.p).gross;
  const { S, p, t } = scene({ arrears: Math.round(gross * 8) + Math.round(gross * 1.2), lateMonths: 8 });
  assert.equal(L.arrearsCapClause(S, p, t), '', 'more than one month out and it stops speaking');
}

console.log('v676cf: the clause prints only when the count accounts for the balance.');
