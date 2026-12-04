import { compulsoryPremiumFor, COMPULSORY_COVER_NOTE } from './egyptCarCosts.js';
import { egyVehicleLicenceFor } from './egyVehicleLicence.js';
/* v494 REGISTRATION AND LICENCE CHARGES, EGYPT (sourced sheet, 2 Dec 2026).
   Egypt has no single "registration fee": renewal is one bundled receipt with three statutory layers by engine capacity,
   plus compulsory insurance. The plate fee is charged only when plates are issued, and inspection runs every three years.
   Each line keeps its own label and its own law, so the card can say where a number comes from. */

/* 1. Development resource fee, Law 147 of 1984 as amended by Law 153 of 2018. The two top bands fall 10 percent for each
   year after the model year down to a floor, and any car 15 years or more from manufacture pays half the fee or floor. */
export const EGY_DEV_RESOURCE_BANDS = [
  { maxCc: 1030, fee: 225, reducePerYear: 0, floor: 0 },
  { maxCc: 1330, fee: 350, reducePerYear: 0, floor: 0 },
  { maxCc: 1630, fee: 750, reducePerYear: 0, floor: 0 },
  { maxCc: 2030, fee: 3000, reducePerYear: 0.10, floor: 800 },
  { maxCc: Infinity, pctOfPrice: 0.025, reducePerYear: 0.10, floor: 2000 }
];
export const OLD_CAR_YEARS = 15;

export function devResourceFeeFor(engineCc, priceLocal, modelYear, year) {
  const cc = Number(engineCc) || 1600;
  const band = EGY_DEV_RESOURCE_BANDS.find(b => cc <= b.maxCc) || EGY_DEV_RESOURCE_BANDS[EGY_DEV_RESOURCE_BANDS.length - 1];
  const age = Math.max(0, Number(year) - Number(modelYear || year));
  /* the top band is charged as a share of the price, so without a recorded price there is no figure: the floor is not a
     substitute for it, and charging the floor would quietly under-charge a 2,500 cc car by tens of thousands. */
  if (Number.isFinite(band.pctOfPrice) && !(Number(priceLocal) > 0)) {
    return { amount: null, source: 'published', note: 'Charged as a share of the price, and the price this car was bought for is not recorded' };
  }
  let base = Number.isFinite(band.pctOfPrice) ? Math.round((Number(priceLocal) || 0) * band.pctOfPrice) : band.fee;
  if (band.reducePerYear) base = Math.max(band.floor, Math.round(base * Math.max(0, 1 - band.reducePerYear * age)));
  const halved = age >= OLD_CAR_YEARS;
  return {
    amount: halved ? Math.round(base / 2) : base,
    source: 'published',
    note: halved ? 'Law 147/1984 as amended by Law 153/2018, halved because the car is 15 years or older' : 'Law 147/1984 as amended by Law 153/2018'
  };
}

/* v670 - ONE LICENCE, TWO ERAS. Item 8(a) of Law 147 of 1984 prices the private car's operating licence. Before the 2018
   amendment it is a flat band by engine capacity and nothing else: no model-year reduction and no 15-year halving, because
   the law has neither. From 2018 (Law 153 of 2018) the same item is the table above, which does both. It is one charge
   either way, so the card prints one line and never both. */
export function egyLicenceForYear({ engineCc, priceLocal, modelYear, year }) {
  const y = Math.floor(Number(year) || 0);
  const flat = egyVehicleLicenceFor(engineCc, y, modelYear);
  if (flat) {
    return { amount: flat.amount, source: flat.source, era: 'flat',
      note: `${flat.note}. Item 8(a): a flat band by engine capacity, with no model-year reduction` };
  }
  if (y >= 2018) {
    const dev = devResourceFeeFor(engineCc, priceLocal, modelYear, y);
    return { amount: dev.amount, source: dev.source, era: '2018',
      note: `${dev.note}. Item 8(a)(2) as amended by Law 153 of 2018` };
  }
  return null;
}

/* 2. Basic traffic tax, Traffic Law 66 of 1973 Article 51, petrol. The table has no 2001 to 2500 band, so that range
   refuses rather than borrowing the 2000cc figure. Private cars carry a reported 50 percent uplift; diesel adds 10. */
export const EGY_BASIC_TAX_BANDS = [
  { maxCc: 999, tax: 15 },
  { maxCc: 1300, tax: 18 },
  { maxCc: 1600, tax: 30 },
  { maxCc: 2000, tax: 50 },
  { maxCc: 2500, tax: null },
  { maxCc: Infinity, tax: 90 }
];
export const PRIVATE_CAR_UPLIFT = 0.5;

export function basicTrafficTaxFor(engineCc, { isPrivate = true, diesel = false } = {}) {
  const cc = Number(engineCc) || 1600;
  const band = EGY_BASIC_TAX_BANDS.find(b => cc <= b.maxCc) || EGY_BASIC_TAX_BANDS[EGY_BASIC_TAX_BANDS.length - 1];
  if (!Number.isFinite(band.tax)) {
    return { amount: null, source: 'published', note: 'Traffic Law 66/1973 Article 51 publishes no band for 2001 to 2500cc, so this car has no sourced figure' };
  }
  let amount = band.tax;
  if (isPrivate) amount = amount * (1 + PRIVATE_CAR_UPLIFT);
  if (diesel) amount += 10;
  return {
    amount: Math.round(amount),
    base: band.tax,
    uplift: isPrivate ? PRIVATE_CAR_UPLIFT : 0,
    source: 'published',
    note: isPrivate ? 'Traffic Law 66/1973 Article 51, with the reported 50 percent private-car uplift' : 'Traffic Law 66/1973 Article 51'
  };
}

/* 3. Smart transport fee, Law 1 of 2021, at the law's own table. It rises 6 percent a year on that original value, capped
   at three times it, but no source publishes today's computed amount, so only the law figure is shown and it says so. */
export const EGY_SMART_TRANSPORT_BANDS = [
  { maxCc: 1299, fee: 60 },
  { maxCc: 1600, fee: 75 },
  { maxCc: 2000, fee: 150 },
  { maxCc: 2500, fee: 250 },
  { maxCc: Infinity, fee: 350 }
];

export function smartTransportFeeFor(engineCc) {
  const cc = Number(engineCc) || 1600;
  const band = EGY_SMART_TRANSPORT_BANDS.find(b => cc <= b.maxCc) || EGY_SMART_TRANSPORT_BANDS[EGY_SMART_TRANSPORT_BANDS.length - 1];
  return { amount: band.fee, source: 'published', baseOnly: true, note: "Law 1/2021 original table. The fee rises 6 percent a year capped at three times, but today's computed amount is not published, so this is the law figure." };
}

/* The plate fee, charged when plates are issued or replaced, not yearly. Interior decision 1702 of 2026 set it at 250 from
   1 October 2026; before that it was 215. */
export const EGY_PLATE_FEE = [
  { from: '2000-01-01', amount: 215, source: 'published', note: 'Plate fee before the 2026 increase' },
  { from: '2026-10-01', amount: 250, source: 'published', note: 'Interior decision 1702 of 2026, effective 1 October 2026' }
];
export function plateFeeFor(year, month = 1) {
  const key = `${String(year).padStart(4, '0')}-${String(Math.min(12, Math.max(1, Number(month) || 1))).padStart(2, '0')}-01`;
  let best = null;
  for (const row of EGY_PLATE_FEE) if (row.from <= key) best = row;
  return best ? { amount: best.amount, source: best.source, note: best.note } : null;
}

/* Inspection, Article 233 of the executive regulations: every three years for private vehicles. 10 EGP for form 101 plus
   up to 200 for automated inspection. The sheet records a conflict (one secondary source says every two years). */
export const EGY_INSPECTION = { everyYears: 3, min: 10, max: 210, source: 'published', note: 'Article 233, every three years for private vehicles; 10 to 210 EGP' };

/* Lapse. 30 days to renew; after that the licence stays withdrawn even if the fees were paid inside the window, and the
   charge is the full annual tax plus one third of it, capped at five years. The Article 75 figure is about driving
   licences and is not used here. */
export const EGY_LAPSE = { graceDays: 30, additionalShare: 1 / 3, capYears: 5, source: 'published', note: 'Articles 22, 24, 53 and 54: full annual tax plus one third, capped at five years' };

export function lapsePenaltyFor(annualTax, yearsLapsed) {
  const years = Math.min(EGY_LAPSE.capYears, Math.max(0, Math.round(Number(yearsLapsed) || 0)));
  const tax = Math.max(0, Number(annualTax) || 0);
  return { years, amount: Math.round(tax * years * (1 + EGY_LAPSE.additionalShare)), capped: years >= EGY_LAPSE.capYears, source: 'published', note: EGY_LAPSE.note };
}

/* One renewal receipt. Each line keeps its own law and its own year, and a line whose own figure is not published for
   this year says so instead of borrowing the 2026 sheet. */
export function registrationRenewalFor({ engineCc, priceLocal, modelYear, year, diesel = false }) {
  const y = Math.floor(Number(year) || 0);
  const tax = basicTrafficTaxFor(engineCc, { isPrivate: true, diesel });
  const smart = smartTransportFeeFor(engineCc);
  const insurance = compulsoryPremiumFor(engineCc);
  const licence = egyLicenceForYear({ engineCc, priceLocal, modelYear, year });
  const layer = (id, label, res, amount, extra = {}) => {
    const from = EGY_RENEWAL_LAYER_FROM[id];
    if (from && y && y < from) {
      return { id, label, amount: null, source: 'unpublished', ...extra,
        note: `No ${EGY_RENEWAL_LAYER_LABEL[id]} is published for ${y}: the figure on the 2026 sheet carries no year of effect before ${from}` };
    }
    return { id, label, amount, source: res.source, note: res.note, ...extra };
  };
  /* the smart transport fee was created by Law 1 of 2021, so before it there is nothing to charge: zero is a fact here,
     not a missing figure */
  const smartLine = y && y < EGY_RENEWAL_LAYER_FROM.smart
    ? { id: 'smart', label: 'Smart transport fee', amount: 0, source: 'published', dated: true, note: 'Created by Law 1 of 2021, so it is not charged before that year' }
    : { id: 'smart', label: 'Smart transport fee', amount: smart.amount, source: smart.source, baseOnly: smart.baseOnly, note: smart.note };
  const lines = [
    ...(licence ? [{ id: 'licence', label: 'Vehicle operating licence', amount: licence.amount, source: licence.source, note: licence.note, dated: true, era: licence.era }] : []),
    layer('traffic', 'Basic traffic tax', tax, tax.amount),
    smartLine,
    layer('insurance', 'Compulsory third-party insurance', insurance, insurance.premium, { note: COMPULSORY_COVER_NOTE })
  ];
  const published = lines.filter(l => Number.isFinite(l.amount));
  const missing = lines.length - published.length;
  return {
    lines,
    total: published.length ? published.reduce((a, l) => a + l.amount, 0) : null,
    complete: missing === 0,
    partial: published.length > 0 && missing > 0,
    unpublished: missing,
    licenceEra: licence ? licence.era : null
  };
}

/* v670 - EACH LAYER KEEPS ITS OWN YEAR. The receipt is not one schedule. The licence is the 1984 law's flat band before
   2018 and the 2018 table after it; the smart transport fee was created by Law 1 of 2021; the basic tax and the
   compulsory premium are read from the 2026 sheet with no year of effect published before 2018. */
export const EGY_RENEWAL_LAYER_FROM = { traffic: 2018, insurance: 2018, smart: 2021 };
const EGY_RENEWAL_LAYER_LABEL = {
  traffic: 'basic traffic tax',
  insurance: 'compulsory third-party insurance premium'
};

/* The receipt in one year's money. A dated line is already that year's figure and is left as it stands; only the lines
   read from the modern sheet are converted. The card and the charge both come through here, so they cannot drift apart. */
export function renewalLinesInEra(renewal, feeFactor) {
  const f = Number.isFinite(feeFactor) ? feeFactor : 1;
  const conv = (v) => (f === 1 ? v : Math.round(v * f * 100) / 100);
  const lines = renewal.lines.map(l => (Number.isFinite(l.amount) ? { ...l, amount: l.dated ? l.amount : conv(l.amount) } : l));
  const published = lines.filter(l => Number.isFinite(l.amount));
  return {
    lines,
    total: published.length ? Math.round(published.reduce((a, l) => a + l.amount, 0) * 100) / 100 : null,
    complete: lines.every(l => Number.isFinite(l.amount)),
    unpublished: lines.length - published.length
  };
}
