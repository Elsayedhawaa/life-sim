// The licence button prints what the engine takes, in both cases, and a 1997 Egyptian renewal is the schedule's 20.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { obtainOrRenewDrivingLicence } from '../src/systems/completeLifeSystems.js';
import { renderCarShowroomSubtabHtml, renderLicenceCardHtml } from '../src/ui/views.js';
import { formatMoney } from '../src/data/countries.js';

const mk = (licence) => {
  const S = createNewLifeState({ country: 'egy', seed: 42 });
  ensureExtendedState(S);
  S.year = 1997; S.month = 4; S.player.age = 30; S.money.cash = 100000; S.city = 'Cairo';
  S.drivingLicence = licence;
  return S;
};
const buttonText = (S) => { const m = /data-action="get-licence">([^<]*)</.exec(renderCarShowroomSubtabHtml(S, {})); assert.ok(m, 'a button is offered'); return m[1]; };
const charge = (S) => { const before = S.money.cash; obtainOrRenewDrivingLicence(S); return before - S.money.cash; };

// Renewal, 1997: the card's counter total is 20 and the engine takes 20, and the button says 20.
const renew = mk({ valid: true, issuedYear: 1985, expiresYear: 1995, testsTaken: 1 });
const rText = buttonText(renew);
assert.ok(rText.startsWith('Renew licence'), rText);
assert.ok(rText.includes(formatMoney(20, 'egy')), 'renewal button prints 20: ' + rText);
assert.ok(/\b20(\.00)? EGP/.test(renderLicenceCardHtml(renew)), 'the licence card prints 20 EGP');
assert.equal(charge(renew), 20, 'the engine takes 20 for a 1997 renewal');

// First issuance, 1997: the bundle (1,250 in 2026 pounds, 69 in 1997), labelled as a first licence.
const first = mk({ valid: false, issuedYear: null, expiresYear: null });
const fText = buttonText(first);
assert.ok(fText.startsWith('First licence'), fText);
assert.ok(fText.length < 40, 'the label is short: ' + fText);
assert.ok(renderCarShowroomSubtabHtml(first, {}).includes('Covers forms, medical, tax and insurance.'), 'the explanation sits under the button');
assert.ok(!renderCarShowroomSubtabHtml(renew, {}).includes('Covers forms, medical'), 'a renewal carries no first-licence note');
assert.ok(!/Pass Driving Test/.test(fText), 'no exam label on a bundle');
assert.ok(fText.includes(formatMoney(69, 'egy')), 'first-issuance button prints 69: ' + fText);
assert.equal(charge(first), 69, 'the engine takes 69 for a 1997 first issuance');
console.log('ok');
