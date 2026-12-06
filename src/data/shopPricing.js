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

/* THE SHOP SELLS EIGHT THINGS, NOT ONE BLENDED THING. A month's units split across the catalogue's items in the catalogue's own
   proportions, each at its own price and its own cost, so the card can name what moved: laundry liquid is 0.73 to buy and 1.10
   to sell, storage containers are 1.09 to buy and 1.70 to sell, and a month that sells more of one than the other has a different
   margin from a month that does not. The proportions are the catalogue's mix ratio and nothing here invents one. */
export function shopMix() {
  if (!(UNITS > 0)) return [];
  return ITEMS.map(it => ({
    id: it.id, label: it.label,
    share: (Number(it.baselineUnitsPerMonth) || 0) / UNITS,
    priceUsd2026: Number(it.priceUsd2026) || 0,
    costUsd2026: Number(it.unitCostUsd2026) || 0
  }));
}

/* One month at the mix: what the units take, what they cost, and the lines behind it. Null when there is no catalogue. */
export function shopMonthAtMix(units, country, year = 2026) {
  const n = Number(units);
  if (!(n > 0) || !SHOP_REFERENCE_ITEM) return null;
  const c = String(country || '').toLowerCase().trim();
  const y = Number(year) || 2026;
  const lines = shopMix().map(m => {
    const u = n * m.share;
    const price = convertCurrency(m.priceUsd2026, 'usa', c, y);
    const cost = convertCurrency(m.costUsd2026, 'usa', c, y);
    return { id: m.id, label: m.label, units: u, price: Math.round(price * 100) / 100, cost: Math.round(cost * 100) / 100,
      revenue: u * price, goods: u * cost };
  });
  const revenue = lines.reduce((s, l) => s + l.revenue, 0);
  const goods = lines.reduce((s, l) => s + l.goods, 0);
  return { lines, revenue, goods, margin: revenue > 0 ? 1 - goods / revenue : null, units: n };
}
