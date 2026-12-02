/* v494 — WHAT A CAR IS WORTH TO SELL, from the published Egyptian asking-price curve.
   The curve is Egyptian asking prices in EGP (3arabyat, 20 models, by model year), so it says nothing about a car held
   outside Egypt: those keep their own book value and the card does not claim a market figure.
   Inside Egypt there is no percentage rule, no drive-off haircut and no nearest-year stretch. The figure is the published
   median for that exact model year, and where the curve has no row for the model or that year, or too few adverts behind
   the cell, there is no resale figure at all — the caller says why instead of showing a number. */
import { usedResaleFor } from '../data/egyptUsedCurves.js';

/* The car's model year: a used car carries the year it was made; a new one enters at the year it was bought. */
export function carModelYear(car) {
  const y = Number(car?.manufYear) || Number(car?.boughtYear);
  return Number.isFinite(y) && y > 0 ? Math.round(y) : null;
}

/* The model as the curve writes it: the car's name without the "(2020, used)" tail the lot appends. */
export function carModelName(car) {
  return String(car?.name || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

/* {ok:true, value, source:'published', model, modelYear, listings, note} or {ok:false, reason, msg}. */
export function carResaleLocal(S, car) {
  if (!car) return { ok: false, reason: 'no_car', msg: 'There is no car to price.' };
  const country = car.country || S?.country || null;
  if (country !== 'egy') {
    return { ok: true, value: Math.max(0, Math.round(Number(car.valueLocal) || 0)), source: 'book', note: null };
  }
  const modelYear = carModelYear(car);
  if (!modelYear) return { ok: false, reason: 'no_year', msg: 'This car has no model year on record, so there is no Egyptian resale figure for it.' };
  return usedResaleFor(carModelName(car), modelYear);
}

/* One short line for the card, said once, wherever the figure is shown. */
export function carResaleNote(resale) {
  if (!resale || !resale.ok || !resale.note) return '';
  return `median asking price of ${resale.listings} advert${resale.listings === 1 ? '' : 's'}, asking prices not completed sales`;
}
