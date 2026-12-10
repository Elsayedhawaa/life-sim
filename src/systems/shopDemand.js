/* v515 What a cafe's district can give it. The district's cafe spend is the pool; the old business chain (staff,
   morale, repeat customers, premises, price) still decides how much of it the shop takes, up to a ceiling share. */
import { CATERING, CAFE_POOL, CAFE_CAP, SHOP_REFUSED, SHOP_REFUSED_URLS } from '../data/shopDemand.js';
import { GROWTH, DISTRICT_CENSUS, populationFactor } from '../data/supermarketDemand.js';
import { wageFactor } from '../data/economy.js';
import { countryOfRecord } from './recordCountry.js';

export function shopDemand({ typeId, district = null, year = 2026, country = null } = {}) {
  if (SHOP_REFUSED[typeId]) return { ok: false, kind: 'refused', typeId, refusal: SHOP_REFUSED[typeId], url: SHOP_REFUSED_URLS[typeId] };
  if (typeId !== 'cafe') return { ok: false, kind: 'none', typeId, refusal: '' };
  /* The census is Egypt's: an omitted country is Egypt only where the named
     district is a census row, derived from the row; otherwise no figure. */
  if (!country && district && DISTRICT_CENSUS[district]) country = 'egy';
  if (country !== 'egy') return { ok: false, kind: 'country', typeId, refusal: 'The demand figures are Egyptian (CAPMAS), so there is no district figure for this country.' };
  if (!district) return { ok: false, kind: 'nodistrict', typeId, refusal: 'No district chosen for this shop yet, so it trades on the general business chain alone.' };
  const row = DISTRICT_CENSUS[district];
  if (!row) return { ok: false, kind: 'nopop', typeId, district, refusal: `No population figure for ${district}, so it trades on the general business chain alone.` };
  const y = Number(year) || 2026;
  const growth = populationFactor(y);
  const pop = row.pop * growth;
  const idx = wageFactor('egy', y) / wageFactor('egy', CATERING.moneyYear);
  const spendPerHead = CATERING.perHeadYear * idx;
  const cateringYear = pop * spendPerHead;
  const poolYear = cateringYear * CAFE_POOL.share;
  const ceilingYear = poolYear * CAFE_CAP.share;
  return {
    ok: true, kind: 'demand', typeId, district, country: 'egy', row, year: y, pop, census: row.pop, growth, index: idx,
    spendPerHead, cateringYear, poolYear, ceilingYear, poolMonthly: poolYear / 12, ceilingMonthly: ceilingYear / 12
  };
}

/* How many of the player's own cafes stand in the same district and city. They share the district's cafe room. */
export function sameDistrictShops(S, biz) {
  const d = biz && biz.premises && biz.premises.district;
  if (!d) return 1;
  const list = (S && S.career && S.career.businesses) || [];
  const n = list.filter(b => b && b.typeId === biz.typeId && !b.dead && b.premises && b.premises.district === d && (b.city || S.city) === (biz.city || S.city)).length;
  return Math.max(1, n);
}

/* Apply the ceiling to the chain's takings for one month. The district's ceiling is split across the player's own cafes
   in it, so a second cafe in the same place leaves each with less. Returns the takings and the record shown on screen. */
export function applyShopCeiling(S, biz, rawMonthly, year) {
  const d = shopDemand({ typeId: biz && biz.typeId, district: biz && biz.premises && biz.premises.district, year, country: countryOfRecord(S, biz) });
  if (!d.ok) return { raw: rawMonthly, d };
  const shops = sameDistrictShops(S, biz);
  const ceilingMonthly = d.ceilingMonthly / shops;
  const taken = Math.min(rawMonthly, ceilingMonthly);
  return { raw: taken, d, shops, ceilingMonthly, limited: rawMonthly > ceilingMonthly, chainMonthly: rawMonthly, shareOfPool: d.poolMonthly > 0 ? taken / d.poolMonthly : 0 };
}
