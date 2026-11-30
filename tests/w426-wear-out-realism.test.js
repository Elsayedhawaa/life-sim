// w426 - v405 revision (reviewer realism pass): consumables are used up, not
// repaired (no condition, no repair quotes, no scenes); repair is only
// offered at Worn (50%) or below and is priced by the wear actually repaired;
// the failing card survives save/load (rebuilt from the item id); the card's
// own Sell choice works; the card body survives the shared drop cap; the
// starter-home essentials carry realistic working lives in months.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { purchaseShopCatalogItem, shopItemPriceLocal } from '../src/systems/completeLifeSystems.js';
import { shopItemCondition, repairShopItem, repairCostLocal, tickShopWearOut, restoreShopWearScene, isConsumableItem, ownedMonths } from '../src/systems/shopWearOut.js';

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
  const expected = Math.max(5, Math.round(price * 0.3 * (70 - c) / 70));
  assert.equal(repairCostLocal(S, inv), expected, 'quote = 30% scaled by points restored');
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
  assert.ok(restored.choices.every(ch => typeof ch.effect === 'function'), 'restored choices work');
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

console.log('w426 ok - wear realism: consumables used up, repair gated + wear-priced, card survives reload, Sell works, drop-cap safe, real household lives');
