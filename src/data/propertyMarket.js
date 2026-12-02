/* v491 Phase A step 1: the property market the construction company builds against.
   Money is in the country's own currency for the era shown. Figures come from the reviewer's numbers sheet
   (v2: numbers_sheet_v2-b39393a2.json). Estimates are not carried in: a field the sheet only estimates stays out
   of the table rather than becoming a made-up number.
   Price and rent are keyed by CITY with the country block as fallback, because yields spread widely inside one
   country (Cairo 8.10% against Alexandria 4.73%). Rent is stored as a whole-unit monthly figure on a reference
   unit; rent per sqm is derived for display only. Every year lookup goes through getMarket so a price index can
   replace the flat per-era value without touching callers. */

import { priceRatioFor } from './priceIndex.js';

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

/* Measured reference sizes by city. Anywhere not listed falls back to the global default above, which is invented. */
export const UNIT_SIZE_BY_CITY = {
  tokyo: 75.05, new_york: 105.4, london: 96.1, cairo: 150, alexandria: 150
};
export const CITY_SIZED_UNIT = 'apartment';

export function unitSizeFor(city, unitTypeId) {
  const t = UNIT_TYPES.find(u => u.id === unitTypeId);
  if (!t) return null;
  if (unitTypeId === CITY_SIZED_UNIT && city && UNIT_SIZE_BY_CITY[city]) return UNIT_SIZE_BY_CITY[city];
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
        resalePricePerSqm: 38462, rentalYieldPct: 4.73,
        yieldOnNewBuildPct: 6.01, verifiedRent: true,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 22750 },
        source: 'reviewer: 19 Alexandria plot listings, new-build 30,300/sqm standard, Smouha 45,200; rent measured at 22,750'
      },
      cairo: {
        landPricePerSqm: 25000, landRange: { low: 18500, high: 33500 }, newBuildPricePerSqm: 67600,
        resalePricePerSqm: 26667, rentalYieldPct: 7.99, yieldOnNewBuildPct: 3.15, verifiedRent: false,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 26656 },
        source: 'reviewer: New Cairo plots and new-build 67,600/sqm, Nasr City resale 26,667; rent derived, unverified'
      }
    },
    country: {
      constructionCostPerSqm: 15000, constructionRange: { low: 12000, high: 18000 }, officeCostPerSqm: 16200,
      salePricePerSqm: 39491, newBuildPricePerSqm: 39491, grossYieldPct: 4.94,
      referenceUnit: { sizeSqm: 150, rentPerMonth: 24644 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 800, high: 4000 }, source: 'egy_cc / nb_egy / hoa_egy'
    }
  },
  usa_2026: {
    currency: 'USD', era: 2026, cities: {},
    country: {
      constructionCostPerSqm: 2882, salePricePerSqm: 3407, newBuildPricePerSqm: 3407, grossYieldPct: 6.71,
      landPricePerSqm: 74,
      /* LOOSE MATCH: a median 59,000 dollar lot over 794 sqm is suburban lot land, priced against a national average
         sale price. Dense-city land would not work on this figure, so it is the weakest pair in the table. */
      landNote: 'median US lot 59,000 dollars over 794 sqm, suburban lot land against a national sale price',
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
        newBuildPricePerSqm: 1770817, resalePricePerSqm: null,
        rentalYieldPct: null, yieldOnNewBuildPct: 3.83, verifiedRent: false,
        referenceUnit: { sizeSqm: 75.05, rentPerMonth: 423684 },
        source: 'reviewer: measured Tokyo 3LDK pair, 75.05 sqm, rent implies 3.83% on new build'
      }
    },
    country: {
      constructionCostPerSqm: 391434, salePricePerSqm: 881867, newBuildPricePerSqm: 881867, grossYieldPct: 3.83,
      referenceUnit: { sizeSqm: 75.05, rentPerMonth: 211237 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 27805, high: 27805 }, source: 'jpn_cc / nb_jpn / gpf_jpn / hoa_jpn'
    }
  },
  ind_2026: {
    currency: 'INR', era: 2026, cities: {},
    country: {
      constructionCostPerSqm: 24972, salePricePerSqm: 538211, newBuildPricePerSqm: 538211, grossYieldPct: 5.35,
      referenceUnit: { sizeSqm: 85, rentPerMonth: 203958 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 2500, high: 8000 }, source: 'ind_cc / nb_ind / gpf_ind / hoa_ind'
    }
  }
};

/* Years other than the anchor are the anchor scaled by the country's price index, and a year the series does not
   cover resolves to null: Egypt outside 2026, USA before 1970, UK before 1968, Japan after 2025, India before 2009.
   Callers must handle null. */
export function getMarket(country, era, city) {
  const exact = getMarketExact(country, era, city);
  if (exact) return exact;
  const base = PROPERTY_MARKET[country + '_2026'];
  if (!base) return null;
  const r = priceRatioFor(country, era);
  if (!r) return null;
  const anchor = getMarketExact(country, 2026, city) || { ...base.country, currency: base.currency };
  const scale = v => (typeof v === 'number' ? Math.round(v * r.ratio) : v);
  const scaled = { ...anchor, era, fromIndex: true, indexRatio: r.ratio, indexAnchorYear: r.anchorYear };
  scaled.salePricePerSqm = scale(anchor.salePricePerSqm);
  scaled.landPricePerSqm = scale(anchor.landPricePerSqm);
  scaled.newBuildPricePerSqm = scale(anchor.newBuildPricePerSqm);
  scaled.resalePricePerSqm = scale(anchor.resalePricePerSqm);
  if (anchor.referenceUnit) scaled.referenceUnit = { sizeSqm: anchor.referenceUnit.sizeSqm, rentPerMonth: scale(anchor.referenceUnit.rentPerMonth) };
  if (anchor.hoaPerUnitMonth) scaled.hoaPerUnitMonth = { low: scale(anchor.hoaPerUnitMonth.low), high: scale(anchor.hoaPerUnitMonth.high) };
  return scaled;
}

function getMarketExact(country, era, city) {
  const m = PROPERTY_MARKET[country + '_' + era];
  if (!m) return null;
  if (city && m.cities[city]) return { key: country + '_' + era, currency: m.currency, era, ...m.country, ...m.cities[city], fromCity: true };
  if (!m.country) return null;
  return { key: country + '_' + era, currency: m.currency, era, ...m.country, fromCity: false };
}

/* Rent for one unit of a kind, from the market's reference unit. One place for rent; per sqm is display only. */
export function unitRentPerMonth(market, unitTypeId, city) {
  if (!market || !market.referenceUnit) return null;
  const size = unitSizeFor(city, unitTypeId);
  if (!size) return null;
  return Math.round(market.referenceUnit.rentPerMonth * (size / market.referenceUnit.sizeSqm));
}

export function rentPerSqm(rentPerMonth, sizeSqm) {
  if (!rentPerMonth || !sizeSqm) return null;
  return rentPerMonth / sizeSqm;
}
