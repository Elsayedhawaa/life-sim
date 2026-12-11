/* WHAT A FIGURE IS, IN ONE PHRASE (Muse's agenda item 7, main's ruling 12 Dec 2026).

   A player sees prices all over this game. Some are sourced from a published schedule; the rest are modelled - the
   model set the number and no government, airline or school ever quoted it. Those figures now carry one marker, in
   the same words everywhere, so a label repeated across thirty screens still reads as one statement rather than
   thirty different ones.

   THE PHRASE IS "(modelled)". The short marker rides inline wherever a figure appears in a row, a list or a button.
   The fuller sentence - "modelled, not a published fee" - is only for a screen that is asking the player to spend
   that figure right then, because that is the moment the distinction costs him money.

   A label is not a source: nothing here makes a modelled figure sourced, and no figure was changed to fit a label. */
export const MODELLED_MARK = '(modelled)';
export const MODELLED_SPEND_LINE = 'This fee is modelled, not a published government or school figure.';

/* Append the marker to a money string. Kept as a function so the phrase lives in exactly one place. */
export function withModelled(text) {
  const s = String(text == null ? '' : text);
  return s.includes(MODELLED_MARK) ? s : `${s} ${MODELLED_MARK}`;
}
