/* Weak28-D — personal debt relief + travel disruption profiles.
   Every figure is MODELLED and labelled so where the player meets
   it. Shapes follow each country's real institutions (UK DRO/IVA,
   US Chapter 7/13 shape, German consumer insolvency, French
   over-indebtedness commission, Gulf/Egypt thin or no personal
   discharge); no figure here is a statute. Money caps/fees are in
   months of the modest-rent basket so they scale by country/era. */
const R = (from, feeRent, dischargeM, creditY, incomePct, incomeM, repeatY, jobBarY) =>
  ({ from, feeRent, dischargeM, creditY, incomePct, incomeM, repeatY, jobBarY });
/* bankruptcy / arrangement (IVA-like) / dmp (informal plan, no
   discharge) / dro (low-debt order). null = no such route. */
export const DEBT_RELIEF = {
  egy: { thin: 'Egypt has no personal bankruptcy discharge for ordinary consumer debt in this model: creditors, courts and cheques/trust receipts bite, and the honest route is a negotiated repayment plan or family/court settlement, not a clean slate.',
    bankruptcy: null, arrangement: null,
    dmp: R(1960, 0.2, 0, 5, 0.30, 60, 3, 0), dro: null },
  sau: { thin: 'Saudi personal insolvency is thin and recent in this model: a court-supervised settlement exists from the late 2010s, unpaid debt can still mean a travel ban, and there is no low-debt order.',
    bankruptcy: R(2018, 2, 36, 7, 0.35, 36, 8, 5), arrangement: R(2018, 1.5, 60, 7, 0.35, 60, 8, 3),
    dmp: R(1960, 0.2, 0, 5, 0.35, 60, 3, 0), dro: null },
  uae: { thin: 'UAE personal insolvency is thin and recent in this model: a court settlement exists from about 2020, bounced-cheque and travel-ban pressure came first for decades, and there is no low-debt order.',
    bankruptcy: R(2020, 2, 36, 7, 0.35, 36, 8, 5), arrangement: R(2020, 1.5, 60, 7, 0.35, 60, 8, 3),
    dmp: R(1960, 0.2, 0, 5, 0.35, 60, 3, 0), dro: null },
  gbr: { bankruptcy: R(1960, 1.2, 12, 6, 0.50, 36, 6, 1), arrangement: R(1986, 1.0, 60, 6, 0.50, 60, 6, 0),
    dmp: R(1960, 0, 0, 6, 0.40, 84, 2, 0), dro: R(2009, 0.15, 12, 6, 0, 0, 6, 0) },
  usa: { bankruptcy: R(1960, 1.0, 6, 8, 0.40, 36, 8, 0), arrangement: R(1960, 1.0, 60, 7, 0.45, 60, 4, 0),
    dmp: R(1960, 0.1, 0, 5, 0.40, 60, 2, 0), dro: null },
  deu: { bankruptcy: R(1999, 1.0, 36, 5, 0.50, 36, 11, 3), arrangement: R(1999, 0.8, 60, 5, 0.50, 60, 8, 0),
    dmp: R(1960, 0.1, 0, 5, 0.40, 72, 2, 0), dro: null },
  can: { bankruptcy: R(1960, 1.2, 12, 7, 0.50, 36, 7, 2), arrangement: R(1960, 1.0, 60, 6, 0.45, 60, 5, 0),
    dmp: R(1960, 0.1, 0, 6, 0.40, 60, 2, 0), dro: null },
  aus: { bankruptcy: R(1960, 0.6, 36, 5, 0.45, 36, 6, 3), arrangement: R(1996, 0.8, 60, 5, 0.45, 60, 6, 0),
    dmp: R(1960, 0.1, 0, 5, 0.40, 60, 2, 0), dro: null },
  nld: { bankruptcy: R(1998, 0.8, 36, 5, 0.50, 36, 10, 2), arrangement: R(1998, 0.6, 60, 5, 0.50, 60, 8, 0),
    dmp: R(1960, 0.1, 0, 5, 0.40, 60, 2, 0), dro: null },
  fra: { bankruptcy: R(1989, 0.4, 24, 5, 0.40, 36, 8, 2), arrangement: R(1989, 0.3, 84, 5, 0.40, 84, 6, 0),
    dmp: R(1960, 0.1, 0, 5, 0.40, 72, 2, 0), dro: null },
  jpn: { bankruptcy: R(1960, 1.5, 12, 7, 0.40, 36, 7, 3), arrangement: R(2001, 1.0, 60, 7, 0.40, 60, 7, 0),
    dmp: R(1960, 0.2, 0, 5, 0.40, 60, 2, 0), dro: null },
  ita: { bankruptcy: R(2012, 1.0, 36, 6, 0.45, 36, 8, 3), arrangement: R(2012, 0.8, 60, 6, 0.45, 60, 6, 0),
    dmp: R(1960, 0.2, 0, 5, 0.40, 72, 2, 0), dro: null },
  sgp: { bankruptcy: R(1960, 1.5, 36, 7, 0.50, 36, 8, 5), arrangement: R(1995, 1.0, 60, 6, 0.50, 60, 6, 0),
    dmp: R(1960, 0.2, 0, 5, 0.40, 60, 2, 0), dro: null },
  bra: { bankruptcy: R(2021, 0.6, 36, 5, 0.35, 36, 8, 2), arrangement: R(2021, 0.4, 60, 5, 0.35, 60, 6, 0),
    dmp: R(1960, 0.1, 0, 5, 0.35, 60, 2, 0), dro: null },
  ind: { thin: 'India has no working personal insolvency discharge for ordinary consumer debt in this model: recovery is creditor-by-creditor and court-by-court, so the honest route is a negotiated plan.',
    bankruptcy: null, arrangement: null,
    dmp: R(1960, 0.2, 0, 5, 0.35, 60, 3, 0), dro: null },
  che: { bankruptcy: R(1960, 1.2, 12, 5, 0.50, 36, 8, 3), arrangement: R(1960, 0.8, 60, 5, 0.50, 60, 6, 0),
    dmp: R(1960, 0.1, 0, 5, 0.40, 60, 2, 0), dro: null },
  swe: { bankruptcy: R(1960, 0.6, 60, 5, 0.45, 60, 10, 3), arrangement: R(1994, 0.4, 60, 5, 0.45, 60, 8, 0),
    dmp: R(1960, 0.1, 0, 5, 0.40, 60, 2, 0), dro: null },
  tur: { thin: 'Turkey has no consumer discharge route in this model: enforcement and restructuring talks are the honest path, not a clean slate.',
    bankruptcy: null, arrangement: R(2004, 0.8, 60, 6, 0.40, 60, 8, 2),
    dmp: R(1960, 0.2, 0, 5, 0.35, 60, 3, 0), dro: null }
};
export const ROUTE_NAMES = {
  bankruptcy: 'Bankruptcy (modelled)',
  arrangement: 'Formal repayment arrangement, IVA-like (modelled)',
  dmp: 'Debt management plan, informal (modelled)',
  dro: 'Debt relief order, low-debt (modelled)'
};
/* DRO-style caps, in modest-rent months (modelled): low debt, low
   assets, low spare income — all three, or it is not this route. */
export const DRO_CAPS = { debtRentMonths: 36, assetRentMonths: 3, spareRentMonths: 0.15 };
export const RECENT_DEBT_MONTHS = 6; /* borrowed-to-discharge guard */

/* Flight disruption rights by region/era (modelled). EU/UK fixed
   compensation from 2005; Canada from 2019; USA: refund choice on
   cancellation, no delay compensation; Gulf/Egypt/elsewhere: care
   and rebooking, honestly no fixed cash right in this model. */
export const EU_FLIGHT_COUNTRIES = ['gbr', 'deu', 'fra', 'nld', 'ita', 'swe'];
export function flightRightsProfile(countryId, year) {
  const y = Number(year) || 2026;
  if (EU_FLIGHT_COUNTRIES.includes(countryId))
    return y >= 2005
      ? { kind: 'eu', from: 2005, delayHours: 3, bandsEur: [250, 400, 600], care: true,
          words: 'EU/UK-style fixed compensation (modelled): 250/400/600 EUR by distance for a delay of 3 hours or more, a cancellation, or denied boarding, unless extraordinary circumstances; meals and a hotel when stranded overnight; refund or rebooking, your choice.' }
      : { kind: 'pre-eu', from: 2005, delayHours: 3, bandsEur: [0, 0, 0], care: true,
          words: `No fixed EU compensation right yet in ${y} (modelled; it starts around 2005): the airline owes rebooking or a refund and care when stranded, not fixed cash.` };
  if (countryId === 'can')
    return y >= 2019
      ? { kind: 'can', from: 2019, delayHours: 3, bandsEur: [125, 250, 450], care: true,
          words: 'Canadian-style compensation (modelled): smaller fixed sums by delay length from 2019, plus care and refund-or-rebooking.' }
      : { kind: 'none', from: 2019, bandsEur: [0, 0, 0], care: true,
          words: `No fixed Canadian compensation right yet in ${y} (modelled; it starts around 2019): rebooking, refund and care only.` };
  if (countryId === 'usa')
    return { kind: 'usa', from: 1960, bandsEur: [0, 0, 0], care: false,
      words: 'USA (modelled): no fixed delay compensation; a cancelled flight means a cash refund if you do not take the rebooking, and denied boarding pays separately. A voucher is the airline offer, never your only choice.' };
  return { kind: 'care-only', from: 1960, bandsEur: [0, 0, 0], care: true,
    words: 'Here (modelled) there is no fixed delay-compensation right: rebooking or refund on cancellation, and meals/a hotel when the airline strands you overnight. Anything more is goodwill.' };
}
