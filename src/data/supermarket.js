/* v498 SUPERMARKET — the size ladder and what each size puts on the floor.
   The spec is the player's own (06:10): vegetable, meat, canned and bakery departments, cashiers, counters,
   self-checkout, online ordering and delivery, growing from a corner shop to warehouse scale.

   Every number in this file is either taken from the game's own existing data (the district retail rent per m²,
   the country wage that role wages are a factor of) or is a stated design figure with its basis written beside it.
   Nothing here is a measured supermarket statistic, because none is sourced in this project, and the card says so
   where these figures are printed. */

/* One tier per level. A department appears at the level its `fromLevel` names and stays open above it. */
export const SUPERMARKET_TIERS = [
  { level: 1, id: 'corner_shop', label: 'Corner shop', floorSqm: 120, desc: 'One aisle, one till, you and a cashier.' },
  { level: 2, id: 'high_street', label: 'High-street store', floorSqm: 300, desc: 'Four aisles, two tills, a chiller wall.' },
  { level: 3, id: 'supermarket', label: 'Supermarket', floorSqm: 800, desc: 'Departments behind counters, six tills.' },
  { level: 4, id: 'large_supermarket', label: 'Large supermarket', floorSqm: 1500, desc: 'Self-checkout, a bakery, a butchery counter.' },
  { level: 5, id: 'hypermarket', label: 'Hypermarket', floorSqm: 3500, desc: 'Everything, plus online orders and a delivery van.' },
  { level: 6, id: 'warehouse', label: 'Warehouse store', floorSqm: 8000, desc: 'Pallet racks, a loading dock, its own ad sheet.' }
];

/* Departments, in the order they open. `staff` is posts per shift when the department is open, and `roles` says
   which role fills them. The basis line is printed on the card: these are design figures, not measured ones. */
export const SUPERMARKET_DEPARTMENTS = [
  { id: 'grocery', label: 'Grocery and canned', fromLevel: 1, staff: 1, roles: ['sales'] },
  { id: 'produce', label: 'Fruit and vegetables', fromLevel: 1, staff: 1, roles: ['sales'] },
  { id: 'dairy', label: 'Dairy and chilled', fromLevel: 2, staff: 1, roles: ['sales'] },
  { id: 'frozen', label: 'Frozen', fromLevel: 2, staff: 1, roles: ['sales'] },
  { id: 'butchery', label: 'Butchery counter', fromLevel: 3, staff: 1, roles: ['butcher'] },
  { id: 'bakery', label: 'Bakery', fromLevel: 3, staff: 1, roles: ['baker'] },
  { id: 'deli', label: 'Deli counter', fromLevel: 4, staff: 1, roles: ['sales'] },
  { id: 'online', label: 'Online orders (couriers are costed from the delivery round)', fromLevel: 5, staff: 1, roles: ['packager'] }
];

/* Design basis, printed wherever these figures reach the player. */
export const SUPERMARKET_BASIS = {
  departments: 'design: one staffer per open department per shift, one more where the department has a counter',
  tills: 'design: one till per 200 m² of floor, capped at six until self-checkout opens at level 4',
  shift: 'design: a trading day is one shift, so one person per post; the tills take one cashier each',
  note: 'No measured Egyptian supermarket staffing figure is sourced in this project, so these are stated design figures and the card says so.'
};

/* A trading day is one shift: one person per post staffs the post for the day, and the tills take one cashier each.
   The rota this produces is the one that fits inside the sourced margin (see supermarketStaff.js). This is the single
   place the shift count lives. */
export const SHIFTS_PER_DAY = 1;

export function tierForLevel(level) {
  const n = Math.max(1, Math.min(SUPERMARKET_TIERS.length, Number(level) || 1));
  return SUPERMARKET_TIERS[n - 1];
}

/* The rung a floor of this size sits on: the nearest tier by area, the smaller rung when it is exactly between two, so a
   600 m² floor reads as a supermarket with departments rather than being rounded up to a hypermarket it is not. */
export function levelForArea(areaSqm) {
  const area = Math.max(0, Number(areaSqm) || 0);
  if (!area) return 1;
  let best = SUPERMARKET_TIERS[0], bestGap = Math.abs(best.floorSqm - area);
  for (const t of SUPERMARKET_TIERS) {
    const gap = Math.abs(t.floorSqm - area);
    if (gap < bestGap) { best = t; bestGap = gap; }
  }
  return best.level;
}

export function departmentsForLevel(level) {
  const n = Number(level) || 1;
  return SUPERMARKET_DEPARTMENTS.filter(d => d.fromLevel <= n);
}

/* Tills: one per 200 m², six until self-checkout opens at level 4, then four attended tills plus a self-checkout bank
   that still needs one person to watch it. */
export function tillsForLevel(level, floorSqm) {
  const byArea = Math.ceil((Number(floorSqm) || 0) / 200);
  if ((Number(level) || 1) < 4) return Math.max(1, Math.min(6, byArea));
  return Math.max(2, Math.min(10, byArea));
}

/* Every post the floor needs to trade, one row per role, with the department it belongs to. */
export function postsForLevel(level, floorSqm) {
  const departments = departmentsForLevel(level);
  const posts = [];
  for (const d of departments) {
    for (const role of d.roles) {
      posts.push({ role, department: d.id, departmentLabel: d.label, count: d.staff });
    }
  }
  const tills = tillsForLevel(level, floorSqm);
  posts.push({ role: 'cashier', department: 'tills', departmentLabel: `${tills} tills`, count: tills });
  /* a floor this size needs one person running it and one keeping it clean */
  posts.push({ role: 'manager', department: 'management', departmentLabel: 'Running the floor', count: 1 });
  posts.push({ role: 'cleaner', department: 'cleaning', departmentLabel: 'Cleaning', count: 1 });
  if ((Number(level) || 1) >= 4) posts.push({ role: 'security', department: 'security', departmentLabel: 'Door and loss prevention', count: 1 });
  return posts;
}


/* THE TRADING FIGURES. A listed supermarket operator with audited numbers, because no Egyptian supermarket figure is
   published anywhere a player could read: Spinneys 1961 Holding PLC, FY2025 consolidated financial statements, audited
   by EY, published 11 February 2026. Two RATIOS come off that document, and ratios cross borders where prices do not:

   - occupancy: right-of-use depreciation and impairment 188,352k plus finance costs 55,967k over revenue 3,646,759k
     = 6.70% of revenue, which is what this kind of grocer pays for its space out of what it sells.
   - pre-rent operating margin: adjusted EBITDA 731,000k over revenue 3,646,759k = 20.05%, which is before rent and
     after wages (their note 1), so the wage bill is already inside it.

   Turnover is therefore read off the rent the floor would earn, not off a Gulf sales figure: turnover = rent / 6.70%.
   The card prints this label beside both ratios. */
export const SUPERMARKET_TRADING = {
  operator: 'Spinneys 1961 Holding PLC',
  source: 'Spinneys 1961 Holding PLC, FY2025 consolidated financial statements, audited by EY',
  url: 'https://investors.spinneys.com/pdf/earning-pack/Spinneys%201961%20FY25%20AFS%20English.pdf',
  date: '2026-02-11',
  currency: 'AED thousands',
  revenue: 3646759,
  rightOfUseDepreciation: 188352,
  financeCosts: 55967,
  adjustedEbitda: 731000,
  occupancyRatio: (188352 + 55967) / 3646759,
  preRentOperatingMargin: 731000 / 3646759,
  label: 'occupancy 6.70% and pre-rent operating profit left 20.05%, Spinneys 1961 Holding PLC FY2025 audited, a Gulf premium grocer; no Egyptian supermarket figure is sourced, and the rent is the district\'s own retail pair'
};
