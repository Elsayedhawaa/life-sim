/* v558 - ONE PRICE, PRINTED AND CHARGED. The Products card and the settled month must read the same conversion, or a
   player multiplies the price he sees by the units he sold and gets a third of his own takings: the card priced a
   roastery's espresso at the cost level (0.71 EGP) while the month charged it at the food and drink level (3.00 EGP),
   because the card kept its own list of which ventures sell food and drink and the roastery was not on it.
   This module is the one place the conversion lives, so nothing can drift from it again. */
import { eraUsdCost, eraUsdPrice, convertCurrency } from '../data/economy.js';

/* Local price of a USD 2026 catalogue figure (US prices), the game's own conversion for such figures. */
export function catalogLocalPrice(S, usd, typeId) {
  /* v554 — A SHOP SELLS TRADED GOODS. The catalogue's figures are USD 2026 shelf prices, and a bottle of detergent is
     the same bottle everywhere: it converts at the country's own exchange rate, which is the one price scale, not at
     the cost level used for local services. On the cost level a corner shop's whole month came to 3,091 EGP of takings
     against a 45,840 wage bill, because 1.10 USD of shelf price became 5.9 EGP. */
  if (typeId === 'retail' || typeId === 'retail_shop' || typeId === 'ecommerce') return convertCurrency(usd, 'usa', S.country, S.year);
  /* v557 - a roastery sells food and drink, so its items convert at the price level like a cafe's, not at the cost level. */
  return (typeId === 'cafe' || typeId === 'restaurant' || typeId === 'bakery' || typeId === 'roastery_chain') ? eraUsdPrice(usd, S.country, S.year) : eraUsdCost(usd, S.country, S.year);
}
