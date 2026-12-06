/* HOW MANY ITEMS A SHOP ACTUALLY SELLS, FROM THE FLOOR IT OCCUPIES.
   The retail month used a single country `scale` multiplier that moved price and volume together, so an American shop was twenty
   times an Egyptian one and its item price came out sixteen times higher in real terms. Neither is a measurement: one number was
   doing two jobs. This file owns the volume and nothing else. Items a month = floor area x the country's items per square metre
   per day x 30, and the price is a separate object that never reads this file.
   THE ANCHOR IS EGYPT AND IT IS DEFENSIBLE. The retail venture catalogue reproduces the trade's own reference month - 10,305 items
   over 45 square metres - which is 344 items a day, or 7.6 items per square metre a day. That is a small shop, not a warehouse.
   A COUNTRY WITH NO RATE IS UNSOURCED AND SAYS SO. CoStar's UK index puts shop sales per occupied square foot at 61.92 pounds in
   Q2 2026, and the published article does not say whether that figure is annual or quarterly: annual makes a 45 square metre shop
   2,497 pounds a month and quarterly makes it 10,000, and the two cannot both be right. It is therefore not used, and the UK row
   carries the Egyptian rate labelled unsourced rather than a reading chosen because it fitted.
   https://retailtimes.co.uk/costar-group-uk-retailers-squeeze-more-sales-per-sq-ft-of-store-space-than-ever-before/ */

export const SHOP_DAYS_PER_MONTH = 30;

/* The ceiling the sanity test holds every country to: a 45 square metre shop selling more than this many items a day is not a
   shop, it is a warehouse with a door, whatever the arithmetic says. */
export const SHOP_ITEMS_PER_DAY_CEILING = 3000;

const ANCHOR = { rate: 10305 / 45 / SHOP_DAYS_PER_MONTH, basis: 'the retail venture catalogue: 10,305 items a month over 45 square metres over 30 days, 7.6 items a square metre a day', source: 'the trade\'s own reference month, which the catalogue reproduces', date: '2026' };

/* v764 - THE THREE KINDS OF ROW, NAMED. 'sourced' is the country's own published rate. 'estimated' is built from a named
   source but is not that country's own measured rate, and it is what Britain is. 'unsourced' is no rate at all, and the anchor
   stands in. The word a player reads is "an estimate", never "modelled": modelled is our trade, not their world. */
export const ITEMS_PER_SQM_PER_DAY = {
  egy: { rate: ANCHOR.rate, basis: ANCHOR.basis, source: ANCHOR.source, date: '2026', sourced: true, kind: 'sourced' },
  /* v753 - THE AMERICAN RATE IS SOURCED. CoStar's retail benchmark, Q3 2023 to Q2 2024, puts a dollar store and a home goods
     store at 300 dollars of sales per square foot a year (the same table gives specialty retail 325). Dollar General's own annual
     report agrees from the other direction: about 40.6 billion of net sales across roughly 20,000 stores averaging 7,500 square
     feet is 271 dollars a square foot a year. 300 dollars a square foot a year is 3,229.17 a square metre a year, 269.10 a month,
     8.97 a day, which is 10.94 items a square metre a day at the catalogue's 82-cent item - 1.43 times the Egyptian anchor.
     https://www.slantcre.com/data/retail-benchmarks (compiling CoStar, Q3 2023 - Q2 2024)
     https://www.sec.gov/Archives/edgar/data/29534/000155837025003413/dg-20250131x10k.htm */
  usa: { rate: 300 * 10.7639 / 12 / SHOP_DAYS_PER_MONTH / 0.82, basis: 'CoStar retail benchmark Q3 2023-Q2 2024: a dollar store and a home goods store both take 300 dollars of sales per square foot a year (specialty retail 325). 3,229.17 a square metre a year, 269.10 a month, 8.97 a day, 10.94 items at the catalogue\'s 82-cent item. Cross-checked against Dollar General\'s 10-K: 40.6bn of sales over about 20,000 stores of 7,500 sq ft is 271 a square foot a year.', source: 'https://www.slantcre.com/data/retail-benchmarks', date: '2023-07 to 2024-06', sourced: true, kind: 'sourced' },
  /* v755 - BRITAIN IS AN ESTIMATE, NOT SOURCED, AND THE WORD IS THE POINT. One publisher, two trades: B&M's Annual Report 2025
     gives 5.6bn of Group revenue against about 21,500 thousand square feet of average retail selling space, which is 261 pounds
     a square foot a year, and gives its Heron arm separately at 546m across stores averaging 3,000 square feet, which is 607.
     The small-format figure is frozen food at our shop's size; the group figure is household goods at four times it. They cannot
     both describe a 250 square metre household-goods shop, so the row takes the conservative end and says it is an estimate rather than a
     sourced rate, because a labelled estimate is honest and a pick is not. Bracket: 261 to 607 pounds a square foot a year.
     https://www.bandmretail.com/~/media/Files/B/Bmstores-Corp/documents/investors/company-meetings/agm/2025/bm-ar-and-accounts-2025.pdf */
  /* v763 - AN ESTIMATE, AND IT CONVERGES BY ITS OWN FLAG. v762 closed Britain on the rule that an estimate cannot decide whether a
     country's shop exists; measured, the month Britain kept was worse - 7,540 items for 4,826 of takings against a 6,000 rent, a loss
     of 14,691 a month. The old British month priced an item at 64 pence where America's old month priced one at 46 dollars, which is
     why it bled. So the row converges on its own named flag rather than on the general rule, and the next country inherits nothing
     until its own row says so. 261 is a frozen-food store of Heron's size and 607 is a household-goods group four times our floor -
     one publisher, two trades, neither of them ours; the conservative end is taken and labelled an estimate. v764: the tag a
     player reads is "An estimate:", and the three kinds are named above ITEMS_PER_SQM_PER_DAY. */
  /* v826 - EGYPT, ASSUMED AND MARKED ASSUMED. No Egyptian sales-per-square-metre figure was readable: the USDA FAS Retail
     Foods Annual for Egypt (Cairo post, EG2024-0024, 2 October 2024) gives the market's shape - small local grocers over 13bn
     USD and about 60 per cent of it - and no rate. So the row is derived from the two European measures this file already
     carries: Britain's estimate at 12.03 items a square metre a day (B&M's filed 261 pounds a square foot a year) and
     Germany's sourced 12.98 (HDE's 591.4bn over 124.8 million square metres). Egypt's neighbourhood shop is a smaller-basket,
     more frequent top-up format, so the row takes the lower end of that pair rounded down: 10 items a square metre a day.
     ASSUMED, NOT SOURCED, and it says so to the player. It answers this file's own objection to the big floor because the
     volume is per square metre rather than flat. */
  egy: { rate: 10, converge: true, basis: 'An assumed figure: 10 items a square metre a day, the lower end of the file\'s own British estimate (12.03) and German sourced rate (12.98) rounded down for Egypt\'s smaller basket. No Egyptian sales-per-square-metre figure was readable; USDA FAS EG2024-0024 carries none.', source: null, date: '2026', sourced: false, kind: 'assumed' },
  gbr: { rate: 261 * 10.7639 / 365 / 0.64, converge: true, basis: 'An estimate: B&M Annual Report 2025, 261 pounds of sales a square foot a year - the conservative end of one publisher\'s own range, 261 to 607 (the group average of 5.6bn over about 21,500 thousand square feet, against Heron\'s 546m across stores averaging 3,000 square feet). 2,809.37 a square metre a year, 7.70 a day, 12.03 items at the catalogue\'s 64-penny item. Not a measured British rate.', source: 'https://www.bandmretail.com/~/media/Files/B/Bmstores-Corp/documents/investors/company-meetings/agm/2025/bm-ar-and-accounts-2025.pdf', date: 'FY25, 52 weeks to 29 March 2025', sourced: false, kind: 'estimated' },
  /* v756 - GERMANY IS SOURCED, TWO ROUTES. Route one: HDE's own sales-area series puts Germany's retail sales area at 124.8
     million square metres in 2025, and HDE's turnover series puts in-store retail at 591.4 billion euros the same year - 4,739
     euros a square metre a year. Route two: Action, the variety chain whose largest market is Germany, publishes net sales per
     square metre in its own investor presentation at about 5,540 euros. 4,739 is 394.90 a square metre a month, 12.98 a day,
     17.31 items at the catalogue's 75-cent item. The conservative route is taken and the other is named beside it.
     https://einzelhandel.de/presse/zahlenfaktengrafiken/739-branchenstatistik/5067-entwicklung-der-verkaufsflaeche
     https://www.handelsdaten.de/deutschsprachiger-einzelhandel/umsatz-einzelhandel-deutschland-zeitreihe-2015-2025
     https://www.3i.com/media/0hkffvm0/2026-action-cms-presentation_vfinal.pdf */
  deu: { rate: 591.4e9 / 124.8e6 / 365 / 0.75, basis: 'HDE 2025: 591.4bn of in-store retail turnover over 124.8 million square metres of sales area - 4,738.78 euros a square metre a year, 394.90 a month, 12.98 a day, 17.31 items at the catalogue\'s 75-cent item. Cross-checked against Action\'s own net sales per square metre, about 5,540 (3i Action Capital Markets Seminar, 26 March 2026); the conservative route is taken.', source: 'https://www.handelsdaten.de/deutschsprachiger-einzelhandel/umsatz-einzelhandel-deutschland-zeitreihe-2015-2025', date: '2025', sourced: true, kind: 'sourced' },
};

export function itemsPerSqmPerDayFor(country) {
  const key = String(country || '').toLowerCase().trim();
  return ITEMS_PER_SQM_PER_DAY[key] || { rate: ANCHOR.rate, basis: 'UNSOURCED: no rate for this country at all, so the Egyptian anchor is carried and the row says so.', source: null, date: '2026', sourced: false, kind: 'unsourced' };
}

/* Items a month from the floor. Null when there is no floor to read: a business with no premises has no shop volume. */
export function shopItemsPerMonth(areaM2, country) {
  const area = Number(areaM2);
  if (!(area > 0)) return null;
  const row = itemsPerSqmPerDayFor(country);
  return Math.round(area * row.rate * SHOP_DAYS_PER_MONTH);
}
