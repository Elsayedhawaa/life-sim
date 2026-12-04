/* ============================================================================
   v670 - THE CAR'S OWN OPERATING LICENCE, PRICED BY THE LAW OF ITS YEAR.

   WHY THIS EXISTS
   The registration card on a 1997 car printed today's fee sheet scaled down by the price index: a modern receipt divided by
   eighteen. Egyptian vehicle charges are not market prices and were never indexed that way; they are set in a law, banded
   by engine capacity, and they sat unchanged for decades at a time.

   WHAT IS SOURCED
   Law 147 of 1984, item 8(a) - the private vehicle operating licence (رخصة تسيير السيارات الخاصة), the charge a car pays
   to stay on the road - as the law stood after its amendments up to Law 4 of 1997, which is the text in force in 1997:
     up to 1,000 cc            16 EGP
     over 1,000 to 1,300 cc    23 EGP
     over 1,300 to 1,600 cc    25 EGP
     over 1,600 to 2,000 cc   120 EGP
     over 2,000 to 2,500 cc   280 EGP
     2,500 cc and over, made before 1980   350 EGP
     2,500 cc and over, made 1980 or later 500 EGP
   The same item prices a private driving licence at 20 EGP, which is the figure the licence card already uses, and a
   replacement of a lost licence at 4.400 EGP. Source: the text of Law 147 of 1984 with its amendments, published 5 June
   2018 (lawyeregypt.net).
   WHAT IS NOT SOURCED: the bands after the 2018 amendment. Law 153 of 2018 raised the amounts and this module does not
   carry the new table, so a year after 2017 returns null and the card prints "not published" instead of a scaled figure.
   ========================================================================== */

export const EGY_VEHICLE_LICENCE = {
  fromYear: 1984,
  toYear: 2017,
  bands: [
    { maxCc: 1000, fee: 16 },
    { maxCc: 1300, fee: 23 },
    { maxCc: 1600, fee: 25 },
    { maxCc: 2000, fee: 120 },
    { maxCc: 2500, fee: 280 },
    { maxCc: Infinity, fee: 500, preYear: 350, preBefore: 1980 },
  ],
  source: 'Law 147 of 1984, item 8(a), as amended to Law 4 of 1997 (lawyeregypt.net, 5 June 2018)',
};

/* The operating licence for one car in one year, or null where no band is sourced for that year. */
export function egyVehicleLicenceFor(engineCc, year, modelYear) {
  const y = Math.floor(Number(year) || 0);
  if (!y || y < EGY_VEHICLE_LICENCE.fromYear || y > EGY_VEHICLE_LICENCE.toYear) return null;
  const cc = Number(engineCc) || 1600;
  const band = EGY_VEHICLE_LICENCE.bands.find(b => cc <= b.maxCc) || EGY_VEHICLE_LICENCE.bands[EGY_VEHICLE_LICENCE.bands.length - 1];
  const made = Number(modelYear) || y;
  const fee = band.preYear && made < band.preBefore ? band.preYear : band.fee;
  return { amount: fee, source: 'published', note: EGY_VEHICLE_LICENCE.source };
}
