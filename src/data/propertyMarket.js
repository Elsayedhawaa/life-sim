/* v491 Phase A step 1: the property market the construction company builds against.
   Money is in the country's own currency for the era shown. Figures come from the reviewer's numbers sheet
   (v2: numbers_sheet_v2-b39393a2.json). Estimates are not carried in: a field the sheet only estimates stays out
   of the table rather than becoming a made-up number.
   Price and rent are keyed by CITY with the country block as fallback, because yields spread widely inside one
   country (Cairo 8.10% against Alexandria 4.73%). Rent is stored as a whole-unit monthly figure on a reference
   unit; rent per sqm is derived for display only. Every year lookup goes through getMarket so a price index can
   replace the flat per-era value without touching callers. */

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

/* Sourced land prices per sqm where the reviewer has them. Alexandria is still being measured, so it keeps the
   derived residual in src/systems/propertyDev.js until a figure lands. */
export const LAND_PRICE_PER_SQM = {
  cairo: { value: 25000, range: { low: 18500, high: 33500 }, source: 'reviewer: Cairo residential plots, working figure' }
};

/* verifiedRent sits with the rent it describes: on the city entry where a city has its own, on the country block
   where the fallback carries the rent. */
export const PROPERTY_MARKET = {
  egypt_2026: {
    currency: 'EGP', era: 2026,
    cities: {
      alexandria: {
        salePricePerSqm: 38462, grossYieldPct: 4.73, verifiedRent: true,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 22750 },
        source: 'reviewer: Alexandria Smouha listings, 150 sqm at E£19,000-26,500'
      },
      cairo: {
        salePricePerSqm: 39491, grossYieldPct: 8.10, verifiedRent: false,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 26656 },
        source: 'nb_egy price, Cairo Nasr City yield 8.10%'
      }
    },
    country: {
      constructionCostPerSqm: 6500, salePricePerSqm: 39491, grossYieldPct: 4.94,
      referenceUnit: { sizeSqm: 150, rentPerMonth: 24644 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 800, high: 4000 }, source: 'egy_cc / nb_egy / hoa_egy'
    }
  },
  usa_2026: {
    currency: 'USD', era: 2026, cities: {},
    country: {
      constructionCostPerSqm: 2882, salePricePerSqm: 3407, grossYieldPct: 6.71,
      referenceUnit: { sizeSqm: 105.4, rentPerMonth: 2008 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 300, high: 700 }, source: 'rsmeans / nb_usa / gpf_usa / hoa_usa'
    }
  },
  japan_2026: {
    currency: 'JPY', era: 2026, cities: {},
    country: {
      constructionCostPerSqm: 391434, salePricePerSqm: 881867, grossYieldPct: 3.83,
      referenceUnit: { sizeSqm: 75.05, rentPerMonth: 234639 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 27805, high: 27805 }, source: 'jpn_cc / nb_jpn / gpf_jpn / hoa_jpn'
    }
  },
  india_2026: {
    currency: 'INR', era: 2026, cities: {},
    country: {
      constructionCostPerSqm: 24972, salePricePerSqm: 538211, grossYieldPct: 5.35,
      referenceUnit: { sizeSqm: 85, rentPerMonth: 189903 }, verifiedRent: false,
      hoaPerUnitMonth: { low: 2500, high: 8000 }, source: 'ind_cc / nb_ind / gpf_ind / hoa_ind'
    }
  }
};

/* Japan 1999 and UK 2010 have no sourced figures, so they resolve to null and callers must handle that. */
export function getMarket(country, era, city) {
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
