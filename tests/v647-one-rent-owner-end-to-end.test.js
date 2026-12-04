import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { purchaseLandPlot, startCustomConstructionOnLand, tickMegaSystemsMonthly, buyCompoundOrDistrictUnit, upgradePropertyFinishing, togglePropertyTenantMode } from '../src/systems/completeLifeSystems.js';
import { PROPERTY_UNITS, COMPOUNDS_BY_COUNTRY, FINISHING_TIERS } from '../src/data/megaRealEstate.js';
import { defaultSpec } from '../src/systems/landSpec.js';
import { effectiveMonthlyRentNative, tickLandlordMonth } from '../src/systems/propertyLandlord.js';

/* v647 - every path that sets a home's rent writes the figure the monthly tick will keep (effectiveMonthlyRentNative, the one owner),
   so a rent is never typed at one yield and re-priced at another on the first tick. (The tick may move it by one month of condition decay, under 2%.) Each path is driven to a stored rent. */
const fresh = () => { const S = createNewLifeState({ country: 'egy', seed: 55 }); ensureExtendedState(S); S.year = 2026; S.player.age = 30; S.money.cash = 1e12; return S; };
const keeps = (S, p, why) => {
  assert.ok(p, why + ': a property exists');
  assert.equal(p.nativeMonthlyRent, effectiveMonthlyRentNative(S, p), why + ': stored rent is the effective rent');
  const stored = p.nativeMonthlyRent; p.rentedOut = true; tickLandlordMonth(S, p);
  /* the tick still moves the rent by one month of condition decay (0.6 points of condition) and the cycle, never by a re-priced yield */
  assert.ok(Math.abs(p.nativeMonthlyRent - stored) / stored < 0.02, why + ': the first tick moves it only by a month of drift, ' + stored + ' -> ' + p.nativeMonthlyRent);
};
{ // custom build completion
  const S = fresh(); assert.ok(purchaseLandPlot(S, 'land_nc_5th').ok);
  assert.ok(startCustomConstructionOnLand(S, S.housing.lands[0].id, defaultSpec()).ok);
  for (let i = 0; i < 40 && S.housing.lands.length; i++) tickMegaSystemsMonthly(S);
  const p = S.housing.properties[0]; assert.ok(p.nativeMonthlyRent > 0, 'a finished custom home has a rent'); keeps(S, p, 'completion');
}
{ // a development unit bought
  const S = fresh(); const dev = COMPOUNDS_BY_COUNTRY.egy[0];
  const r = buyCompoundOrDistrictUnit(S, { devId: dev.id, unitId: PROPERTY_UNITS.find(u => !u.countries || u.countries.includes('egy')).id, finishId: FINISHING_TIERS[3].id, moveIn: false });
  assert.ok(r.ok, r.msg); assert.ok(r.prop.nativeMonthlyRent > 0); keeps(S, S.housing.properties.find(x => x.id === r.prop.id), 'development unit');
  // finishing upgrade
  const q = S.housing.properties.find(x => x.id === r.prop.id); const up = upgradePropertyFinishing(S, q.id, FINISHING_TIERS[FINISHING_TIERS.length - 1].id);
  assert.ok(up.ok, up.msg); keeps(S, q, 'finishing upgrade');
}
{ // short let: a home with no tenant yet
  const S = fresh(); const dev = COMPOUNDS_BY_COUNTRY.egy[0];
  const r = buyCompoundOrDistrictUnit(S, { devId: dev.id, unitId: PROPERTY_UNITS.find(u => !u.countries || u.countries.includes('egy')).id, finishId: FINISHING_TIERS[3].id, moveIn: false });
  assert.ok(r.ok, r.msg); const q = S.housing.properties.find(x => x.id === r.prop.id);
  { const tg = togglePropertyTenantMode(S, q.id); assert.ok(tg.ok, tg.msg); } assert.equal(q.tenantMode, 'short_term'); keeps(S, q, 'short-let switch');
}
console.log('v647 ok');
