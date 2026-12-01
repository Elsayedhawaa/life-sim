// w423 - v405: shop wear-out. Condition is computed on read from owned months
// vs the catalog working life (durabilityMonths). Repair costs up to 30% of
// current price scaled by the wear repaired and caps at 70% (TUNED); worn-out
// items part out at 10% (TUNED); resale scales with condition; appreciating
// assets and permanent (9999) items never wear; at most one "failing" scene
// fires per month. Realism guards (consumables, repair gating, reload
// persistence) live in w426.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { purchaseShopCatalogItem, resellInventoryItem, shopItemPriceLocal } from '../src/systems/completeLifeSystems.js';
import { shopItemCondition, conditionWord, effectiveResaleLocal, repairShopItem, sellShopItemForParts, tickShopWearOut, ownedMonths, repairCostLocal, repairScarcityFactor } from '../src/systems/shopWearOut.js';

const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, gender: 'm' }); ensureExtendedState(S);
S.year = 2024; S.month = 6; S.player.age = 34; S.money.cash = 500000;

/* a smartphone (durability 60mo = 5y working life) */
const phone = SHOP_MEGA_CATALOG.find(i => i.subcat === 'smartphone' && i.durabilityMonths === 60 && i.yearFrom <= 2024 && i.yearTo >= 2024);
assert.ok(phone, 'a 60-month smartphone exists');
const bought = purchaseShopCatalogItem(S, phone.id, 'cash');
assert.ok(bought.ok, bought.msg);
const inv = S.inventory[0];
assert.equal(inv.boughtMonth, 6, 'purchase records the bought month');
assert.equal(shopItemCondition(S, inv), 100, 'brand new');
assert.equal(conditionWord(100), 'Like new');

/* halfway through its working life */
S.year = 2026; S.month = 12; // 30 months after June 2024
assert.equal(ownedMonths(S, inv), 30);
const mid = shopItemCondition(S, inv);
assert.ok(mid >= 49 && mid <= 51, `half its life = ~50% condition, got ${mid}`);
assert.equal(conditionWord(mid), 'Worn');

/* resale scales with condition */
const resaleMid = effectiveResaleLocal(S, inv);
assert.equal(resaleMid, Math.round(inv.valueLocal * mid / 100), 'resale = value x condition');

/* past the working life: worn out, repair path */
S.year = 2030; S.month = 12; // 78 months
assert.equal(shopItemCondition(S, inv), 0, 'past its life it is worn out');
assert.equal(conditionWord(0), 'Worn out');
const cashBefore = S.money.cash;
const cost = repairCostLocal(S, inv);
assert.equal(cost, Math.max(5, Math.round(shopItemPriceLocal(S, phone) * 0.3 * repairScarcityFactor(S, phone))), 'repair quote = 30% of current era price, x1.25 when discontinued (v413)');
const rep = repairShopItem(S, inv.id);
assert.ok(rep.ok, rep.msg);
assert.equal(S.money.cash, cashBefore - cost, 'repair charged 30%');
assert.equal(shopItemCondition(S, inv), 70, 'a repair caps at 70%, not new');
assert.equal(inv.repairedYear, 2030, 'wears from the repair date now');
S.year = 2033; S.month = 12; // 36 months after repair
const afterRep = shopItemCondition(S, inv);
assert.ok(afterRep >= 9 && afterRep <= 11, `70% cap wearing down: 70 - 36/60*100 = 10, got ${afterRep}`);

/* repair requires the cash */
S.money.cash = 1;
const broke = repairShopItem(S, inv.id);
assert.equal(broke.ok, false, 'no cash, no repair');
S.money.cash = 500000;

/* sell for parts only at 0%, pays 10% of current price */
S.year = 2036; S.month = 12; // 72 months after repair: past the cap life, worn out again
assert.equal(shopItemCondition(S, inv), 0);
const partsBefore = S.money.cash;
const parts = sellShopItemForParts(S, inv.id);
assert.ok(parts.ok, parts.msg);
const expectedParts = Math.max(5, Math.round(shopItemPriceLocal(S, phone) * 0.10)); /* parts payout stays era-priced but scarcity-free (v413: scarcity is labor, not parts value) */
assert.equal(S.money.cash, partsBefore + expectedParts, 'parts pay 10% of current price');
assert.equal(S.inventory.length, 0, 'item left the inventory');

/* permanent and appreciating items never wear */
const gold = SHOP_MEGA_CATALOG.find(i => i.durabilityMonths === 9999 && i.yearFrom <= 2024);
purchaseShopCatalogItem(S, gold.id, 'cash');
const g = S.inventory[0];
S.year = 2060;
assert.equal(shopItemCondition(S, g), 100, 'gold does not wear');
assert.equal(effectiveResaleLocal(S, g), g.valueLocal, 'appreciating resale ignores condition');

/* an inventory row with no catalog entry stays at 100 */
S.inventory.push({ id: 'inv_custom', name: 'Gift Watch', category: 'watch', boughtYear: 2000, valueLocal: 100 });
assert.equal(shopItemCondition(S, S.inventory[S.inventory.length - 1]), 100, 'unknown items never wear');

/* old saves: boughtYear only, boughtMonth defaults to January */
S.year = 2024; S.month = 6;
const oldInv = { id: 'inv_old', catalogId: phone.id, name: 'Old Phone', category: 'phone', boughtYear: 2024, valueLocal: 500 };
assert.equal(ownedMonths(S, oldInv), 5, 'old save defaults to January (Jun - Jan = 5 months)');

/* monthly failing scene: fires once at the crossing, not twice */
const S2 = createNewLifeState({ seed: 11, country: 'usa', birthYear: 1990, gender: 'm' }); ensureExtendedState(S2);
S2.year = 2024; S2.month = 1; S2.player.age = 30; S2.money.cash = 500000;
const earbuds = SHOP_MEGA_CATALOG.find(i => i.subcat === 'earbuds' && i.yearFrom <= 2024 && i.yearTo >= 2024 && i.durabilityMonths <= 48);
assert.ok(earbuds, 'short-life earbuds exist');
purchaseShopCatalogItem(S2, earbuds.id, 'cash');
const eInv = S2.inventory[0];
/* walk months until condition crosses into the failing band */
let scenes = 0;
for (let m = 0; m < earbuds.durabilityMonths + 2; m++) {
  S2.month += 1; if (S2.month > 12) { S2.month = 1; S2.year += 1; }
  S2.sceneQueue = []; S2.activeScene = null;
  tickShopWearOut(S2);
  const fired = S2.activeScene || S2.sceneQueue[0];
  if (fired) {
    scenes++;
    const sc = fired;
    assert.equal(sc.choices.length, 3, 'repair / keep / sell choices');
    assert.ok(sc.text.includes('%'), 'the scene names the condition number');
    assert.ok(/Repair it \(/.test(sc.choices[0].label), 'repair choice names its cost');
    const c = shopItemCondition(S2, eInv);
    assert.ok(c >= 1 && c <= 25, `scene fires in the failing band, got ${c}`);
  }
}
assert.equal(scenes, 1, 'exactly one failing scene across the whole life of the item');

/* a player who cannot afford the repair is not offered a dead choice
   (path-coherence: every choice must do something) */
S2.money.cash = 0; S2._shopWearSceneMonth = null;
const fInv = S2.inventory.find(x => x.catalogId === earbuds.id);
{
  /* rewind the item to just before its failing crossing and re-fire */
  const dur = earbuds.durabilityMonths;
  fInv.boughtYear = S2.year; fInv.boughtMonth = S2.month; delete fInv.repairedYear; delete fInv.repairedMonth;
  const crossAt = Math.ceil(dur * 0.75);
  S2.month += crossAt; while (S2.month > 12) { S2.month -= 12; S2.year += 1; }
  S2.sceneQueue = []; S2.activeScene = null;
  tickShopWearOut(S2);
  const sc = S2.activeScene || S2.sceneQueue[0];
  assert.ok(sc, 'broke player still gets the failing card');
  assert.ok(sc.choices.every(c => !/Repair it/.test(c.label)), 'no dead repair choice when broke');
  assert.ok(sc.text.includes('do not have'), 'the card says why repair is missing');
}

/* worn-out items do not spam scenes */
S2.sceneQueue = []; S2.activeScene = null;
tickShopWearOut(S2);
assert.equal(S2.sceneQueue.length + (S2.activeScene ? 1 : 0), 0, 'no scene at 0% - the row buttons carry it');

/* the cream shop product card pins dark ink in Dark mode (pre-existing bug
   main caught on the wear-out screenshot; same class as v407 biz-start-card) */
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(css.includes('#app[data-theme="dark"] .shop-product h3'), 'dark shop product card keeps dark ink on its title');

console.log('w423 ok - wear-out: condition math, repair 30%/70%, parts 10%, resale scaling, one scene a month, dark card ink');
