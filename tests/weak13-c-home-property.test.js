/* Weak13-C property/home living/furnishing: the furnished state
   belongs to the things in the room (no sell-and-refurnish value
   pump, no empty room still called furnished), the quoted yearly
   upkeep is charged monthly, finishing/improvement/repair buttons
   carry the exact price the charge takes, and refinishing a home
   no longer moves the player in and closes their lease silently. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  furnishPropertyRoom, furnishingOptions, sellRoomItem, roomItemsOf,
  tickRoomItemsMonthly, roomItemsSummary, installPropertyUpgrade,
  propertyUpgradeQuote, upgradePropertyFinishing, finishingUpgradeQuote,
  repairRoomItem, repairRoomItemQuote, holidayFurnishedStandard
} from '../src/systems/completeLifeSystems.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = () => {
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 36; S.money.cash = 50000000;
  S.activeScene = null; S.sceneQueue = [];
  const v = { id: 'v1', name: 'Villa', shape: 'villa', country: 'egy', city: 'Cairo',
    areaM2: 400, bedrooms: 5, bathrooms: 3, rooms: 8, finishing: 'standard',
    nativeValue: 10000000, valueInPlayerMoney: 10000000, valueYear: 2026,
    conditionPct: 95, furnishedRooms: {}, upgrades: [], rentedOut: false, landlord: null };
  S.housing.properties = [v];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'v1'; S.housing.currentHomeUnitId = null;
  return [S, v];
};

/* Furnish, sell everything, furnish again: the value rise does not stack. */
{
  const [S, v] = life();
  for (let i = 0; i < 3; i++) {
    const r = furnishPropertyRoom(S, 'v1', 'living', 'ultra');
    assert.equal(r.ok, true, r.msg);
    assert.equal(v.nativeValue, 11200000,
      'each ultra furnishing lifts the home from the same base, never compounding');
    assert.equal(v.furnishingUpkeepPerYear, 77895, 'upkeep quoted for the furnished room');
    for (const slot of Object.keys(roomItemsOf(v, 'living'))) {
      assert.equal(sellRoomItem(S, 'v1', 'living', slot).ok, true);
    }
    assert.deepEqual(v.furnishedRooms, {},
      'an empty room is no longer counted as furnished');
    assert.equal(v.furnishingUpkeepPerYear, 0, 'upkeep ends with the things');
    assert.equal(v.nativeValue, 10000000,
      'selling the things takes the furnishing value rise back out');
  }
}

/* Selling one core thing ends the furnished state; a rug does not. */
{
  const [S, v] = life();
  furnishPropertyRoom(S, 'v1', 'living', 'luxury');
  const rug = sellRoomItem(S, 'v1', 'living', 'rug');
  assert.equal(rug.ok, true, rug.msg);
  assert.equal(v.furnishedRooms.living, 'Luxury',
    'selling a rug leaves the room furnished');
  const sofa = sellRoomItem(S, 'v1', 'living', 'sofa');
  assert.equal(sofa.msg.includes('The living room is no longer counted as furnished.'), true,
    'selling the sofa says the room is no longer furnished');
  assert.deepEqual(v.furnishedRooms, {}, 'the furnished label is gone with the sofa');
  assert.equal(v.nativeValue, 10000000, 'the value rise is gone with the sofa');
  assert.equal(v.furnishingUpkeepPerYear, 0, 'the upkeep is gone with the sofa');
}

/* The quoted yearly upkeep is charged monthly, once a month. */
{
  const [S, v] = life();
  const opt = furnishingOptions(S, v, 'living').find(o => o.key === 'modern');
  furnishPropertyRoom(S, 'v1', 'living', 'modern');
  const cash0 = S.money.cash;
  tickRoomItemsMonthly(S);
  const due = Math.round(opt.maintenancePerYear / 12) + roomItemsSummary(S, v).runningLocal;
  assert.equal(cash0 - S.money.cash, due,
    'one month charges a twelfth of the quoted yearly upkeep plus running costs');
  tickRoomItemsMonthly(S);
  assert.equal(cash0 - S.money.cash, due, 'the same month is not charged twice');
  S.month = 7;
  const cash1 = S.money.cash;
  tickRoomItemsMonthly(S);
  assert.equal(cash1 - S.money.cash,
    Math.round(opt.maintenancePerYear / 12) + roomItemsSummary(S, v).runningLocal,
    'the next month charges the upkeep twelfth again');
}

/* Improvement quote equals charge, and the pool refusal reads plainly. */
{
  const [S, v] = life();
  for (const key of ['solar', 'smart_security', 'home_gym', 'generator']) {
    const q = propertyUpgradeQuote(S, v, key);
    const cash0 = S.money.cash;
    const r = installPropertyUpgrade(S, 'v1', key);
    assert.equal(r.ok, true, r.msg);
    assert.equal(cash0 - S.money.cash, q.costLocal,
      `${key}: the charge equals the quoted price`);
  }
  const pool = installPropertyUpgrade(S, 'v1', 'pool');
  assert.equal(pool.msg,
    'A pool needs 30 m² of private garden: 24 m² of water and 6 m² clear around it. This home has 0 m². Nothing was charged.',
    'the pool refusal is plain English with spaces');
  S.year = 1995;
  assert.equal(propertyUpgradeQuote(S, v, 'solar').ok, false,
    'rooftop solar is not quoted in 1995');
}

/* Finishing quote equals charge; refinishing never moves you in. */
{
  const [S, v] = life();
  S.housing.mode = 'rent'; S.housing.currentHomeId = 'rented1'; S.housing.monthlyRent = 5000;
  const q = finishingUpgradeQuote(S, v, 'super_lux');
  const cash0 = S.money.cash;
  const r = upgradePropertyFinishing(S, 'v1', 'super_lux');
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.costLocal,
    'the finishing charge equals the quoted price');
  assert.equal(S.housing.mode, 'rent', 'refinishing does not end the rented home');
  assert.equal(S.housing.currentHomeId, 'rented1', 'refinishing does not move the player in');
  assert.equal(S.housing.monthlyRent, 5000, 'the rent the player pays is untouched');
  assert.equal(r.msg.includes('You have not moved in; use Move In on its card when you are ready.'),
    true, 'the message says plainly that nobody moved');
  assert.equal(upgradePropertyFinishing(S, 'v1', 'standard').msg,
    'A lower finish is not an upgrade, so nothing was changed and nothing was charged.',
    'a lower finish is refused in plain words');
}

/* Repair quote equals charge. */
{
  const [S, v] = life();
  furnishPropertyRoom(S, 'v1', 'kitchen', 'modern', { roomNo: 106 });
  S.year = 2036;
  const q = repairRoomItemQuote(S, v, 106, 'dishwasher');
  assert.ok(q && q.cond <= 50, 'the dishwasher is worn enough to repair');
  const cash0 = S.money.cash;
  const r = repairRoomItem(S, 'v1', 106, 'dishwasher');
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.costLocal,
    'the repair charge equals the quoted price');
}

/* Singular counts and priced buttons on the screen. */
{
  assert.equal(holidayFurnishedStandard({ furnishedRooms: { 105: 'Modern' } }).line,
    'Guests need a furnished home: 1 of 3 rooms done. Furnish 2 more rooms between guests or fewer nights will book.',
    'one furnished room is counted in plain words');
  const [S, v] = life();
  const html = renderRealEstateTabHtml(S, {});
  assert.equal(html.includes('data-action="upgrade-finish"'), true, 'finish buttons render');
  assert.equal(/Super Lux[^<]*, [\d,]+ EGP/.test(html), true,
    'the higher finish button carries its price');
  assert.equal(html.includes('Prices are modelled estimates, charged once when you tap.'), true,
    'improvement prices are labelled modelled estimates');
  assert.equal(/Rooftop Solar \(−40% Bills\), [\d,]+ EGP/.test(html), true,
    'the solar button carries its price');
  assert.equal(html.includes('a year to keep (estimate, charged monthly)'), true,
    'furnishing upkeep is labelled an estimate charged monthly');
}

console.log('weak13-c home/property: all assertions passed');
