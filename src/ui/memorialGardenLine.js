/* Weak36 slice E leaf: the memorial-garden line wording out of
   views.js, byte-identical apart from this header and the
   imports views.js already loads; views.js imports the name
   back and re-exports it by identity, so its export surface is
   unchanged. */
import { countryLevelNarrative } from './viewHelpers.js';

export function memorialGardenLine(S, p) {
  const name = p && p.fullName;
  if (!name || !Array.isArray(S.journal)) return '';
  const oldestFirst = S.journal.slice().reverse();
  const named = oldestFirst.filter(e => e && typeof e.text === 'string' && e.text.includes(name));
  const death = named.find(e => /passed away|\bdied\b|death of/i.test(e.text));
  const entry = death || named[0];
  return entry ? countryLevelNarrative(entry.text, S) : '';
}
