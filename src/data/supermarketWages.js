/* Egyptian monthly wages for supermarket roles, one dated posting each, in 2026 money. A role with no posting of its own
   is refused by name rather than priced off a neighbour. The 7,000 floor is also the private-sector minimum wage
   (7,000 since 1 Mar 2025; the National Council for Wages set 8,500 from 1 Jan 2027, decision of 15 Nov 2026). */
export const SUPERMARKET_WAGES = {
  cashier: { perMonth: 7000, label: 'cashier', source: 'naqrajobs.com, cashier in Alexandria, "from 7,000 a month" plus insurance', date: '2026-08-22', url: 'https://www.naqrajobs.com/jobs/eg/eg-alexandria/customer-service/124039/' },
  sales: { perMonth: 7000, label: 'shelf stacker', source: 'naqrajobs.com, shelf and aisle coordinator at an Alexandria hypermarket (Moharram Bek), "from 7,000 a month"', date: '2026-08-29', url: 'https://naqrajobs.com/jobs/eg/eg-alexandria/differ-jobs/132244/' },
  cleaner: { perMonth: 7500, label: 'cleaner', source: 'naqrajobs.com posting 164200, cleaners for a hypermarket in Sheraton, Cairo, 7,500 a month', date: '2026-09-28', url: 'https://naqrajobs.com/jobs/eg/eg-cairo/cleaning-workers/164200/' },
  baker: { perMonth: 13410, label: 'baker', source: 'Ministry of Labour supermarket chain posting (elfagr.org/5304380), baker, bottom of the posted 13,410 to 14,774 range', date: '2026-06-07', url: 'https://www.elfagr.org/5304380' }
};
export const REFUSED_WAGES = {
  butcher: 'No posting found gives a butcher a wage of his own: the Ministry of Labour chain postings give one range for all their roles together (Giza, 27 Jun 2026: 8,300 to 12,500), and the Freshkit butcher post (23 Sep 2026) carries no figure. So no butcher can be hired.'
};
export function sourcedWage(role) { return SUPERMARKET_WAGES[String(role || '').toLowerCase()] || null; }
export function refusedWage(role) { return REFUSED_WAGES[String(role || '').toLowerCase()] || null; }
