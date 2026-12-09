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
import { priceFactor, eraLocalCost, wageFactor } from './economy.js';
import { COUNTRIES } from './countries.js';

/* The state's own fee is its own series, not a percentage of a private one. A state hospital in Egypt charged a
   nominal ticket: 1 EGP for an outpatient visit under the tariff in force from 1997 and still in force twenty-one
   years later (vetogate, 7 July 2018: the general hospitals follow the tariff of regulation 239, unchanged for 21
   years; fath-news, 25 June 2018: the ticket was 1 EGP and a rumoured rise to 10.5 was denied). The health insurance
   authority's own 2009 decision priced the same visit at 1 EGP for a GP, 3 for a specialist, 5 for a consultant
   (Al-Masry Al-Youm, 5 October 2009, decision 769 of 2009). The Ministry of Health's 2024 regulation set the public
   clinic fee at 15 EGP for a GP, 20 for an assistant specialist, 25 for a specialist, 45 for a consultant (youm7,
   16 March 2024; masrawy, 11 March 2024). 15 is the GP figure, carried into 2026 because no newer tariff was found. */
/* Country gaps A: the other 17 countries had no anchor at all, so a private
   visit was charged at 1.65x the check-up price and a public one at the
   coverage share of that same check-up price. One simple modelled rule now
   fills every country from its own healthcare row, labelled modelled, never
   sourced: private 2026 = healthcare.checkup2026, public 2026 =
   checkup2026 x (1 - publicCoveragePct). The 1960 anchor is that 2026 fee
   carried back through eraLocalCost (the country's price index, and the
   lira redenomination for Turkey), so a 1960 fee is not 2026 nominal money.
   Egypt's sourced anchors below are untouched. A sourced fee for any of
   these countries replaces its modelled rows in its own commit. */
const round2 = (x) => Math.round(x * 100) / 100;
function modelledAnchors(countryId, fee2026, derivation) {
  return [
    { year: 1960, fee: eraLocalCost(fee2026, countryId, 1960), kind: 'estimate',
      source: `estimate: the 2026 fee carried back to 1960 by eraLocalCost (own price index${countryId === 'tur' ? ', old lira before the 2005 redenomination' : ''}); ${derivation}; no sourced consultation fee for this country` },
    { year: 2026, fee: fee2026, kind: 'estimate',
      source: `estimate: carried from ${derivation}; no sourced consultation fee for this country` },
  ];
}
const modelledConsultation = {};
const modelledPublicConsultation = {};
for (const [countryId, country] of Object.entries(COUNTRIES)) {
  if (countryId === 'egy') continue;
  const checkup = country.healthcare.checkup2026;
  const coverage = country.healthcare.publicCoveragePct;
  modelledConsultation[countryId] = modelledAnchors(countryId, checkup,
    `own healthcare.checkup2026 (${checkup} ${country.currency} in 2026)`);
  modelledPublicConsultation[countryId] = modelledAnchors(countryId, round2(checkup * (1 - coverage)),
    `own healthcare.checkup2026 x (1 - publicCoveragePct) = ${checkup} x (1 - ${coverage}) ${country.currency} in 2026`);
}

export const PUBLIC_CONSULTATION_ANCHORS = {
  egy: [
    { year: 1997, fee: 1, source: 'outpatient ticket under the tariff in force from 1997, still in force in 2018 (vetogate, 7 July 2018; fath-news, 25 June 2018)' },
    { year: 2024, fee: 15, source: 'Ministry of Health regulation, March 2024: public clinic fee 15 EGP for a GP (youm7, 16 March 2024; masrawy, 11 March 2024)' },
    { year: 2026, fee: 15, source: 'no newer published public tariff was found, so the 2024 GP figure is carried' },
  ],
  ...modelledPublicConsultation,
};

export const CONSULTATION_ANCHORS = {
  egy: [
    { year: 1997, fee: 10, source: 'elwatannews, 23 February 2020: one doctor\'s own fee path, 0.75 to 3 to 10 to 40 by 2020' },
    { year: 2024, fee: 400, source: 'egwin, 27 May 2024: private consultations 200-1,000, average 400-500' },
    { year: 2026, fee: 500, source: 'egypttelegraph, 26 May 2026: a specialist\'s consultation not below 500, a consultant from 1,000' },
  ],
  ...modelledConsultation,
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

/* A modelled row is derived in the function, not interpolated between its
   1960 and 2026 anchors: eraLocalCost carries the 2026 fee to the year being
   played on the country's own price index, and for Turkey it quotes old lira
   before 2005, which a straight line between a 1960 old-lira anchor and a
   2026 new-lira anchor cannot do. Sourced rows (Egypt) keep shapeAnchors. */
function feeFromAnchors(anchors, countryId, year) {
  if (!anchors || !anchors.length) return null;
  if (anchors[anchors.length - 1].kind === 'estimate') {
    return eraLocalCost(anchors[anchors.length - 1].fee, countryId, year);
  }
  return shapeAnchors(anchors, countryId, year);
}

export function consultationFeeLocal(countryId, year) {
  if (countryId === 'che') return swissWageFeeLocal(year, 'privateConsultation');
  return feeFromAnchors(CONSULTATION_ANCHORS[countryId], countryId, year);
}

/* The state hospital's ticket, from its own anchors. Null only where a
   country has no row at all, so no caller derives one from the private fee. */
export function publicConsultationFeeLocal(countryId, year) {
  if (countryId === 'che') return swissWageFeeLocal(year, 'publicConsultation');
  return feeFromAnchors(PUBLIC_CONSULTATION_ANCHORS[countryId], countryId, year);
}

/* What the card says about where the figure comes from. */
export function consultationBasis(countryId, year) {
  if (countryId === 'che') return 'estimated consultation fee: Swiss mid wage for the year x documented multiplier (public 0.02, private 0.035 of a month\'s mid wage); no sourced fee for this country';
  const anchors = CONSULTATION_ANCHORS[countryId];
  if (!anchors) return null;
  if (anchors[anchors.length - 1].kind === 'estimate') {
    return 'estimated consultation fee: own 2026 checkup price carried to the year by the price index; no sourced fee for this country';
  }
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

/* Swiss fees (decision 2026-12-09): scale off the Swiss wage level the game
   already models, era by era, documented multiplier per fee type, no invented
   CHF anchor. Base = mid annual salary tier / 12 x wageFactor(che, year).
   Multipliers of one month's mid wage: public consultation 0.02,
   private/fertility consultation 0.035, rhinoplasty 1.2. */
export const SWISS_FEE_MULTIPLIERS = { publicConsultation: 0.02, privateConsultation: 0.035, rhinoplasty: 1.2 };
export function swissWageFeeLocal(year, kind) {
  const monthlyMidWage = (COUNTRIES.che.annualSalaryTiers2026.mid / 12) * wageFactor('che', year);
  return Math.round(monthlyMidWage * SWISS_FEE_MULTIPLIERS[kind]);
}

/* Whole Swiss procedure list on the same wage scale: each procedure's
   multiplier is rhinoplasty's 1.2 months of mid wage scaled by its catalogue
   base cost relative to rhinoplasty's, so ordering across the list is the
   catalogue's own ordering and every figure falls out of the wage model. */
export function swissProcedureFeeLocal(surg, year) {
  const monthlyMidWage = (COUNTRIES.che.annualSalaryTiers2026.mid / 12) * wageFactor('che', year);
  const multiplier = SWISS_FEE_MULTIPLIERS.rhinoplasty * ((Number(surg && surg.baseCostEGP) || 35000) / 55000);
  return Math.round(monthlyMidWage * multiplier);
}
