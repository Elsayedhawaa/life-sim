/* v491 Phase A step 1: the property market the construction company builds against.
   Money is in the country's own currency for the era shown. Figures come from the reviewer's numbers sheet
   (v2: numbers_sheet_v2-b39393a2.json). Estimates are not carried in: a field the sheet only estimates stays out
   of the table rather than becoming a made-up number.
   Price and rent are keyed by CITY with the country block as fallback, because yields spread widely inside one
   country (Cairo 8.10% against Alexandria 4.73%). Rent is stored as a whole-unit monthly figure on a reference
   unit; rent per sqm is derived for display only. Every year lookup goes through getMarket so a price index can
   replace the flat per-era value without touching callers. */

import { priceRatioFor } from './priceIndex.js';
import { COUNTRIES, missingCountry } from './countries.js';
import { eraLocalCost } from './economy.js';
import { residentialYieldFor, RESIDENTIAL_YIELD_ANCHORS } from './residentialYields.js';

/* Unit kinds a plot can carry. sizeSqm is the global default gross internal area for one unit of that kind. */
import { LAND_ROWS, SALE_PRICES, RETAIL_RENT_ROWS, MALL_RENT, MALL_DIRECTION, MALL_SALE, BUILD_GRADES, bestLandRow, landPriceOf, premiumLandRows, landChoices, ordinarySaleFor, pairableLandRow, apartmentsAllowed, buildCostForGrade } from './egyptDevelopmentCosts.js';

export const UNIT_TYPES = [
  { id: 'apartment', label: 'Apartment', sizeSqm: 120 },
  { id: 'studio', label: 'Studio', sizeSqm: 45 },
  { id: 'duplex', label: 'Duplex', sizeSqm: 210 },
  { id: 'penthouse', label: 'Penthouse floor', sizeSqm: 260 },
  { id: 'villa', label: 'Villa', sizeSqm: 320 },
  { id: 'townhouse', label: 'Townhouse', sizeSqm: 180 },
  { id: 'house', label: 'Standalone house', sizeSqm: 240 },
  { id: 'office', label: 'Office unit', sizeSqm: 200 },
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
        landPricePerSqm: 5469, landRange: { low: 1600, high: 108108 }, newBuildPricePerSqm: 30300,
        premiumNewBuildPerSqm: 45200, premiumArea: 'smouha',
        /* Two prices, two yields. The rental market quotes resale stock, so rentalYieldPct is on the resale price;
           a buyer of a new unit earns yieldOnNewBuildPct on the new-build price. New build sits BELOW resale here
           because the two describe different districts: 30,300 is the standard-district new build, 38,462 the
           resale average, and Smouha's new build is 45,200. */
        constructionCostPerSqm: 9850, constructionRange: { low: 8200, high: 11500 },
        constructionSource: 'varnda.com, 26 Nov 2026: all-in mid residential 8,200-11,500 a gross sqm (structure 3,500-5,500 plus mid finishing 4,700-6,000), midpoint 9,850; elemaneg.com, 30 Oct 2026, structure plus medium finish 8,000-12,000. Egypt-wide: no city figure is published',
        resalePricePerSqm: 38462, rentalYieldPct: 4.73,
        yieldOnNewBuildPct: 6.01, verifiedRent: true,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 22750 },
        /* v498 commercial pairs, from the reviewer: Alexandria office and shop asking prices, Nov 2026 advert medians,
           no institutional report behind them, so they are asking prices and the card says so. */
        officeSalePerSqm: 42700, officeRentPerSqm: 206,
        shopSalePerSqm: 90000, shopRentPerSqm: 571,
        commercialSource: 'reviewer: Alexandria offices 42,700 sale / 206 rent per sqm and shops 90,000 sale, asking prices only; retail rent 571 per sqm per month is the area retail asking median, an individual shop ask and not a mall contract; Smouha retail rent 839',
        landBasis: 'ASKING per plot sqm. The city figure, 5,469, is the median of the nine ordinary district rows in the sheet (Ameriya 1,600, Borg El Arab 2,400, Maamura 2,493, Smouha New 4,500, Agami 5,469, Sidi Gaber 19,718, San Stefano 27,307, Miami Mahmoud El-Eissawy 29,000, Asafra 108,108), live 2 Dec 2026, mostly single or few listings; the premium Smouha villa street and Miami Jadida rows are left out',
        landCityNote: 'Alexandria has no city land price. Its districts run from 1,600 (Ameriya) to 108,108 (Asafra) a plot m2, so the city figure is the median of nine ordinary district rows, live 2 Dec 2026. Your district row is the price that matters.',
        buildNote: 'No Alexandria construction figure was found, so Alexandria uses the same Egypt-wide band as Cairo. Tashteeby (26 Sep 2026, tashteeby.com/en/eg/alexandria-finishing-cost) prices Alexandria at Greater Cairo prices: materials sell at near the same prices, labour is close, slightly lower for some trades.',
        commercialCostBasis: 'PLACEHOLDER: 16,200 per sqm has no source. Labelled a placeholder on the card until a real commercial cost lands',
        source: 'reviewer: 19 Alexandria plot listings, new-build 30,300/sqm standard, Smouha 45,200; rent measured at 22,750'
      },
      new_cairo: {
        landPricePerSqm: 20176, landRange: { low: 20176, high: 33500 }, newBuildPricePerSqm: 35100,
        constructionCostPerSqm: 9850, constructionRange: { low: 8200, high: 11500 },
        constructionSource: 'varnda.com, 26 Nov 2026: all-in mid residential 8,200-11,500 a gross sqm (structure 3,500-5,500 plus mid finishing 4,700-6,000), midpoint 9,850; elemaneg.com, 30 Oct 2026, structure plus medium finish 8,000-12,000. Egypt-wide: no city figure is published',
        resalePricePerSqm: null, rentalYieldPct: null, yieldOnNewBuildPct: null,
        /* the 20,176 land figure is the New Cairo listing median, and 35,100 is the Fifth Settlement street new-build ask (the 67,600 compound average is gone); the rent is the
           Cairo-derived figure, unverified, and is carried here because the sheet measures no New Cairo rent */
        referenceUnit: { sizeSqm: 150, rentPerMonth: 26656 }, verifiedRent: false,
        officeSalePerSqm: 158100, officeRentPerSqm: 1200,
        shopSalePerSqm: 140000, shopRentPerSqm: 1379,
        commercialSource: 'reviewer: New Cairo offices 158,100 sale / 1,200 rent, Nov 2026 advert medians; shop sale 140,000 per sqm is the median of 2,923 listed shop units Aug 2026 (Togary 2026 says 180,000 at 200 m2, range 65,000-450,000), asking prices; retail rent 1,379 per sqm per month is the area retail asking median, an individual shop ask and not a mall contract',
        landBasis: 'ASKING per plot sqm: the live New Cairo listing median, 20,176 across 18 listings, 2 Dec 2026 (aqarmap, propertyfinder). Beit Al Watan asked 25,000 to 33,500 by district, Jan 2026, above it',
        commercialCostBasis: 'PLACEHOLDER: 16,200 per sqm has no source. Labelled a placeholder on the card until a real commercial cost lands',
        source: 'New Cairo plots at 20,176 per sqm land (live listing median, 2 Dec 2026, aqarmap and propertyfinder); new build 35,100 per sqm, the median of six Fifth Settlement street asks (aqaripost, 13 May 2026); rent derived from Cairo, unverified'
      },
      cairo: {
        landPricePerSqm: 20176, landRange: { low: 20176, high: 33500 }, newBuildPricePerSqm: 35100,
        constructionCostPerSqm: 9850, constructionRange: { low: 8200, high: 11500 },
        constructionSource: 'varnda.com, 26 Nov 2026: all-in mid residential 8,200-11,500 a gross sqm (structure 3,500-5,500 plus mid finishing 4,700-6,000), midpoint 9,850; elemaneg.com, 30 Oct 2026, structure plus medium finish 8,000-12,000. Egypt-wide: no city figure is published',
        resalePricePerSqm: 26667, rentalYieldPct: 7.99, yieldOnNewBuildPct: 6.08, verifiedRent: false,
        referenceUnit: { sizeSqm: 150, rentPerMonth: 26656 },
        officeSalePerSqm: 158100, officeRentPerSqm: 1200,
        shopSalePerSqm: 140000, shopRentPerSqm: 1017,
        commercialSource: 'reviewer: New Cairo offices 158,100 sale / 1,200 rent, Nov 2026 advert medians; shop sale 140,000 per sqm median of 2,923 listed units Aug 2026, asking; retail rent 1,017 per sqm per month, area retail asking median, an individual shop ask and not a mall contract',
        landBasis: 'ASKING per plot sqm. The city figure, 20,176, is the live New Cairo listing median across 18 listings, 2 Dec 2026 (aqarmap, propertyfinder); Beit Al Watan asked 25,000 to 33,500 by district, Jan 2026, above it. It replaced the old 9,650 city article figure. Other Cairo districts, Aug 2025 flats column: Maadi 11,750; Nasr City 9,200; Heliopolis 9,050; Sheikh Zayed 14,250; 6 October 2,600; Obour 7,200; Zamalek 43,500; Mohandessin 10,800',
        commercialCostBasis: 'PLACEHOLDER: 16,200 per sqm has no source. Labelled a placeholder on the card until a real commercial cost lands',
        source: 'Cairo reads one basis, the Fifth Settlement one: land 20,176 per sqm (live listing median, 2 Dec 2026), new build 35,100 per sqm (median of six street asks, aqaripost, 13 May 2026). The 26,667 is the Nasr City asking median of ready (resale) flats, on-wan.com, 31 Oct 2026, kept as the resale figure only; rent derived, unverified'
      }
    },
    country: {
      constructionCostPerSqm: 9850, constructionRange: { low: 8200, high: 11500 }, officeCostPerSqm: 16200,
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
/* Modelled property rows for the 14 countries with no market row (only egy/usa/jpn/ind
   above are measured-sheet rows and stay untouched). One simple rule from the country's
   own basket and yield, derived in code and labelled modelled, no empirical source:
   the reference unit is a 90 m2 home renting at monthlyBasket2026.rentStandard, the
   gross yield is the country's 2026 residential yield, so
     sale = newBuild = round(rentStandard * 12 / (grossYieldPct / 100) / 90) per m2,
     construction = round(sale * 0.55), range +-20%,
     HOA = 5%-15% of rentStandard a month (the table invariant every country carries).
   verifiedRent is false. There is deliberately NO landPricePerSqm: a general index is
   not a land index, so land stays refused in these countries exactly as before. */
export const MODELLED_PROPERTY_COUNTRIES = ['sau', 'uae', 'gbr', 'deu', 'can', 'aus', 'nld', 'fra', 'ita', 'sgp', 'bra', 'che', 'swe', 'tur'];
for (const country of MODELLED_PROPERTY_COUNTRIES) {
  if (PROPERTY_MARKET[country + '_2026']) continue;
  const c = COUNTRIES[country];
  const rentStandard = c.monthlyBasket2026.rentStandard;
  const grossYieldPct = residentialYieldFor(country, 2026).pct;
  const salePricePerSqm = Math.round(rentStandard * 12 / (grossYieldPct / 100) / 90);
  const constructionCostPerSqm = Math.round(salePricePerSqm * 0.55);
  PROPERTY_MARKET[country + '_2026'] = {
    currency: c.currency, era: 2026, cities: {},
    country: {
      constructionCostPerSqm,
      constructionRange: { low: Math.round(constructionCostPerSqm * 0.8), high: Math.round(constructionCostPerSqm * 1.2) },
      countryUnitSizeSqm: 90,
      salePricePerSqm, newBuildPricePerSqm: salePricePerSqm, grossYieldPct,
      referenceUnit: { sizeSqm: 90, rentPerMonth: rentStandard }, verifiedRent: false,
      hoaPerUnitMonth: { low: Math.round(rentStandard * 0.05), high: Math.round(rentStandard * 0.15) },
      basis: 'modelled',
      source: `Estimate, no published source: 90 m2 reference unit at rentStandard ${rentStandard} ${c.currency}/month and 2026 gross yield ${grossYieldPct}% give sale/new-build round(${rentStandard} * 12 / (${grossYieldPct} / 100) / 90) = ${salePricePerSqm} per m2; construction round(sale * 0.55) = ${constructionCostPerSqm}, range +-20%; HOA 5%-15% of rentStandard. No land price: land stays refused.`
    }
  };
}

/* One price in the two currencies a market can be read in. Currency lives on the market record, not on the country,
   so Egypt can carry a pound price and a dollar price for the same year once the exchange-rate series is wired. A
   market with no rate returns a null dollar price: nothing invents a conversion. */
/* v498 COMMERCIAL BY DISTRICT. A build type is priced from its own sheet: an office floor never borrows the
   residential per sqm and a shop never borrows the office. Every figure carries where it came from and whether it
   is a report or an asking price, because the two are not the same claim. Sourced Nov 2026 unless stated. */
export const COMMERCIAL_MARKET = {
  egy_2026: {
    cairo: {
      shop: { rentPerSqm: 1017, basis: 'asking', source: 'ejarat.com price index, Cairo governorate median asking rent 1,017 EGP a sq m a month, median of 495 live ads, 21 Nov 2026', date: '2026-11-21' }
    },
    new_cairo: {
      office: { salePerSqm: 158100, rentPerSqm: 1200, basis: 'asking', source: 'Truhaus, New Cairo office adverts, Property Finder Egypt, 19 Nov 2026, medians' },
      office_grade_a: { rentPerSqm: 1454, basis: 'report', source: 'reviewer: Knight Frank Q2 2026 Grade A Cairo rent' },
      shop: { salePerSqm: 229900, rentPerSqm: 1286, basis: 'asking', source: 'Truhaus, 235 New Cairo shop rent adverts, Property Finder Egypt, 19 Nov 2026, median asking rent 1,286 EGP a sq m a month' },
      /* v703 - EGYPT HAD NO INDUSTRIAL ROW AT ALL. Every warehouse, roastery and yard in the country was priced by a special
         case in commercialRentPerSqm that held the SANAD figure in code and moved it city to city by the ratio each city's
         shop rent bears to Cairo's. The figure was sourced - SANAD warehouse leases, 30 Oct 2026, median 200 EGP a square
         metre a month for a ready warehouse in 10th of Ramadan - but it lived in a branch rather than in a row, which is how
         a country ends up with a rent no table shows. It is a row now, at exactly the figure the branch produced, so no
         number moves: New Cairo 200, Fifth Settlement 200 (no shop row of its own, so the ratio is 1), Alexandria 71. */
      industrial: { rentPerSqm: 200, basis: 'asking', source: 'SANAD warehouse leases, 30 Oct 2026, median 200 EGP a m2 a month for a ready warehouse in 10th of Ramadan', date: '2026-10' }
    },
    fifth_settlement: {
      office: { salePerSqm: 210000, rentPerSqm: 1502, basis: 'asking', source: 'reviewer: Fifth Settlement office adverts, Nov 2026 medians' },
      industrial: { rentPerSqm: 200, basis: 'asking', source: 'SANAD warehouse leases, 30 Oct 2026, median 200 EGP a m2 a month in 10th of Ramadan; no shop row for this city, so no city ratio is applied', date: '2026-10' }
    },
    alexandria: {
      office: { salePerSqm: 42700, rentPerSqm: 206, basis: 'asking', source: 'reviewer: Alexandria office adverts; asking prices only, no institutional report' },
      shop: { salePerSqm: 90000, rentPerSqm: 459, basis: 'asking', source: 'reviewer: Alexandria shop adverts; asking prices only, no institutional report' },
      industrial: { rentPerSqm: 71, basis: 'asking', source: 'SANAD warehouse leases, 30 Oct 2026, median 200 EGP a m2 a month in 10th of Ramadan, moved to Alexandria by the ratio its shop rent (459) bears to New Cairo (1286)', date: '2026-10' }
    }
  },
  /* v697 - A COUNTRY WITH NO CITY SHEET READS ITS NATIONAL FIGURE, NOT A USD BASELINE. The United States had no sheet at
     all, so every US unit fell through to the placeholder in businessPremises (300 USD a month for a 45 m2 shop, 450 for a
     60 m2 office) and a nine-lawyer practice paid 315 a month of rent against 125,069 of billings. The placeholder is not a
     measurement: 300 a month for 45 m2 is 6.67 a square metre a month, 80 a square metre a year, against a national retail
     asking rent of 25.01 a square foot a year, which is 22.4 a square metre a month. Both rows below are national asking
     rents, converted from a square foot a year to a square metre a month (x 10.7639 / 12), and they are national figures
     used for every US city: no US city sheet is sourced, and a city row would be better than this one. */
  usa_2026: {
    _national: {
      office: { rentPerSqm: 29.5, basis: 'asking', source: 'CommercialCafe, US average office asking rent 32.86 USD a sq ft a year full-service equivalent, December 2025, x 10.7639 / 12', date: '2025-12' },
      shop: { rentPerSqm: 22.4, basis: 'asking', source: 'Cushman & Wakefield US Retail MarketBeat Q3 2025, national asking rent 25.01 USD a sq ft a year, x 10.7639 / 12', date: '2025-Q3' },
      /* v705 - THE UNITED STATES HAD NO INDUSTRIAL ROW, so a yard trade (enterprise_construction) could not open there at
         all: the country was priced for shops and offices and nothing else. CBRE's U.S. Industrial Figures Q4 2025 puts the
         national net asking rent at 10.85 USD a square foot a year, which is 9.73 a square metre a month (x 10.7639 / 12). */
      industrial: { rentPerSqm: 9.73, basis: 'asking', source: 'CBRE U.S. Industrial Figures Q4 2025, national net asking rent 10.85 USD a sq ft a year, x 10.7639 / 12', date: '2025-Q4' }
    }
  },
  /* v705 - JAPAN AND GERMANY, CITY ROWS ONLY, BECAUSE THAT IS WHAT THE SOURCES GIVE. A country with one sourced city is not
     a country with a national rent: the cities the game places businesses in that have no row stay closed rather than take
     their neighbour's number, which is the ruling of 5 Dec 2026.
     TOKYO SHOPS. AtHome's 2025 first-half survey of rental shop listings (50 tsubo and under, within ten minutes of a
     station, in nine Tokyo areas) reports the median asking rent including common fees: 25,729 JPY a tsubo a month for
     ground-floor units, 21,716 for units above or below ground, 28,418 where a restaurant is permitted and 19,270 where it
     is not. The row is the ground-floor median, 25,729 a tsubo, converted at 3.30579 square metres to the tsubo:
     7,783 JPY a square metre a month. It is a listing median, not a prime headline.
     https://www.athome.co.jp/corporate/news/data/market/kashitenpo-2025-firsthalf/
     BERLIN OFFICES. Angermann's Berlin office market report for the whole of 2025 puts the average rent at 26.90 EUR a
     square metre a month against a 46.10 prime, which is the average the row carries and the prime it does not. */
  jpn_2026: {
    tokyo: {
      shop: { rentPerSqm: 7783, basis: 'asking', source: 'AtHome, 50 tsubo and under rental shop listings, Tokyo nine areas, Apr-Sep 2025, median asking ground-floor rent 25,729 JPY a tsubo a month, / 3.30579', date: '2025-H1' },
      /* v739 - TOKYO OFFICES. Miki Shoji's monthly office market survey puts the Tokyo average asking rent for October 2026 at
         24,245 JPY a tsubo a month across the five central wards, which at 3.30579 square metres to the tsubo is 7,334 JPY a
         square metre a month. It is the AVERAGE the survey publishes, not a Grade A headline, because a generic practice is
         what the game opens and a prime figure would be the wrong population. https://e-miki.com/rent/tokyo.html */
      office: { rentPerSqm: 7334, basis: 'asking', source: 'Miki Shoji office market survey, Tokyo five central wards, October 2026, average asking rent 24,245 JPY a tsubo a month / 3.30579', date: '2026-10' }
    }
  },
  /* v706 - PARIS SHOPS. Point de Vente's March 2026 reading of the Paris commercial market puts the median observed rent on
     a Paris shop at 43.62 EUR a square metre a month (about 523 a year), against an ILC of 137.09 in the third quarter of
     2025. It is a median of what shops actually pay, not a prime pitch: the axes the article names as prime are the ones the
     row leaves out. Paris is the only French city with a sourced row, so Lyon, Marseille, Toulouse and Bordeaux stay closed.
     https://www.pointdevente.fr/fr/actualites/l-immobilier-commercial-a-paris-analyse-point-de-vente-de-mars-2026-a648 */
  fra_2026: {
    /* v739 - FRANCE HAD A PARIS SHOP ROW AND NO OFFICE ROW AT ALL, so every French practice was priced off a converted US
       baseline. ImmoStat's third-quarter 2026 result - the joint survey of BNP Paribas Real Estate, CBRE, JLL and Cushman &
       Wakefield - puts the average facial rent for second-hand Ile-de-France offices at 449 EUR a square metre a year, which is
       37.42 a square metre a month. It is an AVERAGE across transactions, not a prime headline, and it is Ile-de-France rather
       than national, so the row says both. https://www.immostat.com/resultats-immostat-pour-le-t3-2026/ */
    _national: {
      office: { rentPerSqm: 37.42, basis: 'achieved', source: 'ImmoStat, Ile-de-France offices, Q3 2026, average facial rent 449 EUR a sq m a year for second-hand space, / 12', date: '2026-Q3' }
    },
    paris: {
      shop: { rentPerSqm: 43.62, basis: 'asking', source: 'Point de Vente, Paris commercial market, March 2026, median observed shop rent 43.62 EUR a sq m a month (about 523 a year)', date: '2026-03' }
    }
  },
  /* v710 - STOCKHOLM SHOPS. Kvadr's index of advertised shop premises puts the median Stockholm shop rent at 2,982 SEK a
     square metre a year over 82 listings carrying both a rent and an area (advertised rents, not signed contracts; the index
     is computed from listings and its history starts in May 2026). That is 248.50 SEK a square metre a month. It is a listing
     median, not a prime pitch and not a national figure: Stockholm is the only Swedish city with a row, so Gothenburg and
     Malmo stay closed.
     https://www.kvadr.se/hyresnivaer/butik/stockholm */
  swe_2026: {
    stockholm: {
      shop: { rentPerSqm: 248.5, basis: 'asking', source: 'Kvadr index, median advertised Stockholm shop rent 2,982 SEK a sq m a year over 82 listings, / 12', date: '2026-11' }
    }
  },
  /* v729 - GERMANY'S SHOP RENTS, CITY BY CITY, AND THE TWO CITIES THE SOURCE CANNOT PRICE. A German shop used to fall through
     to a USD baseline - 450 EUR a month for 45 sq m, 10 a square metre, labelled "no per-sqm source for this city" - which is
     not a German rent, it is a placeholder wearing one. neospaces publishes advertised rents net cold per square metre a month
     from its own listing database, with the mean area of each sample, read on 1 December 2026: Berlin 25 EUR over a mean 190
     sq m (55 per cent of listings state a rent), Munich about 33 over 140 sq m (36 per cent), Hamburg about 24 over 240 sq m
     (50 per cent). Those are the three cities the game uses that the source prices.
     FRANKFURT AND STUTTGART HAVE NO ROW, AND THAT IS THE SOURCE'S ANSWER, NOT AN OMISSION: Frankfurt is "zu wenige Angaben"
     (too few listings state a rent) and Stuttgart states none at all. They keep the labelled baseline rather than take
     Berlin's or Munich's number, which is the parent's ruling of 5 Dec 2026, and the card says on the unit that the rate is
     unsourced. Whether a shop should open there at all is a ruling, not a figure.
     https://neospaces.de/de/angebotsmieten-index */
  deu_2026: {
    berlin: {
      office: { rentPerSqm: 26.9, basis: 'asking', source: 'Angermann, Berlin office market report, full-year 2025, average rent 26.90 EUR a sq m a month against a 46.10 prime', date: '2025' },
      shop: { rentPerSqm: 25, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Berlin retail median asking rent 25 EUR a sq m a month on active listings, mean area 190 sq m, 55 per cent of listings state a rent', date: '2026-10-17' },
      industrial: { rentPerSqm: 7.5, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Berlin light industrial and trade hall median asking rent 7.50 EUR a sq m a month on active listings', date: '2026-10-17' }
    },
    munich: {
      shop: { rentPerSqm: 33, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Munich retail median asking rent about 33 EUR a sq m a month on active listings, mean area 140 sq m, 36 per cent of listings state a rent', date: '2026-10-17' },
      office: { rentPerSqm: 22.5, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Munich office median asking rent 22.50 EUR a sq m a month on active listings', date: '2026-10-17' }
    },
    hamburg: {
      shop: { rentPerSqm: 24, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Hamburg retail median asking rent about 24 EUR a sq m a month on active listings, mean area 240 sq m, 50 per cent of listings state a rent', date: '2026-10-17' },
      office: { rentPerSqm: 21, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Hamburg office median asking rent about 21 EUR a sq m a month on active listings', date: '2026-10-17' }
    },
    /* v731 - THE OFFICES OF THE TWO CITIES THAT HAD NO ROW, FROM THE SAME INDEX AND THE SAME READING, so one column of the sheet
       is not sourced in Berlin and guessed everywhere else. Frankfurt and Stuttgart had a shop row on the baseline and no office
       row at all; the index prices both offices, 15.50 and about 16 EUR a square metre a month.
       BERLIN OFFICE STAYS ON ANGERMANN, DELIBERATELY. neospaces contradicts itself on Berlin offices: its detail table says 18
       with a p25-p75 of 13 to 26 and a -13.9 per cent month, its summary table says 21. Two figures from one publisher are not a
       row, and averaging them or taking the one that suits would be inventing a number neither table states.
       INDUSTRIAL: only Berlin is published (7.50, light industrial and trade halls). Munich, Hamburg, Frankfurt and Stuttgart
       publish none, so those four uses keep the labelled baseline rather than a neighbour's figure. */
    frankfurt: {
      office: { rentPerSqm: 15.5, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Frankfurt office median asking rent 15.50 EUR a sq m a month on active listings', date: '2026-10-17' }
    },
    stuttgart: {
      office: { rentPerSqm: 16, basis: 'asking', source: 'neospaces Angebotsmieten-Index, read 1 Dec 2026, Stuttgart office median asking rent about 16 EUR a sq m a month on active listings', date: '2026-10-17' }
    }
  },
  /* v702 - THE UNITED KINGDOM'S ROWS, FROM THE SAME INDEX THE SHOP ROWS ALREADY USE. Boxpod Rent Index, December 2026:
     median asking rent on UK listings that carry both a rent and a size, per square foot per year, from 7,326 listings.
     United Kingdom offices GBP 16.00 (2,779 listings), shops GBP 17.46 (1,554), industrial GBP 9.54 (2,726); by city,
     Manchester offices 15.09, shops 20.15, industrial 8.80 from 153 listings, London 35.00 / 27.30 / 21.01, Birmingham
     18.00 / 15.11 / 9.30, Bristol 20.92 / 22.60 / 10.18, Cambridge 20.77 / 21.52 / 10.14, Edinburgh shops 18.67 from 22
     listings with no office or industrial median published for the city.
     https://www.boxpodcommercialproperty.co.uk/rent-index
     RENTS HERE ARE PER SQUARE METRE PER MONTH, so every figure is the annual one x 10.7639 / 12. The shop rows repeat the
     two values CITY_SHOP already carries (Manchester 18.07, Edinburgh 16.75) so one city cannot have two shop rents; the
     shop family still reads shopRentFor first, and this row is what answers for London, Birmingham, Bristol and Cambridge,
     which had no row at all.
     EDINBURGH HAS NO OFFICE OR INDUSTRIAL MEDIAN: the index publishes neither for the city, so those uses fall to the
     national row below rather than to a guess, which is the second level the parent ruled for on 5 Dec 2026.
     BASIS: median asking rent on live listings, not a prime headline and not a valuation convention. */
  gbr_2026: {
    london: {
      office: { rentPerSqm: 31.39, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, London median asking office rent GBP 35.00 a sq ft a year on 618 listings, x 10.7639 / 12', date: '2026-12' },
      shop: { rentPerSqm: 24.49, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, London median asking shop rent GBP 27.30 a sq ft a year on 618 listings, x 10.7639 / 12', date: '2026-12' },
      industrial: { rentPerSqm: 18.85, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, London median asking industrial rent GBP 21.01 a sq ft a year on 618 listings, x 10.7639 / 12', date: '2026-12' }
    },
    manchester: {
      office: { rentPerSqm: 13.54, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Manchester median asking office rent GBP 15.09 a sq ft a year on 153 listings, x 10.7639 / 12', date: '2026-12' },
      shop: { rentPerSqm: 18.07, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Manchester median asking shop rent GBP 20.15 a sq ft a year on 153 listings, x 10.7639 / 12', date: '2026-12' },
      industrial: { rentPerSqm: 7.89, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Manchester median asking industrial rent GBP 8.80 a sq ft a year on 153 listings, x 10.7639 / 12', date: '2026-12' }
    },
    edinburgh: {
      shop: { rentPerSqm: 16.75, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Edinburgh median asking shop rent GBP 18.67 a sq ft a year on 22 listings, x 10.7639 / 12', date: '2026-12' }
    },
    birmingham: {
      office: { rentPerSqm: 16.15, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Birmingham median asking office rent GBP 18.00 a sq ft a year on 151 listings, x 10.7639 / 12', date: '2026-12' },
      shop: { rentPerSqm: 13.55, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Birmingham median asking shop rent GBP 15.11 a sq ft a year on 151 listings, x 10.7639 / 12', date: '2026-12' },
      industrial: { rentPerSqm: 8.34, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Birmingham median asking industrial rent GBP 9.30 a sq ft a year on 151 listings, x 10.7639 / 12', date: '2026-12' }
    },
    bristol: {
      office: { rentPerSqm: 18.77, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Bristol median asking office rent GBP 20.92 a sq ft a year on 151 listings, x 10.7639 / 12', date: '2026-12' },
      shop: { rentPerSqm: 20.27, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Bristol median asking shop rent GBP 22.60 a sq ft a year on 151 listings, x 10.7639 / 12', date: '2026-12' },
      industrial: { rentPerSqm: 9.13, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Bristol median asking industrial rent GBP 10.18 a sq ft a year on 151 listings, x 10.7639 / 12', date: '2026-12' }
    },
    cambridge: {
      office: { rentPerSqm: 18.63, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Cambridge median asking office rent GBP 20.77 a sq ft a year on 113 listings, x 10.7639 / 12', date: '2026-12' },
      shop: { rentPerSqm: 19.30, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Cambridge median asking shop rent GBP 21.52 a sq ft a year on 113 listings, x 10.7639 / 12', date: '2026-12' },
      industrial: { rentPerSqm: 9.10, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, Cambridge median asking industrial rent GBP 10.14 a sq ft a year on 113 listings, x 10.7639 / 12', date: '2026-12' }
    },
    _national: {
      office: { rentPerSqm: 14.35, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, United Kingdom median asking office rent GBP 16.00 a sq ft a year on 2,779 listings, x 10.7639 / 12', date: '2026-12' },
      shop: { rentPerSqm: 15.66, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, United Kingdom median asking shop rent GBP 17.46 a sq ft a year on 1,554 listings, x 10.7639 / 12', date: '2026-12' },
      industrial: { rentPerSqm: 8.56, basis: 'asking', source: 'Boxpod Rent Index, Dec 2026, United Kingdom median asking industrial rent GBP 9.54 a sq ft a year on 2,726 listings, x 10.7639 / 12', date: '2026-12' }
    }
  }
};
/* Modelled commercial rows for the 11 countries with no commercial sheet at all
   (egy/usa/jpn/fra/swe/deu/gbr above keep their sourced city/national rows untouched;
   no national row is added under a sourced city sheet). One simple rule from the
   country's own basket, derived in code and labelled modelled, no empirical source:
     shop rentPerSqm = rentStandard / 50, office = shop * 1.1, industrial = shop * 0.4
   per m2 a month, as a _national row so commercialFor answers city row first, then
   this national row, and the card can say it is a national modelled figure. */
export const MODELLED_COMMERCIAL_COUNTRIES = ['sau', 'uae', 'can', 'aus', 'nld', 'ita', 'sgp', 'bra', 'ind', 'che', 'tur'];
for (const country of MODELLED_COMMERCIAL_COUNTRIES) {
  if (COMMERCIAL_MARKET[country + '_2026']) continue;
  const c = COUNTRIES[country];
  const rentStandard = c.monthlyBasket2026.rentStandard;
  const round2 = v => Math.round(v * 100) / 100;
  const shop = round2(rentStandard / 50);
  const derivation = `Estimate, no published source: shop = rentStandard ${rentStandard} ${c.currency}/month / 50 = ${shop} per m2 a month; office = shop * 1.1; industrial = shop * 0.4. National estimate row, not a city survey.`;
  COMMERCIAL_MARKET[country + '_2026'] = {
    _national: {
      shop: { rentPerSqm: shop, basis: 'modelled', source: derivation },
      office: { rentPerSqm: round2(shop * 1.1), basis: 'modelled', source: derivation },
      industrial: { rentPerSqm: round2(shop * 0.4), basis: 'modelled', source: derivation }
    }
  };
}

/* v498 DISTRICTS. The market is keyed by city, but a land price, a rent and a yield belong to a district, so each
   city carries its districts here and every row states three things: what the number measures (per plot sqm for land,
   per sqm for a finished unit, a percentage for a yield), where it came from, and its date. Nothing is a transaction
   price: Egypt does not publish those free, so a row is an asking price, a classification or a stand-in, and it says
   which on the card. A district that is not listed returns null rather than borrowing a neighbour's figure. */
/* Country gaps A: district rows were Egypt-only, so districtFor/yieldFor
   answered null in the other 17 countries. One simple modelled rule fills
   them: a row for each of the country's own COUNTRIES.cities (keyed by the
   same cityId slug districtFor looks up), whose yield pct is that country's
   2026 residential yield read at runtime from RESIDENTIAL_YIELD_ANCHORS, so
   the row follows that table if its yields are ever re-measured. Kind and
   basis are 'modelled': a national residential yield standing in for a city
   district is a model, not a measured district yield, and the source says
   so. No land price is modelled here: the land field names that gap instead
   of inventing a plot price. Egypt's rows below are untouched. */
const modelledDistricts = {};
for (const [countryId, country] of Object.entries(COUNTRIES)) {
  if (countryId === 'egy') continue;
  const anchors = RESIDENTIAL_YIELD_ANCHORS[countryId] || [];
  const anchor2026 = anchors.find(r => r.year === 2026) || anchors[anchors.length - 1];
  if (!anchor2026) continue;
  const sheet = {};
  for (const city of country.cities) {
    const slug = cityId(city);
    sheet[slug] = {
      city: slug,
      land: 'no district land row for this country; estimated yield row only',
      yield: { kind: 'estimate', pct: anchor2026.pct, low: null, high: null, basis: 'modelled',
        source: `estimate: ${city} takes the country's 2026 residential yield (${anchor2026.pct}%, RESIDENTIAL_YIELD_ANCHORS.${countryId} 2026, kind ${anchor2026.kind}); no measured district yield for this city` },
    };
  }
  modelledDistricts[countryId + '_2026'] = sheet;
}
export const DISTRICTS = {
  egy_2026: {
    new_cairo: {
      city: 'new_cairo',
      land: 'see landFor(district): the sourced sheet is the only land price',
      yield: { kind: 'new_business', pct: 9.1, low: 8.5, high: 9.8, basis: 'measured', source: 'reviewer: New Cairo measured at 9.1%' }
    },
    fifth_settlement: {
      city: 'new_cairo',
      land: 'see landFor(district): the sourced sheet is the only land price',
      yield: { kind: 'new_business', pct: 8.6, low: 8.5, high: 9.8, basis: 'measured', source: 'reviewer: Fifth Settlement measured at 8.6%' }
    },
    nasr_city: {
      city: 'cairo',
      land: 'see landFor(district): the sourced sheet is the only land price',
      yield: { kind: 'old', pct: null, low: 4.6, high: 7.3, basis: 'classified', source: 'reviewer: old districts 4.6-7.3%; Nasr City resale yield 7.99 already in the data' }
    },
    smouha: {
      city: 'alexandria',
      land: 'see landFor(district): the sourced sheet is the only land price',
      yield: { kind: 'old', pct: null, low: 4.6, high: 7.3, basis: 'classified', source: 'reviewer: old districts 4.6-7.3%; Smouha is established residential, not a business district' }
    },
    alexandria: {
      city: 'alexandria',
      land: 'see landFor(district): the sourced sheet is the only land price',
      yield: { kind: null, pct: 6.1, low: null, high: null, basis: 'measured', source: 'reviewer: Alexandria shops measured at 6.1%' }
    }
  },
  ...modelledDistricts
};

/* One district's sheet, or null when the district is not assigned. Downtown Cairo and the other Alexandria districts
   are deliberately absent until the reviewer sources them. */
export function districtFor(country, era, city) {
  const sheet = DISTRICTS[country + '_' + era] || DISTRICTS[country + '_2026'];
  if (!sheet) return null;
  const id = cityId(city);
  const row = sheet[id];
  return row ? { id, ...row } : null;
}

export function yieldFor(country, era, city) {
  const d = districtFor(country, era, city);
  return d && d.yield ? { ...d.yield, district: d.id } : null;
}

/* Land is quoted per PLOT sqm, which is what every market source quotes, and it attaches to a DISTRICT. The build
   area is plot sqm times floors, so a plot price is plot sqm times this figure and must never be multiplied by the
   floors again: 600 sqm of plot at 25,000 is 15,000,000 whatever is built on it. A district with no sourced row returns
   null rather than pricing a plot off a city-wide average nobody measured. */
/* The district sheet is static data, and norm/cityForDistrict were re-derived on every pricing call:
   cityForDistrict scanned LAND_ROWS re-normalising every row's district and place with a regex each time,
   and the demand chain asks it for every census district on every month it settles. Both are pure
   functions of static tables (and the country/era named in the key), so they are memoised exactly. */
const _normCache = new Map();
const norm = (x) => {
  const key = String(x || '');
  let v = _normCache.get(key);
  if (v === undefined) {
    v = key.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (_normCache.size > 4096) _normCache.clear();
    _normCache.set(key, v);
  }
  return v;
};
let _landRowsNorm = null;
const landRowsNorm = () => _landRowsNorm || (_landRowsNorm = LAND_ROWS.map(r => ({ row: r, district: norm(r.district), place: norm(r.place) })));
const _cityForDistrictCache = new Map();

/* Every sourced figure in the district sheet is a 2026 asking price. A life in 1986 prices off that anchor through the
   same general price index the rest of the game uses for a licence, a tyre or a service, so a plot is priced in the
   money of the year being played rather than refused. The anchor stays on the answer, so a card can print both. */
export function eraFactor(country = missingCountry(), era = 2026) {
  const f = eraLocalCost(1000, country, era) / 1000;
  return f > 0 ? f : 1;
}

/* THE DISTRICT SHEET IS EGYPT'S. Land, street sale, city medians and the build
   bands below are EGP figures from the Egyptian sheet; scaling one by another
   country's price index and presenting it as that country's money priced a
   New Cairo plot in dollars. One gate for the whole sheet: an explicit
   non-Egypt country is refused (null, no borrowed figure), and an omitted
   country is Egypt only where the named district is actually on the sheet -
   derived from the row, never assumed. Every answer carries country:'egy'
   so a reader can refuse it by name. */
function egyptSheetCountry(country, districtName) {
  if (country) return country === 'egy' ? 'egy' : null;
  if (!districtName) return null;
  const want = norm(districtName);
  const onSheet = landRowsNorm().some(r => r.district === want || r.place.includes(want))
    || !!ordinarySaleFor(districtName) || inGreaterCairo(districtName);
  return onSheet ? 'egy' : null;
}

/* v498 — WHICH CITY A DISTRICT BELONGS TO. A district's land row names its place ("Alexandria, Smouha, ..."), and its
   commercial values are the city's own office and shop sale figures. Reading the market by the district's name found no
   city market at all, so offices and shops had no sale price in ten districts that do have one in their city. This maps
   a district to the first place segment that names a real market city. */
export function cityForDistrict(districtName, country = null, era = 2026) {
  country = country || egyptSheetCountry(null, districtName);
  if (!country) return null;
  const cacheKey = country + '|' + era + '|' + String(districtName || '');
  if (_cityForDistrictCache.has(cacheKey)) return _cityForDistrictCache.get(cacheKey);
  const answer = cityForDistrictUncached(districtName, country, era);
  if (_cityForDistrictCache.size > 4096) _cityForDistrictCache.clear();
  _cityForDistrictCache.set(cacheKey, answer);
  return answer;
}
function cityForDistrictUncached(districtName, country, era = 2026) {
  const want = norm(districtName);
  if (!want) return null;
  const found = landRowsNorm().find(r => r.district === want || r.place.includes(want));
  const row = found ? found.row : undefined;
  const text = norm(String(row?.place || '') + ' ' + String(districtName || ''));
  /* only a real market city counts: the city list is the game's own, so a district named after itself is not treated as
     a city with no commercial figures when its place names the city it belongs to */
  const cities = (COUNTRIES[country] && COUNTRIES[country].cities) || [];
  for (const city of cities) {
    if (text.includes(norm(city))) return city;
  }
  /* v498 — districts whose sheet row names no city but which sit inside one. These five are Cairo districts and the
     sheet's own rows for them carry no place beyond the name. Nothing else is guessed: a town the sheet does not place
     in a market city (6 October, Sheikh Zayed, Obour are Giza and Qalyubia, not Cairo) resolves to null and its
     commercial uses are refused by name rather than valued on Cairo's figures. */
  const INSIDE = { 'heliopolis': 'Cairo', 'nasr city': 'Cairo', 'mohandessin': 'Cairo', 'maadi': 'Cairo', 'zamalek': 'Cairo' };
  if (country === 'egy' && INSIDE[want]) return INSIDE[want];
  return null;
}

export function landRowsFor(districtName) {
  const want = norm(districtName);
  if (!want) return [];
  return landRowsNorm().filter(r => r.district.includes(want) || r.place.includes(want)).map(r => r.row);
}

/* v525 — A CITY-WIDE FALLBACK, LABELLED AS EXACTLY WHAT IT IS. Where a district has no land price of its own (one
   listing, a fringe handful, a villa street, or no row at all), the plot is priced on the city's asking median, computed
   from the same rows with the count and the date behind it. The figure is never presented as the district's own: every
   reader carries cityFallback, so the card can say whose number it is. */
const CITY_LABEL = { alexandria: 'Alexandria', cairo: 'Cairo' };
/* v525 — GREATER CAIRO IS ONE LAND MARKET. Giza, Qalyubia, Sheikh Zayed and the places that sit inside them (6 October,
   Obour) have no land rows of their own, and leaving a whole city with nothing to buy is not an answer. They borrow the
   Cairo sheet's asking medians and the card says "Greater Cairo", never that the figure is the district's. Mansoura and
   Assiut are not in that market and get no borrowed figure. */
const GREATER_CAIRO = ['Cairo', 'New Cairo', 'Sheikh Zayed', 'Giza', 'Qalyubia', '6 October', 'Obour'];
export function inGreaterCairo(city) {
  const want = norm(city);
  if (!want) return false;
  return GREATER_CAIRO.some(c => norm(c) === want);
}
const medianOf = (xs) => { const p = xs.slice().sort((a, b) => a - b); return p.length % 2 ? p[(p.length - 1) / 2] : Math.round((p[p.length / 2 - 1] + p[p.length / 2]) / 2); };
const latestDate = (rows) => (rows.map(r => String(r.date || '')).filter(Boolean).sort().slice(-1)[0] || '').replace(/^undated,\s*/i, '') || null;

export function cityLandMedian(districtName, country = null, era = 2026) {
  country = egyptSheetCountry(country, districtName);
  if (!country) return null;
  const city = cityForDistrict(districtName, country, era) || (inGreaterCairo(districtName) ? districtName : null);
  if (!city) return null;
  let rows = LAND_ROWS.filter(r => r.use === 'residential' && cityForDistrict(r.place, country, era) === city && landPriceOf(r) > 0);
  let cityName = CITY_LABEL[city] || city;
  /* a Greater Cairo city with no rows of its own borrows the Cairo sheet, labelled Greater Cairo */
  if (!rows.length && inGreaterCairo(city)) {
    rows = LAND_ROWS.filter(r => r.use === 'residential' && inGreaterCairo(cityForDistrict(r.place, country, era) || String(r.place || '').split(',')[0]) && landPriceOf(r) > 0);
    cityName = 'Greater Cairo';
  }
  if (!rows.length) return null;
  /* v902 - ONE ROW PER DISTRICT, THE ORDINARY ONE. The sheet's own landBasis says the city figure is the median of the
     ordinary district rows, with the premium rows (the Smouha villa street, Miami Jadida) left out. Counting every row
     instead put Alexandria at 19,718, the Sidi Gaber row, against the 5,469 the sheet documents, so the city median was a
     district row wearing the city's name. One best row per district, then the median across districts. */
  /* the premium rows are the ones premiumLandRows() leaves out of a district, which is what the sheet's own note names:
     the Smouha villa street and Miami Jadida are excluded from the Alexandria median, and nothing else is. */
  const premium = new Set();
  for (const r of rows) {
    const k = r.district || String(r.place || '').split(',')[0].trim();
    for (const pr of premiumLandRows(k)) premium.add(pr);
  }
  const one = rows.filter(r => !premium.has(r));
  const ownMedian = one.length ? medianOf(one.map(landPriceOf)) : null;
  /* v902 - THE CITY FIGURE IS THE SHEET'S OWN, NOT A MEDIAN RE-COMPUTED HERE. The sheet documents a city figure for every
     city it prices (Alexandria 5,469, Cairo 20,176) and a median computed from the district rows disagreed with it (Cairo
     came out 31,500). Reading the documented figure is the same rule as the district keys: sourced where a source exists.
     WHERE THE DOCUMENTED FIGURE IS ANOTHER PLACE'S, THE CITY ANSWER IS AN ESTIMATE. Cairo's own landBasis says its 20,176 is
     the live New Cairo listing median, not a Cairo figure, so a city-wide Cairo request is marked an estimate; Alexandria's
     is the median of its own nine district rows, so it is not. */
  /* the sheet is stored per country for 2026, and its city figures are 2026 money like the rows; landFor scales the answer
     to the year being played, so the lookup does not move with the era. */
  const sheet = ((PROPERTY_MARKET[country + '_2026'] || {}).cities || {})[String(city).toLowerCase()] || null;
  const documented = sheet && Number(sheet.landPricePerSqm) > 0 ? Number(sheet.landPricePerSqm) : null;
  if (documented == null && ownMedian == null) return null;
  const figure = documented != null ? documented : ownMedian;
  const estimate = !!(documented != null && ownMedian != null && Math.abs(documented - ownMedian) / Math.max(documented, ownMedian) > 0.05);
  return { perPlotSqm: figure, listings: one.length, date: latestDate(rows), city, cityName, documentedCityFigure: documented != null, ownRowsMedian: ownMedian, estimate };
}

const SALE_AGGREGATE = /all projects|all property|compounds|city average|apartments, all/i;
export function citySaleMedian(districtName, country = null, era = 2026) {
  country = egyptSheetCountry(country, districtName);
  if (!country) return null;
  const city = cityForDistrict(districtName, country, era) || (inGreaterCairo(districtName) ? districtName : null);
  if (!city) return null;
  let rows = SALE_PRICES.filter(r => !SALE_AGGREGATE.test(String(r.scope || '')) && cityForDistrict(r.scope, country, era) === city && Number(r.price) > 0);
  let cityName = CITY_LABEL[city] || city;
  if (!rows.length && inGreaterCairo(city)) {
    rows = SALE_PRICES.filter(r => !SALE_AGGREGATE.test(String(r.scope || '')) && inGreaterCairo(cityForDistrict(r.scope, country, era) || String(r.scope || '').split(',')[0]) && Number(r.price) > 0);
    cityName = 'Greater Cairo';
  }
  if (!rows.length) return null;
  return { perSqm: medianOf(rows.map(r => Number(r.price))), listings: rows.length, date: latestDate(rows), city, cityName };
}

/* v661 - A CITY NAME IS NOT A DISTRICT. 'Alexandria' matched every row whose place names the city, and pairableLandRow then
   took the one with the most listings, which is Borg El Arab, the cheapest fringe of the city: the city itself was priced at
   2,400 per plot m2 while every Alexandria district without a row of its own was priced on the city median, 19,718. A name
   that IS a market city and that spans more than one district is a city-level request, so it reads the city median through
   the same fallback an unsourced district uses, and the card carries cityFallback and the city's name. A name that is a
   city and matches a single district's rows (New Cairo) keeps that district's own row, because that is the district. */
function isCityWideRequest(districtName, country, era) {
  const city = cityForDistrict(districtName, country, era);
  if (!city || norm(city) !== norm(districtName)) return false;
  const districts = new Set(landRowsFor(districtName).map(r => norm(r.district || r.place)));
  return districts.size > 1;
}

export function landFor(districtName, country = null, era = 2026) {
  country = egyptSheetCountry(country, districtName);
  if (!country) return null;
  const row = isCityWideRequest(districtName, country, era) ? null : pairableLandRow(districtName);
  if (!row) {
    const fb = cityLandMedian(districtName, country, era);
    if (!fb) return null;
    const f2 = eraFactor(country, era);
    return {
      perPlotSqm: Math.round(fb.perPlotSqm * f2), anchorPerPlotSqm: fb.perPlotSqm, lowestPerPlotSqm: Math.round(fb.perPlotSqm * f2), high: Math.round(fb.perPlotSqm * f2), per: 'plot_sqm',
      basis: (fb.documentedCityFigure ? 'the city figure the sheet documents' : 'asking median of ' + fb.listings + ' plots across ' + fb.cityName) + (fb.estimate ? ', which the sheet takes from another district\'s listings, so it is an estimate for this city' : ''), source: 'the city\'s own land rows, not this district\'s', date: fb.date, era, indexRatio: f2,
      indexNote: null, place: districtName, listings: fb.listings, tier: 'city', otherRows: [],
      cityFallback: true, cityName: fb.cityName, estimate: !!fb.estimate, country: 'egy'
    };
  }
  const f = eraFactor(country, era);
  const basisOf = r => (r.median != null && (r.listings || 0) > 1) ? 'asking, median of ' + r.listings + ' listings' : r.priceType;
  const others = premiumLandRows(districtName).map(r => ({ perPlotSqm: Math.round(landPriceOf(r) * f), anchorPerPlotSqm: landPriceOf(r), high: Math.round(r.high * f), use: r.use, listings: r.listings, place: r.place, basis: basisOf(r), source: r.source, date: r.date }));
  return {
    perPlotSqm: Math.round(landPriceOf(row) * f), anchorPerPlotSqm: landPriceOf(row), lowestPerPlotSqm: Math.round(row.low * f), high: Math.round(row.high * f), per: 'plot_sqm',
    basis: basisOf(row), source: row.source, date: row.date, era, indexRatio: f, country: 'egy',
    indexNote: f === 1 ? null : 'the sheet is a 2026 asking price, scaled to this year by the general price index',
    place: row.place, listings: row.listings, tier: row.tier || 'ordinary', otherRows: others
  };
}

export function plotPriceFor(districtName, plotSqm, country = null, era = 2026) {
  const land = landFor(districtName, country, era);
  const area = Number(plotSqm);
  if (!land || !(area > 0)) return null;
  return { total: Math.round(land.perPlotSqm * area), perPlotSqm: land.perPlotSqm, anchorPerPlotSqm: land.anchorPerPlotSqm, plotSqm: area, basis: land.basis, source: land.source, date: land.date, place: land.place, era, indexRatio: land.indexRatio, country: 'egy' };
}

/* Every district the sheet prices, cheapest plot first, so the plot screen can show cheap land and a seafront plot
   side by side and let the choice of where to build be the player's. */
export function plotChoices() {
  return landChoices();
}

/* A mall rent level: the sheet carries a shop ask standing in for a mall rent, flagged in the data, with JLL's
   direction beside it so the card can say rents are rising on the measured side while the level is an ask. */
export function mallRentFor(country = null) {
  if (country && country !== 'egy') return null;
  return { ...MALL_RENT, direction: MALL_DIRECTION, country: 'egy' };
}

/* A mall unit value: the mall sale index, asking, not the shop rate and not the office rate. */
export function mallValuePerSqm(country = null) {
  if (country && country !== 'egy') return null;
  return MALL_SALE.perSqm > 0 ? { perSqm: MALL_SALE.perSqm, low: MALL_SALE.low, high: MALL_SALE.high, basis: MALL_SALE.basis, source: MALL_SALE.source, date: MALL_SALE.date, country: 'egy' } : null;
}

export function retailRentFor(place) {
  const want = norm(place);
  if (!want) return null;
  const row = RETAIL_RENT_ROWS.find(r => norm(r.place).includes(want));
  return row ? { perSqmMonth: row.low, basis: row.priceType, source: row.source, date: row.date, place: row.place } : null;
}


/* Shops: a district retail rent where the sheet has one, the city pair where it does not, and the fallback says so.
   Rents are per sqm per month, which is how the ads are quoted; sales are per sqm. */
const CITY_SHOP = {
  /* v729 - THE CAIRO AND ALEXANDRIA ROWS ARE TRUHAUS'S ADVERT MEDIANS, NAMED. The rate was already 1,286 and 459, and the
     source string only said "advert medians, Nov 2026". Truhaus read every public office, clinic and shop advert in Cairo,
     Giza and Alexandria on 19 November 2026 on Property Finder Egypt: 22,617 adverts, 22,357 kept after removing repeats and
     anything without a size. New Cairo's shop rent is the median of 235 rent adverts, 1,286 EGP a square metre a month, and
     Alexandria's the median of 124, 459. The spread across the city is what the district rows would carry if the game priced
     districts: Heliopolis 600, Nasr City 483, Mohandessin 648, Sheikh Zayed 1,200, Fifth Settlement 2,000.
     ASKING PRICES, NOT COMPLETED DEALS, and the figure is monthly. https://truhausegypt.com/en/journal/office-clinic-shop-prices-cairo-giza-alexandria-2026 */
  'new cairo': { country: 'egy', salePerSqm: 229900, rentPerSqmMonth: 1286, source: 'Truhaus, 235 New Cairo shop rent adverts, Property Finder Egypt, 19 Nov 2026, median asking rent 1,286 EGP a sq m a month', date: '2026-11-19' },
  cairo: { country: 'egy', salePerSqm: 229900, rentPerSqmMonth: 1017, source: 'ejarat.com price index, Cairo governorate median asking rent 1,017 EGP a sq m a month, median of 495 live ads', date: '2026-11-21' },
  alexandria: { country: 'egy', salePerSqm: 90000, rentPerSqmMonth: 459, source: 'Truhaus, 124 Alexandria shop rent adverts, Property Finder Egypt, 19 Nov 2026, median asking rent 459 EGP a sq m a month', date: '2026-11-19' },
  /* THE UK ROW IS A LISTING MEDIAN, NOT A PRIME PITCH. Boxpod Rent Index, December 2026: the median asking rent on whole
     units that carry both a rent and a size, from 1,554 UK shop listings. Manchester GBP 20.15 a sq ft a year from 153
     listings (+4.3% on the month), Edinburgh GBP 18.67 from 22 listings (unchanged). Rents in this table are per sq m per
     month, so the conversion is the annual figure x 10.7639 (sq ft in a sq m) / 12: Manchester 20.15 -> 18.07,
     Edinburgh 18.67 -> 16.75. https://www.boxpodcommercialproperty.co.uk/rent-index
     THE SURROUNDING MARKET, same index and month, is the context these two rows sit in and is not carried as a row: North
     West GBP 17.83, Scotland GBP 13.89, United Kingdom GBP 17.46.
     ZONE A IS THE TOP OF THE RANGE AND IS NOT USED. CBRE's UK Retail at a Glance Q2 2026 puts Manchester prime Zone A at
     GBP 320 a sq ft, and a Knight Frank study reported by Property Week on 14 Jul 2026 puts Edinburgh prime Zone A at GBP
     280 (the highest ever, from 155 in 2021). Zone A is a valuation convention on the first 6.1 m of depth, not a rent for
     a whole unit: a 45 m2 shop with a 5 m frontage and 9 m of depth zones to about 37.75 m2 ITZA, which at Manchester's 320
     is some GBP 130,000 a year. That is a prime pitch, and the unit this table prices is a modest one.
     No UK shop SALE figure is sourced, so these two rows carry a rent and no sale: shopSaleFor returns null for them rather
     than a zero, and a card that asks for a sale is told there is none instead of printing 0.
     THESE ROWS QUOTE A NEW LEASE. A signed lease keeps the rent it was signed at, so nothing here re-prices a lease a
     player already holds. */
  manchester: { country: 'gbr', rentPerSqmMonth: 18.07, source: 'Boxpod Rent Index, Dec 2026, median asking rent on 153 Manchester shop listings', date: '2026-12' },
  edinburgh: { country: 'gbr', rentPerSqmMonth: 16.75, source: 'Boxpod Rent Index, Dec 2026, median asking rent on 22 Edinburgh shop listings', date: '2026-12' }
};

export function shopRentFor(districtName, country = null) {
  const row = retailRentFor(districtName);
  /* v481 - A ROW BELONGS TO ITS COUNTRY. The desk asks for a city, and a business with no city of its own falls back to
     the player's city while keeping its own country, so a Cairo row answered for a UK shop: 1,286 EGP a square metre,
     era-scaled, read as pounds. The country travels with the row so a caller can refuse a row from another market. */
  if (row) return (!country || country === 'egy') ? { country: 'egy', perSqmMonth: row.perSqmMonth, basis: row.basis, source: row.source, date: row.date, place: row.place, fallback: false } : null;
  const key = cityPairFor(districtName) || norm(districtName);
  const city = CITY_SHOP[key];
  if (!city || (country && city.country !== country)) return null;
  return { country: city.country || missingCountry(), perSqmMonth: city.rentPerSqmMonth, basis: 'asking', source: city.source, date: city.date, place: key + ' city pair', fallback: true,
    note: 'no retail row for this district, so the city pair is used and the card says so' };
}

/* v677 - WHERE A SHOP IS, AS A NUMBER THE DOOR CAN READ. The trade anchor (ventureCatalog.turnoverPerHeadYear) is one
   national figure per full-time head, so a door read from it alone is city-blind: Manchester and Edinburgh would book the
   same month. What a landlord charges for a pitch is what the passing trade of that pitch is worth, so the city's shop rent
   against the United Kingdom median from the same index is the location term: Manchester 18.07 against 15.66, Edinburgh
   16.75 against 15.66, all GBP a square metre a month. THE PROXY IS A RENT PER SQUARE METRE AND NOT A TRADE MEASURE: no
   source gives turnover by city, so this stands in for it and is labelled as standing in for it wherever it is used. Both
   city rows and the United Kingdom figure are the Boxpod Rent Index, December 2026, converted from GBP a square foot a
   year to GBP a square metre a month (x 10.7639 / 12); the United Kingdom median is GBP 17.46 a square foot a year, so
   15.66. A country with no reference here reads no term at all and its door stays national, which is a gap and not a
   measurement. https://www.boxpodcommercialproperty.co.uk/rent-index */
export const SHOP_RENT_REFERENCE = {
  gbr: { perSqmMonth: 15.66, source: 'Boxpod Rent Index, Dec 2026, United Kingdom median asking rent GBP 17.46 a sq ft a year x 10.7639 / 12', date: '2026-12' }
};
export function shopLocationTerm(cityName, country) {
  const ref = SHOP_RENT_REFERENCE[String(country || '')];
  if (!ref || !(ref.perSqmMonth > 0)) return null;
  const row = shopRentFor(cityName, country);
  if (!row || !(row.perSqmMonth > 0)) return null;
  return {
    term: row.perSqmMonth / ref.perSqmMonth,
    rentPerSqmMonth: row.perSqmMonth,
    referencePerSqmMonth: ref.perSqmMonth,
    basis: 'rent per square metre against the national median: a location proxy, not a trade measure',
    source: row.source, referenceSource: ref.source
  };
}

const ALEX_DISTRICTS = ['smouha', 'sporting', 'agami', 'miami', 'asafra', 'sidi gaber', 'king mariout', 'ameriya', 'borg el arab', 'maamura', 'rushdy', 'san stefano', 'victoria', 'abu youssef', 'bitash', 'hanoville'];

/* Which city pair a district belongs to. Alexandria districts never read the Cairo shop figure: the two cities are
   different markets and the Cairo number is 2.5 times the Alexandria one. */
export function cityPairFor(districtName) {
  const w = norm(districtName);
  if (!w) return null;
  if (ALEX_DISTRICTS.some(d => w.includes(d))) return 'alexandria';
  if (w.includes('new cairo') || w.includes('fifth settlement')) return 'new cairo';
  if (w.includes('cairo') || w.includes('maadi') || w.includes('zamalek') || w.includes('heliopolis') || w.includes('nasr city') || w.includes('mohandessin') || w.includes('dokki') || w.includes('haram') || w.includes('obour') || w.includes('6 october') || w.includes('sheikh zayed') || w.includes('shorouk') || w.includes('faisal')) return 'cairo';
  return null;
}

export function shopSaleFor(districtName, country = null) {
  const key = cityPairFor(districtName) || norm(districtName);
  const city = CITY_SHOP[key] || null;
  /* A RENT-ONLY ROW HAS NO SALE, AND SAYS SO. The UK rows are sourced rents with no sourced sale, so salePerSqm is absent;
     returning a row without one printed NaN through every caller that multiplied it by an area. No sale figure means null,
     the same answer as a district with no row at all. */
  if (city && Number(city.salePerSqm) > 0 && (!country || city.country === country)) return { perSqm: city.salePerSqm, basis: 'asking', source: city.source, date: city.date, place: key + ' city pair', fallback: true, country: city.country };
  return null;
}

/* What an ordinary building in a district can ask, what it costs all-in, and what is left. The sale side is the
   published street asks, never the all-projects index; a district with no street row falls back to its named row. */
export function saleForDistrict(districtName, country = null, era = 2026) {
  country = egyptSheetCountry(country, districtName);
  if (!country) return null;
  const row = ordinarySaleFor(districtName);
  const f = eraFactor(country, era);
  /* a single flat listing is not a district price: it falls back to the city's median, labelled */
  if (!row || (row.listings || 0) === 1) {
    const fb = citySaleMedian(districtName, country, era);
    if (!fb) return null;
    return { perSqm: Math.round(fb.perSqm * f), anchorPerSqm: fb.perSqm, low: null, high: null, listings: fb.listings, basis: 'asking median of ' + fb.listings + ' flats across ' + fb.cityName,
      source: 'the city\'s own flat asks, not this district\'s', date: fb.date, era, indexRatio: f, cityFallback: true, cityName: fb.cityName, country: 'egy' };
  }
  return { ...row, anchorPerSqm: row.perSqm, perSqm: Math.round(row.perSqm * f), low: row.low ? Math.round(row.low * f) : row.low, high: row.high ? Math.round(row.high * f) : row.high, era, indexRatio: f, country: 'egy' };
}

/* developMargin lived here as a second margin path that ignored the use's own sale and the plot's own land. It is gone:
   siteMargin (propertyDev.js) is the one margin, reading land, build and sale from siteFigures. */

export function apartmentsAllowedIn(districtName, maxFloors = 12) {
  return apartmentsAllowed(districtName, maxFloors);
}

/* What each build type costs to put up, per gross sqm, all-in. The bands are sourced (varnda and elemaneg, Oct-Nov
   2026); a single constant of 15,000 charged the luxury tier to every building and is gone. Land is not in these. */
export const BUILD_COST_BY_TYPE = {
  residential: { perSqm: buildCostForGrade('mid').perSqm, low: BUILD_GRADES.mid.low, high: BUILD_GRADES.mid.high, basis: 'report', grade: 'mid', source: BUILD_GRADES.mid.source, date: BUILD_GRADES.mid.date },
  economy: { perSqm: buildCostForGrade('economy').perSqm, low: BUILD_GRADES.economy.low, high: BUILD_GRADES.economy.high, basis: 'report', grade: 'economy', source: BUILD_GRADES.economy.source, date: BUILD_GRADES.economy.date },
  superLux: { perSqm: buildCostForGrade('superLux').perSqm, low: BUILD_GRADES.superLux.low, high: BUILD_GRADES.superLux.high, basis: 'report', grade: 'superLux', source: BUILD_GRADES.superLux.source, date: BUILD_GRADES.superLux.date },
  office: { perSqm: buildCostForGrade('office').perSqm, low: BUILD_GRADES.office.low, high: BUILD_GRADES.office.high, basis: 'report', grade: 'office', source: BUILD_GRADES.office.source, date: BUILD_GRADES.office.date },
  shop: { perSqm: buildCostForGrade('office').perSqm, low: BUILD_GRADES.office.low, high: BUILD_GRADES.office.high, basis: 'report', grade: 'office', source: BUILD_GRADES.office.source, date: BUILD_GRADES.office.date },
  mall: { perSqm: null, low: null, high: null, basis: 'unavailable', grade: null, source: 'no dated Egyptian mall construction cost; a mall cannot be priced yet' },
  /* A supermarket is a commercial shell plus a fit-out, and the sheet carries a dated figure for each: the office
     grade for the shell (elemaneg.com, 2026-10-30) and the mid retail fit-out (Creative3Design, 2026-06-23). Both
     components travel with the row so the card prints them separately rather than a blended number with no provenance. */
  supermarket: {
    perSqm: BUILD_GRADES.office.low / 2 + BUILD_GRADES.office.high / 2 + 9000 / 2 + 12000 / 2,
    low: BUILD_GRADES.office.low + 9000,
    high: BUILD_GRADES.office.high + 12000,
    basis: 'report',
    grade: 'office + mid fit-out',
    source: 'elemaneg.com office shell 9,000-16,000 plus Creative3Design mid retail fit-out 9,000-12,000',
    date: '2026-10-30 / 2026-06-23',
    components: [
      { name: 'commercial shell, office grade', low: BUILD_GRADES.office.low, high: BUILD_GRADES.office.high, source: 'elemaneg.com, office structure plus administrative finishing', date: '2026-10-30' },
      { name: 'mid retail fit-out', low: 9000, high: 12000, source: 'Creative3Design, retail shop fit-out mid', date: '2026-06-23' }
    ]
  }
};

export const DEVELOPMENT_MEASURES = {
  lettableFactor: 0.82,
  lettableBasis: 'assumption: 82% of gross build area is lettable, disclosed on the card',
  unitSqm: { apartment: 150, office: 200, shop: 90 },
  buildMonths: (floors) => 6 + Math.max(1, Number(floors) || 1),
  payment: { onStart: 0.10, restMonthly: true, basis: 'design: 10% on start, the rest in equal monthly instalments' }
};

/* The commercial sheet for one district and use, or null when nothing is sourced for it. A caller that gets null
   refuses the build rather than borrowing a neighbour's number.
   v701 RULING (parent, 5 Dec 2026): "the sheet is a 2026 base rate, eraFactor converts it, and no function should take a
   year it does not read. That is the same family as the dead constants, a parameter that pretends to do work."
   It took a year and read it: the key was country + '_' + era, no sheet is keyed by any year but 2026, so every era fell
   through to the 2026 row and the year did nothing here while eraFactor did the work at the caller. The argument is gone.
   A per-era sheet would be a different design (a 1998 Cairo rent sourced as a 1998 rent), and if one ever lands it comes
   back as an explicit lookup rather than as an argument nobody's data answers. */
export function commercialFor(country, city, use) {
  const sheet = COMMERCIAL_MARKET[country + '_2026'];
  if (!sheet) return null;
  /* v697 - THE CITY ROW FIRST, THEN THE COUNTRY'S NATIONAL ROW, AND ONLY THEN NOTHING. A country whose rents are sourced
     nationally (the United States) carries one row under _national; a city row, when one is ever sourced, answers first. */
  const cityRow = sheet[cityId(city)] || null;
  /* v702 - A CITY ROW THAT DOES NOT CARRY THIS USE FALLS TO THE NATIONAL ROW, NOT TO NOTHING. Edinburgh's shop median is
     published and its office and industrial medians are not, so the city answered for one use and refused the other two
     while the country's own national office and industrial rows sat right there. The order is the parent's ruling of 5 Dec
     2026: city row first, the national row second, and only then nothing. */
  const row = (cityRow && cityRow[use]) || (sheet._national && sheet._national[use]) || null;
  if (!row) return null;
  const national = !(cityRow && cityRow[use]);
  return { ...row, city: cityId(city), use, national };
}

/* The cost sheet for one build type. No fallback between types: an office with no commercial sheet returns null. */
export function buildCostFor(use, country = null, era = 2026) {
  const row = BUILD_COST_BY_TYPE[use];
  if (!row) return null;
  if (country && country !== 'egy') return null;
  const f = eraFactor('egy', era);
  if (!(row.perSqm > 0)) return { ...row, era, indexRatio: f, country: 'egy' };
  return { ...row, anchorPerSqm: row.perSqm, perSqm: Math.round(row.perSqm * f), low: row.low ? Math.round(row.low * f) : row.low, high: row.high ? Math.round(row.high * f) : row.high, era, indexRatio: f, country: 'egy' };
}

/* A finished value per sqm for a use, from its own sheet only. Residential reads the published street asks for the
   district the building sits in, because the city figure is a project average weighted to compounds and is not what an
   ordinary building sells for. Commercial reads the district sale figure. Neither falls back to the other, and a
   district with nothing sourced returns null instead of borrowing the city average. */
export function finishedValuePerSqm(country, era, city, use, districtName) {
  if (use === 'residential' || use === 'apartment') {
    const street = saleForDistrict(districtName || city, country, era);
    if (street) return { perSqm: street.perSqm, basis: street.basis, source: street.source, date: street.date, low: street.low, high: street.high };
    const m = getMarket(country, era, city);
    const v = m && (m.newBuildPricePerSqm ?? m.salePricePerSqm);
    return v > 0 ? { perSqm: v, basis: 'estimate', source: 'city project average, not a street price: ' + (m.source || '') } : null;
  }
  if (use === 'mall') {
    const m = mallValuePerSqm(country);
    return m ? { ...m } : null;
  }
  const c = commercialFor(country, city, use === 'shop' ? 'shop' : 'office');
  return c && c.salePerSqm > 0 ? { perSqm: c.salePerSqm, basis: c.basis, source: c.source } : null;
}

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
    /* v498 ONE FACTOR FOR BOTH SIDES OF A SITE. The house-price series ends at 2026 (2025 for Japan, which has none), so
       a year past it used to hold the whole market at the 2026 figures. That froze the sale price while the build kept
       scaling on the general index, and the same site read 54.4% in 2026 and 21.9% in 2035 with nothing having changed.
       Now the sale, new-build, resale and construction figures scale with the general price index, the same deflator the
       build uses, so a margin does not move with the clock. Land keeps its own rule: a general index is not a land index,
       so past 2026 the city land figure is held at its 2026 value and the card says so. */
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
    if (Number(era) > 2026) { idx.held = true; idx.heldAt = 2026; }
    if (anchorNoIdx.constructionRange) idx.constructionRange = { low: sc(anchorNoIdx.constructionRange.low), high: sc(anchorNoIdx.constructionRange.high) };
    if (anchorNoIdx.referenceUnit) idx.referenceUnit = { sizeSqm: anchorNoIdx.referenceUnit.sizeSqm, rentPerMonth: sc(anchorNoIdx.referenceUnit.rentPerMonth) };
    if (anchorNoIdx.hoaPerUnitMonth) idx.hoaPerUnitMonth = { low: sc(anchorNoIdx.hoaPerUnitMonth.low), high: sc(anchorNoIdx.hoaPerUnitMonth.high) };
    /* Land: no general index is a land index. Past 2026 the last sourced land figure is held and labelled; before 2026
       there is no land price at all, because carrying one back would be inventing it. */
    idx.landPricePerSqm = Number(era) > 2026 && anchorNoIdx.landPricePerSqm != null ? sc(anchorNoIdx.landPricePerSqm) : null;
    idx.landIndexed = false;
    idx.landScaledByGeneralIndex = Number(era) > 2026 && idx.landPricePerSqm != null;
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


/* v498 — THE TYPICAL LAND ROW OF A CITY. A commercial sale price is a city-wide figure, so it may only be paired with a
   plot whose land is in the same market: within a factor of two of the median land row of that city's own districts. The
   median is taken from the sheet's rows for that city, nothing is typed in. */
export function typicalLandForCity(city, country = null, era = 2026) {
  country = egyptSheetCountry(country, city);
  if (!country) return null;
  if (!city) return null;
  const want = norm(city);
  const rows = [];
  for (const r of LAND_ROWS) {
    const place = norm(String(r.place || '') + ' ' + String(r.district || ''));
    if (!place.includes(want)) continue;
    const per = Number(r.low) > 0 ? Number(r.low) : null;
    if (per) rows.push(per);
  }
  if (!rows.length) return null;
  rows.sort((a, b) => a - b);
  const mid = Math.floor(rows.length / 2);
  const median = rows.length % 2 ? rows[mid] : (rows[mid - 1] + rows[mid]) / 2;
  return { median: Math.round(median), rows: rows.length, city, country: 'egy' };
}
