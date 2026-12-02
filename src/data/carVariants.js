/* v494 — A TRIM IS A VARIANT OF ITS BASE MODEL, NOT A SEPARATE CAR IN THE SHOWROOM.
   The trim rows stay in the catalogue with their own names and their own prices, so nothing a player already owns or bought
   changes value and an old id still resolves. What changes is the showroom: the base model is listed once and its trims are
   offered as named variants, each at the price the catalogue already gives it, so buying the base or a named variant is a
   real choice rather than a naming accident.
   Two trims are priced far from their base (Audi A6 Executive 58,000 against 75,000, Q7 S-Line 66,000 against 90,000). Those
   are flagged as suspected bad prices rather than trusted, and are being checked against Egyptian distributor prices. */
import { CAR_TRIM_OF, CAR_TRIM_LABEL } from './carTrims.js';
import { CARS_MEGA_CATALOG } from './megaCarsAndShop.js';

export const CAR_TRIM_IDS = new Set(Object.keys(CAR_TRIM_OF));
export const SUSPECT_PRICE_IDS = new Set(['car_839', 'car_840']);

const byId = new Map(CARS_MEGA_CATALOG.map((c) => [c.id, c]));

/* The variants of a base model, cheapest first, each with its own price. */
export function variantsForBase(baseId) {
  const out = [];
  for (const [trimId, base] of Object.entries(CAR_TRIM_OF)) {
    if (base !== baseId) continue;
    const row = byId.get(trimId);
    if (!row) continue;
    out.push({
      id: trimId,
      label: CAR_TRIM_LABEL[trimId] || row.model,
      priceUsd2026: Number(row.priceUsd2026) || 0,
      suspectPrice: SUSPECT_PRICE_IDS.has(trimId),
      row
    });
  }
  return out.sort((a, b) => a.priceUsd2026 - b.priceUsd2026);
}

/* True when the row is a trim, so the showroom lists the base model once instead of the trim beside it. */
export const isTrimRow = (car) => !!(car && CAR_TRIM_IDS.has(car.id));
