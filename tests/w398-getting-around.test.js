// v393: the Getting around card prints only costs the life already charges, with and without a car.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderGettingAroundHtml } from '../src/ui/views.js';
import { setAutoInsuranceTier } from '../src/systems/economyEngine.js';
import { buyShowroomCar } from '../src/systems/completeLifeSystems.js';
import { CARS_MEGA_CATALOG, carOnShowroomFloor } from '../src/data/megaCarsAndShop.js';
const s = createNewLifeState({ country: 'gbr', seed: 5 }); ensureExtendedState(s); s.player.age = 30; s.money.cash = 1e6; s.drivingLicence = { valid: true, issuedYear: 1996, expiresYear: 2006 };
let h = renderGettingAroundHtml(s);
assert.ok(/WITHOUT A CAR/.test(h) && /You do not own one/.test(h) && /a month/.test(h));
setAutoInsuranceTier(s, 'tp');
const c = CARS_MEGA_CATALOG.find(x => x.yearFrom <= s.year && x.yearTo >= s.year && carOnShowroomFloor(x, s.year) && x.class === 'compact');
{const _r=buyShowroomCar(s, c.id, 'base', 0, false);assert.ok(_r.ok,"buyShowroomCar(s, c.id, 'base', 0, false) refused: "+_r.msg);}
h = renderGettingAroundHtml(s);
assert.ok(/YOUR CAR/.test(h) && /Fuel/.test(h) && /Upkeep/.test(h) && /Insurance/.test(h) && /Monthly total/.test(h) && /not counted above/.test(h));
assert.ok(!/commute|minutes/i.test(h), 'no commute-time claim: the life holds no commute data');
console.log('w398 ok');
assert.ok(['city_centre', 'suburb', 'small_town', 'village'].includes(s.housing.settlement));
assert.ok(/You live in/.test(renderGettingAroundHtml(s)));
console.log('w398 settlement ok');
assert.ok(/WHAT A CAR GIVES YOU/.test(renderGettingAroundHtml(s)));
s.housing.settlement = 'village';
assert.ok(/little city work/.test(renderGettingAroundHtml(s)));
console.log('w398 gives ok');
