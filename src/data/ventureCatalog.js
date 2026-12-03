/* v472 step 1: product and service catalogue per venture (data only, nothing reads it yet).
   All money is USD 2026 at US prices. Local money must come from convertCurrency(usd, 'usa', S.country, S.year)
   and formatMoney, never from hand-written local prices. A venture without a catalogue says so with noCatalog,
   so the gap is visible and the guard test fails if a new venture is added without a decision.
   Baselines are chosen so that the catalogue reproduces the venture's existing monthly revenue and cost:
   revenue = sum(units x price), cost = sum(units x unitCost) + fixedMonthlyUsd2026.
   baselineUnitsPerMonth is a MIX RATIO, not an absolute count: it sets how the month's revenue splits across items
   and how many units one price unit buys. The game's own revenue (scaled by level, size, morale, premises) sets the
   demand index that multiplies it, so a busy cafe sells many times the baseline units.
   prepRole (step 2) is the staff role whose hours the item's prepMinutes draw on. */
/* v574 - HOW LONG AN ITEM TAKES IS THE KIND OF COUNTER IT IS. A counter café - order at the bar, take the cup - is 3 to 5
   minutes an item: grind, pull, pour, hand it over. A restaurant plates its food, and 12 to 15 minutes for an entree is the
   right figure there. The café's items carried the plated times (7, 7, 10, 10, 14, 2, 2), so a mocha was billed at 14
   minutes, which is a table-service dessert and not a coffee: a two-person counter served about half the customers
   standing in front of it. Both sets are named here so the next venture that sells coffee does not have to guess. */
export const PREP_MINUTES_COUNTER_CAFE = { espresso: 3, americano: 3, cappuccino: 4, latte: 4, mocha: 5, croissant: 1, cake_slice: 1 };
export const PREP_MINUTES_PLATED = { lunch_entree: 12, dinner_entree: 15, starter: 6, dessert: 4 };
export const VENTURE_CATALOG = [
  {
    /* v554 — RETAIL ON THE SHARED PATH. Design decision: where an item has no USD catalogue price, derive one from
       the item's current local price through the same country conversion, so nothing jumps at the switch. These come
       from the company retail menu, whose unitless multipliers ARE the local price divided by one USD of 2026 price
       (a laundry liquid at 1.10 units sells for what USD 1.10 of 2026 price buys). Prices and costs are those
       multipliers; the monthly quantities are set so the catalogue reproduces the venture's own monthly revenue (about
       575,000 EGP at 2026 prices, roughly 490 items a day), which is the rule this file states for every venture. */
    ventureId: 'retail',
    items: [
      { id: 'laundry',    label: 'Laundry liquid',      priceUsd2026: 1.10, unitCostUsd2026: 0.73, baselineUnitsPerMonth: 2290, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'dish',       label: 'Dishwashing liquid',  priceUsd2026: 0.55, unitCostUsd2026: 0.33, baselineUnitsPerMonth: 2120, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'paper',      label: 'Paper towel pack',    priceUsd2026: 0.80, unitCostUsd2026: 0.56, baselineUnitsPerMonth: 1930,  prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'tissue',     label: 'Toilet tissue pack',  priceUsd2026: 1.00, unitCostUsd2026: 0.72, baselineUnitsPerMonth: 2480, prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'soap',       label: 'Hand soap',           priceUsd2026: 0.45, unitCostUsd2026: 0.25, baselineUnitsPerMonth: 1760,  prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'binbag',     label: 'Bin-bag roll',        priceUsd2026: 0.50, unitCostUsd2026: 0.31, baselineUnitsPerMonth: 1600,  prepMinutes: 1, elasticity: -1.1, prepRole: 'cashier' },
      { id: 'storage',    label: 'Storage container set', priceUsd2026: 1.70, unitCostUsd2026: 1.09, baselineUnitsPerMonth: 1050, prepMinutes: 1, elasticity: -1.0, prepRole: 'sales' },
      { id: 'cloth',      label: 'Cleaning cloth pack', priceUsd2026: 0.60, unitCostUsd2026: 0.32, baselineUnitsPerMonth: 1400,  prepMinutes: 1, elasticity: -1.0, prepRole: 'sales' }
    ],
    fixedMonthlyUsd2026: 2343.5
  },
  {
    ventureId: 'cafe',
    items: [
      { id: 'espresso',   label: 'Espresso',   priceUsd2026: 2.40, unitCostUsd2026: 0.54, baselineUnitsPerMonth: 520, prepMinutes: PREP_MINUTES_COUNTER_CAFE.espresso,   elasticity: -1.2, prepRole: 'barista' },
      { id: 'americano',  label: 'Americano',  priceUsd2026: 2.80, unitCostUsd2026: 0.66, baselineUnitsPerMonth: 260, prepMinutes: PREP_MINUTES_COUNTER_CAFE.americano,  elasticity: -1.2, prepRole: 'barista' },
      { id: 'cappuccino', label: 'Cappuccino', priceUsd2026: 3.30, unitCostUsd2026: 0.96, baselineUnitsPerMonth: 300, prepMinutes: PREP_MINUTES_COUNTER_CAFE.cappuccino, elasticity: -1.1, prepRole: 'barista' },
      { id: 'latte',      label: 'Latte',      priceUsd2026: 3.60, unitCostUsd2026: 1.08, baselineUnitsPerMonth: 220, prepMinutes: PREP_MINUTES_COUNTER_CAFE.latte,      elasticity: -1.1, prepRole: 'barista' },
      { id: 'mocha',      label: 'Mocha',      priceUsd2026: 3.90, unitCostUsd2026: 1.26, baselineUnitsPerMonth: 110, prepMinutes: PREP_MINUTES_COUNTER_CAFE.mocha,      elasticity: -1.0, prepRole: 'barista' },
      { id: 'croissant',  label: 'Croissant',  priceUsd2026: 2.90, unitCostUsd2026: 1.32, baselineUnitsPerMonth: 180, prepMinutes: PREP_MINUTES_COUNTER_CAFE.croissant, elasticity: -0.9, prepRole: 'barista' },
      { id: 'cake_slice', label: 'Cake slice', priceUsd2026: 4.20, unitCostUsd2026: 1.92, baselineUnitsPerMonth: 80,  prepMinutes: PREP_MINUTES_COUNTER_CAFE.cake_slice, elasticity: -0.9, prepRole: 'barista' }
    ],
    fixedMonthlyUsd2026: 2343.5
  },
  {
    ventureId: 'software_studio',
    items: [
      { id: 'web_build',         label: 'Web build',           priceUsd2026: 6000,  unitCostUsd2026: 2400, baselineUnitsPerMonth: 0.33, prepMinutes: 7200,  elasticity: -0.8, prepRole: 'developer' },
      { id: 'mobile_app_build',  label: 'Mobile app build',    priceUsd2026: 14000, unitCostUsd2026: 6000, baselineUnitsPerMonth: 0.17, prepMinutes: 15600, elasticity: -0.8, prepRole: 'developer' },
      { id: 'support_retainer',  label: 'Support retainer',    priceUsd2026: 950,   unitCostUsd2026: 320,  baselineUnitsPerMonth: 2,    prepMinutes: 720,   elasticity: -0.7, prepRole: 'developer' },
      { id: 'saas_seats',        label: 'SaaS seats',          priceUsd2026: 45,    unitCostUsd2026: 9,    baselineUnitsPerMonth: 40,   prepMinutes: 18,    elasticity: -1.3, prepRole: 'developer' },
      { id: 'analytics_retainer', label: 'Analytics retainer', priceUsd2026: 1800,  unitCostUsd2026: 700,  baselineUnitsPerMonth: 0.8,  prepMinutes: 1200,  elasticity: -0.7, prepRole: 'developer' }
    ],
    fixedMonthlyUsd2026: 2528
  },
  {
    ventureId: 'restaurant',
    items: [
      { id: 'lunch_entree', label: 'Lunch entree', priceUsd2026: 16, unitCostUsd2026: 4.5, baselineUnitsPerMonth: 220, prepMinutes: 12, elasticity: -1.0, prepRole: 'chef' },
      { id: 'dinner_entree', label: 'Dinner entree', priceUsd2026: 24, unitCostUsd2026: 6.7, baselineUnitsPerMonth: 150, prepMinutes: 15, elasticity: -1.0, prepRole: 'chef' },
      { id: 'starter', label: 'Starter', priceUsd2026: 9, unitCostUsd2026: 2.4, baselineUnitsPerMonth: 130, prepMinutes: 6, elasticity: -1.0, prepRole: 'chef' },
      { id: 'dessert', label: 'Dessert', priceUsd2026: 8, unitCostUsd2026: 1.9, baselineUnitsPerMonth: 60, prepMinutes: 4, elasticity: -0.9, prepRole: 'chef' },
      { id: 'soft_drink', label: 'Soft drink', priceUsd2026: 4, unitCostUsd2026: 0.5, baselineUnitsPerMonth: 220, prepMinutes: 1, elasticity: -0.8, prepRole: 'waiter' },
      { id: 'wine_glass', label: 'Glass of wine', priceUsd2026: 11, unitCostUsd2026: 3.0, baselineUnitsPerMonth: 30, prepMinutes: 1, elasticity: -0.9, prepRole: 'waiter' }
    ],
    fixedMonthlyUsd2026: 1379.0
  },
  {
    ventureId: 'bakery',
    items: [
      { id: 'bread_loaf', label: 'Bread loaf', priceUsd2026: 5.5, unitCostUsd2026: 1.2, baselineUnitsPerMonth: 220, prepMinutes: 6, elasticity: -0.6, prepRole: 'baker' },
      { id: 'croissant', label: 'Croissant', priceUsd2026: 3.5, unitCostUsd2026: 0.9, baselineUnitsPerMonth: 150, prepMinutes: 2, elasticity: -0.9, prepRole: 'baker' },
      { id: 'danish_pastry', label: 'Danish pastry', priceUsd2026: 4.0, unitCostUsd2026: 1.1, baselineUnitsPerMonth: 110, prepMinutes: 2, elasticity: -0.9, prepRole: 'baker' },
      { id: 'celebration_cake', label: 'Celebration cake', priceUsd2026: 38, unitCostUsd2026: 11, baselineUnitsPerMonth: 12, prepMinutes: 45, elasticity: -0.8, prepRole: 'baker' },
      { id: 'cookie_box', label: 'Cookie box', priceUsd2026: 6, unitCostUsd2026: 1.5, baselineUnitsPerMonth: 60, prepMinutes: 3, elasticity: -1.0, prepRole: 'baker' },
      { id: 'coffee', label: 'Coffee', priceUsd2026: 3.0, unitCostUsd2026: 0.5, baselineUnitsPerMonth: 120, prepMinutes: 1, elasticity: -1.0, prepRole: 'cashier' }
    ],
    fixedMonthlyUsd2026: 918.0
  },
  {
    ventureId: 'salon',
    items: [
      { id: 'womens_cut', label: 'Women\'s cut', priceUsd2026: 55, unitCostUsd2026: 5, baselineUnitsPerMonth: 24, prepMinutes: 60, elasticity: -0.9, prepRole: 'stylist' },
      { id: 'mens_cut', label: 'Men\'s cut', priceUsd2026: 30, unitCostUsd2026: 2.5, baselineUnitsPerMonth: 30, prepMinutes: 30, elasticity: -1.0, prepRole: 'stylist' },
      { id: 'colour', label: 'Colour', priceUsd2026: 110, unitCostUsd2026: 28, baselineUnitsPerMonth: 8, prepMinutes: 120, elasticity: -0.8, prepRole: 'stylist' },
      { id: 'blow_dry', label: 'Blow dry', priceUsd2026: 40, unitCostUsd2026: 3, baselineUnitsPerMonth: 12, prepMinutes: 40, elasticity: -1.0, prepRole: 'stylist' },
      { id: 'treatment', label: 'Conditioning treatment', priceUsd2026: 45, unitCostUsd2026: 12, baselineUnitsPerMonth: 5, prepMinutes: 30, elasticity: -1.0, prepRole: 'stylist' }
    ],
    fixedMonthlyUsd2026: 885.0
  },
  {
    ventureId: 'gym',
    items: [
      { id: 'membership', label: 'Monthly membership', priceUsd2026: 45, unitCostUsd2026: 3, baselineUnitsPerMonth: 90, prepMinutes: 5, elasticity: -1.3, prepRole: 'receptionist' },
      { id: 'personal_training', label: 'Personal training session', priceUsd2026: 60, unitCostUsd2026: 6, baselineUnitsPerMonth: 35, prepMinutes: 60, elasticity: -0.8, prepRole: 'trainer' },
      { id: 'day_pass', label: 'Day pass', priceUsd2026: 12, unitCostUsd2026: 1, baselineUnitsPerMonth: 40, prepMinutes: 3, elasticity: -1.2, prepRole: 'receptionist' },
      { id: 'drop_in_class', label: 'Drop-in class', priceUsd2026: 15, unitCostUsd2026: 2, baselineUnitsPerMonth: 40, prepMinutes: 60, elasticity: -1.1, prepRole: 'trainer' },
      { id: 'smoothie', label: 'Smoothie', priceUsd2026: 5.5, unitCostUsd2026: 2, baselineUnitsPerMonth: 100, prepMinutes: 3, elasticity: -1.0, prepRole: 'receptionist' }
    ],
    fixedMonthlyUsd2026: 2200
  }
];

/* Ventures that have no catalogue yet. Listed explicitly: adding a venture means either a catalogue above or a line here. */
export const NO_CATALOG_VENTURE_IDS = [
  'retail', 'clinic', 'contracting', 'saas_ai_agency', 'diagnostic_lab', 'community_pharmacy', 'solar_epc',
  'prop_brokerage', 'exam_academy', 'law_chambers', 'car_rental_fleet', 'roastery_chain', 'agro_export',
  'dental_center', 'ev_service_hub', 'wedding_planner', 'audit_tax_firm', 'interior_arch',
  'nursery_preschool', 'cold_logistics', 'fashion_atelier', 'retail_shop', 'ecommerce',
  'tutoring_center', 'pharmacy', 'dental_clinic', 'vet_clinic', 'physio_clinic', 'law_firm',
  'accounting_firm', 'architecture_studio', 'logistics', 'software_startup', 'realestate', 'consulting',
  'bookstore', 'car_wash', 'pet_grooming', 'academy', 'gym_franchise', 'fruit_stall',
  'textile_workshop', 'print_shop', 'radio_repair', 'photo_studio', 'travel_agency', 'video_rental',
  'cyber_cafe', 'mobile_shop',
  'tech_founder', 'enterprise_food', 'enterprise_retail', 'enterprise_pharmacy', 'enterprise_construction', 'enterprise_manufacturing',
  'enterprise_farming', 'enterprise_logistics', 'enterprise_clinic', 'enterprise_hospitality', 'enterprise_facility', 'enterprise_education'
];

export function getVentureCatalog(ventureId) {
  return VENTURE_CATALOG.find(c => c.ventureId === ventureId) || null;
}
export function hasNoCatalog(ventureId) { return NO_CATALOG_VENTURE_IDS.includes(ventureId); }
/* Baseline totals in USD 2026 per month, straight from the items. */
export function catalogBaseline(ventureId) {
  const c = getVentureCatalog(ventureId);
  if (!c) return null;
  const revenue = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * i.priceUsd2026, 0);
  const cogs = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * i.unitCostUsd2026, 0);
  return { revenue, cogs, fixed: c.fixedMonthlyUsd2026, cost: cogs + c.fixedMonthlyUsd2026 };
}
