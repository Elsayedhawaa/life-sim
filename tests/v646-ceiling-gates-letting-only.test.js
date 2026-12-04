import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { findTenant, tickLandlordMonth, normalizeLandlordState, effectiveMonthlyRentNative, rentAffordability, LET_RENT_NOTE_PCT } from '../src/systems/propertyLandlord.js';

/* v646 - the affordability ceiling gates letting only; an existing tenancy runs to the lease end and is not renewed. A rent that moves by
   LET_RENT_NOTE_PCT or more, or that differs from the rent the tenancy was let at, is told with both figures. */
function scene() {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.city = 'Cairo';
  const v = 8871112;
  const p = { id: 'prop_t', name: 'Custom-Built Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, monthsLeft: 0, furnishedRooms: {}, upgrades: [] };
  S.housing.properties.push(p);
  assert.ok(findTenant(S, p, { postNow: true }).ok);
  return { S, p, L: normalizeLandlordState(S, p) };
}
const text = (S) => S.journal.map(j => j.text || j.message || j).join('\n');
const tick = (S, p) => { S.month++; if (S.month > 12) { S.month = 1; S.year++; } tickLandlordMonth(S, p); };
{ // the same home in 1997 fails the ceiling: the tenant stays, is told once, and is let go only at the lease end
  const { S, p, L } = scene(); tick(S, p);
  S.year = 1997; assert.equal(rentAffordability(S, p).affordable, false);
  L.lease.monthsLeft = 8; tick(S, p);
  assert.ok(L.tenant, 'a paying tenant is not sent away by the ceiling');
  assert.ok(/stays until the lease ends in \d+ months and it will not be renewed/.test(text(S)));
  tick(S, p); assert.equal((text(S).match(/will not be renewed/g) || []).length, 1, 'told once');
  L.lease.monthsLeft = 0; L.lease.renewalOffered = false; tick(S, p);
  assert.equal(L.tenant, null); assert.ok(/the lease ended and the rent of/.test(text(S)));
}
{ // a move of LET_RENT_NOTE_PCT or more prints old and new
  const { S, p, L } = scene(); tick(S, p);
  L.lastRentNative = Math.round(effectiveMonthlyRentNative(S, p) / (1 - (LET_RENT_NOTE_PCT + 5) / 100)); tick(S, p);
  assert.ok(/The rent on Custom-Built Villa fell from .* to .* a month \(-\d+%\)/.test(text(S)));
}
{ // below the threshold: no line
  const { S, p, L } = scene(); tick(S, p); const before = text(S);
  L.lastRentNative = Math.round(effectiveMonthlyRentNative(S, p) * 1.03); tick(S, p);
  assert.ok(!/rose from|fell from/.test(text(S).slice(before.length)));
}
{ // a tenancy let at a different rent than the formula prices says so, once
  const { S, p, L } = scene(); L.deposit.rentAtSigningLocal = Math.round(L.deposit.rentAtSigningLocal * 2.4); tick(S, p);
  /* the notice quotes the stored rent being replaced (v650 changed the sentence on purpose; this used to pin the old wording) */
  assert.ok(/The rent on .* changes from .* a month, what .* was being charged, to /.test(text(S)));
  tick(S, p); assert.equal((text(S).match(/changes from/g) || []).length, 1);
}
console.log('v646 ok');
