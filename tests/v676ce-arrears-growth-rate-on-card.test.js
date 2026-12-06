// v676ce - NOTHING MOVES THE BALANCE WITHOUT SAYING WHY.
// Out of work the month is booked in full and, after the first one, no diary line is written: the terrace grew nine months in
// his save with nothing said. A line every month is twelve identical lines a year and says no more than a rate, so the card
// states the rate the balance grows at, and says when the cap has stopped it.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const money = n => Math.round(Number(n) || 0).toLocaleString('en-US');

function scene({ arrears = 50000, reliability = 40 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.city = 'Cairo'; S.player.age = 28;
  const v = 8871112;
  const p = { id: 'prop_a', name: 'Katameya Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v,
    valueYear: 1998, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = L.normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 0, monthlyIncomeNative: 0,
    reliability, relationship: 60, monthsHere: 20, lateMonths: 0, arrearsLocal: arrears, arrearsNoted: true,
    jobLost: true, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  st.tenant.arrearsBookedRentLocal = L.rentNetOfManagement(S, p).gross;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 0 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}

/* 1. The card names the rate the balance grows at while the tenant is out of work. */
{
  const { S, p } = scene();
  const gross = L.rentNetOfManagement(S, p).gross;
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(new RegExp(`the balance grows ${money(gross)} EGP a month while they are out of work`).test(card),
    `the card says why the balance moves and by how much: ${card.slice(0, 900)}`);
}

/* 2. A tenant who still pays part of the rent grows the balance by what is short, not by the whole rent. */
{
  const { S, p } = scene({ reliability: 80 });
  const rent = L.rentNetOfManagement(S, p);
  const short = rent.gross - Math.round(rent.net * 0.4);
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(new RegExp(`the balance grows ${money(short)} EGP a month`).test(card), `the rate is the shortfall, not the rent: ${card.slice(0, 900)}`);
}

/* 3. When the cap stops the growth the card says that instead of a rate that is no longer true. */
{
  const { S, p } = scene();
  const ceiling = L.arrearsCeilingLocal(S, p);
  for (let i = 0; i < 40; i++) L.landlordRentForMonth(S, p);
  assert.equal(L.tenantArrearsLocal(S, p), ceiling, 'the balance sits at the cap');
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(/has stopped growing at the six-month cap/.test(card), `and the card says so: ${card.slice(0, 900)}`);
  assert.ok(!/the balance grows/.test(card), 'it does not promise a growth that has stopped');
}

console.log('v676ce: the card states the rate the balance grows at, and stops saying it at the cap.');
