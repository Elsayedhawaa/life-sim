/* ============================================================================
   v405 — SHOP WEAR-OUT: owned items age against their catalog working life
   (durabilityMonths, see megaCarsAndShop.js). Condition is COMPUTED ON READ
   from the owned months - no hidden tick, no drifting state. Every number the
   player sees is named.

   TUNED (no source): repair costs 30% of the item's current price and brings
   it back to 70% (a repair is never as good as new); selling a worn-out item
   for parts pays 10% of its current price. durabilityMonths itself is TUNED,
   anchored per the field comment in megaCarsAndShop.js.

   Import note: completeLifeSystems.js imports condition helpers from here and
   this file imports shopItemPriceLocal/resellInventoryItem back from it. ES
   modules tolerate the cycle because every use is inside a function body.
   ========================================================================== */
import { SHOP_MEGA_CATALOG } from '../data/megaCarsAndShop.js';
import { recordJournal, queueScene, walletMove } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';
import { purchase } from './economyEngine.js';
import { shopItemPriceLocal, resellInventoryItem } from './completeLifeSystems.js';

const REPAIR_PRICE_PCT = 30;    /* TUNED: repair costs 30% of current price */
const REPAIR_TO_CONDITION = 70; /* TUNED: a repair restores to 70%, not 100 */
const PARTS_PRICE_PCT = 10;     /* TUNED: a worn-out item parts out at 10% */

export const catalogEntryFor = inv => SHOP_MEGA_CATALOG.find(i => i.id === inv?.catalogId) || null;

/* Months the player has owned the item. A repaired item wears from its repair
   date instead of the purchase date. Old saves carry boughtYear only: the
   boughtMonth default is January of that year (documented, deterministic). */
export function ownedMonths(S, inv) {
  if (!inv || !inv.boughtYear) return 0;
  const by = inv.repairedYear || inv.boughtYear;
  const bm = inv.repairedYear ? (inv.repairedMonth || 1) : (inv.boughtMonth || 1);
  return Math.max(0, (S.year - by) * 12 + (S.month - bm));
}

/* 0-100. Permanent items (durability 9999) and appreciating assets never
   wear; items without a catalog entry (event gifts, custom rows) stay at
   100 because we have no honest working life for them. */
export function shopItemCondition(S, inv) {
  const cat = catalogEntryFor(inv);
  if (!cat || cat.durabilityMonths >= 9999 || inv?.appreciates) return 100;
  const dur = Math.max(1, cat.durabilityMonths);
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
   does not wear); everything else scales with it. */
export function effectiveResaleLocal(S, inv) {
  if (!inv) return 0;
  if (inv.appreciates) return Math.max(0, Math.round(inv.valueLocal || 0));
  return Math.max(0, Math.round((inv.valueLocal || 0) * shopItemCondition(S, inv) / 100));
}

export function repairCostLocal(S, inv) {
  const cat = catalogEntryFor(inv);
  if (!cat) return 0;
  return Math.max(5, Math.round(shopItemPriceLocal(S, cat) * REPAIR_PRICE_PCT / 100));
}

export function repairShopItem(S, invId) {
  const inv = (S.inventory || []).find(x => x.id === invId);
  if (!inv) return { ok: false, msg: 'Item not found.' };
  if (shopItemCondition(S, inv) >= 100) return { ok: false, msg: `${inv.name} does not need a repair.` };
  const cost = repairCostLocal(S, inv);
  const paid = purchase(S, cost, `Repaired ${inv.name}`, 'cash', { category: 'lifestyle' });
  if (!paid.ok) return paid;
  inv.repairedYear = S.year;
  inv.repairedMonth = S.month;
  recordJournal(S, `Repaired your ${inv.name} for ${formatMoney(cost, S.country)}. It works again, back to about ${REPAIR_TO_CONDITION}%.`, 'lifestyle');
  return { ok: true, msg: `Repaired ${inv.name} for ${formatMoney(cost, S.country)} - back to about ${REPAIR_TO_CONDITION}%, not brand new.` };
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

/* Monthly tick (gameLoop, after tickMegaSystemsMonthly): at most ONE scene a
   month, for the first item that crossed into Failing this month. Choices are
   real: repair charges, sell removes, keep does nothing. */
export function tickShopWearOut(S) {
  if (!S.player || S.player.age < 18) return;
  if (!Array.isArray(S.inventory) || !S.inventory.length) return;
  const monthKey = S.year * 12 + S.month;
  if (S._shopWearSceneMonth === monthKey) return;
  for (const inv of S.inventory) {
    const cat = catalogEntryFor(inv);
    if (!cat || cat.durabilityMonths >= 9999 || inv.appreciates) continue;
    const now = shopItemCondition(S, inv);
    if (now > 25 || now <= 0) continue; /* the failing band only; worn-out items act through the row buttons */
    const dur = Math.max(1, cat.durabilityMonths);
    const start = inv.repairedYear ? REPAIR_TO_CONDITION : 100;
    const was = Math.max(0, Math.min(100, Math.round(start - ((ownedMonths(S, inv) - 1) / dur) * 100)));
    if (was <= 25) continue; /* already failing last month - not a new crossing */
    S._shopWearSceneMonth = monthKey;
    const cost = repairCostLocal(S, inv);
    const resale = effectiveResaleLocal(S, inv);
    const canAfford = (S.money?.cash || 0) >= cost;
    /* Only offer the repair when the player can actually pay: a choice that
       fails silently does nothing (path-coherence). When broke, the card
       says what the repair would cost and leaves sell/keep. */
    const choices = [];
    if (canAfford) choices.push({ label: `Repair it (${formatMoney(cost, S.country)})`, effect: () => { repairShopItem(S, inv.id); } });
    choices.push({ label: `Sell it (${formatMoney(resale, S.country)})`, effect: () => { resellInventoryItem(S, inv.id); } });
    choices.push({ label: 'Continue - keep using it as it is', effect: () => {} });
    queueScene(S, {
      key: `shop_wear_${inv.id}_${S.year}_${S.month}`,
      baseId: 'shop_wear',
      maxPerLife: 999,
      category: 'lifestyle',
      title: `Your ${inv.name} is failing`,
      text: `It is ${ownedMonths(S, inv)} months old and down to ${now}% (${conditionWord(now)}). ${canAfford ? `Repair it for about ${formatMoney(cost, S.country)} (back to ${REPAIR_TO_CONDITION}%), sell` : `A repair would cost about ${formatMoney(cost, S.country)}, which you do not have right now. Sell`} it now for about ${formatMoney(resale, S.country)}, or keep using it as it is.`,
      choices
    });
    return;
  }
}
