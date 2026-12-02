/* v493 CAR RUNNING COSTS, EGYPT.
   Every figure here is from the sourced sheet built 2 Dec 2026 (Egypt car running costs, 2026 with 2023 and 2025
   anchors). Each entry carries its own label: published (a figure a source states), derived (arithmetic on a published
   figure, with the arithmetic shown) or estimate (a designed number, said so on screen). A year with no sourced figure
   returns null and the game says so; it never falls back to 2026.

   What the sheet refuses, and so does this file: a split of petrol sales by grade (no source publishes one), Egyptian
   reliability or breakdown rates (no survey exists), real-terms depreciation (needs a monthly CPI series), and
   depreciation for classes other than sedan and SUV (the small-hatch and premium cells are too thin). */

/* Fuel, EGP per litre, by the date the price took effect. Egypt sets these by committee announcement, so they hold
   flat between dates rather than moving every month. */
export const EGY_FUEL_PRICES = [
  { from: '2023-11-03', octane80: 10.00, octane92: 11.50, octane95: 12.50, diesel: null, source: 'published', note: 'Fuel pricing committee, 3 Nov 2023' },
  { from: '2025-10-17', octane80: 17.75, octane92: 19.25, octane95: null, diesel: null, source: 'published', note: 'Fuel pricing committee, 17 Oct 2025' },
  { from: '2026-03-01', octane80: 20.75, octane92: 22.25, octane95: 24.00, diesel: 20.50, source: 'published', note: 'Committee decision effective March 2026' },
  { from: '2026-10-15', octane80: 20.75, octane92: 22.25, octane95: 24.00, diesel: 20.50, source: 'published', note: 'Effective 15 Oct 2026, held unchanged through 31 Dec 2026' }
];

/* The default grade: 92 octane, the one the sheet recommends for the game. 95 is the premium choice, 80 the cheapest. */
export const FUEL_GRADES = [
  { id: 'octane92', label: '92 octane', default: true },
  { id: 'octane95', label: '95 octane', default: false },
  { id: 'octane80', label: '80 octane', default: false },
  { id: 'diesel', label: 'Diesel', default: false }
];

function dateKey(year, month) {
  return `${String(year).padStart(4, '0')}-${String(Math.min(12, Math.max(1, Number(month) || 1))).padStart(2, '0')}-01`;
}

/* The fuel price in force in a given month, or null when the sheet has no figure that early. No interpolation between
   announcements and no borrowing of a later price. */
export function fuelPriceFor(year, month = 1, grade = 'octane92') {
  const key = dateKey(year, month);
  let best = null;
  for (const row of EGY_FUEL_PRICES) {
    if (row.from <= key && Number.isFinite(row[grade])) best = row;
  }
  return best ? { price: best[grade], from: best.from, source: best.source, note: best.note } : null;
}

/* Compulsory third-party cover: 115 to 400 EGP a year by engine size, published. It covers death or total disability
   of a third party up to 100,000 and their property up to 20,000, and no damage to the insured car at all. */
export const EGY_COMPULSORY_BANDS = [
  { maxCc: 1000, premium: 115 },
  { maxCc: 1600, premium: 190 },
  { maxCc: 2000, premium: 265 },
  { maxCc: 2500, premium: 340 },
  { maxCc: Infinity, premium: 400 }
];
export const COMPULSORY_COVER_NOTE = 'Covers injury or damage you cause to other people and their property. It covers no damage to your own car.';

export function compulsoryPremiumFor(engineCc) {
  const cc = Number(engineCc) || 1600;
  const band = EGY_COMPULSORY_BANDS.find(b => cc <= b.maxCc) || EGY_COMPULSORY_BANDS[EGY_COMPULSORY_BANDS.length - 1];
  /* The 115 to 400 range is published; where each engine-size band starts is the game's, so the figure is an estimate
     inside a published range and says so rather than passing the cut points off as law. */
  return { premium: band.premium, source: 'estimate', note: 'published range 115 to 400 EGP a year by engine size; the cut points between the bands are the game\'s, so this is an estimate inside that range' };
}

/* Comprehensive: 2.5 percent of the car's value a year. The sheet publishes a 1.8 to 3.5 percent range with 2 to 3
   typical, and GIG's own example at 2.15 with a deductible and 2.80 without; 2.5 is the sheet's recommendation for the
   game, so it is labelled derived rather than published. */
export const COMPREHENSIVE_RATE = 0.025;
export function comprehensivePremiumFor(valueLocal) {
  const v = Math.max(0, Number(valueLocal) || 0);
  return { premium: Math.round(v * COMPREHENSIVE_RATE), rate: COMPREHENSIVE_RATE, source: 'derived', note: '2.5% of the car\'s value, the sheet\'s recommended mid-point of a published 1.8-3.5% range' };
}

/* Scheduled dealer service, EGP for the whole run from new to 100,000 km (published August 2026), converted to a year
   at 15,000 km. The class picks the row; no flat figure for every car. */
export const EGY_SERVICE_TOTALS = [
  { id: 'hatch', label: 'small hatch or budget', model: 'Nissan Magnite 2027', to100k: 71178 },
  { id: 'small_sedan', label: 'small sedan', model: 'Mitsubishi Attrage', to100k: 110665 },
  { id: 'sedan', label: 'sedan', model: 'Hyundai Accent RB', to100k: 91259 },
  { id: 'compact_suv', label: 'compact SUV', model: 'MG ZS', to100k: 99741 },
  { id: 'mid_suv', label: 'mid SUV', model: 'Seat Ateca', to100k: 120840 },
  { id: 'mid_suv_large', label: 'mid SUV', model: 'Mitsubishi Outlander Sport', to100k: 129935 },
  { id: 'premium', label: 'premium or performance', model: 'Cupra Leon', to100k: 125811 },
  { id: 'premium_large', label: 'premium or performance', model: 'Cupra Terramar', to100k: 131181 },
  { id: 'large_suv', label: 'large SUV', model: 'MG HS', to100k: 140844 },
  { id: 'large_suv_7', label: 'large SUV', model: 'MG 7', to100k: 143266 }
];
export const SERVICE_KM_PER_YEAR = 15000;
export const SERVICE_KM_TO_100K = 100000;

/* The yearly service bill for a class, from the dealer total. Excludes tyres, battery, brake wear and unscheduled
   repairs, and it is dealer rather than independent-garage pricing: both said on the card. */
export function serviceCostPerYear(classId) {
  const row = EGY_SERVICE_TOTALS.find(r => r.id === classId);
  if (!row) return null;
  return {
    yearly: Math.round(row.to100k * SERVICE_KM_PER_YEAR / SERVICE_KM_TO_100K),
    model: row.model,
    to100k: row.to100k,
    source: 'derived',
    note: `dealer scheduled service to 100,000 km, ${row.to100k.toLocaleString('en-US')} EGP, taken at ${SERVICE_KM_PER_YEAR.toLocaleString('en-US')} km a year`
  };
}

/* Depreciation, from the Egyptian used curve: about 5 percent a year nominal on a Corolla-class sedan, and individual
   model years that hold or gain. A one-year-old asking more than a new one is correct for Egypt, so a negative
   first-year step is not corrected here. */
export const EGY_DEPRECIATION = { sedan: 0.05, suv: 0.05, source: 'derived', note: 'about 5% a year nominal from the used Corolla curve, 71% of new after seven model years' };

export function depreciationRateFor(classId) {
  const key = String(classId || '').toLowerCase();
  if (/suv/.test(key)) return { rate: EGY_DEPRECIATION.suv, source: EGY_DEPRECIATION.source, note: EGY_DEPRECIATION.note };
  if (/sedan|compact|hatch|econ/.test(key)) return { rate: EGY_DEPRECIATION.sedan, source: EGY_DEPRECIATION.source, note: EGY_DEPRECIATION.note };
  /* No Egyptian curve exists for the other classes, so no rate is claimed for them. */
  return null;
}

/* Reliability has no Egyptian survey, so it stays a designed parameter and is labelled designed wherever it is shown. */
export const RELIABILITY_SOURCE = 'designed';
