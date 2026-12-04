/* ============================================================================
   v615 - A STABLE 0-1 ROLL FOR ONE THING HAPPENING IN ONE MONTH OF ONE LIFE.

   Why this exists: a cause has to be the same every time the month is replayed, so it cannot come from the world's random
   stream (that stream is spent on the month's trade, and spending it here would change the trade). It comes from a hash of
   the life's seed, the business, what is being rolled for, and the month.

   Why the avalanche: the first version read bits out of a plain FNV-1a state and returned them directly. Neighbouring
   months differ by one character, so their outputs drifted together instead of scattering: one chef rolled 0.036, 0.040,
   0.044, 0.048 in four consecutive months, which put him "off sick" every month for ten months, and a heat wave fired in
   all four summer months when its chance is a quarter. The finaliser below mixes the state so a one-bit change in the key
   scatters the whole word.
   ========================================================================== */
export function rollOf(key) {
  const s = String(key);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/* The month a roll belongs to, counted from the year so consecutive months never share a key. */
export const monthKey = S => (Number(S?.year) || 0) * 12 + (Number(S?.month) || 0);
