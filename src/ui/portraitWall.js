/* Weak13 slice E: pure portrait-wall bond words, moved out of
   views.js byte-identical. No imports: closeness is the plain
   average of the recorded rel channels, the bond band is flat,
   and the touch label reads the recorded last-contact year.
   views.js re-exports the public names by identity so every
   importer is unchanged. */
export function portraitWallCloseness(p) {
  const r = p.rel || {};
  const vals = ['affection', 'trust', 'respect', 'chemistry'].map(k => Number(r[k]) || 0);
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}
export function portraitWallBondLabel(c) {
  return c >= 75 ? 'very close' : c >= 55 ? 'close' : c >= 35 ? 'cordial' : 'distant';
}
/* A person who shares the player's home is not "not seen since" anyone: the
   record's lastContactYear only counts trips and calls, so a parent at the
   same table read as a stranger. Parents with no home of their own live in the
   family home (see familyFortune.parentAssetsLine), so the frame says so. */
export function portraitWallTouchLabel(S, p) {
  const lastYear = Number(p?.rel?.lastContactYear) || 0;
  const birthY = Number(S.player?.birthYear) || 0;
  const atParentsHome = S?.housing?.mode === 'parents';
  const sharesHome = (p?.role === 'mother' || p?.role === 'father') && (atParentsHome || !p?.assets?.home);
  if (sharesHome) return 'Lives with you';
  return lastYear >= S.year ? 'In touch this year' : (lastYear > birthY ? `Not seen since ${lastYear}` : '');
}
