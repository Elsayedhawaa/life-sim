/* v491 Phase A step 1: the property market the construction company builds against.
   Money is in the country's own currency for the era shown. Figures come from the reviewer's numbers sheet
   (v2: numbers_sheet_v2-b39393a2.json). Estimates are not carried in: a field the sheet only estimates stays out
   of the table rather than becoming a made-up number.
   Price and rent are keyed by CITY with the country block as fallback, because yields spread widely inside one
   country (Cairo 8.10% against Alexandria 4.73%). Rent is stored as a whole-unit monthly figure on a reference
   unit; rent per sqm is derived for display only. Every year lookup goes through getMarket so a price index can
   replace the flat per-era value without touching callers. */

import { priceRatioFor } from './priceIndex.js';
import { eraLocalCost } from './economy.js';

/* Unit kinds a plot can carry. sizeSqm is the global default gross internal area for one unit of that kind. */
export const UNIT_TYPES = [
  { id: 'apartment', label: 'Apartment', sizeSqm: 120 },
  { id: 'studio', label: 'Studio', sizeSqm: 45 },
  { id: 'duplex', label: 'Duplex', sizeSqm: 210 },
  { id: 'penthouse', label: 'Penthouse floor', sizeSqm: 260 },
  { id: 'villa', label: 'Villa', sizeSqm: 320 },
  { id: 'townhouse', label: 'Townhouse', sizeSqm: 180 },
  { id: 'house', label: 'Standalone house', sizeSqm: 240 },
  { id: 'office', label: 'Office floor', sizeSqm: 200 },
  { id: 'retail_ground', label: 'Retail unit (ground floor)', sizeSqm: 90 }
];

/* The save carries a city as a display label ("Cairo", "New Cairo"), and the market is keyed by a slug
   ("cairo", "new_cairo"). One function turns a label into that id, and every read of a city goes through it, so a
   label never misses a market and a slug never has to be guessed. No capitalised aliases live in the data. */
export function cityId(city) {
  if (!city) return null;
  return String(city).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || null;
}

/* Measured reference sizes by city. Anywhere not listed falls back to the global default above, which is invented. */
export const UNIT_SIZE_BY_CITY = {
  tokyo: 75.05, new_york: 105.4, london: 96.1, cairo: 150, alexandria: 150
};
export const CITY_SIZED_UNIT = 'apartment';

/* A measured size beats an invented one, and a city's own measurement beats the country's: a build with a known
   city uses that city's figure, a build with no city uses the country's measured figure, and only a market with
   neither falls back to the global default in UNIT_TYPES, which is invented. */
export function unitSizeFor(city, unitTypeId, market) {
  const t = UNIT_TYPES.find(u => u.id === unitTypeId);
  if (!t) return null;
  const id = cityId(city);
  if (unitTypeId === CITY_SIZED_UNIT) {
    if (id && UNIT_SIZE_BY_CITY[id]) return UNIT_SIZE_BY_CITY[id];
    if (market && market.countryUnitSizeSqm) return market.countryUnitSizeSqm;
  }
  return t.sizeSqm;
}

/* What each project kind may contain. Data, not branches. */
export const PROJECT_TYPES = [
  { id: 'apartment_tower', label: 'Apartment tower', units: ['apartment', 'studio', 'duplex', 'penthouse'], amenitySet: 'tower' },
  { id: 'office_building', label: 'Office building', units: ['office', 'retail_ground'], amenitySet: 'tower' },
  { id: 'gated_community', label: 'Gated community', units: ['villa', 'townhouse', 'house', 'apartment'], amenitySet: 'compound' },
  { id: 'mixed_use', label: 'Mixed use', units: ['retail_ground', 'apartment', 'studio'], amenitySet: 'tower' }
];

/* One amenity table shared by every project kind; the sets decide what is offered where. */
export const AMENITY_SETS = {
  tower: ['underground_garage', 'sky_pool', 'terrace', 'gym', 'security', 'waste_collection', 'ev_charging', 'backup_generator', 'concierge'],
  compound: ['pool', 'park', 'security', 'waste_collection', 'clubhouse', 'playground', 'sports_court', 'ev_charging', 'backup_generator']
};

/* Land and the new-build price live on the city, because both are submarket figures. A project's sale price is the
   NEW-BUILD price in the same submarket as the land: the city resale average (Nasr City 26,667) would make land
   plus construction unprofitable anywhere. A premium tier is carried where one is measured. */

/* verifiedRent sits with the rent it describes: on the city entry where a city has its own, on the country block
   where the fallback carries the rent. */
export const PROPERTY_MARKET = {
  egy_2026: {
    currency: 'EGP', era: 2026,
    cities: {
      alexandria: {
        landPricePerSqm: 5000, landRange: { low: 3000, high: 12000 }, newBuildPricePerSqm: 30300,
        premiumNewBuildPerSqm: 45200, premiumArea: 'smouha',
        /* Two prices, two yields. The rental market quotes resale stock, so rentalYieldPct is on the resale price;
           a buyer of a new unit earns yieldOnNewBuildPct on the new-build price. New build sits BELOW resale here
           because the two describe different districts: 30,300 is the standard-district new build, 38,462 the
           resale average, and Smouha's new build is 45,200. */
        constructionCostPerSqm: 15000, constructionRange: { low: 12000, high: 18000 },
        constructionSource: 'reviewer: Egypt apartment construction 15,000 per sqm, band 12,000-18,000 (egy_cc), carried on the city because the sheet measures no city separately',
        resalePricePerSqm: 38462, rentalYieldPct: 4.73,
        yieldOnNewBuildPct: 6.01, verifiedRent: true,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 22750 },
        /* v498 commercial pairs, from the reviewer: Alexandria office and shop asking prices, Nov 2026 advert medians,
           no institutional report behind them, so they are asking prices and the card says so. */
        officeSalePerSqm: 42700, officeRentPerSqm: 206,
        shopSalePerSqm: 90000, shopRentPerSqm: 571,
        commercialSource: 'reviewer: Alexandria offices 42,700 sale / 206 rent per sqm and shops 90,000 sale, asking prices only; retail rent 571 per sqm per month is the area retail asking median, an individual shop ask and not a mall contract; Smouha retail rent 839',
        landBasis: 'ASKING, two live listings only: Smouha villa district 87,719 per plot sqm and an agricultural-road plot at 4,500. 5,000 is the low listing, used as the city figure because there is no district median in free sources',
        commercialCostBasis: 'PLACEHOLDER: 16,200 per sqm has no source. Labelled a placeholder on the card until a real commercial cost lands',
        source: 'reviewer: 19 Alexandria plot listings, new-build 30,300/sqm standard, Smouha 45,200; rent measured at 22,750'
      },
      new_cairo: {
        landPricePerSqm: 25000, landRange: { low: 25000, high: 33500 }, newBuildPricePerSqm: 67600,
        constructionCostPerSqm: 15000, constructionRange: { low: 12000, high: 18000 },
        constructionSource: 'reviewer: Egypt apartment construction 15,000 per sqm, band 12,000-18,000 (egy_cc), carried on the city because the sheet measures no city separately',
        resalePricePerSqm: null, rentalYieldPct: null, yieldOnNewBuildPct: null,
        /* the 25,000 land figure is the New Cairo one, and 67,600 is the Cairo/New Cairo new build; the rent is the
           Cairo-derived figure, unverified, and is carried here because the sheet measures no New Cairo rent */
        referenceUnit: { sizeSqm: 150, rentPerMonth: 26656 }, verifiedRent: false,
        officeSalePerSqm: 158100, officeRentPerSqm: 1200,
        shopSalePerSqm: 140000, shopRentPerSqm: 1379,
        commercialSource: 'reviewer: New Cairo offices 158,100 sale / 1,200 rent, Nov 2026 advert medians; shop sale 140,000 per sqm is the median of 2,923 listed shop units Aug 2026 (Togary 2026 says 180,000 at 200 m2, range 65,000-450,000), asking prices; retail rent 1,379 per sqm per month is the area retail asking median, an individual shop ask and not a mall contract',
        landBasis: 'ASKING per plot sqm, Beit Al Watan by district Jan 2026: 25,000 to 33,500. 25,000 is the BOTTOM of that range, used as the city figure',
        commercialCostBasis: 'PLACEHOLDER: 16,200 per sqm has no source. Labelled a placeholder on the card until a real commercial cost lands',
        source: 'reviewer: New Cairo plots at 25,000 per sqm land, Cairo/New Cairo new build 67,600; rent derived from Cairo, unverified'
      },
      cairo: {
        landPricePerSqm: 25000, landRange: { low: 25000, high: 33500 }, newBuildPricePerSqm: 67600,
        constructionCostPerSqm: 15000, constructionRange: { low: 12000, high: 18000 },
        constructionSource: 'reviewer: Egypt apartment construction 15,000 per sqm, band 12,000-18,000 (egy_cc), carried on the city because the sheet measures no city separately',
        resalePricePerSqm: 26667, rentalYieldPct: 7.99, yieldOnNewBuildPct: 3.15, verifiedRent: false,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 26656 },
        officeSalePerSqm: 158100, officeRentPerSqm: 1200,
        shopSalePerSqm: 140000, shopRentPerSqm: 1017,
        commercialSource: 'reviewer: New Cairo offices 158,100 sale / 1,200 rent, Nov 2026 advert medians; shop sale 140,000 per sqm median of 2,923 listed units Aug 2026, asking; retail rent 1,017 per sqm per month, area retail asking median, an individual shop ask and not a mall contract',
        landBasis: 'ASKING per plot sqm, Cairo districts Aug 2025 flats column: Maadi 11,750; Nasr City 9,200; Heliopolis 9,050; Sheikh Zayed 14,250; 6 October 2,600; Obour 7,200; Zamalek 43,500; Mohandessin 10,800; New Cairo 9,650. The city figure is New Cairo at 9,650 until a district is chosen',
        commercialCostBasis: 'PLACEHOLDER: 16,200 per sqm has no source. Labelled a placeholder on the card until a real commercial cost lands',
        source: 'reviewer: New Cairo plots and new-build 67,600/sqm, Nasr City resale 26,667; rent derived, unverified'
      }
    },
    country: {
      constructionCostPerSqm: 15000, constructionRange: { low: 12000, high: 18000 }, officeCostPerSqm: 16200,
      countryUnitSizeSqm: 150,
      salePricePerSqm: 39491, newBuildPricePerSqm: 39491, grossYieldPct: 4.94,
      referenceUnit: { sizeSqm: 150, rentPerMonth: 24644 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 800, high: 4000 }, source: 'egy_cc / nb_egy / hoa_egy'
    }
  },
  usa_2026: {
    currency: 'USD', era: 2026, cities: {},
    /* The only matched US pair is a single-family home: land 74 per sqm (a median 59,000 dollar lot over 794 sqm)
       and a new home at 2,098 per sqm. The 2,882 construction cost is an urban mid-rise hard cost, which is a
       different product, and there is no US land figure for an apartment block that anyone would stand behind.
       Land, construction and sale price therefore do not describe the same thing, so building refuses. A house has
       no common areas either, so the 0.82 net-to-gross allowance would not apply to it. Kept for the day the game
       builds houses rather than blocks. */
    buildRefused: 'Building in the USA refuses: the land, construction and sale price do not describe the same product. The only matched US pair is a single-family home, while the construction cost is an urban mid-rise figure, and there is no US land price for an apartment block.',
    country: {
      constructionCostPerSqm: 2882, constructionRange: { low: 2400, high: 3600 },
      countryUnitSizeSqm: 105.4,
      productType: 'single_family',
      landPricePerSqm: 74,
      landNote: 'single-family lot land: median US lot 59,000 dollars over 794 sqm. Not land for an apartment block.',
      salePricePerSqm: 2098, newBuildPricePerSqm: 2098,
      /* derived from the reference rent on the single-family price, unverified */
      grossYieldPct: 10.9,
      referenceUnit: { sizeSqm: 105.4, rentPerMonth: 2008 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 300, high: 700 }, source: 'rsmeans / nb_usa / gpf_usa / hoa_usa'
    }
  },
  jpn_2026: {
    currency: 'JPY', era: 2026,
    cities: {
      tokyo: {
        landPricePerSqm: 780000, landRange: { low: 387500, high: 3631400 },
        landNote: 'Tokyo 23 wards residential land, 2026 official land price survey, median; Katsushika 387,500 to Chiyoda 3,631,400',
        constructionCostPerSqm: 391434, constructionRange: { low: 340000, high: 450000 },
        constructionSource: 'reviewer: Japan apartment construction 391,434 per sqm (jpn_cc), carried on the city because the sheet measures no city separately',
        newBuildPricePerSqm: 1770817, resalePricePerSqm: null,
        rentalYieldPct: null, yieldOnNewBuildPct: 3.83, verifiedRent: false,
        referenceUnit: { sizeSqm: 75.05, rentPerMonth: 423684 },
        source: 'reviewer: measured Tokyo 3LDK pair, 75.05 sqm, rent implies 3.83% on new build'
      }
    },
    country: {
      constructionCostPerSqm: 391434, countryUnitSizeSqm: 75.05, salePricePerSqm: 881867, newBuildPricePerSqm: 881867, grossYieldPct: 3.83,
      referenceUnit: { sizeSqm: 75.05, rentPerMonth: 211237 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 27805, high: 27805 }, source: 'jpn_cc / nb_jpn / gpf_jpn / hoa_jpn'
    }
  },
  ind_2026: {
    currency: 'INR', era: 2026, cities: {},
    country: {
      constructionCostPerSqm: 24972, countryUnitSizeSqm: 85, salePricePerSqm: 538211, newBuildPricePerSqm: 538211, grossYieldPct: 5.35,
      referenceUnit: { sizeSqm: 85, rentPerMonth: 203958 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 2500, high: 8000 }, source: 'ind_cc / nb_ind / gpf_ind / hoa_ind'
    }
  }
};

/* One price in the two currencies a market can be read in. Currency lives on the market record, not on the country,
   so Egypt can carry a pound price and a dollar price for the same year once the exchange-rate series is wired. A
   market with no rate returns a null dollar price: nothing invents a conversion. */
export function marketPrices(market) {
  if (!market) return null;
  return {
    currency: market.currency,
    localPerSqm: market.newBuildPricePerSqm ?? null,
    usdPerSqm: market.usdNewBuildPricePerSqm ?? null,
    fxLocalPerUsd: market.fxLocalPerUsd ?? null,
    fxYear: market.fxYear ?? null
  };
}

/* Construction cost is a property of the place, not of the country: a city block carries its own figure, band and
   source, and the country figure is only the fallback for a market with no city block. A market with neither has no
   construction cost at all, and a build there refuses rather than borrowing a national number. */
export function constructionFor(market) {
  if (!market) return null;
  if (market.constructionCostPerSqm > 0) {
    return {
      perSqm: market.constructionCostPerSqm,
      range: market.constructionRange || null,
      source: market.constructionSource || market.source || null,
      fromCity: Boolean(market.fromCity)
    };
  }
  return null;
}

/* Sourced land series, keyed country_era, each { ratio, source }. Empty: no free annual land index is available for
   any of these countries yet, so no era other than the 2026 anchor has a land price. */
export const LAND_INDEX = {};

export function landIndexFor(country, era) {
  return LAND_INDEX[country + '_' + era] || null;
}

/* Years other than the anchor are the anchor scaled by the country's price index, and a year the series does not
   cover resolves to null: Egypt outside 2026, USA before 1970, UK before 1968, Japan after 2025, India before 2009.
   Callers must handle null. */
export function getMarket(country, era, city) {
  const exact = getMarketExact(country, era, cityId(city));
  if (exact) return exact;
  const base = PROPERTY_MARKET[country + '_2026'];
  if (!base) return null;
  const r = priceRatioFor(country, era);
  if (!r) {
    /* Past the last sourced year the market holds the last real figure and says so. Refusing outright left a player
       in 2027 unable to price a plot at all, and growing the number would invent a price nobody sourced. */
    if (Number(era) > 2026) {
      const heldAnchor = getMarketExact(country, 2026, cityId(city)) || { ...base.country, currency: base.currency };
      return { ...heldAnchor, era, held: true, heldAt: 2026, fromIndex: false };
    }
    /* v495 NO HOUSE-PRICE SERIES FOR THIS COUNTRY. The sourced ratio series covers the USA, the UK, Japan and India
       only, so every other country had no market before 2026 at all: no construction cost, therefore no materials bill,
       therefore an empty tender board for a 1987 player. Building costs are scaled here by the game's own general price
       index (the same deflator every other cost in the game uses), the market says which basis it used, and land stays
       refused because a general index is not a land index. */
    const anchorNoIdx = getMarketExact(country, 2026, cityId(city)) || { ...base.country, currency: base.currency };
    const pf = eraLocalCost(1000, country, era) / 1000;
    if (!(pf > 0)) return null;
    const sc = v => (typeof v === 'number' ? Math.round(v * pf) : v);
    const idx = {
      ...anchorNoIdx, era, fromIndex: true, indexRatio: pf, indexAnchorYear: 2026,
      indexBasis: 'general price index for this country and year, not a house-price series'
    };
    idx.salePricePerSqm = sc(anchorNoIdx.salePricePerSqm);
    idx.newBuildPricePerSqm = sc(anchorNoIdx.newBuildPricePerSqm);
    idx.resalePricePerSqm = sc(anchorNoIdx.resalePricePerSqm);
    idx.constructionCostPerSqm = sc(anchorNoIdx.constructionCostPerSqm);
    idx.officeCostPerSqm = sc(anchorNoIdx.officeCostPerSqm);
    if (anchorNoIdx.constructionRange) idx.constructionRange = { low: sc(anchorNoIdx.constructionRange.low), high: sc(anchorNoIdx.constructionRange.high) };
    if (anchorNoIdx.referenceUnit) idx.referenceUnit = { sizeSqm: anchorNoIdx.referenceUnit.sizeSqm, rentPerMonth: sc(anchorNoIdx.referenceUnit.rentPerMonth) };
    if (anchorNoIdx.hoaPerUnitMonth) idx.hoaPerUnitMonth = { low: sc(anchorNoIdx.hoaPerUnitMonth.low), high: sc(anchorNoIdx.hoaPerUnitMonth.high) };
    /* Land: no general index is a land index, so this market still has no land price. */
    idx.landPricePerSqm = null;
    idx.landIndexed = false;
    return idx;
  }
  const anchor = getMarketExact(country, 2026, cityId(city)) || { ...base.country, currency: base.currency };
  const scale = v => (typeof v === 'number' ? Math.round(v * r.ratio) : v);
  const scaled = { ...anchor, era, fromIndex: true, indexRatio: r.ratio, indexAnchorYear: r.anchorYear };
  scaled.salePricePerSqm = scale(anchor.salePricePerSqm);
  /* Land is NOT scaled by the house price index. Japanese land fell far harder than house prices after 1990, so a
     house-price ratio would put 1999 Tokyo land above today's 780,000, which is wrong by a wide margin. A year only
     gets a land price from a real land index; until one exists, the era has no land price and a build there refuses. */
  const li = landIndexFor(country, era);
  scaled.landPricePerSqm = li && anchor.landPricePerSqm != null ? Math.round(anchor.landPricePerSqm * li.ratio) : null;
  scaled.landIndexed = Boolean(li);
  scaled.newBuildPricePerSqm = scale(anchor.newBuildPricePerSqm);
  scaled.resalePricePerSqm = scale(anchor.resalePricePerSqm);
  if (anchor.referenceUnit) scaled.referenceUnit = { sizeSqm: anchor.referenceUnit.sizeSqm, rentPerMonth: scale(anchor.referenceUnit.rentPerMonth) };
  if (anchor.hoaPerUnitMonth) scaled.hoaPerUnitMonth = { low: scale(anchor.hoaPerUnitMonth.low), high: scale(anchor.hoaPerUnitMonth.high) };
  return scaled;
}

function getMarketExact(country, era, city) {
  const m = PROPERTY_MARKET[country + '_' + era];
  if (!m) return null;
  const refused = m.buildRefused ? { buildRefused: m.buildRefused } : {};
  /* The record carries a place for a dollar price and the local/USD rate beside the local price, per year, so a
     country can show both columns later without a rewrite. Nothing fills them yet: no rate is invented here. */
  const fx = { usdNewBuildPricePerSqm: null, fxLocalPerUsd: null, fxYear: null, ...(m.fx || {}) };
  if (city && m.cities[city]) return { key: country + '_' + era, currency: m.currency, era, ...m.country, ...m.cities[city], ...refused, ...fx, fromCity: true };
  if (!m.country) return null;
  return { key: country + '_' + era, currency: m.currency, era, ...m.country, ...refused, ...fx, fromCity: false };
}

/* Rent for one unit of a kind, from the market's reference unit. One place for rent; per sqm is display only. */
export function unitRentPerMonth(market, unitTypeId, city) {
  if (!market || !market.referenceUnit) return null;
  const size = unitSizeFor(city, unitTypeId, market);
  if (!size) return null;
  return Math.round(market.referenceUnit.rentPerMonth * (size / market.referenceUnit.sizeSqm));
}

export function rentPerSqm(rentPerMonth, sizeSqm) {
  if (!rentPerMonth || !sizeSqm) return null;
  return rentPerMonth / sizeSqm;
}
