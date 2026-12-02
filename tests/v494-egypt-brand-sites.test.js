/* v494: four manufacturers publish a complete Egyptian lineup on their own site, so a model missing from it is absent.
   Hyundai is not one of them: its page omits Creta and blocks unknown model URLs, so its silence is not evidence. */
import assert from 'node:assert/strict';
import { egyAvailabilityFor, EGY_BRAND_SITE_LINEUPS } from '../src/data/egyptShowroomAvailability.js';
import { CARS_MEGA_CATALOG, carSoldInCountry } from '../src/data/megaCarsAndShop.js';
import { isTrimRow } from '../src/data/carVariants.js';

assert.deepEqual(Object.keys(EGY_BRAND_SITE_LINEUPS).sort(), ['Chevrolet', 'Honda', 'Kia', 'Renault']);
assert.equal(egyAvailabilityFor('Kia', 'Cerato').status, 'not_sold');
assert.equal(egyAvailabilityFor('Kia', 'Cerato Hybrid Touring').status, 'not_sold');
assert.equal(egyAvailabilityFor('Renault', 'Logan').status, 'not_sold');
assert.equal(egyAvailabilityFor('Honda', 'Civic').status, 'not_sold');
assert.equal(egyAvailabilityFor('Chevrolet', 'Aveo').status, 'not_sold');
assert.equal(egyAvailabilityFor('Kia', 'Sportage').status, 'sold');
assert.equal(egyAvailabilityFor('Honda', 'CR-V').status, 'sold');
assert.equal(egyAvailabilityFor('Chevrolet', 'Optra').status, 'sold');
assert.notEqual((egyAvailabilityFor('Hyundai', 'Creta') || {}).status, 'not_sold', 'Hyundai silence is not evidence');
assert.notEqual((egyAvailabilityFor('Hyundai', 'Verna') || {}).status, 'not_sold');

let rows = 0;
for (const c of CARS_MEGA_CATALOG) {
  if (!carSoldInCountry(c, 'egy') || !(c.yearFrom <= 2026 && c.yearTo >= 2026) || isTrimRow(c)) continue;
  if ((egyAvailabilityFor(c.brandName, c.model) || {}).status === 'not_sold') continue;
  rows++;
  assert.ok(!(['Kia', 'Renault', 'Honda', 'Chevrolet'].includes(c.brandName) && /Cerato|Logan|Civic|Aveo/.test(c.model)),
    'a model absent from its brand site stays out of the Egypt showroom: ' + c.brandName + ' ' + c.model);
}
assert.ok(rows > 400 && rows < 440, 'Egypt showroom sits at ' + rows + ' rows');
console.log('v494-egypt-brand-sites ok, Egypt showroom rows:', rows);
