/* v624 - A UNIT THE PLAYER TAKES IS THE UNIT THE MONTH CHARGES.
   Played on his save in the publisher's gate: the lease repair held a small shop at 3,195 for next month, the player then
   signed the medium shop at 6,390, and the month rolled in the OLD unit at its old rent while the screen read the new one.
   The first month's rent on the new unit was already paid, so the placement was bought and thrown away. The player's
   confirm path never dropped the held move (v621 had only taught the repair path to) and never marked the unit as placed,
   so a later heal could not tell a placement from a repair it made itself. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, migrateBusinesses, healSettledRepairMove, applyPendingPremises } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { rentBusinessPremises, listCommercialPremises, houseBusiness } from '../src/systems/businessPremises.js';

const fresh = () => {
  const s = createNewLifeState({ country: 'egy', seed: 624 });
  ensureExtendedState(s);
  s.year = 1997; s.month = 4; s.player.age = 34; s.money.cash = 5e6;
  return s;
};
const cafe = (s) => {
  const r = createBusiness(s, 'cafe', 'Cafe Test', { mode: 'full_time' });
  const biz = r.biz || s.career.businesses.find(b => b.typeId === 'cafe');
  assert.ok(biz, r.msg || 'the cafe opens');
  return biz;
};
/* the state the repair leaves behind: at home, with a unit held for the next month */
const heldState = (s, biz) => {
  biz.premises = { kind: 'home', label: 'Run from home', monthlyRentLocal: 0, conditionPct: 90 };
  biz.pendingPremises = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 3195,
    conditionPct: 90, fromIdx: s.year * 12 + s.month + 1, placedVia: 'move' };
};

/* 1. Signing a unit drops the held move and marks the unit as placed. */
{
  const s = fresh();
  const biz = cafe(s);
  const medium = listCommercialPremises(s, biz.city, biz.country || s.country, biz.figuresCurrency || s.country, biz)
    .find(u => u.unitId === 'unit_shop_medium');
  assert.ok(medium, 'the cafe has a medium shop to sign');
  heldState(s, biz);
  const res = rentBusinessPremises(s, biz, 'unit_shop_medium', { confirmedMove: true });
  assert.equal(res.ok, true, res.msg);
  assert.equal(biz.premises.unitId, 'unit_shop_medium', 'the unit he signed is the unit on the record');
  assert.equal(biz.pendingPremises, undefined, 'the held move does not survive the placement');
  assert.equal(biz.premises.placedVia, 'move', 'the record says the player placed it');
}
/* 2. The month that rolls next trades in the unit he signed, at that unit's rent, not the held one. */
{
  const s = fresh();
  const biz = cafe(s);
  heldState(s, biz);
  const res = rentBusinessPremises(s, biz, 'unit_shop_medium', { confirmedMove: true });
  assert.equal(res.ok, true, res.msg);
  const rent = biz.premises.monthlyRentLocal;
  const label = biz.premises.label;
  /* the fit-out month, then the first month that trades */
  const fitIdx = biz.premises.moveMonthIdx;
  s.year = Math.floor((fitIdx - 1) / 12); s.month = ((fitIdx - 1) % 12) + 1;
  const fit = computeBusinessMonthFull(s, biz);
  assert.equal(fit.rent, rent, 'the fitted-out month already carries the new rent');
  assert.equal(applyPendingPremises(s, biz), false, 'nothing held is applied over the unit he signed');
  s.month += 1; if (s.month > 12) { s.month = 1; s.year += 1; }
  const month = computeBusinessMonthFull(s, biz);
  assert.equal(month.rent, rent, 'the month charges the rent of the unit he signed');
  assert.equal(biz.premises.label, label, 'the shop is still the one he signed');
}
/* 3. A placement is not healed on the next load: the record says how the unit was set. */
{
  const s = fresh();
  const biz = cafe(s);
  heldState(s, biz);
  assert.equal(rentBusinessPremises(s, biz, 'unit_shop_medium', { confirmedMove: true }).ok, true);
  /* a month that settled before the move charged no rent, which is exactly what used to trigger the heal */
  biz.lastPL = { year: s.year, month: s.month, rent: 0 };
  assert.equal(healSettledRepairMove(s, biz), false, 'a unit the player placed is left alone');
  assert.equal(biz.premises.unitId, 'unit_shop_medium');
  assert.equal(biz.pendingPremises, undefined);
  migrateBusinesses(s);
  assert.equal(biz.premises.unitId, 'unit_shop_medium', 'loading the save does not take the shop away');
}
/* 4. A business housed without being asked which unit (a city move) also drops the held move. */
{
  const s = fresh();
  const biz = cafe(s);
  heldState(s, biz);
  houseBusiness(s, biz);
  assert.equal(biz.pendingPremises, undefined, 'the held move does not follow it to the new unit');
  assert.equal(biz.premises.placedVia, 'move');
  assert.equal(biz.premises.kind, 'rented');
}
