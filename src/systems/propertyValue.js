/* ============================================================================
   ONE OWNER FOR WHAT A HOME IS WORTH.
   Six places used to write prop.valueInPlayerMoney with two different formulas: some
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
import { tenureValueFactor } from '../data/propertyTenureData.js'; /* Weak30-D */

/* What this home is worth in the player's money, this year. */
export function propertyValueLocal(S, prop) {
  if (!prop || typeof prop !== 'object') return 0;
  const cid = prop.country || S.country;
  const native = Number(prop.nativeValue) || 0;
  const improvements = Number(prop.improvementNative) || 0;
  if (native <= 0) return Math.max(0, Math.round(Number(prop.valueInPlayerMoney) || 0));
  const from = Number(prop.valueYear) || S.year;
  const factor = from === S.year ? 1 : (housePriceFactor(cid, S.year) || 1) / (housePriceFactor(cid, from) || 1);
  const market = Math.round(native * factor);
  /* Weak30-D: a short lease drags the value on the modelled curve
     (propertyTenureData). A long lease, a freehold and a home with
     no tenure record yet all read factor 1, so nothing else moves. */
  return Math.round(convertCurrency(market + improvements, cid, S.country, S.year)
    * tenureValueFactor(prop, S.year));
}

/* v766 - THE OLD NAME IS MOVED ACROSS ONCE, AND THE FIGURE CONVERTS NOWHERE (parent ruling, 6 Dec 2026). A home's value is what
   it is worth to him, already in his own money, so this is a rename and not a change of basis: the number he had is the number he
   keeps. The old name is deleted in the same pass, and a home already on the new name is left exactly as it stands. */
export function migrateHomeValueInPlayerMoney(S) {
  let moved = 0;
  for (const prop of (S && S.housing && S.housing.properties) || []) {
    if (!prop || typeof prop !== 'object' || prop.valueLocal === undefined) continue;
    if (prop.valueInPlayerMoney === undefined) prop.valueInPlayerMoney = Math.round(Number(prop.valueLocal) || 0);
    delete prop.valueLocal;
    moved += 1;
  }
  return moved;
}

/* The one writer. Callers change nativeValue or improvementNative, then call this. */
export function setPropertyValueLocal(S, prop, opts = {}) {
  const v = propertyValueLocal(S, prop);
  if (prop && typeof prop === 'object') {
    const before = Number(prop.valueInPlayerMoney) || 0;
    prop.valueInPlayerMoney = v;
    /* v676ab - ONLY A CORRECTION MARKS THE RENT STALE, AND IT SAYS SO AT THE CALL. A renovation, an improvement or a market move
       raises or lowers a home's value honestly: none of them is a correction of a value the game had wrong, and none of them may
       reprice a rent mid-lease (lease-rent-frozen exists because one did). The flag is an argument, defaulting to false, so the next
       person who writes a value cannot set the mark by accident: only the era migration and the revaluation notice pass true. */
    if (opts.correction === true && before > 0 && v > 0 && Math.abs(v - before) / before >= 0.01 && prop.landlord && prop.landlord.tenant) {
      prop.rentStaleValue = true;
    }
  }
  return v;
}

/* A change of the home itself (a renovation, a new wing, a better finish) that lifts its value by a share. It scales the price the
   owner holds, so the index and the exchange rate go on acting on it, and it returns the old and the new value so the caller can say
   so in one line. Nothing else may multiply nativeValue. */
export function scalePropertyValue(S, prop, mult) {
  const before = propertyValueLocal(S, prop);
  prop.nativeValue = Math.round((Number(prop.nativeValue) || convertCurrency(Number(prop.valueInPlayerMoney) || 0, S.country, prop.country || S.country, S.year)) * mult);
  const after = setPropertyValueLocal(S, prop);
  return { before, after };
}

/* v675 - AN IMPROVEMENT IS PART OF THE HOUSE, SO IT GROWS WITH IT. A finishing upgrade, a furnished room and a pool all
   lift what the home is worth, and all three now add into nativeValue, which the index moves, so a 1998 spend is worth
   what the house has done since instead of sitting at its nominal cost for ever. Before this, finishing and furnishing
   went into improvementNative (added AFTER the index) while the pool went into nativeValue (added BEFORE it), so the same
   spend in the same house gave a different answer depending on which screen it was made from.
   KNOWN AND DELIBERATE, NOT MISSED: an improvement carries no date of its own, so the share of its value that belongs to
   the index is approximated by putting it in at the year the house was valued. The proper fix is a date per improvement
   and it is not in this change. Saved homes keep their improvementNative untouched, which is why that field and its
   reader are still here. */
export function addPropertyGrowthNative(S, prop, deltaNative) {
  const d = Math.round(Number(deltaNative) || 0);
  if (!prop || d === 0) return setPropertyValueLocal(S, prop);
  /* Weak13-C: a negative delta takes back a recorded improvement
     (furnished things sold), never below a worthless home. */
  prop.nativeValue = Math.max(0, Math.round((Number(prop.nativeValue) || 0) + d));
  return setPropertyValueLocal(S, prop);
}

/* An improvement is an addition to the home, recorded as one, so the next
   market move carries it instead of overwriting it. v675: no longer written by anything - new improvements go through
   addPropertyGrowthNative. Kept because saved homes carry improvementNative and propertyValueLocal still reads it. */
export function addPropertyImprovementNative(S, prop, deltaNative) {
  const d = Math.round(Number(deltaNative) || 0);
  if (!prop || d <= 0) return setPropertyValueLocal(S, prop);
  prop.improvementNative = Math.round((Number(prop.improvementNative) || 0) + d);
  return setPropertyValueLocal(S, prop);
}
