/* The Chapter One card is a greeting for one life, not a permanent overlay.
   The flag that shows it lives in the UI state, but the card's words come from
   the current life, so a flag left over from another life renders this life's
   birth line under a chapter this life has already passed: a "CHAPTER ONE,
   SCHOOL YEARS" card over an age-7 decision. (Play-test defect A, deploy 13.)
   The card now remembers which life it was opened for and only draws while that
   is still the life on screen. */
export function chapterCardLifeId(S) {
  if (!S) return null;
  const player = S.player || {};
  return `${S.seed ?? ''}|${player.id ?? ''}|${player.fullName ?? ''}`;
}
export function shouldShowChapterCard(uiState, S) {
  if (!uiState || !uiState.chapterOne) return false;
  const forLife = uiState.chapterOneLife;
  /* A card opened before this field existed (or by a path that did not set it)
     is treated as belonging to the life on screen, which is the old behaviour. */
  if (!forLife) return true;
  return forLife === chapterCardLifeId(S);
}
