/* v494 — WHAT A CAR IS WORTH TO SELL.
   Where a published Egyptian asking-price curve has a usable cell for the car's exact model and model year, that median is
   the resale figure and the sale price, and the card names it as an asking price with the adverts behind it.
   Where the curve has no usable cell (no curve for the model, no such year, too few adverts), the car keeps its own book
   value: the card labels it plainly as a book value with no Egyptian market figure, in the same line as the number.
   A book value is never blended with a curve figure and never dressed up as a market price. Outside Egypt the Egyptian
   curve says nothing at all, so those cars keep their book value too. */
import { usedResaleFor } from '../data/egyptUsedCurves.js';
import { convertCurrency } from '../data/economy.js';

/* The car's model year: a used car carries the year it was made; a new one enters at the year it was bought. */
export function carModelYear(car) {
  const y = Number(car?.manufYear) || Number(car?.boughtYear);
  return Number.isFinite(y) && y > 0 ? Math.round(y) : null;
}

/* The model as the curve writes it: the car's name without the "(2020, used)" tail the lot appends. */
export function carModelName(car) {
  return String(car?.name || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

/* Book value is in the car's own country's money (nativeValue). For a
   stored car valueLocal is that same own-country figure, NOT the player's
   money: every reader that shows or spends it as the player's money must
   convert at read time (carValueInPlayerMoney), and the sale converts
   once. Old saves are backfilled in ensureExtendedState. */
export function carValueInPlayerMoney(S, car) {
  const v = Math.max(0, Number(car?.valueLocal) || 0);
  if (car?.moveDecision === 'store' && car.country && S?.country && car.country !== S.country) {
    return Math.round(convertCurrency(v, car.country, S.country, S.year));
  }
  return Math.round(v);
}
const bookValue = (car) => Math.max(0, Math.round(Number(car?.nativeValue ?? car?.valueLocal) || 0));

/* Why there is no market figure, in the few words the card can carry next to the number. */
function noMarketWords(reason) {
  if (reason === 'thin_sample') return 'too few adverts to price this model year';
  if (reason === 'no_year') return 'no Egyptian market figure for this model year';
  return 'no Egyptian market figure for this model';
}

/* {ok:true, value, source:'published'|'book', model?, modelYear?, listings?, note?, label} — label is the short tail the
   card prints next to the figure, so the number and what it is always travel together. */
export function carResaleLocal(S, car) {
  if (!car) return { ok: false, reason: 'no_car', msg: 'There is no car to price.' };
  const country = car.country || S?.country || null;
  if (country !== 'egy') {
    return { ok: true, value: bookValue(car), source: 'book', label: 'book value', note: null };
  }
  const modelYear = carModelYear(car);
  const curve = modelYear ? usedResaleFor(carModelName(car), modelYear) : { ok: false, reason: 'no_year' };
  if (curve.ok) return curve;
  return { ok: true, value: bookValue(car), source: 'book', label: `book value, ${noMarketWords(curve.reason)}`, note: null, noMarket: curve.reason };
}

/* One short line for the card, said once, wherever the figure is shown. */
export function carResaleNote(resale) {
  if (!resale || !resale.ok) return '';
  if (resale.source === 'published' && resale.note) {
    return `median asking price of ${resale.listings} advert${resale.listings === 1 ? '' : 's'}, asking prices not completed sales`;
  }
  return String(resale.label || 'book value');
}
