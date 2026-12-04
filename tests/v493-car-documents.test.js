// v493: the plate is issued once and travels with the car; the licence and the registration print only what the
// record holds. No plate is regenerated on render, no licence class or number is invented beyond class B.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { finalizeCarPurchase } from '../src/systems/economyEngine.js';
import { plateFor, plateSecondLine, licenceNumberFor, renderVehicleRegistrationHtml, PLATE_SPECS } from '../src/ui/carDocuments.js';
import { renderLicenceCardHtml, renderGarageHtml } from '../src/ui/views.js';

// 1) the plate is a pure function of country and the car's own id: same car, same plate, every render
assert.equal(plateFor('egy', 'car_1'), plateFor('egy', 'car_1'), 'same seed, same plate');
assert.notEqual(plateFor('egy', 'car_1'), plateFor('egy', 'car_2'), 'different cars, different plates');
// 2) the plate follows the country's shape
for (const [c, spec] of Object.entries(PLATE_SPECS)) {
  if (c === 'default') continue;
  const p = plateFor(c, 'seed-' + c);
  const parts = p.split(' ');
  assert.equal(parts.length, 2, c + ': two groups');
  assert.equal(parts[0].length, spec.order === 'digits-first' ? spec.digits : spec.letters, c + ': first group length');
  assert.equal(parts[1].length, spec.order === 'digits-first' ? spec.letters : spec.digits, c + ': second group length');
  if (spec.order === 'digits-first') assert.ok(/^\d+$/.test(parts[0]), c + ': digits first');
  else assert.ok(/^\d+$/.test(parts[1]), c + ': digits second');
}
// Egypt prints digits first and three letters after them, with the Arabic line above the Latin one
assert.ok(/^\d{4} [A-Z]{3}$/.test(plateFor('egy', 'x')), 'Egypt: four digits then three letters');
const ar = plateSecondLine('egy', 'x');
assert.ok(ar && ar.letters.split(' ').length === 3 && ar.digits.length === 4, 'Egypt: Arabic letters and Arabic-Indic digits');
assert.ok(/[\u0660-\u0669]{4}/.test(ar.digits), 'Arabic-Indic numerals');
assert.equal(plateSecondLine('gbr', 'x'), null, 'a country with one script gets no second line');
assert.equal(plateSecondLine('jpn', 'x'), null, 'Japan: no second script');

const mk = () => {
  const S = createNewLifeState({ country: 'egy', seed: 42 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 30; S.money.cash = 6000000; S.city = 'Cairo';
  S.drivingLicence = { valid: true, issuedYear: 2019, expiresYear: 2029, testsTaken: 2 };
  S.insurance = Object.assign({}, S.insurance, { auto: true, autoTier: 'compreh' });
  return S;
};
const car = (name, price) => ({ catalogId: 'c_' + name, name, tier: 'econ', class: 'compact', body: 'sedan', colorHex: '#F2F0EB', colorName: 'Pearl White', trimLabel: 'Base (1×)', fullPrice: price, monthlyUpkeep: 1800, happinessBoost: 4 });

// 3) buying a car stores the plate and the country on the record
const S = mk();
assert.ok(finalizeCarPurchase(S, car('Toyota Corolla', 1280000)).ok, 'first car bought');
assert.ok(S.cars[0].plate, 'plate stored on the car');
assert.equal(S.cars[0].country, 'egy', 'country stored on the car');
assert.equal(S.cars[0].plate, plateFor('egy', S.cars[0].id), 'the stored plate is the one the car id issues');

// 4) the plate does not move to another car, and a second car gets its own
assert.ok(finalizeCarPurchase(S, car('Nissan Sunny', 720000)).ok, 'second car bought');
assert.notEqual(S.cars[0].plate, S.cars[1].plate, 'two cars, two plates');
const firstPlate = S.cars[0].plate;
// 5) the registration renders the stored plate, not a fresh one
assert.ok(renderVehicleRegistrationHtml(S, S.cars[0]).includes(firstPlate), 'registration shows the stored plate');
assert.ok(renderVehicleRegistrationHtml(S, S.cars[0]).includes('Toyota Corolla'), 'registration names the car');
assert.ok(renderGarageHtml(S).includes(firstPlate), 'the garage shows the plate');
assert.equal((renderGarageHtml(S).match(/VEHICLE REGISTRATION/g) || []).length, 2, 'one registration per bay');

// 6) an old save with a car but no plate is filed once, and stays filed
const old = mk();
old.cars = [{ id: 'car_9', name: 'Fiat 128', body: 'sedan', colorName: 'White', boughtYear: 1998, valueLocal: 20000, monthlyUpkeep: 200, condition: 60 }];
ensureExtendedState(old);
const issued = old.cars[0].plate;
assert.ok(issued && issued.length, 'plate filed for a save written before plates existed');
ensureExtendedState(old);
assert.equal(old.cars[0].plate, issued, 'the filed plate does not change on the next load');

// 7) the licence prints the number, class B and a status stamp, and no penalty figures
const lic = renderLicenceCardHtml(S);
// The card prints the record's number, or nothing. Both halves are pinned: a card that went silent for good
// would pass an empty-case check alone, and a card that filled the gap would pass a present-case check alone.
const numbered = mk();
numbered.drivingLicence = { valid: true, issuedYear: 1989, expiresYear: 1999, number: licenceNumberFor(S) };
assert.ok(renderLicenceCardHtml(numbered).includes(licenceNumberFor(S)), 'a number in the record is printed');
const unnumbered = mk();
unnumbered.drivingLicence = { valid: true, issuedYear: 1989, expiresYear: 1999 };
const bare = renderLicenceCardHtml(unnumbered);
assert.ok(!bare.includes(licenceNumberFor(S)) && !bare.includes(licenceNumberFor(unnumbered)), 'no number in the record: none is printed');
assert.ok(!/LICENCE NO/i.test(bare), 'no number in the record: no placeholder label either');
assert.ok(/CLASSES/.test(lic) && />B</.test(lic), 'class B printed');
assert.ok(/doc-stamp-good/.test(lic) && /VALID/.test(lic), 'valid stamp');
assert.ok(!/penalty points|endorsement|demerit/i.test(lic), 'no invented penalty figures');
const none = mk();
none.drivingLicence = { valid: false, issuedYear: null, expiresYear: null };
assert.ok(/NOT ISSUED/.test(renderLicenceCardHtml(none)), 'no licence: the card says so');

// 8) a valid licence is a status and does nothing; an expired or missing one is a button that prints its fee.
// Pressing the old "Licence Valid" button took the exam fee again and pushed the expiry out ten years.
import { renderCarShowroomSubtabHtml } from '../src/ui/views.js';
const valid = mk();
valid.drivingLicence = { valid: true, issuedYear: valid.year - 1, expiresYear: valid.year + 9, number: licenceNumberFor(valid) };
const vHtml = renderCarShowroomSubtabHtml(valid, {});
assert.ok(!/data-action="get-licence"/.test(vHtml), 'a valid licence offers no button');
assert.ok(/Valid to \d{4}/.test(vHtml), 'a valid licence prints its expiry as a status');
const lapsed = mk();
lapsed.drivingLicence = { valid: true, issuedYear: lapsed.year - 11, expiresYear: lapsed.year - 1 };
const lHtml = renderCarShowroomSubtabHtml(lapsed, {});
assert.ok(/data-action="get-licence">Renew licence · [^<]*\d/.test(lHtml), 'a lapsed licence offers a renewal with its fee on the button');
const never = mk();
never.drivingLicence = { valid: false, issuedYear: null, expiresYear: null };
assert.ok(/data-action="get-licence">Pass Driving Test · [^<]*\d/.test(renderCarShowroomSubtabHtml(never, {})), 'no licence offers the test with its fee on the button');
// The engine refuses on its own: a valid licence is not charged for and its expiry does not move.
import { obtainOrRenewDrivingLicence } from '../src/systems/completeLifeSystems.js';
const cashBefore = valid.money.cash, expBefore = valid.drivingLicence.expiresYear;
const refused = obtainOrRenewDrivingLicence(valid);
assert.equal(refused.ok, false, 'a valid licence is refused');
assert.equal(valid.money.cash, cashBefore, 'a refused renewal charges nothing');
assert.equal(valid.drivingLicence.expiresYear, expBefore, 'a refused renewal moves no expiry');

console.log('v493 car documents: all cases pass');
