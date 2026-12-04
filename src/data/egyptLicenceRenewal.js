/* v670: the Egyptian private driving-licence fee is a SCHEDULE, not a number. His play tester caught the fault: a 2026 fee
   schedule (900 EGP service fee, in force from 1 October 2026) was being converted into 1997 pounds and printed onto a
   licence that expires in 1999, so a 1997 life read "Service fee 49.57 EGP, taxes 34.7, counter total 84.27". That is the
   same fault as the 156 fake 90s cars: a modern price sitting in an old life, with nothing in the data holding the year.

   WHAT IS SOURCED
   - 20 EGP for a private driving licence, from the schedule annexed to Law 147 of 1984 (the state financial resources
     development fee), as it stood before the 2018 amendment. The schedule's private-licence line reads "20 EGP, 000
     milliemes" (lawyeregypt.net, text of the law published 5 June 2018, ahead of the amendment).
   - 300 EGP for a private licence (ten years) from Law 153 of 2018, ratified 28 June 2018, which replaced the 20 EGP line
     (Ahram, Almasry Alyoum, Ahl Masr, all 5-28 June 2018).
   - 900 EGP service fee and 630 EGP taxes from 1 October 2026, the figures this bundle already carried and their own bases.
   WHAT IS NOT SOURCED: the separate taxes line before the 2026 schedule (none is published for those years, so the card
   prints no taxes line rather than a guess), and the medical exam before its last published price.
   A year with no schedule prints no fee at all: no figure is better than a modern one in an old life. */
export const EGY_LICENCE_RENEWAL = {
  validityYears: 10,
  validityBasis: 'Article 37 sets the period by licence category; the private car category is ten years.',
  renewWithinDays: 30,
  technicalTestOnRenewal: false,
  medicalOnRenewal: true,
  lateFee: null,
  lapseConsequence: 'driving on an expired licence is an offence',
  governorateVariation: false,
};

/* Each entry is in force from its year until the next one starts. `taxes` and `medicalLastPublished` are null where no
   published figure exists for that period: the card prints the line only when there is a number behind it. */
export const EGY_LICENCE_SCHEDULE = [
  {
    fromYear: 1984,
    fromDate: '4 October 1984',
    serviceFee: 20,
    taxes: null,
    medicalLastPublished: null,
    serviceFeeBasis: 'the schedule annexed to Law 147 of 1984, private driving licence line, 20 EGP',
    taxesBasis: null,
    medicalBasis: null
  },
  {
    fromYear: 2018,
    fromDate: '28 June 2018',
    serviceFee: 300,
    taxes: null,
    medicalLastPublished: null,
    serviceFeeBasis: 'Law 153 of 2018, which replaced the 20 EGP private-licence line with 300 EGP for a ten-year licence',
    taxesBasis: null,
    medicalBasis: null
  },
  {
    fromYear: 2026,
    fromDate: '1 October 2026',
    serviceFee: 900,
    taxes: 630,
    medicalLastPublished: 300,
    serviceFeeBasis: 'two outlets carrying the same official table, and the Interior Ministry announcement of 30 September 2026',
    taxesBasis: 'the last published itemised breakdown before the 1 October 2026 cut, so it is not a 2026 figure',
    medicalBasis: 'the last published price, dated before October 2026; the current price is not published'
  }
];

/* The schedule in force in a given year, or null when no schedule is sourced for it. Never falls forward or back: a 1997
   life gets the 1984 schedule and cannot see a 2026 figure. */
export function egyLicenceScheduleFor(year) {
  const y = Number(year);
  if (!Number.isFinite(y)) return null;
  let out = null;
  for (const e of EGY_LICENCE_SCHEDULE) if (y >= e.fromYear) out = e;
  return out;
}

/* Service fee plus taxes for that year, or null when the year has no sourced schedule. The medical exam is charged
   separately and is deliberately absent from this figure. */
export function egyLicenceCounterTotal(year) {
  const e = egyLicenceScheduleFor(year);
  if (!e) return null;
  return (Number(e.serviceFee) || 0) + (Number(e.taxes) || 0);
}
