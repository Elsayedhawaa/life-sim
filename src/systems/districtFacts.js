import { missingCountry } from '../data/countries.js';
/* v527 ONE DISTRICT, ONE SET OF FACTS. The land card and the shop card both read this function, so the people, the spend
   per head, the rival floor and the share a floor wins are the same numbers on both. Nothing here is new data: it is the
   census row, the national food spend, the labelled rival-floor assumption and the district's own shop rent, gathered in
   one place. */
import { supermarketDemand } from './supermarketDemand.js';
import { shopRentFor } from '../data/propertyMarket.js';
import { wageFactor } from '../data/economy.js';

export function districtFacts(S, district, floorSqm) {
  const year = Number(S && S.year) || 2026;
  const country = (S && S.country) || missingCountry();
  const d = supermarketDemand({ district, floorSqm, year, country });
  if (!d.ok) return { ok: false, district, refusal: d.refusal };
  const rent = shopRentFor(district);
  const f = wageFactor(country, year) / wageFactor(country, 2026);
  return {
    ok: true, district, year, floorSqm: Math.max(0, Number(floorSqm) || 0), demand: d,
    people: d.pop, census: d.census, spendPerHead: d.spendPerHead, rivalSqm: d.competingSqm, share: d.capture,
    shopRentPerSqm: rent ? Math.round(rent.perSqmMonth * f) : null,
    shopRent: rent ? { basis: rent.basis, date: rent.date, source: rent.source, city: !!rent.fallback, place: rent.place } : null
  };
}
