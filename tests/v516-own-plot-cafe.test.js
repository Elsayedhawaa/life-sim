import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, closeBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull as month } from '../src/systems/businessMonthly.js';
import { buyPlot, startProject, advancePropertyDevelopment, rentUnit, sellUnit, rentVacantIn, vacantUnitsIn, unitHeldBy, ensurePropertyDev } from '../src/systems/propertyDev.js';
import { listCommercialPremises, rentBusinessPremises, setBusinessDistrict, setBusinessHomePremises, repairBusinessPremises, applyPremisesYearlyDecay } from '../src/systems/businessPremises.js';

const s = createNewLifeState({ country: 'egy', seed: 516 }); ensureExtendedState(s);
s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 9e9; s.city = 'Alexandria';
const bought = buyPlot(s, { country: 'egy', era: 2026, city: 'Alexandria', sizeSqm: 600, floors: 3, district: 'Borg El Arab', perPlotSqm: 2000 });
assert(bought.ok, 'plot: ' + bought.msg);
const plot = ensurePropertyDev(s).plots.slice(-1)[0];
const sp = startProject(s, plot.id, { unitTypeId: 'retail_ground', buildKind: 'shops' });
assert(sp.ok, 'start: ' + sp.msg);
for (let i = 0; i < 40 && ensurePropertyDev(s).projects.some(p => !p.done); i++) advancePropertyDevelopment(s);
const dev = ensurePropertyDev(s);
const shops = dev.units.filter(u => u.kind === 'shop');
assert(shops.length >= 2, 'shop floors built: ' + dev.units.map(u => u.kind).join(','));
const [u1, u2] = shops;
assert.equal(u1.district, 'Borg El Arab');

// a cafe sees his own units as premises, with the district
createBusiness(s, 'cafe', 'Own cafe', {});
const c1 = s.career.businesses.find(b => b.typeId === 'cafe');
const listed = listCommercialPremises(s, c1.city, 'egy', 'egy', c1).filter(x => x.typeKind === 'devunit');
assert(listed.length >= 2 && listed.every(x => x.monthlyRentLocal === 0 && x.district === 'Borg El Arab'));
assert(rentBusinessPremises(s, c1, 'dev:' + u1.id).ok);
assert.equal(c1.premises.district, 'Borg El Arab', 'district set from the unit');
assert.equal(unitHeldBy(s, u1).id, c1.id);
assert(!setBusinessDistrict(s, c1, 'Ameriya').ok || c1.premises.district === 'Borg El Arab', 'district is the unit\'s');

// THE DOUBLE-USE TESTS: a unit a business is already in cannot be rented to a tenant, sold, or taken by a second business
const r = rentUnit(s, u1.id); assert(!r.ok && /trades from this unit/.test(r.msg), 'rent while held must fail: ' + r.msg); assert(!u1.rented);
const sold = sellUnit(s, u1.id); assert(!sold.ok && !u1.sold, 'sell while held must fail');
assert(!vacantUnitsIn(s, u1.projectName).some(x => x.id === u1.id), 'not in the vacant-let list');
createBusiness(s, 'cafe', 'Second cafe', { allowDuplicate: true });
const c2 = s.career.businesses.filter(b => b.typeId === 'cafe').slice(-1)[0];
assert(c2.id !== c1.id);
const take = rentBusinessPremises(s, c2, 'dev:' + u1.id); assert(!take.ok && /already trades/.test(take.msg), 'second business refused: ' + take.msg);
assert(!listCommercialPremises(s, c2.city, 'egy', 'egy', c2).some(x => x.unitId === 'dev:' + u1.id), 'not offered to another business');
assert(rentBusinessPremises(s, c2, 'dev:' + u2.id).ok, 'the other floor is free');
// let floor cannot hold a business
const letOne = shops[2]; if (letOne) { assert(rentUnit(s, letOne.id).ok); createBusiness(s, 'cafe', 'Third', { allowDuplicate: true }); const c3 = s.career.businesses.filter(b => b.typeId === 'cafe').slice(-1)[0]; assert(!rentBusinessPremises(s, c3, 'dev:' + letOne.id).ok, 'a let unit is refused'); }

// both of his cafes in Borg El Arab share the district's room
s.month = 5; delete c1.receivables; delete c2.receivables;
const p1 = month(s, c1);
assert.equal(p1.districtCeiling.shops, 2);

// condition and repair read from the unit
for (let i = 0; i < 1; i++) { s.year = 2028; applyPremisesYearlyDecay(s, c1); }
assert.equal(u1.conditionPct, c1.premises.conditionPct, 'unit condition follows the shop');
assert(c1.premises.conditionPct < 90);
assert(repairBusinessPremises(s, c1).ok); assert.equal(u1.conditionPct, 100, 'repair fixes the unit');

// leaving frees the unit: the shop moves out, then the unit can be let
/* v557: a cafe has a shopfront and cannot run from home, so the move is refused in plain words. The unit frees
   when the shop closes, which is the only way out of a lease a cafe has. */
const homeAsk = setBusinessHomePremises(s, c1);
assert.equal(homeAsk.ok, false);
/* v562: there is no move back home at all now - a business trades from a unit with a rent */
assert.equal(homeAsk.ok, false, 'moving back home is refused');
assert.match(String(homeAsk.msg), /trades from a unit with a rent/);
closeBusiness(s, c1, 'test');
assert.equal(unitHeldBy(s, u1), null);
assert(rentUnit(s, u1.id).ok, 'free after the shop moves out');
// closing frees it too
closeBusiness(s, c2, 'test');
assert.equal(unitHeldBy(s, u2), null, 'closing frees the unit');
assert(sellUnit(s, u2.id).ok);
console.log('v516 own-plot cafe ok');
