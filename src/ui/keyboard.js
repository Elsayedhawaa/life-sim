/* Escape closes the New Life wizard, and nothing else.
   A full-screen wizard with no keyboard exit is a trap for anyone on a
   keyboard, so Escape has to close it. Scoped on purpose: Escape must not
   dismiss the Chapter One card, a decision, or anything the player may be
   reading, because losing a card to a stray key is worse than a key that
   does nothing. The rule lives here so a test can hold it. */
export function escapeActionFor(uiState) {
  if (!uiState) return null;
  if (uiState.showNewLifeModal) return 'close-new-life';
  return null;
}
