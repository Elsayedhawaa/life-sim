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

export const ITEMS_PER_SQM_PER_DAY = {
  egy: { rate: ANCHOR.rate, basis: ANCHOR.basis, source: ANCHOR.source, date: '2026', sourced: true },
  /* v753 - THE AMERICAN RATE IS SOURCED. CoStar's retail benchmark, Q3 2023 to Q2 2024, puts a dollar store and a home goods
     store at 300 dollars of sales per square foot a year (the same table gives specialty retail 325). Dollar General's own annual
     report agrees from the other direction: about 40.6 billion of net sales across roughly 20,000 stores averaging 7,500 square
     feet is 271 dollars a square foot a year. 300 dollars a square foot a year is 3,229.17 a square metre a year, 269.10 a month,
     8.97 a day, which is 10.94 items a square metre a day at the catalogue's 82-cent item - 1.43 times the Egyptian anchor.
     https://www.slantcre.com/data/retail-benchmarks (compiling CoStar, Q3 2023 - Q2 2024)
     https://www.sec.gov/Archives/edgar/data/29534/000155837025003413/dg-20250131x10k.htm */
  usa: { rate: 300 * 10.7639 / 12 / SHOP_DAYS_PER_MONTH / 0.82, basis: 'CoStar retail benchmark Q3 2023-Q2 2024: a dollar store and a home goods store both take 300 dollars of sales per square foot a year (specialty retail 325). 3,229.17 a square metre a year, 269.10 a month, 8.97 a day, 10.94 items at the catalogue\'s 82-cent item. Cross-checked against Dollar General\'s 10-K: 40.6bn of sales over about 20,000 stores of 7,500 sq ft is 271 a square foot a year.', source: 'https://www.slantcre.com/data/retail-benchmarks', date: '2023-07 to 2024-06', sourced: true },
  gbr: { rate: ANCHOR.rate, basis: 'UNSOURCED: CoStar\'s UK retail index gives 61.92 pounds per occupied square foot in Q2 2026, and the published article does not say whether that is annual or quarterly - annual gives 2,497 pounds a month for a 45 square metre shop, quarterly gives 10,000 - so the figure is not used and the Egyptian anchor is carried instead.', source: 'https://retailtimes.co.uk/costar-group-uk-retailers-squeeze-more-sales-per-sq-ft-of-store-space-than-ever-before/', date: '2026', sourced: false },
  deu: { rate: ANCHOR.rate, basis: 'UNSOURCED: no published items or takings per square metre for a German shop was established, so the Egyptian anchor is carried and the row says so.', source: null, date: '2026', sourced: false }
};

export function itemsPerSqmPerDayFor(country) {
  const key = String(country || '').toLowerCase().trim();
  return ITEMS_PER_SQM_PER_DAY[key] || { rate: ANCHOR.rate, basis: 'UNSOURCED: no rate for this country at all, so the Egyptian anchor is carried and the row says so.', source: null, date: '2026', sourced: false };
}

/* Items a month from the floor. Null when there is no floor to read: a business with no premises has no shop volume. */
export function shopItemsPerMonth(areaM2, country) {
  const area = Number(areaM2);
  if (!(area > 0)) return null;
  const row = itemsPerSqmPerDayFor(country);
  return Math.round(area * row.rate * SHOP_DAYS_PER_MONTH);
}
