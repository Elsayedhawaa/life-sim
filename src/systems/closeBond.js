/* ============================================================================
   ONE OWNER FOR WHO COUNTS AS CLOSE.
   Six places counted a close bond as "affection >= 75", each written out by
   hand. They had already drifted: the two in healthDirectorEngine never checked
   that the person was still alive, so a friend who died at 90 affection kept
   counting toward the Legacy Score while the goals screen and the chapter card
   had stopped counting them. The threshold and the alive check live here now,
   and every surface asks this.
   ============================================================================ */
export const CLOSE_BOND_AFFECTION = 75;

/* A close bond is a living person, not the player, at or above the line. */
export function isCloseBond(p) {
  if (!p || p.id === 'player' || !p.alive) return false;
  return (Number(p.rel?.affection) || 0) >= CLOSE_BOND_AFFECTION;
}

/* How many close bonds this life holds. */
export function closeBondCount(S) {
  const people = (S && S.people) || {};
  let n = 0;
  for (const p of Object.values(people)) if (isCloseBond(p)) n += 1;
  return n;
}
