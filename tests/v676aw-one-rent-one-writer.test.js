/* v676aw - ONE RENT, ONE WRITER. The rent in force is the lease's; the stored copy on the property is the same number, set by
   one writer, and a load aligns a save whose copy came from the old typed yield. */
import assert from 'node:assert/strict';
import { openSave } from './fixtures/v676o-his-save.mjs';
import { writeRentInForce, writeStoredRent, alignStoredRentToLease, effectiveMonthlyRentNative, effectiveMonthlyRentLocal, tenancyOverLine, rentNetOfManagement, renewLease } from '../src/systems/propertyLandlord.js';

const S = openSave();

/* his three homes: the stored copy is the rent the lease stands at, not the typed-yield figure it used to carry */
for (const p of S.housing.properties) {
  const rent = p.landlord.lease.rentNative;
  assert.equal(p.nativeMonthlyRent, rent, `${p.id}: the stored rent is the rent the lease stands at`);
  assert.equal(effectiveMonthlyRentNative(S, p), rent, `${p.id}: and the one rent reader agrees`);
}
assert.equal(S.housing.properties.find(p => p.id === 'prop_1751').nativeMonthlyRent, 9250, 'the villa reads 9,250, not the 73,513 the typed yield left');
assert.ok(!S.housing.properties.some(p => Number(p.nativeMonthlyRent) > 100000), 'no home carries an eight-times rent');

/* the card, the arrears path and the net-of-management line all read that one number */
const v = S.housing.properties.find(p => p.id === 'prop_1751');
assert.equal(effectiveMonthlyRentLocal(S, v), 9250, 'the card prints the rent in force');
assert.equal(tenancyOverLine(S, v, v.landlord.tenant).rentLocal, 9250, 'the arrears path divides the same rent');
assert.equal(rentNetOfManagement(S, v).gross, 9250, 'and the ledger pays from it');

/* one writer: setting the rent sets the copy, and a renewal leaves the two equal */
writeRentInForce(S, v, 12000);
assert.equal(v.landlord.lease.rentNative, 12000, 'the writer sets the rent in force');
assert.equal(v.nativeMonthlyRent, 12000, 'and the stored copy in the same call');
const T = openSave();
const t84 = T.housing.properties.find(p => p.id === 'prop_275');
const before = t84.landlord.lease.rentNative;
renewLease(T, 'prop_275', 'carry');
assert.equal(t84.nativeMonthlyRent, t84.landlord.lease.rentNative, 'after a renewal the copy still follows the lease');
assert.ok(t84.landlord.lease.rentNative <= before, 'the carry route renews at what the tenant can carry, never more');

/* an unlet home stores the rent it would let for, which is what the purchase and build paths need */
const U = openSave();
const u = U.housing.properties.find(p => p.id === 'prop_84');
u.landlord.tenant = null;
writeStoredRent(U, u);
assert.ok(u.nativeMonthlyRent > 0, 'a home with no tenant still carries the rent it would let for');

/* the alignment is idempotent and says nothing twice */
const A = openSave();
const repairs = (A.repairLog || []).length;
const journal = (A.journal || []).length;
assert.equal(alignStoredRentToLease(A), 0, 'a second alignment finds nothing to change');
assert.equal((A.repairLog || []).length, repairs, 'and writes no second line');
/* and the first alignment says nothing at all: nothing a player can see changes, so nothing is said */
const B = openSave();
assert.ok(!(B.journal || []).some(j => /rent on file|typed yield|left over from the way/i.test(j.text || '')), 'the alignment writes no journal line');
assert.ok(!(B.repairLog || []).some(r => /rent on file|left over from the way/i.test(r.text || '')), 'and no repair line either');

console.log('v676aw one rent one writer: ok');
