// v494: the Egyptian licence renewal block prints the sourced parts split, keeps the medical out of the counter total,
// carries no late fee number, and puts no figure on the card for a country with no sourced renewal fee.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLicenceCardHtml } from '../src/ui/views.js';
import { EGY_LICENCE_RENEWAL, egyLicenceCounterTotal, egyLicenceScheduleFor } from '../src/data/egyptLicenceRenewal.js';

/* v670: the fee is a schedule by year, so the 2026 figures are read from the 2026 entry, not from a flat constant. */
assert.equal(egyLicenceScheduleFor(2026).serviceFee, 900);
assert.equal(egyLicenceScheduleFor(2026).taxes, 630);
assert.equal(egyLicenceCounterTotal(2026), 1530, 'service fee plus taxes only');
assert.equal(egyLicenceScheduleFor(2026).medicalLastPublished, 300, 'the medical keeps its last published price');
assert.equal(EGY_LICENCE_RENEWAL.medicalCurrentPrice, undefined, 'the current medical price is not published, so no field carries one');
assert.equal(EGY_LICENCE_RENEWAL.lateFee, null, 'no late fee exists');
assert.equal(EGY_LICENCE_RENEWAL.validityYears, 10);

const s = createNewLifeState({ country: 'egy', seed: 3 }); ensureExtendedState(s);
/* v496: the fee sheet is published in 2026 pounds, so the published figures are asserted in a 2026 life. */
s.year = 2026;
s.player.age = 30; s.money.cash = 1e6;
s.drivingLicence = { valid: true, issuedYear: s.year - 2, expiresYear: s.year + 8, testsTaken: 1, number: 'X1' };
const h = renderLicenceCardHtml(s);
assert.ok(/LICENCE RENEWAL - EGYPT/.test(h));
assert.ok(/900 EGP/.test(h) && /630 EGP/.test(h) && /1,530 EGP/.test(h));
assert.ok(/not inside the counter total/.test(h), 'the medical is kept out of the total in words');
assert.ok(/no late fee/i.test(h) && /was denied officially/.test(h), 'the circulating daily figure is named as false');
assert.ok(/ten years/.test(h));
assert.ok(!/not yet sourced/.test(h), 'the sourced country no longer says the fee is missing');

/* v496: the same block in a 1987 life must not print 2026 pounds */
{
  const old = createNewLifeState({ country: 'egy', seed: 3 }); ensureExtendedState(old);
  old.year = 1987; old.player.age = 30; old.money.cash = 1e6;
  old.drivingLicence = { valid: true, issuedYear: old.year - 2, expiresYear: old.year + 8, testsTaken: 1, number: 'X1' };
  const oh = renderLicenceCardHtml(old);
  assert.ok(!/900 EGP/.test(oh), 'a 1987 life still prints the 2026 service fee');
  assert.ok(!/1,530 EGP/.test(oh), 'a 1987 life still prints the 2026 counter total');
  assert.ok(/20 EGP/.test(oh), 'a 1987 life prints the 1984 schedule fee of 20 EGP (v670), not a converted 2026 figure');
}

const g = createNewLifeState({ country: 'gbr', seed: 3 }); ensureExtendedState(g);
g.player.age = 30; g.drivingLicence = { valid: true, issuedYear: g.year - 2, expiresYear: g.year + 8, testsTaken: 1 };
const gh = renderLicenceCardHtml(g);
assert.ok(!/LICENCE RENEWAL - EGYPT/.test(gh), 'the Egyptian block stays off other countries');
assert.ok(/not yet sourced/.test(gh), 'a country with no sourced renewal fee says so and shows no figure');
console.log('v494 egy licence renewal ok, counter total', egyLicenceCounterTotal(2026));
