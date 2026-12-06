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
    egy: { unit: 'cafe order', price: 142, basis: 'typical order at the Cairo and Alexandria specialty cafes the index names: 110, 120, 135, 142, 150, 165 and 175 EGP, at the median', date: '2026-10-27', source: 'EatNow, a specialty coffee in Cairo now costs EGP 95', url: 'https://geteatnow.app/blog/a-specialty-coffee-in-cairo-now-costs-egp-95', minutes: 2 },
  },
  /* v743 - THE RETAIL ROWS ARE THE WRONG POPULATION FOR THIS SHOP, AND THE CATALOGUE IS THE MODEL.
     The retail venture in ventureCatalog sells eight household consumables - laundry liquid, dishwashing liquid, paper towel, toilet
     tissue, hand soap, bin-bag rolls, storage containers, cleaning cloths - at USD 2026 prices from 0.45 to 1.70, weighted to a
     mean of 0.815 an item against a mean cost of 0.531, a 34.9 per cent gross margin over 10,305 items a month. The sourced
     basket rows below are a convenience basket's average ITEM, 4.22 in Britain and 3.66 in America: four to five times the price
     of the thing this shop actually sells. Wiring them would not source the shop's price, it would replace a coherent catalogue
     with a different trade's average - the specialty-cafe fault in a new dress. The rows stay as data marked wired:false, and the
     comment is here so nobody wires them later believing the shop was unsourced.
  /* v742 - THE RETAIL ROWS ARE NOT WIRED YET, AND THE MEASUREMENT IS WHY. Applying 4.22 as a shop's price while its item cost
     still came from the old formula took a British shop from -231 a month to -7,276 and an American one from 2,239 to -12,054:
     a price six times lower against a cost that had not moved is not a correction, it is half a pair. A unit row is a price AND
     the cost of the thing it sells, and retail's cost has no source yet. So the rows ship as data with wired:false, the month
     ignores them, and they go live with the cost basis in the same commit. */
  /* ONE ITEM ACROSS A SHOP COUNTER. Two countries have a published basket; the other two have none and are left out, so their
     retail price keeps the formula and says it is unsourced rather than wearing a figure nobody published.
     A BASKET IS NOT AN ITEM, SO THE ITEM IS THE BASKET DIVIDED BY ITS OWN COUNT, from the same report and the same year. */
  retail: {
    gbr: { wired: false, unit: 'item', price: 4.22, basis: 'average value of one item in a forecourt convenience basket: 13.09 spent on 3.1 items, excl fuel. The ACS Local Shop Report puts the same basket at 7.81 on 2.7 items, 2.89 an item, and the two disagree: the forecourt report is the 2026 edition and the row carries it rather than averaging the two. The minute is an ASSUMPTION: one minute at the till and the shelf for an item.', date: '2026', source: 'ACS Forecourt Report 2026 (Lumina CTP 2026)', url: 'https://cdn.mercury.emap.com/wp-content/uploads/sites/9/2026/10/', minutes: 1 },
    usa: { wired: false, unit: 'item', price: 3.66, basis: 'average value of one item in a convenience-store basket: 7.69 in 2025 over about 2.1 items a trip. The minute is an ASSUMPTION: one minute at the till and the shelf for an item.', date: '2026', source: 'NACS State of the Industry 2026, via Axiobench, updated 25 Nov 2026', url: 'https://axiobench.com/convenience-store-industry-statistics', minutes: 1 }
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
