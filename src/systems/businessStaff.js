import { getBusinesses, findBusiness } from '../core/businessRecord.js';
export { getBusinesses, findBusiness };
import{floorMonthlyWage,wageFloorFor}from '../data/wageFloors.js';
import{tickFamilyApprentices}from './companyRota.js';
import{STAFF_TIERS,SECTOR_STAFF}from './companyWorkforce.js';
import{catalogFor}from './companyCatalogData.js';
import{COMPANY_SECTORS}from './companyLifecycle.js';
import{businessProfile}from './businessProfiles.js';
import{benefitsCost}from './businessBenefits.js';
import{employeePerson,tickEmployeeChoice}from './businessPeople.js';
/* ============================================================================
   World Life 2.0 — Business Staff (v2.11 W2, Overnight Round 3)
   Employees are people: names, role-based wages, morale, skill, culture fit.
   ----------------------------------------------------------------------------
   CONTRACT (coordinator's business shape):
   biz.staff = [{ id, name, role, wageLocal, morale, skill, hiredYear,
                  hiredMonth, fit }]
   - Wages are role-based: ROLE_WAGE_FACTOR x the country's monthly MID
     salary (eraSalary(annualSalaryTiers2026.mid / 12, country, year)).
     Factors are calibrated against Verdant's deep-play salary ladder
     (USA mid salary in-game is $82,000/yr = $6,833/mo):
       unskilled 0.50 -> ~$41k/yr  (Verdant Junior Dev ~$40k)
       developer 0.85 -> ~$69.7k/yr (Verdant Senior Dev ~$73k)
       manager   1.00 -> ~$82k/yr  (Verdant Head of Sales ~$78k)
       executive 1.40 -> ~$115k/yr (Verdant CTO ~$110k, CFO ~$125k)
     The brief's example factors (0.7/1.0/1.15/1.25/1.8) would overshoot
     Verdant by ~40% on an $82k mid, so the map below is scaled to the
     ladder instead and the calibration is stated here, not hidden.
   - Morale affects revenue through teamMoraleFactor(biz), a piecewise
     linear curve through (20, 0.70) (40, 0.85) (70, 1.00) (90, 1.10),
     clamped to [0.65, 1.15]. No staff -> 1.00 (owner-run).
     Worker 1's computeBusinessMonth MUST multiply revenue by this.
   - Hiring costs one month's wage to onboard (personal cash, own ledger
     line). Firing costs severance under the country's law via
     noticeAndSeveranceFor (economy.js, the same table v2.8 dismissal
     uses), floored at 1 month's wage, charged to PERSONAL cash as its
     own ledger line "Severance — {name}" (Verdant finding: severance
     comes out of personal cash, $3.6k for a Junior Dev). Firing drops
     the remaining team's morale -8. Unpaid wages (a miss month) drop
     morale -10 (applyUnpaidWagesMorale, called by W1's P&L).
     The staff-bonus run op raises morale +10 (applyStaffBonus, called
     by W1's op handler). A low-morale employee (morale < 25) can quit
     on their own (monthlyStaffTick, called monthly by W1's settlement
     hook; scene + journal line, the player is told).
   - Payroll itself is NOT posted here: wages are part of the business's
     monthly costs in Worker 1's P&L (totalStaffWages(biz) is the number
     W1 reads, broken out in the costs ledger label). Posting them here
     too would double-count.
   - This file works with BOTH shapes: the coordinator's businesses[]
   (staff array) and the pre-W1 single S.career.business (legacy
   `employees` headcount, migrated into staff records on first access).
   ========================================================================== */

import { rand, randInt, clamp } from '../core/rng.js';
import { nextId, recordJournal, walletMove, queueScene } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { sourcedWage } from '../data/supermarketWages.js';
import { foodWage, FOOD_BIZ_TYPES } from '../data/foodWages.js';
import { wageFactor } from '../data/economy.js';
import { eraSalary, noticeAndSeveranceFor, convertCurrency } from '../data/economy.js';
import { pickFirstName, pickFamilyName } from '../data/names.js';
import { BUSINESS_TYPES } from '../data/institutions.js';
import { EXTRA_BUSINESSES, V1_BUSINESS_TYPES } from '../data/megaCareerEduMedical.js';
/* v2.17 W3 §4: role effects live in businessRoles.js; this file stamps
   them (hire/fire/train/quit/seed) and shows the hire blurbs. The
   import is a cycle (businessRoles imports staff helpers from here),
   but both sides only use the imports inside functions, never at
   module-evaluation time, so the cycle is safe. */
import { stampMonthEffects, roleHireBlurb, MONEY_HANDLING_ROLES } from './businessRoles.js';

/* ------------------------------------------------------------------ */
/* Role wage factors (x monthly mid salary). See header for calibration. */
/* ------------------------------------------------------------------ */
export const ROLE_WAGE_FACTOR = {
  /* 0.50 — unskilled / junior */
  security:0.65,cleaner: 0.5, packager: 0.5, dishwasher: 0.5, waiter: 0.5, cashier: 0.5,
  driver: 0.5, worker: 0.5, nanny: 0.5, weaver: 0.5,
  /* 0.65 — junior skilled / front of house */
  barista: 0.65, receptionist: 0.65, assistant: 0.65, sales: 0.65, agent: 0.65,
  support:0.65, marketing: 0.65, typesetter: 0.65,
  /* 0.85 — skilled */
  developer: 0.85, designer: 0.85, nurse: 0.85, teacher: 0.85, trainer: 0.85,
  technician: 0.85, accountant: 0.85, consultant: 0.85, paralegal: 0.85,
  dispatcher: 0.85, stylist: 0.85, pharmacist: 0.85, physio: 0.85,
  bookkeeper: 0.85, baker: 0.85, photographer: 0.85, butcher: 0.85,
  /* 1.00 — senior / professional / manager */
  chef: 1.0, doctor: 1.0, dentist: 1.0, lawyer: 1.0, architect: 1.0, vet: 1.0,
  manager: 1.0,
  /* 1.40 — executive (not in the standard staffRoles, covered if present) */
  director: 1.4, cto: 1.4, cfo: 1.4, executive: 1.4, head: 1.4
};
const DEFAULT_ROLE_FACTOR = 0.7;

export function roleWageFactor(role) {
  return ROLE_WAGE_FACTOR[String(role || '').toLowerCase()] ?? DEFAULT_ROLE_FACTOR;
}

/* Default role lists per industry, for BUSINESS_TYPES / EXTRA rows that
   carry no staffRoles (the V1 rows all have their own). */
export const DEFAULT_ROLES_BY_INDUSTRY = {
  food: ['chef', 'waiter', 'cashier', 'manager', 'cleaner', 'driver'],
  retail: ['cashier', 'sales', 'manager', 'bookkeeper', 'cleaner'],
  tech: ['developer', 'designer', 'marketing', 'manager', 'bookkeeper'],
  services: ['assistant', 'receptionist', 'marketing', 'manager', 'bookkeeper'],
  health: ['nurse', 'receptionist', 'manager', 'bookkeeper', 'cleaner']
};

/* v2.17 W3 §4 — role completions for V1 types whose own staffRoles are
   thin (1–3 roles). A business type must hire a real team, not one or
   two jobs: every type ends up with at least 4 real roles. The V1
   table itself is untouched; this overlay is merged in
   staffRolesForType below (deduplicated, V1 order kept first). */
export const STAFF_ROLE_COMPLETIONS = {
  ecommerce: ['marketing', 'bookkeeper', 'driver'],
  realestate: ['marketing', 'bookkeeper', 'photographer'],
  consulting: ['marketing', 'bookkeeper', 'receptionist'],
  bookstore: ['sales', 'cleaner'],
  car_wash: ['cashier', 'driver'],
  fruit_stall: ['sales', 'driver', 'manager'],
  radio_repair: ['cashier', 'receptionist'],
  video_rental: ['sales', 'cleaner'],
  tutoring_center: ['receptionist', 'cleaner'],
  retail_shop: ['sales', 'bookkeeper'],
  salon: ['receptionist', 'cashier'],
  gym: ['receptionist', 'marketing'],
  pharmacy: ['cleaner', 'bookkeeper'],
  bakery: ['driver'],
  cafe: ['cashier'],
  restaurant: ['driver'],
  logistics: ['packager', 'bookkeeper'],
  software_startup: ['marketing', 'bookkeeper'],
  accounting_firm: ['bookkeeper'],
  travel_agency: ['marketing', 'bookkeeper', 'receptionist'],
  photo_studio: ['receptionist', 'marketing'],
  cyber_cafe: ['cleaner'],
  mobile_shop: ['sales'],
  textile_workshop: ['sales'],
  print_shop: ['sales'],
  pet_grooming: ['receptionist', 'cashier'],
  academy: ['receptionist', 'marketing'],
  physio_clinic: ['cleaner'],
  /* v498 — the supermarket floor the player runs hires the posts its departments actually need */
  supermarket: ['cashier', 'sales', 'butcher', 'baker', 'packager', 'driver']
};

const TYPE_INDUSTRY_OVERRIDES = {
  cafe: 'food', restaurant: 'food', bakery: 'food', roastery_chain: 'food',
  retail: 'retail', retail_shop: 'retail',
  software_studio: 'tech', software_startup: 'tech', saas_ai_agency: 'tech',
  clinic: 'health', dental_clinic: 'health', dental_center: 'health',
  pharmacy: 'health', community_pharmacy: 'health', vet_clinic: 'health',
  physio_clinic: 'health', diagnostic_lab: 'health',
  contracting: 'services', consulting: 'services', law_firm: 'services',
  law_chambers: 'services', accounting_firm: 'services',
  travel_agency: 'services', wedding_planner: 'services',
  realestate: 'services', prop_brokerage: 'services', logistics: 'services'
};

function industryForType(typeId, label = '') {
  if (TYPE_INDUSTRY_OVERRIDES[typeId]) return TYPE_INDUSTRY_OVERRIDES[typeId];
  const hay = `${typeId} ${label}`.toLowerCase();
  if (/(cafe|restaurant|bakery|food|roastery|coffee)/.test(hay)) return 'food';
  if (/(software|saas|ai|tech|cyber|digital|studio)/.test(hay)) return 'tech';
  if (/(clinic|pharmacy|dental|vet|physio|medical|diagnostic|health)/.test(hay)) return 'health';
  if (/(retail|shop|store|bookstore|ecommerce|market)/.test(hay)) return 'retail';
  return 'services';
}

/* Look a venture type up across all three business tables. */
export function getBusinessTypeRow(typeId) {
  if (!typeId) return null;
  return (BUSINESS_TYPES || []).find(b => b.id === typeId)
    || (EXTRA_BUSINESSES || []).find(b => b.id === typeId)
    || (V1_BUSINESS_TYPES || []).find(b => b.id === typeId)
    || null;
}

/* THE BOTTOM RUNG IS YOU. A row can declare ownerOperated, and then opening it seeds
   nobody: the player works the counter and hiring is the first thing profit buys. This
   is a property of the row, not a special case for one trade id, so the next bottom
   rung declares it the same way. Every other row keeps the team it always had. */
export function isOwnerOperated(typeId) {
  const row = getBusinessTypeRow(typeId);
  return !!(row && row.ownerOperated);
}

/* Roles a business of this type can hire: the V1 staffRoles where they
   exist, otherwise the sensible default list for the industry — plus
   the v2.17 completions, so no type hires only one or two roles. */
/* v557: the roles a type actually hires. A roastery serves over a counter and roasts on site: it has no waiters.
   Every other type keeps the role list its own profile gives it. */
export const ROLE_SET_BY_TYPE = {
  roastery_chain: ['chef', 'barista', 'cashier', 'driver', 'manager', 'cleaner', 'security'],
};
export function staffRolesForType(typeId) {
  /* v559 - Accepts a business as well as a type id. A rota that does not offer the role he already employs is a screen
     lying about his own roster, so every role on the payroll is added to the list. */
  const biz = (typeId && typeof typeId === 'object') ? typeId : null;
  const type = biz ? (biz.typeId || biz.type) : typeId;
  const fixed = ROLE_SET_BY_TYPE[type];
  let roles;
  if (fixed) {
    roles = [...fixed];
  } else {
    const profile=type?.startsWith('enterprise_')?{roles:COMPANY_SECTORS[type.slice(11)]?.roles||[]}:businessProfile(type);
    roles = null;
    const row = getBusinessTypeRow(type);
    if (row && Array.isArray(row.staffRoles) && row.staffRoles.length > 0) {
      roles = [...row.staffRoles];
    } else {
      /* The V1 table carries the richest role lists (e.g. the cafe's barista);
         the merged BUSINESS_TYPES row shadows it in the launch list, so check
         the V1 row too before falling back to the industry default. */
      const v1 = (V1_BUSINESS_TYPES || []).find(b => b.id === type);
      if (v1 && Array.isArray(v1.staffRoles) && v1.staffRoles.length > 0) {
        roles = [...v1.staffRoles];
      } else {
        roles = [...(DEFAULT_ROLES_BY_INDUSTRY[industryForType(type, row?.label || '')] || DEFAULT_ROLES_BY_INDUSTRY.services)];
      }
    }
    if(profile)roles=[...profile.roles];
  }
  for(const support of ['manager','cleaner','security'])if(!roles.includes(support))roles.push(support);
  for (const extra of (STAFF_ROLE_COMPLETIONS[type] || [])) {
    if (!roles.includes(extra)) roles.push(extra);
  }
  if (biz) for (const e of (biz.staff || [])) if (e && e.role && !roles.includes(e.role)) roles.push(e.role);
  return roles;
}

/* Business list access: one owner in core/businessRecord.js (Phase 5). A missing id returns null everywhere. */

/* The country's monthly MID salary in local currency, era-adjusted.
   This is the wage base — no invented wage scale. */
export function monthlyMidSalary(S, countryId) {
  const c = getCountry(countryId || S.country);
  return eraSalary((c.annualSalaryTiers2026.mid || 60000) / 12, countryId || S.country, S.year);
}

/* Phase 2 crew/size/wages - a shop pays shop wages. The fallback wage was role factor x
   the country's MID salary for every trade, so an Egyptian baker/stylist/trainer (factor
   0.85 x 20,000) cost 17,000 a month while the sourced Ministry of Labour postings beside
   them pay a chef 9,000 and a barista 9,500: payroll alone was 61% of a bakery's takings
   and the trade could never work at opening size. Shopfront trades now price the fallback
   off the country's ENTRY tier (existing country data, source unmarked in countries.js)
   times the same role factor (modelled, calibrated in the header above); sourced postings
   still override, the statutory floor still binds, and practices/companies keep the mid
   tier. Egypt 2026: entry 10,500, so baker/stylist/trainer 8,925 and receptionist
   6,825 floored to the 7,000 minimum. Manager keeps the mid tier: he is not counter staff. */
export const SHOP_WAGE_TYPES = new Set(['cafe', 'restaurant', 'bakery', 'roastery_chain', 'salon', 'barber', 'gym', 'retail', 'retail_shop', 'bookstore', 'fruit_stall', 'supermarket', 'mobile_shop', 'pharmacy', 'car_wash', 'pet_grooming', 'photo_studio', 'print_shop', 'cyber_cafe', 'video_rental', 'radio_repair', 'ecommerce', 'shop']);
export function monthlyEntrySalary(S, countryId) {
  const c = getCountry(countryId || S.country);
  return eraSalary((c.annualSalaryTiers2026.entry || c.annualSalaryTiers2026.mid || 60000) / 12, countryId || S.country, S.year);
}

/* v715 - A WAGE RESPECTS THE STATUTORY FLOOR.
   Every branch above prices a job off a country band and a role factor, which can land a cleaner under the law: London came
   out at 11.47 an hour against a 12.71 floor. The floor is applied here, at the one place a wage is made, so every hire in
   every sector passes through it and no screen has to remember to. A country with no statutory floor at all (Italy, Sweden,
   Singapore, Switzerland) is left alone, because there is no floor to respect. A country nobody has sourced gets nothing
   invented here; hiring there is refused in hireBusinessEmployee and says why. */
export function withWageFloor(wage, country, year) {
  /* v729 - the floor is asked for the year being paid, so a rate that took effect in 2025 cannot price a 1998 wage. */
  const floor = floorMonthlyWage(country, year);
  const w = Math.max(1, Math.round(Number(wage) || 0));
  return floor && floor > w ? floor : w;
}

/* v780 - THE SHOP COUNTER IS PAID A SOURCED RETAIL WAGE, NOT A COUNTRY BAND TIMES A ROLE FACTOR.
   Parent ruling, 6 Dec 2026: "THE WAGE IS A SOURCED FACT ... source it, per country, the way you sourced the trade rows,
   and put the source and the year beside each one ... Where a country has no usable source, say so and mark it, do not
   interpolate quietly." Each row below is a dated, cited figure for a retail sales worker, carried to the year played on
   the same wage index as every other sourced row. A country absent from this table gets the band and role factor as
   before, and the launch says nothing invented for it.
   GERMANY IS MARKED, NOT INVENTED: the official series is Handel's gross monthly earnings for the whole sector (Destatis,
   April 2025) - full-time, all grades, managers included - and no assistant-level official figure was found. It is used
   as the counter rate with that caveat, so a German shop's payroll is, if anything, overstated. */
export const SHOP_COUNTER_WAGE_V780 = {
  usa: { perMonth2025: 2964, basis: 'median, all retail sales workers', hourly: 17.1, hours: 173.3, source: 'BLS Occupational Outlook Handbook, Retail sales workers, May 2025 median $35,560 a year, $17.10 an hour' },
  deu: { perMonth2025: 4402, basis: 'SECTOR average (Handel), not assistant level - marked, no official assistant-level figure found', hourly: 25.87, hours: 39.2, source: 'Destatis, Verdienste im Handel, April 2025: 25.87 EUR an hour x 39.2 h a week' },
  ind: { perMonth2025: 15848, basis: 'self-reported median, 671 salaries', source: 'Indeed India, retail sales associate salaries, updated 30 Sep 2026' },
  jpn: { perMonth2025: 282000, basis: 'annual gross / 12', source: 'Japan Salary Insights 2025, retail trade, 3.85M JPY a year gross' },
};
/* the roles a shop counter actually pays that rate; a manager or a bookkeeper on the same roster keeps the role factor,
   because a sourced counter rate is not a manager's rate */
export const SHOP_COUNTER_ROLES_V780 = new Set(['cashier', 'sales', 'shelf', 'stock', 'packer', 'clerk', 'shop assistant']);
export function sourcedShopCounterWage(countryId, year, role) {
  if (!SHOP_COUNTER_ROLES_V780.has(String(role || '').toLowerCase())) return null;
  const row = SHOP_COUNTER_WAGE_V780[String(countryId || '')];
  if (!row) return null;
  const c = String(countryId || '');
  return Math.round(row.perMonth2025 * wageFactor(c, Number(year) || 2026) / wageFactor(c, 2025));
}
export function roleWageLocal(S, role, countryId, biz = null) {
  /* an Egyptian SUPERMARKET role with a dated supermarket posting (a cafe or a mobile shop keeps the calibrated factor) is paid that posting, moved to the year played on the same wage
     index as everything else; every other role keeps the calibrated factor below */
  const sw = biz && biz.typeId === 'supermarket' && (countryId || S.country) === 'egy' ? sourcedWage(role) : null;
  if (sw) return withWageFloor(Math.round(sw.perMonth * wageFactor('egy', S.year) / wageFactor('egy', 2026)), countryId || S.country, S.year);
  /* v556 - A CAFE PAYS A CAFE WAGE. These roles were priced off the country's mid salary band, which put a barista on
     0.65 of 35,891 = 23,329 and a chef on the full band at 35,890, two to four times what the Ministry of Labour
     advertises for the same jobs in Cairo in the same month. A role with a dated posting is paid that posting. */
  const fw = biz && (countryId || S.country) === 'egy' && (FOOD_BIZ_TYPES.includes(biz.typeId) || biz.enterprise?.sector === 'food') ? foodWage(role) : null;
  if (fw) return withWageFloor(Math.round(fw.perMonth * wageFactor('egy', S.year) / wageFactor('egy', 2026)), countryId || S.country, S.year);
  /* v780 - a shop launched on the FTE rota pays its counter a sourced retail wage (table above) */
  const shopWage = biz && biz.shopPayrollV780 ? sourcedShopCounterWage(countryId || S.country, S.year, role) : null;
  if (shopWage) return withWageFloor(shopWage, countryId || S.country, S.year);
  /* counter roles keep the mid base: the sourced sales-per-head crew rule reads the
     counter wage as retail pay, and the entry-tier floor wage is a minimum, not that pay */
  const shopWageBase = biz && SHOP_WAGE_TYPES.has(String(biz.typeId || ''))
    && String(role || '').toLowerCase() !== 'manager'
    && !SHOP_COUNTER_ROLES_V780.has(String(role || '').toLowerCase());
  const base = shopWageBase ? monthlyEntrySalary(S, countryId) : monthlyMidSalary(S, countryId);
  return withWageFloor(Math.max(1, Math.round(base * roleWageFactor(role))), countryId || S.country, S.year);
}

/* ------------------------------------------------------------------ */
/* Staff array — migrate the legacy `employees` headcount once.        */
/* ------------------------------------------------------------------ */
export function ensureStaffArray(S, biz) {
  if (!biz) return [];
  if(Array.isArray(biz.staff)){for(const emp of [...biz.staff]){if(emp.personId&&S.people?.[emp.personId]?.alive===false){biz.staff.splice(biz.staff.indexOf(emp),1);recordJournal(S,`${emp.name} died. Their position at ${biz.name} is empty.`,'career');}else employeePerson(S,biz,emp);}if(biz.employees!==biz.staff.length)stampMonthEffects(S,biz);biz.employees=biz.staff.length;return biz.staff;}
  const count = Math.max(0, Math.round(Number(biz.employees) || 0));
  const roles = staffRolesForType(biz);
  const staff = [];
  for (let i = 0; i < count; i++) {
    staff.push(makeEmployee(S, biz, roles[i % roles.length]));
  }
  biz.staff = staff;
  biz.employees = staff.length; // keep the legacy headcount in sync
  return staff;
}

export function makeEmployee(S, biz, role) {
  const countryId = biz.country || S.country;
  const gender = rand(S) < 0.5 ? 'm' : 'f';
  const first = pickFirstName(countryId, gender, () => rand(S));
  let last = pickFamilyName(countryId, () => rand(S));
  if (last === first) last = pickFamilyName(countryId, () => rand(S), [first]);
  const fitRoll = rand(S);
  const fit = fitRoll < 0.5 ? 'good' : fitRoll < 0.85 ? 'average' : 'poor';
  const morale = clamp(Math.round(55 + rand(S) * 25 + (fit === 'good' ? 10 : fit === 'poor' ? -10 : 0)), 5, 95);
  const skill = randInt(S, 40, 80);
  /* v2.17 W3 §4 — a money-handler can be dishonest, derived from the
     draws already made (no extra rand call, so the global RNG stream
     is unchanged): a poor-fit hire with low skill (skill <= 50) may
     be dishonest — about 4% of money-handlers. A dishonest cashier /
     bookkeeper / accountant steals (businessRoles.js); the player
     sees the till never adding up and can fire them. */
  const dishonest = MONEY_HANDLING_ROLES.includes(String(role || '').toLowerCase())
    && fit === 'poor' && skill <= 50;
  return {
    id: nextId(S, 'emp'),
    name: `${first} ${last}`,
    gender,role,
    wageLocal: roleWageLocal(S, role, countryId, biz),
    morale,
    skill,
    hiredYear: biz.foundedYear ?? S.year,
    hiredMonth: biz.foundedMonth ?? S.month,
    fit,
    dishonest
  };
}

/* v2.20 I3 — the other-costs floor. monthlyCost is OTHER costs only
   (supplies, utilities, marketing — the businessEngine contract);
   wages come from biz.staff and are NEVER subtracted from it. The old
   launch rule subtracted the starter wage bill from the venture row's
   cost lump and floored at 100 — but the lump never contained the
   wage bill, so a fruit stall (cost 7,600, wages 13,613) collapsed to
   100 and every formula reading monthlyCost read a joke number (other
   costs 12, delivery +4, catering +8). Other costs are floored at 25%
   of monthly takings instead: a real number at the business's scale.
   Measured Egypt 2022: 10 of 52 era-open ventures collapse under the
   old rule (fruit_stall, ecommerce, tutoring_center, realestate,
   consulting, bookstore, car_wash, pet_grooming, photo_studio,
   travel_agency); every row's own cost is already >= 25% of its
   takings, so the floor only binds on degenerate data. */
export const OTHER_COSTS_MIN_REV_SHARE = 0.25;

export function otherCostsFloor(monthlyRev) {
  return Math.max(0, Math.round((Number(monthlyRev) || 0) * OTHER_COSTS_MIN_REV_SHARE));
}

/* Split a legacy bundled cost lump into other costs and wages — used
   ONLY when migrating an old save whose lump genuinely bundled wages
   (v2.10 and earlier charged one lump for everything). The wage bill
   comes out of the lump only when the lump actually contains it; a
   lump smaller than the wage bill never contained it, so it is kept
   whole (floored at 25% of takings) instead of collapsing to 100. */
export function splitWagesFromCostLump(lump, wageBill, monthlyRev) {
  const floor = otherCostsFloor(monthlyRev);
  const l = Math.round(Number(lump) || 0);
  const w = Math.round(Number(wageBill) || 0);
  if (l >= w) return Math.max(floor, l - w);
  return Math.max(floor, l);
}

/* Seed the starting team for a FRESH launch (v2.11 merge). The old
   launch rule was "3 employees"; createBusiness left staff: [] and
   ensureStaffArray only seeds from a legacy `employees` number, which
   a fresh launch never set — so a fresh business had nobody: no wages,
   no morale, nothing to quit, and a P&L flattered by the missing wage
   bill. The startup capital covers the initial team (no onboarding
   charge). Roles come from the venture's own staff roles. */
export function seedStartingStaff(S, biz, count = 3, opts = {}) {
  if (!biz || !Array.isArray(biz.staff)) return [];
  if (biz.staff.length > 0) return biz.staff;
  const all = staffRolesForType(biz);
  /* A launch seeds no manager: the manager is the card's choice and lives on biz.manager. */
  const kept = opts.noManager ? all.filter(r => r !== 'manager') : all;
  const roles = kept.length ? kept : all;
  const seeded = [];
  for (let i = 0; i < count; i++) seeded.push(makeEmployee(S, biz, roles[i % roles.length]));
  biz.staff = seeded;
  biz.employees = seeded.length;
  /* v2.20 I3 — monthlyCost is OTHER costs only: the starter team's
     wages are charged from biz.staff by the P&L, never subtracted
     here. The old subtraction collapsed the lump to 100 whenever the
     wage bill exceeded it (10 of 52 ventures). Only the floor applies:
     other costs are never less than 25% of the takings. */
  if (typeof biz.monthlyCost === 'number') {
    /* v2.22 — a labour-priced venture (cafe, restaurant, salon, gym,
       software_studio) already carries a computed other-costs line;
       the floor is only for rows whose own cost figure is a joke
       number next to their takings. */
    biz.monthlyCost = biz.labourPriced ? Math.round(biz.monthlyCost) : Math.max(otherCostsFloor(biz.monthlyRev), Math.round(biz.monthlyCost));
  }
  stampMonthEffects(S, biz);
  return seeded;
}

export function totalStaffWages(biz) {
  if (!biz || !Array.isArray(biz.staff)) return 0;
  return biz.staff.reduce((sum,e)=>sum+(Number(e.wageLocal)||0),0)+benefitsCost(biz);
}

export function averageMorale(biz) {
  if (!biz || !Array.isArray(biz.staff) || biz.staff.length === 0) return null;
  return biz.staff.reduce((sum, e) => sum + (Number(e.morale) || 0), 0) / biz.staff.length;
}

export function averageSkill(biz) {
  if (!biz || !Array.isArray(biz.staff) || biz.staff.length === 0) return null;
  return biz.staff.reduce((sum, e) => sum + (Number(e.skill) || 0), 0) / biz.staff.length;
}

/* Revenue multiplier from the team's average morale. Piecewise linear
   through (20, 0.70) (40, 0.85) (70, 1.00) (90, 1.10), clamped
   [0.65, 1.15]. No staff -> 1.00 (owner-run). */
const MORALE_ANCHORS = [[20, 0.7], [40, 0.85], [70, 1.0], [90, 1.1]];
export function teamMoraleFactor(biz) {
  const avg = averageMorale(biz);
  if (avg === null) return 1.0;
  if (avg <= MORALE_ANCHORS[0][0]) return 0.7;
  if (avg >= MORALE_ANCHORS[MORALE_ANCHORS.length - 1][0]) return 1.1;
  for (let i = 0; i < MORALE_ANCHORS.length - 1; i++) {
    const [x0, y0] = MORALE_ANCHORS[i];
    const [x1, y1] = MORALE_ANCHORS[i + 1];
    if (avg >= x0 && avg <= x1) {
      return y0 + ((avg - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return 1.0;
}

/* ------------------------------------------------------------------ */
/* Hire / fire                                                         */
/* ------------------------------------------------------------------ */
/* v829 - THE FLAT TWELVE GOES. It was not a realism rule, it was a guard, and a guard that bound: a 750 m2 shop's takings
   paid for nineteen heads and it opened with twelve, keeping the wages of seven it never paid, which flattered exactly the
   rung the v827 ratio was built to judge. What replaces it is a ceiling per trade per square metre, so a bigger floor carries
   more heads and the ratio binds instead of a number nobody sourced.
   RETAIL'S FIGURE IS ASSUMED, not read: one member of shop staff per 20 m2 of selling floor. It is a guard, not a rule, and
   it is deliberately loose enough that the ratio reaches its own crew first - at 45, 250, 500 and 750 m2 it allows 3, 13,
   25 and 38 heads against crews of 2, 5, 12 and 19, so nothing in this pass is clipped by it, not even at the reference
   45 m2 floor. A sourced shop-floor density would replace it in its own commit, and until then it says assumed on its face.
   EVERY OTHER TRADE KEEPS A LOOSE ROW, because no per-m2 figure was read for any of them and a tight default would silently
   re-cap a cafe or a salon that no one asked to touch: one head per 4 m2, which only bites on a floor nobody has. */
export const STAFF_PER_M2_V829 = {
  retail: { headsPerM2: 0.05, basis: 'ASSUMED: one member of shop staff per 20 m2 of selling floor', kind: 'assumed' },
  default: { headsPerM2: 0.25, basis: 'ASSUMED GUARD: one head per 4 m2, loose on purpose so no trade is re-capped by a figure nobody read', kind: 'assumed' },
};
/* A hard sanity cap, well above anything the model can plan: the biggest crew the ratio asks for in this pass is nineteen at
   750 m2, and the per-m2 guard allows 38 there. It is here so nothing can run away, and it must never be the thing that binds
   a real shop: at one head per 20 m2 it only bites past 1,200 m2. */
export const STAFF_ABSOLUTE_CAP_V829 = 60;
/* The ceiling for one business, in heads. An area nobody recorded falls back to the absolute cap rather than to a number that
   would refuse a hire the shop's own month pays for. */
export function staffCeilingV829(biz) {
  const area = Number(biz?.premises?.areaM2 ?? biz?.areaM2 ?? biz?.floorSqm ?? biz?.sizeSqm);
  const type = String(biz?.typeId || biz?.enterprise?.sector || '');
  const row = /^enterprise_retail$|^retail$|^retail_shop$/.test(type) ? STAFF_PER_M2_V829.retail : STAFF_PER_M2_V829.default;
  if (!(area > 0)) return STAFF_ABSOLUTE_CAP_V829;
  return Math.max(1, Math.min(STAFF_ABSOLUTE_CAP_V829, Math.ceil(area * row.headsPerM2)));
}

/* v557 - ONE-TIME CORRECTION OF EVERY WAGE PAID ON THE OLD COUNTRY BAND. His manager sits on 1,737 a month because the
   manager's wage was priced off a country band that put a cafe's staff two to four times above what the same jobs pay.
   A contract signed under a wrong price is not a contract: on the first load after this, every employee and every
   manager is moved to the sourced posting for the role, in either direction, once, and the business log says so. */
export function repriceStaffWagesOnce(S) {
  if (!S || !Array.isArray(S.career?.businesses)) return 0;
  let changed = 0;
  for (const biz of S.career.businesses) {
    if (!biz || biz.dead || biz.wageRepriceV557) continue;
    const book = biz.figuresCurrency || biz.country || S.country;
    const from = biz.country || S.country;
    /* Only the roles we actually mispriced are touched: the food roles that now have a dated Egyptian posting, and the
       manager who was priced off the same wrong band. Every other role keeps the contract it was signed on. */
    const food = from === 'egy' && (FOOD_BIZ_TYPES.includes(biz.typeId) || biz.enterprise?.sector === 'food');
    const want = role => Math.round(convertCurrency(roleWageLocal(S, role, from, biz), from, book, S.year));
    let moved = 0;
    for (const emp of biz.staff || []) {
      if (!emp || !emp.role) continue;
      if (!(food && foodWage(emp.role))) continue;
      const w = want(emp.role);
      if (Number.isFinite(w) && w > 0 && Math.round(Number(emp.wageLocal) || 0) !== w) { emp.wageLocal = w; moved++; }
    }
    if (food && biz.manager && Number.isFinite(Number(biz.manager.wage))) {
      const w = want('manager');
      if (w > 0 && Math.round(Number(biz.manager.wage)) !== w) { biz.manager.wage = w; moved++; }
    }
    biz.wageRepriceV557 = true;
    if (moved > 0) {
      changed += moved;
      recordJournal(S, `${biz.name}: ${moved} ${moved === 1 ? 'wage was' : 'wages were'} moved to the sourced posting for the role. A one-time correction; the old figures came from a country band.`, 'career');
    }
  }
  return changed;
}

/* v559 - THE WAGE THE HIRE CHARGES, in the business's own book currency. The hire screen printed the role's local
   wage and the engine charged a converted one, so a UK branch offered a chef at 1,520 and then took 8,067. One
   function answers both questions now. */
export function hireWageFor(S, biz, roleId, tierMult = 1) {
  const country = biz.country || S.country;
  const book = biz.figuresCurrency || biz.country || S.country;
  return Math.round(convertCurrency(roleWageLocal(S, roleId, country, biz), country, book, S.year) * (Number(tierMult) || 1));
}

export function hireBusinessEmployee(S, biz, roleId, tierId) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  const staff = ensureStaffArray(S, biz);
  const roles = [...new Set([...staffRolesForType(biz),...(biz.catalog?[...catalogFor(biz).map(x=>x[5]),...Object.values(SECTOR_STAFF[biz.enterprise?.sector||'software']||{}).filter(x=>typeof x==='string')]:[])])];
  if (!roleId || !roles.includes(roleId)) {
    return { ok: false, msg: `This business hires: ${roles.join(', ')}.` };
  }
  /* v715 - A COUNTRY NOBODY HAS SOURCED DOES NOT HIRE.
     The wage floor is a country fact with a date on it. Where there is no row, the model has nothing to respect and would go
     back to paying whatever a band times a factor happened to give, which is exactly the fault this release exists to end. So
     the hire is refused and the refusal says why, rather than a wage being invented for a country whose law nobody read. */
  const floorCountry = biz.country || S.country;
  if (wageFloorFor(floorCountry).status === 'missing') {
    const cname = getCountry(floorCountry)?.name || floorCountry;
    return { ok: false, msg: `No minimum wage set by law has been sourced for ${cname} yet, so ${biz.name} cannot take on staff until one is.` };
  }
  /* A floor with a bigger rota than a small venture (the supermarket the player runs) carries its own cap. */
  const home = biz.premises && biz.premises.kind === 'home';
  /* v829 - the cap is the trade's own ceiling for this floor, not one flat number for every business in the game. A business
     that carries its own cap (the supermarket's rota) still wins: it knows its own floor better than a per-m2 guard does. */
  const floorCap = home ? 2 : (Number(biz.staffCap) > 0 ? Number(biz.staffCap) : staffCeilingV829(biz));
  /* THE DOOR HIRES THE HANDS, NOT THE FLOOR ALONE. A 45 m2 shop with a street that serves 3,900 items a month does not need
     eleven people: the rota the door asks for is the month's items divided by what one pair of hands can make, and the rest
     would be paid to stand there. The cap is the smaller of what the floor holds and what the door can feed, plus the
     manager, who does not stand at the counter. Nobody already on the payroll is touched: a save that has eleven keeps its
     eleven, and this only stops the twelfth. Parent ruling, 10 Dec 2026. */
  const doorRota = Math.max(0, Number(biz?.lastPL?.chain?.rotaNeeded) || 0);
  const doorCap = doorRota > 0 ? doorRota + (biz.manager ? 1 : 0) : 0;
  const staffCap = doorCap > 0 ? Math.min(floorCap, doorCap) : floorCap;
  if (staff.length >= staffCap) {
    if (!home && doorCap > 0 && doorCap < floorCap) {
      const units = Math.round(Number(biz?.lastPL?.chain?.unitsMonth) || 0);
      const perHead = Math.round(Number(biz?.lastPL?.chain?.itemsPerPersonMonth) || 0);
      const wage = formatMoney(hireWageFor(S, biz, roleId, 1), biz.figuresCurrency || biz.country || S.country);
      return { ok: false, msg: `${biz.name}'s door serves about ${units.toLocaleString('en-US')} items a month, and that is ${doorRota} ${doorRota === 1 ? 'person' : 'people'} on the floor at ${perHead.toLocaleString('en-US')} items each${biz.manager ? ', plus your manager' : ''}. It already has ${staff.length}. Another person would add ${wage} a month in wages and not one customer.` };
    }
    return { ok: false, msg: home
      ? `A home holds two people. ${biz.name} already has ${staff.length}. Sign a lease to hire anyone else.`
      : `${biz.name} already holds ${staffCap} staff for its floor. A bigger floor carries more, a smaller one fewer.` };
  }
  const bookCountry=biz.figuresCurrency||biz.country||S.country;
  const tier=tierId&&biz.catalog?STAFF_TIERS[tierId]:null;if(tierId&&!tier)return{ok:false,msg:'Choose a listed experience tier for an item-catalog company.'};
  const wage = hireWageFor(S, biz, roleId, tier?.wage || 1);
  const charge=Math.round(convertCurrency(wage,bookCountry,S.country,S.year));
  if ((Number(S.money.cash) || 0) < charge) {
    return { ok: false, msg: `Starting cost is one month's wage (${formatMoney(wage, bookCountry)}). Not enough cash.` };
  }
  const emp = makeEmployee(S, biz, roleId);
  if(tier){emp.tier=tierId;emp.skill=tier.skill;}emp.wageLocal=wage;emp.hiredYear=S.year;emp.hiredMonth=S.month;
  staff.push(emp);
  biz.employees = staff.length;
  walletMove(S, -charge, `Starting cost, ${emp.name} (${roleId})`, 'business');
  recordJournal(S, `Hired ${emp.name} as ${roleId} at ${biz.name} (${formatMoney(wage, bookCountry)}/month).`, 'career');
  stampMonthEffects(S, biz);
  return { ok: true, msg: `Hired ${emp.name} (${roleId}) for ${formatMoney(wage, bookCountry)}/month. ${roleHireBlurb(roleId)}, skill ${Math.round(emp.skill)}.`, employee: emp };
}

/* Years of service from the hire date, fractional. */
export function yearsOfService(S, emp) {
  const start = (emp.hiredYear ?? S.year) * 12 + (emp.hiredMonth ?? S.month);
  const now = S.year * 12 + S.month;
  return Math.max(0, (now - start) / 12);
}

/* Severance under the country's law (same table v2.8 dismissal uses),
   floored at 1 month's wage — the plain-rule minimum from the brief. */
export function severanceFor(S, biz, emp) {
  const countryId = biz.country || S.country;
  const { severanceMonths, source, note } = noticeAndSeveranceFor(countryId, yearsOfService(S, emp));
  const months = Math.max(1, severanceMonths);
  return { months, amount: Math.round((Number(emp.wageLocal) || 0) * months), source, note };
}

/* Prompt shown before a firing is carried out: the name and the severance that will come out of the owner's cash. Null when the employee is gone. */
export function fireConfirmPrompt(S, biz, staffId) {
  if (!biz) return null;
  const emp = ensureStaffArray(S, biz).find(e => e.id === staffId);
  if (!emp) return null;
  const sev = severanceFor(S, biz, emp);
  return `Fire ${emp.name}? Leaving pay ${formatMoney(sev.amount, S.country)} comes out of your cash. Tap Fire again within 10 seconds to confirm.`;
}

export function fireBusinessEmployee(S, biz, staffId) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  const staff = ensureStaffArray(S, biz);
  const idx = staff.findIndex(e => e.id === staffId);
  if (idx < 0) return { ok: false, msg: 'That employee no longer works here.' };
  const emp = staff[idx];
  const sev = severanceFor(S, biz, emp);
  const charge=Math.round(convertCurrency(sev.amount,biz.figuresCurrency||biz.country||S.country,S.country,S.year));
  if ((Number(S.money.cash) || 0) < charge) {
    return { ok: false, msg: `Leaving pay for ${emp.name} is ${formatMoney(charge,S.country)} (${sev.months} month${sev.months === 1 ? '' : 's'} under ${countryNameInSentence(biz.country || S.country)} law), not enough cash to let them go properly.` };
  }
  staff.splice(idx,1);
  const p=employeePerson(S,biz,emp);if(emp.familyHire){p.rel.trust=Math.max(0,(p.rel.trust||50)-10);p.rel.affection=Math.max(0,(p.rel.affection||50)-5);}p.career.employed=false;p.career.employer=null;p.career.monthlyIncomeNative=0;p.career.businessEmployeeId=null;
  biz.employees = staff.length;
  /* Verdant finding: severance comes out of PERSONAL cash as its own
     ledger line — never buried inside the business P&L. */
  walletMove(S, -charge, `Leaving pay, ${emp.name}`, 'business');
  for (const other of staff) other.morale = clamp((Number(other.morale) || 0) - 8, 5, 100);
  recordJournal(S, `Let ${emp.name} (${emp.role}) go from ${biz.name}. Leaving pay ${formatMoney(charge,S.country)} came out of your own pocket; the remaining team is shaken (morale −8).`, 'career');
  stampMonthEffects(S, biz);
  return { ok: true, msg: `Fired ${emp.name}. Leaving pay ${formatMoney(charge,S.country)} paid from your cash.`, severance: charge, severanceMonths: sev.months };
}

/* Close-down helper (W4 / failure chain): every employee is let go with
   the same country-law severance. If cash runs out mid-way, the shortfall
   is journalled plainly as owed — the player is not silently let off. */
export function fireAllStaff(S, biz, reason = 'closed') {
  if (!biz) return { ok: false, msg: 'No business selected.', fired: 0, totalSeverance: 0, unpaid: 0 };
  const staff = ensureStaffArray(S, biz);
  const leaving = [...staff];
  let totalSeverance = 0;
  let unpaid = 0;
  for (const emp of leaving) {
    const p=employeePerson(S,biz,emp);if(emp.familyHire){p.rel.trust=Math.max(0,(p.rel.trust||50)-10);p.rel.affection=Math.max(0,(p.rel.affection||50)-5);}p.career.employed=false;p.career.employer=null;p.career.monthlyIncomeNative=0;p.career.businessEmployeeId=null;
    const sev = severanceFor(S, biz, emp);
    sev.amount=Math.round(convertCurrency(sev.amount,biz.figuresCurrency||biz.country||S.country,S.country,S.year));
    const cash = Math.max(0,Number(S.money.cash) || 0);
    const paid = Math.min(cash, sev.amount);
    if (paid > 0) walletMove(S, -paid, `Leaving pay, ${emp.name}`, 'business');
    if (paid < sev.amount) unpaid += sev.amount - paid;
    totalSeverance += sev.amount;
  }
  if(unpaid>0){
    S.money.loans.push({id:nextId(S,'loan'),label:`Unpaid employee leaving pay: ${biz.name}`,balance:unpaid,monthlyPayment:Math.max(1,Math.ceil(unpaid/12)),annualRate:0,flatMarkup:true,remainingMonths:12,country:S.country,missedMonths:0,purpose:'employee_severance'});
  }
  biz.staff = [];
  biz.employees = 0;
  stampMonthEffects(S, biz);
  recordJournal(S, `${biz.name} ${reason}, ${leaving.length} employee${leaving.length === 1 ? '' : 's'} lost ${leaving.length === 1 ? 'their' : 'their'} job${leaving.length === 1 ? '' : 's'}. Leaving pay paid ${formatMoney(totalSeverance - unpaid,S.country)}${unpaid > 0 ? `; ${formatMoney(unpaid,S.country)} of leaving pay could not be paid and is still owed` : ''}.`, 'career');
  return { ok: true, fired: leaving.length, totalSeverance, unpaid };
}

/* ------------------------------------------------------------------ */
/* Morale hooks — called by Worker 1 (P&L / run ops), never here.      */
/* ------------------------------------------------------------------ */
/* Staff-bonus run op: the whole team feels it. */
export function applyStaffBonus(biz) {
  if (!biz || !Array.isArray(biz.staff)) return 0;
  for (const emp of biz.staff) emp.morale = clamp((Number(emp.morale) || 0) + 10, 0, 100);
  return biz.staff.length;
}

/* A month the business could not pay wages: morale falls across the team. */
export function applyUnpaidWagesMorale(biz) {
  if (!biz || !Array.isArray(biz.staff)) return 0;
  for (const emp of biz.staff) emp.morale = clamp((Number(emp.morale) || 0) - 10, 0, 100);
  return biz.staff.length;
}

/* Weak5-B staff-quit card. v795: a quit notice is counted per
   business, not once per life (baseId per business, maxPerLife 16),
   so a shop losing its whole roster is never silenced by a shared cap. */
export function buildStaffQuitScene(S, q) {
  if (!q?.bizId || !q?.empName) return null;
  const findBiz = (st) => (st.career?.businesses || []).find(b => b && b.id === q.bizId)
    || (st.career?.business?.id === q.bizId ? st.career.business : null);
  const charge = (st, amount) => Math.round(convertCurrency(amount, q.book, st.country, st.year));
  return {
    key: `biz_quit_${q.empId}_${q.year}_${q.month}`,
    baseId: `business_quit_notice_${q.bizId}`,
    maxPerLife: 16,
    staffQuitSnapshot: q,
    category: 'career',
    title: `${q.empName} quit`,
    text: `${q.empName}, your ${q.role} at ${q.bizName}, has handed in their notice. Three months of unresolved low morale. Hire a replacement, cover the extra work with a team bonus, or leave the post empty for now.`,
    choices: [
      { label: 'Acknowledge', dismiss: true },
      { label: `Hire a replacement ${q.role} · starting cost ${formatMoney(q.wage, q.book)}`,
        available: (st) => st.money.cash >= charge(st, q.wage),
        lockReason: 'Not enough cash for the starting cost',
        effect: (st) => {
          const biz = findBiz(st);
          const key = `biz_quit_${q.empId}_${q.year}_${q.month}`;
          if (biz?.staffQuitHireKey === key) return;
          const r = biz ? hireBusinessEmployee(st, biz, q.role)
            : { ok: false, msg: `${q.bizName} is no longer on your books, so nobody was hired.` };
          if (r.ok && biz) biz.staffQuitHireKey = key;
          if (!r.ok) recordJournal(st, r.msg, 'career');
        } },
      { label: `Pay the team a bonus to cover the work · ${formatMoney(q.bonus, q.book)}`,
        available: (st) => st.money.cash >= charge(st, q.bonus),
        lockReason: 'Not enough cash for the team bonus',
        effect: (st) => {
          const biz = findBiz(st);
          if (!biz) { recordJournal(st, `${q.bizName} is no longer on your books, so no bonus was paid.`, 'career'); return; }
          const key = `biz_quit_${q.empId}_${q.year}_${q.month}`;
          if (biz.staffQuitBonusKey === key) return;
          if (st.money.cash < charge(st, q.bonus)) { recordJournal(st, `The team bonus at ${q.bizName} was not paid: the cash was not there.`, 'career'); return; }
          biz.staffQuitBonusKey = key;
          walletMove(st, -charge(st, q.bonus), `Team bonus covering the ${q.role} vacancy, ${q.bizName}`, 'business');
          applyStaffBonus(biz);
          recordJournal(st, `You paid the team at ${q.bizName} a bonus to cover the ${q.role} work ${q.empName} left behind. The post stays empty, and morale steadied.`, 'career');
        } },
    ]
  };
}
export function restoreStaffQuitScene(S, saved) {
  return saved?.staffQuitSnapshot ? buildStaffQuitScene(S, saved.staffQuitSnapshot) : null;
}

/* Monthly tick (called by W1's settlement hook): a low-morale employee
   (morale < 25) may quit on their own — 25% chance per month. The player
   is told with a scene and a journal line. Returns the quitters. */
export function monthlyStaffTick(S, biz) {
  if (!biz) return [];
  const staff = ensureStaffArray(S, biz);
  tickFamilyApprentices(S,biz);
  const quitters = [];
  for (const emp of [...staff]) {
    if(emp.personId&&S.people[emp.personId]?.alive===false){staff.splice(staff.indexOf(emp),1);recordJournal(S,`${emp.name} died. Their position at ${biz.name} is empty.`,'career');continue;}
    /* v674 - THE QUIT LINE CLOSES THE ASK. A staff request left pending when the person walked out made the diary's
       "is still waiting on the answer" entry read as if they were still on the roster a month later. The ask is read
       before the tick clears it with the job, then named on the line that ends the job. */
    const askOpen = emp.request ? (emp.request.kind === 'raise' ? 'pay review' : emp.request.kind === 'rest' ? 'time off' : 'training') : '';
    if(tickEmployeeChoice(S,biz,emp)){
      const idx = staff.findIndex(e => e.id === emp.id);
      if (idx >= 0) staff.splice(idx, 1);
      quitters.push(emp);
      recordJournal(S, `${emp.name} (${emp.role}) quit ${biz.name}, morale had sunk to ${Math.round(emp.morale)} and they walked out.${askOpen ? ` The ${askOpen} they asked for was never answered.` : ''}`, 'career');
      emp.request = null;
      /* Weak5-B: the card said hire a replacement or reduce work and
         offered neither. Hiring is the existing roster route at its
         real starting cost; covering the gap with a team bonus is
         the reduce-work trade (one-off cost, vacancy stays). The
         snapshot rebuilds both after a reload. */
      const book = biz.figuresCurrency || biz.country || S.country;
      const wage = hireWageFor(S, biz, emp.role, 1);
      const bonus = Math.max(1, Math.round(totalStaffWages(biz) * 0.1));
      queueScene(S, buildStaffQuitScene(S, {
        bizId: biz.id, bizName: biz.name, empId: emp.id, empName: emp.name, role: emp.role,
        book, wage, bonus, year: S.year, month: S.month,
      }));
    }
  }
  /* Weak10-C: a manager-run shop does not sit empty forever. Measured
     on the Egypt manager cafe: the sole hand quit in month 26, nobody
     replaced them, and the cafe then took 0 a month against about
     50,000 of rent, manager wage and overheads for the rest of the
     three years — a zombie the owner was never forced to close. The
     manager is paid to run the place, so when a quit empties the
     roster the manager hires the replacement at the real starting
     cost if the cash is there, and the journal names it. With no
     cash the post stays empty and the quit card above is the owner's
     decision, as before. */
  if (quitters.length > 0 && biz.manager && !biz.dead && staff.length === 0) {
    const role = quitters[quitters.length - 1].role;
    const book = biz.figuresCurrency || biz.country || S.country;
    const wage = hireWageFor(S, biz, role, 1);
    const charge = Math.round(convertCurrency(wage, book, S.country, S.year));
    if (S.money.cash >= charge) {
      const r = hireBusinessEmployee(S, biz, role);
      if (r.ok) {
        recordJournal(S, `${biz.manager.name || 'The manager'} hired a replacement ${role} at ${biz.name} after the last hand quit, starting cost ${formatMoney(wage, book)}. The shop does not sit empty under a manager.`, 'career');
      }
    }
  }
  biz.employees = staff.length;
  if (quitters.length > 0) stampMonthEffects(S, biz);
  return quitters;
}

/* ------------------------------------------------------------------ */
/* Fit note + render                                                   */
/* ------------------------------------------------------------------ */
export function staffFitNote(emp) {
  const fit = emp.fit || 'average';
  if (fit === 'good') return 'Good fit, learns fast, lifts the team';
  if (fit === 'poor') return 'Poor fit, clashes with the team';
  return 'Settling in, steady so far';
}

function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderBusinessStaffSection(S, biz) {
  if (!biz) return '';
  const staff = ensureStaffArray(S, biz);
  const roles = staffRolesForType(biz);
  const countryId = biz.figuresCurrency||biz.country || S.country;
  const wages = totalStaffWages(biz);
  const avg = averageMorale(biz);
  const factor = teamMoraleFactor(biz);
  const rows = staff.length === 0
    ? `<div class="muted">No role employees yet. Hire below; wages come out of the business every month. Managers are listed separately.</div>`
    : staff.map(emp => `
      <div class="biz-staff-row" style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--hatch-widget-border, #ddd);">
        <div>
          <strong>${escHtml(emp.name)}</strong> · ${escHtml(emp.role)}
          <span class="muted">, ${formatMoney(emp.wageLocal, countryId)}/mo · morale ${Math.round(emp.morale)} · skill ${Math.round(emp.skill)}</span>
          <div class="muted" style="font-size:12px;">${escHtml(staffFitNote(emp))} · since ${emp.hiredMonth}/${emp.hiredYear}</div>
        </div>
        <button class="btn btn-sm" data-action="biz-fire" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}">Fire</button>
      </div>`).join('');
  const hireBtns = roles.map(role => {
    const wage = Math.round(convertCurrency(roleWageLocal(S,role,biz.country||S.country,biz),biz.country||S.country,countryId,S.year));
    return `<button class="btn btn-sm" data-action="biz-hire" data-biz="${escHtml(biz.id)}" data-role="${escHtml(role)}" title="${escHtml(roleHireBlurb(role))}, starting cost is one month's wage">Hire ${escHtml(role)} (${formatMoney(wage, countryId)}/mo), ${escHtml(roleHireBlurb(role).split(', ')[1] || '')}</button>`;
  }).join(' ');
  return `
  <div class="biz-staff-section" style="margin-top:10px;">
    <h4>Staff, ${staff.length} employee${staff.length === 1 ? '' : 's'}</h4>
    <div class="muted" style="margin-bottom:6px;">Wage bill ${formatMoney(wages, countryId)}/month${avg === null ? '' : ` · team morale ${Math.round(avg)} (money taken in ×${factor.toFixed(2)})`}</div>
    ${rows}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${hireBtns}</div>
    <div class="muted" style="font-size:12px;margin-top:4px;">Hiring costs one month's wage to start them. Firing costs leaving pay under ${escHtml(countryNameInSentence(countryId))} law, paid from your own cash. And shakes the team (morale −8). Unhappy staff (morale under 25) may quit on their own.</div>
  </div>`;
}
