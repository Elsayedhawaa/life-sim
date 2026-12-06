// A sitting tenant pays the rent signed on the lease. Maintain, a renovation and the monthly tick do not move it; renewal states the market rent and the change is the lease's only way to move.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const pl = await import('../src/systems/propertyLandlord.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const { setPropertyValueLocal } = await import('../src/systems/propertyValue.js');

const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970 }); ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28; S.money.cash = 900_000_000;
const p = { id: 'h1', name: 'Terrace', country: 'gbr', shape: 'house', nativeValue: 400000, valueYear: 1995, valueLocal: 0, conditionPct: 50, gardenM2: 200, footprintM2: 100, areaM2: 140, nativeMonthlyRent: 0, rentedOut: true };
S.housing.properties = [p]; S.housing.currentHomeId = 'other'; setPropertyValueLocal(S, p);
const L = pl.normalizeLandlordState(S, p);
S.people.pp = { id: 'pp', firstName: 'Sophie', lastName: 'T', fullName: 'Sophie T', alive: true, age: 34, career: { jobTitle: 'Driver', employer: 'X', monthlyIncomeNative: 90000 } };
L.tenant = { personId: 'pp', name: 'Sophie', jobTitle: 'Driver', employer: 'X', monthlyIncomeLocal: 90000, reliability: 80, relationship: 60, monthsHere: 3, lateMonths: 0, arrearsLocal: 0, arrearsNoted: false, jobLost: false, graceMonthsLeft: 0, eviction: null };
L.lease = { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false }; /* a lease from before it held a rent */
/* v676bc - THE LOAD PASS DOES NOT ASK THE MARKET. This lease carries no last charge, so the load pass has no figure to freeze it at
   and must not reach for effectiveMonthlyRentNative, a fresh read of the current month; the month tick freezes it at the rent it
   actually charges. The assertions below are the new rule stated outright, not a weaker version of the old one. */
const rent = () => pl.effectiveMonthlyRentNative(S, p);
const chargedAtTick = rent();
assert.equal(pl.freezeLeaseRents(S), 0, 'the load pass freezes nothing when no lease carries a last charge');
assert.equal(L.lease.rentNative, undefined, 'and leaves the lease unsigned rather than freezing it at a market read');
pl.tickLandlordMonth(S, p, chargedAtTick);
const signed = L.lease.rentNative; assert.ok(signed > 0);
assert.equal(signed, chargedAtTick, 'the month tick freezes it at the rent it just charged');
assert.equal(rent(), signed);
S.journal = [];
const m = pl.maintainProperty(S, 'h1'); assert.ok(m.ok, m.msg);
assert.equal(rent(), signed, 'Maintain does not move the rent in force');
assert.ok(pl.marketMonthlyRentNative(S, p) > signed, 'it raises what the home would let for');
assert.ok(/renewal/.test(m.msg), 'and the card says so');
const r = cls.renovateProperty(S, 'h1'); assert.ok(r.ok, r.msg);
assert.equal(rent(), signed, 'a renovation does not move it either');
for (let i = 0; i < 6; i++) { S.month = 6 + i; pl.tickLandlordMonth(S, p); }
assert.equal(rent(), signed, 'nor do six months of ticks');
assert.equal(pl.rentNetOfManagement(S, p).gross, Math.round(signed * (await import('../src/data/economy.js')).convertCurrency(1, 'gbr', 'egy', S.year)), 'the receipt reads the signed rent');
/* renewal at the same rent keeps it and states the market rent beside it */
S.journal = []; const same = pl.renewLease(S, 'h1', 'same'); assert.ok(same.ok);
assert.equal(rent(), signed);
assert.ok(S.journal.some(e => /would let for/.test(e.text)), 'the renewal line names the market rent');
console.log('lease rent frozen: ok');
