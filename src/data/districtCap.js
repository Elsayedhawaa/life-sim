/* v759 - THE DISTRICT IS THE LIMIT ON THE DOOR.
   The shop's month was capped by its floor and its crew and by nothing outside the building. A 250 square metre shop could take
   2,605,448 Egyptian pounds a month standing in a shiyakha of 10,563 people, which is 189 per cent of everything those households
   spend on household goods in a month - a shop selling to every household in the district twice over. Nothing in the model
   noticed, because nothing in the model knew who lived outside the door.
   WHO LIVES THERE IS ALREADY IN THE GAME. supermarketDemand.js carries CAPMAS's census populations by qism and shiyakha for
   Cairo and Alexandria, its household size, and its population growth from the 2017 census. This file reads that, adds what a
   household spends on household goods, and multiplies by the share of that spend a shop can win.

   WHAT IS SOURCED AND WHAT IS NOT.
   The district populations and the household size are sourced (CAPMAS 2017 census; HIECS 2021/22 household size 4.049).
   The spend per household is sourced from the same survey, and it is a SUBSET: 2,255.77 EGP a year is the mean annual household
   consumption on furniture (variable V050000), which is part of household goods rather than all of it. A subset makes the ceiling
   conservative - a shop is capped below the district's real spend - and the row says so rather than scaling the figure up to a
   total nobody published. It is lifted from 2022 money to the year played with the game's own Egyptian price factor.
   The share a shop can win is the same upper bound supermarketDemand.js already carries: Euromonitor, via the USDA FAS exporter
   guide, has small local grocers holding over half of Egyptian retail sales by value, so a shop's pool is taken as at most half.

   WHERE THERE IS NO POPULATION THERE IS NO CAP, AND THE ROW SAYS SO. America, Britain and Germany have city names in this game
   and no populations behind them, so no ceiling can be computed for their districts yet. They keep the month they had; the cap
   binds in Egypt, where the census is. A labelled absence, not a borrowed number. */
import { DISTRICT_CENSUS, HIECS, populationFactor, POOL } from './supermarketDemand.js';
import { priceFactor } from './economy.js';

/* Monthly household spend on household goods, in the year played, per country. Only Egypt has a published figure reached. */
export const HOUSEHOLD_GOODS_SPEND = {
  egy: {
    perYearLocal2022: 2255.77,
    basis: 'CAPMAS HIECS 2021/22: mean annual household consumption on furniture (variable V050000), 2,255.77 EGP over 12,463 households - a SUBSET of household goods, so the ceiling is conservative',
    source: 'https://metadata.capmas.gov.eg/en/index.php/catalog/747/variable/V6089',
    date: '2021/22',
    kind: 'sourced',
  },
};

export function householdGoodsSpendMonthly(country, year) {
  const row = HOUSEHOLD_GOODS_SPEND[String(country || '').toLowerCase()];
  if (!row) return null;
  const y = Number(year) || 2026;
  return (row.perYearLocal2022 * (priceFactor(String(country).toLowerCase(), y) / priceFactor(String(country).toLowerCase(), 2022))) / 12;
}

/* The most a shop standing in this district can take in a month. Null where nothing is known about who lives there. */
export function districtShopCeiling(S, b, districtOverride = null) {
  const country = String(b?.figuresCurrency || b?.country || S?.country || '').toLowerCase();
  const district = districtOverride || b?.premises?.district || null;
  const census = district ? DISTRICT_CENSUS[district] : null;
  if (!census) return null;
  const spend = householdGoodsSpendMonthly(country, S.year);
  if (!(spend > 0)) return null;
  const people = Number(census.pop) * populationFactor(S.year);
  const households = Math.round(people / HIECS.householdSize);
  if (!(households > 0)) return null;
  const pool = households * spend * POOL.share;
  return {
    district,
    households,
    spendPerHousehold: Math.round(spend * 100) / 100,
    poolShare: POOL.share,
    ceiling: Math.round(pool),
    basis: `${households} households in ${census.unit} (CAPMAS 2017 census, grown to ${S.year}) at ${Math.round(spend * 100) / 100} a month each (CAPMAS HIECS 2021/22 furniture spend, lifted to the year played), times the ${POOL.share} of that spend a shop can win (Euromonitor via USDA FAS: small grocers hold over half of Egyptian retail by value)`,
    source: census.url,
  };
}

/* The ceiling in items, at the shop's own price. */
export function districtShopCeilingItems(S, b, price, district = null) {
  const cap = districtShopCeiling(S, b, district);
  if (!cap) return null;
  const p = Number(price);
  if (!(p > 0)) return cap;
  return { ...cap, items: Math.floor(cap.ceiling / p) };
}
