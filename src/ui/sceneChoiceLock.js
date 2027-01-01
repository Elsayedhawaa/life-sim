/* Weak35 slice E leaf: the scene-choice lock wording out of
   views.js, byte-identical apart from this header and the
   imports views.js already loads; views.js imports the name
   back and re-exports it by identity, so its export surface
   is unchanged. */
import { lockReason } from './lockReason.js';
import { formatMoney } from '../data/countries.js';

/* v2.12 Worker 3 — a disabled scene choice states why. Choice objects
   carry no lock text, so: use ch.lockReason when present; else, when the
   label names a price the player cannot afford, name the shortfall; else
   a plain generic lock line (never a silent disabled button). */
export function sceneChoiceLockReason(S, ch, lbl) {
  const explicit = typeof ch.lockReason === 'function' ? ch.lockReason(S) : ch.lockReason;
  if (explicit) return lockReason(String(explicit), '');
  /* Batch 11: a locked choice says why, from the record. Most locked
     choices are priced in their own label ("Buy a new kettle (27 USD)"),
     so the shortfall is read from that price and the cash on hand —
     never the old vague "needs something you do not have yet". */
  const cash = Number(S.money?.cash) || 0;
  const priced = [...String(lbl || '').matchAll(/([\d][\d,]*(?:\.\d+)?)\s*(?:EGP|USD|GBP|EUR|SAR|AED|KWD|QAR|CAD|AUD|CHF|SEK|TRY|BRL)\b/g)]
    .map(m => Number(m[1].replace(/,/g, ''))).filter(n => n > cash);
  if (priced.length) {
    const need = Math.max(...priced);
    return lockReason('Not enough cash', `This needs ${formatMoney(need, S.country)}. You have ${formatMoney(cash, S.country)} in cash`);
  }
  if (/landlord/i.test(lbl || '') && S.housing?.mode !== 'rent')
    return lockReason('You do not rent this home', 'There is no landlord to ask');
  return lockReason('This does not fit your life right now', 'Another choice on this card is open');
}

