/* Weak22-E leaf: the milestone and death-cause wording out of
   views.js, byte-identical apart from causePhrase gaining its
   export. Pure text in, pure text out; imports nothing.
   views.js imports the names back and re-exports
   milestoneDescRestatesLabel, so its export surface is unchanged. */
/* v223 S7 - a milestone's description is written for the earned list ("Got your first car."), so under its own label on a
   milestone not yet reached it only said the label twice. It stays when it adds something ("Saved 1,000,000 EGP.") and goes
   when every word of the label already appears in it (compared on the first five letters, so "Promotion" meets "Promoted"). */
export function milestoneDescRestatesLabel(label, desc) {
  const stems = w => String(w || '').toLowerCase().match(/[a-z]+/g) || [];
  const d = stems(desc).map(w => w.slice(0, 5));
  const l = stems(label);
  if (!l.length || !d.length) return !d.length;
  return l.every(w => d.includes(w.slice(0, 5)));
}

/* The cause field is a noun phrase ("natural causes", "old age", "a heart attack"), so the sentence supplies its own
   preposition and never glues one on twice when the field already carries it ("peacefully of natural causes"). */
export function causePhrase(cause) {
  const t = String(cause == null ? '' : cause).trim();
  if (!t) return 'peacefully';
  if (/^(peacefully|suddenly|quietly|gently)\b/i.test(t)) return t;
  return /^(of|from|in|after|during|with|without)\b/i.test(t) ? t : `of ${t}`;
}
