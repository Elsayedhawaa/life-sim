/* Furnishing upkeep is charged monthly, so it is shown monthly: the
   room-cost line names items, upkeep and bill, and they add up. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { furnishingUpkeepMonthlyLocal, roomItemsSummary } from '../src/systems/completeLifeSystems.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S);
S.year = 1996; S.month = 1; S.player.age = 34; S.age = 34; S.money.cash = 5000000;
S.activeScene = null; S.sceneQueue = [];
const rec = (slot, priceLocal) => ({ id: slot, catalogId: slot, slot, roomKind: 'kitchen', brand: 'Test', name: slot, boughtYear: 1996, boughtMonth: 1, priceLocal, country: 'egy' });
const villa = { id: 'villa1', name: 'My villa', shape: 'villa', country: 'egy', city: 'Cairo', areaM2: 400, bedrooms: 5, bathrooms: 3, rooms: 8, finishing: 'standard', nativeValue: 2000000, valueInPlayerMoney: 2000000, valueYear: 1996, conditionPct: 95, furnishedRooms: { 106: 'modern' }, furnishingUpkeepPerYear: 588, upgrades: [], rentedOut: false, landlord: null,
  roomItems: { 106: { roomKind: 'kitchen', slots: { fridge: rec('fridge', 10000), cooker: rec('cooker', 4000) } } } };
S.housing.properties = [villa]; S.housing.mode = 'owned'; S.housing.currentHomeId = villa.id; S.housing.currentHomeUnitId = null;
assert.equal(furnishingUpkeepMonthlyLocal(villa), 49, 'upkeep twelfth is 49');
assert.equal(roomItemsSummary(S, villa).runningLocal, 195, 'bill is items 146 + upkeep 49 = 195');
const html = renderRealEstateTabHtml(S, { furnishQuery: 'kitchen' });
assert.ok(html.includes('Things running 146 EGP a month + furnishing upkeep 49 EGP a month = monthly bill 195 EGP.'),
  'room costs show items plus furnishing upkeep equals the bill');
console.log('upkeep line visible: all assertions passed');
