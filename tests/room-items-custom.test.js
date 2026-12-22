/* Room things, one by one: furnishing a kitchen buys a real fridge, cooker
   and dishwasher with records; every room type has its own things; each
   thing ages, costs more to run as it wears, and can be repaired, replaced
   or sold. Buying a thing costs exactly the Shopping price. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  furnishPropertyRoom, buyRoomItem, repairRoomItem, sellRoomItem,
  roomItemOptions, roomItemsOf, roomItemCondition, roomItemRunningLocal,
  roomItemsSummary, tickRoomItemsMonthly, shopItemPriceLocal, ROOM_ITEM_SLOTS
} from '../src/systems/completeLifeSystems.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S);
S.year = 1996; S.month = 1; S.pacing = 'monthly';
S.player.age = 34; S.age = 34; S.money.cash = 5000000;
S.activeScene = null; S.sceneQueue = [];
const villa = { id: 'villa1', name: 'My villa', shape: 'villa', country: 'egy', city: 'Cairo',
  areaM2: 400, bedrooms: 5, bathrooms: 3, rooms: 8, finishing: 'standard',
  nativeValue: 2000000, valueInPlayerMoney: 2000000, valueYear: 1996, conditionPct: 95,
  furnishedRooms: {}, upgrades: [], rentedOut: false, landlord: null };
S.housing.properties = [villa];
S.housing.mode = 'owned'; S.housing.currentHomeId = villa.id; S.housing.currentHomeUnitId = null;

/* every room type has its own things, on sale in Egypt in 1996 */
for (const kind of ['living', 'kitchen', 'bedroom', 'bathroom', 'kids', 'office']) {
  ok(ROOM_ITEM_SLOTS[kind].length >= 5, `${kind} has ${ROOM_ITEM_SLOTS[kind].length} thing slots`);
}
for (const [kind, slot] of [['living', 'sofa'], ['living', 'tv'], ['living', 'ac'], ['living', 'heater'],
  ['kitchen', 'fridge'], ['kitchen', 'dishwasher'], ['kitchen', 'cooker'],
  ['bedroom', 'bed'], ['bedroom', 'wardrobe'], ['bathroom', 'washer'], ['bathroom', 'dryer'],
  ['kids', 'bed'], ['kids', 'desk'], ['office', 'desk'], ['office', 'chair']]) {
  ok(roomItemOptions(S, kind, slot).length > 0, `${kind} ${slot}: Shopping options exist in Egypt 1996`);
}

ok(roomItemOptions({ ...S, year: 2008 }, 'office', 'computer').length > 0,
  'office computer: Shopping options exist by 2008 (catalogue laptops start 2007)');

/* furnish the kitchen (room 106) in Modern: real things, records add to bill */
const cash0 = S.money.cash;
const res = furnishPropertyRoom(S, villa.id, 'kitchen', 'modern', { roomNo: 106 });
ok(res.ok, `kitchen furnished: ${res.msg}`);
const kitchen = roomItemsOf(villa, 106);
ok(kitchen.fridge && kitchen.cooker && kitchen.dishwasher,
  `kitchen things bought: fridge ${kitchen.fridge.brand} ${kitchen.fridge.name}, dishwasher ${kitchen.dishwasher.brand} ${kitchen.dishwasher.name}`);
const seededSum = Object.values(kitchen).reduce((a, r) => a + r.priceLocal, 0);
ok(seededSum === res.priceLocal, `thing records add up to the furnish bill (${seededSum} = ${res.priceLocal})`);
ok(cash0 - S.money.cash === res.priceLocal, 'cash paid once, for the bill');
ok(kitchen.dishwasher.boughtYear === 1996 && roomItemCondition(S, kitchen.dishwasher) === 100,
  'dishwasher record: bought 1996, condition 100%');

/* ageing: 9 years on, the dishwasher is worn and costs more to run */
const runNew = roomItemRunningLocal(S, 'kitchen', kitchen.dishwasher);
S.year = 2005;
const cond9 = roomItemCondition(S, kitchen.dishwasher);
ok(cond9 < 60 && cond9 > 0, `dishwasher after 9 years: condition ${cond9}%`);
ok(roomItemRunningLocal(S, 'kitchen', kitchen.dishwasher) > runNew,
  `worn dishwasher costs more to run (${runNew} -> ${roomItemRunningLocal(S, 'kitchen', kitchen.dishwasher)} a month)`);

/* monthly running bill charged once, not twice */
const cashBeforeBill = S.money.cash;
tickRoomItemsMonthly(S);
const billed = cashBeforeBill - S.money.cash;
ok(billed === roomItemsSummary(S, villa).runningLocal + Math.round((villa.furnishingUpkeepPerYear || 0) / 12) && billed > 0, `running bill charged: ${billed} (thing running costs plus a twelfth of the quoted furnishing upkeep, weak13-c)`);
tickRoomItemsMonthly(S);
ok(S.money.cash === cashBeforeBill - billed, 'same month not billed twice');

/* repair when worn: back to about 70% */
S.year = 2008;
ok(roomItemCondition(S, kitchen.dishwasher) <= 50, `dishwasher worn to ${roomItemCondition(S, kitchen.dishwasher)}% by 2008`);
const rep = repairRoomItem(S, villa.id, 106, 'dishwasher');
ok(rep.ok && roomItemCondition(S, kitchen.dishwasher) === 70, `repaired: ${rep.msg}`);

/* replace with a chosen Shopping item: same item, same price as Shopping */
const opts = roomItemOptions(S, 'kitchen', 'dishwasher');
const pick = opts[opts.length - 1];
const shopPrice = shopItemPriceLocal(S, SHOP_MEGA_CATALOG.find(i => i.id === pick.item.id));
const cashBeforeReplace = S.money.cash;
const replaced = buyRoomItem(S, villa.id, 106, 'kitchen', 'dishwasher', pick.item.id);
ok(replaced.ok && replaced.priceLocal === shopPrice,
  `replacement dishwasher at Shopping price (${replaced.priceLocal} = ${shopPrice})`);
ok(replaced.oldBack > 0 && cashBeforeReplace - S.money.cash === shopPrice - replaced.oldBack,
  `old dishwasher sold back for ${replaced.oldBack}, net paid ${shopPrice - replaced.oldBack}`);
ok(roomItemsOf(villa, 106).dishwasher.catalogId === pick.item.id
  && roomItemCondition(S, roomItemsOf(villa, 106).dishwasher) === 100,
  'new dishwasher in place, condition 100%');

/* buy one thing on its own in another room, then sell it */
const sofaOpts = roomItemOptions(S, 'living', 'sofa');
const sofa = buyRoomItem(S, villa.id, 105, 'living', 'sofa', sofaOpts[0].item.id);
ok(sofa.ok && sofa.priceLocal === shopItemPriceLocal(S, sofaOpts[0].item),
  `sofa bought alone at Shopping price: ${sofa.msg}`);
const sold = sellRoomItem(S, villa.id, 105, 'sofa');
ok(sold.ok && sold.payoutLocal > 0 && !roomItemsOf(villa, 105).sofa, `sofa sold: ${sold.msg}`);

/* era logic: no dishwasher shelf in 1965, oil heater only */
S.year = 1965;
ok(roomItemOptions(S, 'kitchen', 'dishwasher').length === 0, 'no dishwasher to buy in 1965');
const heaters65 = roomItemOptions(S, 'living', 'heater');
ok(heaters65.length === 1 && /Oil heater/.test(heaters65[0].item.name), '1965 heater shelf: oil heater only');
S.year = 2008;

/* screen: things listed in the room, with condition and buttons */
const html = renderRealEstateTabHtml(S, { furnishQuery: 'kitchen' });
ok(html.includes('Things in this room'), 'room card lists its things');
ok(html.includes('Dishwasher:') && html.includes('100% Like new'), 'dishwasher row shows condition');
ok(html.includes('data-action="buy-room-item"') && html.includes('Same item, same price as Shopping'),
  'buy/replace buttons wired, Shopping link said plainly');
ok(html.includes('Bought') && html.includes('worth now'), 'bought date, price and worth shown');

console.log('room items custom: all assertions passed');
