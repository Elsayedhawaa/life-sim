/* ============================================================================
   ONE SCALE FOR THE CREDIT SCORE.
   Thirty places moved the stored score, each clamping it by hand: twenty-six
   to 300-850 and four events to 300-900. An event could lift a score to 880
   that the next payment clamped back to 850, so the number fell by more than
   the payment cost, with nothing on screen to say why. The floor, the ceiling
   and the move live here; every writer asks this.
   ============================================================================ */
export const CREDIT_SCORE_MIN = 300;
export const CREDIT_SCORE_MAX = 850;

/* Move the stored score by delta and keep it on the scale. Returns the new score. */
export function adjustCreditScore(S, delta) {
  if (!S || !S.money) return 0;
  const cur = Number(S.money.creditScore);
  const base = Number.isFinite(cur) ? cur : 600;
  S.money.creditScore = Math.max(CREDIT_SCORE_MIN, Math.min(CREDIT_SCORE_MAX, Math.round(base + (Number(delta) || 0))));
  return S.money.creditScore;
}
