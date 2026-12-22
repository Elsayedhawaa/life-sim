/* Weak11 slice E: pure era bands, ledger grouping and the
   collections wording, moved out of views.js (8,731 lines) byte-
   identical apart from `export` on the two helpers views.js still
   calls privately. No imports: this leaf sits outside every
   import cycle, and views.js re-exports the public names by
   identity so every importer is unchanged. */
/* P4 - THE FLAG IS NOT A MISSED PAYMENT. inCollections means "balance frozen, no interest, paid by instalment": a business-exit shortfall is
   created in that state with missedMonths 0 and is paid on time to zero, and a defaulted loan goes back to missedMonths 0 on its first
   payment. The card said "overdue" for all of them. It says overdue only while a payment is actually missed. */
export function loanCollectionsWord(l) {
  if (Number(l.missedMonths) > 0) return 'overdue, no new interest';
  if (l.purpose === 'business_exit') return 'unpaid bills from the closed shop, paid by instalment, no interest';
  return 'in collections, being paid, no new interest';
}

export function ledgerGroupOf(e) {
  const c = String(e.category || 'general');
  if (c === 'tenant_deposit') return 'deposit'; /* P4 - a held tenant deposit is its own group, not spending on the home */
  if (c === 'career' || c === 'business' || c.startsWith('career_')) return 'work';
  if (c === 'housing' || c === 'family_home' || c === 'family_villa' || c === 'family_owned' || c === 'family_owned_upscale') return 'home';
  if (c === 'living' || c === 'lifestyle') return 'living';
  if (c === 'medical' || c.startsWith('medical_')) return 'health';
  if (c === 'visa' || c === 'golden_visa' || c === 'golden') return 'visa';
  if (c === 'bank' || c === 'banking' || c === 'banks' || c === 'debt' || c === 'card' || c === 'cards') return 'bank';
  if (c === 'education') return 'education';
  if (c === 'family' || c.startsWith('family') || c === 'inheritance' || c === 'money_help' || c === 'supported_crisis') return 'family';
  if (c === 'gold' || c === 'investment') return 'investments';
  if (c === 'car' || c === 'cars') return 'cars';
  return 'other';
}

export const LEDGER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'in', label: 'Money In' },
  { id: 'out', label: 'Money Out' },
  { id: 'work', label: 'Work & Business' },
  { id: 'home', label: 'Home' },
  { id: 'living', label: 'Living' },
  { id: 'health', label: 'Health' },
  { id: 'visa', label: 'Travel & Visa' },
  { id: 'bank', label: 'Bank & Debt' },
  { id: 'family', label: 'Family' },
  { id: 'education', label: 'Education' },
  { id: 'investments', label: 'Gold & Investments' },
  { id: 'cars', label: 'Cars' },
  { id: 'deposit', label: 'Tenant Deposits' },
  { id: 'other', label: 'Other' }
];

/* ============================================================================
   v2.13 Worker 4 — ERA SKIN + FINANCE CHARTS
   Era bands are decades, driven ONLY by S.year (never a setting). Years
   before 1960 clamp to the Sixties, years after 2029 clamp to the 2020s
   (lives run 1960–2025, so in practice every life lands on its own band).
   The CSS lives in styles/main.css as #app.era-XXXX rules; main.js sets
   the class on the #app root at every render.
   ========================================================================== */
export const ERA_BANDS = [
  { from: 1960, to: 1969, cls: 'era-1960s', name: 'The Sixties' },
  { from: 1970, to: 1979, cls: 'era-1970s', name: 'The Seventies' },
  { from: 1980, to: 1989, cls: 'era-1980s', name: 'The Eighties' },
  { from: 1990, to: 1999, cls: 'era-1990s', name: 'The Nineties' },
  { from: 2000, to: 2009, cls: 'era-2000s', name: 'The 2000s' },
  { from: 2010, to: 2019, cls: 'era-2010s', name: 'The 2010s' },
  { from: 2020, to: 2029, cls: 'era-2020s', name: 'The 2020s' }
];
export const ERA_CLASSES = ERA_BANDS.map(b => b.cls);
export function eraForYear(year) {
  const y = Number(year) || 1960;
  if (y < 1960) return ERA_BANDS[0];
  if (y > 2029) return {...ERA_BANDS[ERA_BANDS.length - 1],from:Math.floor(y/10)*10,to:Math.floor(y/10)*10+9,name:'The '+Math.floor(y/10)*10+'s'};
  return ERA_BANDS.find(b => y >= b.from && y <= b.to) || ERA_BANDS[ERA_BANDS.length - 1];
}
export function eraClassForYear(year) { return eraForYear(year).cls; }
export function eraNameForYear(year) { return eraForYear(year).name; }
