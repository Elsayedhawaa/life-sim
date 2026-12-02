/* v501 THE ONLINE CHANNEL OF A SUPERMARKET: an ordering app and a delivery round, priced from dated Egyptian sources.
   Every figure carries its source. Where a figure is a design choice or an extrapolation, it says "modelled" and the
   card prints that word beside the number it feeds. */

/* Egypt's share of grocery demand that is bought online. Redseer, 7 Oct 2026: online is about 2% of Egyptian grocery
   demand in 2025 (UAE 12%, KSA 5%), and online grocery across the three markets grows at a 28% compound rate.
   MODELLED: the 28% is a three-country figure, applied here to Egypt's 2025 share, and stopped at 12%, the UAE share in
   the same report, which is the highest the source shows. */
export const ONLINE_SHARE = {
  base: 0.02, baseYear: 2025, growth: 0.28, cap: 0.12,
  source: 'Redseer, MENA Online Grocery Market 2026, 7 Oct 2026',
  url: 'https://redseer.com/digests/mena-online-grocery-market-2026/',
  date: '2026-10-07'
};

/* The share of one order that arrives complete, for the supermarkets' own apps in a 500-order study of Greater Cairo:
   Gourmet 98%, Oscar 94%, Seoudi 92%, Spinneys 90%. The median of the four is 93%. */
export const ONLINE_ACCURACY = {
  value: 0.93, rows: 'Gourmet 98%, Oscar 94%, Seoudi 92%, Spinneys 90%',
  source: 'The Consultants MEA, Online Grocery Delivery in Greater Cairo, 2026 Platform Study, 23 Nov 2026',
  url: 'https://theconsultantsmea.com/insights/online-grocery-delivery-greater-cairo-2026', date: '2026-11-23'
};

/* An average order: EGP 350-500 for Egyptian quick commerce, as reported in a unit-economics model (7 Jul 2026). The
   midpoint is used, so it is MODELLED to a supermarket's own basket. */
export const ONLINE_BASKET = {
  low: 350, high: 500, value: 425,
  source: 'Mohammed Badawy, Breadfast unit economics, 7 Jul 2026',
  url: 'https://moh-badawy.com/breadfast-unit-economics-household-model/', date: '2026-07-07'
};

/* The ordering app. Cairo agency Raslans lists three store-app packages (2026-2027, page dated Aug 2026): 120,000 with
   10-20 products, 180,000 with 50-100 products, 250,000 with unlimited products and ERP integration, maintenance of 3,
   6 and 12 months included, and maintenance from 5,000 a month after. A supermarket carries thousands of lines, so only
   the unlimited package can list its range; the other two are refused for that reason, not hidden. NOSAIT (9 Nov 2026)
   puts a store app at 80,000-200,000 and a delivery platform at 200,000 and up, so 250,000 is the top of the market range
   for a store and the entry for a platform. */
export const ONLINE_APP = {
  tiers: [
    { id: 'starter', label: 'Starter app, 10-20 products', cost: 120000, products: '10-20', prepaidMonths: 3, fits: false },
    { id: 'standard', label: 'Standard app, 50-100 products', cost: 180000, products: '50-100', prepaidMonths: 6, fits: false },
    { id: 'full', label: 'Full app, unlimited products and ERP link', cost: 250000, products: 'unlimited', prepaidMonths: 12, fits: true }
  ],
  maintenanceMonthly: 5000,
  source: 'Raslans, store app prices in Cairo, Aug 2026',
  url: 'https://raslans.net/pages/blog/mobile-app-development-price-cairo', date: '2026-08-23',
  cross: 'NOSAIT, mobile app cost in Egypt 2026, 9 Nov 2026: store app 80,000-200,000, delivery platform 200,000+ (https://nosait.com/blog/mobile-app-cost-egypt-2026)'
};

/* The courier. Top Delivery publishes 40 EGP an hour for its couriers (6 Nov 2026): eight hours, twenty-six days a month
   is 8,320. A job advert in Cairo the same autumn offers 8,000 a month (naqrajobs, 21 Sep 2026), so the two agree.
   MODELLED: a courier makes two orders an hour. That sits between the 15 and 40 minute trips the same Top Delivery page
   uses as examples, and it makes 20 EGP an order, inside the 15-25 EGP per order the page shows. */
export const ONLINE_COURIER = {
  hourly: 40, hoursPerDay: 8, daysPerMonth: 26,
  monthly: 40 * 8 * 26,
  ordersPerHour: 2,
  ordersPerMonth: 2 * 8 * 26,
  source: 'Top Delivery, courier pay in Egypt, 6 Nov 2026', url: 'https://topdeliveryeg.com/delivery-courier-salary/', date: '2026-11-06',
  advert: 'https://naqrajobs.com/jobs/eg/eg-cairo/delivery-courier-driver/153904/ (21 Sep 2026, 8,000 a month)'
};

/* A courier's motorbike: the eight prices in Instadriv's list of cheap motorcycles (5 Sep 2026): 35,500, 36,900, 37,900,
   38,500, 40,999, 41,500, 42,900, 49,500. The median is 39,750. Fuel and upkeep have no dated figure, so none is charged
   and the card says so. */
export const ONLINE_BIKE = {
  prices: [35500, 36900, 37900, 38500, 40999, 41500, 42900, 49500],
  value: 39750,
  source: 'Instadriv, cheapest motorcycles in the Egyptian market, 5 Sep 2026',
  url: 'https://eg.instadriv.com/ar/news/%D8%A7%D9%84%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A/%D8%A3%D8%B3%D8%B9%D8%A7%D8%B1-%D8%A3%D8%B1%D8%AE%D8%B5-%D9%85%D9%88%D8%AA%D9%88%D8%B3%D9%8A%D9%83%D9%84%D8%A7%D8%AA-%D9%81%D9%8A-%D8%A7%D9%84%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A-2026-3234',
  date: '2026-09-05'
};

/* What the customer pays to have it brought: 20-45 EGP a delivery on the apps (hakawi360, 23 Oct 2026). The midpoint,
   32.50, is used, so it is MODELLED. */
export const ONLINE_FEE = {
  low: 20, high: 45, value: 32.5,
  source: 'Hakawi360, what delivery costs in Egypt, 23 Oct 2026',
  url: 'https://hakawi360.com/news/%D8%A3%D9%83%D9%84-%D9%82%D8%B1%D9%8A%D8%A8-%D9%85%D9%86%D9%8A-%D9%83%D9%8A%D9%81-%D8%BA%D9%8A%D9%91%D8%B1%D8%AA-%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%D8%A7%D8%AA-%D8%A7%D9%84%D8%AA%D9%88%D8%B5%D9%8A%D9%84-%D8%B3%D9%81%D8%B1%D8%A9-%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A%D9%8A%D9%86-%D9%88%D9%83%D9%85-%D8%AA%D9%83%D9%84%D9%81%D9%83-%D8%B7%D9%84%D8%A8%D8%A7%D8%AA-%D8%A7%D9%84%D8%AF%D9%84%D9%8A%D9%81%D8%B1%D9%8A-%D8%B4%D9%87%D8%B1%D9%8A%D8%A7%D9%8B%D8%9F',
  date: '2026-10-23'
};

/* The online share in a year. Before 2025 there is no source, so there is no share. */
export function onlineShareFor(year) {
  const y = Number(year) || 0;
  if (y < ONLINE_SHARE.baseYear) return null;
  return Math.min(ONLINE_SHARE.cap, ONLINE_SHARE.base * Math.pow(1 + ONLINE_SHARE.growth, y - ONLINE_SHARE.baseYear));
}

/* One month of the online channel, in 2026 money scaled by `f`. Pure: the card and the settlement both call it, so the
   projection and the money are one calculation. `marginPct` is the floor's own pre-rent operating margin. */
export function onlineMonth({ turnoverMonthly, marginPct, year, f = 1, couriersOwned = 0, monthsLive = 0, bikesAffordable = Infinity }) {
  const share = onlineShareFor(year);
  if (share == null) return null;
  const turnover = Math.max(0, Number(turnoverMonthly) || 0) * share * ONLINE_ACCURACY.value;
  const basket = ONLINE_BASKET.value * f;
  let orders = basket > 0 ? turnover / basket : 0;
  let needed = orders > 0 ? Math.ceil(orders / ONLINE_COURIER.ordersPerMonth) : 0;
  const owned = Math.max(0, couriersOwned);
  const buy = Math.min(Math.max(0, needed - owned), Math.max(0, bikesAffordable));
  const couriers = owned + buy;
  const capped = needed > couriers;
  if (capped) orders = couriers * ONLINE_COURIER.ordersPerMonth;
  const served = basket * orders;
  const gross = served * (Number(marginPct) || 0);
  const fees = orders * ONLINE_FEE.value * f;
  const courierCost = couriers * ONLINE_COURIER.monthly * f;
  const maintenance = monthsLive >= ONLINE_APP.tiers[2].prepaidMonths ? ONLINE_APP.maintenanceMonthly * f : 0;
  return {
    share, turnover: served, orders: Math.round(orders), couriers, couriersNeeded: needed, bikesToBuy: buy, bikeCost: buy * ONLINE_BIKE.value * f,
    capped, gross, fees, courierCost, maintenance, net: gross + fees - courierCost - maintenance
  };
}
