/* Egyptian shop-equipment prices, one dated posting each, in 2026 money, per unit. A kind with no posting here is not
   priced from one: its tap says so in plain words and keeps the game's own estimate rather than going blank. */
export const GEAR_PRICES = {
  machine: {
    unit: 'one double-door display chiller (600 L)', perUnit2026: 27500, kind: 'chillers',
    source: 'Target Egypt, display refrigerator price guide: new double-door 500 to 700 L, EGP 20,000 to 35,000 (the figure used is the middle, 27,500)',
    date: '2026-01-14', url: 'https://targetegypt.co/display-refrigerator-prices-in-egypt-your-updated-comprehensive-guide-2026/'
  },
  computer: {
    unit: 'one till: cash register with receipt printer and drawer', perUnit2026: 11012, kind: 'tills',
    source: 'Projects Egypt, cashier machine price list, 48-key register with thermal printer and drawer, EGP 11,012',
    date: '2026-02-20', url: 'https://projectsegy.com/types-prices-cashier-machines/'
  }
};
/* What has no posting of its own. Named so the card can say it. */
export const UNSOURCED_GEAR = {
  tools: 'Butchery and bakery counter kit: the only dated postings found were one 2024 saw listing and household ovens, neither a shop counter.',
  fitout: 'Shelving and fit-out: shelving is posted per metre (EGP 500 to 1,500, souqasaar.com, 2026-03-11) but no posting gives how many metres a floor needs, so the total is not derived.'
};
export function sourcedGearPrice(type, country) { return country === 'egy' ? (GEAR_PRICES[type] || null) : null; }
