/* Places, not menus: one shared strip at the door of every place screen.
   It says where you are (district/city/country/year, from the record only),
   what kind of place it is, who is there when the record names someone,
   and the one or two facts that change what you do inside. Anything the
   record does not hold stays silent: no invented street, queue, opening
   hour or person ever prints here. Callers pass plain strings; all of
   them are escaped here, so a name from a save cannot break the page. */
import { COUNTRIES, cityLabel } from '../data/countries.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (v) => String(v ?? '').trim();

/* "Nasr City · Cairo · Egypt · 2026" — each part only when the record
   holds it, duplicates dropped, unknown country never guessed. */
export function placeWhereText(S, opts = {}) {
  const countryId = clean(opts.country) || clean(S?.country);
  /* city: null means this place is not in the city you live in (buying
     back home from abroad): the residence city must not be paired with
     another country just because the record holds it. */
  const city = opts.city === null ? '' : cityLabel(clean(opts.city) || clean(S?.city), countryId);
  const parts = [];
  for (const part of [clean(opts.district), city, clean(COUNTRIES[countryId]?.name), S?.year ? String(S.year) : '']) {
    if (part && !parts.some((p) => p.toLowerCase() === part.toLowerCase())) parts.push(part);
  }
  return parts.join(' · ');
}

/* opts: kind (stable id for tests), place (the place's own name from the
   record, e.g. your bank or your school), district/city/country overrides
   for a place that is not where you live, who (people the record puts
   there), cues (decision facts: cash in hand, a result still pending). */
export function placeContextHtml(S, opts = {}) {
  const where = placeWhereText(S, opts);
  const facts = [clean(opts.place), ...(opts.who || []), ...(opts.cues || [])].map(clean).filter(Boolean);
  if (!where && !facts.length) return '';
  return `<div class="place-context" data-place-context="${esc(clean(opts.kind) || 'place')}">${where ? `<span class="place-where">${esc(where)}</span>` : ''}${facts.map((f) => `<span class="place-fact">${esc(f)}</span>`).join('')}</div>`;
}

/* Actions inside a place are grouped by what you came to do, under a
   plain heading, instead of one flat run of buttons. */
export function placePurposeHtml(label) {
  return `<h3 class="place-purpose">${esc(clean(label))}</h3>`;
}
