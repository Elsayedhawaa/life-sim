/* v514 One calculation for what a supermarket floor can sell: catchment people x food spend per head x the supermarket
   pool x the share this floor wins, capped at what the floor can serve. Independent of the rent the floor pays. */
import { HIECS, GROWTH, DISTRICT_CENSUS, DISTRICT_CENSUS_REFUSED, COMPETING, POOL, CAPACITY, populationFactor } from '../data/supermarketDemand.js';
import { wageFactor, convertCurrency } from '../data/economy.js';

export function supermarketDemand({ district = null, floorSqm = 0, year = 2026, country = null } = {}) {
  const sqm = Math.max(0, Number(floorSqm) || 0);
  /* The census is Egypt's: an omitted country is Egypt only where the named
     district is a census row, derived from the row; otherwise no figure. */
  if (!country && district && DISTRICT_CENSUS[district]) country = 'egy';
  if (country !== 'egy') return { ok: false, refusal: 'No demand figure: the demand figures are Egyptian (CAPMAS), so there is no demand figure for this country.' };
  const row = DISTRICT_CENSUS[district];
  if (!district) return { ok: false, district, refusal: 'No demand figure: this floor stands on a city-wide plot with no district recorded, so there is no district to take a population from.' };
  if (!row) {
    const why = DISTRICT_CENSUS_REFUSED[district] || 'the census has no population row for this district here';
    return { ok: false, district, refusal: `No demand figure for ${district || 'this place'}: ${why}.` };
  }
  const y = Number(year) || 2026;
  const growth = populationFactor(y);
  const pop = row.pop * growth;
  const idx = wageFactor('egy', y) / wageFactor('egy', HIECS.moneyYear);
  const spendPerHead = HIECS.perHeadYear * idx;
  const poolYear = pop * spendPerHead * POOL.share;
  const competingSqm = pop / 1000 * COMPETING.sqmPer1000;
  const capture = sqm > 0 ? sqm / (sqm + competingSqm) : 0;
  const demandYear = poolYear * capture;
  const aedPerSqm = CAPACITY.aedPerSqmYear;
  const egpPerSqm2026 = convertCurrency(aedPerSqm, 'uae', 'egy', CAPACITY.moneyYear);
  const capPerSqm = egpPerSqm2026 * wageFactor('egy', y) / wageFactor('egy', CAPACITY.moneyYear);
  const capacityYear = capPerSqm * sqm;
  const soldYear = Math.min(demandYear, capacityYear);
  return {
    ok: true, district, country: 'egy', row, popBasis: row.basis || 'CAPMAS census, 28 March 2017', year: y, growth, pop, census: row.pop, spendPerHead, index: idx,
    poolYear, competingSqm, capture, demandYear, capacityYear, capPerSqm, soldYear,
    walkOutYear: Math.max(0, demandYear - capacityYear), walkOutMonthly: Math.max(0, demandYear - capacityYear) / 12
  };
}
