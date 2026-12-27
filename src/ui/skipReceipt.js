/* Weak17 slice E: the pure skip-receipt wording, moved out of
   views.js byte-identical. It reads no state and imports
   nothing, so this leaf sits outside every import cycle;
   views.js imports the name back and re-exports it by
   identity, so every render is unchanged. */
/* v364 — the skip receipt strip above the dock buttons. Every word here is a
   recorded fact handed over by the fast-forward handler (src/main.js): the
   span in the unit the run used, why it stopped, and a pacing change. It
   never claims anything about what happened inside the skip; the Gazette
   card is that account. */
export function skipReceiptText(r) {
  if (!r) return null;
  /* Nothing moved: only explain when a card really blocked the skip. A
     zero span with any other stop reason gets no receipt, and the strip
     never claims a card was in the way when the run says otherwise. */
  if (!(r.span > 0)) return (r.stop === 'scene' || r.stopTitle)
    ? { span: 'Skip ahead did not move time', stop: r.stopTitle ? `answer this card first: ${r.stopTitle}` : 'answer the card first', pacing: '' }
    : null;
  const n = r.span;
  const spanTxt = `${n} ${r.unit || 'month'}${n === 1 ? '' : 's'}`;
  const stopTxt = r.stop === 'scene'
    ? (r.stopTitle ? `stopped at a decision: ${r.stopTitle}` : 'stopped at a decision')
    : r.stop === 'gameover'
      ? 'the life ended'
      : r.stop === 'child'
        ? 'childhood runs a year per step'
        : 'no decision came up';
  const pacingTxt = r.pacingAfter !== r.pacingBefore
    ? `Pacing now ${r.pacingAfter === 'yearly' ? 'yearly' : 'monthly'}`
    : '';
  return { span: `Skipped ${spanTxt}`, stop: stopTxt, pacing: pacingTxt };
}
