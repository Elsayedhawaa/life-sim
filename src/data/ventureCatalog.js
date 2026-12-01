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
export const VENTURE_CATALOG = [
  {
    ventureId: 'cafe',
    items: [
      { id: 'espresso',   label: 'Espresso',   priceUsd2026: 2.40, unitCostUsd2026: 0.45, baselineUnitsPerMonth: 520, prepMinutes: 2,   elasticity: -1.2, prepRole: 'barista' },
      { id: 'americano',  label: 'Americano',  priceUsd2026: 2.80, unitCostUsd2026: 0.55, baselineUnitsPerMonth: 260, prepMinutes: 2,   elasticity: -1.2, prepRole: 'barista' },
      { id: 'cappuccino', label: 'Cappuccino', priceUsd2026: 3.30, unitCostUsd2026: 0.80, baselineUnitsPerMonth: 300, prepMinutes: 3,   elasticity: -1.1, prepRole: 'barista' },
      { id: 'latte',      label: 'Latte',      priceUsd2026: 3.60, unitCostUsd2026: 0.90, baselineUnitsPerMonth: 220, prepMinutes: 3,   elasticity: -1.1, prepRole: 'barista' },
      { id: 'mocha',      label: 'Mocha',      priceUsd2026: 3.90, unitCostUsd2026: 1.05, baselineUnitsPerMonth: 110, prepMinutes: 4,   elasticity: -1.0, prepRole: 'barista' },
      { id: 'croissant',  label: 'Croissant',  priceUsd2026: 2.90, unitCostUsd2026: 1.10, baselineUnitsPerMonth: 180, prepMinutes: 0.5, elasticity: -0.9, prepRole: 'barista' },
      { id: 'cake_slice', label: 'Cake slice', priceUsd2026: 4.20, unitCostUsd2026: 1.60, baselineUnitsPerMonth: 80,  prepMinutes: 0.5, elasticity: -0.9, prepRole: 'barista' }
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
  }
];

/* Ventures that have no catalogue yet. Listed explicitly: adding a venture means either a catalogue above or a line here. */
export const NO_CATALOG_VENTURE_IDS = [
  'retail', 'clinic', 'contracting', 'saas_ai_agency', 'diagnostic_lab', 'community_pharmacy', 'solar_epc',
  'prop_brokerage', 'exam_academy', 'law_chambers', 'car_rental_fleet', 'roastery_chain', 'agro_export',
  'dental_center', 'ev_service_hub', 'wedding_planner', 'audit_tax_firm', 'interior_arch',
  'nursery_preschool', 'cold_logistics', 'fashion_atelier', 'restaurant', 'retail_shop', 'ecommerce',
  'tutoring_center', 'salon', 'gym', 'pharmacy', 'dental_clinic', 'vet_clinic', 'physio_clinic', 'law_firm',
  'accounting_firm', 'architecture_studio', 'logistics', 'software_startup', 'realestate', 'consulting',
  'bakery', 'bookstore', 'car_wash', 'pet_grooming', 'academy', 'gym_franchise', 'fruit_stall',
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
