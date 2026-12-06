/* WHAT ONE UNIT OF THE TRADE SELLS FOR, IN THE COUNTRY IT SELLS IN.
   The price a business starts at has been a fraction of a salary base, which is a number that happens to sit near a price
   rather than a price: a London cafe opened at 8.00 an order against a London counter price nearer five and a half, and a
   Cairo cafe at 42 EGP against a typical Cairo order nearer 142. The rows below are the unit's own price, per country, each
   with the basis it was read on, the date, the source, and the minutes one person needs to deliver one unit - because a
   price is half of what a business can earn and the minutes are the other half.
   A COUNTRY WITH NO ROW IS UNKNOWN, NOT FILLED. Where a source covers one country and not another, the row is shipped and the
   other country is left out; the caller keeps the formula's price and says it is unsourced rather than printing a guess as if
   it were a fact. */
export const UNIT_PRICES = {
  /* A CAFE ORDER: one drink and one food item at the counter. */
  food: {
    gbr: { unit: 'cafe order', price: 5.5, basis: 'average transaction, drink plus food item: 4.50 to 6.50, at the midpoint', date: '2026', source: 'Whito, UK cafe marketing data', url: 'https://whito.co.uk/cafes/uk-cafe-marketing-data/', minutes: 2 },
    usa: { unit: 'cafe order', price: 8.47, basis: 'average ticket at an independent coffee shop, 8.47 in 2026 against 7.82 the year before (a single stated figure; Dojo\'s band of 7.81 to 12.00 brackets it and its 6.80 average spend sits below it)', date: '2026-08-12', source: 'Roastworthy, coffee shop statistics 2026, citing the joe.coffee network of 64,697 independent shops', url: 'https://roastworthy.coffee/coffee-shop-statistics/', minutes: 2 },
    egy: { unit: 'cafe order', price: 142, basis: 'typical order at the Cairo and Alexandria specialty cafes the index names: 110, 120, 135, 142, 150, 165 and 175 EGP, at the median', date: '2026-10-27', source: 'EatNow, a specialty coffee in Cairo now costs EGP 95', url: 'https://geteatnow.app/blog/a-specialty-coffee-in-cairo-now-costs-egp-95', minutes: 2 }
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
