// Move In on a let property: the tenant is not sent away mid-lease. The button is disabled with the months left, and the action refuses.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { findTenant, normalizeLandlordState } = await import('../src/systems/propertyLandlord.js');
const { moveIntoOwnedProperty } = await import('../src/systems/economyEngine.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const s = createNewLifeState({ country: 'usa', seed: 1 }); ensureExtendedState(s); s.year = 2026; s.month = 3; s.player.age = 30; s.money.cash = 1e7; s.career.businesses = [];
const p = { id: 'owned', name: 'Fixture home', country: 'usa', nativeValue: 100000, valueLocal: 100000, nativeMonthlyRent: 1000, rentedOut: true, tenantMode: 'long_term', conditionPct: 100 };
s.housing.properties = [p]; {const _r=findTenant(s, p);assert.ok(_r.ok,"findTenant(s, p) refused: "+_r.msg);}
const L = normalizeLandlordState(s, p); L.lease.monthsLeft = 9; const tenant = L.tenant.name, cash = s.money.cash;
const html = renderRealEstateTabHtml(s, {});
assert.ok(!/data-action="move-into-prop"/.test(html), 'no live Move In button while let');
assert.match(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), /Let for 9 more months/);
const r = moveIntoOwnedProperty(s, 'owned');
assert.equal(r.ok, false); assert.match(r.msg, /has 9 months left on the lease/);
assert.equal(L.tenant && L.tenant.name, tenant, 'the tenant stays'); assert.equal(p.rentedOut, true); assert.equal(s.money.cash, cash, 'no deposit refunded');
L.lease.monthsLeft = 0;
assert.match(renderRealEstateTabHtml(s, {}), /data-action="move-into-prop"/, 'Move In is back when the lease has ended');
assert.equal(moveIntoOwnedProperty(s, 'owned').ok, true);
console.log('PASS v222-move-in-let-property');
