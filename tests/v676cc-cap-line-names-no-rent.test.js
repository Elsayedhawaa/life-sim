// v676cc - THE DIARY LINE NAMES NO RENT, AND A CAP OF ZERO IS NOT A CAP.
// The ceiling line printed the CURRENT rent as the thing the cap was six months of ("the six-month cap, six months of the
// 9,250 rent"). The cap that actually stops the rent is six months of the rent the arrears were booked at, which for his villa
// is 379,218 (63,203 six times), so the diary was telling him his cap was 55,500 while the card counted missed months on the
// other screen. It names no rent now, the same way the card does. And where no booked rent can be named the ceiling is 0, which
// is no cap: that tenancy keeps booking a full month every month, so a line promising "no more rent will be added" is false.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function scene({ arrears = 0, booked = true, jobLost = true, reliability = 40 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.city = 'Cairo'; S.player.age = 28;
  const v = 8871112;
  const p = { id: 'prop_a', name: 'Katameya Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v,
    valueYear: 1998, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = L.normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 0, monthlyIncomeNative: 0,
    reliability, relationship: 60, monthsHere: 20, lateMonths: 0, arrearsLocal: arrears, arrearsNoted: true,
    jobLost, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 999, count: 1, renewalOffered: false };
  if (booked) st.tenant.arrearsBookedRentLocal = L.rentNetOfManagement(S, p).gross;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeLocal: 0 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}
const CAP_LINE = /No more rent will be added/;
const gross = (S, p) => L.rentNetOfManagement(S, p).gross;

/* 1. The line names no rent, so there is no second rent figure to compare against the one on the card. */
{
  const { S, p, t } = scene({ arrears: 446698 });
  const ceiling = L.arrearsCeilingLocal(S, p, t);
  assert.equal(ceiling, Math.round(gross(S, p) * 6), 'the cap is six months of the booked rent');
  L.landlordRentForMonth(S, p);
  const lines = S.journal.filter(e => CAP_LINE.test(e.text));
  assert.equal(lines.length, 1, `one ceiling line: ${S.journal.map(e => e.text).join(' | ')}`);
  const text = lines[0].text;
  assert.ok(text.includes('446,698'), `it still names the balance that stops: ${text}`);
  assert.ok(!/[\d,]+ EGP rent/.test(text), `and no rent figure at all: ${text}`);
  assert.ok(!text.includes('9,250'), `not the current rent: ${text}`);
  assert.ok(!text.includes('63,203'), `and not the rent the arrears were booked at: ${text}`);
}

/* 2. The diary and the card name the same rule in the same words, so a player cannot read two caps off two screens. */
{
  const { S, p, t } = scene({ arrears: 446698 });
  L.landlordRentForMonth(S, p);
  const text = S.journal.filter(e => CAP_LINE.test(e.text))[0].text;
  const card = plain(renderLandlordSectionHtml(S, p));
  assert.ok(/the rent this home was charged then/.test(text), `the diary uses the card's phrase: ${text}`);
  assert.ok(/the rent this home was charged then/.test(card), `and the card says it too: ${card.slice(0, 900)}`);
}

/* 3. A cap of zero is not a cap: nothing promises the rent has stopped when there is no ceiling to stop it. */
{
  const { S, p, t } = scene({ arrears: 0, booked: false });
  assert.equal(L.arrearsCeilingLocal(S, p, t), 0, 'no booked rent can be named, so there is no ceiling yet');
  L.landlordRentForMonth(S, p);
  const first = L.tenantArrearsLocal(S, p, t);
  assert.ok(first > 0, 'the month is booked');
  assert.equal(S.journal.filter(e => CAP_LINE.test(e.text)).length, 0,
    `and nothing claims the rent has stopped: ${S.journal.map(e => e.text).join(' | ')}`);
  L.landlordRentForMonth(S, p);
  assert.ok(L.tenantArrearsLocal(S, p, t) > first, 'because the next month adds again, the promise would have been false');
}

/* 4. Once a booked rent exists the cap is real, and the line is said once. */
{
  const { S, p, t } = scene({ arrears: 446698 });
  L.landlordRentForMonth(S, p);
  L.landlordRentForMonth(S, p);
  L.landlordRentForMonth(S, p);
  assert.equal(S.journal.filter(e => CAP_LINE.test(e.text)).length, 1, 'said once per tenancy, not every month');
}

console.log('v676cc: the ceiling line names no rent, and a cap of zero says nothing.');
