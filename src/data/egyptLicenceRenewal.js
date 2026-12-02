/* v494: the Egyptian private driving-licence renewal, as sourced. Every figure here is either published or named as the
   last published one before the 1 October 2026 cut. The medical exam is required at every renewal and its current price is
   not published, so it is shown as a separate line with its last published figure clearly dated and is never folded into
   the total. There is no late fee: the 40 EGP a day figure that circulates was denied officially, and the real consequence
   of an expired licence is that driving on it is an offence. Fees are central, posted at the unit, with no governorate
   difference. */
export const EGY_LICENCE_RENEWAL = {
  validityYears: 10,
  validityBasis: 'Article 37 sets the period by licence category; the private car category is ten years.',
  renewWithinDays: 30,
  technicalTestOnRenewal: false,
  medicalOnRenewal: true,
  serviceFee: 900,
  serviceFeeFrom: '1 October 2026',
  serviceFeeBasis: 'two outlets carrying the same official table, and the Interior Ministry announcement of 30 September 2026',
  taxes: 630,
  taxesBasis: 'the last published itemised breakdown before the 1 October 2026 cut, so it is not a 2026 figure',
  medicalCurrentPrice: null,
  medicalLastPublished: 300,
  medicalLastPublishedBasis: 'the last published price, dated before October 2026; the current price is not published',
  lateFee: null,
  lapseConsequence: 'driving on an expired licence is an offence',
  governorateVariation: false,
};

/* Service fee plus taxes only. The medical exam is charged separately and is deliberately absent from this figure. */
export function egyLicenceCounterTotal() {
  return EGY_LICENCE_RENEWAL.serviceFee + EGY_LICENCE_RENEWAL.taxes;
}
