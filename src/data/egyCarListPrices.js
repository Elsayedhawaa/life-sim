/* v494 — EGYPTIAN DISTRIBUTOR LIST PRICES, in EGP.
   Where an Egyptian distributor price exists for a model, that is what the car costs here: a real Egyptian price in its own
   right, not a converted dollar figure. Where none exists yet, the showroom falls back to the catalogue's dollar price times
   FX and says plainly on the row that it is a converted price, not an Egyptian list price.
   The old 1.75 customs multiplier for lux, exec, sport and hyper is gone: it was unsourced, and on executive cars it priced
   them far above what the distributor asks. It is not replaced by another multiplier.
   Source for the Audi rows: Egyptian distributor price list updated 16 April 2026, supplied by the reviewer. */
export const EGY_CAR_LIST_PRICE_SOURCE = 'Egyptian distributor price list, 16 April 2026';

export const EGY_CAR_LIST_PRICES = {
  'Audi|A6': { egp: 4749000, trim: 'A6 Advanced', source: EGY_CAR_LIST_PRICE_SOURCE },
  /* the catalogue's "A6 Executive" is not an Egyptian trim; the Egyptian one is the S-Line Plus */
  'Audi|A6 Executive': { egp: 5249000, label: 'A6 S-Line Plus', source: EGY_CAR_LIST_PRICE_SOURCE },
  'Audi|Q7': { egp: 5750000, trim: 'Q7 S-Line 2.0L', source: EGY_CAR_LIST_PRICE_SOURCE },
  'Audi|Q7 S-Line': { egp: 5750000, label: 'Q7 S-Line 2.0L', source: EGY_CAR_LIST_PRICE_SOURCE }
};

/* The Egyptian list price for a catalogue row, or null when there is none yet. */
export function egyListPriceFor(brand, model) {
  return EGY_CAR_LIST_PRICES[`${brand}|${model}`] || null;
}

/* The label a row is sold under in Egypt, when the Egyptian trim differs from the catalogue's wording. */
export function egyModelLabel(brand, model) {
  const row = egyListPriceFor(brand, model);
  return row && row.label ? row.label : model;
}
