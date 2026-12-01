// w419 (data half kept in v417): every catalog model has one of the ten known body
// values (the photo gate in carPhotoFor matches on body), and the two data fixes the
// reviewer caught stay fixed. The drawn silhouettes themselves were removed in v417.
import assert from 'node:assert/strict';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
const KNOWN = ['sedan', 'hatch', 'suv', 'cross', 'pickup', 'coupe', 'minivan', 'van', 'wagon', 'cabrio'];
const bad = CARS_MEGA_CATALOG.filter(c => !KNOWN.includes(String(c.body).toLowerCase())).map(c => `${c.brandName} ${c.model}: "${c.body}"`);
assert.deepEqual(bad, [], 'unknown catalog bodies:\n' + bad.join('\n'));
const byId = Object.fromEntries(CARS_MEGA_CATALOG.map(c => [c.id, c]));
assert.equal(byId.car_841?.body, 'wagon', 'Audi RS6 Avant is a wagon, not a hatch');
assert.equal(byId.car_747?.body, 'cabrio', 'MG Cyberster Roadster is a cabrio, not a coupe');
console.log('w419 ok -', CARS_MEGA_CATALOG.length, 'models, all with a known body');
