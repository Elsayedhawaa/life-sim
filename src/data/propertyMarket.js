/* v491 Phase A step 1: the property market the construction company will build against.
   Money is in the country's own currency for the era shown. Every figure here is sourced from the reviewer's
   numbers sheet v1.1 (numbers_sheet_v1_1-c7ad6005.json); estimates are not carried in, so a field the sheet only
   estimates stays null with a note instead of a made-up number.
   Price and rent are keyed by CITY, with the country entry as fallback, because yields spread widely inside one
   country (Cairo 8.1% against Alexandria 4.73%). Rent is stored as a whole-unit monthly figure on a reference
   unit; rent per sqm is derived for display only. */

/* Unit kinds a plot can carry. sizeSqm is the default gross internal area for one unit of that kind. */
export const UNIT_TYPES = [
  { id: 'apartment', label: 'Apartment', sizeSqm: 120 },
  { id: 'studio', label: 'Studio', sizeSqm: 45 },
  { id: 'duplex', label: 'Duplex', sizeSqm: 210 },
  { id: 'penthouse', label: 'Penthouse floor', sizeSqm: 260 },
  { id: 'villa', label: 'Villa', sizeSqm: 320 },
  { id: 'townhouse', label: 'Townhouse', sizeSqm: 180 },
  { id: 'house', label: 'Standalone house', sizeSqm: 240 },
  { id: 'retail_ground', label: 'Retail unit (ground floor)', sizeSqm: 90 }
];

/* What each project kind may contain. Data, not branches: a new project kind is a new row. */
export const PROJECT_TYPES = [
  { id: 'apartment_tower', label: 'Apartment tower', units: ['apartment', 'studio', 'duplex', 'penthouse'], amenitySet: 'tower' },
  { id: 'office_building', label: 'Office building', units: ['retail_ground'], amenitySet: 'tower' },
  { id: 'gated_community', label: 'Gated community', units: ['villa', 'townhouse', 'house', 'apartment'], amenitySet: 'compound' },
  { id: 'mixed_use', label: 'Mixed use', units: ['retail_ground', 'apartment', 'studio'], amenitySet: 'tower' }
];

/* One amenity table shared by every project kind; amenitySets decide which are offered where. */
export const AMENITY_SETS = {
  tower: ['underground_garage', 'sky_pool', 'terrace', 'gym', 'security', 'waste_collection', 'ev_charging', 'backup_generator', 'concierge'],
  compound: ['pool', 'park', 'security', 'waste_collection', 'clubhouse', 'retail_units', 'playground', 'sports_court', 'ev_charging', 'backup_generator']
};

/* Markets. verifiedRent marks a city whose rent was checked against local listings. */
export const PROPERTY_MARKET = {
  egypt_2026: {
    currency: 'EGP', era: 2026, verifiedRent: true,
    cities: {
      alexandria: {
        salePricePerSqm: 38462, referenceUnit: { sizeSqm: 120, rentPerMonth: 19000 }, grossYieldPct: 4.94,
        source: 'nb_egy / aqar_smouha'
      }
    },
    country: {
      constructionCostPerSqm: 6500, salePricePerSqm: 39491, grossYieldPct: 4.94,
      hoaPerUnitMonth: { low: 800, high: 4000 }, source: 'egy_cc / nb_egy / hoa_egy'
    }
  },
  usa_2026: {
    currency: 'USD', era: 2026, verifiedRent: false,
    cities: {},
    country: {
      constructionCostPerSqm: 2882, salePricePerSqm: 3407, grossYieldPct: 6.71,
      referenceUnit: { sizeSqm: 120, rentPerMonth: 2286 }, hoaPerUnitMonth: { low: 300, high: 700 },
      source: 'rsmeans / nb_usa / gpf_usa / hoa_usa'
    }
  },
  japan_2026: {
    currency: 'JPY', era: 2026, verifiedRent: false,
    cities: {},
    country: {
      constructionCostPerSqm: 391434, salePricePerSqm: 881867, grossYieldPct: 4.24,
      referenceUnit: { sizeSqm: 120, rentPerMonth: 373920 }, hoaPerUnitMonth: { low: 27805, high: 27805 },
      source: 'jpn_cc / nb_jpn / gpf_jpn / hoa_jpn'
    }
  },
  india_2026: {
    currency: 'INR', era: 2026, verifiedRent: false,
    cities: {},
    country: {
      constructionCostPerSqm: 24972, salePricePerSqm: 538211, grossYieldPct: 5.26,
      referenceUnit: { sizeSqm: 120, rentPerMonth: 283080 }, hoaPerUnitMonth: { low: 2500, high: 8000 },
      source: 'ind_cc / nb_ind / gpf_ind / hoa_ind'
    }
  }
};

/* Cities the sheet has not measured are absent, not guessed: japan_1999 and uk_2010 have no sourced figures. */

export function getMarket(country, era, city) {
  const key = country + '_' + era;
  const m = PROPERTY_MARKET[key];
  if (!m) return null;
  if (city && m.cities[city]) return { key, currency: m.currency, verifiedRent: m.verifiedRent, ...m.cities[city], fromCity: true };
  if (!m.country) return null;
  return { key, currency: m.currency, verifiedRent: m.verifiedRent, ...m.country, fromCity: false };
}

/* Rent for one unit of a kind, from the city reference unit. One place for rent; per sqm is display only. */
export function unitRentPerMonth(market, unitTypeId) {
  const t = UNIT_TYPES.find(u => u.id === unitTypeId);
  if (!t || !market || !market.referenceUnit) return null;
  return Math.round(market.referenceUnit.rentPerMonth * (t.sizeSqm / market.referenceUnit.sizeSqm));
}

export function rentPerSqm(rentPerMonth, sizeSqm) {
  if (!rentPerMonth || !sizeSqm) return null;
  return rentPerMonth / sizeSqm;
}
