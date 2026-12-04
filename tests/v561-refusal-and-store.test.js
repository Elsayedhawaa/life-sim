import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, migrateBusinesses } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import { rentBusinessPremises, listCommercialPremises, unitFamiliesFor, familyOfUnitId } from '../src/systems/businessPremises.js';
import { openBranchOfType, listBranches } from '../src/systems/businessBranches.js';

const fresh = () => { const s = createNewLifeState({ country: 'egy', seed: 11 }); ensureExtendedState(s); s.year = 2026; s.month = 3; s.player.age = 34; s.money.cash = 5e7;
  /* the player holds the medicine degree, so the launch is allowed and the test is about the month, not the licence */
  s.education.degrees = ['medicine'];
  return s; };

/* 1. A refused month stays refused: nothing downstream puts takings back on the line. */
{
  const s = fresh();
  const r = createBusiness(s, 'enterprise_clinic', 'Hawaa Clinic', { mode: 'full_time' });
  assert.ok(r.ok, r.msg);
  const biz = r.biz || s.career.businesses.find(b => b.typeId === 'enterprise_clinic');
  /* the doctor who opened the clinic has left and the player is not a doctor himself: the trade may not open */
  biz.staff = []; biz.manager = null; s.education.degrees = [];
  biz.monthEffects = { revenueAdd: 90000, revenueMult: 1.4, costAdd: 0, notes: [] };
  const pl = computeBusinessMonthFull(s, biz);
  assert.equal(pl.blockedRole, 'doctor', 'the missing role is named on the month');
  assert.equal(pl.revenue, 0, 'a clinic with no doctor takes nothing, whatever a month effect adds');
  assert.equal(pl.refusedRevenue, true);
  assert.ok(pl.costs > 0, 'the rent and the payroll are still owed');
  assert.ok(pl.net < 0);
}
/* 2. With the doctor on the roster the same clinic trades. */
{
  const s = fresh();
  const r = createBusiness(s, 'enterprise_clinic', 'Hawaa Clinic', { mode: 'full_time' });
  const biz = r.biz || s.career.businesses.find(b => b.typeId === 'enterprise_clinic');
  biz.staff = [{ id: 'd1', name: 'Dr Saeed', role: 'doctor', skill: 70, wageLocal: 12000, morale: 80 }];
  companyAction(s, biz, 'niche', '0');
  biz.enterprise.stage = 'trading';
  const pl = computeBusinessMonthFull(s, biz);
  assert.equal(pl.blockedRole ?? null, null);
  assert.ok(pl.revenue > 0, 'a staffed clinic takes patients');
}
/* 3. A store is not an address: a clinic is never offered one and cannot rent one. */
{
  const s = fresh();
  assert.ok(!unitFamiliesFor('enterprise_clinic').some(f => f.id === 'storage'), 'a clinic is offered no storage');
  const r = createBusiness(s, 'enterprise_clinic', 'Hawaa Clinic', { mode: 'full_time' });
  const biz = r.biz || s.career.businesses.find(b => b.typeId === 'enterprise_clinic');
  const all = listCommercialPremises(s, biz.city, biz.country, 'egy', null);
  assert.ok(!all.some(u => u.unitId === 'unit_storage_small'), 'the ladder for a named trade carries no store');
  const rented = rentBusinessPremises(s, biz, 'unit_storage_small', { confirmedMove: true });
  assert.equal(rented.ok, false, 'the clinic cannot rent a storage unit');
}
/* 4. A clinic already standing in a storage unit is moved out on load, once, at its own trade's rent. */
{
  const s = fresh();
  const r = createBusiness(s, 'enterprise_clinic', 'Hawaa Clinic', { mode: 'full_time' });
  const biz = r.biz || s.career.businesses.find(b => b.typeId === 'enterprise_clinic');
  const office = listCommercialPremises(s, biz.city, biz.country, 'egy', biz).find(u => familyOfUnitId(u.unitId) === 'office');
  assert.ok(office, 'the clinic has an office to move to');
  biz.premises = { kind: 'rented', unitId: 'unit_storage_small', label: 'Storage unit', monthlyRentLocal: 3000, conditionPct: 90, city: biz.city };
  migrateBusinesses(s);
  assert.equal(biz.premises.unitId, office.unitId, 'the clinic now trades from an office');
  assert.equal(biz.premises.monthlyRentLocal, office.monthlyRentLocal, 'at the office rent, not the store rent');
  assert.equal(biz.premises.movedFromStore, true);
  assert.ok(biz.maxLevel > 0, 'a real unit gives the clinic room to grow');
}
/* 5. A branch whose parent is gone goes back to the business it belongs to, and a branch of a trade is that trade's place. */
{
  const s = fresh();
  {const _r=createBusiness(s, 'roastery_chain', 'Hawaa Specialty', { mode: 'full_time' });assert.ok(_r.ok,"createBusiness(s, 'roastery_chain', 'Hawaa Specialty', { mode: 'full_time' }) refused: "+_r.msg);}
  const parent = s.career.businesses.find(b => b.typeId === 'roastery_chain' && !b.isBranch);
  const opened = openBranchOfType(s, parent, 'Alexandria', 'shop');
  assert.ok(opened.ok, opened.msg);
  const branch = opened.branch;
  /* a coffee seller buys its coffee in and sells it, so it and its branches rent the shop family, not a roasting room */
  assert.equal(branch.premises.unitId, 'comm_shop', 'a coffee seller\'s branch is a shop');
  branch.parentBusinessId = 'biz_gone';
  migrateBusinesses(s);
  assert.equal(branch.parentBusinessId, parent.id, 'the branch is reachable from its parent again');
  assert.ok(listBranches(s, parent).some(b => b.id === branch.id));
}
console.log('A refused month keeps its takings at zero, no business trades from a store, and a branch finds its parent.');
