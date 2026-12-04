/* v624 - the documents print what the record holds. The numbers, the birthplace and the face are written once and owned. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { backfillIdentityRecords, licenceNumberFor, passportNumberFor } from '../src/systems/identityRecords.js';
import { IRIS_COLORS, WARDROBE_STYLES } from '../src/ui/portraits.js';

const fresh = () => { const s = createNewLifeState({ country: 'egy', seed: 4242 }); ensureExtendedState(s); s.year = 1997; return s; };

/* 1. A record that holds nothing gets the value the renderer was already showing, once. */
{
  const s = fresh();
  s.legal.passports = [{ country: 'egy', issuedYear: 1993, expiresYear: 2000 }];
  delete s.drivingLicence;
  delete s.player.birthCity;
  delete s.player.appearance.irisIdx;
  delete s.player.appearance.wardrobeIdx;
  const expectedLicence = licenceNumberFor(s);
  const expectedPassport = passportNumberFor(s, 0, 'egy');
  assert.equal(backfillIdentityRecords(s), true, 'a record with gaps is filled');
  assert.equal(s.drivingLicence.number, expectedLicence);
  assert.match(s.drivingLicence.number, /^\d{8}$/, 'eight digits');
  assert.equal(s.legal.passports[0].number, expectedPassport);
  assert.match(s.legal.passports[0].number, /^EG\d{7}$/, 'EG and seven digits');
  assert.equal(s.player.birthCity, s.homeCity || s.city, 'the birthplace is the city he was born in, not invented');
  assert.equal(s.player.appearance.irisIdx, Number(s.player.appearance.seed) % IRIS_COLORS.length);
  assert.equal(s.player.appearance.wardrobeIdx, Number(s.player.appearance.seed) % WARDROBE_STYLES.length);
  assert.equal(backfillIdentityRecords(s), false, 'a second load writes nothing');
  assert.equal(s.legal.passports[0].number, expectedPassport, 'and changes nothing');
}
/* 2. A record that already holds a value keeps it, whatever the derivation would say today. */
{
  const s = fresh();
  s.legal.passports = [{ country: 'egy', issuedYear: 1993, expiresYear: 2000, number: 'EG9999999' }];
  s.drivingLicence = { number: '91025566' };
  s.player.birthCity = 'Alexandria';
  s.player.appearance.irisIdx = 3;
  s.player.appearance.wardrobeIdx = 1;
  assert.equal(backfillIdentityRecords(s), false);
  assert.equal(s.legal.passports[0].number, 'EG9999999');
  assert.equal(s.drivingLicence.number, '91025566');
  assert.equal(s.player.birthCity, 'Alexandria');
  assert.equal(s.player.appearance.irisIdx, 3);
}
