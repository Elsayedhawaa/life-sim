/* v676be - THE BUTTON THE CARD PUTS IN FRONT OF HIM. "Renew at 3,088 EGP/mo, the most Luke Walker can carry" is a choice on the
   renewal card of his own save, and answering it threw ReferenceError: payNative is not defined, so the month did not advance.
   This walks that branch: the card's own carry choice, the journal line it writes, and the month after it. */
import assert from 'node:assert/strict';
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
import { leaseRenewalScene, effectiveMonthlyRentLocal } from '../src/systems/propertyLandlord.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';

const S = openSave();
closeScene(S);
const prop = S.housing.properties.find(p => p.id === 'prop_275');
assert.ok(prop, 'his London flat is in the save');

const scene = leaseRenewalScene(S, prop);
assert.ok(scene, 'the renewal card is up on it');
const carry = (scene.choices || []).find(c => /can carry/.test(String(c.label)));
assert.ok(carry, 'and it offers renewing at what the tenant can carry: ' + (scene.choices || []).map(c => c.label).join(' | '));

S.journal = [];
carry.effect(S); /* this is the call that threw */
const line = (S.journal || []).find(e => /renewed the lease/.test(String(e.text)));
assert.ok(line, 'answering it writes the renewal line');
assert.match(String(line.text), /3,088 EGP\/month/, 'at the rent the button offered: ' + String(line.text));
assert.match(String(line.text), /the most their 7,725 EGP pay can carry/, 'and names the pay it was measured against: ' + String(line.text));

const L = prop.landlord;
assert.equal(L.lease.monthsLeft, 12, 'the new term is a full one');
assert.equal(L.lease.renewalOffered, false, 'and the card is answered');
assert.equal(Math.round(effectiveMonthlyRentLocal(S, prop)), 3088, 'the rent in force is the carried rent');
assert.ok(Math.round(effectiveMonthlyRentLocal(S, prop)) < 17624, 'and it is below the rent the flat would otherwise let for');

const monthBefore = `${S.year}-${S.month}`;
S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
settleHouseholdMonth(S);
assert.notEqual(`${S.year}-${S.month}`, monthBefore, 'the month advances after the answer');
console.log('v676be carry renewal: ok');
