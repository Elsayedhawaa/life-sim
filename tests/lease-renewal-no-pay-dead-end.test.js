import assert from 'node:assert/strict';
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const { reconcileLeaseRenewalScenes, renewLease } = await import('../src/systems/propertyLandlord.js');

const S = openSave();
const prop = S.housing.properties.find(p => p.id === 'prop_84');
assert.equal(prop.landlord.tenant.name, 'Sophie Turner');
assert.equal(renewLease(S, prop.id, 'same').ok, false);
assert.equal(renewLease(S, prop.id, 'raise', 5).ok, false);

/* A stale ordinary-renewal card from before she lost her pay is rebuilt as the no-pay card. */
S.activeScene = {
  key: 'lease_renew_prop_84_1',
  landlordSnapshot: { kind: 'lease', labels: ['Renew at the same rent', 'Raise the rent 5%', 'Sell with the tenant in place'] },
  choices: []
};
reconcileLeaseRenewalScenes(S);
assert.equal(S.activeScene.landlordSnapshot.kind, 'lease_nopay');
assert.deepEqual(S.activeScene.choices.map(c => c.label), [
  'Give them 3 months to find work',
  'Renew for 12 months anyway at the same rent (the rent is still owed)',
  'Let them go at the lease end (the home stands empty)'
]);

const result = S.activeScene.choices[1].effect(S);
assert.equal(result.ok, true);
assert.equal(prop.landlord.lease.monthsLeft, 12);
assert.equal(prop.landlord.lease.renewalOffered, false);
console.log('PASS lease-renewal-no-pay-dead-end');
