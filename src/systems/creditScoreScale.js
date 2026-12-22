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

/* Weak9-C: clearing a card balance is one month of good history, not a
   farmable event. It used to pay +8 every time, at both the manual
   pay-in-full button and the monthly settlement, so buying a trifle on
   the card and paying it off in a loop walked the score to the ceiling
   in an afternoon. The gain is +3, at most once per calendar month
   across every card, whichever route cleared the balance first. */
export function cardPayoffScoreGain(S) {
  if (!S || !S.money) return 0;
  const now = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  if (S.money.lastCardPayoffScoreAbs === now) return 0;
  S.money.lastCardPayoffScoreAbs = now;
  adjustCreditScore(S, 3);
  return 3;
}
