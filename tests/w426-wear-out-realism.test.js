// w426 - v405 revision (reviewer realism pass): consumables are used up, not
// repaired (no condition, no repair quotes, no scenes); repair is only
// offered at Worn (50%) or below and is priced by the wear actually repaired;
// the failing card survives save/load (rebuilt from the item id); the card's
// own Sell choice works; the card body survives the shared drop cap; the
// starter-home essentials carry realistic working lives in months.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { purchaseShopCatalogItem, shopItemPriceLocal, resellInventoryItem } from '../src/systems/completeLifeSystems.js';
import { shopItemCondition, repairShopItem, repairCostLocal, tickShopWearOut, restoreShopWearScene, isConsumableItem, ownedMonths, effectiveResaleLocal, repairScarcityFactor } from '../src/systems/shopWearOut.js';

const fresh = (seed = 7) => {
  const S = createNewLifeState({ seed, country: 'usa', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2024; S.month = 6; S.player.age = 34; S.money.cash = 500000;
  return S;
};
const cat = id => SHOP_MEGA_CATALOG.find(i => i.id === id);
const advance = (S, months) => { for (let i = 0; i < months; i++) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } } };

/* 1. consumables: used up, never a broken possession */
{
  const S = fresh();
  for (const id of ['sh_683', 'sh_684']) { const b = purchaseShopCatalogItem(S, id, 'cash'); assert.ok(b.ok, id + ': ' + b.msg); }
  advance(S, 3); /* both are durabilityMonths 1 - well past "worn out" under the old bug */
  for (const inv of S.inventory) {
    assert.equal(shopItemCondition(S, inv), 100, inv.name + ': consumables never show wear');
    const r = repairShopItem(S, inv.id);
    assert.equal(r.ok, false, 'no repair quotes for ' + inv.name);
    assert.ok(/does not need/.test(r.msg), 'honest refusal for ' + inv.name);
  }
  tickShopWearOut(S);
  assert.equal(S.sceneQueue.length + (S.activeScene ? 1 : 0), 0, 'consumables never fire the failing card');
  /* the same bug class under furniture/* (misfiled cleaning products) */
  assert.ok(isConsumableItem(cat('sh_573')), 'dish soap starter set flagged consumable');
  assert.ok(isConsumableItem(cat('sh_574')), 'laundry detergent flagged consumable');
  assert.ok(isConsumableItem(cat('sh_659')), 'first-aid refills flagged consumable');
  const S1b = fresh(8);
  purchaseShopCatalogItem(S1b, 'sh_573', 'cash');
  advance(S1b, 14);
  assert.equal(shopItemCondition(S1b, S1b.inventory[0]), 100, 'furniture-filed dish soap never wears');
}

/* 2. repair is gated to Worn (50%) and below */
{
  const S = fresh();
  const phone = cat('sh_667').category && SHOP_MEGA_CATALOG.find(i => i.subcat === 'smartphone' && i.durabilityMonths === 60 && i.yearFrom <= 2024 && i.yearTo >= 2024);
  purchaseShopCatalogItem(S, phone.id, 'cash');
  const inv = S.inventory[0];
  advance(S, 24); /* 24/60 months = 60% condition, "Good" */
  const c = shopItemCondition(S, inv);
  assert.ok(c > 50 && c < 100, `at 60% condition, got ${c}`);
  const early = repairShopItem(S, inv.id);
  assert.equal(early.ok, false, 'no repair offered on a good item');
  assert.ok(/good shape/.test(early.msg), 'honest gating message');
}

/* 3. the repair quote scales with the wear repaired (TUNED, documented) */
{
  const S = fresh();
  const phone = SHOP_MEGA_CATALOG.find(i => i.subcat === 'smartphone' && i.durabilityMonths === 60 && i.yearFrom <= 2024 && i.yearTo >= 2024);
  purchaseShopCatalogItem(S, phone.id, 'cash');
  const inv = S.inventory[0];
  advance(S, 46); /* 46/60 -> ~23%, failing */
  const c = shopItemCondition(S, inv);
  assert.ok(c >= 1 && c <= 25, `in the failing band, got ${c}`);
  const price = shopItemPriceLocal(S, phone);
  const expected = Math.max(5, Math.round(price * 0.3 * (70 - c) / 70 * repairScarcityFactor(S, phone))); /* v413: era price, x1.25 scarce parts when discontinued */
  assert.equal(repairCostLocal(S, inv), expected, 'quote = 30% scaled by points restored, scarcity-adjusted');
  assert.ok(expected < Math.round(price * 0.3), 'a failing repair costs less than a full restore');
}

/* a phone at 46 months: walk until the failing card fires, then exercise it */
const fireWearScene = S => {
  const inv = S.inventory[0];
  const dur = Math.max(1, cat(inv.catalogId).durabilityMonths);
  for (let m = 0; m < dur + 2; m++) {
    advance(S, 1);
    S.sceneQueue = []; S.activeScene = null;
    tickShopWearOut(S);
    const fired = S.activeScene || S.sceneQueue[0];
    if (fired) return fired;
  }
  return null;
};

/* 4. the failing card survives save/load (effects rebuilt from the item id) */
{
  const S = fresh();
  const phone = SHOP_MEGA_CATALOG.find(i => i.subcat === 'smartphone' && i.durabilityMonths === 60 && i.yearFrom <= 2024 && i.yearTo >= 2024);
  purchaseShopCatalogItem(S, phone.id, 'cash');
  const scene = fireWearScene(S);
  assert.ok(scene, 'the failing card fires');
  assert.ok(/^After \d+ months of use/.test(scene.text), 'body starts with a full word (drop-cap safe)');
  const saved = JSON.parse(JSON.stringify(scene)); /* save strips the effect functions */
  assert.equal(saved.choices.every(ch => typeof ch.effect === 'function'), false, 'sanity: functions do not survive JSON');
  const restored = restoreShopWearScene(S, saved);
  assert.ok(restored, 'the saved card is rebuilt on load');
  assert.equal(restored.choices.length, 3, 'repair / sell / keep restored');
  /* v624 (1adc9557): the keep choice is "Continue - keep using it" with dismiss: true and no effect, and gameLoop accepts effect, exit or dismiss (gameLoop.js
     lines 264 and 633). This line demanded an effect function on every choice, so it was the stale side: each restored choice must be repair/sell with an
     effect, or the dismiss choice. */
  assert.ok(restored.choices.every(ch => typeof ch.effect === 'function' || ch.dismiss === true), 'restored choices work');
  assert.equal(restored.choices.filter(ch => typeof ch.effect === 'function').length, 2, 'repair and sell carry effects');
  assert.equal(restored.choices.filter(ch => ch.dismiss === true).length, 1, 'keep is the one dismiss choice');
  /* tapping the restored Repair charges and restores */
  const cashBefore = S.money.cash;
  restored.choices[0].effect();
  const inv = S.inventory[0];
  assert.equal(shopItemCondition(S, inv), 70, 'restored repair caps at 70%');
  assert.ok(S.money.cash < cashBefore, 'restored repair charged');
  /* a stale card (item repaired already) is honestly dropped */
  assert.equal(restoreShopWearScene(S, saved), null, 'stale card set aside after the repair');
}

/* 5. the card's own Sell choice works (reviewer only tapped the row Resell) */
{
  const S = fresh();
  const phone = SHOP_MEGA_CATALOG.find(i => i.subcat === 'smartphone' && i.durabilityMonths === 60 && i.yearFrom <= 2024 && i.yearTo >= 2024);
  purchaseShopCatalogItem(S, phone.id, 'cash');
  const scene = fireWearScene(S);
  assert.ok(scene, 'card fires');
  const sell = scene.choices.find(c => /Sell it \(/.test(c.label));
  assert.ok(sell, 'the card carries its Sell choice');
  const cashBefore = S.money.cash;
  sell.effect();
  assert.equal(S.inventory.length, 0, 'Sell removed the item');
  assert.ok(S.money.cash > cashBefore, 'Sell paid out');
}

/* 6. legacy saves: boughtYear only (no boughtMonth) still fire the card */
{
  const S = fresh();
  const phone = SHOP_MEGA_CATALOG.find(i => i.subcat === 'smartphone' && i.durabilityMonths === 60 && i.yearFrom <= 2024 && i.yearTo >= 2024);
  S.inventory.push({ id: 'inv_legacy', catalogId: phone.id, name: 'Old Phone', category: 'phone', boughtYear: 2022, valueLocal: 500 });
  assert.equal(ownedMonths(S, S.inventory[0]), 29, 'January default: Jun 2024 - Jan 2022');
  const scene = fireWearScene(S);
  assert.ok(scene, 'legacy boughtYear-only item fires the card');
  assert.equal(scene.invId, 'inv_legacy', 'the card carries the item id for restore');
}

/* 6b. consumables deplete: used up and thrown out, never immortal stock,
   and they have no second-hand market (main's realism bar) */
{
  const S = fresh();
  purchaseShopCatalogItem(S, 'sh_683', 'cash'); /* dish soap, 2 months */
  const inv = S.inventory[0];
  assert.equal(effectiveResaleLocal(S, inv), 0, 'no resale value on a consumable');
  assert.equal(S.inventory.length, 1);
  advance(S, 2); /* two months old = used up */
  tickShopWearOut(S);
  assert.equal(S.inventory.length, 0, 'used-up consumable left the inventory');
  assert.ok((S.journal || []).some(j => JSON.stringify(j).includes('used up')), 'one quiet journal line records it');
  /* legacy save: a soap owned 14 months depletes on the next tick */
  const L = fresh();
  L.inventory.push({ id: 'inv_old_soap', catalogId: 'sh_683', name: 'Dish soap and sponge pack', category: 'essentials', boughtYear: 2023, boughtMonth: 4, valueLocal: 2 });
  tickShopWearOut(L);
  assert.equal(L.inventory.length, 0, 'legacy worn-out soap is cleaned up');
}

/* 6bb. the resell door itself refuses consumables (not just a zero quote) */
{
  const S = fresh();
  purchaseShopCatalogItem(S, 'sh_683', 'cash');
  const inv = S.inventory[0];
  const r = resellInventoryItem(S, inv.id);
  assert.equal(r.ok, false, 'resellInventoryItem refuses a consumable');
  assert.ok(/consumable/.test(r.msg), 'the refusal says why');
  assert.equal(S.inventory.length, 1, 'the item is still owned after the refusal');
  assert.equal(S.inventory[0].id, inv.id, 'same item, untouched');
}

/* 6c. no vitals farming: a consumable's bump applies once per depletion window */
{
  const S = fresh();
  const hap0 = S.player.vitals.happiness;
  purchaseShopCatalogItem(S, 'sh_694', 'cash'); /* detergent, hap 1, 3 months */
  const hap1 = S.player.vitals.happiness;
  assert.ok(hap1 > hap0, 'first buy still feels good');
  purchaseShopCatalogItem(S, 'sh_694', 'cash'); /* immediate restock */
  assert.equal(S.player.vitals.happiness, hap1, 'restocking inside the window grants nothing');
  advance(S, 3); /* window passed */
  purchaseShopCatalogItem(S, 'sh_694', 'cash');
  assert.ok(S.player.vitals.happiness > hap1, 'a fresh bottle after it ran out counts again');
}

/* 6d. perfume is consumed, fashion wears at honest horizons */
{
  assert.ok(isConsumableItem(cat('sh_789')), 'perfume is a consumable');
  assert.ok(cat('sh_741').durabilityMonths >= 24, 'underwear lasts about 2 years');
  assert.ok(cat('sh_700').durabilityMonths >= 36, 'everyday clothes last about 3 years');
  assert.ok(cat('sh_706').durabilityMonths >= 60, 'an occasion suit lasts 5+ years');
  /* clothes still mend and resell: not consumables */
  assert.ok(!isConsumableItem(cat('sh_706')), 'a suit is not a consumable');
}

/* 6e. a purchase dated in the future reads 0 owned months, never negative
   or immortal (main's low-priority clamp check) */
{
  const S = fresh();
  const future = { id: 'inv_future', catalogId: 'sh_683', name: 'Dish soap and sponge pack', category: 'essentials', boughtYear: S.year + 2, boughtMonth: 1, valueLocal: 2 };
  assert.equal(ownedMonths(S, future), 0, 'future-dated purchase reads 0 months');
  assert.equal(shopItemCondition(S, future), 100, 'and full condition');
}

/* 7. starter-home essentials carry realistic working lives (months) */
{
  const atLeast = (id, months, why) => assert.ok(cat(id).durabilityMonths >= months, `${id} ${cat(id).name}: ${cat(id).durabilityMonths}mo, expected >= ${months} (${why})`);
  atLeast('sh_667', 120, 'a bed frame is a 10-year purchase');
  atLeast('sh_669', 96, 'a mattress lasts about 8 years');
  atLeast('sh_698', 120, 'smoke alarms are rated for 10 years');
  atLeast('sh_699', 36, 'first-aid supplies expire in 3-5 years');
  atLeast('sh_685', 48, 'towels match the textiles block (48mo)');
  atLeast('sh_678', 120, 'a chef knife outlives the flat');
  atLeast('sh_695', 120, 'a dining table is a 10-year purchase');
  const worst = SHOP_MEGA_CATALOG.filter(i => i.category === 'essentials' && i.subcat !== 'consumables' && i.durabilityMonths < 24);
  assert.equal(worst.length, 0, 'no essentials durable wears out inside two years: ' + worst.map(i => i.id).join(','));
}

console.log('w426 ok - wear realism: consumables deplete, resell door refuses them, no farming, repair gated + wear-priced, card survives reload, Sell works, drop-cap safe, real household/fashion lives, future dates clamped');
