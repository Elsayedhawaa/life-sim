/* ============================================================================
   v405 — SHOP WEAR-OUT: owned items age against their catalog working life
   (durabilityMonths, see megaCarsAndShop.js). Condition is COMPUTED ON READ
   from the owned months - no hidden tick, no drifting state. Every number the
   player sees is named.

   TUNED (no source): a repair restores the item to 70% (never as good as
   new) and costs 30% of the current catalog price AT MOST - the quote scales
   with the wear actually repaired: cost = 30% x (condition points restored
   / 70). You pay for the damage fixed, so a lightly worn item is a cheap fix
   and a worn-out one is the full 30%. Selling a worn-out item for parts pays
   10% of its current price. durabilityMonths itself is TUNED, anchored per
   the field comment in megaCarsAndShop.js.

   Consumables (subcat 'consumables' or a consumable:true flag - dish soap,
   detergent, toilet paper, refills) are USED UP, not broken: they never show
   a condition, never get repair quotes or parts sales, and never fire the
   failing scene. Repair is only offered once an item is genuinely worn
   (condition 50 or below) - nobody repairs a like-new smoke alarm.

   Import note: completeLifeSystems.js imports condition helpers from here and
   this file imports shopItemPriceLocal/resellInventoryItem back from it. ES
   modules tolerate the cycle because every use is inside a function body.
   ========================================================================== */
import { SHOP_MEGA_CATALOG, brandStockedIn } from '../data/megaCarsAndShop.js';
import { recordJournal, queueScene, walletMove } from '../core/schema.js';
import { formatMoney, aboutMoney } from '../data/countries.js';
import { purchase } from './economyEngine.js';
import { shopItemPriceLocal, resellInventoryItem } from './completeLifeSystems.js';

const REPAIR_PRICE_PCT = 30;    /* TUNED: full-restore repair costs 30% of current price, scaled by wear repaired */
const REPAIR_TO_CONDITION = 70; /* TUNED: a repair restores to 70%, not 100 */
const PARTS_PRICE_PCT = 10;     /* TUNED: a worn-out item parts out at 10% */
const REPAIR_OFFER_MAX = 50;    /* only offer repairs at Worn (50%) or below */

export const catalogEntryFor = inv => SHOP_MEGA_CATALOG.find(i => i.id === inv?.catalogId) || null;

/* Consumables are used up, not repaired: dish soap, detergent, toilet paper,
   cleaning refills. essentials/consumables is the subcat; a consumable:true
   flag covers the cleaning products filed under furniture/*. */
export const isConsumableItem = cat => !!cat && (cat.subcat === 'consumables' || cat.consumable === true);

/* Months the player has owned the item. A repaired item wears from its repair
   date instead of the purchase date. Old saves carry boughtYear only: the
   boughtMonth default is January of that year (documented, deterministic). */
export function ownedMonths(S, inv) {
  if (!inv || !inv.boughtYear) return 0;
  const by = inv.repairedYear || inv.boughtYear;
  const bm = inv.repairedYear ? (inv.repairedMonth || 1) : (inv.boughtMonth || 1);
  return Math.max(0, (S.year - by) * 12 + (S.month - bm));
}

/* 0-100. Permanent items (durability 9999), appreciating assets and
   consumables never wear; items without a catalog entry (event gifts,
   custom rows) stay at 100 because we have no honest working life for them. */
/* BETTER FINISH LASTS LONGER (weak-area slice C, catalogue). All 421
   "_sig" better-finish variants carried the base item's exact
   durabilityMonths at 1.35x the price, so on working life the dearer
   finish was never right - only its happiness bump differed, unprinted.
   A better finish now wears over 1.5x the months (modelled, my tuning):
   dearer today, cheaper per year of use, and the shop row prints both
   working lives and both costs per year so the trade is read, not
   guessed. One helper, every reader: condition, the failing scene. */
export const BETTER_FINISH_DURABILITY_MULT = 1.5;
export function effectiveDurabilityMonths(cat) {
  if (!cat) return 0;
  const dur = Number(cat.durabilityMonths) || 0;
  if (dur >= 9999) return dur;
  return /_sig$/.test(String(cat.id || '')) ? Math.round(dur * BETTER_FINISH_DURABILITY_MULT) : dur;
}

export function shopItemCondition(S, inv) {
  const cat = catalogEntryFor(inv);
  if (!cat || cat.durabilityMonths >= 9999 || inv?.appreciates || isConsumableItem(cat)) return 100;
  const dur = Math.max(1, effectiveDurabilityMonths(cat));
  /* a repaired item comes back at 70% and wears from there, so the player
     can read the row the same way before and after a repair */
  const start = inv?.repairedYear ? REPAIR_TO_CONDITION : 100;
  const raw = start - (ownedMonths(S, inv) / dur) * 100;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function conditionWord(c) {
  if (c >= 81) return 'Like new';
  if (c >= 51) return 'Good';
  if (c >= 26) return 'Worn';
  if (c >= 1) return 'Failing';
  return 'Worn out';
}

/* What a Resell actually pays. Appreciating assets ignore condition (gold
   does not wear), but a dealer does not buy at the retail value either:
   the buy-back spread below (modelled, my tuning) is what stops a watch
   bought in the morning selling back at full price in the afternoon,
   pocketing the card perk and cashback on every cycle. Consumables have
   no second-hand market at all (nobody buys a half-used dish soap);
   everything else scales with condition. */
export const COLLECTIBLE_BUYBACK_PCT = 85; /* TUNED dealer spread */
export function effectiveResaleLocal(S, inv) {
  if (!inv) return 0;
  if (inv.appreciates) return Math.max(0, Math.round((inv.valueLocal || 0) * COLLECTIBLE_BUYBACK_PCT / 100));
  if (isConsumableItem(catalogEntryFor(inv))) return 0;
  return Math.max(0, Math.round((inv.valueLocal || 0) * shopItemCondition(S, inv) / 100));
}

/* v413: a discontinued model (current year past its catalog yearTo) costs
   1.25x to repair - parts are scarce (TUNED). Missing yearTo (old saves,
   custom rows) means no scarcity, never a crash. */
export const SCARCE_PARTS_MULT = 1.25; /* TUNED */
export const repairScarcityFactor = (S, cat) => (cat && Number.isFinite(cat.yearTo) && S.year > cat.yearTo) ? SCARCE_PARTS_MULT : 1;

/* The repair quote scales with the wear actually repaired (TUNED): a full
   restore from 0% costs 30% of the current era price; from the failing band
   it is roughly a fifth. Repairing is priced against the item you keep, not
   against what a broken item fetches for scrap. */
export function repairCostLocal(S, inv) {
  const cat = catalogEntryFor(inv);
  if (!cat) return 0;
  const cond = shopItemCondition(S, inv);
  const restored = Math.max(0, REPAIR_TO_CONDITION - cond);
  return Math.max(5, Math.round(shopItemPriceLocal(S, cat) * REPAIR_PRICE_PCT / 100 * restored / REPAIR_TO_CONDITION * repairScarcityFactor(S, cat)));
}

export function repairShopItem(S, invId) {
  const inv = (S.inventory || []).find(x => x.id === invId);
  if (!inv) return { ok: false, msg: 'Item not found.' };
  if (inv.category === 'phone' && (inv.repairCount || 0) >= 3)
    return { ok: false, msg: `${inv.name} has been repaired ${inv.repairCount} times. The shop will not repair it again; replace it instead.` };
  const cond = shopItemCondition(S, inv);
  if (cond >= 100) return { ok: false, msg: `${inv.name} does not need a repair.` };
  if (cond > REPAIR_OFFER_MAX) return { ok: false, msg: `${inv.name} is still in good shape - no repair needed yet.` };
  const cost = repairCostLocal(S, inv);
  const paid = purchase(S, cost, `Repaired ${inv.name}`, 'cash', { category: 'lifestyle' });
  if (!paid.ok) return paid;
  inv.repairCount = (inv.repairCount || 0) + 1;
  inv.repairedYear = S.year;
  inv.repairedMonth = S.month;
  const scarce = repairScarcityFactor(S, catalogEntryFor(inv)) > 1;
  recordJournal(S, `Repaired your ${inv.name} for ${formatMoney(cost, S.country)}${scarce ? ' (discontinued model - parts are scarce)' : ''}. It works again, back to about ${REPAIR_TO_CONDITION}%.`, 'lifestyle');
  return { ok: true, msg: `Repaired ${inv.name} for ${formatMoney(cost, S.country)}${scarce ? ' - discontinued model, scarce parts' : ''} - back to about ${REPAIR_TO_CONDITION}%, not brand new.` };
}

/* Replace a phone (or any worn item) with the current catalogue model:
   the record becomes the new item, repairs reset, age resets. The quote
   is the one owner of the figures: the button prints it, the charge
   takes it. A replacement is a model a shop here actually stocks this
   year (the till's own brand rule), never a second copy of a durable
   already owned, and a worn-out trade-in is worth at least its parts
   price. Collectibles and consumables are not replaced: one is sold,
   the other is used up. */
export function replaceShopItemQuote(S, invId) {
  const inv = (S.inventory || []).find(x => x.id === invId);
  if (!inv) return { ok: false, msg: 'Item not found.' };
  if (inv.appreciates) return { ok: false, msg: `${inv.name} is a collectible. Sell it or keep it; a shop does not replace it.` };
  if (isConsumableItem(catalogEntryFor(inv))) return { ok: false, msg: `${inv.name} is a consumable. It gets used up and bought again, not replaced.` };
  const ownedElsewhere = new Set((S.inventory || []).filter(x => x.id !== inv.id).map(x => x.catalogId));
  const candidates = SHOP_MEGA_CATALOG.filter(i => i.category === inv.category
    && !i.appreciates && !isConsumableItem(i) && !ownedElsewhere.has(i.id)
    && brandStockedIn(i.brand, S.country, S.year)
    && (i.timeless || (typeof i.yearFrom === 'number' && i.yearFrom <= S.year
      && !(i.monthFrom && S.year === i.yearFrom && (S.month || 1) < i.monthFrom)
      && (i.yearTo == null || Number(i.yearTo) >= S.year))))
    .slice().sort((a, b) => Number(b.yearFrom || 0) - Number(a.yearFrom || 0));
  const next = candidates[0] || null;
  if (!next) return { ok: false, msg: 'No replacement is on sale here this year.' };
  const price = shopItemPriceLocal(S, next);
  const credit = Math.max(effectiveResaleLocal(S, inv),
    shopItemCondition(S, inv) <= 0 ? partsPayoutLocal(S, inv) : 0);
  return { ok: true, inv, next, price, credit, due: Math.max(0, price - credit) };
}
export function replaceShopItem(S, invId) {
  const q = replaceShopItemQuote(S, invId);
  if (!q.ok) return q;
  const { inv, next, price, due } = q;
  const paid = purchase(S, due, `Replaced ${inv.name} with ${next.brand} ${next.name}`, 'cash', { category: 'lifestyle' });
  if (!paid.ok) return paid;
  const oldName = inv.name;
  inv.catalogId = next.id;
  inv.name = `${next.brand} ${next.name}`;
  inv.boughtYear = S.year; inv.boughtMonth = S.month;
  inv.repairCount = 0; delete inv.repairedYear; delete inv.repairedMonth;
  inv.valueLocal = Math.round(price * 0.6);
  recordJournal(S, `Replaced your ${oldName} with a ${inv.name} for ${formatMoney(due, S.country)} after trade-in.`, 'lifestyle');
  return { ok: true, msg: `Replaced ${oldName} with ${inv.name} for ${formatMoney(due, S.country)}.` };
}
export function partsPayoutLocal(S, inv) {
  const cat = catalogEntryFor(inv);
  if (!cat) return 0;
  return Math.max(5, Math.round(shopItemPriceLocal(S, cat) * PARTS_PRICE_PCT / 100));
}

export function sellShopItemForParts(S, invId) {
  const idx = (S.inventory || []).findIndex(x => x.id === invId);
  if (idx < 0) return { ok: false, msg: 'Item not found.' };
  const inv = S.inventory[idx];
  if (shopItemCondition(S, inv) > 0) return { ok: false, msg: 'It still works - resell it instead of parting it out.' };
  const payout = partsPayoutLocal(S, inv);
  S.inventory.splice(idx, 1);
  walletMove(S, payout, `Sold ${inv.name} for parts`, 'investment');
  recordJournal(S, `Sold your worn-out ${inv.name} for parts (${formatMoney(payout, S.country)}).`, 'money');
  return { ok: true, msg: `Sold ${inv.name} for parts: ${formatMoney(payout, S.country)}.` };
}

/* The failing card, built from live state so it works both when the monthly
   tick fires it and when a saved game restores it (effects do not survive
   JSON, so the restore chain rebuilds them from the item id). */
function buildWearScene(S, inv) {
  const now = shopItemCondition(S, inv);
  const cost = repairCostLocal(S, inv);
  const resale = effectiveResaleLocal(S, inv);
  const canAfford = (S.money?.cash || 0) >= cost;
  /* Only offer the repair when the player can actually pay: a choice that
     fails silently does nothing (path-coherence). When broke, the card
     says what the repair would cost and leaves sell/keep. */
  const choices = [];
  if (canAfford) choices.push({ label: `Repair it (${formatMoney(cost, S.country)})`, effect: () => { repairShopItem(S, inv.id); } });
  choices.push({ label: `Sell it (about ${aboutMoney(resale, S.country)})`, effect: () => { resellInventoryItem(S, inv.id); } });
  choices.push({ label: 'Continue - keep using it as it is', dismiss: true });
  /* the body starts with "After" on purpose: the shared scene style renders
     a drop cap, and a two-letter first word reads "I t is 27 months old" */
  return {
    key: `shop_wear_${inv.id}_${S.year}_${S.month}`,
    baseId: 'shop_wear',
    maxPerLife: 999,
    category: 'lifestyle',
    invId: inv.id,
    title: `Your ${inv.name} is failing`,
    text: `After ${ownedMonths(S, inv)} months of use, your ${inv.name} is down to ${now}% (${conditionWord(now)}). ${canAfford ? `Repair it for about ${aboutMoney(cost, S.country)} (back to ${REPAIR_TO_CONDITION}%), sell` : `A repair would cost about ${aboutMoney(cost, S.country)}, which you do not have right now. Sell`} it now for about ${aboutMoney(resale, S.country)}, or keep using it as it is.`,
    choices
  };
}

/* Save/load: rebuild a saved wear card from live state. The item may have
   been repaired or sold since the save; then the card is honestly stale and
   the restore chain sets it aside. */
export function restoreShopWearScene(S, scene) {
  if (!scene || scene.baseId !== 'shop_wear' || !scene.invId) return null;
  const inv = (S.inventory || []).find(x => x.id === scene.invId);
  if (!inv) return null;
  const now = shopItemCondition(S, inv);
  if (now > 25) return null; /* repaired or replaced since the save */
  return buildWearScene(S, inv);
}

/* Monthly tick (gameLoop, after tickMegaSystemsMonthly): at most ONE scene a
   month, for the first item that crossed into Failing this month. Choices are
   real: repair charges, sell removes, keep does nothing. Consumables never
   cross: their condition is pinned at 100. Instead they DEPLETE here: once a
   consumable has been owned past its months it is used up and leaves the
   inventory with one quiet journal line (no scene - soap is not news). This
   also heals legacy saves whose consumables sat at 'Worn out 0%'. */
export function tickShopWearOut(S) {
  if (!S.player || S.player.age < 18) return;
  if (!Array.isArray(S.inventory) || !S.inventory.length) return;
  for (let i = S.inventory.length - 1; i >= 0; i--) {
    const inv = S.inventory[i];
    const cat = catalogEntryFor(inv);
    if (!isConsumableItem(cat)) continue;
    if (ownedMonths(S, inv) >= Math.max(1, cat.durabilityMonths)) {
      S.inventory.splice(i, 1);
      recordJournal(S, `Your ${inv.name} is used up and was thrown out.`, 'lifestyle');
    }
  }
  const monthKey = S.year * 12 + S.month;
  if (S._shopWearSceneMonth === monthKey) return;
  for (const inv of S.inventory) {
    const cat = catalogEntryFor(inv);
    if (!cat || cat.durabilityMonths >= 9999 || inv.appreciates || isConsumableItem(cat)) continue;
    const now = shopItemCondition(S, inv);
    if (now > 25 || now <= 0) continue; /* the failing band only; worn-out items act through the row buttons */
    const dur = Math.max(1, effectiveDurabilityMonths(cat));
    const start = inv.repairedYear ? REPAIR_TO_CONDITION : 100;
    const was = Math.max(0, Math.min(100, Math.round(start - ((ownedMonths(S, inv) - 1) / dur) * 100)));
    if (was <= 25) continue; /* already failing last month - not a new crossing */
    S._shopWearSceneMonth = monthKey;
    queueScene(S, buildWearScene(S, inv));
    return;
  }
}
