/* v758 - A SHOP'S PAYROLL FOLLOWS WHAT GOES OVER THE COUNTER.
   The month paid whatever crew the player had hired, and nothing else. That is fine for a workshop and wrong for a shop: a 250
   square metre shop and a 750 square metre shop selling three times as much were charged the same wages, because three people is
   three people. The result was the thing the play-tester found - a shop whose profit grew with its floor and whose costs did not.
   THE RATE IS SALES PER LABOUR HOUR, AND IT IS PUBLISHED, NOT CHOSEN. Sales a month divided by the people who made them, over a
   full-time year, gives the takings one paid hour produces in that country's own retail trade. Hours a month = takings / that rate,
   and the hours are paid at the shop's own wage, never below the country's statutory floor. A country with no published pair has no
   row and keeps the payroll it had, labelled UNSOURCED rather than borrowing another country's productivity: a rate is a fact about
   a country's shops, not a dial.

   WHAT THIS FILE DOES NOT DO: it does not decide how many people the shop hires, and it does not cap what it can sell. The player
   still hires, and a shop that has hired enough pays no more than its payroll. The line bites where a shop has not staffed the
   volume it is doing - which, at a real floor and a real item price, is most big shops.

   THIS IS TWO COUNTRIES OF FOUR, AND IT SAYS SO. America and Germany have a published pair of retail sales and retail employment;
   Britain and Egypt do not, so their shops keep the payroll they had. Do not read a flat German margin and assume it holds
   everywhere - it holds where a rate exists.
   WHERE THE ARBITRAGE SURVIVES IT IS A THRESHOLD, NOT A FAULT. Margin is flat from 500 square metres up in both sourced countries.
   America still climbs from 250 to 500 because its smallest shop carries a crew sized for a shop twice its size - three people on
   11,270 of wages against a volume that needs 5,991 - and the moment the volume outgrows the crew the wage line becomes the
   volume's own and the share halves. A player who hires to the volume pays nothing for that step and a player who does not pays for
   it: a decision with a cost, which is the first one this shop has had.

   HOURS PER FULL-TIME YEAR is a conversion, not a measurement: 2,080 hours is 40 hours over 52 weeks, and it is applied to every
   country the same way so that the only per-country input is the published pair of sales and people. */

import { priceFactor } from './economy.js';

export const HOURS_PER_FULL_TIME_YEAR = 2080;

/* A RATE CARRIES ITS YEAR, AND THE SHOP'S REVENUE IS 2026 MONEY. A published figure from an older year is lifted to the game's
   reference year with the game's own consumer-price factor for that country, so the two sides of the division are the same money.
   Dividing 2026 takings by a 2019 rate would overstate the hours by the whole of the inflation since. */
const in2026 = (amount, country, year) => amount / (priceFactor(country, year) || 1);

/* v764 - 'sourced' is the country's own published figure; 'estimated' is built from a named source that is not that country's
   own measured rate, and it is what Britain is. A player reads "an estimate", never "modelled". */
export const SALES_PER_LABOUR_HOUR = {
  /* AMERICA IS SOURCED, AND FROM TWO PUBLISHERS RATHER THAN ONE. Census retail sales (the monthly retail trade survey, September
     2026: 653,943 million dollars) over BLS retail employment (15,501.3 thousand, all employees, latest seasonally adjusted) is
     42,185.90 dollars of sales per employee a month. Over 173.33 hours that is 243.40 dollars of takings an hour. */
  usa: {
    rate: 653943e6 / 15501300 / (HOURS_PER_FULL_TIME_YEAR / 12),
    basis: 'Census monthly retail trade survey, September 2026: 653,943 million dollars of retail sales (excluding food services) over BLS current employment statistics retail employment of 15,501.3 thousand - 42,185.90 dollars of sales per employee a month, 243.40 dollars an hour over a 2,080-hour year.',
    source: 'https://fred.stlouisfed.org/data/MRTSSM44000USS ; https://www.bls.gov/iag/tgs/iag44-45.htm',
    date: 'September 2026 (sales), latest month (employment)',
    kind: 'sourced',
  },
  /* GERMANY IS SOURCED FROM ONE PUBLISHER AND SAYS SO. Handelsdaten's series on net turnover per person employed in German retail
     (excluding motor vehicles) gives 165,000 euros a year in 2019 - its own reading of the Destatis trade statistics. Over a
     2,080-hour year that is 79.33 euros of takings an hour. One route, not two, and the row says which. */
  deu: {
    rate: in2026(165000, 'deu', 2019) / HOURS_PER_FULL_TIME_YEAR,
    basis: 'Handelsdaten (Destatis trade statistics): net turnover per person employed in German retail excluding motor vehicles, 165,000 euros a year in 2019, lifted to 2026 money with our German consumer-price factor (2019 prices are 80.73 per cent of 2026) - 204,383 euros, 98.26 euros of takings an hour over a 2,080-hour year.',
    source: 'https://www.handelsdaten.de/deutschsprachiger-einzelhandel/umsatz-je-beschaeftigten-einzelhandel-deutschland-zeitreihe',
    date: '2019',
    kind: 'sourced',
  },
  /* BRITAIN IS AN ESTIMATE BUILT FROM ITS OWN HOUSEHOLD-GOODS TRADE, AND THE BRACKET IS NAMED. Dunelm Group's Annual Report and preliminary
     results for the 52 weeks to 28 June 2025 give total revenue of 1,771.0 million pounds and around 12,000 colleagues - 147,583
     pounds of sales a person, 70.95 pounds of takings an hour over a 2,080-hour year. That is the right trade: a household-goods
     retailer, not a grocer. Tesco's Annual Report 2025 gives 63.6bn of group sales and more than 340,000 colleagues, which is 90
     pounds an hour, and it is the ceiling rather than the middle because food turns faster than furnishings; it corroborates the
     order of magnitude and is not used as the rate. AN ESTIMATE, not SOURCED: one retailer's own accounts, in the trade, at the
     conservative end of a 70.95 to 90 bracket. v764: the tag a player reads is "An estimate:", and the three kinds are named
     above SALES_PER_LABOUR_HOUR.
     https://corporate.dunelm.com/media/a05ozxqe/dunelm-fy25-prelim-results-final.pdf
     https://www.tescoplc.com/media/ky0bfwpo/tesco_ar25_interactive.pdf */
  gbr: {
    rate: 1771.0e6 / 12000 / HOURS_PER_FULL_TIME_YEAR,
    basis: 'An estimate: Dunelm Group FY25 (52 weeks to 28 June 2025) total revenue 1,771.0 million pounds over around 12,000 colleagues - 147,583 pounds of sales a person, 70.95 pounds of takings an hour over a 2,080-hour year. Cross-checked against Tesco FY25 (63.6bn group sales, more than 340,000 colleagues, 90 pounds an hour), which is the ceiling because food turns faster than furnishings. One retailer, in the trade, at the conservative end of a 70.95 to 90 bracket.',
    source: 'https://corporate.dunelm.com/media/a05ozxqe/dunelm-fy25-prelim-results-final.pdf',
    date: 'FY25, 52 weeks to 28 June 2025',
    kind: 'estimated',
  },
  /* BRITAIN AND EGYPT HAVE NO ROW, AND THAT IS THE ROW. No published pair of retail sales and retail employment was reached for
     either, so their shops keep the payroll they had rather than wearing America's productivity or Germany's. The absence is
     stated here so the next reader knows it is a gap and not an oversight. */
};

export function shopLabourRowFor(country) {
  const key = String(country || '').toLowerCase().trim();
  return SALES_PER_LABOUR_HOUR[key] || null;
}

/* Hours a month that a month's takings take to serve. Null when the country has no row: the caller then charges no volume labour
   and the shop keeps the payroll it had. */
export function shopLabourHoursFor(revenueLocal, country) {
  const row = shopLabourRowFor(country);
  const revenue = Number(revenueLocal);
  if (!row || !(row.rate > 0) || !(revenue > 0)) return null;
  return revenue / row.rate;
}
