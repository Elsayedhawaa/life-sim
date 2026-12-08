/* Phase 5 consolidation: one month-index helper. Ten named variants and
   164 inline copies computed year*12+month with different missing-value
   defaults; the defaults are parameters here so every migrated call site
   keeps its exact old behavior. Leaf module: imports nothing. */

export function monthIndex(year, month, { defaultYear = 0, defaultMonth = 1 } = {}) {
  return Math.floor(Number(year) || defaultYear) * 12 + Math.floor(Number(month) || defaultMonth);
}

/* State-shaped index with the business default (2026, January). */
export function stateMonthIndex(S) {
  return monthIndex(S?.year, S?.month, { defaultYear: 2026, defaultMonth: 1 });
}

/* State-shaped index with the zero-year default some systems used. */
export function stateMonthIndexOrZero(S) {
  return monthIndex(S?.year, S?.month, { defaultYear: 0, defaultMonth: 1 });
}
