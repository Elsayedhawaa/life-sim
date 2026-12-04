// The ledger line for a renewal says renewal; a first licence keeps its own label.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { obtainOrRenewDrivingLicence } from '../src/systems/completeLifeSystems.js';
const mk = (licence) => { const S = createNewLifeState({ country: 'egy', seed: 42 }); ensureExtendedState(S); S.year = 1997; S.month = 4; S.player.age = 30; S.money.cash = 100000; S.city = 'Cairo'; S.drivingLicence = licence; return S; };
const top = (S) => S.ledger[0];
const renew = mk({ valid: true, issuedYear: 1985, expiresYear: 1995, testsTaken: 1 });
obtainOrRenewDrivingLicence(renew);
assert.equal(top(renew).label, 'Driving licence renewal', JSON.stringify(top(renew)));
assert.equal(top(renew).amount ?? top(renew).delta, -20);
const lapsedFirst = mk({ valid: false, issuedYear: null, expiresYear: null });
lapsedFirst.money.cash = 100000; for (let i = 0; i < 40 && !lapsedFirst.drivingLicence.valid; i++) obtainOrRenewDrivingLicence(lapsedFirst);
const e = lapsedFirst.ledger.find(x => /Driving licence/.test(x.label || ''));
assert.equal(e.label, 'Driving licence exam & issuance');
console.log('ok');
