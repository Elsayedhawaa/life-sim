// a4 - WHERE THE LEASE REPAIR SPEAKS. Main's ruling (5 Dec, 6:41 PM): "print the journal line only where the figure actually
// changes". A lease still running carries a rent he acts on for the rest of the term, so the line that fixes it belongs in the
// journal. A lease that has already run out is waiting on its renewal card, which re-prices it anyway: its freeze is bookkeeping
// and goes in the repair log, with the rest of the load's own work.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, freezeLeaseRents } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function scene(monthsLeft) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28;
  const v = 3698049;
  const p = { id: 'prop_v', name: 'Villa', shape: 'villa', country: 'egy', city: 'Cairo', valueLocal: v, nativeValue: v, valueYear: 1998,
    conditionPct: 85, rentedOut: true, tenantMode: 'long_term', areaM2: 390, rooms: 8, gardenM2: 400, footprintM2: 200 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 406, reliability: 48,
    relationship: 46, monthsHere: 17, lateMonths: 8, arrearsLocal: 0, arrearsNoted: true, jobLost: false, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft, count: 1, renewalOffered: monthsLeft === 0 };
  /* v676bc - the load pass only reaches a lease it has a last charge for; the rent written is the market read either way (a4). */
  st.lastRentNative = 9250;
  S.journal = []; S.repairLog = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p };
}
const has = (list, name) => (list || []).filter(e => String(e.text).startsWith(`The rent on ${name} is fixed at`)).length;

{
  const { S } = scene(9);
  assert.equal(freezeLeaseRents(S), 1, 'the legacy lease is frozen');
  assert.equal(has(S.journal, 'Villa'), 1, 'a running lease is said in the journal');
  assert.equal(has(S.repairLog, 'Villa'), 0, 'and not in the repair log');
}
{
  const { S } = scene(0);
  assert.equal(freezeLeaseRents(S), 1, 'the lease is frozen too');
  assert.equal(has(S.journal, 'Villa'), 0, 'a lease that has run out is not a money line');
  assert.equal(has(S.repairLog, 'Villa'), 1, 'it goes in the repair log');
}
{
  const { S, p } = scene(9);
  freezeLeaseRents(S);
  assert.ok(Number(normalizeLandlordState(S, p).lease.rentNative) > 0, 'the lease carries the rent');
  const before = S.journal.length + S.repairLog.length;
  assert.equal(freezeLeaseRents(S), 0, 'a second read freezes nothing');
  assert.equal(S.journal.length + S.repairLog.length, before, 'and says nothing');
}
console.log('a4 lease repair: a running lease speaks in the journal, an ended one in the repair log - OK');
