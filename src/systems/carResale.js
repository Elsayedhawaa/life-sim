/* v494 — WHAT A CAR IS WORTH TO SELL.
   Where a published Egyptian asking-price curve has a usable cell for the car's exact model and model year, that median is
   the resale figure and the sale price, and the card names it as an asking price with the adverts behind it.
   Where the curve has no usable cell (no curve for the model, no such year, too few adverts), the car keeps its own book
   value: the card labels it plainly as a book value with no Egyptian market figure, in the same line as the number.
   A book value is never blended with a curve figure and never dressed up as a market price. Outside Egypt the Egyptian
   curve says nothing at all, so those cars keep their book value too.

   Full review A — ONE VALUE, READ EVERYWHERE. carResaleLocal is the one
   value of a car, in the car's own country's money, aged by the yearly
   depreciation tick (which ages nativeValue and valueLocal together).
   The garage, the sale, the estate/net-worth line, divorce, auction and
   repossession, the depreciation line and the move-home preview all read
   this figure; carValueInPlayerMoney is the same figure converted at
   read time into the player's money. No reader keeps a second, frozen
   or relabelled copy.

   Two caps keep the Egyptian curve honest (both modelled, both named on
   the card when they bind):
   1. A used car never resells at or above the new list price of the same
      model in the same year: the curve median is capped at 92% of that
      list price. A genuinely appreciating classic held for years can
      still rise toward that cap; it cannot pass the new car.
   2. A car bought this year never resells above the price paid for it
      (ledger.price, before registration): buying and selling in the same
      year cannot print money, cash or financed. */
import { usedResaleFor } from '../data/egyptUsedCurves.js';
import { egyPriceForYear, egyPriceEgp } from '../data/egyCarListPrices.js';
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

/* Book value is in the car's own country's money (nativeValue). valueLocal
   is the same own-country figure kept as a legacy mirror: the yearly tick
   ages both together, and every reader that shows or spends the value as
   the player's money converts at read time. Old saves are backfilled in
   ensureExtendedState. */
const bookValue = (car) => Math.max(0, Math.round(Number(car?.nativeValue ?? car?.valueLocal) || 0));

/* Why there is no market figure, in the few words the card can carry next to the number. */
function noMarketWords(reason) {
  if (reason === 'thin_sample') return 'too few adverts to price this model year';
  if (reason === 'no_year') return 'no Egyptian market figure for this model year';
  return 'no Egyptian market figure for this model';
}

/* The caps, applied to any resale figure in the car's own money. Returns
   {value, capped} where capped names which cap bound, or null. */
function applyResaleCaps(S, car, value) {
  let v = Math.max(0, Math.round(value));
  let capped = null;
  const country = car.country || S?.country || null;
  if (country === 'egy' && car.catalogId) {
    const list = egyPriceEgp(egyPriceForYear(car.catalogId, S?.year));
    if (list != null && list > 0) {
      const cap = Math.floor(list * 0.92);
      if (v > cap) { v = cap; capped = 'new-list'; }
    }
  }
  const paid = Math.round(Number(car?.ledger?.price) || 0);
  const boughtYear = Number(car?.boughtYear) || 0;
  const heldYears = boughtYear > 0 && Number(S?.year) > 0 ? Number(S.year) - boughtYear : 0;
  const modelYear = carModelYear(car);
  const carAge = modelYear && Number(S?.year) > 0 ? Number(S.year) - modelYear : heldYears;
  /* Weak3-E: the cap is a rolling year, not a calendar year. Bought
     in December and sold in January, the old calendar cap had already
     expired and the Egyptian curve paid 750,000 for a Sunny bought
     all-in for 709,897 a month earlier — a repeatable flip. Held
     twelve months or less, resale cannot pass the price paid. */
  const heldMonths = boughtYear > 0 && Number(S?.year) > 0
    ? (Number(S.year) - boughtYear) * 12 + (Number(S?.month) || 1) - (Number(car?.boughtMonth) || 1)
    : null;
  if (paid > 0 && heldMonths != null && heldMonths <= 12 && v > paid) {
    v = paid; capped = 'bought-this-year';
  } else if (paid > 0 && (heldYears >= 15 || carAge >= 20) && v > paid) {
    /* A car held for decades, or decades old, does not sell above what
       was paid for it: depreciation and condition have had their years,
       whatever a floor or a curve says in nominal money. */
    v = paid; capped = 'old-car-purchase-price';
  }
  /* Outside the Egyptian curve, a book value is depreciation, not
     appreciation: next year it cannot flip above what was paid, and an
     aged car cannot climb back over its purchase price on an inflation
     floor. The cap steps down with years held. */
  if (country !== 'egy' && paid > 0 && boughtYear > 0 && Number(S?.year) > boughtYear) {
    const held = Number(S.year) - boughtYear;
    const cap = Math.round(paid * Math.max(0.15, Math.pow(0.88, held)));
    /* The stepped cap still sets the value for an old car, but the
       old-car cap is the reason named: it is the stricter story. */
    if (v > cap) { v = cap; if (capped !== 'old-car-purchase-price') capped = 'held-years'; }
  }
  /* Weak32-D: a bought-back write-off still owing its check, a
     returned write-off with the category on its record, and an
     unroadworthy car are worth less to every reader at once
     (modelled discounts), so the garage, the sale and net worth
     never quote the clean-car figure for a wreck. */
  if (car.writeOff?.needsCheck) { v = Math.round(v * 0.55); capped = 'write-off-check-owed'; }
  else if (car.writeOff?.category) { v = Math.round(v * 0.85); capped = 'write-off-record'; }
  else if (car.unroadworthy) { v = Math.round(v * 0.8); capped = 'unroadworthy'; }
  return { value: v, capped };
}

/* {ok:true, value, source:'published'|'book', model?, modelYear?, listings?, note?, label, capped?} — label is the short
   tail the card prints next to the figure, so the number and what it is always travel together. value is in the car's own
   country's money. */
export function carResaleLocal(S, car) {
  if (!car) return { ok: false, reason: 'no_car', msg: 'There is no car to price.' };
  const country = car.country || S?.country || null;
  if (country !== 'egy') {
    const { value, capped } = applyResaleCaps(S, car, bookValue(car));
    return { ok: true, value, source: 'book', label: capped === 'write-off-check-owed' ? 'book value, written off and still owing its roadworthiness check (modelled discount)' : capped === 'write-off-record' ? 'book value, a returned write-off with the category on its record (modelled discount)' : capped === 'unroadworthy' ? 'book value, unroadworthy after a failed inspection (modelled discount)' : capped === 'held-years' ? 'book value, capped below the price paid for the years held' : capped === 'old-car-purchase-price' ? 'book value, capped below the price paid for it after all these years' : capped ? 'book value, capped at the price paid this year' : 'book value', note: null, ...(capped ? { capped } : {}) };
  }
  const modelYear = carModelYear(car);
  const curve = modelYear ? usedResaleFor(carModelName(car), modelYear) : { ok: false, reason: 'no_year' };
  if (curve.ok) {
    /* Weak3-E: the curve is a Dec-2026 read of asking prices by model
       year. Read frozen in a later year it priced a five-year-old car
       at its one-year-old median forever (a 2025 Sunny at 750,000 in
       2030, above its 2025 purchase price). Past the read year the
       median ages at the same 12%/yr the book-value cap steps down
       outside Egypt; before it, the sourced figure stands as read. */
    const agedValue = Number(S?.year) > 2026
      ? Math.round(curve.value * Math.pow(0.88, Number(S.year) - 2026))
      : curve.value;
    const { value, capped } = applyResaleCaps(S, car, agedValue);
    if (!capped) return { ...curve, value };
    return { ...curve, value, capped,
      label: capped === 'new-list'
        ? 'median asking price, capped below the new list price of the same model'
        : capped === 'old-car-purchase-price'
        ? 'median asking price, capped at the price paid for it'
        : 'median asking price, capped at the price paid this year',
      note: capped === 'new-list'
        ? `median asking price of ${curve.listings} adverts, capped below the new list price of the same model so a used car never resells above the new one. Asking prices, not completed sales.`
        : `median asking price of ${curve.listings} adverts, capped at the price paid this year so buying and selling in one year cannot make money. Asking prices, not completed sales.` };
  }
  const { value, capped } = applyResaleCaps(S, car, bookValue(car));
  return { ok: true, value, source: 'book', label: `book value, ${noMarketWords(curve.reason)}${capped ? ', capped at the price paid this year' : ''}`, note: null, noMarket: curve.reason, ...(capped ? { capped } : {}) };
}

/* The same one value, in the player's money, converted at read time.
   A stored car keeps its own country's money until it is read; a car in
   another country (inherited abroad, kept there) converts the same way.
   Nothing is relabelled: 60,000 AED stored in the UAE reads as its EGP
   figure to a player in Egypt, never as 60,000 EGP. */
export function carValueInPlayerMoney(S, car) {
  if (!car) return 0;
  const resale = carResaleLocal(S, car);
  const own = resale.ok ? resale.value : bookValue(car);
  const country = car.country || S?.country || null;
  if (country && S?.country && country !== S.country) {
    return Math.round(convertCurrency(own, country, S.country, S.year));
  }
  return Math.round(own);
}

/* One short line for the card, said once, wherever the figure is shown. */
export function carResaleNote(resale) {
  if (!resale || !resale.ok) return '';
  if (resale.source === 'published' && resale.note) {
    return resale.capped
      ? resale.note.replace(/\. Asking prices.*$/, ', asking prices not completed sales')
      : `median asking price of ${resale.listings} advert${resale.listings === 1 ? '' : 's'}, asking prices not completed sales`;
  }
  return String(resale.label || 'book value');
}
