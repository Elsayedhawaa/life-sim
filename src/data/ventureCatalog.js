import { priceFactor } from './economy.js';
import { COUNTRIES, unknownCountryStrict } from './countries.js';

/* v656 - TURNOVER PER FULL-TIME HEAD IS A MEASURED FIGURE, NOT A SHARE FED BACK TO ITSELF.
   The shop's demand was sized off the venture's own monthlyRev, which no source supports: a two-person roastery in
   Manchester traded 28,016 GBP a month, about 168,000 GBP a year per employee, against a trade whose filed accounts
   put turnover per employee at a median of 37,333 GBP. This is the figure the month is sized to instead.
   Source: Companies House filed accounts aggregated by SIC 56102 (unlicensed restaurants and cafes), 689 companies
   stating turnover and employees, turnover per employee lower quartile 25,924, median 37,333, upper quartile 44,823
   GBP: https://compdex.ai/sector/56102, read 4 December 2026.
   The filed figure is a HEADCOUNT measure, part-time staff included, and this game's heads are full-time rota slots.
   ONS BRES puts the part-time share of employee jobs in accommodation and food services at 58%, so a head is 0.729
   of a full-time equivalent (0.42 full-time + 0.58 x 20/37.5 hours): the median becomes 51,211 GBP per full-time
   head. The other countries are that figure converted at the game's own 2026 rate and scaled by its own relative
   wage level, because what a head turns over follows what a head is paid. Egypt is a SCALED ESTIMATE: no Egyptian
   turnover-per-head figure could be reached (CAPMAS publishes the 2022/2023 economic census with the restaurant and
   cafe activity, but only establishments and employees, no turnover), so it is the UK figure scaled, and it is
   labelled as an estimate rather than a measurement.
   Cross-check, not the anchor: the game's own UK wage per head (24,564 GBP a year) divided by the sourced 33.7%
   staff share gives 72,890 GBP, which is not a measurement of turnover at all - it is the share fed back to itself -
   and it lands above the filed upper quartile even after the part-time adjustment, so it is only asserted as a
   cross-check in the test. The ONS 33.7% staff share reads high against one shop because it covers every firm in
   the class, including owner-operators who draw no wage.
   WHAT THE ANCHOR MEANS: it is what a fully staffed shop of that many heads books at 45 m2 (the neutral unit of the
   frontage factor) in a median district, with the roles and marketing an average shop already has in its filed turnover.
   Nothing stacks on it for having those. Quality, condition, marketing and a district above the median lift a shop
   above it, and the lift stops at the ceiling below. */
export const TURNOVER_PER_FTE_HEAD_2026 = { gbr: 51211, usa: 91325, egy: 267421, tur: 802265, jpn: 6462646 };
/* The same figure in the year being played: the anchor is 2026 money, and the game's own price index carries it back. */
export function turnoverPerHeadYear(country, year = 2026) {
  /* Phase 6: an unknown code is not the USA. A known country with no row
     keeps the modelled USA base (register: turnover-per-head:fallback) so
     Phase 1-5 numbers do not move without evidence. */
  if (!COUNTRIES[country] && unknownCountryStrict()) {
    throw new Error(`turnoverPerHeadYear: unknown country code "${country}".`);
  }
  const base = TURNOVER_PER_FTE_HEAD_2026[country] ?? TURNOVER_PER_FTE_HEAD_2026.usa;
  const idx = Number(priceFactor(country, Number(year) || 2026));
  const f = Number.isFinite(idx) && idx > 0 ? idx : 1;
  return base * f;
}
/* THE CEILING: no shop reads above it however well it is run. The UK has a filed upper quartile (44,823 against the
   37,333 median, the same compdex.ai page, a ratio of 1.2006), so the UK ceiling is that sourced ratio. Every other
   country (usa, egy, tur, jpn) has no filed upper quartile, so its ceiling is 1.2 times the anchor, an ASSUMPTION
   borrowed from the UK ratio and labelled as one. */
export const ANCHOR_CEILING = { gbr: { ratio: 44823 / 37333, source: 'Companies House filed accounts, SIC 56102, upper quartile over median turnover per employee: https://compdex.ai/sector/56102, read 4 December 2026' } };
export const ANCHOR_CEILING_DEFAULT = { ratio: 1.2, basis: 'ASSUMPTION: no filed upper quartile for this country, so the ceiling is 1.2 times the anchor, the UK ratio rounded.' };
export function anchorCeilingRatio(country) { return (ANCHOR_CEILING[country] || ANCHOR_CEILING_DEFAULT).ratio; }
/* v663 - THE ROTA THE ANCHOR IS MEASURED AT, NOT THE ROTA THE PLAYER HAS HIRED. A door does not get busier because the
   owner put more people behind the counter: the shop's turnover is its demand (district, size, frontage, product), and the
   rota only sets what the shop can hand over. The filed figure is turnover per full-time head in a fully staffed shop, so
   the shop's level is that figure at the trade's normal rota for a 45 m2 unit, read here, and a bigger rota raises wages
   without raising takings. These headcounts are a JUDGMENT: no source gives a heads-per-square-metre ratio for these
   trades, and the filed accounts give turnover per head, not a rota. They are the headcounts the catalogue's own item
   load already asks of a 45 m2 shop. */
/* v664 - THE ANCHOR IS A FOOTFALL FIGURE, SO IT BELONGS TO THE FOOTFALL TRADES. The filed turnover per head this patch reads
   (Companies House SIC 56102) is what a shop on a street books per head; a law practice's, a clinic's and a gym's demand is
   their own catchment of clients, and their service side is their own per-head load (a GP books about 580 consultations, a
   lawyer his own caseload), which the engine already carries. Applying a cafe's turnover per head and a cafe's 3,460 items
   to them hired a law firm eight heads instead of nine and a gym four instead of nine, and moved both margins. RULING (parent,
   4 Dec 2026): one rule for every trade, market side against service side, with each trade's own basis. So the anchor and the
   reference rota apply to the trades whose demand is people walking past, and no other. */
export const FOOTFALL_TRADES = new Set(['cafe', 'roastery_chain', 'bakery', 'restaurant', 'salon', 'retail', 'retail_shop']); /* retail_shop is a shop with a door; its anchor is the floor/rota basis, not a catchment fallback */
export const REFERENCE_ROTA = { cafe: 8, roastery_chain: 8, bakery: 6, restaurant: 12, salon: 5, gym: 4, retail: 4, retail_shop: 4, software_studio: 6 };
export const REFERENCE_ROTA_AREA = 45;
/* v663 - THE ROTA SCALES WITH THE FLOOR. The reference rota is the trade's normal headcount at 45 m2, the neutral unit of
   the frontage factor, so a unit of another size reads that headcount in proportion to its area: a 22 m2 cafe is a
   4-head shop, a 90 m2 one is 16. A JUDGMENT, and the only shape available: no source gives heads per square metre. */
/* v782 - TWO CAPACITIES, AND THE FLOOR IS ONE OF THEM. Parent ruling, 6 Dec 2026: "The floor sets the ceiling: sales per
   square metre per year from the sourced figure, times the area ... The crew sets what is actually served: throughput per
   head times the heads it has, owner included ... Takings are the lower of the two, and the difference is recorded with its
   reason."
   RENT IS SOURCED PER SQUARE METRE, in local money per month, with its source and year:
     EGYPT   1,600 EGP/m2/month in 2025, up from 700 in 2021 - Sherine Badr, head of operations, Safelz real estate
             consultancy, reported by Masrawy 14 Oct 2025. Average commercial rent, Greater Cairo.
     BRITAIN 24.94 GBP/m2/month (27.77 GBP/sq ft/year), average high street headline rent over the four quarters to Q3 2024,
             PMA top rents mid-2024 27.80 - Savills, Shopping Centre and High Street Spotlight Q3 2024.
     USA     253.8 USD/m2/month (283 USD/sq ft/year), average Manhattan retail asking rent H1 2025 - REBNY Research,
             Manhattan Retail Report H1 2025. MARKED: prime asking across Manhattan, not a district shop; it is the only
             readable United States figure found, and its implied door is cross-checked against the reported tenant sales
             band in the comment below.
   THE BAND IS SOURCED: real retail carries occupancy cost at 8 to 15 per cent of sales and struggles above 20 (parent,
   6 Dec 2026). The midpoint, 12 per cent, is the share the ceiling is implied from, so rent over the CEILING sits inside the
   band by construction. Rent over what the shop actually TAKES can be worse when it is understaffed, and that is the
   player's to fix by hiring, not a fault in the model.
   THE CEILING IS IMPLIED, NOT SOURCED: rent per m2 divided by the band's share. The one readable cross-check is the United
   States, where tenants report 451 to 733 USD per sq ft a year (Tanger and Simon tenant data, published by Shopify, 2026)
   against a Manhattan asking rent that implies far more; the asking figure is prime, and the note stays with the number. */
export const SHOP_RENT_PER_M2_V782 = {
  egy: { monthlyLocal: 1600, year: 2025, currency: 'EGP', source: 'Safelz via Masrawy, 14 Oct 2025: average Greater Cairo commercial rent per m2 per month, 1,600 in 2025 against 700 in 2021' },
  gbr: { monthlyLocal: 24.94, year: 2024, currency: 'GBP', source: 'Savills Shopping Centre and High Street Spotlight Q3 2024: average high street headline rent 27.77 GBP per sq ft a year (PMA top rents mid-2024: 27.80)' },
  usa: { monthlyLocal: 253.8, year: 2025, currency: 'USD', source: 'REBNY Manhattan Retail Report H1 2025: average Manhattan retail asking rent 283 USD per sq ft a year - PRIME ASKING, not a district shop; marked' },
};
export const SHOP_OCCUPANCY_BAND_V782 = { low: 0.08, high: 0.15, mid: 0.12, source: 'real retail occupancy cost 8-15 per cent of sales, struggling above 20 (parent, 6 Dec 2026); 12 per cent midpoint' };
/* the ceiling a shop of this floor can take in a month, implied from the sourced rent and the sourced band */
export function shopCeilingPerM2MonthV782(country) {
  const row = SHOP_RENT_PER_M2_V782[String(country || '')];
  if (!row || !(row.monthlyLocal > 0)) return null;
  return row.monthlyLocal / SHOP_OCCUPANCY_BAND_V782.mid;
}
/* v783 - THE CEILING IS A MEASUREMENT WHERE ONE EXISTS, AND THE SERVED FIGURE IS DERIVED FROM IT. Parent ruling, 6 Dec 2026:
   the ceiling comes from sourced retail sales per square metre per year, directly, per country; rent over it is a diagnostic,
   never an input. v782 derived the ceiling from rent / 0.12 for every country, which made the band an input.
   SALES PER SQUARE METRE PER YEAR, measured:
     USA 6,372 USD/m2/year - the midpoint of 451 to 733 USD per square foot a year, tenant sales reported by Tanger and Simon
         Property Group, published by Shopify 2026. OUTLET AND MALL TENANT DATA: it is NOT the market the Manhattan prime
         asking rent (283 USD/sq ft/year, REBNY H1 2025) was measured in, so rent over this ceiling is a MISMATCH to report, not
         a ratio to tune.
   Egypt and Britain: no readable sales per square metre was found (ONS FOI "revenue per employee by sector" returned no
   figures; no Cairo source). Those countries keep the IMPLIED ceiling of v782, rent / band, and are labelled IMPLIED.
   THE SERVED FIGURE per head is derived from the ceiling: ceiling per m2 x 45 m2 (the area the reference month is priced at) / the reference crew. The reference
   crew is the model's own assumption (launchOpeningRoster at the reference floor) and is labelled one: it is NOT a sourced sales
   per employee figure, none was read for any country. If one is found it replaces this derivation in its own commit. */
/* v822 - WHAT ONE HEAD CAN SERVE IN A MONTH, PER TRADE, WITH THE CITATION BESIDE IT. The engine's figure has always been an
   arithmetic one: 173 paid hours (10,380 minutes) over the minutes an item takes, so a five-minute membership is 2,076 a head
   and a two-minute book is 5,190. That is a COUNTER throughput and it is right for a cafe; it is wrong wherever the trade's
   unit is not a counter transaction but a customer held for a month or a professional's own book of clients.
   MEASURED, before this table: the Egyptian gym served 1,236 memberships on nine heads, 138 a head, and at the exchange-rate
   basis earned 75.7 per cent against a real 20 to 30; the salon's stylists were allowed 173 cuts a head; a bookseller 5,190
   books.
   SOURCED figures, with what each one actually says:
     gym: staff to member 1:50 to 1:100 fully staffed, 1:100 to 1:200 hybrid, 1:200+ 24/7 access-only, boutique 1:20 to 1:50.
          VERVE Pulse gym metrics glossary, https://vervepulse.io/gym-metrics-glossary, read 6 December 2026. A small shop
          with a counter is the hybrid case, so 100 memberships a head is the MIDPOINT of that band and is named as such.
     salon: "the average stylist services 100 clients per month", average ticket 67 dollars, 8 visits a year. SalonOps,
          https://salonops.com/the-truth-behind-the-numbers/, read 6 December 2026. BusinessDojo's 8 to 12 clients a chair a
          day, https://dojobusiness.com/blogs/news/hair-salon-revenue-per-chair, agrees at 8 x 26 = 208 for a six-day chair
          and 12 x 26 = 312 for a full book, so 100 is the conservative end and is kept.
     bookstore: DERIVED, not read as a bookseller figure. U.S. Census SUSB 2022 retail trade, 30,808 USD of sales a head a
          month (already the v798 row) over the catalogue's average cover of about 19 USD = 1,600 books a head. Named derived
          because the division is mine.
   Every other trade keeps the counter arithmetic, and the cafe in particular keeps it: its 3,460 items a head is the TPLH
   figure the counter cap was built on and nothing here beats it. */
export const SERVES_PER_HEAD_MONTH_V822 = {
  gym: { units: 100, unit: 'memberships', basis: 'midpoint of the 1:100 to 1:200 hybrid staff-to-member band', source: 'VERVE Pulse gym metrics glossary, https://vervepulse.io/gym-metrics-glossary', year: 2026, kind: 'sourced' },
  salon: { units: 100, unit: 'clients', basis: 'an average stylist services about 100 clients a month at an average ticket of 67 dollars', source: 'SalonOps, https://salonops.com/the-truth-behind-the-numbers/', year: 2019, kind: 'sourced' },
  bookstore: { units: 1600, unit: 'books', basis: 'SUSB retail 30,808 USD of sales a head a month over the catalogue average cover of about 19 USD', source: 'U.S. Census SUSB 2022 (the v798 row), divided by the catalogue ticket', year: 2022, kind: 'derived' },
};
export function servesPerHeadMonthV822(trade) {
  const row = SERVES_PER_HEAD_MONTH_V822[String(trade || '')];
  return row && row.units > 0 ? row : null;
}
/* v798 - WHAT ONE HEAD SERVES, SOURCED. v783 derived the served figure from the ceiling and a JUDGED reference crew and said so
   in its own comment ("it is NOT a sourced sales per employee figure, none was read for any country. If one is found it
   replaces this derivation in its own commit"). This is that figure for the United States.
   U.S. Census Bureau, Statistics of U.S. Businesses (SUSB) 2022, us_state_naics_detailedsizes_2022, United States totals,
   NAICS 44-45 Retail Trade, enterprise employment size under 20: 915.1 billion USD of receipts over 2,475,311 employees =
   369,697 USD of sales per employee a year, 30,808 a month. The same table's annual payroll over employment is 35,256 USD a
   year for that band (36,685 all firms), which is 2,938 and 3,057 USD a month against the model's 3,061 a head - the wage the
   model charges is confirmed by the source that replaces the capacity beside it. The band is the conservative one: SUSB counts
   every employee, part-timers included, so sales per full-time head is higher, not lower.
   Every other country keeps v783's IMPLIED derivation (ceiling over the reference crew), labelled, until a readable sales per
   employee is found for it. No figure is invented for a country that has none. */
export const SHOP_SALES_PER_EMPLOYEE_V798 = {
  usa: { annualUsd: 369697, year: 2022, currency: 'USD', basis: 'firms under 20 employees: 915.1bn USD receipts / 2,475,311 employees', source: 'U.S. Census Bureau, Statistics of U.S. Businesses (SUSB) 2022, us_state_naics_detailedsizes_2022, NAICS 44-45 Retail Trade, United States; payroll per employee 35,256 USD a year in the same band' },
};
/* the sourced sales one head serves in a year, in USD of the year it was measured, or null */
export function shopSalesPerEmployeeUsdV798(country) {
  const row = SHOP_SALES_PER_EMPLOYEE_V798[String(country || '')];
  return row && row.annualUsd > 0 ? row : null;
}
export const SHOP_SALES_PER_M2_YEAR_V783 = {
  usa: { perM2Year: 6372, year: 2026, currency: 'USD', basis: 'midpoint of a 451-733 USD/sq ft/year tenant sales band', source: 'Tanger and Simon Property Group tenant sales per square foot, published by Shopify 2026; outlet and mall tenants, not prime Manhattan' },
  /* v840 - EGYPT'S CEILING IS THE RENT THE GAME CHARGES OVER THE 8 PER CENT FLOOR OF THE BAND, NOT THE 12 PER CENT MIDPOINT,
     and it is labelled DERIVED because the division is ours. 610 EGP a square metre a month / 0.08 = 7,625 a month, 91,500 a
     year. It is the same number the door is derived from in SHOP_SALES_PER_M2_MONTH_V840, so the ceiling and the charge stand
     on one basis: a Cairo shop that books its door sits exactly at the ceiling, and a district renting above 610 leaves room
     above it. The rent is the measured advert level (Truhaus and Property Finder Egypt, 19 Nov 2026, Nasr City 610 as
     charged), not the 1,600 consultancy average a first draft used. Band: SHOP_OCCUPANCY_BAND_V782.low. */
  egy: { perM2Year: 91500, year: 2026, currency: 'EGP', kind: 'derived', basis: 'DERIVED: the 610 EGP a sq m a month charged here a Nasr City shop unit over the 8 per cent floor of the occupancy band (not the 12 per cent midpoint)', source: 'rent: Truhaus and Property Finder Egypt Cairo retail adverts, 19 Nov 2026, Nasr City 610 EGP a sq m a month as charged; band: SHOP_OCCUPANCY_BAND_V782.low' },
  /* v882 - EVERY COUNTRY WITH A SHOP HAS A CEILING, SO NO FLOOR FALLS BACK TO A TRADE'S TAKINGS. v783 left the ceiling to a
     sourced sales per square metre for two countries and let every other country fall back: first to rent over the 0.12 band
     midpoint, and where even that rent row was missing (Japan, Germany, and every country v782 never filled) to NOTHING, so
     the floor's ceiling became the trade's reference takings - a number about a trade, not about a floor. Measured Japan 2026:
     shopCeilingPerM2V783('jpn') answered null, a 45 m2 retail shop's ceiling came from the trade's takings instead of its
     floor, and its counter asked four heads where the floor holds three. Each row below is DERIVED the way Egypt's is, on the
     same basis and labelled the same way: the rent already charged here that country's own shop unit, over the 8 per cent
     floor of the occupancy band. No figure is read from a market report and none is invented: the input is the rent the game
     charges, which carries its own source in the rent table. THE BASIS IS STATED IN EACH ROW, and where a country's ladder has
     no 45 m2 rung (Germany opens on a 250 m2 shop) the row says which rung it used. Egypt's row reads its 250 m2 rung (610 a
     sq m) and the others read their 45 m2 rung; that difference is named here rather than smoothed away.
     A PUBLISHED SALES PER SQUARE METRE FOR ANY OF THESE COUNTRIES REPLACES ITS ROW IN ITS OWN COMMIT WITH ITS OWN MEASUREMENT. */
  sau: { perM2Year: 4200, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 28 a sq m a month charged here a 45 m2 shop unit in Saudi Arabia, over the 8 per cent floor of the occupancy band (28 / 0.08 = 350 a month, x12)',
    source: 'rent: the charged shop rent for Saudi Arabia (Riyadh, the 45 m2 shop rung at 1260 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  uae: { perM2Year: 5550, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 37 a sq m a month charged here a 45 m2 shop unit in the United Arab Emirates, over the 8 per cent floor of the occupancy band (37 / 0.08 = 462 a month, x12)',
    source: 'rent: the charged shop rent for the United Arab Emirates (Dubai, the 45 m2 shop rung at 1665 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  deu: { perM2Year: 3750, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 25 a sq m a month charged here a 250 m2 shop unit in Germany, over the 8 per cent floor of the occupancy band (25 / 0.08 = 312 a month, x12)',
    source: 'rent: the charged shop rent for Germany (Berlin, the 250 m2 shop rung at 6250 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  can: { perM2Year: 1650, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 11 a sq m a month charged here a 45 m2 shop unit in Canada, over the 8 per cent floor of the occupancy band (11 / 0.08 = 138 a month, x12)',
    source: 'rent: the charged shop rent for Canada (Toronto, the 45 m2 shop rung at 495 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  aus: { perM2Year: 1950, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 13 a sq m a month charged here a 45 m2 shop unit in Australia, over the 8 per cent floor of the occupancy band (13 / 0.08 = 162 a month, x12)',
    source: 'rent: the charged shop rent for Australia (Sydney, the 45 m2 shop rung at 585 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  nld: { perM2Year: 1650, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 11 a sq m a month charged here a 45 m2 shop unit in the Netherlands, over the 8 per cent floor of the occupancy band (11 / 0.08 = 138 a month, x12)',
    source: 'rent: the charged shop rent for the Netherlands (Amsterdam, the 45 m2 shop rung at 495 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  fra: { perM2Year: 6600, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 44 a sq m a month charged here a 45 m2 shop unit in France, over the 8 per cent floor of the occupancy band (44 / 0.08 = 550 a month, x12)',
    source: 'rent: the charged shop rent for France (Paris, the 45 m2 shop rung at 1980 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  jpn: { perM2Year: 1167450, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 7783 a sq m a month charged here a 45 m2 shop unit in Japan, over the 8 per cent floor of the occupancy band (7783 / 0.08 = 97288 a month, x12)',
    source: 'rent: the charged shop rent for Japan (Tokyo, the 45 m2 shop rung at 350235 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  ita: { perM2Year: 1050, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 7 a sq m a month charged here a 45 m2 shop unit in Italy, over the 8 per cent floor of the occupancy band (7 / 0.08 = 88 a month, x12)',
    source: 'rent: the charged shop rent for Italy (Milan, the 45 m2 shop rung at 315 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  sgp: { perM2Year: 3300, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 22 a sq m a month charged here a 45 m2 shop unit in Singapore, over the 8 per cent floor of the occupancy band (22 / 0.08 = 275 a month, x12)',
    source: 'rent: the charged shop rent for Singapore (Singapore, the 45 m2 shop rung at 990 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  bra: { perM2Year: 3000, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 20 a sq m a month charged here a 45 m2 shop unit in Brazil, over the 8 per cent floor of the occupancy band (20 / 0.08 = 250 a month, x12)',
    source: 'rent: the charged shop rent for Brazil (Sao Paulo, the 45 m2 shop rung at 900 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  ind: { perM2Year: 41700, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 278 a sq m a month charged here a 45 m2 shop unit in India, over the 8 per cent floor of the occupancy band (278 / 0.08 = 3475 a month, x12)',
    source: 'rent: the charged shop rent for India (Bengaluru, the 45 m2 shop rung at 12510 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  che: { perM2Year: 2400, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 16 a sq m a month charged here a 45 m2 shop unit in Switzerland, over the 8 per cent floor of the occupancy band (16 / 0.08 = 200 a month, x12)',
    source: 'rent: the charged shop rent for Switzerland (Zurich, the 45 m2 shop rung at 720 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  swe: { perM2Year: 37350, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 249 a sq m a month charged here a 45 m2 shop unit in Sweden, over the 8 per cent floor of the occupancy band (249 / 0.08 = 3112 a month, x12)',
    source: 'rent: the charged shop rent for Sweden (Stockholm, the 45 m2 shop rung at 11205 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
  tur: { perM2Year: 25800, year: 2026, currency: 'local', kind: 'derived',
    basis: 'DERIVED: the 172 a sq m a month charged here a 45 m2 shop unit in Turkey, over the 8 per cent floor of the occupancy band (172 / 0.08 = 2150 a month, x12)',
    source: 'rent: the charged shop rent for Turkey (Istanbul, the 45 m2 shop rung at 7740 a month), 2026 rent rows; band: SHOP_OCCUPANCY_BAND_V782.low' },
};
/* v840 - EGYPT'S SHOP SALES PER SQUARE METRE A MONTH, DERIVED FROM THE RENT THE GAME ALREADY CHARGES. Parent ruling,
   7 Dec 2026: the door (sales per square metre), not the staff saving, is the line that made every shop unprofitable, and the
   retail trade is to read its door off the floor at a rate derived from the rent it pays.
   THE RENT IS THE MEASURED ADVERT LEVEL, NOT A CONSULTANCY AVERAGE. A first draft of this row derived the door from the 1,600
   EGP a square metre a month a press report quotes for Greater Cairo (Safelz via Masrawy, 14 Oct 2025). The parent's own
   verified Cairo retail advert file says 610 for a Nasr City unit, which is what charged here today (RETAIL_RENT_ROWS,
   Truhaus and Property Finder Egypt, 19 Nov 2026, the Nasr City row 483 before the street index, 610 as charged). A
   listing-by-listing file that was verified beats a market average nobody here read, so THE RENT DOES NOT MOVE and the door
   is derived from the rent the shop actually pays: 610 over the 8 per cent floor of the occupancy band is 7,625 EGP a square
   metre a month.
   THE SAME 7,625 IS THE CEILING (SHOP_SALES_PER_M2_YEAR_V783.egy), so the door and the ceiling stand on one number and a shop
   that books its door sits exactly at the ceiling.
   CROSS-CHECK, AND IT HOLDS: Spinneys Egypt is about 30 stores on about EGP 4bn of sales a year (Rekomndplus, Dutch fund
   RNAF III acquiring Spinneys Egypt for 53m USD), with formats from under 900 square metres of selling space to 11,000
   (Mohanad Adly, Spinneys Egypt CEO, Zawya interview). 4bn / 12 / 30 = 11.1m EGP a store a month, which is 7,400 a square
   metre at a 1,500 square metre average selling space and 4,400 at 2,500. Neither source publishes an average selling space
   (Zawya gives only the two ends of the format range; USDA EG2025-0010 gives 31 branches and no area), so the average is
   ASSUMED and the bracket is 4,400 to 7,400. 7,625 is the top of that bracket and the same order of magnitude.
   THIS IS A DERIVED ROW, NOT A READ SALES-PER-SQUARE-METRE FIGURE: Euromonitor's Egyptian supermarket tables (value sales,
   outlets, selling space) are paywalled, BIM publishes no Egypt revenue by segment, and Kazyon publishes stores and staff
   only. A published Cairo sales per square metre replaces it in its own commit with its own measurement.
   https://truhausegypt.com/en/journal/office-clinic-shop-prices-cairo-giza-alexandria-2026
   https://www.zawya.com/en/business/an-interview-with-mohanad-adly-ceo-of-spinneys-egypt-gj3jtbrq */
export const SHOP_SALES_PER_M2_MONTH_V840 = {
  usa: { retail_shop: { perM2Month: 531, year: 2026, currency: 'USD', kind: 'sourced', basis: '6,372 USD per sq m a year / 12, the V783 tenant-sales midpoint', source: 'Tanger and Simon Property Group tenant sales per square foot, published by Shopify 2026 (SHOP_SALES_PER_M2_YEAR_V783.usa)' } },
  egy: { retail_shop: { perM2Month: 7625, year: 2026, currency: 'EGP', kind: 'derived', basis: 'DERIVED: same basis as egy retail row below', source: 'rent over 8 per cent occupancy band; see egy retail row' }, retail: { perM2Month: 7625, year: 2026, currency: 'EGP', kind: 'derived',
    basis: 'DERIVED, not read: the 610 EGP a sq m a month already charged here a Nasr City shop unit, over the 8 per cent floor of the occupancy band (610 / 0.08 = 7,625); cross-checked against Spinneys Egypt at 4,400 to 7,400 a sq m a month on an assumed 1,500 to 2,500 sq m average selling space',
    source: "rent: the charged rent, Truhaus and Property Finder Egypt Cairo retail adverts, 19 Nov 2026 (Nasr City row 483 before the street index, 610 as charged); cross-check: Spinneys Egypt about 30 stores on about EGP 4bn a year, Rekomndplus and the Zawya interview with its CEO; band: SHOP_OCCUPANCY_BAND_V782.low" } },
};
export function shopSalesPerM2MonthV840(country, trade) {
  const row = SHOP_SALES_PER_M2_MONTH_V840[String(country || '')];
  const r = row && row[String(trade || '')];
  return r && r.perM2Month > 0 ? r : null;
}
/* v840 - THE TRADE'S GROSS MARGIN, SOURCED. A discounter's goods line is its margin, not the catalogue's item costs. The
   retail catalogue's household items carry a 65.1 per cent goods share, which is a grocer's mix at list prices; BIM 2024
   files 17.5 per cent gross margin on TL 519,567m of sales (gross profit TL 90,817m). Parent ruling, 7 Dec 2026: goods to
   82.5 per cent. THIS IS A RULE OVER THE MONTH, NOT A CATALOGUE EDIT: the item prices and costs stay as they are, and when
   the catalogue's costs are re-sourced for Egypt this rule retires. The catalogue is a separate job. */
export const TRADE_GROSS_MARGIN_V840 = {
  retail: { margin: 0.175, year: 2024, basis: 'gross profit TL 90,817m on sales TL 519,567m', source: 'BIM 2024 Integrated Annual Report, gross margin 17.5 per cent' },
};
export function tradeGrossMarginV840(trade) {
  const row = TRADE_GROSS_MARGIN_V840[String(trade || '')];
  return row && row.margin > 0 && row.margin < 1 ? row : null;
}
/* { perM2Month, basis: 'measured' | 'implied' } or null */
export function shopCeilingPerM2V783(country) {
  const c = String(country || '');
  const m = SHOP_SALES_PER_M2_YEAR_V783[c];
  if (m && m.perM2Year > 0) return { perM2Month: m.perM2Year / 12, basis: m.kind || 'measured', source: m.source };
  const implied = shopCeilingPerM2MonthV782(c);
  return implied ? { perM2Month: implied, basis: 'implied', source: 'IMPLIED: sourced rent per m2 / ' + SHOP_OCCUPANCY_BAND_V782.mid + ' occupancy band; no sourced sales per m2 for this country' } : null;
}
export function referenceRotaFor(typeId, areaM2 = REFERENCE_ROTA_AREA) {
  /* v664 - a trade whose demand is not footfall has no reference rota: its opening roster is its own, as before v663. */
  if (!FOOTFALL_TRADES.has(String(typeId || ''))) return 0;
  const n = REFERENCE_ROTA[String(typeId || '')] || 8;
  const a = Number(areaM2);
  /* Phase 2 crew/size/wages - MODELLED: demand and the rota that serves it scale with
     frontage (sqrt of area, the same shape demandChain's frontageFactor uses), not with
     floor area itself. Linear scaling made a 90 m2 cafe book 2.25x a 45 m2 cafe's takings
     on the same crew while rent alone scaled with area: bigger unit, free money. */
  const f = Number.isFinite(a) && a > 0 ? Math.sqrt(a / REFERENCE_ROTA_AREA) : 1;
  return Math.max(1, Math.round(n * f));
}
/* The month a shop's heads are worth at that anchor. One head is the floor: a shop with nobody on the rota still has
   the owner behind the counter. */
export function anchoredMonthlyDemand(country, year, heads) {
  const n = Math.max(1, Math.round(Number(heads) || 0));
  return Math.round(n * turnoverPerHeadYear(country, year) / 12);
}
/* v663 - the shop's own level: the trade's reference rota, never the player's headcount. */
export function anchoredShopMonthlyDemand(country, year, typeId, areaM2 = REFERENCE_ROTA_AREA) {
  /* v664 - no footfall, no anchor: a catchment trade's door is its catchment, not a shop's turnover per head. */
  if (!FOOTFALL_TRADES.has(String(typeId || ''))) return 0;
  /* v840 - WHERE A SOURCED SALES PER SQUARE METRE EXISTS, THE DOOR IS THE FLOOR AT THAT RATE. The rota anchor above reads a
     national turnover per full-time head, so a 45 m2 shop and a 750 m2 floor with the same rota book the same door and the
     door does not know its own size. The rate is per square metre a month and the year is the row's own, scaled to the year
     being played by this file's price index. */
  const sqm = shopSalesPerM2MonthV840(country, typeId);
  if (sqm) {
    const a = Number(areaM2);
    const area = Number.isFinite(a) && a > 0 ? a : REFERENCE_ROTA_AREA;
    const y = Number(year) || 2026;
    const idx = Number(priceFactor(String(country || ''), y)) / (Number(priceFactor(String(country || ''), sqm.year)) || 1);
    const f = Number.isFinite(idx) && idx > 0 ? idx : 1;
    return Math.max(0, Math.round(area * sqm.perM2Month * f));
  }
  return anchoredMonthlyDemand(country, year, referenceRotaFor(typeId, areaM2));
}
/* v472 step 1: product and service catalogue per venture (data only, nothing reads it yet).
   All money is USD 2026 at US prices. Local money must come from convertCurrency(usd, 'usa', S.country, S.year)
   and formatMoney, never from hand-written local prices. A venture without a catalogue says so with noCatalog,
   so the gap is visible and the guard test fails if a new venture is added without a decision.
   Baselines are chosen so that the catalogue reproduces the venture's existing monthly revenue and cost:
   revenue = sum(units x price), cost = sum(units x unitCost) + fixedMonthlyUsd2026.
   baselineUnitsPerMonth is a MIX RATIO, not an absolute count: it sets how the month's revenue splits across items
   and how many units one price unit buys. The game's own revenue (scaled by level, size, morale, premises) sets the
   demand index that multiplies it, so a busy cafe sells many times the baseline units.
   prepRole (step 2) is the staff role whose hours the item's prepMinutes draw on.
   prepMinutes are DESIGN ESTIMATES of how long the work takes one person (a cut about 50 minutes on average, a personal
   training session 60, a plate 4 to 15 minutes). They are not a survey or a published figure. businessCatalog.js
   itemLoadMinutes is the one function that reads them, for the rota and for the month. */
export const VENTURE_CATALOG = [
  {
    /* v554 — RETAIL ON THE SHARED PATH. Design decision: where an item has no USD catalogue price, derive one from
       the item's current local price through the same country conversion, so nothing jumps at the switch. These come
       from the company retail menu, whose unitless multipliers ARE the local price divided by one USD of 2026 price
       (a laundry liquid at 1.10 units sells for what USD 1.10 of 2026 price buys). Prices and costs are those
       multipliers; the monthly quantities are set so the catalogue reproduces the venture's own monthly revenue (about
       575,000 EGP at 2026 prices, roughly 490 items a day), which is the rule this file states for every venture. */
    ventureId: 'retail',
    items: [
      { id: 'laundry',    label: 'Laundry liquid',      priceUsd2026: 1.10, unitCostUsd2026: 0.73, baselineUnitsPerMonth: 1610, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'dish',       label: 'Dishwashing liquid',  priceUsd2026: 0.55, unitCostUsd2026: 0.33, baselineUnitsPerMonth: 1490, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'paper',      label: 'Paper towel pack',    priceUsd2026: 0.80, unitCostUsd2026: 0.56, baselineUnitsPerMonth: 1360,  prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'tissue',     label: 'Toilet tissue pack',  priceUsd2026: 1.00, unitCostUsd2026: 0.72, baselineUnitsPerMonth: 1750, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'soap',       label: 'Hand soap',           priceUsd2026: 0.45, unitCostUsd2026: 0.25, baselineUnitsPerMonth: 1240,  prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'binbag',     label: 'Bin-bag roll',        priceUsd2026: 0.50, unitCostUsd2026: 0.31, baselineUnitsPerMonth: 1130,  prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'storage',    label: 'Storage container set', priceUsd2026: 1.70, unitCostUsd2026: 1.09, baselineUnitsPerMonth: 740, prepMinutes: 1, elasticity: -1.0, prepRole: 'sales' },
      { id: 'cloth',      label: 'Cleaning cloth pack', priceUsd2026: 0.60, unitCostUsd2026: 0.32, baselineUnitsPerMonth: 985,  prepMinutes: 1, elasticity: -1.0, prepRole: 'sales' }
    ],
  },
  {
    /* Margin rules: a neighbourhood household-goods shop sells packs at shelf prices, not single-use sachets.
       Prices below are MODELLED shelf prices (no source in repo); each unit cost keeps the retail catalogue's
       own cost ratio, so goods share is unchanged at about 65 per cent. Same item ids as retail. */
    ventureId: 'retail_shop',
    items: [
      { id: 'laundry',    label: 'Laundry liquid',      priceUsd2026: 12.00, unitCostUsd2026: 7.96, baselineUnitsPerMonth: 1610, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'dish',       label: 'Dishwashing liquid',  priceUsd2026: 4.50, unitCostUsd2026: 2.70, baselineUnitsPerMonth: 1490, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'paper',      label: 'Paper towel pack',    priceUsd2026: 9.00, unitCostUsd2026: 6.30, baselineUnitsPerMonth: 1360,  prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'tissue',     label: 'Toilet tissue pack',  priceUsd2026: 7.00, unitCostUsd2026: 5.04, baselineUnitsPerMonth: 1750, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'soap',       label: 'Hand soap',           priceUsd2026: 3.50, unitCostUsd2026: 1.94, baselineUnitsPerMonth: 1240, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'binbag',     label: 'Bin-bag roll',        priceUsd2026: 8.00, unitCostUsd2026: 4.96, baselineUnitsPerMonth: 1130, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'storage',    label: 'Storage container set', priceUsd2026: 18.00, unitCostUsd2026: 11.54, baselineUnitsPerMonth: 740,  prepMinutes: 1, elasticity: -1.0, prepRole: 'sales' },
      { id: 'cloth',      label: 'Cleaning cloth pack', priceUsd2026: 6.00, unitCostUsd2026: 3.20, baselineUnitsPerMonth: 985,  prepMinutes: 1, elasticity: -1.0, prepRole: 'sales' }
    ],
  },
  {
    ventureId: 'cafe',
    items: [
      { id: 'espresso',   label: 'Espresso',   priceUsd2026: 3.04, unitCostUsd2026: 0.87, legacyUnitCostUsd2026: 0.54, baselineUnitsPerMonth: 520, prepMinutes: 1.5,   elasticity: -1.2, prepRole: 'barista' },
      { id: 'americano',  label: 'Americano',  priceUsd2026: 3.54, unitCostUsd2026: 1.07, legacyUnitCostUsd2026: 0.66, baselineUnitsPerMonth: 260, prepMinutes: 1.5,   elasticity: -1.2, prepRole: 'barista' },
      { id: 'cappuccino', label: 'Cappuccino', priceUsd2026: 4.17, unitCostUsd2026: 1.55, legacyUnitCostUsd2026: 0.96, baselineUnitsPerMonth: 300, prepMinutes: 2.5,   elasticity: -1.1, prepRole: 'barista' },
      { id: 'latte',      label: 'Latte',      priceUsd2026: 4.55, unitCostUsd2026: 1.75, legacyUnitCostUsd2026: 1.08, baselineUnitsPerMonth: 220, prepMinutes: 2.5,   elasticity: -1.1, prepRole: 'barista' },
      { id: 'mocha',      label: 'Mocha',      priceUsd2026: 4.93, unitCostUsd2026: 2.04, legacyUnitCostUsd2026: 1.26, baselineUnitsPerMonth: 110, prepMinutes: 3,   elasticity: -1.0, prepRole: 'barista' },
      { id: 'croissant',  label: 'Croissant',  priceUsd2026: 3.67, unitCostUsd2026: 2.14, legacyUnitCostUsd2026: 1.32, baselineUnitsPerMonth: 180, prepMinutes: 0.5, elasticity: -0.9, prepRole: 'barista' },
      { id: 'cake_slice', label: 'Cake slice', priceUsd2026: 5.31, unitCostUsd2026: 3.11, legacyUnitCostUsd2026: 1.92, baselineUnitsPerMonth: 80,  prepMinutes: 0.5, elasticity: -0.9, prepRole: 'barista' }
    ],
  },
  {
    /* v817 - THE STUDIO'S BASELINES ARE WHOLE UNITS A MONTH, BECAUSE A MONTH CANNOT SELL A THIRD OF A PROJECT. This file's rule is
       that the catalogue reproduces the venture's monthly revenue and cost, and the studio's did not: it reproduced 9,500 USD of
       revenue only by selling 0.33 of a web build and 0.17 of a mobile app a month, and a settled month sells whole units, so the
       two projects rounded to nothing and the month kept only the retainers and the seats. Measured on the settled month at v816:
       USA four heads, takings 5,053 against a row of 9,500, -478 per cent against a 14-26 band. A project is now priced as the
       month of it that the row's own arithmetic implies, so every line sells at least one unit a month and the mix adds up to the
       row:
         web build        6,000 a build every three months  -> 2,000 a month, 1 a month, 2,400 minutes (a build's 7,200 / 3)
         mobile app      14,000 a build every six months    -> 2,333 a month, 1 a month, 2,600 minutes (15,600 / 6)
         analytics       1,800 x 0.8 a month                -> 1,467 a month, 1 a month, the same 1,200 minutes
         support retainer and SaaS seats were already whole and are untouched
       Revenue 2,000 + 2,333 + 1,900 + 1,800 + 1,467 = 9,500 USD a month, the row's own figure, and goods 800 + 1,000 + 640 + 360
       + 572 = 3,372, which is the same monthly goods line the fractional mix charged, so the row's 5,900 still leaves 2,528 of
       fixed cost and nothing about the trade's cost changed with the units. The analytics cost is 572 because 700 x (1,467/1,800)
       is 570.5 and the month has to land on the row's own 3,372: it is the residual of that line, not a price chosen for a test.
       The minutes are the same work as before, spread the same way, so the rota reads what it read. NOTHING WAS PRICED TO THE
       BAND: the band is 14-26 and this is the row's arithmetic, and where it lands is where it lands. */
    ventureId: 'software_studio',
    items: [
      { id: 'web_build',         label: 'Web build',           priceUsd2026: 2000,  unitCostUsd2026: 800,  baselineUnitsPerMonth: 1,    prepMinutes: 2400,  elasticity: -0.8, prepRole: 'developer' },
      { id: 'mobile_app_build',  label: 'Mobile app build',    priceUsd2026: 2333,  unitCostUsd2026: 1000, baselineUnitsPerMonth: 1,    prepMinutes: 2600,  elasticity: -0.8, prepRole: 'developer' },
      { id: 'support_retainer',  label: 'Support retainer',    priceUsd2026: 950,   unitCostUsd2026: 320,  baselineUnitsPerMonth: 2,    prepMinutes: 720,   elasticity: -0.7, prepRole: 'developer' },
      { id: 'saas_seats',        label: 'SaaS seats',          priceUsd2026: 45,    unitCostUsd2026: 9,    baselineUnitsPerMonth: 40,   prepMinutes: 18,    elasticity: -1.3, prepRole: 'developer' },
      { id: 'analytics_retainer', label: 'Analytics retainer', priceUsd2026: 1467,  unitCostUsd2026: 572,  baselineUnitsPerMonth: 1,    prepMinutes: 1200,  elasticity: -0.7, prepRole: 'developer' }
    ],
  },
  {
    ventureId: 'restaurant',
    items: [
      { id: 'lunch_entree', label: 'Lunch entree', priceUsd2026: 16, unitCostUsd2026: 6.53, legacyUnitCostUsd2026: 4.5, baselineUnitsPerMonth: 220, prepMinutes: 12, elasticity: -1.0, prepRole: 'chef' },
      { id: 'dinner_entree', label: 'Dinner entree', priceUsd2026: 24, unitCostUsd2026: 9.73, legacyUnitCostUsd2026: 6.7, baselineUnitsPerMonth: 150, prepMinutes: 15, elasticity: -1.0, prepRole: 'chef' },
      { id: 'starter', label: 'Starter', priceUsd2026: 9, unitCostUsd2026: 3.48, legacyUnitCostUsd2026: 2.4, baselineUnitsPerMonth: 130, prepMinutes: 6, elasticity: -1.0, prepRole: 'chef' },
      { id: 'dessert', label: 'Dessert', priceUsd2026: 8, unitCostUsd2026: 2.76, legacyUnitCostUsd2026: 1.9, baselineUnitsPerMonth: 60, prepMinutes: 4, elasticity: -0.9, prepRole: 'chef' },
      { id: 'soft_drink', label: 'Soft drink', priceUsd2026: 4, unitCostUsd2026: 0.73, legacyUnitCostUsd2026: 0.5, baselineUnitsPerMonth: 220, prepMinutes: 1, elasticity: -0.8, prepRole: 'waiter' },
      { id: 'wine_glass', label: 'Glass of wine', priceUsd2026: 11, unitCostUsd2026: 4.36, legacyUnitCostUsd2026: 3.0, baselineUnitsPerMonth: 30, prepMinutes: 1, elasticity: -0.9, prepRole: 'waiter' }
    ],
  },
  {
    ventureId: 'bakery',
    items: [
      { id: 'bread_loaf', label: 'Bread loaf', priceUsd2026: 5.5, unitCostUsd2026: 1.2, baselineUnitsPerMonth: 220, prepMinutes: 6, elasticity: -0.6, prepRole: 'baker' },
      { id: 'croissant', label: 'Croissant', priceUsd2026: 3.5, unitCostUsd2026: 0.9, baselineUnitsPerMonth: 150, prepMinutes: 2, elasticity: -0.9, prepRole: 'baker' },
      { id: 'danish_pastry', label: 'Danish pastry', priceUsd2026: 4.0, unitCostUsd2026: 1.1, baselineUnitsPerMonth: 110, prepMinutes: 2, elasticity: -0.9, prepRole: 'baker' },
      { id: 'celebration_cake', label: 'Celebration cake', priceUsd2026: 38, unitCostUsd2026: 11, baselineUnitsPerMonth: 12, prepMinutes: 45, elasticity: -0.8, prepRole: 'baker' },
      { id: 'cookie_box', label: 'Cookie box', priceUsd2026: 6, unitCostUsd2026: 1.5, baselineUnitsPerMonth: 60, prepMinutes: 3, elasticity: -1.0, prepRole: 'baker' },
      { id: 'coffee', label: 'Coffee', priceUsd2026: 3.0, unitCostUsd2026: 0.5, baselineUnitsPerMonth: 120, prepMinutes: 1, elasticity: -1.0, prepRole: 'cashier' }
    ],
  },
  {
    ventureId: 'salon',
    items: [
      { id: 'womens_cut', label: 'Women\'s cut', priceUsd2026: 55, unitCostUsd2026: 5, baselineUnitsPerMonth: 24, prepMinutes: 60, elasticity: -0.9, prepRole: 'stylist' },
      { id: 'mens_cut', label: 'Men\'s cut', priceUsd2026: 30, unitCostUsd2026: 2.5, baselineUnitsPerMonth: 30, prepMinutes: 30, elasticity: -1.0, prepRole: 'stylist' },
      { id: 'colour', label: 'Colour', priceUsd2026: 110, unitCostUsd2026: 28, baselineUnitsPerMonth: 8, prepMinutes: 120, elasticity: -0.8, prepRole: 'stylist' },
      { id: 'blow_dry', label: 'Blow dry', priceUsd2026: 40, unitCostUsd2026: 3, baselineUnitsPerMonth: 12, prepMinutes: 40, elasticity: -1.0, prepRole: 'stylist' },
      { id: 'treatment', label: 'Conditioning treatment', priceUsd2026: 45, unitCostUsd2026: 12, baselineUnitsPerMonth: 5, prepMinutes: 30, elasticity: -1.0, prepRole: 'stylist' }
    ],
  },
  {
    ventureId: 'gym',
    items: [
      { id: 'membership', label: 'Monthly membership', priceUsd2026: 45, unitCostUsd2026: 3, baselineUnitsPerMonth: 90, prepMinutes: 5, elasticity: -1.3, prepRole: 'receptionist' },
      { id: 'personal_training', label: 'Personal training session', priceUsd2026: 60, unitCostUsd2026: 6, baselineUnitsPerMonth: 35, prepMinutes: 60, elasticity: -0.8, prepRole: 'trainer' },
      { id: 'day_pass', label: 'Day pass', priceUsd2026: 12, unitCostUsd2026: 1, baselineUnitsPerMonth: 40, prepMinutes: 3, elasticity: -1.2, prepRole: 'receptionist' },
      { id: 'drop_in_class', label: 'Drop-in class', priceUsd2026: 15, unitCostUsd2026: 2, baselineUnitsPerMonth: 40, prepMinutes: 60, elasticity: -1.1, prepRole: 'trainer' },
      { id: 'smoothie', label: 'Smoothie', priceUsd2026: 5.5, unitCostUsd2026: 2, baselineUnitsPerMonth: 100, prepMinutes: 3, elasticity: -1.0, prepRole: 'receptionist' }
    ],
  },
  /* v679 - A BOOKSTORE SELLS BOOKS AT THE COVER PRICE AND BUYS THEM AT 57.5% OF IT. The trade had no item list, so its
     month paid one overhead lump and no stock at all. The cover prices are 2026 US shelf prices (a trade paperback 18.99,
     a hardback 30, a mass market 9.99, a magazine 8.99, a card 6.99) and the unit cost is the trade's own buying terms:
     the standard trade discount is 40% off cover, so the shop pays 60% of it, and promoted titles go to 45-50%, so the band
     is 55 to 60 per cent of cover, a COST share and not a margin. Sources in STOCK_SHARE_BY_TRADE below. The baseline is
     about 2,900 units a month, 50,653 of takings, which is the level the trade already books.
     v906 - THE ITEMS PAY WHAT THE DISCOUNT SAYS (parent, 7 Dec 2026). Every line was costed at 42.5 per cent of its cover
     price, a 57.5 per cent discount - a wholesaler's or a book club's terms, not the standard 40 per cent trade discount
     the band cites - so the shop read a 57.5 per cent gross margin, a business that does not exist, while its own band says
     55 to 60 per cent of cover is the COST. Each line is now 60 per cent of cover, the band's thin end: goods 60, gross
     margin 40. It moves the bookstore's goods line and nothing else. */
  {
    ventureId: 'bookstore',
    items: [
      { id: 'paperback_fiction', label: 'Paperback fiction', priceUsd2026: 18.99, unitCostUsd2026: 11.39, baselineUnitsPerMonth: 32, prepMinutes: 2, elasticity: -0.9, prepRole: 'sales' },
      { id: 'hardback_fiction', label: 'Hardback fiction', priceUsd2026: 30.00, unitCostUsd2026: 18.00, baselineUnitsPerMonth: 8, prepMinutes: 2, elasticity: -0.9, prepRole: 'sales' },
      { id: 'trade_nonfiction', label: 'Trade paperback, non-fiction', priceUsd2026: 21.99, unitCostUsd2026: 13.19, baselineUnitsPerMonth: 15, prepMinutes: 2, elasticity: -0.9, prepRole: 'sales' },
      { id: 'childrens_book', label: "Children's picture book", priceUsd2026: 18.99, unitCostUsd2026: 11.39, baselineUnitsPerMonth: 9, prepMinutes: 2, elasticity: -0.9, prepRole: 'sales' },
      { id: 'young_adult', label: 'Young adult novel', priceUsd2026: 14.99, unitCostUsd2026: 8.99, baselineUnitsPerMonth: 9, prepMinutes: 2, elasticity: -1.0, prepRole: 'sales' },
      { id: 'mass_market', label: 'Mass market paperback', priceUsd2026: 9.99, unitCostUsd2026: 5.99, baselineUnitsPerMonth: 9, prepMinutes: 1, elasticity: -1.0, prepRole: 'cashier' },
      { id: 'magazine', label: 'Magazine', priceUsd2026: 8.99, unitCostUsd2026: 5.39, baselineUnitsPerMonth: 11, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'coffee_table', label: 'Coffee-table book', priceUsd2026: 45.00, unitCostUsd2026: 27.00, baselineUnitsPerMonth: 1, prepMinutes: 3, elasticity: -0.8, prepRole: 'sales' },
      { id: 'greeting_card', label: 'Greeting card', priceUsd2026: 6.99, unitCostUsd2026: 4.19, baselineUnitsPerMonth: 11, prepMinutes: 1, elasticity: -1.0, prepRole: 'cashier' }
    ],
  }
];

/* Ventures that have no catalogue yet. Listed explicitly: adding a venture means either a catalogue above or a line here. */
export const NO_CATALOG_VENTURE_IDS = [
  'clinic', 'contracting', 'saas_ai_agency', 'diagnostic_lab', 'community_pharmacy', 'solar_epc',
  'prop_brokerage', 'exam_academy', 'law_chambers', 'car_rental_fleet', 'roastery_chain', 'agro_export',
  'dental_center', 'ev_service_hub', 'wedding_planner', 'audit_tax_firm', 'interior_arch',
  'nursery_preschool', 'cold_logistics', 'fashion_atelier', 'ecommerce', /* retail_shop has its own shelf-pack catalogue since margin rules */
  'tutoring_center', 'pharmacy', 'dental_clinic', 'vet_clinic', 'physio_clinic', 'law_firm',
  'accounting_firm', 'architecture_studio', 'logistics', 'software_startup', 'realestate', 'consulting',
  'car_wash', 'pet_grooming', 'academy', 'gym_franchise', 'fruit_stall',
  'textile_workshop', 'print_shop', 'radio_repair', 'photo_studio', 'travel_agency', 'video_rental',
  'cyber_cafe', 'mobile_shop',
  'tech_founder', 'enterprise_food', 'enterprise_retail', 'enterprise_pharmacy', 'enterprise_construction', 'enterprise_manufacturing',
  'enterprise_farming', 'enterprise_logistics', 'enterprise_clinic', 'enterprise_hospitality', 'enterprise_facility', 'enterprise_education'
];

/* v653b - A SHOP ALREADY ON THE BOOKS KEEPS ITS OLD GOODS COSTS. v653 raised the cafe's and the restaurant's unit costs to the
   trade's filed goods share; a shop opened before it has no goodsV653 flag and reads legacyUnitCostUsd2026 (the figure it was
   launched on), so no saved shop's goods line moves. A caller with no shop (a launch card, the baseline) reads the new cost. */
export function unitCostOf(line, biz) {
  if (biz && biz.goodsV653 !== true && Number(line && line.legacyUnitCostUsd2026) > 0) return line.legacyUnitCostUsd2026;
  return line.unitCostUsd2026;
}
export function getVentureCatalog(ventureId) {
  return VENTURE_CATALOG.find(c => c.ventureId === ventureId) || null;
}
export function hasNoCatalog(ventureId) { return NO_CATALOG_VENTURE_IDS.includes(ventureId); }
/* v679 - A SHOP WITH NO ITEM LIST STILL PAYS FOR ITS STOCK, AT THE TRADE'S OWN GOODS COST.
   retail_shop and bookstore settle on the old demand chain, so their month carried one "other" lump and no goods line at
   all: a USA retail shop booked 69,414 of takings, 33,894 of payroll and 24,522 of lump and came out at 17.3% net, which
   is a shop that never paid its supplier. The lump was never the stock - it is the venture's monthly overhead, calibrated
   when the trade had no items - so the shop now pays its goods as its own line and its overheads from the named lines in
   businessOverheads, the same way a catalogue shop does.
   WHAT THE GOODS COST, per trade:
   - retail_shop reads the retail catalogue's own items, which were written for exactly this trade and never wired to it:
     7,766 of 11,926 of takings at cost, 65.1%, a household-goods shop keeping about a third of the ticket as gross margin.
   - bookstore: 57.5% of the cover price. The standard trade discount is 40% off cover, so the shop pays 60% of it (Orange
     Hat Publishing, "Understanding Wholesale Discounts", 27 Feb 2025 - "a 40% discount is considered standard ... a $20 book
     sells to a store at $12": https://www.orangehatpublishing.com/understanding-wholesale-discounts/; Elva Resa's reseller
     terms, 40% on most titles: https://elvaresa.com/ordering/resellers/; Rootstock's bookseller terms, 40% off list price:
     https://www.rootstockpublishing.com/wholesale), and promoted titles go to 45-50%, so the band is 55 to 60 per cent of
     cover and 57.5 is its middle.
   A shop opened before this line keeps the lump it was launched on: the goods line is charged only to a shop that carries
   stockLineV680, which createBusiness writes at launch. */
export const STOCK_CATALOG_ALIAS = { roastery_chain: 'cafe' }; /* one catalogue identity for goods, trade cost and items */
export function stockCatalogIdFor(ventureId) { const id = String(ventureId || ''); return STOCK_CATALOG_ALIAS[id] || id; }
/* v906 - THE BAND IS A COST SHARE, NOT A MARGIN. bookstore was written 0.575 and read as though it were a gross margin; it is
   the share of the cover price the shop pays, so at the standard 40 per cent trade discount it is 0.60, the band's thin end
   (55 to 60 per cent of cover). Nothing in this row is a margin. */
export const STOCK_SHARE_BY_TRADE = {
  bookstore: 0.60,
  /* v679 - A FRUIT AND VEGETABLE STALL BUYS ITS PRODUCE. Its launch card read "Goods for what it sells: 0 EGP": a stall
     that sells fruit paid nothing for the fruit. Produce is a thin-margin trade and the stall is thinner than a supermarket
     counter: the IFPA's 2025 supermarket produce benchmarks put the department's gross margin at 39% of sales (goods 61%,
     shrink 6% on top, https://www.freshproduce.com/resources/retail/supermarket-produce-department-benchmarks/), and the
     Horticulture Australia submission to the ACCC grocery inquiry records supermarket produce managers holding 32-37%
     (goods 63-68%, https://www.accc.gov.au/system/files/092%20-%20Horticulture%20Australia%20Ltd%20%28110%20pages%29.pdf).
     A market stall has no counter to hide shrink behind, so it sits at the thin end: 35% gross, 65% of takings for the
     produce. */
  fruit_stall: 0.65
};
/* v840 - A TRADE'S GOODS SHARE, SOURCED WHERE A FILED MARGIN BEATS THE CATALOGUE'S OWN MIX. The retail catalogue's eight
   household items price at a 65.1 per cent goods share, which is a grocer's mix at list prices. BIM 2024 Integrated Annual
   Report files gross profit TL 90,817m on sales TL 519,567m, a 17.5 per cent gross margin, so goods are 82.5 per cent. Parent
   ruling, 7 Dec 2026: goods to 82.5 per cent. This row is read before the catalogue's own mix, so the month's goods line and
   the preview's agree, and it retires when the catalogue's item costs are re-sourced for Egypt - that is a separate job.
   https://english.bim.com.tr/AnnualReports/2024/2024%20TSRS%20Compliant%20Integrated%20Annual%20Report.pdf */
export const STOCK_SHARE_SOURCED_V840 = {
  retail: { share: 0.825, year: 2024, basis: 'goods 82.5 per cent of takings, from a 17.5 per cent gross margin', source: 'BIM 2024 Integrated Annual Report, gross profit TL 90,817m on sales TL 519,567m' },
};
/* v876 - THE TRADE COST'S RATE, WHERE THE NAMED-LINE WRITER CAN READ IT. v689 anchored it at 3.85 per cent of takings: 1,522
   of cost on the 39,530 the reference greengrocer's pitch is priced at. It lived in businessEngine, which meant the only place
   that could charge it was one branch of the engine; it lives here now so businessOverheads, the one writer of the month's named
   lines, prices it as a line with a name instead of an unnamed remainder inside "other". The rate itself is unchanged. */
export const TRADE_COST_SHARE_OF_TAKINGS = 1522 / 39530;

export function stockShareFor(ventureId) {
  const id = stockCatalogIdFor(ventureId);
  /* BIM's discounter share belongs to the exact retail/discounter trade, not every shop aliased to its catalogue. */
  const sourced = STOCK_SHARE_SOURCED_V840[String(ventureId || '')];
  if (sourced && sourced.share > 0) return sourced.share;
  const c = VENTURE_CATALOG.find(x => x.ventureId === id);
  if (c && Array.isArray(c.items) && c.items.length) {
    const rev = c.items.reduce((a, i) => a + (Number(i.baselineUnitsPerMonth) || 0) * (Number(i.priceUsd2026) || 0), 0);
    const cogs = c.items.reduce((a, i) => a + (Number(i.baselineUnitsPerMonth) || 0) * (Number(i.unitCostUsd2026) || 0), 0);
    if (rev > 0 && cogs > 0) return cogs / rev;
  }
  return Number(STOCK_SHARE_BY_TRADE[String(ventureId || '')]) || 0;
}
/* THE COUNTER OF A SHOP THAT DOES NOT SETTLE FROM ITS CATALOGUE. One head per open hour: the shop trades 12 hours a day,
   six days a week, 4.345 weeks a month (312.8 hours) and a head is paid 173 hours (SERVICE.minutesPerMonth), so 1.81 heads
   keep the counter open and the trade opens with two. JUDGMENT on the 12x6 hours, the same figures the footfall rota uses,
   and the manager runs the floor beside them. */
export function shopCounterHeads() { return 2; }
/* Baseline totals in USD 2026 per month, straight from the items. */
/* v686 - THE CATALOGUE HAS NO FIXED LINE (parent ruling, 5 Dec 2026). Every entry carried a fixedMonthlyUsd2026 that came
   over from the v554 company menu, that no engine line ever charged, and that one test read to compare with a venture
   row: a second writer with no engine behind it, generating a red about a cafe that is fine on its real lines (67.6 per
   cent of takings against its row's 69.2). Rebuilding it from businessOverheads would be a second implementation of the
   overheads, and a second implementation drifts. So the fixed line is gone.
   THE LEGACY UNIT COSTS STAY. The first cut of this deleted legacyUnitCostUsd2026 as well, on the reading that nothing read
   it; ventureCatalog.js's own unitCostOf does, and it is the compatibility path: a business without the goodsV653 flag takes
   its goods cost from that field, and deleting it dropped those shops onto unitCostUsd2026, about 1.6 times higher, so their
   goods rose and their profit fell. It is a path with a reader and it comes out only when the v653 path is retired on
   purpose, never as a side effect of a cleanup. All thirteen are back exactly as they were.
   What is left is what the catalogue really is: an item mix, the units that mix implies, and each item's own price and
   unit cost. The baseline's cost is the goods and only the goods - the engine charges rent, labour, power, insurance and
   the rest itself, per country and per premises. */
export function catalogBaseline(ventureId) {
  const c = getVentureCatalog(ventureId);
  if (!c) return null;
  const revenue = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * i.priceUsd2026, 0);
  const cogs = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * i.unitCostUsd2026, 0);
  return { revenue, cogs, goodsShare: revenue > 0 ? cogs / revenue : 0, cost: cogs };
}
