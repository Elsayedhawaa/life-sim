// v514: the demand feature must reach a floor built through the REAL path: buy a plot in a district, build a supermarket,
// hand it over, run a floor. No fixture sets unit.district by hand.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyPlot, startProject, advancePropertyDevelopment, unitDistrict } from '../src/systems/propertyDev.js';
import { openSupermarketBusiness, settleSupermarketMonth, hireSupermarketStaff } from '../src/systems/supermarketBusiness.js';
import { supermarketRunMonthly } from '../src/systems/supermarketStaff.js';

const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e11;
const bought = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5, district: 'Smouha' });
assert.ok(bought.ok, bought.msg);
const started = startProject(S, bought.plot.id, { buildKind: 'supermarket' });
assert.ok(started.ok, started.msg);
const p = S.propertyDev.projects[0];
let m = 0; while (!p.done && m < 40) { advancePropertyDevelopment(S); m++; }
assert.ok(p.done, 'the build finishes');
const unit = S.propertyDev.units.find(u => u.kind === 'supermarket');
assert.ok(unit, 'a supermarket floor is handed over');
assert.equal(unit.district, 'Smouha', 'the district is stamped on the unit at handover');

/* an older save: the unit has no district, the project does */
const old = { ...unit }; delete old.district;
assert.equal(unitDistrict(S, old), 'Smouha', 'a unit handed over before the stamp reads its project district');

const opened = openSupermarketBusiness(S, unit);
assert.ok(opened.ok, opened.msg);
for (const role of ['cashier', 'sales', 'manager', 'cleaner']) for (let i = 0; i < 6; i++) hireSupermarketStaff(S, unit, role);
const run = supermarketRunMonthly({ rentMonthly: unit.monthlyRent, floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, tradingShare: 1 });
assert.equal(run.econ.basis, 'demand', 'the floor reads district demand, not the rent basis');
assert.ok(run.econ.demand.ok && run.econ.demand.census === 68630);
const last = settleSupermarketMonth(S, unit, unit.business);
assert.ok(last.turnover > 0);
/* the same floor with the district removed everywhere would fall back; prove the fallback is the only difference */
const fallback = supermarketRunMonthly({ rentMonthly: unit.monthlyRent, floorSqm: unit.sizeSqm, district: null, year: S.year, country: 'egy', tradingShare: 1 });
assert.equal(fallback.econ.basis, 'rent');
console.log('ok v514 demand reaches a floor built through the handover path');
