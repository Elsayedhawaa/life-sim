/* ============================================================================
   ONE OWNER FOR WHAT A HOME IS WORTH.
   Six places used to write prop.valueLocal with two different formulas: some
   repriced from the native price, some grew the local figure from the district
   index and never touched the native price, one copied a premises quote. The
   number depended on the order things happened to you, so Real Estate, net
   worth and the estate split could print three different values for one home.

   House-price history wins: it is the only figure anchored to the real
   1960-2026 data he asked for by name. Two things stay real beside it:
   improvements are stored as improvements (improvementNative), never as a
   re-valued property, so an upgrade cannot throw away market growth; and the
   district index keeps feeding rent, which is its own number, but no longer
   grows capital value. A business premises quote is not a house and does not
   come through here.
   ============================================================================ */
import { convertCurrency, housePriceFactor } from '../data/economy.js';

/* What this home is worth in the player's money, this year. */
export function propertyValueLocal(S, prop) {
  if (!prop || typeof prop !== 'object') return 0;
  const cid = prop.country || S.country;
  const native = Number(prop.nativeValue) || 0;
  const improvements = Number(prop.improvementNative) || 0;
  if (native <= 0) return Math.max(0, Math.round(Number(prop.valueLocal) || 0));
  const from = Number(prop.valueYear) || S.year;
  const factor = from === S.year ? 1 : (housePriceFactor(cid, S.year) || 1) / (housePriceFactor(cid, from) || 1);
  const market = Math.round(native * factor);
  return Math.round(convertCurrency(market + improvements, cid, S.country, S.year));
}

/* The one writer. Callers change nativeValue or improvementNative, then call this. */
export function setPropertyValueLocal(S, prop) {
  const v = propertyValueLocal(S, prop);
  if (prop && typeof prop === 'object') prop.valueLocal = v;
  return v;
}

/* An improvement is an addition to the home, recorded as one, so the next
   market move carries it instead of overwriting it. */
export function addPropertyImprovementNative(S, prop, deltaNative) {
  const d = Math.round(Number(deltaNative) || 0);
  if (!prop || d <= 0) return setPropertyValueLocal(S, prop);
  prop.improvementNative = Math.round((Number(prop.improvementNative) || 0) + d);
  return setPropertyValueLocal(S, prop);
}
