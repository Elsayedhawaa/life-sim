// An out-of-work tenant keeps looking for work every month, and arrears are booked at the rent he owes and stop at six
// months of it. One line says where a stored figure stops, naming the figure and the ceiling.
// The balance is read through tenantArrearsLocal: since the arrears became a receivable it lives on that record, and the
// tenancy keeps no copy, so these assertions read the same number through the one reader.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const money = (S, n) => Math.round(Number(n) || 0).toLocaleString('en-US');

function scene({ seed = 5, reliability = 40, arrears = 0 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed }); ensureExtendedState(S);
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
  /* a3 - the tenancy's arrears stand at the rent this home is charged, which is the rent a cap is six months of. */
  st.tenant.arrearsBookedRentLocal = L.rentNetOfManagement(S, p).gross;
  S.people = { tp: { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeNative: 0 }, rel: {}, traits: {} } };
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant };
}
const gross = (S, p) => L.rentNetOfManagement(S, p).gross;
const ceilingOf = (S, p) => Math.round(gross(S, p) * 6);

/* 1. Booked at the rent he owes, not at what lands after the management cut. */
{
  const { S, p, t } = scene();
  L.landlordRentForMonth(S, p);
  assert.equal(L.tenantArrearsLocal(S, p, t), gross(S, p), `one month out of work at ${gross(S, p)} gross owes the gross rent, not the net`);
  assert.ok(L.rentNetOfManagement(S, p).net < gross(S, p), 'the management cut makes the net smaller, so the two figures differ');
}

/* 2. It stops at six months of the rent owed. */
{
  const { S, p, t } = scene();
  for (let i = 0; i < 24; i++) L.landlordRentForMonth(S, p);
  assert.equal(L.tenantArrearsLocal(S, p, t), ceilingOf(S, p), '24 months out of work stops at the six-month ceiling');
  /* P4(b): the sentence was reworded by ruling - it no longer says the balance "stops there", it says what the cap does. */
  const atCeiling = S.journal.filter(e => /at or above six months of the rent this home was charged then/.test(e.text));
  assert.equal(atCeiling.length, 1, `one line says where it stops: ${S.journal.map(e => e.text).join(' | ')}`);
  assert.ok(/six months of the rent this home was charged then/.test(atCeiling[0].text), `the line names no rent, the same way the card does: ${atCeiling[0].text}`);
  assert.ok(!/[\d,]+ EGP rent/.test(atCeiling[0].text), `and prints no rent figure beside the balance: ${atCeiling[0].text}`);
  const shown = [S.activeScene, ...(S.sceneQueue || [])].filter(Boolean).map(q => q.title).join(' | ');
  assert.ok(/months behind/.test(shown), `the existing decision scene is put in front of the player: ${shown}`);
  const before = L.tenantArrearsLocal(S, p, t);
  for (let i = 0; i < 6; i++) L.landlordRentForMonth(S, p);
  assert.equal(L.tenantArrearsLocal(S, p, t), before, 'and it does not grow again until he acts');
}

/* 3. A stored figure already above the ceiling is not restated: it stays, one line names it and the ceiling. */
{
  const { S, p, t } = scene({ arrears: 536702 });
  L.landlordRentForMonth(S, p);
  assert.equal(L.tenantArrearsLocal(S, p, t), 536702, 'the stored figure is not restated');
  const line = S.journal.filter(e => /at or above six months of the rent this home was charged then/.test(e.text));
  assert.equal(line.length, 1, 'one line says so');
  assert.ok(line[0].text.includes('536,702'), `the line names the stored figure: ${line[0].text}`);
  assert.ok(/six months of the rent this home was charged then/.test(line[0].text), `the line names no rent: ${line[0].text}`);
  assert.ok(!/[\d,]+ EGP rent/.test(line[0].text), `and no rent figure: ${line[0].text}`);
  const shownAtCeiling = [S.activeScene, ...(S.sceneQueue || [])].filter(Boolean).map(q => q.title).join(' | ');
  assert.ok(/months behind/.test(shownAtCeiling), `the decision scene is put in front of him when the ceiling is where it stops: ${shownAtCeiling}`);
  L.landlordRentForMonth(S, p);
  assert.equal(S.journal.filter(e => /at or above six months of the rent this home was charged then/.test(e.text)).length, 1, 'it is said once, not every month');
}

/* 4. An out-of-work tenant finds work again, and the label goes with it. */
{
  const { S, p, t } = scene({ seed: 11 });
  assert.ok(/out of work/i.test(plain(renderLandlordSectionHtml(S, p))), 'the card says he is out of work to begin with');
  let found = null;
  for (let i = 0; i < 24 && !found; i++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    L.tickLandlordMonth(S, p);
    if (!t.jobLost) found = S.journal.find(e => /found a new job/.test(e.text));
  }
  assert.ok(found, `he finds work inside two years: ${S.journal.map(e => e.text).join(' | ')}`);
  assert.ok(S.people.tp.career.monthlyIncomeNative > 0, 'and is paid again');
  /* v676bc: the tenancy keeps no copy of the pay; the person's record is the one figure, and the card reads it. */
  assert.ok(!(Number(t.monthlyIncomeLocal) > 0), 'the tenancy record carries no second copy of his pay');
  assert.ok(S.people.tp.career.monthlyIncomeNative > 0, 'the person is paid again');
  assert.ok(!/out of work/i.test(plain(renderLandlordSectionHtml(S, p))), 'the out-of-work label is gone from the card');
}
console.log('tenant arrears and return to work: ok');
