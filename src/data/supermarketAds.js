/* v502 ADVERTISING FOR A SUPERMARKET FLOOR. Cost per reach is a measured Egyptian figure; the effect on turnover is a
   published elasticity applied to a published ad-to-sales norm, and is MODELLED. Nothing here is a game invention. */

/* Cost per 1,000 views. A reviewed Egyptian Meta account, 276,561 EGP spent over 3.7M impressions, reported 14 Nov 2026
   (updated 23 Nov 2026): 74.7 EGP a thousand. Other 2026 guides give 18-32, 20-60, 75-130 and 233, so the spread is wide;
   the one with the spend and the impressions behind it is used, and the others are named, not blended. */
export const AD_CPM = {
  value: 74.7, year: 2026,
  others: 'other 2026 guides range 18-233',
  source: 'Neumarketing, Meta ads prices in Egypt, 15 Nov 2026 (updated 23 Nov 2026)',
  url: 'https://neumarketing.net/ar/%D8%A3%D8%B3%D8%B9%D8%A7%D8%B1-%D8%A5%D8%B9%D9%84%D8%A7%D9%86%D8%A7%D8%AA-%D8%A7%D9%84%D9%81%D9%8A%D8%B3-%D8%A8%D9%88%D9%83-%D9%81%D9%8A-%D9%85%D8%B5%D8%B1/',
  date: '2026-11-15'
};

/* What grocery stores spend on advertising: 0.7% of sales (Media Group Online, 2023 advertising-to-sales ratios, US
   grocery stores). It is a US figure, so it is MODELLED as the norm for the floor too. */
export const AD_NORM = {
  share: 0.007,
  source: 'Media Group Online, 2023 Advertising-to-Sales Ratios, grocery stores 0.7%',
  url: 'https://mediagrouponlineinc.com/wp-content/uploads/2023/07/AdToSalesRatios23.pdf', date: '2023-07'
};

/* Advertising elasticity: a meta-analysis of 751 short-term elasticities found a mean of 0.12 (sales rise 0.12% for
   every 1% more advertising). Sethuraman, Tellis and Briesch, Journal of Marketing Research, June 2011. The 0.12 is
   short term, so the lift lasts only while the money is spent. MODELLED: it is a brand-advertising average, applied to a
   floor, and the curve is (1 + spend / norm) ^ 0.12 - 1, so the first norm's worth lifts turnover 8.7%, and each
   doubling after it adds less. */
export const AD_ELASTICITY = {
  value: 0.12,
  source: 'Sethuraman, Tellis and Briesch, How Well Does Advertising Work?, J. Marketing Research 48(3), 2011',
  url: 'https://doi.org/10.1509/jmkr.48.3.457', date: '2011-06'
};

export const AD_LEVELS = [
  { id: 'off', label: 'Off', mult: 0 },
  { id: 'half', label: 'Half the norm', mult: 0.5 },
  { id: 'norm', label: 'The norm', mult: 1 },
  { id: 'double', label: 'Double', mult: 2 },
  { id: 'quad', label: 'Four times', mult: 4 }
];

/* One month of ads on one floor. turnoverMonthly is the floor's own trading turnover, f scales 2026 money to now. */
export function adsMonth({ turnoverMonthly, marginPct, levelId, f = 1 }) {
  const lv = AD_LEVELS.find(l => l.id === levelId) || AD_LEVELS[0];
  const norm = turnoverMonthly * AD_NORM.share;
  const spend = norm * lv.mult;
  const uplift = lv.mult > 0 ? Math.pow(1 + lv.mult, AD_ELASTICITY.value) - 1 : 0;
  const extraTurnover = turnoverMonthly * uplift;
  const extraMargin = extraTurnover * marginPct;
  const views = spend / (AD_CPM.value * f) * 1000;
  return { level: lv, spend, uplift, extraTurnover, extraMargin, net: extraMargin - spend, views };
}
