import assert from'node:assert/strict';
import{unitFamiliesFor,familyOfUnitId,premisesFamilyAllowed}from'../src/systems/businessPremises.js';
/* v736 - A TRADE TAKES THE KIND OF PREMISES IT ACTUALLY OCCUPIES.
   Every enterprise trade without a family fell to the shop family, so a factory stood in a 45 square metre street-level shop and
   paid a shop's rent, byte-identical to the shop next door. This fails on the tree before the change because enterprise_manufacturing
   resolved to the shop family. */
const fam = id => unitFamiliesFor(id).map(f => f.id);
assert.deepEqual(fam('enterprise_food'), ['shop'], 'a cafe trades from a shop');
assert.deepEqual(fam('enterprise_retail'), ['shop'], 'a shop trades from a shop');
assert.deepEqual(fam('enterprise_pharmacy'), ['shop'], 'a pharmacy trades from a shop');
assert.ok(fam('enterprise_manufacturing').includes('yard'), 'a factory trades from industrial space, not a shop: ' + fam('enterprise_manufacturing').join(','));
assert.ok(!fam('enterprise_manufacturing').includes('shop'), 'and not from a shop');
assert.deepEqual(fam('enterprise_clinic'), ['office'], 'a clinic trades from an office floor');
assert.deepEqual(fam('enterprise_facility'), ['backoffice'], 'a cleaning contractor runs from a back office');
assert.deepEqual(fam('enterprise_construction'), ['yard'], 'a builder runs from a yard');
assert.equal(familyOfUnitId('comm_shop'), 'shop', 'and the legacy shop unit still resolves');
assert.equal(premisesFamilyAllowed('enterprise_manufacturing', 'comm_shop'), false, 'so a factory may not be housed in a shop');
assert.equal(premisesFamilyAllowed('enterprise_food', 'comm_shop'), true, 'while a cafe may');
