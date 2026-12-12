/* ============================================================================
   v670 - THE FROZEN TENANCY.

   WHY THIS EXISTS
   For most Egyptian renters between 1981 and 2025 the rent was not a price. A contract signed before the 1996 law stayed
   under Law 49 of 1977 (non-residential) or Law 136 of 1981 (residential): the rent was fixed at what it was, the tenancy
   passed down the family, and a household paid twenty pounds a month for thirty years while everything around it
   multiplied by eighteen. The game had none of that: every rent was reviewed every January and moved with prices, so an
   Egyptian household could never be the one with the impossible rent.

   WHAT IS SOURCED
   The cut-off: the contracts that stayed under the two old laws are those concluded before Law 4 of 1996; Law 164 of 2025,
   article 1, names Law 49 of 1977 and Law 136 of 1981 as the laws it applies to. The end: Law 164 of 2025, published
   4 August 2025 and in force from 5 August 2025, article 2 ends residential contracts seven years after it takes effect
   and non-residential ones after five. The re-basing, article 4: from the rent due after the law applies, a residential
   unit in a prime area pays twenty times its legal rent with a floor of 1,000 EGP, a middle-area unit ten times with a
   floor of 400, an economic-area unit ten times with a floor of 250; until the area committees finish their work the
   tenant pays 250 EGP a month. Article 6: the re-based rent rises 15% a year. Article 5: non-residential units let to
   natural persons go to five times.
   WHAT IS NOT SOURCED: which zone a given home is in. The game has one rent per home, so it uses the middle-area rule and
   says so on the card; the prime and economic multipliers are here for when homes carry a zone.
   ========================================================================== */

export const EGY_OLD_RENT = {
  cutoffYear: 1996,
  cutoffMonth: 11, /* contracts from November 1996 onward were freed by Law 4 of 1996 */
  rebaseYear: 2025,
  rebaseMonth: 9, /* the rent due after 5 August 2025 */
  zones: {
    prime: { mult: 20, floor: 1000 },
    middle: { mult: 10, floor: 400 },
    economic: { mult: 10, floor: 250 },
  },
  interimRent: 250, /* article 4, while the area committees are still working */
  annualPct: 15, /* article 6 */
  residentialEndYears: 7, /* article 2 */
  nonResidentialEndYears: 5,
  source: 'Law 164 of 2025 (Official Gazette, 4 August 2025), articles 2, 4, 5 and 6; Law 4 of 1996 for the cut-off',
};

const period = (year, month) => (Number(year) || 0) * 12 + (Number(month) || 1);

/* Is this contract one of the frozen ones? A contract that started before the 1996 law. */
export function isOldRentContract(year, month) {
  return period(year, month) < period(EGY_OLD_RENT.cutoffYear, EGY_OLD_RENT.cutoffMonth);
}

/* What the law turns a frozen rent into, from the month it applies. */
export function rebasedOldRent(frozenRent, zone = 'middle') {
  const z = EGY_OLD_RENT.zones[zone] || EGY_OLD_RENT.zones.middle;
  return Math.max(z.floor, Math.round((Number(frozenRent) || 0) * z.mult));
}

/* One month's step for a frozen tenancy. Returns a journal line when something changed, null when the rent did not move.
   Mutates S.housing: the marker lives with the home, so moving out of that home ends it. */
export function applyOldRentTenancy(S) {
  if (S.country !== 'egy') return null;
  const h = S.housing || (S.housing = {});
  if (h.mode !== 'rent' || !(Number(h.monthlyRent) > 0)) return null;
  const home = h.currentHomeId || h.homeId || null;
  const now = period(S.year, S.month);

  /* a tenancy that began before the 1996 law is marked the first time it is settled */
  if (!h.oldRent && isOldRentContract(S.year, S.month)) {
    h.oldRent = { homeId: home, since: now, rebased: false, steppedYear: null };
  }
  if (!h.oldRent) return null;
  /* the marker belongs to the home: a different home means a new contract at market rent */
  if (h.oldRent.homeId !== home) { h.oldRent = null; return null; }

  /* Law 164 of 2025: re-base once, then 15% a year */
  if (!h.oldRent.rebased && now >= period(EGY_OLD_RENT.rebaseYear, EGY_OLD_RENT.rebaseMonth)) {
    const before = Math.round(Number(h.monthlyRent) || 0);
    h.monthlyRent = rebasedOldRent(before, h.oldRent.zone || 'middle');
    h.oldRent.rebased = true;
    h.oldRent.rebasedYear = S.year;
    h.oldRent.steppedYear = S.year;
    return `The old rental contract is re-based under Law 164 of 2025: ${before} to ${h.monthlyRent} a month (middle-area rule, ten times the old rent, floor 400). It rises 15% a year from here, and the contract ends seven years after the law.`;
  }
  if (h.oldRent.rebased && S.month === 1 && h.oldRent.steppedYear !== S.year) {
    const before = Math.round(Number(h.monthlyRent) || 0);
    h.monthlyRent = Math.round(before * (1 + EGY_OLD_RENT.annualPct / 100));
    h.oldRent.steppedYear = S.year;
    return `Old rental contract: the annual 15% rise takes the rent from ${before} to ${h.monthlyRent} a month.`;
  }
  return null;
}
