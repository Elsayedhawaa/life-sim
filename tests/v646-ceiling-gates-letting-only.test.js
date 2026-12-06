import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { findTenant, tickLandlordMonth, normalizeLandlordState, effectiveMonthlyRentNative, rentAffordability, LET_RENT_NOTE_PCT } from '../src/systems/propertyLandlord.js';

/* v646 - the affordability ceiling gates letting only; an existing tenancy runs to the lease end and is not renewed. A rent that moves by
   LET_RENT_NOTE_PCT or more, or that differs from the rent the tenancy was let at, is told with both figures. */
function scene() {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.city = 'Cairo';
  /* v676w - the fixture home is one a tenant can carry: since the 40% rule a tenancy does not start on a rent above 40% of the
   tenant's pay, and an 8.9m EGP villa in 2026 lets for 34,930 EGP/mo against a 26,522 ceiling. The mechanics under test (rent,
   fee, net, arrears, the ceiling gating letting only) are unchanged by the figure. */
const v = 4000000;
  const p = { id: 'prop_t', name: 'Custom-Built Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, monthsLeft: 0, furnishedRooms: {}, upgrades: [] };
  S.housing.properties.push(p);
  assert.ok(findTenant(S, p, { postNow: true }).ok);
  return { S, p, L: normalizeLandlordState(S, p) };
}
const text = (S) => S.journal.map(j => j.text || j.message || j).join('\n');
const tick = (S, p) => { S.month++; if (S.month > 12) { S.month = 1; S.year++; } tickLandlordMonth(S, p); };
{ // the same home in 1997 fails the ceiling: the tenant stays, is told once, and is let go only at the lease end
  const { S, p, L } = scene(); tick(S, p);
  S.year = 1997;
  /* v676af - the ceiling is about what a NEW tenant could take on, and the country's top income now includes the households at the
     top of the distribution. So the home that fails it is one whose rent sits above 40% of even that, carried by a sitting tenant
     whose pay covers it: the shape an old save holds, and the reason this rule exists. */
  L.lease.rentNative = 300000;
  S.people[L.tenant.personId].career.monthlyIncomeNative = 900000;
  L.tenant.monthlyIncomeLocal = 900000;
  assert.equal(rentAffordability(S, p).affordable, false);
  L.lease.monthsLeft = 8; tick(S, p);
  assert.ok(L.tenant, 'a paying tenant is not sent away by the ceiling');
  assert.ok(/is more than any new tenant in .* could pay\. .* stays as long as they pay it/.test(text(S)));
  tick(S, p); assert.equal((text(S).match(/stays as long as they pay it/g) || []).length, 1, 'told once');
  /* v676x - the lease end is the card's decision, not the tick's: the tenancy is not ended silently, the renewal card carries the
     resolution (let them go, or sell with them in place) with the numbers that make the renewal impossible. */
  /* v676x - THE LEASE END IS THE CARD'S DECISION, NOT THE TICK'S. This tenant CAN carry the rent (36% of his pay): the country
     ceiling only says no new tenant could take the home on, so the ordinary renewal card stands and nobody is sent away. The
     tenancy the pay cannot carry is the one the card settles, and that case is v676x's own test. */
  L.lease.monthsLeft = 0; L.lease.renewalOffered = false; tick(S, p);
  assert.ok(L.tenant, 'a tenant who pays is not ended at the lease end by the country ceiling');
  assert.equal(L.lease.renewalOffered, true, 'the lease end opens the offer');
  const card = (S.activeScene && /lease_renew_/.test(String(S.activeScene.key))) ? S.activeScene
    : (S.sceneQueue || []).find(q => q && /lease_renew_/.test(String(q.key)));
  assert.ok(card, 'the renewal card is standing');
  assert.ok(card.choices.some(c => /Renew at the same rent/.test(c.label)), 'with the renewal offered: ' + card.choices.map(c => c.label).join(' | '));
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
{ // v676ad - a tenancy let at a different rent than the formula prices writes NO "changes from" line, however far apart they are
  const { S, p, L } = scene(); p.nativeMonthlyRent = Math.round(effectiveMonthlyRentNative(S, p) * 2.4); tick(S, p);
  assert.ok(!/changes from/.test(text(S)), 'the false rent-change sentence is gone, not reworded');
  tick(S, p); assert.ok(!/changes from/.test(text(S)), 'and it does not come back on the next tick');
}
console.log('v646 ok');
