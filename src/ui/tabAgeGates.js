/* Weak23-E leaf: the tab age gates out of views.js,
   byte-identical apart from the two tables gaining their
   exports. Pure tables and a pure predicate; imports nothing.
   views.js imports the names back and re-exports
   tabVisibleForAge, so its export surface is unchanged. */
/* Age-appropriate surface: a young child is not shown the job market, banking, car showroom, shop or courts. Nothing is deleted; each appears at its age. */
export const TAB_MIN_AGE = { work: 14, finance: 14 };
export const LIFESTYLE_SUB_MIN_AGE = { cars: 18, shop: 14, legal: 16, travel: 18 };
export function tabVisibleForAge(tabId, age) { return (age ?? 0) >= (TAB_MIN_AGE[tabId] || 0); }
