/* WHAT ONE ITEM IN A SHOP SELLS FOR, AND WHAT IT COST, IN THE COUNTRY THE SHOP TRADES IN.
   The retail month priced its item from a salary base in local money, so the same household good came out at 46 dollars in
   America and 2 dollars 80 in Egypt - a sixteen-fold spread in real terms for a bottle of laundry liquid. Nothing about the
   good explains that: the price was built as though the item were made of labour.
   THE ITEM IS THE CATALOGUE'S, AND IT IS THE SAME GOOD EVERYWHERE. The retail venture catalogue carries eight household
   consumables with a USD 2026 price and cost each; weighted by its own mix they are 0.815 sold against 0.531 bought, a 34.9
   per cent gross margin. This file converts that one price into each country's money with the game's own rate and nothing else.
   Wage levels then reach the wage bill and never the loaf.
   The volume is NOT here. How many items a shop sells comes from its floor, in shopVolume.js, and this file never reads it, so
   no single multiplier can move price and volume together again. */

import { convertCurrency } from './economy.js';
import { VENTURE_CATALOG } from './ventureCatalog.js';

const RETAIL = (VENTURE_CATALOG || []).find(v => v && v.ventureId === 'retail');
const ITEMS = (RETAIL && Array.isArray(RETAIL.items)) ? RETAIL.items : [];
const UNITS = ITEMS.reduce((n, it) => n + (Number(it.baselineUnitsPerMonth) || 0), 0);

export const SHOP_REFERENCE_ITEM = UNITS > 0 ? {
  priceUsd2026: ITEMS.reduce((n, it) => n + Number(it.priceUsd2026) * Number(it.baselineUnitsPerMonth), 0) / UNITS,
  costUsd2026: ITEMS.reduce((n, it) => n + Number(it.unitCostUsd2026) * Number(it.baselineUnitsPerMonth), 0) / UNITS,
  basis: 'the retail venture catalogue\'s eight household consumables, weighted by its own monthly mix',
  source: 'ventureCatalog.js, the retail venture items',
  date: '2026'
} : null;

/* The item's price in the shop's own money. Null when the catalogue has no items to read. */
export function shopItemPriceLocal(country, year = 2026) {
  if (!SHOP_REFERENCE_ITEM) return null;
  const c = String(country || '').toLowerCase().trim();
  const price = convertCurrency(SHOP_REFERENCE_ITEM.priceUsd2026, 'usa', c, Number(year) || 2026);
  const cost = convertCurrency(SHOP_REFERENCE_ITEM.costUsd2026, 'usa', c, Number(year) || 2026);
  return {
    price: Math.round(price * 100) / 100,
    cost: Math.round(cost * 100) / 100,
    margin: price > 0 ? 1 - cost / price : null,
    basis: SHOP_REFERENCE_ITEM.basis,
    source: SHOP_REFERENCE_ITEM.source,
    date: SHOP_REFERENCE_ITEM.date,
    priceUsd2026: SHOP_REFERENCE_ITEM.priceUsd2026
  };
}
