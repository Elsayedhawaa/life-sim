# Two engines, one shop

World Life has two business engines. A small business (the household shop, the cafe, the practice) runs on the venture engine:
one row per trade in the venture catalogue, a monthly reference revenue, and a price level per country. An enterprise business
runs on the enterprise engine: a niche, a crew, a lease, a month that settles wages, rent and overheads.

For retail the two disagreed. The venture row said an Egyptian household shop turns over about 8,400 dollars a month; the
enterprise engine gave the same trade 1,196 items at 135 pounds, which is 161,460 pounds, or about 3,200 dollars. One of them was
wrong, and the disagreement was the symptom of a model that priced and sized the shop by country rather than by what the shop is.

The enterprise retail month is now the venture row's model, line for line: a catalogue of eight household items with their own
prices and costs, an item volume that comes from the shop's floor, and a month that sells the floor's volume at the catalogue's
prices. The venture row is the headline; the catalogue month is what a shop banks.

## What still differs

**1. The volume rate is one country's, standing in for four.** `shopItemsPerMonth` uses a per-square-metre rate for items a month
that was measured in Egypt and is applied to the United States, Britain and Germany unchanged. A 45 square metre shop therefore
carries 10,305 items a month everywhere. The catalogue's 10,305 is the anchor and it is a plausible Egyptian shop; it is not a
plausible American one, where a shop of that size sells several times as many items. Until a sourced rate exists for each country,
the non-Egyptian shops are too small by roughly three or four, and they lose money for that reason and no other: at 82 cents an
item a 45 square metre American shop takes 282 dollars a day, which cannot pay an American wage bill. This is the first item on
the sourcing backlog, and it is visible in the game as a loss rather than a description.

**2. The item price is the same good converted, not the same good bought.** `shopItemPriceLocal` converts one catalogue price into
each country's money at purchasing power. That is right for a tradable good and wrong for a good bought locally at local prices and
local margins. It is the same fault as item one with a smaller footprint: it makes a dollar item out of a pound item, where the
sourcing should make a dollar item out of a dollar shop.

**3. The floor was a kiosk, and is not any more.** Every seller rented the shop family, whose smallest unit is 45 square metres, so
a household-goods shop stood in a kiosk and carried a kiosk's stock. v750 gave retail its own family: 250, 500 and 750 square
metres, anchored on Dollar General's own report of a 7,500 square foot store, with rent following the metres. That change alone
took a 250 square metre shop from 8,450 to 46,945 dollars of takings in America and from -11,096 to -2,160 of profit. It did not
close the American gap: the shop still loses 4.6 per cent of its takings, and that remainder is items one and two, not the floor.

**4. The venture row's headline is generous by 6.5 per cent.** The venture row's reference revenue for an Egyptian retail trade is
501,859 pounds; the catalogue month at the same volume is 469,000. The two figures will be found side by side by anyone reading the
code, so: the reference row is a headline for the brief screen, the catalogue month is what a shop banks, and the gap is the
headline being generous. It is not an error in either and it must not be closed by moving one of them to meet the other.

## What the shop engine does now

- `shopMix()` and `shopMonthAtMix()` (v746): a month's units split across the catalogue's eight items in the catalogue's own
  proportions, each at its own price and cost, so the card can name what moved and a month that sells more of the cheap line has a
  different margin from one that sells more of the expensive line.
- `shopItemPriceLocal()` (v745): the catalogue's weighted item converted into each country's money.
- `shopItemsPerMonth()` (v744): items a month from a floor's square metres at this country's rate.
- v747: a row's own price is the price, to the piastre. v748: a catalogue cost is not overwritten by a niche's cost factor.
- v749: a shop's capacity is its floor. The lease decides, the stock order buys to that figure, the month sells it, and the screen
  reads the same number.
