/* Weak12 slice E: pure journal filtering, moved out of views.js
   (8,735 lines) byte-identical. Its one import is the repair-entry
   test from core/schema.js, which views.js already imported; this
   leaf sits outside every import cycle and views.js re-exports the
   public names by identity so every importer is unchanged. */
import { isRepairEntry } from '../core/schema.js';

/* v2.12 — journal filter types. A journal entry's stored `category` is
   mapped onto one of these six types; categories that do not belong to any
   of them (life, milestone, lifestyle, friends, housing, …) are NOT forced
   into a wrong type — they fall under "Other", labelled as such. */
export const JOURNAL_FILTER_TYPES = [
  { id: 'all', label: 'All entries' },
  { id: 'family', label: 'Family' },
  { id: 'money', label: 'Money' },
  { id: 'health', label: 'Health' },
  { id: 'career', label: 'Career' },
  { id: 'business', label: 'Business' },
  { id: 'world', label: 'World' },
  { id: 'other', label: 'Other' }
];

const JOURNAL_CATEGORY_MAP = {
  family: ['family', 'relationship', 'marriage', 'children'],
  money: ['money', 'bank', 'investment'],
  health: ['health'],
  career: ['career', 'school', 'work'],
  business: ['business'],
  world: ['world', 'visa']
};

export function journalFilterCategory(entry) {
  const cat = String((entry && entry.category) || '').toLowerCase();
  for (const [type, cats] of Object.entries(JOURNAL_CATEGORY_MAP)) {
    if (cats.includes(cat)) return type;
  }
  return 'other';
}

/* v2.12 — pure journal filtering, shared by the render and the tests.
   type: one of JOURNAL_FILTER_TYPES (or 'all'); query: a word matched
   against the entry text (case-insensitive); year: a year number, or 'all'. */
export function applyJournalFilters(entries, { type = 'all', query = '', year = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const y = year === 'all' || year == null || year === '' ? 'all' : String(year);
  return (entries || []).filter(e => {
    if (!e) return false;
    /* v676 - THE FEED REFUSES A REPAIR (parent ruling, 5 Dec 2026): a migration's own bookkeeping is not a page of his life,
       and a save written before the repair stopped journalling still holds those sentences. */
    if (isRepairEntry(e)) return false;
    if (type && type !== 'all' && journalFilterCategory(e) !== type) return false;
    if (q && !String(e.text || '').toLowerCase().includes(q)) return false;
    if (y !== 'all' && String(e.year) !== y) return false;
    return true;
  });
}
