import assert from 'node:assert/strict';
/* v223 - THE LEASE CARD PRINTS A TENANCY STANDING, AND ARREARS PULL IT DOWN. The card said "a good relationship (79/100)" for a tenant who
   owed 272,997 EGP, had been late 6 times and had not been spoken to since 1993, while the People card's own affection, respect and trust
   for him were 59, 72 and 63. The 79 is the tenancy's score (late months -4, out of work -2, an on-time month +1); it is not how he feels
   about the landlord, so the card now says "Tenancy standing" and no longer says "relationship". And nothing in it answered the arrears
   balance: 34 months behind still read good. At 3 months of rent owed or more, each settled month costs 3 points on top, and an on-time
   month no longer returns one. Two identical tenancies and the same dice, one with 34 months owed and one with none. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function scene() {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.city = 'Cairo';
  /* v676w - the fixture home is one a tenant can carry: since the 40% rule a tenancy does not start on a rent above 40% of the
   tenant's pay, and an 8.9m EGP villa in 2026 lets for 34,930 EGP/mo against a 26,522 ceiling. The mechanics under test (rent,
   fee, net, arrears, the ceiling gating letting only) are unchanged by the figure. */
const v = 4000000;
  const p = { id: 'prop_t', name: 'Custom-Built Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, monthsLeft: 0, furnishedRooms: {}, upgrades: [] };
  S.housing.properties.push(p);
  assert.ok(L.findTenant(S, p, { postNow: true }).ok);
  return { S, p };
}
const rentOf = (S, p) => Math.round(L.effectiveMonthlyRentLocal(S, p) * 0.88);
const run = (owedMonths, months = 10) => {
  const { S, p } = scene(); const t = L.normalizeLandlordState(S, p).tenant;
  t.relationship = 79; t.reliability = 100; L.setTenancyArrearsLocal(S, p, t, Math.round(owedMonths * rentOf(S, p)));
  const start = t.relationship; const trail = [];
  for (let i = 0; i < months; i++) { S.month++; if (S.month > 12) { S.month = 1; S.year++; } L.landlordRentForMonth(S, p); trail.push(t.relationship); }
  return { S, p, t, start, trail };
};
const clean = run(0), behind = run(34);
assert.ok(L.tenantArrearsLocal(behind.S, behind.p, behind.t) > 3 * rentOf(behind.S, behind.p), 'the behind tenant is still more than three months in arrears');
assert.ok(behind.t.relationship < 50, `34 months behind no longer reads good after ten months: ${behind.trail.join(', ')}`);
assert.ok(clean.t.relationship - behind.t.relationship >= 20, `same dice, same tenant: owing 34 months costs at least 20 points over ten months (${clean.t.relationship} against ${behind.t.relationship})`);
assert.ok(behind.trail.every((v, i) => i === 0 || v <= behind.trail[i - 1]), `no month returns a point while the debt stands over three months: ${behind.trail.join(', ')}`);
/* below the line nothing changes: one month owed still gets the on-time month's point back, or the late month's loss */
{
  const a = run(1, 3), b = run(0, 3);
  assert.ok(L.tenantArrearsLocal(a.S, a.p, a.t) < 3 * rentOf(a.S, a.p), 'one month owed stays under the line over these three months');
  assert.deepEqual(a.trail, b.trail, 'under three months owed the score moves exactly as it does with none: ' + a.trail + ' vs ' + b.trail);
}
/* the card */
{
  const { S, p } = scene(); const t = L.normalizeLandlordState(S, p).tenant;
  t.relationship = 79; t.lateMonths = 6; L.setTenancyArrearsLocal(S, p, t, 272997);
  /* a tenant six late months in, in his twentieth month here: the card's count needs months to count (v676v prints no count on a
     tenancy that has just started) */
  t.monthsHere = 20;
  const text = plain(renderLandlordSectionHtml(S));
  /* v676u - the word is the payment record now, not the relationship score: six late months in the months he has been here, said
     as a count. The old assertion read "good (79/100)" for a tenant six months behind. */
  assert.ok(/Tenancy standing \w+ \(\d+ of \d+ months paid on time\)/.test(text), 'the card prints a tenancy standing from the payments: ' + (text.match(/Tenant:[^·]*·[^·]*·[^·]*/) || [''])[0]);
  assert.ok(!/relationship/i.test(text), 'the lease card no longer calls the tenancy score a relationship');
  assert.ok(/Owes 272,997/.test(text), 'the arrears line is unchanged');
}
console.log('Passed v223 tenancy standing and arrears');
