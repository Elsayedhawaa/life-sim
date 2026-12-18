/* ============================================================================
   v2.12 Worker 3 — ONE central helper for disabled buttons.
   Every disabled button in the game must state, in plain words right next
   to the button (never hidden in a tooltip), WHY it cannot be pressed and
   what would make it pressable (the money needed, the age needed, the
   requirement not yet met). Render sites call lockReason(reason, unlock)
   and place the returned span immediately after the <button disabled>.
   It is a tiny standalone module (no imports) so any render file — views.js
   and the systems renderers (businessLoans, businessPremises) — can use it,
   and so the other v2.12 workers can use it for their own regions.
   ========================================================================== */

/* Local escape (this module imports nothing, so it cannot reuse views.js esc). */
function escLock(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Render a visible inline lock reason next to a disabled button.
 * @param {string} reason — why the button cannot be pressed, plain words.
 * @param {string} [whatWouldUnlock] — what would make it pressable, plain
 *   words, e.g. "Need 12,000 EGP more" or "You must be 18 (you are 15)".
 * @returns {string} HTML span, or '' when both inputs are empty.
 */
export function lockReason(reason, whatWouldUnlock) {
  const r = String(reason ?? '').trim();
  let u = String(whatWouldUnlock ?? '').trim();
  /* A zero-cost gate is not a gate: "Need 0 EGP more" (or a negative
     shortfall from a rounded cost) names no missing money, so that clause
     is dropped and the real reason, if any, stands alone. */
  if (/^need\s+-?0(?:\.0+)?\s*(?:[A-Z]{3}\s*)?more\b/i.test(u)) u = '';
  if (!u && /^not enough cash\b/i.test(r) && /\b0\s*[A-Z]{3}\b/.test(String(whatWouldUnlock ?? ''))) return '';
  if (!r && !u) return '';
  const joiner = /[.!?]$/.test(r) ? ' ' : (/^[A-Z][a-z]/.test(u) && !/^(Egypt|UK|USA|EGP|SAR|AED|GBP|USD)\b/.test(u) ? '. ' : ', ');
  return `<span class="lock-reason">${escLock(r)}${u ? `${joiner}${escLock(u)}` : ''}</span>`;
}
