/* ============================================================================
   v670 - A CONSULTATION IS NOT A CHECK-UP WITH TESTS.

   WHY THIS EXISTS
   The medical panel charged a consultation at the price of a full check-up: healthcare.checkup2026 (1,800 EGP in Egypt)
   through the CPI deflator, then 55% of it in a public hospital and 165% in a private one. That is one constant doing
   two jobs. In 1997 it charged 163 EGP for a private consultation that cost 10-15; in 2026 it charges 2,970 for one that
   costs 500-1,000. The tests are already their own line items in the panel; the visit that decides whether you need them
   should be priced as the visit.

   HOW THE CURVE IS BUILT (the reviewer's rule, 4 December 2026)
   Sourced anchors where sources exist, a sourced index to move between them, and no invented number where neither
   applies: the CPI series shapes the curve between two anchors and the curve is then scaled so it lands exactly on both.
   That gives a 2005 or 2018 life a fee that bends where Egyptian prices actually bent, instead of a straight line
   through three devaluations or a flat line that pretends nothing happened.

   THE ANCHORS (each the bottom of its published range, so the fee is never the top of a range nobody verified)
   1997: 10 EGP. One doctor's own fee path - 0.75 EGP when he graduated in the early 1980s, then 3, then 10, then 40 by
         2020 (elwatannews, 23 February 2020). The 10 is the 1990s step of that path.
   2024: 400 EGP. Private consultations ran 200-1,000 with an average of 400-500 (egwin, 27 May 2024, from the Vezeeta
         listings).
   2026: 500 EGP. A specialist's consultation "should not be below 500" without ultrasound or equipment, and a consultant
         starts at 1,000 (egypttelegraph, 26 May 2026). 500 is the specialist floor.
   Before 1997 the 1997 figure is carried, the same way the minimum-wage ladder carries its oldest sourced floor, and the
   card says so. After 2026 the last anchor is carried. Nothing here is a guess dressed as a source.
   ========================================================================== */
import { priceFactor } from './economy.js';

/* The state's own fee is its own series, not a percentage of a private one. A state hospital in Egypt charged a
   nominal ticket: 1 EGP for an outpatient visit under the tariff in force from 1997 and still in force twenty-one
   years later (vetogate, 7 July 2018: the general hospitals follow the tariff of regulation 239, unchanged for 21
   years; fath-news, 25 June 2018: the ticket was 1 EGP and a rumoured rise to 10.5 was denied). The health insurance
   authority's own 2009 decision priced the same visit at 1 EGP for a GP, 3 for a specialist, 5 for a consultant
   (Al-Masry Al-Youm, 5 October 2009, decision 769 of 2009). The Ministry of Health's 2024 regulation set the public
   clinic fee at 15 EGP for a GP, 20 for an assistant specialist, 25 for a specialist, 45 for a consultant (youm7,
   16 March 2024; masrawy, 11 March 2024). 15 is the GP figure, carried into 2026 because no newer tariff was found. */
export const PUBLIC_CONSULTATION_ANCHORS = {
  egy: [
    { year: 1997, fee: 1, source: 'outpatient ticket under the tariff in force from 1997, still in force in 2018 (vetogate, 7 July 2018; fath-news, 25 June 2018)' },
    { year: 2024, fee: 15, source: 'Ministry of Health regulation, March 2024: public clinic fee 15 EGP for a GP (youm7, 16 March 2024; masrawy, 11 March 2024)' },
    { year: 2026, fee: 15, source: 'no newer published public tariff was found, so the 2024 GP figure is carried' },
  ],
};

export const CONSULTATION_ANCHORS = {
  egy: [
    { year: 1997, fee: 10, source: 'elwatannews, 23 February 2020: one doctor\'s own fee path, 0.75 to 3 to 10 to 40 by 2020' },
    { year: 2024, fee: 400, source: 'egwin, 27 May 2024: private consultations 200-1,000, average 400-500' },
    { year: 2026, fee: 500, source: 'egypttelegraph, 26 May 2026: a specialist\'s consultation not below 500, a consultant from 1,000' },
  ],
};

/* The fee in the year's own money. Between two anchors the CPI series shapes the line and the line is scaled to land on
   both anchors; outside the anchors the nearest one is carried. */
function shapeAnchors(anchors, countryId, year) {
  if (!anchors || !anchors.length) return null;
  const y = Math.floor(Number(year) || 0);
  if (!y) return null;
  const first = anchors[0], last = anchors[anchors.length - 1];
  if (y <= first.year) return first.fee;
  if (y >= last.year) return last.fee;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    if (y >= a.year && y <= b.year) {
      const cpiA = priceFactor(countryId, a.year), cpiB = priceFactor(countryId, b.year), cpiY = priceFactor(countryId, y);
      const span = cpiB - cpiA;
      const t = span > 0 ? Math.min(1, Math.max(0, (cpiY - cpiA) / span)) : (y - a.year) / (b.year - a.year);
      return Math.round(a.fee + (b.fee - a.fee) * t);
    }
  }
  return last.fee;
}

export function consultationFeeLocal(countryId, year) {
  return shapeAnchors(CONSULTATION_ANCHORS[countryId], countryId, year);
}

/* The state hospital's ticket, from its own anchors. Null where nothing is sourced, so no caller can derive one from
   the private fee. */
export function publicConsultationFeeLocal(countryId, year) {
  return shapeAnchors(PUBLIC_CONSULTATION_ANCHORS[countryId], countryId, year);
}

/* What the card says about where the figure comes from. */
export function consultationBasis(countryId, year) {
  const anchors = CONSULTATION_ANCHORS[countryId];
  if (!anchors) return null;
  const y = Math.floor(Number(year) || 0);
  const first = anchors[0], last = anchors[anchors.length - 1];
  if (y <= first.year) return `consultation fee held at its ${first.year} figure; nothing earlier is sourced`;
  if (y >= last.year) return `consultation fee held at its ${last.year} figure; nothing later is sourced`;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    if (y >= a.year && y <= b.year) return `consultation fee between the ${a.year} and ${b.year} anchors, moved by the consumer price index`;
  }
  return null;
}
