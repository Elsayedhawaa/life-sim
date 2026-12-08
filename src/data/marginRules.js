/* Margin rules — Elsayed's ruling, 8 Dec 2026: "Do a real rules but
   suitable for a game not much complicated."
   One small rule system, read in one place:
   1. Target margin bands by business kind. Sourced bands stay sourced;
      bands with no source are labelled modelled, never dressed as sourced.
   2. One labour-share definition: the wage bill of the roster the launch
      actually hires, divided by home takings (revLocal x 0.8). The same
      payroll/takings pair prices the launch and is quoted on the card.
   3. One conversion rule: a converted business must trial at 0.5x-2x its
      old takings AND not lose money, or it is refused unchanged.
   4. Total labour heads including the manager equal the coverage heads;
      a counter-shop manager is a working head paid on the shop entry-tier
      base, a professional manager keeps the mid-tier base.
   5. One trade, one anchor: price, unit cost, capacity and floor come
      from the same brief/catalogue identity. */
export const MARGIN_BANDS = {
  food:         { lo: 0.02, hi: 0.20, basis: 'cafe/restaurant 2% before owner near published ~5% average; roastery queue band 5-20%' },
  retail:       { lo: 0.03, hi: 0.13, basis: 'small-shop test ranges near published retail net 3-8%, healthy 5-12%' },
  professional: { lo: 0.14, hi: 0.26, basis: 'professional-margins test band; law firm exception 35-45% sourced (Olmstead, in test)' },
  services:     { lo: 0.05, hi: 0.25, basis: 'queue-margins bands near published small-business ranges in test header' },
  tech:         { lo: 0.14, hi: 0.26, basis: 'software agencies 11-13% net, top decile 30-35% (test header); band used here 14-26%' },
};
export const LABOUR_SHARE = { cafe: 0.32, restaurant: 0.32, salon: 0.45, gym: 0.384 };
export const LABOUR_SHARE_BASIS = 'cafe 28-35% and salon 40-55% published ranges, gym payroll median 38.4% (sources in businessEngine header); midpoints modelled';
export const CONVERSION_MIN_REVENUE_SHARE = 0.5;
export const CONVERSION_MAX_REVENUE_SHARE = 2;
export const CONSTRUCTION_MARKUP = 1.15; /* modelled contractor markup on build cost */
