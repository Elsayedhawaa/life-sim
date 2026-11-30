/* v399 QA harness generator: a real save with a licence, cover, one new car
   and one used car in the garage, written as a qa-inject file for headless
   Chrome screenshots. */
import { writeFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyShowroomCar } from '../src/systems/completeLifeSystems.js';
import { buyUsedCar, usedListings } from '../src/systems/usedCars.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

const S = createNewLifeState({ seed: 42, country: 'usa', birthYear: 1994, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2024; S.month = 6;
S.player.firstName = 'Alex'; S.player.familyName = 'Rivera'; S.player.fullName = 'Alex Rivera';
S.money.cash = 250000;
S.drivingLicence = { valid: true, issuedYear: 2012, expiresYear: 2032, testsTaken: 1 };
S.insurance = S.insurance || {}; S.insurance.autoTier = 'compreh';
const corolla = CARS_MEGA_CATALOG.find(c => c.id === 'car_0');
const r1 = buyShowroomCar(S, corolla.id, 'base', 0, false);
if (!r1.ok) throw new Error('new buy failed: ' + r1.msg);
const lot = usedListings(S);
const cheap = lot.reduce((a, b) => (a.priceLocal < b.priceLocal ? a : b));
const r2 = buyUsedCar(S, cheap.ref);
if (!r2.ok) throw new Error('used buy failed: ' + r2.msg);
/* v405 QA: shop inventory at three wear stages - a half-worn phone, a
   worn-out laptop (repair / sell-for-parts buttons), and permanent gold. */
S.inventory = S.inventory || [];
S.inventory.unshift(
  { id: 'inv_qa_phone', catalogId: 'sh_136', name: 'Apple AirPods 3rd gen', category: 'audio', boughtYear: 2023, boughtMonth: 3, valueLocal: 107, appreciates: false },
  { id: 'inv_qa_laptop', catalogId: 'sh_248', name: 'Dell Inspiron 1525', category: 'laptop', boughtYear: 2016, boughtMonth: 1, valueLocal: 900, appreciates: false },
  { id: 'inv_qa_gold', catalogId: 'sh_809', name: 'Austrian Mint Philharmonic 1oz Coin', category: 'gold', boughtYear: 2010, boughtMonth: 1, valueLocal: 4000, appreciates: true },
  /* v405 revision: a consumable bought months ago must show NO condition and
     NO repair/parts buttons (used up, not broken) */
  { id: 'inv_qa_soap', catalogId: 'sh_683', name: 'Dish soap and sponge pack', category: 'essentials', boughtYear: 2024, boughtMonth: 1, valueLocal: 4, appreciates: false }
);
/* a recent insured crash so the premium-loading note shows */
S.carCrashes = [{ carId: S.cars[0].id, carName: S.cars[0].name, year: 2024, month: 2, severity: 'moderate', repair: 2400, paid: 360, owed: 0, insured: true, injury: false }];
writeFileSync('qa-inject-v399.js', 'localStorage.setItem("world_life_2_save_v1", ' + JSON.stringify(JSON.stringify(S)) + ');\n');
console.log('qa-inject-v399.js written; cars:', S.cars.map(c => c.name).join(' | '));
