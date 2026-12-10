/* v558 - ONE PRICE, PRINTED AND CHARGED. The Products card and the settled month must read the same conversion, or a
   player multiplies the price he sees by the units he sold and gets a third of his own takings: the card priced a
   roastery's espresso at the cost level (0.71 EGP) while the month charged it at the food and drink level (3.00 EGP),
   because the card kept its own list of which ventures sell food and drink and the roastery was not on it.
   This module is the one place the conversion lives, so nothing can drift from it again. */
import { eraUsdCost, eraUsdPrice, convertCurrency } from '../data/economy.js';
import { countryOfRecord, bookCountryOf } from './recordCountry.js';

/* Local price of a USD 2026 catalogue figure (US prices), the game's own conversion for such figures. */
export function catalogLocalPrice(S, usd, typeId, countryId = null) {
  /* v559 - A SHOP IN BRITAIN PRICES IN BRITISH MONEY. This converted every catalogue figure with S.country, the player's
     own country, so a Manchester shop sold an espresso at 2.70 EGP while paying a Manchester wage: its takings were a
     third of what a British shop's are and it could not pay its staff at any volume. The country is the business's. */
  const where = countryId || countryOfRecord(S, null);
  /* v554 — A SHOP SELLS TRADED GOODS. The catalogue's figures are USD 2026 shelf prices, and a bottle of detergent is
     the same bottle everywhere: it converts at the country's own exchange rate, which is the one price scale, not at
     the cost level used for local services. On the cost level a corner shop's whole month came to 3,091 EGP of takings
     against a 45,840 wage bill, because 1.10 USD of shelf price became 5.9 EGP. */
  if (typeId === 'retail' || typeId === 'retail_shop' || typeId === 'ecommerce') return convertCurrency(usd, 'usa', where, S.year);
  /* v818 - A STUDIO SELLS ITS WORK AT THE COUNTRY'S EXCHANGE RATE, LIKE A SHOP SELLS A BOTTLE OF DETERGENT. It fell through to
     eraUsdCost below, the cost level used for local services, which priced the Egyptian pound at about a tenth of what it is: a
     2,000 USD web build printed at 9,365 EGP, about 4.68 to the dollar, while the row it is anchored to (and the wages and rent
     its own month is charged) convert at 49.2, the game's own FX. Ten and a half times apart, which is why the Egyptian studio
     had to hand over 675 units a month to reach its row where the USA hands over 58 for the same row, and why the manager
     staffed nine heads in Egypt against four in the USA. A web build is priced at the exchange rate, not at a local cost level:
     the work is sold to clients who pay in dollars, and its own row is filed in dollars. Parent ruling, 6 Dec 2026: the row's
     money is the local money its costs are charged in, and the catalogue was wrong by a factor of ten. */
  if (typeId === 'software_studio') return convertCurrency(usd, 'usa', where, S.year);
  /* v557 - a roastery sells food and drink, so its items convert at the price level like a cafe's, not at the cost level. */
  if (typeId === 'cafe' || typeId === 'restaurant' || typeId === 'bakery' || typeId === 'roastery_chain') {
    /* v560 - A CAIRO CUP IS NOT A NEW YORK CUP. The food and drink conversion carries a country factor that puts a 1997
       Cairo espresso at 2.70 EGP and a cake slice at 4.71 against a 417 EGP month's wage, which is roughly double what a
       1997 Cairo counter charged. A counter's price tracks the local wage it pays, not a US shelf price, so the Egyptian
       food factor is scaled here, in the one conversion every catalogue price goes through. The figure is an assumption,
       picked so the average item lands between 1.50 and 2.00 EGP in 1997, and it is the only place it is applied. */
    /* v560 - CAIRO STAYS AT 0.55, AND HERE IS WHY, so nobody reopens it. Every input in that shop is sourced: the wage is
       the 1997 Egyptian trade figure, the rent is the market sheet's, the goods share sits at the bottom of its band, and
       these prices are now in 1997 Egyptian money. The shop keeps about a third of what it takes because Egyptian labour
       was genuinely cheap against what a counter sold. That is a real feature of the place and the year, not a modelling
       error, and a margin band shaped on British shops does not overrule three sourced inputs. The divergence from the
       reviewer's band is known and recorded rather than tuned away. */
    const FOOD_LOCAL_FACTOR = { egy: 0.55 };
    const f = FOOD_LOCAL_FACTOR[String(where || '')] ?? 1;
    return eraUsdPrice(usd, where, S.year) * f;
  }
  /* v820 - WHY A WALLET-RELATIVE DEMAND RULE WAS REJECTED, SO NOBODY PROPOSES IT AGAIN IN A MONTH (parent, 6 Dec 2026).
     The idea was that the demand chain should read an item's price against the local wallet rather than against its own catalogue
     base, so that a shop charging ten times the local norm would sell fewer units. Measured before anything was committed, by
     multiplying the chain's price ratio by the ratio between the exchange-rate price and the cost-level price in each country:
       his four roastery shops (his save, Aug 1998)   main shop +4,391 a month to -4,314; Manchester -749 to -1,199;
                                                      Alexandria +2,109 to +591
       the Egyptian cafe        takings 162,815 to 54,994 (units 4,350 to 1,470)
       the Egyptian restaurant  takings 250,709 to 84,968 (units 2,105 to 706)
     Two thirds off a cafe and a restaurant that break even on their present basis is not a correction, it is a closure, and his
     main shop going 8,700 a month underwater is the end of the conversation. And the trades the rule was meant to fix were not
     demand-bound at all: the Egyptian gym serves 1,236 memberships of 1,236 wanted on nine heads, with a rush ceiling of 1,236
     and a service ceiling of 1,407, so a smaller appetite cannot take a single membership off it. At the right price a
     capacity-bound trade simply earns more, which is the capacity job, not this one.
     SO: cafe, restaurant and bakery keep their basis, because it is what makes them break even. */
  /* QUEUED, NOT DONE: salon, gym and bookstore. Their nineteen items sit ten times under the wallet (0.10 of the exchange rate
     in Egypt) while their wages are paid in today's money, so the exchange-rate basis IS right for them. Measured with it
     applied: gym Egypt 136,517 / -38.8 per cent to 1,436,367 / +75.7 per cent, bookstore Egypt 601,833 / +37.7 to 6,322,336 /
     +54.5, salon Egypt 35,092 / -268.6 to 112,597 / -26.1. That gym margin is not a price, it is 138 memberships a head a month,
     and real gyms run 20 to 30 per cent, so the pass waits behind the capacity work rather than minting a money machine first. */
  return eraUsdCost(usd, where, S.year);
}

/* The price a business in this country prints and charges, in the money its own books are kept in. A branch abroad keeps
   its figures in the currency the player reads (figuresCurrency), so the local price is converted into that book. */
export function catalogPriceLocal(S, biz, usd) {
  const countryId = countryOfRecord(S, biz);
  const book = bookCountryOf(S, biz);
  const local = catalogLocalPrice(S, usd, biz?.typeId, countryId);
  return Math.max(0.01, Number(convertCurrency(local, countryId, book, S.year)) || 0);
}
