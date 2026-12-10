// remodel phase 1 clamped the month to a street ceiling built from the base pavement alone, so once a shop
// was above its ceiling, quality, price, stock, marketing, the season and the ramp stopped moving the number
// it sold. His flagship read 3,863 units where it had been selling 9,480, and nothing he did to the shop
// changed that number.
// Pins: the door a shop gets is built from the things that should move it (quality, marketing, the month's
// swing), and the street ceiling is that door's own share, so a better shop sells more than a plainer one.
import assert from 'node:assert/strict';
import { demandChain } from '../src/systems/companyDemandChain.js';

const S = { year: 1998, country: 'egy' };
const shop = { typeId: 'roastery_chain', country: 'egy', city: 'Cairo', premises: { kind: 'shop', areaM2: 45, city: 'Cairo' } };
const anchor = { anchorFootfallDay: 3361.73, anchorUnitsCapIn: 4000, anchorCeilingRatioIn: 1.2 };

const chain = (opts) => demandChain(S, shop, { ...anchor, ...opts });

// 1. Better quality sells more units at the same door.
{
  const plain = chain({ quality: 50 });
  const good = chain({ quality: 90 });
  assert.ok(good.unitsMonth > plain.unitsMonth,
    `a better shop sells more: quality 90 gave ${Math.round(good.unitsMonth)} units, quality 50 gave ${Math.round(plain.unitsMonth)}`);
}

// 2. A shop that spends money getting people past the door sells more than one that does not.
{
  const quiet = chain({ quality: 70 });
  const flyers = chain({ quality: 70, footfallShare: 0.4 });
  assert.ok(flyers.unitsMonth > quiet.unitsMonth,
    `marketing moves the door: ${Math.round(flyers.unitsMonth)} units with a campaign against ${Math.round(quiet.unitsMonth)} without`);
}

// 3. A good month moves it too.
{
  const plain = chain({ quality: 70 });
  const busy = chain({ quality: 70, demandMult: 1.5 });
  assert.ok(busy.unitsMonth > plain.unitsMonth, `a busy month sells more: ${Math.round(busy.unitsMonth)} against ${Math.round(plain.unitsMonth)}`);
}

// 4. And the street still bounds it: no shop sells past its own door times the ceiling ratio.
{
  const maxed = chain({ quality: 100, footfallShare: 1, demandMult: 2, priceRatio: 0.5 });
  assert.ok(maxed.unitsMonth <= maxed.doorCeilingUnits + 0.001,
    `the ceiling still holds: ${Math.round(maxed.unitsMonth)} units against a ceiling of ${Math.round(maxed.doorCeilingUnits)}`);
  assert.ok(maxed.doorCeilingUnits > 0, 'and the ceiling is a real number');
}
console.log('the door moves with the shop: quality, marketing and a busy month all sell more, and the street still bounds it.');
