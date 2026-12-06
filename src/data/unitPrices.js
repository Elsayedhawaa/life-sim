/* WHAT ONE UNIT OF THE TRADE SELLS FOR, IN THE COUNTRY IT SELLS IN.
   The price a business starts at has been a fraction of a salary base, which is a number that happens to sit near a price
   rather than a price: a London cafe opened at 8.00 an order against a London counter price nearer five and a half, and a
   Cairo cafe at 42 EGP against a specialty coffee at 90 to 120. The rows below are the unit's own price, per country, each
   with the basis it was read on, the date, the source, and the minutes one person needs to deliver one unit - because a
   price is half of what a business can earn and the minutes are the other half.
   A COUNTRY WITH NO ROW IS UNKNOWN, NOT FILLED. Where a source covers one country and not another, the row is shipped and the
   other country is left out; the caller keeps the formula's price and says it is unsourced rather than printing a guess as if
   it were a fact. */
export const UNIT_PRICES = {
  /* A CAFE ORDER: one drink and one food item at the counter. */
  food: {
    gbr: { unit: 'cafe order', price: 5.5, basis: 'average transaction, drink plus food item: 4.50 to 6.50, at the midpoint', date: '2026', source: 'Whito, UK cafe marketing data', url: 'https://whito.co.uk/cafes/uk-cafe-marketing-data/', minutes: 2 },
    usa: { unit: 'cafe order', price: 7.81, basis: 'coffee shop ticket size 7.81 to 12.00, at the low end (the same source puts average spend per customer at 6.80)', date: '2026', source: 'Dojo Business, coffee shop average ticket', url: 'https://dojobusiness.com/blogs/news/coffee-shop-average-ticket', minutes: 2 }
  }
};

/* The row for a sector's unit in a country, or null where nobody has sourced one. */
export function unitPriceFor(sector, country) {
  const byCountry = UNIT_PRICES[String(sector || '')];
  if (!byCountry) return null;
  return byCountry[String(country || '').toLowerCase().trim()] || null;
}

/* Every unit price row carries the five things that make it a fact rather than a number. */
export function unitPriceRows() {
  const rows = [];
  for (const [sector, byCountry] of Object.entries(UNIT_PRICES)) {
    for (const [country, row] of Object.entries(byCountry)) rows.push({ sector, country, ...row });
  }
  return rows;
}
